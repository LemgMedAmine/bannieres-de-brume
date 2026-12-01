"""Visual regression for arena spectators and continuous sword/shield movement."""
import base64
import json
import threading
from http.server import ThreadingHTTPServer
from duel_checks import ROOT, QuietHandler, sync_playwright


def main():
    server=ThreadingHTTPServer(('127.0.0.1',0),QuietHandler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True)
            page=browser.new_page(viewport={'width':1440,'height':960})
            page.set_default_timeout(120000)
            errors=[]
            page.on('pageerror',lambda e:errors.append(str(e)))
            page.goto(f'http://127.0.0.1:{server.server_port}/?view=duel')
            page.wait_for_function('window.battle?.duel.ready')
            results=[]
            def check(name,expr,target=page):
                value=target.evaluate(expr);assert value, name
                results.append({'name':name,'pass':True});print('PASS '+name,flush=True)
            check('60 vrais soldats et au moins 48 sans panneau devant eux', '''() => {
                const r=battle.duel.renderer,T=r.T;let visible=0;
                for(const f of r.crowd){const v=new T.Vector3(f.pos.x,75,f.pos.y).project(r.camera),x=(v.x+1)*innerWidth/2,y=(1-v.y)*innerHeight/2;
                    if(Math.abs(v.x)<1&&Math.abs(v.y)<1&&document.elementFromPoint(x,y)?.closest('#duelHost'))visible++;}
                return r.crowd.length===60&&visible>=48&&r.crowdBatches.every(b=>b.weapons.count===30);
            }''')
            metrics=page.evaluate('''() => {
                const r=battle.duel.renderer,T=r.T;let maxTipStep=0,maxGripError=0,minLeftX=Infinity,maxRightX=-Infinity;
                for(const kit of ['aelis','kael','boss'])for(const kind of ['light','heavy','ultimate'])for(const stage of [1,2,3]){
                    const f=new DuelFighter(kit,0),e=r.characters.get(kit);f.facing=0;f.pos.set(0,0);f.combo=stage-1;f.comboWindow=1;f.startAttack(kind);let previous=null;
                    for(let n=0;n<=Math.ceil(f.attack.duration*60);n++){
                        f.attack.elapsed=Math.min(f.attack.duration,n/60);r.animateCharacter(f,1/60);
                        const tip=e.sword.localToWorld(new T.Vector3(0,77,0));if(previous)maxTipStep=Math.max(maxTipStep,tip.distanceTo(previous));previous=tip.clone();
                        const grip=e.sword.localToWorld(new T.Vector3(0,-11,0)),hand=e.bonesByName.RightHand.getWorldPosition(new T.Vector3());maxGripError=Math.max(maxGripError,hand.distanceTo(grip));
                        minLeftX=Math.min(minLeftX,e.root.worldToLocal(e.bonesByName.LeftHand.getWorldPosition(new T.Vector3())).x);
                        maxRightX=Math.max(maxRightX,e.root.worldToLocal(hand.clone()).x);
                    }
                }return {maxTipStep,maxGripError,minLeftX,maxRightX};
            }''')
            print(json.dumps(metrics),flush=True)
            assert metrics['maxTipStep']<55 and metrics['maxGripError']<.01 and metrics['minLeftX']>5 and metrics['maxRightX']<0,metrics
            results.append({'name':'Trajectoires continues, prise fixe et bras du bon côté sur les trois modèles','pass':True})
            check('Combats et changements de duel sur 160 secondes sans dérive ni valeurs invalides', '''() => {
                const r=battle.duel.renderer,T=r.T,c=new DuelCombat();c.mode='training';c.running=true;
                for(let n=0;n<9600;n++){
                    c.tick(1/60);
                    for(const f of [c.player,c.boss]){
                        r.animateCharacter(f,1/60);const e=r.characters.get(f.kit);
                        if(!e.sword.matrixWorld.elements.every(Number.isFinite)||!e.shield.matrixWorld.elements.every(Number.isFinite))return false;
                        const grip=e.sword.localToWorld(new T.Vector3(0,-11,0)),hand=e.bonesByName.RightHand.getWorldPosition(new T.Vector3());if(grip.distanceTo(hand)>.01)return false;
                    }
                }return c.level>1;
            }''')
            for kind in ['light','heavy','ultimate']:
                data=page.evaluate('''kind => {
                    const d=battle.duel,r=d.renderer,T=r.T;d.ready=false;const canvas=document.createElement('canvas');canvas.width=1760;canvas.height=720;const ctx=canvas.getContext('2d');
                    r.webgl.setSize(440,440);r.camera.aspect=1;r.camera.fov=43;r.camera.updateProjectionMatrix();r.camera.position.set(0,130,330);r.camera.lookAt(0,87,0);
                    for(const [row,kit]of ['aelis','kael','boss'].entries()){
                        const f=new DuelFighter(kit,0);f.pos.set(0,0);f.facing=0;f.startAttack(kind);const a=f.attack;
                        const times=[0,a.windup*.35,a.windup*.7,a.windup,a.windup+(a.duration-a.windup)*.25,a.windup+(a.duration-a.windup)*.5,a.windup+(a.duration-a.windup)*.8,a.duration];
                        for(const [col,time]of times.entries()){
                            for(const e of r.characters.values())e.root.visible=false;a.elapsed=time;r.animateCharacter(f,.05);r.webgl.render(r.scene,r.camera);
                            ctx.drawImage(r.webgl.domElement,col*220,row*240,220,220);ctx.fillStyle='#10212b';ctx.fillRect(col*220,row*240+220,220,20);ctx.fillStyle='#ffe6ae';ctx.font='12px sans-serif';ctx.fillText(kit+' '+kind+' '+time.toFixed(2)+'s',col*220+8,row*240+234);
                        }
                    }r.resize();d.ready=true;d.combat.reset();r.draw();return canvas.toDataURL('image/png').split(',')[1];
                }''',kind)
                (ROOT/f'artifacts/medieval-{kind}-frames.png').write_bytes(base64.b64decode(data))
            page.locator('#duelModeSelect').select_option('auto')
            page.locator('#duelStart').click()
            page.wait_for_timeout(1100)
            page.locator('#duelStart').click()
            page.screenshot(path=str(ROOT/'artifacts/medieval-arena-desktop.png'))
            page.wait_for_function('battle.audio.buffers.size===17')
            check('Deux musiques médiévales décodées et musique de combat sélectionnée', 'battle.audio.buffers.get("music").duration>40&&battle.audio.buffers.get("battleMusic").duration>60&&battle.audio.loops.get("battleMusic").level>0&&!battle.audio.loadFailed')
            mobile=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
            mobile.set_default_timeout(120000);mobile.on('pageerror',lambda e:errors.append(str(e)))
            mobile.goto(f'http://127.0.0.1:{server.server_port}/?view=duel');mobile.wait_for_function('window.battle?.duel.ready')
            mobile.screenshot(path=str(ROOT/'artifacts/medieval-arena-mobile.png'))
            check('Au moins 30 soldats dans le cadrage mobile, aucun débordement', '''() => {
                const r=battle.duel.renderer,T=r.T;return document.documentElement.scrollWidth===innerWidth&&r.crowd.filter(f=>{const v=new T.Vector3(f.pos.x,65,f.pos.y).project(r.camera);return Math.abs(v.x)<1&&Math.abs(v.y)<1;}).length>=30;
            }''',mobile)
            assert not errors,errors
            (ROOT/'artifacts/medieval-results.json').write_text(json.dumps({'results':results,'metrics':metrics,'errors':errors},ensure_ascii=False,indent=2),encoding='utf-8')
            browser.close()
    finally:
        server.shutdown()


if __name__=='__main__':main()
