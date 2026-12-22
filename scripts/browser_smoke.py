"""Optional browser smoke test. Build the frontend and install Playwright first."""
import os, socket, subprocess, sys, tempfile, time
from pathlib import Path
import httpx
from playwright.sync_api import sync_playwright, expect
root = Path(__file__).resolve().parents[1]
with socket.socket() as sock:
    sock.bind(("127.0.0.1", 0))
    port = sock.getsockname()[1]
base_url = f"http://127.0.0.1:{port}"
with tempfile.TemporaryDirectory() as tmp:
    env = dict(os.environ, DATABASE_URL="", CHAT_MODEL="", EMBEDDING_MODEL="", MODEL_BASE_URL="", MODEL_API_KEY="", CORTEX_DB_PATH=str(Path(tmp) / "test.db"), CORTEX_STATIC_DIR=str(root/"frontend/dist"))
    server = subprocess.Popen([sys.executable, "-m", "uvicorn", "cortex.main:app", "--host", "127.0.0.1", "--port", str(port)], cwd=root/"backend", env=env, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    try:
        with httpx.Client(trust_env=False) as client:
            for _ in range(30):
                try:
                    if client.get(base_url + "/api/health").status_code == 200:
                        break
                except httpx.HTTPError:
                    time.sleep(.25)
            else:
                raise RuntimeError("Local backend did not start")
        with sync_playwright() as p:
            browser_path = os.getenv("CORTEX_CHROMIUM_EXECUTABLE")
            launch_args = {"headless": True}
            if browser_path:
                launch_args.update(executable_path=browser_path, args=["--no-sandbox", "--disable-gpu", "--single-process", "--no-zygote"])
            browser = p.chromium.launch(**launch_args)
            page = browser.new_page(viewport={"width": 1440, "height": 1050})
            errors = []
            page.on("pageerror", lambda error: errors.append(str(error)))
            page.goto(base_url + "/", wait_until="networkidle")
            expect(page.get_by_role("heading", name="Cortex AI OS", exact=True, level=1)).to_be_visible()
            page.get_by_role("link", name="Launch Workspace").click()
            expect(page.get_by_role("heading", name="Welcome back")).to_be_visible()
            page.get_by_role("button", name="New to Cortex? Create an account").click()
            page.get_by_label("Email").fill("test@example.test")
            page.get_by_label("Password").fill("a-strong-demo-password")
            page.get_by_role("button", name="Create account", exact=True).click()
            expect(page.get_by_role("heading", name="Ask Cortex", exact=True)).to_be_visible()
            page.get_by_role("button", name="Upload a document").click()
            page.locator('input[type="file"]').set_input_files(str(root/"examples/cortex-notes.txt"))
            page.get_by_role("button", name="Index document").click()
            expect(page.get_by_text("cortex-notes.txt indexed into", exact=False)).to_be_visible(timeout=15000)
            nav = page.get_by_role("navigation", name="Workspace")
            nav.get_by_role("button", name="Ask Cortex", exact=True).click()
            page.get_by_label("Question").fill("How does Cortex retrieve evidence?")
            page.locator(".cx-query").get_by_role("button", name="Ask Cortex").click()
            expect(page.get_by_text("Relevant passages from your documents:", exact=False)).to_be_visible(timeout=10000)
            page.locator("details.cx-source").first.locator("summary").click()
            expect(page.locator("details.cx-source").first.locator("p")).to_be_visible()
            page.locator("details.cx-source").first.locator("summary").click()
            page.evaluate("window.scrollTo(0, 0)")
            if os.getenv("CORTEX_SCREENSHOT_DIR"):
                screenshot_dir = Path(os.environ["CORTEX_SCREENSHOT_DIR"])
                screenshot_dir.mkdir(parents=True, exist_ok=True)
                page.screenshot(path=screenshot_dir / "workspace.png", full_page=True)
            nav.get_by_role("button", name="Search", exact=True).click()
            page.get_by_label("Search query").fill("PostgreSQL")
            page.get_by_role("button", name="Search documents").click()
            expect(page.get_by_role("heading", name="matching excerpts", exact=False)).to_be_visible()
            nav.get_by_role("button", name="Documents", exact=True).click()
            page.get_by_role("button", name="Summarize").click()
            expect(page.get_by_role("heading", name="Summarize cortex-notes.txt")).to_be_visible()
            nav.get_by_role("button", name="History", exact=True).click()
            expect(page.get_by_role("heading", name="How does Cortex retrieve evidence?")).to_be_visible()
            expect(page.get_by_role("heading", name="Summarize cortex-notes.txt")).to_be_visible()
            page.set_viewport_size({"width":390,"height":844})
            page.evaluate("window.scrollTo(0, 0)")
            if os.getenv("CORTEX_SCREENSHOT_DIR"):
                page.screenshot(path=screenshot_dir / "workspace-mobile.png", full_page=True)
            assert page.evaluate("document.documentElement.scrollWidth <= window.innerWidth"), "Horizontal overflow on mobile"
            page.reload(wait_until="networkidle")
            expect(page.get_by_role("heading", name="Ask Cortex", exact=True)).to_be_visible()
            page.get_by_role("button", name="Sign out").click()
            expect(page.get_by_role("heading", name="Welcome back")).to_be_visible()
            assert not errors, errors
            browser.close()
        print("Browser E2E passed: landing, account, document upload, ask, citations, search, summary, history, mobile width, session persistence and logout.")
    finally:
        server.terminate()
        server.wait(timeout=5)
