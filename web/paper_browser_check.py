"""Verify original PDF pages, selectable provenance, and a safe HTML figure in Chromium.

Run npm run build, then python3 web/paper_browser_check.py.
"""
from playwright.sync_api import expect, sync_playwright

from browser_check import fixture


def check(base):
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        page = browser.new_page(viewport={"width": 1280, "height": 900})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(f"{base}/?workspace=Paper%20verification")
        frame = page.frame_locator("iframe")
        expect(frame.get_by_role("heading", level=1)).to_contain_text("study.pdf", timeout=20_000)
        first = frame.locator('[data-pdf-page="1"]')
        second = frame.locator('[data-pdf-page="2"]')
        expect(first.locator("canvas")).to_have_attribute("aria-hidden", "false", timeout=30_000)
        assert first.locator("canvas").evaluate("canvas => canvas.width > 0 && canvas.height > 0")
        assert first.locator("canvas").evaluate("canvas => { const d = canvas.getContext('2d').getImageData(0, 0, canvas.width, canvas.height).data; for (let i = 0; i < d.length; i += 4) if (d[i + 2] > 150 && d[i] < 80) return true; return false; }")
        exact = first.locator(".textLayer").evaluate("""layer => {
            const node = [...layer.querySelectorAll('[data-pdf-run]')].find(item => item.textContent.includes('Alpha study'))?.firstChild;
            if (!node) throw new Error('Original PDF text layer unavailable');
            const range = new Range(); range.setStart(node, 0); range.setEnd(node, node.length);
            getSelection().removeAllRanges(); getSelection().addRange(range); return range.toString().trim();
        }""")
        expect(frame.get_by_role("region", name="Selected passage actions")).to_contain_text(exact)
        page.wait_for_function("window.contexts.some(item => item.structuredContent?.page === 1)")
        context = page.evaluate("window.contexts.findLast(item => item.structuredContent?.page === 1).structuredContent")
        assert context["passage"] == exact and context["originalUrl"].endswith("/study.pdf")
        assert context["sectionId"] and context["version"] and context["workspaceId"] and context["sourceId"]
        frame.get_by_role("button", name="Save highlight").click()
        expect(frame.get_by_role("dialog", name="Review change")).to_contain_text(exact)
        frame.get_by_role("button", name="Confirm", exact=True).click()
        second.scroll_into_view_if_needed()
        expect(second.locator("canvas")).to_have_attribute("aria-hidden", "false", timeout=15_000)
        assert second.locator(".textLayer").inner_text().find("Beta page") >= 0
        print("PASS original PDF page graphics, selection, page/version context, saved highlight, and second page")

        frame.get_by_role("button", name="Figure Study", exact=False).first.click()
        expect(frame.get_by_role("heading", level=1)).to_contain_text("Figure Study")
        image = frame.locator(".figure-reader-image")
        expect(image).to_be_visible(timeout=15_000)
        assert image.evaluate("img => img.naturalWidth === 40 && img.naturalHeight === 30")
        assert frame.locator("figcaption").inner_text() == "Source caption about a blue plot."
        frame.get_by_role("button", name="Discuss figure").click()
        expect(frame.get_by_role("region", name="Selected figure actions")).to_contain_text("Source caption about a blue plot.")
        page.wait_for_function("window.contexts.some(item => item.structuredContent?.figure)")
        figure_context = page.evaluate("window.contexts.findLast(item => item.structuredContent?.figure).structuredContent")
        assert figure_context["figure"]["url"] == "https://publisher.example.com/chart.png"
        assert figure_context["passage"] == "Source caption about a blue plot."
        assert figure_context["version"] and figure_context["sectionId"]
        frame.get_by_role("link", name="Original figure").click()
        page.wait_for_function("window.openLinks.some(item => item.url === 'https://publisher.example.com/chart.png')")
        assert errors == [], errors
        print("PASS bounded HTML figure, caption, provenance, context, and host-opened original")

        failure = browser.new_page(viewport={"width": 1280, "height": 900})
        def reject_asset(route):
            body = route.request.post_data_json
            if body.get("params", {}).get("name") == "research_get_reader_asset":
                route.fulfill(json={"isError": True, "content": [{"type": "text", "text": "Asset unavailable"}]})
            else:
                route.continue_()
        failure.route("**/mcp", reject_asset)
        failure.goto(f"{base}/?workspace=Paper%20verification")
        bad_frame = failure.frame_locator("iframe")
        expect(bad_frame.get_by_role("status")).to_contain_text("Original pages could not be displayed", timeout=30_000)
        expect(bad_frame.locator('[data-pdf-page="1"]')).to_contain_text("Alpha study states paper selection works.")
        assert failure.evaluate("window.tools.filter(call => call.name === 'research_get_reader_asset').length") == 1
        print("PASS bounded asset failure with extracted text and original-source fallback")
        browser.close()


if __name__ == "__main__":
    with fixture("tests/paper-browser-seed.ts") as (base, _):
        check(base)
