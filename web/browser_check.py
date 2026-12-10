"""Exercise bundled MCP App in Chromium against a real LinkTrail MCP server.

Run npm run build first. Then run python3 -m pip install playwright and
python3 -m playwright install chromium in a Python environment, followed by
python3 web/browser_check.py. The harness starts a fresh seeded database.
"""
import argparse
import contextlib
import http.server
import json
import os
from pathlib import Path
import socket
import subprocess
import tempfile
import threading
import time
import urllib.error
import urllib.request

from playwright.sync_api import expect, sync_playwright

PROJECT = Path(__file__).resolve().parents[1]
JOB = "https://robocurve.org/careers/mts-frontier-robotics-evals/"
ROBOHARM = "https://robocurve.org/roboharm/"

HOST = """<!doctype html>
<meta charset="utf-8">
<title>LinkTrail browser verification host</title>
<style>html,body,iframe{width:100%;height:100%;border:0;margin:0;display:block}</style>
<iframe title="LinkTrail" sandbox="allow-scripts allow-same-origin"></iframe>
<script>
const widget = document.querySelector("iframe");
const options = new URLSearchParams(location.search);
const extensionEnabled = options.get("extensions") !== "0";
window.contexts = [];
window.messages = [];
window.openLinks = [];
window.tools = [];
function respond(id, result) {
  widget.contentWindow.postMessage({ jsonrpc: "2.0", id, result }, "*");
}
function notify(method, params) {
  widget.contentWindow.postMessage({ jsonrpc: "2.0", method, params }, "*");
}
async function tool(name, args = {}) {
  window.tools.push({ name, args });
  const resp = await fetch("/mcp", {
    method: "POST",
    body: JSON.stringify({ method: "tools/call", params: { name, arguments: args } }),
  });
  if (!resp.ok) throw new Error(await resp.text());
  return resp.json();
}
window.runTool = tool;
window.removeContext = () => notify("ui/notifications/host-context-changed", { "openai/modelContext": null });
window.addEventListener("message", async ({ source, data }) => {
  if (source !== widget.contentWindow || data?.jsonrpc !== "2.0") return;
  const { id, method, params } = data;
  try {
    switch (method) {
      case "ui/initialize":
        return respond(id, {
          protocolVersion: params.protocolVersion,
          hostInfo: { name: "LinkTrail Playwright verification host", version: "1.0.0" },
          hostCapabilities: {
            serverTools: {},
            openLinks: {},
            message: { text: {} },
            updateModelContext: { text: {}, structuredContent: {} },
            ...(extensionEnabled
              ? { experimental: { "openai/message": {}, "openai/modelContext": {} } }
              : {}),
          },
          hostContext: { theme: options.get("theme") ?? "light", "openai/modelContext": null },
        });
      case "ui/notifications/initialized": {
        const list = await tool("research_list_workspaces");
        const wanted = options.get("workspace") ?? "Robocurve";
        const workspaceId = list.structuredContent.workspaces.find((workspace) => workspace.title === wanted)?.id;
        const result = options.get("preview") === "interview"
          ? await tool("research_preview_write", {
              operation: "import_sources", payload: {
                title: "Interview prep check", objective: "Practice evidence-based troubleshooting",
                sources: [
                  { url: "https://robocurve.org/careers/mts-frontier-robotics-evals/", reason: "Read the role requirements" },
                  { url: "https://www.xdof.ai/blog/evaluating-llms", reason: "Read how outcomes are measured" },
                ],
              },
            })
          : options.get("preview") === "brief"
          ? await tool("research_preview_write", {
              workspaceId, operation: "save_conversation_brief", payload: {
                title: "Independent task verification",
                text: "We separated a policy’s reported completion from observable task outcomes.",
                nextQuestion: "How should we measure false completion?",
              },
            })
          : options.has("preview")
          ? await tool("research_preview_write", {
              workspaceId, operation: "save_question", payload: { text: "Can a terminal flag substitute for independent task-state verification?" },
            })
          : await tool("research_open_workspace", {
              ...(workspaceId ? { workspaceId } : {}),
              ...(options.has("reviews") ? { view: "reviews" } : options.has("brief") ? { view: "brief" } : options.has("interview") ? { view: "interview" } : {}),
            });
        return notify("ui/notifications/tool-result", result);
      }
      case "tools/call":
        return respond(id, await tool(params.name, params.arguments));
      case "ui/update-model-context": {
        window.contexts.push(params);
        const updateId = String(window.contexts.length);
        respond(id, { _meta: { "openai/modelContext": { updateId } } });
        if (extensionEnabled) {
          const context = params.content.length ? { ...params, updateId } : null;
          notify("ui/notifications/host-context-changed", { "openai/modelContext": context });
        }
        break;
      }
      case "ui/message":
        window.messages.push(params);
        const userText = params.content?.map(item => item.text ?? "").join("\\n") ?? "";
        const briefRequest = /Use research_preview_conversation_brief with workspaceId "([^"]+)" and requestId "([^"]+)"/.exec(userText);
        if (briefRequest && params._meta?.["openai/message"]?.send === true) {
          window.setTimeout(() => void tool("research_preview_conversation_brief", {
            workspaceId: briefRequest[1], requestId: briefRequest[2],
            payload: { title: "UI initiated brief", text: "A brief returned to the mounted LinkTrail app." },
          }), 900);
        }
        return respond(id, {});
      case "ui/open-link":
        window.openLinks.push(params);
        return respond(id, {});
    }
  } catch (err) {
    if (id !== undefined) widget.contentWindow.postMessage({
      jsonrpc: "2.0", id, error: { code: -32000, message: String(err) },
    }, "*");
    else console.error(err);
  }
});
widget.src = "/widget";
</script>
"""


