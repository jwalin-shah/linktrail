"""Rehearse the XDOF demo with live public sources and an emulated ChatGPT host."""
import argparse

from playwright.sync_api import expect, sync_playwright

from browser_check import fixture, rpc

PDF = "https://arxiv.org/pdf/1709.10089v2"
ACT = "https://arxiv.org/pdf/2304.13705"
OPENVLA = "https://arxiv.org/pdf/2406.09246v3"
ROBOHARM = "https://robocurve.org/roboharm/"


def check(base, port, screenshot=None):
    def call(name, args=None):
        reply = rpc(port, "tools/call", {"name": name, "arguments": args or {}})
        assert not reply.get("isError"), reply
        return reply["structuredContent"]

    workspace_id = next(w["id"] for w in call("research_list_workspaces")["workspaces"] if w["title"] == "XDOF")
    shortlist = call("research_preview_write", {"workspaceId": workspace_id, "operation": "import_sources", "payload": {
        "sources": [{"url": ROBOHARM, "reason": "Find a second evaluation method"},
                    {"url": PDF, "reason": "Inspect original manipulation frames and equations"},
                    {"url": ACT, "reason": "Explore action chunking and feedback cadence"},
                    {"url": OPENVLA, "reason": "Verify on-demand rendering of a larger original PDF"}],
    }})
    receipt = call("research_commit_write", {"token": shortlist["token"]})
    assert [entry["status"] for entry in receipt["imports"]] == ["saved", "saved", "saved", "saved"]
    sources = call("research_get_workspace", {"workspaceId": workspace_id})["sources"]
    paper = next(item for item in sources if item["id"] == receipt["imports"][1]["sourceId"])
    roboharm = next(item for item in sources if item["id"] == receipt["imports"][0]["sourceId"])
    act = next(item for item in sources if item["id"] == receipt["imports"][2]["sourceId"])
    openvla = next(item for item in sources if item["id"] == receipt["imports"][3]["sourceId"])
    ember = next(item for item in sources if "Ember-0" in item["title"])

    def evidence(source, heading):
        fields = {"workspaceId": workspace_id, "sourceId": source["id"], "version": source["version"]}
        sections = call("research_get_source", fields)["sections"]
        section = next(item for item in sections if item["heading"].lower() == heading)
        passage = call("research_get_passage", {**fields, "sectionId": section["id"]})["passage"]
        return {key: passage[key] for key in ("workspaceId", "sourceId", "version", "sectionId", "passage")}

    anchors = [evidence(ember, "results"), evidence(roboharm, "scoring")]
    next_question = "How would a blinded evaluator measure false reports of completion?"
    brief_title = "Verify completion before declaring success"
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        page = browser.new_page(viewport={"width": 1280, "height": 900})
        page.goto(f"{base}/?workspace=XDOF")
        frame = page.frame_locator("iframe")
        frame.get_by_role("button", name=paper["title"], exact=True).click()
        second = frame.locator('[data-pdf-page="2"]')
        expect(second).to_be_attached(timeout=30_000)
        second.evaluate("section => section.scrollIntoView({ block: 'start' })")
        expect(second.locator("canvas")).to_have_attribute("aria-hidden", "false", timeout=30_000)
        expect(second.locator(".textLayer")).to_contain_text("block stacking")
        assert second.locator("canvas").evaluate("""canvas => {
          const pixels = canvas.getContext('2d').getImageData(0, 0, canvas.width, Math.floor(canvas.height / 3)).data;
          for (let i = 0; i < pixels.length; i += 4) {
            if (pixels[i] > pixels[i + 1] + 40 && pixels[i] > pixels[i + 2] + 40) return true;
          }
          return false;
        }"""), "Expected red markers in the original Figure 1 image"
        if screenshot:
            page.screenshot(path=screenshot)

        frame.get_by_role("button", name=openvla["title"], exact=True).click()
        openvla_first = frame.locator('[data-pdf-page="1"]')
        expect(openvla_first.locator("canvas")).to_have_attribute("aria-hidden", "false", timeout=30_000)
        expect(openvla_first.locator(".textLayer")).to_contain_text("OpenVLA")
        requested_chunks = page.evaluate("id => window.tools.filter(({name,args}) => name === 'research_get_reader_asset' && args.sourceId === id).map(({args}) => args.chunk)", openvla["id"])
        assert len(set(requested_chunks)) < 50, requested_chunks
        assert len(set(requested_chunks)) == len(requested_chunks), requested_chunks
        frame.get_by_role("button", name="Page 12", exact=True).click()
        expect(frame.locator('[data-pdf-page="12"] canvas')).to_have_attribute("aria-hidden", "false", timeout=30_000)
        print(f"PASS 13.24 MB OpenVLA PDF first and later pages, {len(requested_chunks)} chunks requested at first page")

        frame.get_by_role("button", name=act["title"], exact=True).click()
        frame.get_by_role("button", name="Try action chunking in Studio").click()
        studio = frame.locator(".studio")
        expect(studio.get_by_role("button", name=act["title"], exact=False)).to_be_visible()
        studio.get_by_role("button", name="Next step").click()
        studio.get_by_role("button", name="Next step").click()
        studio.get_by_label("Check and retry the grasp").check()
        studio.get_by_role("button", name="Save prediction").click()
        expect(frame.get_by_role("dialog", name="Review change")).to_have_count(0)
        expect(frame.get_by_text("Saved to this workspace.")).to_be_visible()
        studio.get_by_role("button", name="Practice this in an interview").click()
        expect(frame.get_by_label("Practice question")).to_have_value("In an interview, explain how the feedback cadence differs from the action prediction horizon. How would you measure whether verification improves failed-grasp recovery?")
        expect(frame.get_by_role("complementary", name="Practice source")).to_contain_text(act["title"])
        page.goto(f"{base}/?workspace=XDOF&interview=1")
        expect(frame.get_by_role("region", name="Saved prep")).to_contain_text("The robot checks and retries the grasp.")
        prep_entries = call("research_get_workspace", {"workspaceId": workspace_id})["entries"]
        attempt = next(item for item in prep_entries if item["kind"] == "learning_attempt")
        assert attempt["evidence"][0]["version"] == act["version"]
        print("PASS ACT reader → Studio prediction → Interview Prep, with versioned evidence and fresh readback")

        page.evaluate("""async ({workspaceId, anchors, title, nextQuestion}) => {
          const result = await window.runTool('research_preview_write', {
            workspaceId, operation: 'save_conversation_brief',
            payload: {
              title, nextQuestion, evidence: anchors,
              text: 'Observed task outcomes and policy self-reports are distinct signals. A separate verification step is worth testing; its effect is an open question.',
            },
          });
          notify('ui/notifications/tool-result', result);
        }""", {"workspaceId": workspace_id, "anchors": anchors, "title": brief_title, "nextQuestion": next_question})
        expect(frame.get_by_role("dialog", name="Review change")).to_contain_text("2 supporting passages")
        frame.get_by_role("button", name="Confirm", exact=True).click()
        expect(frame.get_by_text(brief_title, exact=True)).to_be_visible()
        page.goto(f"{base}/?workspace=XDOF&brief=1")
        expect(frame.locator(".brief")).to_contain_text(next_question)
        frame.get_by_role("button", name="Continue in ChatGPT").click()
        page.wait_for_function("window.messages.length === 1")
        draft = page.evaluate("window.messages[0]")
        assert next_question in draft["content"][0]["text"]
        assert draft["_meta"]["openai/message"]["send"] is False
        frame.get_by_role("button", name=ember["title"] + " ↗", exact=True).click()
        page.wait_for_function("""version => window.tools.some(({name, args}) =>
          name === 'research_get_source' && args.version === version)""", arg=ember["version"])
        browser.close()
    print("PASS public PDF Figure 1, selectable text layer, two-source approved brief, fresh reopen, editable draft and evidence navigation")


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--screenshot", help="Optional PNG of the rendered public PDF page")
    args = parser.parse_args()
    with fixture() as (base, port):
        check(base, port, args.screenshot)
