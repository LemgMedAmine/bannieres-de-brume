"""Mesures comparables avant/après : même Chrome, carte, unités et pas fixes."""
import json
import sys
import threading
from http.server import ThreadingHTTPServer
from check_browser import ROOT, QuietHandler
from playwright.sync_api import sync_playwright

sys.stdout.reconfigure(encoding='utf-8')
label=sys.argv[1] if len(sys.argv)>1 else 'current'
server=ThreadingHTTPServer(('127.0.0.1',0),QuietHandler)
threading.Thread(target=server.serve_forever,daemon=True).start()
with sync_playwright() as p:
    browser=p.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True)
    page=browser.new_page(viewport={'width':1440,'height':960},device_scale_factor=1)
    page.goto(f'http://127.0.0.1:{server.server_port}/')
    page.wait_for_function('window.battle!==undefined')
    report=page.evaluate('''() => {
        noLoop();const {game:g,renderer:r,camera:c}=battle;
        const percentile=(a,q)=>a.slice().sort((a,b)=>a-b)[Math.min(a.length-1,Math.floor(a.length*q))];
        const results=[];
        for(const debug of [false,true])for(const kind of ['cloudy','rain','fog','wind','snow','sun']){
            g.loadLevel(2);g.weather.set(kind);g.start();g.commander.hp=g.commander.maxHp=1e8;g.enemyCommander.hp=g.enemyCommander.maxHp=1e8;
            c.zoom=.74;c.center({x:1630,y:1100});g.select('all');g.command(1630,1100);Vehicle.debug=debug;
            const sim=[],render=[];
            for(let i=0;i<210;i++){
                let t=performance.now();g.tick(1/60);g.tick(1/60);sim.push(performance.now()-t);
                t=performance.now();r.draw(1/60);render.push(performance.now()-t);
            }
            const mean=a=>a.reduce((n,v)=>n+v,0)/a.length;
            results.push({weather:kind,debug,units:g.units.length,simMean:mean(sim),simP95:percentile(sim,.95),renderMean:mean(render),renderP95:percentile(render,.95),searches:g.navigation.searches});
        }
        Vehicle.debug=false;return {viewport:[width,height],deviceScaleFactor:devicePixelRatio,results};
    }''')
    page.reload();page.wait_for_function('window.battle!==undefined')
    report['frames']=page.evaluate('''()=>new Promise(resolve=>{
        const {game:g,renderer:r}=battle;g.loadLevel(2);g.weather.set('rain');g.start();
        const original=r.draw,times=[];let last=performance.now(),warmup=10;
        r.draw=function(...args){const now=performance.now();if(warmup-->0)last=now;else{times.push(now-last);last=now;}original.apply(this,args);
            if(times.length>=120){r.draw=original;times.sort((a,b)=>a-b);resolve({frames:times.length,median:times[Math.floor(times.length*.5)],p95:times[Math.floor(times.length*.95)],over25ms:times.filter(t=>t>25).length});}
        };
    })''')
    browser.close()
server.shutdown()
(ROOT/'artifacts'/('performance-'+label+'.json')).write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
print(json.dumps(report,ensure_ascii=False,indent=2))