def rpc(port, method, params=None):
    data = json.dumps({"jsonrpc": "2.0", "id": 1, "method": method, "params": params or {}}).encode()
    request = urllib.request.Request(f"http://127.0.0.1:{port}/mcp", data=data, headers={
        "Accept": "application/json, text/event-stream",
        "Content-Type": "application/json",
    })
    with urllib.request.urlopen(request, timeout=40) as response:
        raw = response.read().decode()
    # SSE is delimited by LF, not Python's broader Unicode splitlines(). The
    # bundled JavaScript can contain U+0085/U+2028 inside a valid JSON string.
    data_lines = [line[6:] if line.startswith("data: ") else line[5:]
                  for line in raw.split("\n") if line.startswith("data:")]
    body = "\n".join(data_lines) if data_lines else raw
    envelope = json.loads(body)
    assert "error" not in envelope, envelope
    return envelope["result"]


@contextlib.contextmanager
def fixture(extra_seed=None):
    data = tempfile.TemporaryDirectory(prefix="linktrail-browser-")
    with socket.socket() as available:
        available.bind(("127.0.0.1", 0))
        port = available.getsockname()[1]
    env = {**os.environ, "LINKTRAIL_DB": str(Path(data.name) / "browser.sqlite"), "PORT": str(port)}
    subprocess.run(["npm", "run", "seed"], cwd=PROJECT, env=env, check=True)
    if extra_seed:
        subprocess.run(["node", "--import", "tsx", extra_seed], cwd=PROJECT, env=env, check=True)
    # Start Node directly so terminating the child also releases its listening socket.
    process = subprocess.Popen(["node", "--import", "tsx", "server/http.ts"], cwd=PROJECT, env=env)
    try:
        for _ in range(80):
            try:
                with urllib.request.urlopen(f"http://127.0.0.1:{port}/healthz", timeout=0.3):
                    break
            except urllib.error.URLError:
                if process.poll() is not None:
                    raise RuntimeError("LinkTrail exited before its health check")
                time.sleep(0.1)
        else:
            raise RuntimeError("LinkTrail test server did not become healthy")

        resource = next(item["uri"] for item in rpc(port, "resources/list")["resources"]
                        if item["name"] == "linktrail-reader")

        class Handler(http.server.BaseHTTPRequestHandler):
            def log_message(self, *args):
                return

            def payload(self, mime, content):
                self.send_response(200)
                self.send_header("Content-Type", mime)
                self.end_headers()
                self.wfile.write(content.encode())

            def do_GET(self):
                if self.path == "/widget":
                    widget = rpc(port, "resources/read", {"uri": resource})
                    self.payload("text/html; charset=utf-8", widget["contents"][0]["text"])
                else:
                    self.payload("text/html; charset=utf-8", HOST)

            def do_POST(self):
                content = json.loads(self.rfile.read(int(self.headers["Content-Length"])))
                result = rpc(port, content["method"], content["params"])
                self.payload("application/json", json.dumps(result))

        with http.server.ThreadingHTTPServer(("127.0.0.1", 0), Handler) as test_host:
            thread = threading.Thread(target=test_host.serve_forever, daemon=True)
            thread.start()
            try:
                yield f"http://127.0.0.1:{test_host.server_port}", port
            finally:
                test_host.shutdown()
                thread.join()
    finally:
        process.terminate()
        process.wait(timeout=10)
        data.cleanup()


