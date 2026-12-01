"""Real WebGL rendering, combat invariants and arena navigation in installed Chrome."""
import json
import pathlib
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.stdout.reconfigure(encoding='utf-8', line_buffering=True)
sys.path.insert(0, str(ROOT / '.tools' / 'python'))
from playwright.sync_api import sync_playwright


class QuietHandler(SimpleHTTPRequestHandler):
    def __init__(self, *args, **kwargs):
        super().__init__(*args, directory=str(ROOT), **kwargs)

    def log_message(self, *args):
        pass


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
            page.on('pageerror', lambda e: (errors.append(str(e)),print('JS ERROR '+str(e),flush=True)))
            page.goto(url)
            page.wait_for_function('window.battle?.duel')
            page.locator('#homeDuel').click()
            page.wait_for_function('battle.duel.ready || document.getElementById("duelLoading").getAttribute("role")==="alert"')
            assert page.evaluate('battle.duel.ready'),page.evaluate('battle.duel.renderer.error')
            page.add_script_tag(url=url+'/tests/duelTests.js')
            results.extend(page.evaluate('runDuelTests()'))
            for item in results:
                print(('PASS ' if item['pass'] else 'FAIL ')+item['name'])
            assert all(item['pass'] for item in results)

            def check(name, expression, target=page):
                assert target.evaluate(expression), name
                results.append({'name': name, 'pass': True})
                print('PASS '+name)

            check('Vrai contexte WebGL, modeles importes articules et 60 soldats', 'battle.duel.renderer.webgl.getContext() instanceof WebGL2RenderingContext && battle.duel.renderer.crowd.length===60 && battle.duel.renderer.crowd.every(f=>f instanceof Vehicle) && [...battle.duel.renderer.characters.values()].every(c=>c.triangles>90000&&c.bones>=22&&c.actions.has("sword_regular_a"))')
            check('Epees et boucliers suivent les mains de chaque squelette', '[...battle.duel.renderer.characters.values()].every(c=>c.sword.parent===c.bonesByName.RightHand&&c.shield.parent===c.bonesByName.LeftHand)&&battle.duel.renderer.crowdBatches.every(b=>b.weapons.count===30&&b.meshes.every(m=>m.isInstancedMesh))')
            check('Armures texturees et ombres actives', 'battle.duel.renderer.webgl.shadowMap.enabled&&[...battle.duel.renderer.characters.values()].every(c=>c.materials.some(m=>m.material.map))')
            page.evaluate('window.originalBattle=JSON.stringify({time:battle.game.time,hp:battle.game.commander.hp,pos:battle.game.commander.pos,phase:battle.game.phase});')
            page.locator('#duelStart').click()
            page.keyboard.down('KeyW')
            page.wait_for_timeout(300)
            page.keyboard.up('KeyW')
            check('Deplacement manuel reel au clavier', 'battle.duel.combat.player.pos.y < -5')
            page.keyboard.press('KeyJ')
            page.keyboard.press('Digit1')
            check('Attaque clavier et isolation des raccourcis de bataille', 'battle.duel.combat.profile.light>0 && originalBattle===JSON.stringify({time:battle.game.time,hp:battle.game.commander.hp,pos:battle.game.commander.pos,phase:battle.game.phase})')
            page.locator('#duelStart').click()
            page.wait_for_timeout(150)
            frozen=page.evaluate('battle.duel.combat.time')
            page.wait_for_timeout(150)
            check('Pause via interface', f'battle.duel.combat.time==={frozen}')
            page.screenshot(path=str(ROOT/'artifacts/duel-desktop.png'))
            page.locator('#duelModeSelect').select_option('auto')
            page.locator('#duelStart').click()
            page.wait_for_timeout(1800)
            check('Auto avance les deux combattants', 'battle.duel.combat.player.integrations>10 && battle.duel.combat.time>0 && battle.duel.combat.player.pos.x>-125')
            page.locator('#duelHero').select_option('kael')
            check('Choix de commandant et competences correspondantes', 'battle.duel.combat.player.kit==="kael"&&document.getElementById("duelSkill0").textContent.includes("Lame ardente")&&!battle.duel.combat.running')
            page.locator('#duelModeSelect').select_option('training')
            page.locator('#duelSpeed').select_option('4')
            page.locator('#duelStart').click()
            page.wait_for_timeout(800)
            check('Simulation acceleree et commandes manuelles desactivees', 'battle.duel.combat.time>1&&document.getElementById("duelSkill0").disabled&&!document.getElementById("duelSpeed").disabled')
            page.screenshot(path=str(ROOT/'artifacts/duel-simulation.png'))
            page.evaluate('''() => {
                battle.duel.ready=false;const r=battle.duel.renderer,T=r.T;
                for(const child of document.getElementById('duelScreen').children)if(child.id!=='duelHost')child.style.visibility='hidden';
                for(const [i,c]of [...r.characters.values()].entries()){c.mixer.stopAllAction();c.actions.get('idle').reset().play();c.mixer.update(.2);c.root.visible=true;c.root.position.set((i-1)*160,0,0);c.root.rotation.set(0,.15,0);c.state=null;}
                r.camera.position.set(25,160,660);r.camera.lookAt(0,90,0);r.webgl.render(r.scene,r.camera);
            }''')
            page.locator('#duelHost canvas').screenshot(path=str(ROOT/'artifacts/duel-models.png'))
            page.evaluate('battle.duel.ready=true;for(const child of document.getElementById("duelScreen").children)child.style.visibility="";battle.duel.renderer.draw()')
            page.keyboard.press('Escape')
            check('Retour au menu suspend le duel', '!battle.duel.active&&battle.menu.home&&!battle.duel.combat.running')
            page.locator('#homePlay').click()
            check('Partie tactique retrouvee intacte', 'originalBattle===JSON.stringify({time:battle.game.time,hp:battle.game.commander.hp,pos:battle.game.commander.pos,phase:battle.game.phase})')
            page.locator('#duelTab').click()
            check('Retour au duel conserve mode et choix', 'battle.duel.active&&battle.duel.combat.mode==="training"&&battle.duel.combat.player.kit==="kael"')

            mobile=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,has_touch=True)
            mobile.set_default_timeout(120000)
            mobile.on('pageerror', lambda e: errors.append(str(e)))
            mobile.goto(url+'/?view=duel')
            mobile.wait_for_function('window.battle?.duel?.ready')
            check('Lien direct et mobile sans debordement', 'battle.duel.active&&document.documentElement.scrollWidth===innerWidth',mobile)
            mobile.locator('#duelStart').tap()
            pad=mobile.locator('[data-duel-move="ArrowUp"]')
            box=pad.bounding_box()
            mobile.dispatch_event('[data-duel-move="ArrowUp"]','pointerdown',{'pointerId':1,'pointerType':'touch'})
            mobile.wait_for_timeout(300)
            mobile.dispatch_event('[data-duel-move="ArrowUp"]','pointerup',{'pointerId':1,'pointerType':'touch'})
            check('Deplacement tactile accessible', 'battle.duel.combat.player.pos.y<0',mobile)
            mobile.locator('[data-duel-action="light"]').tap()
            check('Attaque tactile accessible', 'battle.duel.combat.profile.light>0',mobile)
            mobile.locator('#duelStart').tap()
            mobile.screenshot(path=str(ROOT/'artifacts/duel-mobile.png'))
            check('Aucune erreur JavaScript', 'true')
            assert not errors, errors
            report={'results':results,'errors':errors}
            (ROOT/'artifacts/duel-results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
            print(f'{len(results)} controles duel reussis.')
            browser.close()
    finally:
        server.shutdown()


if __name__ == '__main__':
    main()
