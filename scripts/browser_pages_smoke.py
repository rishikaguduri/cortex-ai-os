"""Optional Playwright smoke test for a GitHub Pages subdirectory build."""
import os
import tempfile
import shutil
from pathlib import Path
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer
from functools import partial
from threading import Thread
from playwright.sync_api import sync_playwright, expect

ROOT = Path(__file__).resolve().parents[1]


def main():
    with tempfile.TemporaryDirectory() as directory:
        web = Path(directory) / "cortex-ai-os"
        shutil.copytree(ROOT / "frontend" / "dist-pages", web)
        server = ThreadingHTTPServer(("127.0.0.1", 0), partial(SimpleHTTPRequestHandler, directory=directory))
        Thread(target=server.serve_forever, daemon=True).start()
        url = f"http://127.0.0.1:{server.server_port}/cortex-ai-os/"
        try:
            with sync_playwright() as playwright:
                options = {"headless": True}
                if os.getenv("CORTEX_CHROMIUM_EXECUTABLE"):
                    options.update(executable_path=os.environ["CORTEX_CHROMIUM_EXECUTABLE"],
                                   args=["--no-sandbox", "--disable-gpu", "--single-process", "--no-zygote"])
                browser = playwright.chromium.launch(**options)
                page = browser.new_page(viewport={"width": 1440, "height": 1000})
                errors, api_calls = [], []
                page.on("pageerror", lambda error: errors.append(str(error)))
                page.on("request", lambda request: api_calls.append(request.url) if "/api/" in request.url else None)
                page.goto(url, wait_until="networkidle")
                expect(page.get_by_role("heading", name="Cortex AI OS", exact=True, level=1)).to_be_visible()
                page.get_by_role("link", name="Try the live demo").click()
                expect(page.get_by_role("heading", name="Ask Cortex", exact=True)).to_be_visible()
                expect(page.get_by_text("Browser-only", exact=True)).to_be_visible()
                nav = page.get_by_role("navigation", name="Workspace")
                page.locator(".cx-query").get_by_role("button", name="Ask Cortex").click()
                expect(page.locator(".cx-answer-text").filter(has_text="Cortex retrieves evidence")).to_be_visible()
                page.locator("details.cx-source").first.locator("summary").click()
                expect(page.locator("details.cx-source").first.locator("p")).to_be_visible()
                page.locator("details.cx-source").first.locator("summary").click()
                page.evaluate("window.scrollTo(0, 0)")
                if os.getenv("CORTEX_SCREENSHOT_DIR"):
                    dest = Path(os.environ["CORTEX_SCREENSHOT_DIR"])
                    dest.mkdir(parents=True, exist_ok=True)
                    page.screenshot(path=dest / "pages-demo.png", full_page=True)
                nav.get_by_role("button", name="Documents", exact=True).click()
                page.locator('input[type="file"]').set_input_files(
                    {"name": "test-note.txt", "mimeType": "text/plain",
                     "buffer": b"Project Aurora uses a solar-powered battery system."})
                page.get_by_role("button", name="Index document").click()
                expect(page.get_by_text("test-note.txt indexed into", exact=False)).to_be_visible()
                nav.get_by_role("button", name="Search", exact=True).click()
                page.get_by_label("Search query").fill("Aurora battery")
                page.get_by_role("button", name="Search documents").click()
                expect(page.locator(".cx-source-name").filter(has_text="test-note.txt")).to_be_visible()
                nav.get_by_role("button", name="Documents", exact=True).click()
                page.locator(".cx-doc").filter(has_text="test-note.txt").get_by_role("button", name="Summarize").click()
                expect(page.get_by_role("heading", name="Summarize test-note.txt")).to_be_visible()
                nav.get_by_role("button", name="History", exact=True).click()
                expect(page.get_by_role("heading", name="Summarize test-note.txt")).to_be_visible()
                page.set_viewport_size({"width": 390, "height": 844})
                assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth")
                page.reload(wait_until="networkidle")
                expect(page.get_by_role("heading", name="Ask Cortex", exact=True)).to_be_visible()
                nav.get_by_role("button", name="Documents", exact=True).click()
                expect(page.get_by_role("heading", name="Document library (1)")).to_be_visible()
                assert not errors, errors
                assert not api_calls, api_calls
                browser.close()
        finally:
            server.shutdown()
            server.server_close()
    print("GitHub Pages browser smoke test passed: subpath, sample, uploads, search, summary, history, mobile, reset, no backend requests.")


if __name__ == "__main__":
    main()
