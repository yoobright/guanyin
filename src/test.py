from playwright.sync_api import sync_playwright
from pathlib import Path
import time,sys
offline='--offline' in sys.argv
use_mobile='--mobile' in sys.argv
base=Path('独乐寺观音阁·三维图录.html').absolute().as_uri() if offline else 'http://127.0.0.1:3000/'
Path('scratch').mkdir(exist_ok=True)
with sync_playwright() as pw:
    b=pw.chromium.launch(executable_path='/usr/bin/chromium',headless=True,args=['--no-sandbox','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    w,h=(390,844) if use_mobile else (1080,740)
    p=b.new_page(viewport={'width':w,'height':h},has_touch=use_mobile, is_mobile=use_mobile)
    p.set_default_timeout(90000)
    errors=[]
    requests=[]
    p.on('request',lambda r:requests.append(r.url.split('/')[-1]) if r.url.startswith('http') else None)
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
    assert p.locator('#download, [download]').count()==0
    assert '下载' not in p.locator('body').inner_text()
    assert not any(u.startswith(('plate.webp','ornaments.glb','wood.glb','boards.glb','statue.glb')) for u in requests)
    if not offline:assert requests.count('guanyin.glb.gz')==1,requests
    print('overview ok, requests',requests,flush=True)
    p.click('#photos')
    assert p.locator('#tabs button').count()==30
    for i in range(p.locator('#tabs button').count()):
        p.locator('#tabs button').nth(i).dispatch_event('click')
        if p.inner_text('#photoName')=='山花与瓦口':
            assert p.locator('#fieldLinks a').count()==3 and not p.is_visible('#photoArea')
            continue
        if p.inner_text('#photoName')=='北面实拍':
            assert p.locator('#fieldLinks a').count()==4 and not p.is_visible('#photoArea')
            continue
        if p.inner_text('#photoName')=='东山两角':
            assert p.locator('#fieldLinks a').count()==3 and p.is_visible('#photoArea')
        if p.inner_text('#photoName')=='檐角风铎':
            assert p.inner_text('#author').startswith('Patrick20242023')
            assert '东南上檐' in p.inner_text('#description')
        if p.inner_text('#photoName')=='东正吻':
            assert p.inner_text('#license')=='CC BY-SA 3.0'
        p.wait_for_function('document.querySelector("#real").complete && document.querySelector("#real").naturalWidth>0')
        if i==0:
            p.locator('#swipe').fill('64')
            p.wait_for_function('document.querySelector("#sheet img").naturalWidth>0')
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
    assert p.is_visible('#restore')
    p.click('#restore')
    assert not p.is_visible('#restore') and p.get_attribute('#clay','aria-pressed')=='false'
    p.click('#sun');p.locator('#el').fill('17')
    assert p.inner_text('#elVal')=='17°'
    p.click('#defaultSun');p.click('#sun')
    print('panels ok',flush=True)
    p.click('#home')
    for mode in ['front','section','joint','plaque','beasts','top','deity','all']:
        p.click('[data-mode="'+mode+'"]')
        p.wait_for_selector('body[data-family="'+mode+'"]')
        if mode=='front':
            p.locator('#options button').last.click()
            p.click('#photos')
            assert p.inner_text('#photoName')=='月台踏道'
            p.click('#match')
            assert p.inner_text('#active')=='月台踏道'
            p.locator('#options button').nth(1).click()
        key={'section':'statue','joint':'wood','beasts':'ornaments','plaque':'boards'}.get(mode)
        if key:p.wait_for_function('key=>document.body.dataset[key]==="ready"',arg=key,timeout=50000)
        if mode=='joint':
            options=p.locator('#options button')
            assert options.all_inner_texts()==['上檐柱头','东南转角','下檐铺作','栱眼壁','平座','山面铺作','檐柱','柱础','撑柱']
            assert p.locator('#options').evaluate('e=>e.getBoundingClientRect().width<=innerWidth')
            for i,title in enumerate(['上檐铺作','檐角撑柱','下檐与柱','栱眼壁','平座勾栏','东山两角','下檐与柱','门侧柱脚','檐角撑柱']):
                options.nth(i).dispatch_event('click')
                p.dispatch_event('#photos','click')
                assert p.inner_text('#photoName')==title
                page={'上檐铺作':91,'下檐与柱':74,'栱眼壁':78,'平座勾栏':6,'东山两角':82}.get(title)
                if page:
                    assert p.get_attribute('#description a','href').endswith('?page='+str(page))
                p.dispatch_event('#album .dismiss','click')
            print('timber views ok',flush=True)
        if mode in ['plaque','beasts']:
            options=p.locator('#options button')
            expected=['上檐匾额','下檐匾额','内匾','隔扇与楹联'] if mode=='plaque' else ['东南上檐','西南上檐','北面实拍','北面实拍','东南下檐','西南下檐','北面实拍','北面实拍','套兽','东南下檐','东南下檐']
            assert p.locator('#options').evaluate('e=>e.getBoundingClientRect().width<=innerWidth')
            assert options.count()==len(expected)
            for i,title in enumerate(expected):
                options.nth(i).dispatch_event('click')
                p.dispatch_event('#photos','click')
                assert p.inner_text('#photoName')==title
                if title=='北面实拍':
                    assert p.locator('#fieldLinks a').count()==4
                    assert not p.is_visible('#photoArea')
                if mode=='beasts':
                    assert p.get_attribute('#description a','href').endswith('?page=110')
                if title=='隔扇与楹联':
                    assert p.get_attribute('body','data-wood')=='ready'
                assert p.get_attribute('#cut','aria-pressed')==('true' if title=='内匾' else 'false')
                p.dispatch_event('#album .dismiss','click')
        if mode=='top':
            options=p.locator('#options button')
            assert options.all_inner_texts()==['歇山顶','山花','西正吻','东正吻','脊心小亭','上檐瓦当','下檐瓦当','风铎']
            assert p.locator('#options').evaluate('e=>e.getBoundingClientRect().width<=innerWidth')
            for i,title in [(1,'山花与瓦口'),(2,'西正吻'),(3,'东正吻'),(4,'脊心小亭'),(5,'上檐瓦当'),(6,'下檐瓦当'),(7,'檐角风铎')]:
                options.nth(i).dispatch_event('click')
                p.dispatch_event('#photos','click')
                assert p.inner_text('#photoName')==title
                assert p.locator('#description a').get_attribute('href').endswith('?page=7' if i==1 else '?page=110')
                p.dispatch_event('#album .dismiss','click')
            for i,key in [(5,'wadang'),(6,'lowtiles')]:
                options.nth(i).click()
                assert p.inner_text('#active')==('上檐瓦当' if i==5 else '下檐瓦当')
                if not offline:assert p.url.endswith('#'+key)
            print('tile views ok',flush=True)
        if mode=='deity':
            options=p.locator('#options button')
            assert options.all_inner_texts()==['全像','面部','莲座','阁内仰望','藻井']
            for i,title in enumerate(options.all_inner_texts()):
                options.nth(i).dispatch_event('click')
                assert p.inner_text('#active')==title
                assert p.locator('#parts input:checked').count()==(8 if i>=3 else 1)
                assert p.get_attribute('#cut','aria-pressed')=='false'
            p.click('#photos')
            assert p.inner_text('#photoName')=='十一面观音'
            assert p.get_attribute('#description a','href').endswith('?page=8')
            p.click('#match')
            assert p.inner_text('#active')=='藻井'
            print('statue and interior presets ok',flush=True)
    p.click('#plus');p.click('#minus');p.click('#spin');p.click('#spin')
    if use_mobile:p.touchscreen.tap(w/2,h/2)
    else:
        start=p.get_attribute('#needle','transform')
        p.mouse.move(w/2,h/2);p.mouse.down();p.mouse.move(w*.7,h/2);p.mouse.up()
        p.wait_for_function('t=>document.querySelector("#needle").getAttribute("transform")!=t',arg=start)
        p.mouse.wheel(0,-50)
    p.click('#home')
    if offline:assert not requests,requests
    else:
        for key in ['guanyin','wood','statue','boards','ornaments']:
            assert requests.count(key+'.glb.gz')==1,requests
    print('navigation ok, errors:',errors,flush=True)
    b.close()
    assert not errors
