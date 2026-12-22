import base64,pathlib
from playwright.sync_api import sync_playwright
with sync_playwright() as engine:
    browser=engine.chromium.launch(executable_path='/usr/bin/chromium',args=['--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    page=browser.new_page(viewport={'width':1440,'height':900})
    page.on('pageerror',lambda e:print(e))
    page.goto('http://127.0.0.1:3000/?plate')
    page.wait_for_selector('body[data-ready=true]',timeout=70000)
    def save(path,data):
        pathlib.Path(path).write_bytes(base64.b64decode(data.split(',')[1]))
    save('public/poster.webp',page.evaluate('document.querySelector("#model").toDataURL("image/webp",.965)'))
    print('poster captured',flush=True)
    save('public/photos/plate.webp',page.evaluate('window.plate(-.195,1.601,34.093,-.205,14.629,54.8,1440,1080)'))
    print('plate captured',flush=True)
    browser.close()
