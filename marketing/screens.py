"""Remakes the store screenshots and the link-preview card from the running app.

    npm run build && npm run preview &      (serves http://localhost:4173)
    python3 marketing/screens.py

Each picture is a real screen of the app, captured at phone size, under a headline.
Output: marketing/store/*.jpg (1290 x 2796, the App Store's 6.7-inch size) and marketing/social-card.png (1200 x 630).
"""
import base64, datetime, pathlib, sys
from playwright.sync_api import sync_playwright

URL = sys.argv[1] if len(sys.argv) > 1 else 'http://localhost:4173/'
HERE = pathlib.Path(__file__).parent
OUT = HERE / 'store'
RAW = pathlib.Path('/tmp/mk')
RAW.mkdir(exist_ok=True)
OUT.mkdir(exist_ok=True)
W, H = 430, 932


def day(n):
    return (datetime.date.today() - datetime.timedelta(days=n)).isoformat()


def start(ctx, inst):
    pg = ctx.new_page()
    pg.goto(URL)
    pg.wait_for_selector('.welcome')
    pg.evaluate("localStorage.setItem('woodshed.coach.v1','done')")
    pg.click(f'.ic-{inst} >> nth=0')
    pg.wait_for_selector('.tabs')
    return pg


def night(pg):
    pg.click('.tabs button:has-text("Songs")')
    pg.click('.go-jam')
    pg.wait_for_selector('.night-canvas')
    pg.wait_for_timeout(300)
    hide_loop(pg)


def hide_loop(pg):
    if pg.locator('.paused-loop-close').count():
        pg.locator('.paused-loop-close').click()


def close_menu(pg):
    if pg.locator('.nm-close').count():
        pg.locator('.nm-close').first.click()
    pg.wait_for_timeout(200)


def capture(scenes):
    with sync_playwright() as p:
        b = p.chromium.launch()
        new = lambda: b.new_context(viewport={'width': W, 'height': H}, device_scale_factor=3)

        # 1 clarinet, night view, staff and fingerings
        ctx = new(); pg = start(ctx, 'clarinet'); night(pg)
        pg.click('.night-bar .night-play'); pg.wait_for_timeout(4200)
        pg.screenshot(path=str(RAW / 'clarinet.png')); ctx.close()

        # 2 guitar: shapes on top, the neck below, coloured by job
        ctx = new(); pg = start(ctx, 'guitar'); night(pg)
        pg.click('button:has-text("Menu")'); pg.click('.nm-tabs button:has-text("Look")'); pg.click('.night-menu .tile:has-text("By note")')
        pg.click('.nm-tabs button:has-text("Play")'); pg.click('.night-menu .tile:has-text("Drop 2")')
        close_menu(pg); hide_loop(pg)
        pg.click('.night-bar .night-play'); pg.wait_for_timeout(2450)
        pg.screenshot(path=str(RAW / 'guitar.png')); ctx.close()

        # 3 piano: Night Keys
        ctx = new(); pg = start(ctx, 'piano'); night(pg)
        pg.click('.night-bar .night-play'); pg.wait_for_timeout(5200)
        pg.screenshot(path=str(RAW / 'keys.png')); ctx.close()

        # 4 the chart with its keys coloured
        ctx = new(); pg = start(ctx, 'piano')
        pg.click('.song-pick .song-open'); pg.click('.lib-row:has-text("All The Things You Are") .lib-song'); pg.wait_for_timeout(500)
        pg.click('.play'); pg.wait_for_timeout(3600)
        pg.screenshot(path=str(RAW / 'chart.png')); ctx.close()

        # 5 learn it in pieces
        ctx = new(); pg = start(ctx, 'clarinet'); night(pg)
        pg.click('button:has-text("Menu")'); pg.click('.night-menu .tile:has-text("Sight-read")'); pg.wait_for_timeout(200)
        for lv in range(1, 6):
            pg.click(f'.night-menu .tile:has-text("Level {lv}")'); pg.wait_for_timeout(100)
            if pg.locator('.sight-piece:has-text("Ode to Joy")').count(): break
        pg.locator('.sight-piece:has-text("Ode to Joy")').click(); pg.wait_for_timeout(400); hide_loop(pg)
        pg.click('button:has-text("In pieces")'); pg.wait_for_timeout(300)
        pg.click('button:has-text("Comfortable")'); pg.wait_for_timeout(300)
        pg.click('.night-bar .night-play'); pg.wait_for_timeout(3600)
        pg.screenshot(path=str(RAW / 'pieces.png')); ctx.close()

        # 6 the practice record
        ctx = new(); pg = start(ctx, 'clarinet')
        days = {day(0): {'secs': 720, 'what': {'Autumn Leaves': 480, 'Scales and drills': 240}}, day(1): {'secs': 900, 'what': {'Autumn Leaves': 900}}, day(2): {'secs': 660, 'what': {'Sight-reading': 660}}, day(4): {'secs': 1260, 'what': {'Misty': 700, 'Changes lab': 560}}, day(5): {'secs': 840, 'what': {'Bye Bye Blackbird': 840}}, day(6): {'secs': 610, 'what': {'Scales and drills': 610}}}
        pg.evaluate('(d)=>window.__woodshedPractice.replace({goal:10,days:d})', days)
        pg.click('.today-main'); pg.wait_for_timeout(400)
        pg.screenshot(path=str(RAW / 'record.png')); ctx.close()
        b.close()


