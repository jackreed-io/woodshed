"""Render the share picture: python3 marketing/card.py (needs playwright)."""
from pathlib import Path
from playwright.sync_api import sync_playwright

here = Path(__file__).resolve().parent
css = (here.parent / "dist/assets")
with sync_playwright() as p:
    page = p.chromium.launch().new_page(viewport={"width": 1200, "height": 630})
    page.goto((here / "card.html").as_uri())
    for f in css.glob("*.css"):
        page.add_style_tag(url=f.as_uri())
    page.add_style_tag(content=":root{color-scheme:normal} body{display:block!important;min-height:0!important;background:#14161b!important} h1,.t div{font-family:var(--disp)!important;font-weight:900!important;color:#f7edd8} html{font-size:16px}")
    page.evaluate("document.documentElement.dataset.look='torn'")
    page.wait_for_timeout(600)
    page.screenshot(path=here.parent / "public/share.jpg", type="jpeg", quality=88)