def select_passage(frame):
    return frame.locator(".article-section p").evaluate_all(
        """paragraphs => {
            const walker = document.createTreeWalker(paragraphs.find(p => p.innerText.trim().length > 50), NodeFilter.SHOW_TEXT);
            let node;
            while ((node = walker.nextNode()) && node.textContent.trim().length < 40) {}
            if (!node) throw new Error("No source paragraph available");
            node.parentElement.scrollIntoView({ block: "center" });
            const range = new Range();
            range.setStart(node, 0);
            range.setEnd(node, Math.min(100, node.length));
            getSelection().removeAllRanges();
            getSelection().addRange(range);
            return range.toString().trim();
        }"""
    )


def check(base, port, screenshot):
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        page = browser.new_page(viewport={"width": 1280, "height": 900})
        page.on("pageerror", lambda error: print(f"Browser error: {error}"))
        page.goto(base)
        frame = page.frame_locator("iframe")
        expect(frame.get_by_role("heading", name="Robocurve", exact=True)).to_be_visible(timeout=20_000)

        frame.get_by_role("button", name="New workspace").click()
        frame.get_by_label("Title", exact=True).fill("Browser verification")
        frame.get_by_role("button", name="Create workspace").click()
        expect(frame.get_by_role("dialog", name="Review change")).to_have_count(0)
        expect(frame.get_by_role("heading", name="Browser verification", exact=True)).to_be_visible()
        frame.get_by_role("button", name="Robocurve", exact=False).first.click()
        expect(frame.get_by_role("heading", name="Robocurve", exact=True)).to_be_visible()

        frame.get_by_label("Source URL").fill(JOB)
        frame.get_by_role("button", name="Import", exact=False).click()
        title = frame.get_by_role("heading", level=1)
        expect(title).to_contain_text("Frontier Robotics", timeout=30_000)
        assert frame.locator(".linked-sources button").count() > 0
        child = frame.locator(".linked-sources button").filter(has_text="RoboHarm")
        child.first.click()
        expect(title).to_contain_text("RoboHarm", timeout=30_000)
        expect(frame.get_by_role("button", name="Previous source")).to_be_enabled()
        frame.get_by_role("button", name="Previous source").click()
        expect(title).to_contain_text("Frontier Robotics")
        frame.get_by_role("button", name="Next source").click()
        expect(title).to_contain_text("RoboHarm")
        print("PASS workspace creation, real job import, outbound link, back/forward")

        exact = select_passage(frame)
        selection_panel = frame.get_by_role("region", name="Selected passage actions")
        expect(selection_panel).to_be_visible()
        for width in (1280, 540, 390):
            page.set_viewport_size({"width": width, "height": 900})
            assert selection_panel.evaluate("""panel => {
                const bounds = panel.getBoundingClientRect();
                return Array.from(panel.querySelectorAll("button")).every(button => {
                    const { left, right } = button.getBoundingClientRect();
                    return left >= bounds.left && right <= bounds.right;
                });
            }"""), f"Selection actions spill outside the panel at {width}px"
        page.set_viewport_size({"width": 1280, "height": 900})
        page.wait_for_function("window.contexts.length > 0")
        context = page.evaluate("window.contexts.at(-1).structuredContent")
        assert context["passage"] == exact and context["originalUrl"] == "https://roboharm.ai/" and context["canonicalUrl"] == ROBOHARM and context["sectionId"] and context["version"]
        assert context["workspaceId"] and context["sourceId"] and len(context["surroundingContext"]) <= len(exact) + 480
        assert page.evaluate("window.messages.length") == 0

        frame.get_by_role("button", name="Explain this").click()
        page.wait_for_function("window.messages.length === 1")
        message = page.evaluate("window.messages[0]")
        assert message["role"] == "user" and message["_meta"]["openai/message"] == {"target": "active", "send": True}
        expect(title).to_contain_text("RoboHarm")
        frame.get_by_role("button", name="Edit question").click()
        page.wait_for_function("window.messages.length === 2")
        draft = page.evaluate("window.messages[1]")
        assert draft["role"] == "user" and draft["_meta"]["openai/message"] == {"target": "active", "send": False}
        page.evaluate("window.removeContext()")
        expect(frame.get_by_role("region", name="Selected passage actions")).to_have_count(0)
        exact = select_passage(frame)
        expect(frame.get_by_role("region", name="Selected passage actions")).to_be_visible()
        frame.get_by_role("button", name="Clear selection").click()
        page.wait_for_function("window.contexts.at(-1).content.length === 0")
        print("PASS selection context, one-click explanation, optional editable message, host removal, and app clearing")

        exact = select_passage(frame)
        page.evaluate("""async anchor => {
          const result = await window.runTool('research_preview_write', {
            workspaceId: anchor.workspaceId, operation: 'save_highlight',
            payload: { sourceId: anchor.sourceId, version: anchor.version, sectionId: anchor.sectionId, passage: anchor.passage },
          });
          notify('ui/notifications/tool-result', result);
        }""", context)
        expect(frame.get_by_role("dialog", name="Review change")).to_contain_text(exact)
        frame.get_by_role("button", name="Cancel").click()
        expect(frame.get_by_role("dialog", name="Review change")).to_have_count(0)
        canceled_token = page.evaluate("window.tools.findLast(call => call.name === 'research_cancel_write').args.token")
        canceled = rpc(port, "tools/call", {"name": "research_commit_write", "arguments": {"token": canceled_token}})
        assert canceled["isError"] and canceled["structuredContent"]["error"]["code"] == "PREVIEW_EXPIRED"
        frame.get_by_role("button", name="Updates").click()
        expect(frame.locator(".view-panel .card")).to_have_count(0)
        frame.get_by_role("button", name="Read", exact=True).click()
        exact = select_passage(frame)
        frame.get_by_role("button", name="Save highlight").click()
        expect(frame.get_by_role("dialog", name="Review change")).to_have_count(0)
        frame.get_by_role("button", name="Updates").click()
        expect(frame.locator(".view-panel .card")).to_have_count(1)
        expect(frame.locator(".view-panel .card")).to_contain_text(exact)

        frame.get_by_role("button", name="Learn", exact=True).click()
        frame.get_by_label("What would you like to understand?").fill("How should we verify task completion independently?")
        frame.get_by_role("button", name="Save question").click()
        expect(frame.get_by_role("dialog", name="Review change")).to_have_count(0)
        frame.get_by_role("button", name="Updates").click()
        expect(frame.locator(".view-panel .card")).to_have_count(2)
        expect(frame.locator(".view-panel .card").filter(has_text="How should we verify task completion independently?")).to_be_visible()

        frame.get_by_role("button", name="Connections", exact=True).click()
        expect(frame.get_by_text("XDOF", exact=True).last).to_be_visible(timeout=15_000)
        expect(frame.get_by_role("button", name="Practice the interview question")).to_be_visible()
        if screenshot:
            page.screenshot(path=str(screenshot))
        frame.get_by_role("button", name="Save a hypothesis").click()
        frame.get_by_role("button", name="Save hypothesis").click()
        expect(frame.get_by_role("dialog", name="Review change")).to_have_count(0)
        frame.get_by_role("button", name="Practice the interview question").click()
        expect(frame.get_by_role("button", name="Get feedback in ChatGPT")).to_be_disabled()
        frame.get_by_label("Your independent answer").fill("Compare an independent external task-state signal against the model's terminal decision.")
        frame.get_by_role("button", name="Save answer").click()
        frame.get_by_role("button", name="Updates").click()
        expect(frame.locator(".view-panel .card")).to_have_count(4)
        reading = rpc(port, "tools/call", {"name": "research_get_workspace", "arguments": {"workspaceId": context["workspaceId"]}})
        kinds = {entry["kind"] for entry in reading["structuredContent"]["entries"]}
        assert kinds == {"highlight", "question", "hypothesis", "learning_attempt"}, kinds
        print("PASS canceled write, saved highlight, XDOF evidence, hypothesis, independent practice, backend persistence")

        frame.get_by_role("button", name="Read", exact=True).click()
        frame.get_by_text("Reading progress", exact=True).click()
        frame.get_by_role("button", name="Enable", exact=True).click()
        expect(frame.get_by_role("button", name="Pause", exact=True)).to_be_visible()
        reader = frame.locator(".reader")
        reader.evaluate("node => { node.scrollTop = (node.scrollHeight - node.clientHeight) * 0.4; }")
        before_navigation = page.evaluate("window.tools.length")
        frame.get_by_role("button", name="Previous source").click()
        expect(title).to_contain_text("Frontier Robotics")
        navigation_tools = page.evaluate("start => window.tools.slice(start)", before_navigation)
        last_checkpoint = next(call for call in navigation_tools if call["name"] == "research_set_reading")
        assert navigation_tools.index(last_checkpoint) < next(i for i, call in enumerate(navigation_tools) if call["name"] == "research_get_source")
        saved = rpc(port, "tools/call", {"name": "research_resume_reading", "arguments": {"workspaceId": context["workspaceId"]}})["structuredContent"]["reading"]
        assert (saved["sourceId"], saved["version"], saved["sectionId"]) == tuple(last_checkpoint["args"][key] for key in ("sourceId", "version", "sectionId"))
        assert abs(saved["position"] - 0.4) < 0.04 and last_checkpoint["args"]["eventId"]
        page.reload()
        expect(title).to_contain_text("RoboHarm", timeout=20_000)
        page.wait_for_function("""expected => {
            const reader = document.querySelector("iframe").contentDocument.querySelector(".reader");
            return Math.abs(reader.scrollTop / Math.max(1, reader.scrollHeight - reader.clientHeight) - expected) < 0.04;
        }""", arg=saved["position"])
        frame.get_by_text("Reading progress", exact=True).click()
        frame.get_by_role("button", name="Pause", exact=True).click()
        expect(frame.get_by_role("button", name="Enable", exact=True)).to_be_visible()
        frame.get_by_role("button", name="Delete progress").click()
        expect(frame.get_by_role("button", name="Delete progress")).to_have_count(0)
        print("PASS opt-in progress, reopening at saved source, pause, and delete")

        page.goto(f"{base}/?preview=1")
        expect(frame.get_by_role("dialog", name="Review change")).to_contain_text("terminal flag")
        frame.get_by_role("button", name="Confirm", exact=True).click()
        frame.get_by_role("button", name="Updates").click()
        expect(frame.locator(".view-panel .card")).to_have_count(5)
        print("PASS model-initiated preview and explicit confirmation")

        frame.get_by_text("Public source imports", exact=True).click()
        new_default = frame.get_by_role("checkbox", name="Use automatic public imports for new workspaces")
        new_default.click()
        expect(new_default).to_be_checked()
        page.goto(f"{base}/?preview=interview")
        review = frame.get_by_role("dialog", name="Review change")
        expect(review).to_contain_text("Read the role requirements")
        expect(review).to_contain_text("Read how outcomes are measured")
        frame.get_by_role("button", name="Confirm", exact=True).click()
        expect(frame.get_by_role("heading", name="Interview prep", exact=True)).to_be_visible(timeout=25_000)
        expect(frame.get_by_text("2 of 2 links saved to this workspace.")).to_be_visible()
        frame.get_by_text("Public source imports", exact=True).click()
        expect(frame.get_by_role("checkbox", name="Automatically add public links I ask ChatGPT to save")).to_be_checked()
        receipt = frame.locator(".import-results")
        receipt.get_by_text("Source import results").click()
        receipt.get_by_role("button", name="Open saved source").first.click()
        expect(frame.locator(".source-header h1")).to_contain_text("Frontier Robotics")
        frame.get_by_role("button", name="Interview Prep", exact=True).click()
        frame.get_by_role("button", name="Find sources and build my brief").click()
        page.wait_for_function("window.messages.length === 1")
        draft = page.evaluate("window.messages[0]")
        assert "import_sources" in draft["content"][0]["text"]
        assert draft["_meta"]["openai/message"]["send"] is False
        frame.get_by_role("button", name="Prevent a repeat").click()
        expect(frame.get_by_label("Practice question")).to_have_value("A customer reports duplicate emails from a workflow. How would you contain the problem, verify the fix and prevent it from recurring?")
        frame.get_by_label("Your independent answer").fill("Pause the workflow, inspect execution IDs, and test with a controlled retry.")
        frame.get_by_role("button", name="Save answer").click()
        expect(frame.get_by_role("region", name="Saved prep")).to_contain_text("controlled retry")
        page.goto(f"{base}/?workspace=Interview+prep+check&interview=1")
        expect(frame.get_by_role("region", name="Saved prep")).to_contain_text("controlled retry", timeout=20_000)
        print("PASS one review creates and fills an interview workspace, contextual research draft, and saved practice reload")

        page.goto(f"{base}/?workspace=XDOF&interview=1")
        frame.get_by_role("button", name="Practice a saved source").click()
        expect(frame.get_by_label("Practice question")).not_to_have_value("")
        expect(frame.get_by_role("complementary", name="Practice source")).to_contain_text("Ember-0")
        frame.get_by_label("Your independent answer").fill("Compare the reported outcome against an independent observation.")
        frame.get_by_text("Self-check your answer", exact=True).click()
        expect(frame.get_by_text("Did you answer the question directly?")).to_be_visible()
        assert page.evaluate("window.messages.length") == 0
        frame.get_by_role("button", name="Save answer").click()
        expect(frame.get_by_role("region", name="Saved prep")).to_contain_text("independent observation")
        xdo_workspaces = rpc(port, "tools/call", {"name": "research_list_workspaces"})["structuredContent"]["workspaces"]
        xdo_id = next(w["id"] for w in xdo_workspaces if w["title"] == "XDOF")
        saved_prep = rpc(port, "tools/call", {"name": "research_get_workspace",
                                            "arguments": {"workspaceId": xdo_id}})["structuredContent"]["entries"][0]
        assert saved_prep["kind"] == "learning_attempt" and saved_prep["evidence"][0]["version"]
        frame.get_by_role("button", name="Read", exact=True).click()
        frame.get_by_role("button", name="Ember-0:", exact=False).first.click()
        expect(frame.locator(".source-header h1")).to_contain_text("Ember-0")
        select_passage(frame)
        frame.get_by_role("button", name="Interview question", exact=True).click()
        expect(frame.get_by_role("complementary", name="Practice source")).to_be_visible()
        assert page.evaluate("window.messages.length") == 0
        print("PASS source and passage practice stay in the panel, with self-check and saved evidence")

        page.goto(f"{base}/?preview=brief")
        expect(frame.get_by_role("dialog", name="Review change")).to_contain_text("How should we measure false completion?")
        frame.get_by_role("button", name="Confirm", exact=True).click()
        expect(frame.get_by_role("heading", name="Conversation briefs")).to_be_visible()
        expect(frame.get_by_text("Independent task verification", exact=True)).to_be_visible()
        page.goto(f"{base}/?workspace=Robocurve&brief=1")
        expect(frame.locator(".brief").get_by_text("How should we measure false completion?")).to_be_visible()
        frame.get_by_role("button", name="Continue in ChatGPT").click()
        page.wait_for_function("window.messages.length === 1")
        draft = page.evaluate("window.messages[0]")
        assert "observable task outcomes" in draft["content"][0]["text"]
        assert draft["_meta"]["openai/message"]["send"] is False
        frame.get_by_role("button", name="Summarize and save").click()
        expect(frame.locator(".brief").get_by_text("UI initiated brief", exact=True)).to_be_visible()
        sent = page.evaluate("window.messages.at(-1)")
        assert sent["_meta"]["openai/message"] == {"target": "active", "send": True}
        assert page.evaluate("window.tools.some(item => item.name === 'research_preview_conversation_brief')")
        assert page.evaluate("window.tools.filter(item => item.name === 'research_commit_write').length === 1")
        expect(frame.get_by_role("dialog", name="Review change")).to_have_count(0)
        print("PASS Briefs action saves its exact correlated brief through the mounted app")
        print("PASS approved conversation brief, independent workspace reopen, and editable continuation draft")

        page.evaluate("""async workspaceId => {
          for (const text of ['Review first question', 'Review second question']) {
            const result = await window.runTool('research_preview_write', {
              workspaceId, operation: 'save_question', payload: { text },
            });
            notify('ui/notifications/tool-result', result);
          }
        }""", xdo_id)
        review = frame.get_by_role("dialog", name="Review change")
        expect(review).to_contain_text("Review first question")
        expect(review).to_have_attribute("aria-modal", "false")
        page.goto(f"{base}/?workspace=XDOF&reviews=1")
        expect(frame.get_by_role("heading", name="Pending reviews")).to_be_visible()
        first_review = frame.locator(".card").filter(has_text="Review first question")
        second_review = frame.locator(".card").filter(has_text="Review second question")
        expect(first_review).to_be_visible()
        expect(second_review).to_be_visible()
        first_review.get_by_role("button", name="Open review").click()
        expect(review).to_contain_text("Destination: XDOF")
        review.get_by_role("button", name="Confirm").click()
        second_review.get_by_role("button", name="Review again").click()
        expect(review).to_contain_text("Review second question")
        review.get_by_role("button", name="Confirm").click()
        expect(frame.get_by_text("No changes are waiting for your approval.")).to_be_visible()
        print("PASS two previews persist across reload, are reviewed inline, and stale previews require fresh confirmation")

        frame.get_by_text("Public source imports", exact=True).click()
        frame.get_by_role("checkbox", name="Automatically add public links I ask ChatGPT to save").click()
        expect(frame.get_by_role("checkbox", name="Automatically add public links I ask ChatGPT to save")).to_be_checked()
        imported = page.evaluate("""async workspaceId => (await window.runTool('research_import_public_sources', {
          workspaceId, sources: [{url: 'https://robocurve.org/careers/mts-frontier-robotics-evals/', reason: 'Role context'}],
        })).structuredContent""", xdo_id)
        assert imported["imports"][0]["status"] == "saved", imported
        expect(frame.get_by_role("button", name="Member of Technical Staff", exact=False)).to_be_visible(timeout=15_000)
        expect(frame.get_by_role("dialog", name="Review change")).to_have_count(0)
        print("PASS public-source opt-in imports without an in-app review and updates the open workspace")

        page.set_viewport_size({"width": 390, "height": 740})
        page.goto(f"{base}/?workspace=XDOF&extensions=0&theme=dark")
        expect(title).to_be_visible(timeout=20_000)
        expect(frame.locator("html")).to_have_attribute("data-theme", "dark")
        expect(frame.get_by_role("button", name="Show workspace navigation")).to_be_visible()
        select_passage(frame)
        frame.get_by_role("button", name="Explain this").click()
        page.wait_for_function("window.messages.length === 1")
        assert page.evaluate("window.messages[0]._meta === undefined")
        print("PASS mobile layout, host theme, standard MCP message fallback")
        browser.close()


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--screenshot", type=Path, help="Optional path for a PNG browser capture")
    options = parser.parse_args()
    if not (PROJECT / "dist" / "index.html").exists():
        parser.error("Run npm run build first")
    with fixture() as (base, port):
        check(base, port, options.screenshot)
