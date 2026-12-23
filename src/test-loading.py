"""Exercise degraded networks, transparent gzip decoding and on-demand upgrades."""
from pathlib import Path
from gzip import decompress
from playwright.sync_api import sync_playwright

Path('scratch').mkdir(exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
    page=browser.new_page(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    page.set_default_timeout(60000)
    page.add_init_script('window.DecompressionStream=undefined')
    errors=[]
    page.on('pageerror',lambda e: errors.append(e.stack))
    loads=[]
    def supply(route):
        name=route.request.url.split('/')[-1]
        loads.append(name)
        if name=='guanyin.glb.gz':
            # Some hosts already expand .gz for the client.
            route.fulfill(body=decompress(Path('public',name).read_bytes()),content_type='model/gltf-binary')
        elif name=='wood.glb.gz' and loads.count(name)==1:
            route.fulfill(status=503,body='Unavailable')
        else:
            route.continue_()
    page.route('**/*.glb.gz',supply)
    page.goto('http://127.0.0.1:3000/')
    page.wait_for_selector('body[data-ready=true]')
    assert loads==['guanyin.glb.gz'],loads
    page.click('#layers')
    page.click('#clay')
    page.click('#layersPanel .close')
    page.click('[data-mode=joint]')
    page.wait_for_selector('body[data-wood=failed]')
    page.click('#plus')
    page.click('#minus')
    assert loads==['guanyin.glb.gz','wood.glb.gz'],loads
    assert page.get_attribute('body','data-ready')=='true'
    page.click('[data-mode=all]')
    page.wait_for_function('document.querySelector("#meters").innerText.includes("5 m") || document.querySelector("#meters").innerText.includes("10 m")')
    page.click('[data-mode=joint]')
    page.wait_for_selector('body[data-wood=ready]')
    page.screenshot(path='scratch/verify-mobile-joint.png')
    assert loads==['guanyin.glb.gz','wood.glb.gz','wood.glb.gz'],loads
    page.click('#options button:last-child')
    page.screenshot(path='scratch/verify-mobile-post.png')
    assert page.get_attribute('body','data-family')=='joint'
    page.set_viewport_size({'width':780,'height':500})
    page.goto('http://127.0.0.1:3000/?elevation#front')
    page.wait_for_selector('body[data-ready=true]')
    assert page.get_attribute('body','data-family')=='front'
    assert 'boards.glb.gz' not in loads,loads
    for _ in range(5):
        page.click('#plus')
    page.wait_for_selector('body[data-boards=ready]')
    assert loads.count('boards.glb.gz')==1,loads
    # Inspect the actual image uploads. A decoded but hidden detail mesh
    # will never reach texSubImage2D and must fail this test.
    page.add_init_script("""
      window.uploads=[]
      const proto=WebGL2RenderingContext.prototype
      for (const name of ['texImage2D','texSubImage2D']) {
        const upload=proto[name]
        proto[name]=function(...args){
          const src=args.at(-1)
          if(src?.width && src?.height) uploads.push([src.width,src.height])
          return upload.apply(this,args)
        }
      }
    """)
    # A background plaque, bracket or beast must not trigger a second
    # model download on entry to these self-contained details.
    start=len(loads)
    page.goto('http://127.0.0.1:3000/?eaves#wadang')
    page.wait_for_selector('body[data-ready=true]')
    for view,title in [('wadang','上檐瓦当'),('lowtiles','下檐瓦当'),('bell','风铎'),('steps','月台踏道')]:
        page.evaluate('key=>location.hash=key',view)
        page.wait_for_function("t=>document.querySelector('#active').textContent===t",arg=title)
        page.evaluate('()=>new Promise(cb=>requestAnimationFrame(()=>requestAnimationFrame(cb)))')
        assert loads[start:]==['guanyin.glb.gz'],loads
        if view in ['bell','steps','wadang']:
            page.screenshot(path='scratch/verify-mobile-'+view+'.png')
    print('Eave and stair presets use only the overview pack',flush=True)
    start=len(loads)
    page.goto('http://127.0.0.1:3000/?corner#beasts')
    page.wait_for_selector('body[data-ready=true][data-ornaments=ready]')
    page.wait_for_function('uploads.some(([w,h])=>w===3072 && h===3072)')
    page.wait_for_function('uploads.some(([w,h])=>w===1536 && h===1536)')
    page.wait_for_function('uploads.some(([w,h])=>w===512 && h===384)')
    assert sorted(loads[start:])==['guanyin.glb.gz','ornaments.glb.gz'],loads
    assert not page.is_visible('#refining')
    page.click('[data-mode=joint]')
    page.wait_for_selector('body[data-wood=ready]')
    page.wait_for_function('uploads.some(([w,h])=>w===2048 && h===2048)')
    page.wait_for_function('uploads.some(([w,h])=>w===1536 && h===1024)')
    assert loads[start:].count('wood.glb.gz')==1,loads
    start=len(loads)
    page.goto('http://127.0.0.1:3000/?interior#sanctum')
    page.wait_for_selector('body[data-ready=true][data-statue=ready]')
    page.wait_for_function('uploads.filter(([w,h])=>w===4096 && h===4096).length>=2')
    page.wait_for_function('uploads.some(([w,h])=>w===2048 && h===2048)')
    assert sorted(loads[start:])==['guanyin.glb.gz','statue.glb.gz'],loads
    print('WebGL texture uploads',page.evaluate('uploads'),flush=True)
    assert not errors,errors
    print('Transparent gzip, 503 fallback, retry, JS decompression, mobile controls and plaque zoom passed',flush=True)
    browser.close()
