from playwright.sync_api import sync_playwright
from pathlib import Path
from hashlib import sha256
import time,sys
offline='--offline' in sys.argv
use_mobile='--mobile' in sys.argv
base=Path('独乐寺观音阁·三维图录.html').absolute().as_uri() if offline else 'http://127.0.0.1:3000/'
Path('scratch').mkdir(exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    w,h=(390,844) if use_mobile else (1080,740)
    p=b.new_page(viewport={'width':w,'height':h},has_touch=use_mobile, is_mobile=use_mobile,accept_downloads=True)
    errors=[]
    p.on('pageerror',lambda e: errors.append(e.stack))
    p.on('console',lambda m:errors.append(m.text) if m.type=='error' else None)
    if offline:p.context.set_offline(True)
    t=time.monotonic()
    if offline and '--file' not in sys.argv:
        p.set_content(Path('独乐寺观音阁·三维图录.html').read_text())
    else:
        p.goto(base)
    p.wait_for_selector('body[data-ready="true"]',timeout=90000)
    print('ready','offline HTML' if offline else base,time.monotonic()-t,flush=True)
    p.screenshot(path='scratch/verify-'+str(w)+'.png')
    with p.expect_download() as dl:p.click('#download')
    assert sha256(dl.value.path().read_bytes()).digest()==sha256(Path('独乐寺观音阁.glb').read_bytes()).digest()
    print('download ok',flush=True)
    p.click('#photos')
    assert p.locator('#tabs button').count()==13
    for i in range(p.locator('#tabs button').count()):
        p.locator('#tabs button').nth(i).click()
        p.wait_for_function('document.querySelector("#real").complete && document.querySelector("#real").naturalWidth>0')
        if i==0:
            p.locator('#swipe').fill('64')
            assert p.eval_on_selector('#sheet img','img=>img.naturalWidth')>0
            p.screenshot(path='scratch/check-photo-'+str(w)+'.png')
    p.locator('#album .dismiss').click()
    p.click('#about');p.locator('#info .dismiss').click()
    p.click('#layers')
    assert p.locator('#parts input:checked').count()==8
    p.locator('#parts input').first.uncheck()
    p.click('#showAll')
    assert p.locator('#parts input:checked').count()==8
    p.click('#clay');p.click('#cut');p.locator('#offset').fill('2.5');p.locator('#spread').fill('35')
    p.locator('#layersPanel .close').click()
    p.click('#sun');p.locator('#el').fill('17')
    assert p.inner_text('#elVal')=='17°'
    p.click('#defaultSun');p.click('#sun')
    print('panels ok',flush=True)
    p.click('#home')
    for mode in ['front','section','joint','plaque','beasts','top','deity','all']:
        p.click('[data-mode="'+mode+'"]')
        p.wait_for_selector('body[data-family="'+mode+'"]')
        if mode=='front':p.locator('#options button').nth(1).click()
        if mode in ['plaque','beasts']:
            options=p.locator('#options button')
            expected=['上檐匾额','下檐匾额','内匾'] if mode=='plaque' else ['东南上檐','西南上檐','东南下檐','西南下檐','套兽']
            assert p.locator('#options').evaluate('e=>e.getBoundingClientRect().width<=innerWidth')
            for i,title in enumerate(expected):
                options.nth(i).click()
                p.click('#photos')
                assert p.inner_text('#photoName')==title
                p.locator('#album .dismiss').click()
            assert p.get_attribute('#cut','aria-pressed')==('true' if mode=='plaque' else 'false')
        if mode=='deity':p.locator('#options button').nth(1).click()
    p.click('#plus');p.click('#minus');p.click('#spin');p.click('#spin')
    if use_mobile:p.touchscreen.tap(w/2,h/2)
    else:
        start=p.get_attribute('#needle','transform')
        p.mouse.move(w/2,h/2);p.mouse.down();p.mouse.move(w*.7,h/2);p.mouse.up()
        p.wait_for_function('t=>document.querySelector("#needle").getAttribute("transform")!=t',arg=start)
        p.mouse.wheel(0,-50)
    p.click('#home')
    print('navigation ok, errors:',errors,flush=True)
    b.close()
    assert not errors