SCENES = [
    ('1-see-what-to-play', 'clarinet', 'See what to play', 'The notes that fit each chord, with the fingering under every one.'),
    ('2-guitar-neck', 'guitar', 'Shapes on top,\nthe neck below', 'Every dot says its job: root, 3rd, 7th, 9th.'),
    ('3-night-keys', 'keys', 'Voicings fall\nonto the keys', 'The chord now, the chord next, and where your hands go.'),
    ('4-the-band', 'chart', 'A band in any key', 'Any tempo. The chart shows each key the tune moves through.'),
    ('5-in-pieces', 'pieces', 'Learn it in pieces', 'Loop two bars. Join them up. Then make it your own.'),
    ('6-ten-minutes', 'record', 'Ten minutes a day', 'A goal, a streak, and one day off a week.'),
]

LOGO = (HERE.parent / 'public' / 'favicon.svg').read_text()


def b64(path):
    return 'data:image/png;base64,' + base64.b64encode(path.read_bytes()).decode()


def compose():
    with sync_playwright() as p:
        b = p.chromium.launch()
        pg = b.new_page(viewport={'width': 1290, 'height': 2796})
        for name, raw, head, sub in SCENES:
            pg.set_content(f'''<html><body style="margin:0;width:1290px;height:2796px;overflow:hidden;font-family:Inter,system-ui,-apple-system,sans-serif;color:#ece9e2;
              background:radial-gradient(120% 60% at 50% 0%, #3a2f7a 0%, #1b1838 42%, #0f0e1c 100%)">
              <div style="padding:150px 90px 0;text-align:center">
                <h1 style="margin:0;font-size:124px;line-height:1.04;letter-spacing:-3px;font-weight:800;white-space:pre-line">{head}</h1>
                <p style="margin:34px auto 0;font-size:52px;line-height:1.3;color:#c9c4f0;max-width:1000px">{sub}</p>
              </div>
              <div style="position:absolute;left:50%;transform:translateX(-50%);top:{760 if chr(10) in head else 640}px;width:1040px;border-radius:86px;overflow:hidden;border:10px solid #2d2a4d;box-shadow:0 50px 140px rgba(0,0,0,.6)">
                <img src="{b64(RAW / (raw + '.png'))}" style="display:block;width:100%"/>
              </div></body></html>''')
            pg.wait_for_timeout(200)
            pg.screenshot(path=str(OUT / f'{name}.jpg'), type='jpeg', quality=92)
        # the card shown when the link is shared
        pg.set_viewport_size({'width': 1200, 'height': 630})
        pg.set_content(f'''<html><body style="margin:0;width:1200px;height:630px;overflow:hidden;font-family:Inter,system-ui,sans-serif;color:#ece9e2;background:radial-gradient(90% 120% at 0% 0%, #3a2f7a 0%, #1b1838 50%, #0f0e1c 100%)">
          <div style="position:absolute;left:70px;top:84px;width:560px">
            <div style="display:flex;align-items:center;gap:18px"><div style="width:76px;height:76px">{LOGO}</div><b style="font-size:44px">Woodshed</b></div>
            <h1 style="margin:44px 0 0;font-size:86px;line-height:1.02;letter-spacing:-2px;font-weight:800">See what<br/>to play.</h1>
            <p style="margin:26px 0 0;font-size:30px;line-height:1.35;color:#c9c4f0">A practice band that shows you the notes. Clarinet, guitar, bass and piano.</p>
          </div>
          <div style="position:absolute;right:-30px;top:60px;width:330px;border-radius:40px;overflow:hidden;border:6px solid #2d2a4d;transform:rotate(4deg);box-shadow:0 30px 80px rgba(0,0,0,.6)"><img src="{b64(RAW / 'keys.png')}" style="display:block;width:100%"/></div>
          <div style="position:absolute;right:270px;top:120px;width:300px;border-radius:38px;overflow:hidden;border:6px solid #2d2a4d;transform:rotate(-5deg);box-shadow:0 30px 80px rgba(0,0,0,.6)"><img src="{b64(RAW / 'guitar.png')}" style="display:block;width:100%"/></div>
          </body></html>''')
        pg.wait_for_timeout(200)
        pg.screenshot(path=str(HERE / 'social-card.png'))
        b.close()


if __name__ == '__main__':
    capture(SCENES)
    compose()
    print('wrote', len(SCENES), 'store screenshots and the social card')
