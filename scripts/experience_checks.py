"""Exercise real audio output, mode help and hand-bound combat animation in Chrome."""
import json
import threading
from http.server import ThreadingHTTPServer

from duel_checks import ROOT, QuietHandler, sync_playwright


def main():
    server = ThreadingHTTPServer(('127.0.0.1', 0), QuietHandler)
    threading.Thread(target=server.serve_forever, daemon=True).start()
    url = f'http://127.0.0.1:{server.server_port}'
    results, errors = [], []
    try:
        with sync_playwright() as p:
            browser = p.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe', headless=True)
            page = browser.new_page(viewport={'width': 1440, 'height': 960})
            page.set_default_timeout(120000)
            page.on('pageerror', lambda e: errors.append(str(e)))

            def check(name, expression, target=page):
                assert target.evaluate(expression), name
                results.append({'name': name, 'pass': True})
                print('PASS '+name, flush=True)

            page.goto(url)
            page.wait_for_function('window.battle?.audio')
            check('Aucun AudioContext avant interaction', '!battle.audio.context')
            for mode, title in [('play', 'Bataille'), ('duel', 'Duel'), ('simulation', 'Simulation'), ('editor', 'Créer')]:
                page.locator(f'#startScreen [data-mode-help="{mode}"]').click()
                check('Aide distincte sans lancement : '+mode, f'battle.menu.home && document.querySelector("#modeHelpTitle").textContent.includes("{title}") && document.querySelector("#modeHelpSteps").children.length===4')
                page.keyboard.press('Escape')
            page.wait_for_function('battle.audio.buffers.size===17')
            check('Audio médiéval décodé, deux musiques et absence d’échec', 'battle.audio.context.state==="running" && !battle.audio.loadFailed && battle.audio.buffers.get("music").duration>40 && battle.audio.buffers.get("battleMusic").duration>60')
            page.screenshot(path=str(ROOT/'artifacts/experience-home.png'))
            page.locator('#startScreen [data-audio-open]').click()
            page.locator('#audio-music').fill('0')
            page.locator('#audio-ambience').fill('0')
            page.locator('#audioDialog [data-close]').first.click()
            # Observe actual mixed samples, not only calls to play().
            audible = page.evaluate('''async () => {
                const a=battle.audio,analyser=a.context.createAnalyser();analyser.fftSize=1024;
                a.master.connect(analyser);a.cooldowns.clear();a.play('parry');
                await new Promise(r=>setTimeout(r,100));const data=new Float32Array(1024);analyser.getFloatTimeDomainData(data);
                a.master.disconnect(analyser);return Math.max(...data.map(Math.abs))>.0001;
            }''')
            assert audible
            check('Signal audio réel des effets en sortie', 'true')
            page.locator('#startScreen [data-audio-open]').click()
            page.locator('#audio-muted').check()
            check('Muet coupe le gain et les voix immédiatement', 'battle.audio.preferences.muted && battle.audio.sources.size===0 && !battle.audio.play("hit")')
            page.locator('#audio-effects').fill('47')
            page.screenshot(path=str(ROOT/'artifacts/experience-audio.png'))
            page.reload()
            page.wait_for_function('window.battle?.audio')
            check('Volumes et muet restaurés au rechargement', 'battle.audio.preferences.muted && battle.audio.preferences.effects===.47 && document.getElementById("audio-muted").checked')
            page.locator('#homeDuel').click()
            page.wait_for_function('battle.duel.ready')
            page.locator('#duelStart').click()
            page.locator('.duel-header [data-mode-help]').click()
            frozen=page.evaluate('battle.duel.combat.time')
            page.keyboard.press('KeyJ')
            page.wait_for_timeout(250)
            check('Aide fige le duel et intercepte ses touches', f'battle.duel.active && battle.duel.combat.time==={frozen} && !battle.duel.combat.player.attack')
            page.screenshot(path=str(ROOT/'artifacts/experience-help.png'))
            page.keyboard.press('Escape')
            check('Échap ferme l’aide sans quitter le duel', 'battle.duel.active && !battle.modeHelp.dialog.open')
            page.locator('#duelStart').click()
            check('Attaques, bouclier, parade et résultat déclenchent leurs sons ; autre mode silencieux', '''() => {
                const d=battle.duel,a=battle.audio,c=d.combat,log=[],original=a.play;
                d.ready=false;a.play=function(name,options){log.push(name);return original.call(this,name,options);};
                try{
                    c.reset();c.running=true;c.player.pos.set(0,0);c.boss.pos.set(90,0);a.update();
                    c.player.startAttack('light');a.update();if(!log.includes('swing'))return false;
                    c.boss.blocking=true;c.boss.guardTime=.1;c.player.attack.elapsed=c.player.attack.windup;c.resolve(c.player,c.boss);a.update();if(!log.includes('parry'))return false;
                    c.player.stun=0;c.player.attack=null;c.player.startAttack('light');c.boss.guardTime=.5;
                    c.player.attack.elapsed=c.player.attack.windup;c.resolve(c.player,c.boss);a.update();if(!log.includes('shield'))return false;
                    const length=log.length;battle.game.onSound('hit',0,0);if(log.length!==length)return false;
                    c.finish(true);a.update();return log.includes('victory');
                }finally{a.play=original;c.reset();d.ready=true;d.refresh();}
            }''')
            check('Les équipements gardent leur prise sur tous les rigs et toutes les frappes', '''() => {
                const r=battle.duel.renderer,T=r.T;
                for(const kit of ['aelis','kael','boss']){
                    const f=new DuelFighter(kit,kit==='boss'?1:0),e=r.characters.get(kit);
                    for(const kind of ['light','heavy','ultimate'])for(const stage of [1,2,3]){
                        f.combo=stage-1;f.comboWindow=1;f.attack=null;f.startAttack(kind);
                        for(const p of [0,.1,.3,.6,.9,1]){
                            f.facing=p*2;f.attack.elapsed=p*f.attack.duration;r.animateCharacter(f,.1);
                            if(e.sword.quaternion.angleTo(e.swordGrip)>1e-6||e.shield.quaternion.angleTo(e.shieldGrip)>1e-6)throw new Error('Grip rotation '+kit+' '+e.sword.quaternion.length()+' '+e.shield.quaternion.length());
                            const hand=e.bonesByName.RightHand.getWorldPosition(new T.Vector3());
                            const grip=e.sword.localToWorld(new T.Vector3(0,-11,0));if(hand.distanceTo(grip)>.01)throw new Error('Grip position '+kit+' '+hand.distanceTo(grip));
                            const shield=e.root.worldToLocal(e.shield.getWorldPosition(new T.Vector3()));if(shield.z<5)throw new Error('Shield behind torso '+kit+' '+shield.z);
                        }
                    }
                }return true;
            }''')
            check('Contact des animations synchronisé avec les dégâts', '''() => {
                const r=battle.duel.renderer;
                for(const kit of ['aelis','kael','boss'])for(const kind of ['light','heavy','ultimate']){
                    const f=new DuelFighter(kit,0);f.startAttack(kind);f.attack.elapsed=f.attack.windup;r.animateCharacter(f,.1);
                    const e=r.characters.get(kit),tip=e.root.worldToLocal(e.sword.localToWorld(new r.T.Vector3(0,77,0)));
                    if(e.motion.contact!==1||tip.z<85||Math.abs(tip.x)>85)return false;
                }return true;
            }''')
            check('Garde figée sans accumulation de rotations', '''() => {
                const r=battle.duel.renderer,f=new DuelFighter('aelis',0);f.blocking=true;r.animateCharacter(f,.3);
                const e=r.characters.get('aelis'),before=e.bonesByName.LeftForeArm.quaternion.clone();
                for(let i=0;i<80;i++)r.animateCharacter(f,0);
                return before.angleTo(e.bonesByName.LeftForeArm.quaternion)<1e-6;
            }''')
            check('La chute continue après le résultat et se fige en pause', '''() => {
                const d=battle.duel,c=d.combat,r=d.renderer;c.reset();c.player.hp=0;c.player.alive=false;c.finished=true;r.presentationPaused=false;
                r.draw(.1);r.draw(.1);const e=r.characters.get(c.player.kit),time=e.current.time;
                r.presentationPaused=true;r.draw(.1);const ok=e.state==='death'&&time>0&&e.current.time===time;c.reset();r.presentationPaused=false;return ok;
            }''')
            # Show the real equipment in guard, windup and contact, with a useful camera.
            page.evaluate('''() => {
                const d=battle.duel,r=d.renderer;d.ready=false;d.combat.reset();
                for(const e of r.characters.values())e.root.visible=false;
                for(const [i,kit] of ['aelis','kael','boss'].entries()){
                    const f=new DuelFighter(kit,0);f.pos.set((i-1)*175,0);f.facing=.12;
                    if(i===0)f.blocking=true;else {f.startAttack(i===1?'light':'heavy');f.attack.elapsed=f.attack.windup;}
                    r.animateCharacter(f,.3);
                }
                r.camera.position.set(25,190,660);r.camera.lookAt(0,85,0);r.webgl.render(r.scene,r.camera);
            }''')
            page.locator('#duelHost canvas').screenshot(path=str(ROOT/'artifacts/experience-weapons.png'))
            page.evaluate('battle.duel.ready=true;battle.duel.combat.reset();battle.duel.renderer.draw()')
            page.locator('#duelExit').click()
            page.locator('#homePlay').click()
            check('Effets tactiques visibles sonorisés, hors écran et simulation muets', '''() => {
                const a=battle.audio,g=battle.game,phase=g.phase,original=a.play,log=[];
                a.play=function(name){log.push(name);return false;};
                try{
                    g.phase='battle';const camera=battle.camera,p=camera.unproject(camera.viewport.w/2,camera.viewport.h/2);g.effect(p.x,p.y,'hit');g.effect(p.x,p.y,'firestorm');
                    if(log.join()!=='hit,fire')return false;
                    g.effect(-100000,-100000,'hit');const training=new Game({training:true});let calls=0;training.onSound=()=>calls++;training.effect(0,0,'hit');
                    return log.length===2&&calls===0;
                }finally{a.play=original;g.phase=phase;}
            }''')
            page.locator('.mission-plaque [data-mode-help]').click()
            page.evaluate('document.activeElement.blur()')
            page.keyboard.press('Space')
            check('Aide tactique empêche le lancement accidentel de bataille', 'battle.game.phase==="deployment" && battle.modeHelp.dialog.open')
            page.keyboard.press('Escape')
            page.locator('#homeButton').click()
            page.locator('#homeSimulation').click()
            page.locator('#simulationSidebar [data-mode-help]').click()
            page.evaluate('document.activeElement.blur()')
            page.keyboard.press('Space')
            check('Aide de simulation bloque le lancement clavier', '!battle.simulation.running && battle.modeHelp.dialog.open')
            page.keyboard.press('Escape')
            page.locator('[data-sim-tab="settings"]').click()
            page.locator('#simEditScenario').click()
            page.locator('#scenarioDialog [data-mode-help]').click()
            check('Aide de l’éditeur au-dessus du dialogue sans le fermer', 'battle.simulation.editor.dialog.open && battle.modeHelp.dialog.open')
            page.keyboard.press('Escape')
            check('Fermer l’aide retrouve l’éditeur', 'battle.simulation.editor.dialog.open && !battle.modeHelp.dialog.open')

            mobile=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
            mobile.set_default_timeout(120000)
            mobile.on('pageerror', lambda e: errors.append(str(e)))
            mobile.goto(url)
            mobile.wait_for_function('window.battle?.modeHelp')
            check('Accueil mobile sans débordement', 'document.documentElement.scrollWidth===innerWidth',mobile)
            for mode in ['play','duel','simulation','editor']:
                mobile.locator(f'#startScreen [data-mode-help="{mode}"]').tap()
                check('Aide tactile : '+mode, 'battle.modeHelp.dialog.open && document.documentElement.scrollWidth===innerWidth',mobile)
                mobile.locator('#modeHelpDialog [data-close]').first.tap()
            mobile.screenshot(path=str(ROOT/'artifacts/experience-mobile-home.png'))
            mobile.locator('#homeDuel').tap()
            mobile.wait_for_function('battle.duel.ready')
            mobile.locator('.duel-header [data-mode-help]').tap()
            mobile.screenshot(path=str(ROOT/'artifacts/experience-mobile-help.png'))
            mobile.locator('#modeHelpDialog [data-close]').first.tap()
            mobile.screenshot(path=str(ROOT/'artifacts/experience-mobile-duel.png'))
            check('Duel mobile et aide accessibles sans débordement', 'battle.duel.active && document.documentElement.scrollWidth===innerWidth',mobile)
            assert not errors, errors
            (ROOT/'artifacts/experience-results.json').write_text(json.dumps({'results':results,'errors':errors},ensure_ascii=False,indent=2),encoding='utf-8')
            print(f'{len(results)} contrôles expérience réussis.',flush=True)
            browser.close()
    finally:
        server.shutdown()


if __name__ == '__main__':
    main()
