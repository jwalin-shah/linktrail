"""Exercise the Studio trace and approved practice persistence in the MCP host harness."""
from playwright.sync_api import expect, sync_playwright

from browser_check import fixture


def check(base):
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch()
        page = browser.new_page(viewport={"width": 1280, "height": 844})
        errors = []
        page.on("pageerror", lambda error: errors.append(str(error)))
        page.goto(f"{base}/?workspace=Paper%20verification")
        frame = page.frame_locator("iframe")
        expect(frame.get_by_role("heading", level=1)).to_contain_text("study.pdf", timeout=20_000)
        expect(frame.get_by_role("button", name="Hide workspace navigation")).to_be_visible()
        frame.get_by_role("button", name="Studio", exact=True).click()
        assert frame.locator(".studio-layout").evaluate("""layout => {
          const [settings, trace] = [...layout.children].map(card => card.getBoundingClientRect());
          return settings.top === trace.top && trace.width > settings.width * 1.8;
        }""")
        page.set_viewport_size({"width": 390, "height": 844})
        navigation = frame.get_by_role("button", name="Show workspace navigation")
        expect(navigation).to_be_visible()
        navigation.click()
        frame.get_by_role("button", name="study.pdf", exact=True).click()
        expect(navigation).to_be_visible()
        frame.get_by_role("button", name="Studio", exact=True).click()
        expect(frame.get_by_text("Synthetic teaching example")).to_be_visible()
        comparison = frame.get_by_label("Synthetic action chunk comparison")
        baseline = comparison.locator(".studio-comparison-row").nth(0)
        current = comparison.locator(".studio-comparison-row").nth(1)
        expect(baseline).to_contain_text("3 actions continue uncorrected")
        expect(current).to_contain_text("0 actions continue uncorrected")
        frame.get_by_label("Planned actions after the slip").fill("5")
        expect(baseline).to_contain_text("5 actions continue uncorrected")
        expect(current).to_contain_text("0 actions continue uncorrected")
        frame.get_by_label("Enable verifier").uncheck()
        expect(current).to_contain_text("5 actions continue uncorrected")
        frame.get_by_label("Enable verifier").check()
        expect(current).to_contain_text("0 actions continue uncorrected")
        frame.get_by_role("button", name="Next step").click()
        frame.get_by_role("button", name="Next step").click()
        expect(frame.get_by_role("button", name="Next step")).to_be_disabled()
        frame.get_by_label("Check and retry the grasp").check()
        frame.get_by_role("button", name="Reveal", exact=True).click()
        expect(frame.get_by_role("status").filter(has_text="matches")).to_be_visible()
        frame.get_by_role("button", name="Review and save prediction").click()
        dialog = frame.get_by_role("dialog", name="Review change")
        expect(dialog).to_contain_text("checks and retries")
        dialog.get_by_role("button", name="Confirm", exact=True).click()
        expect(frame.get_by_text("Saved to this workspace.")).to_be_visible()
        frame.get_by_role("button", name="Next step").click()
        expect(frame.get_by_role("heading", name="Check and retry")).to_be_visible()
        frame.get_by_label("Intervention threshold").fill("80")
        expect(current).to_contain_text("5 actions continue uncorrected")
        frame.get_by_role("button", name="Next step").click()
        frame.get_by_role("button", name="Next step").click()
        frame.get_by_label("Continue toward the tray").check()
        frame.get_by_role("button", name="Reveal", exact=True).click()
        frame.get_by_role("button", name="Next step").click()
        expect(frame.get_by_role("heading", name="Continue the sequence")).to_be_visible()
        assert frame.locator("html").evaluate("el => el.scrollWidth <= el.clientWidth")
        page.reload()
        expect(frame.get_by_role("button", name="Updates", exact=True)).to_be_enabled()
        frame.get_by_role("button", name="Updates", exact=True).click()
        expect(frame.get_by_text("The robot checks and retries the grasp.")).to_be_visible()
        assert not errors, errors
        print("PASS synthetic chunk comparison, verifier and threshold branches, review/save and independent readback at 390px")
        browser.close()


if __name__ == "__main__":
    with fixture("tests/paper-browser-seed.ts") as (base, _):
        check(base)
