"""Record a local source-to-persistence run through the browser test host."""
import argparse
from pathlib import Path
from tempfile import TemporaryDirectory
import time

from playwright.sync_api import expect, sync_playwright

from browser_check import JOB, fixture, rpc, select_passage


def record(base, port, output):
    with sync_playwright() as playwright, TemporaryDirectory(prefix="linktrail-recording-") as scratch:
        browser = playwright.chromium.launch()
        context = browser.new_context(viewport={"width": 1280, "height": 900}, record_video_dir=scratch,
                                      record_video_size={"width": 1280, "height": 900})
        page = context.new_page()
        started = time.monotonic()
        page.goto(base)
        frame = page.frame_locator("iframe")
        title = frame.get_by_role("heading", level=1)
        expect(title).to_contain_text("Robocurve", timeout=20_000)

        def show(text, until):
            page.evaluate("""text => {
                let label = document.querySelector('[data-recording-caption]');
                if (!label) {
                    label = document.createElement('aside');
                    label.dataset.recordingCaption = 'true';
                    label.style.cssText = 'position:fixed;z-index:10;bottom:14px;left:50%;transform:translateX(-50%);padding:12px 18px;background:#10261d;color:#fff;border:1px solid #99c8ac;border-radius:11px;font:16px system-ui;box-shadow:0 4px 20px #10261d44;pointer-events:none';
                    document.body.appendChild(label);
                }
                label.textContent = text;
            }""", text)
            remaining = until - (time.monotonic() - started)
            if remaining > 0:
                page.wait_for_timeout(remaining * 1000)

        show("LinkTrail • local MCP host preview with live research sources", 6)
        frame.get_by_label("Source URL").fill(JOB)
        frame.get_by_role("button", name="Import", exact=False).click()
        expect(title).to_contain_text("Frontier Robotics", timeout=30_000)
        show("Import the live Robocurve job posting and browse its original links.", 14)
        frame.locator(".linked-sources button").filter(has_text="RoboHarm").first.click()
        expect(title).to_contain_text("RoboHarm", timeout=30_000)
        selector = frame.locator(".article-section").filter(has_text="Human reviewers labelled every run")
        try:
            selector.first.locator("p").filter(has_text="Human reviewers labelled every run").first.evaluate("""element => {
                element.scrollIntoView({block: 'center'});
                const range = document.createRange();
                range.selectNodeContents(element);
                getSelection().removeAllRanges();
                getSelection().addRange(range);
            }""", timeout=2500)
        except Exception:
            select_passage(frame)
        expect(frame.get_by_role("region", name="Selected passage actions")).to_be_visible()
        show("Open RoboHarm from the original link and select an evidence passage.", 24)
        frame.get_by_role("button", name="Explain this").click()
        page.wait_for_function("window.messages.length === 1")
        show("The selected passage and an editable draft travel over the MCP Apps bridge.", 32)
        frame.get_by_role("button", name="Connections", exact=True).click()
        expect(frame.get_by_role("button", name="Save a hypothesis")).to_be_visible()
        show("Compare RoboHarm’s independent scoring with XDOF’s reported completion gap.", 43)
        frame.get_by_role("button", name="Save a hypothesis").click()
        frame.get_by_role("button", name="Review hypothesis").click()
        frame.get_by_role("button", name="Confirm", exact=True).click()
        frame.get_by_role("button", name="Updates").click()
        expect(frame.locator(".view-panel .card")).to_have_count(1)
        listed = rpc(port, "tools/call", {"name": "research_list_workspaces", "arguments": {}})
        workspace = next(w for w in listed["structuredContent"]["workspaces"] if w["title"] == "Robocurve")
        independent = rpc(port, "tools/call", {"name": "research_get_workspace", "arguments": {"workspaceId": workspace["id"]}})
        assert independent["structuredContent"]["entries"][0]["status"] == "untested"
        page.reload()
        frame.get_by_role("button", name="Updates").click()
        expect(frame.locator(".view-panel .card")).to_have_count(1)
        show("Save the untested hypothesis and confirm it survives reopening.", 57)
        video = page.video
        context.close()
        assert video
        video.save_as(output)
        browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("output", type=Path)
    args = parser.parse_args()
    with fixture() as (url, mcp_port):
        record(url, mcp_port, args.output)
