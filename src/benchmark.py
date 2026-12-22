"""Three isolated Chromium loads over the same throttled HTTP connection."""
from playwright.sync_api import sync_playwright
from statistics import median
from sys import argv
import json
url=argv[1] if len(argv)>1 else 'http://127.0.0.1:3000/'
times=[]
with sync_playwright() as pw:
    for i in range(3):
        browser=pw.chromium.launch(executable_path='/usr/bin/chromium',args=['--no-sandbox','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'])
        page=browser.new_page(viewport={'width':960,'height':660})
        cdp=page.context.new_cdp_session(page)
        cdp.send('Network.enable')
        cdp.send('Network.setCacheDisabled',{'cacheDisabled':True})
        cdp.send('Network.emulateNetworkConditions',{'offline':False,'latency':40,'downloadThroughput':1250000,'uploadThroughput':1250000})
        page.add_init_script("""new MutationObserver((_,o)=>{
            if(document.body?.dataset.ready==='true'){
                window.interactive=performance.now();o.disconnect()
            }
        }).observe(document,{attributes:true,attributeFilter:['data-ready'],subtree:true})""")
        requests=[]
        page.on('request',lambda r: requests.append(r.url.split('/')[-1]) if r.url.startswith('http') else None)
        page.on('pageerror',lambda e: print(e,flush=True))
        page.goto(url,wait_until='domcontentloaded',timeout=90000)
        page.wait_for_selector('body[data-ready="true"]',timeout=90000)
        page.wait_for_timeout(780)
        data=page.evaluate("""()=>({ready_ms:Math.round(window.interactive),
          bytes:performance.getEntries().filter(e=>['navigation','resource'].includes(e.entryType)&&e.responseEnd<=window.interactive).reduce((a,e)=>a+e.encodedBodySize,0),
          poster_ms:Math.round(performance.getEntriesByName(new URL('poster.webp',location).href)[0].responseEnd)})""")
        data['requests']=requests
        print(json.dumps(data),flush=True)
        times.append(data['ready_ms'])
        browser.close()
print('median ready_ms',median(times),flush=True)
