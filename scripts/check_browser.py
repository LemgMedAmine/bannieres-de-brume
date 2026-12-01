"""Contrôles reproductibles avec le Chrome installé, sans téléchargement de navigateur."""
import json
from menu_navigation import open_command, close_command
import pathlib
import sys
import threading
from http.server import SimpleHTTPRequestHandler, ThreadingHTTPServer

ROOT = pathlib.Path(__file__).resolve().parents[1]
sys.stdout.reconfigure(encoding='utf-8',line_buffering=True)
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
    with sync_playwright() as p:
        browser = p.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe', headless=True)
        page = browser.new_page(viewport={'width': 1440, 'height': 960}, device_scale_factor=1)
        page.set_default_timeout(120000)
        errors = []
        page.on('pageerror', lambda e: errors.append(str(e)))
        page.goto(url + '/tests/harness.html')
        page.wait_for_function('window.testResults !== undefined')
        results = page.evaluate('window.testResults')
        print(json.dumps({'core': results, 'errors': errors}, ensure_ascii=False, indent=2))
        (ROOT / 'artifacts/core-results.json').write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding='utf-8')
        assert all(r['pass'] for r in results) and not errors
        if '--menus' in sys.argv:
            from menu_checks import run_menu_checks
            checks = run_menu_checks(browser,url,ROOT)
            print(json.dumps({'menus':checks},ensure_ascii=False,indent=2))
        if '--scenarios' in sys.argv:
            from scenario_checks import run_scenario_checks
            checks = run_scenario_checks(browser,url,ROOT)
            print(json.dumps({'scenarios':checks},ensure_ascii=False,indent=2))
        if '--simulation' in sys.argv:
            from simulation_checks import run_simulation_checks
            checks = run_simulation_checks(browser,url,ROOT)
            print(json.dumps({'simulation':checks},ensure_ascii=False,indent=2))
        if '--auto-ui' in sys.argv:
            from auto_ui_checks import run_auto_ui_checks
            checks = run_auto_ui_checks(browser,url,ROOT)
            print(json.dumps({'auto_ui':checks},ensure_ascii=False,indent=2))
        if '--evolution' in sys.argv or '--train-ai' in sys.argv:
            from evolution_checks import run_evolution_checks
            checks = run_evolution_checks(browser, url, ROOT, '--train-ai' in sys.argv)
            print(json.dumps({'evolution': checks}, ensure_ascii=False, indent=2))
        if '--siege-dev' in sys.argv:
            from siege_developer_checks import run_siege_developer_checks
            checks = run_siege_developer_checks(browser, url, ROOT)
            print(json.dumps({'siege_developer': checks}, ensure_ascii=False, indent=2))
        if '--dragon' in sys.argv:
            from dragon_checks import run_dragon_checks
            checks = run_dragon_checks(browser, url, ROOT)
            print(json.dumps({'dragon': checks}, ensure_ascii=False, indent=2))
        if '--combat-effects' in sys.argv:
            from combat_effects_checks import run_combat_effects_checks
            checks = run_combat_effects_checks(browser, url, ROOT)
            print(json.dumps({'combat_effects': checks}, ensure_ascii=False, indent=2))
        if '--passage' in sys.argv:
            from passage_checks import run_passage_checks
            checks=run_passage_checks(browser,url,ROOT)
            print(json.dumps({'passage':checks},ensure_ascii=False,indent=2))
        if '--combat-camera' in sys.argv:
            from combat_camera_checks import run_combat_camera_checks
            checks = run_combat_camera_checks(browser, url, ROOT)
            print(json.dumps({'combat_camera':checks},ensure_ascii=False,indent=2))
        if '--movement' in sys.argv:
            from movement_checks import run_movement_checks
            movement = run_movement_checks(browser, url, ROOT)
            print(json.dumps({'movement': movement}, ensure_ascii=False, indent=2))
        if '--ui' in sys.argv:
            page.evaluate('localStorage.removeItem("bannieres-save-v1")')
            page.goto(url + '/?view=play')
            page.wait_for_function('window.battle !== undefined')
            page.screenshot(path=str(ROOT / 'artifacts/deployment-desktop.png'))
            ui_results = []
            def check(name, action):
                action()
                ui_results.append({'name': name, 'pass': True})
            def truth(expression):
                assert page.evaluate(expression), expression
            check('Chargement et déploiement', lambda: truth("battle.game.phase==='deployment' && !Vehicle.debug && battle.game.armySize===100"))
            check('Cinq planches générées chargées dans preload',lambda:truth('Object.keys(spriteSheets).length===5 && Object.values(spriteSheets).every(s=>s.width>=1600 && s.height>=800) && !spriteLoadErrors.length'))
            check('Quatre-vingts poses alliées et ennemies disponibles',lambda:truth('battle.renderer.atlas.cache.size===80 && [...battle.renderer.atlas.cache.values()].every(c=>c.width===300 && c.height===372)'))
            check('Transparence des sprites préservée',lambda:truth('Object.keys(Config.units).every(t=>{const c=battle.renderer.atlas.get(t,0),d=c.getContext("2d").getImageData(0,0,c.width,c.height).data;let transparent=0,opaque=0;for(let i=3;i<d.length;i+=4){if(d[i]===0)transparent++;if(d[i]>200)opaque++;}return transparent>d.length/32 && opaque>d.length/80;})'))
            check('Huit poses de marche distinctes',lambda:truth('Object.keys(Config.units).every(t=>{const hashes=new Set();for(let f=0;f<8;f++)hashes.add(battle.renderer.atlas.get(t,0,f).toDataURL());return hashes.size===8;})'))
            check('Poses immobiles distinctes de la marche',lambda:truth('battle.renderer.atlas.idleCache.size===10 && Object.keys(Config.units).every(t=>battle.renderer.atlas.get(t,0).toDataURL()!==battle.renderer.atlas.get(t,0,0).toDataURL())'))
            check('Déploiement entièrement en pose de repos',lambda:truth('battle.game.units.every(u=>battle.renderer.poseFor(u)==="idle")'))
            check('Textures et éléments générés chargés',lambda:truth('environmentImages.materials.width>=1500 && environmentImages.props.width>=1500 && Object.keys(battle.renderer.atlas.props).length===6 && TerrainPainter.textures.size>=5'))
            check('Éléments hors écran écartés du rendu',lambda:truth('battle.renderer.stats.culled>0 && battle.renderer.stats.drawn<battle.game.units.length+battle.game.map.obstacles.length+battle.game.level.walls.length'))
            check('Images adaptées au zoom mises en cache',lambda:truth('battle.renderer.atlas.getRender("infantry",0,null,.5).width===75 && battle.renderer.atlas.getRender("infantry",0,null,1).width===150 && battle.renderer.atlas.getRender("infantry",0,null,2).width===300'))
            open_command(page,'army')
            original = page.evaluate("battle.game.roster.infantry")
            page.get_by_role('button', name='Retirer un fantassin', exact=True).click()
            check('Recrutement ?1', lambda: truth(f'battle.game.roster.infantry==={original-1}'))
            page.get_by_role('button', name='Recruter un fantassin', exact=True).click()
            check('Recrutement +1', lambda: truth(f'battle.game.roster.infantry==={original}'))
            close_command(page)
            page.evaluate('battle.camera.center({x:650,y:1500});battle.renderer.draw(0,1)')
            target=page.evaluate('battle.camera.project({x:600,y:1120})')
            host=page.locator('#canvasHost').bounding_box()
            page.mouse.click(host['x']+target['x'],host['y']+target['y'],button='right')
            check('Placement réel du commandant au clic droit', lambda: truth('Math.abs(battle.game.commander.pos.x-600)<1 && Math.abs(battle.game.commander.pos.y-1120)<1'))
            page.locator('#selectAll').click()
            check('Sélection de toute l’armée', lambda: truth('battle.game.selected.size===battle.game.armySize+1'))
            page.evaluate('battle.game.select("commander")')
            page.locator('#cameraButton').click()
            check('Caméra verrouillée', lambda: truth('battle.camera.locked'))
            page.locator('#cameraButton').click()
            page.locator('#cameraButton').blur()
            page.keyboard.press('d')
            check('Raccourci debug et checkbox synchronisés', lambda: truth('Vehicle.debug && document.querySelector("#debugToggle").checked'))
            page.keyboard.press('d')
            open_command(page,'formation')
            page.locator('#formationScope').select_option('infantry')
            page.locator('[data-formation="wedge"]').click()
            check('Formation spécifique aux fantassins', lambda: truth("battle.game.formation.scope==='infantry' && battle.game.formation.shape==='wedge'"))
            page.locator('#editFormation').click()
            check('Éditeur de formation ouvert', lambda: truth('document.querySelector("#formationDialog").open'))
            slot=page.evaluate('({...battle.game.formation.members(battle.game)[0].slot})')
            editor=page.locator('#formationCanvas').bounding_box()
            px=editor['x']+(340+slot['x']*.48)*editor['width']/560
            py=editor['y']+(190+slot['y']*.48)*editor['height']/380
            page.mouse.move(px,py)
            page.mouse.down()
            page.mouse.move(px+40,py+28,steps=8)
            page.mouse.up()
            check('Glisser un emplacement de formation', lambda: truth(f'Math.abs(battle.game.formation.members(battle.game)[0].slot.x-({slot["x"]}))>30'))
            page.locator('#formationDialog [data-close]').last.click()
            page.locator('#settingsButton').click()
            page.locator('#qualitySelect').select_option('fluid')
            check('Mode priorité fluidité',lambda:truth('battle.game.visualQuality==="fluid" && pixelDensity()===1'))
            page.locator('#qualitySelect').select_option('auto')
            for weather in ['rain','fog','wind','snow','cloudy','sun']:
                page.locator('#weatherSelect').select_option(weather)
                check('Météo '+weather, lambda w=weather: truth(f'battle.game.weather.kind==="{w}"'))
            page.locator('#param-speed').fill('1.5')
            page.locator('#param-speed').dispatch_event('input')
            check('Curseur vitesse appliqué', lambda: truth('battle.game.settings.speed===1.5'))
            page.locator('#param-animationSpeed').fill('1.8')
            page.locator('#param-animationSpeed').dispatch_event('input')
            check('Curseur de cadence indépendant de la vitesse',lambda:truth('battle.game.settings.animationSpeed===1.8 && battle.game.settings.speed===1.5'))
            page.locator('#weatherSelect').select_option('rain')
            page.locator('#param-weatherIntensity').fill('0')
            page.locator('#param-weatherIntensity').dispatch_event('input')
            page.wait_for_timeout(70)
            check('Météo visuelle désactivable sans modifier la pluie physique',lambda:truth('battle.renderer.weatherLayer.activeCount===0 && battle.game.weather.speed===.72'))
            page.locator('#param-weatherIntensity').fill('1')
            page.locator('#param-weatherIntensity').dispatch_event('input')
            debug_before=page.evaluate('Vehicle.debug')
            page.locator('#param-speed').focus()
            page.keyboard.press('d')
            check('Focus des curseurs protégé contre les raccourcis', lambda: truth(f'Vehicle.debug==={str(debug_before).lower()}'))
            page.locator('#param-health').fill('1.75')
            page.locator('#param-health').dispatch_event('input')
            check('Curseur PV appliqué immédiatement', lambda: truth('battle.game.commander.maxHp===1050'))
            page.locator('#resetSettings').click()
            page.locator('#weatherSelect').select_option('rain')
            page.locator('#runChecks').click()
            check('Invariants de déploiement', lambda: truth('battle.ui.runChecks().every(c=>c[1])'))
            page.locator('#closeSettings').click()
            page.locator('#startButton').click()
            check('Bataille démarrée et recrutement bloqué', lambda: truth('battle.game.phase==="battle" && document.querySelector("#difficulty").disabled'))
            check('Rendu interpolé sans mutation de la simulation',lambda:truth('(()=>{const g=battle.game,r=battle.renderer,before=JSON.stringify(g.units.map(u=>[u.pos.x,u.pos.y,u.integrations])),seed=g.seed;r.draw(0,.5);return r.alpha===.5 && seed===g.seed && before===JSON.stringify(g.units.map(u=>[u.pos.x,u.pos.y,u.integrations]));})()'))
            check('Transition repos vers marche selon la vitesse',lambda:truth('(()=>{const u=battle.game.commander,old=u.vel.copy();u.vel.set(0,0);const idle=battle.renderer.poseFor(u);u.vel.set(40,0);const moving=battle.renderer.poseFor(u);u.vel.set(old);return idle==="idle"&&moving==="walk";})()'))
            page.wait_for_timeout(2000)
            old_y=page.evaluate('battle.game.commander.pos.y')
            page.locator('#startButton').blur()
            page.keyboard.down('w')
            page.wait_for_timeout(350)
            page.keyboard.up('w')
            check('Déplacement direct du commandant', lambda: truth(f'battle.game.commander.pos.y<{old_y}-2'))
            old_debug=page.evaluate('Vehicle.debug')
            page.keyboard.down('d')
            page.wait_for_timeout(350)
            page.keyboard.up('d')
            check('D maintenu déplace sans basculer le debug', lambda: truth(f'Vehicle.debug==={str(old_debug).lower()}'))
            page.locator('#startButton').click()
            check('Pause', lambda: truth('battle.game.phase==="paused"'))
            check('Invariants après simulation', lambda: truth('battle.ui.runChecks().every(c=>c[1])'))
            old_time=page.evaluate('battle.game.time')
            page.wait_for_timeout(250)
            check('Temps figé pendant la pause', lambda: truth(f'battle.game.time==={old_time}'))
            weather_time=page.evaluate('battle.renderer.weatherLayer.time')
            page.wait_for_timeout(120)
            check('Météo animée figée pendant la pause',lambda:truth(f'battle.renderer.weatherLayer.time==={weather_time}'))
            check('Pool météo borné et sans valeur invalide',lambda:truth('battle.renderer.weatherParticles.length===320 && battle.renderer.weatherParticles.every(p=>p instanceof Vehicle && Number.isFinite(p.pos.x+p.pos.y+p.vel.x+p.vel.y) && p.acc.magSq()<.001)'))
            check('Pause affichée en poses immobiles',lambda:truth('battle.game.units.every(u=>battle.renderer.poseFor(u)==="idle")'))
            page.evaluate('battle.game.select("commander");battle.camera.locked=false')
            old_x=page.evaluate('battle.camera.pos.x')
            page.locator('#startButton').blur()
            page.keyboard.down('ArrowRight')
            page.wait_for_timeout(400)
            page.keyboard.up('ArrowRight')
            check('Déplacement de la caméra libre au clavier', lambda: truth(f'battle.camera.pos.x>{old_x}+10'))
            zoom=page.evaluate('battle.camera.zoom')
            page.locator('#zoomIn').click()
            check('Zoom fonctionnel', lambda: truth(f'battle.camera.zoom>{zoom}'))
            page.screenshot(path=str(ROOT / 'artifacts/battle-desktop.png'))
            page.locator('#campaignButton').click()
            page.screenshot(path=str(ROOT / 'artifacts/campaign-desktop.png'))
            page.locator('[data-level="2"]').click()
            check('Changement de carte', lambda: truth('battle.game.level.id==="abbey" && battle.game.weather.kind==="fog"'))
            page.evaluate('battle.game.select("all");battle.ui.toggleDebug();battle.ui.refresh()')
            page.screenshot(path=str(ROOT/'artifacts/debug-desktop.png'))
            page.evaluate('battle.ui.toggleDebug()')
            # Vérifier la sauvegarde persistante sur une victoire puis un rechargement réel.
            page.evaluate('battle.game.start();battle.game.finish(true)')
            check('Prime de première victoire', lambda: truth('battle.game.result.fresh && battle.game.result.reward===180'))
            page.reload()
            page.wait_for_function('window.battle !== undefined')
            check('Progression restaurée après rechargement', lambda: truth('battle.game.saved.completed.includes("abbey") && battle.game.budget===4180'))
            page.evaluate('battle.game.loadLevel(2);battle.ui.refresh()')
            page.set_viewport_size({'width':390,'height':844})
            page.wait_for_timeout(300)
            page.screenshot(path=str(ROOT / 'artifacts/deployment-mobile.png'))
            check('Affichage mobile sans débordement', lambda: truth('document.documentElement.scrollWidth===window.innerWidth && width>100'))
            # Planche de présentation issue exactement des images utilisées par le jeu.
            page.evaluate('''() => {
                const canvas=document.createElement('canvas');canvas.id='spritePreview';canvas.width=1500;canvas.height=470;
                const c=canvas.getContext('2d');c.fillStyle='#13232f';c.fillRect(0,0,1500,470);
                Object.keys(Config.units).forEach((type,i)=>{
                    c.fillStyle='#1d3441';c.beginPath();c.roundRect(i*300+12,14,276,442,16);c.fill();
                    c.drawImage(battle.renderer.atlas.get(type,0),i*300+14,28,272,337);
                    c.fillStyle='#eddbb6';c.font='24px Georgia';c.textAlign='center';c.fillText(Config.units[type].name,i*300+150,408);
                    c.fillStyle='#9db6c5';c.font='14px Segoe UI';c.fillText('Repos + 8 poses de marche',i*300+150,435);
                });document.body.append(canvas);
            }''')
            page.set_viewport_size({'width':1500,'height':960})
            page.locator('#spritePreview').evaluate("c=>{c.style.cssText='position:fixed;inset:0;z-index:9999;width:1500px;height:470px'}")
            page.locator('#spritePreview').screenshot(path=str(ROOT/'artifacts/generated-sprites-preview.png'))
            page.evaluate('document.querySelector("#spritePreview").remove()')
            page.set_viewport_size({'width':1440,'height':960})
            for level_index,level_id in enumerate(['ford','teeth','abbey','pass']):
                page.evaluate('(index)=>{battle.game.loadLevel(index);battle.camera.center({x:1540,y:1100});battle.camera.zoom=.49;battle.ui.refresh();}',level_index)
                page.wait_for_timeout(200)
                check('Rendu complet de la carte '+level_id,lambda:truth('battle.renderer.queue.length>0 && battle.ui.runChecks().every(c=>c[1])'))
                page.screenshot(path=str(ROOT/'artifacts'/('map-'+level_id+'.png')))
            page.evaluate('battle.game.loadLevel(0);battle.camera.center({x:1100,y:1100});battle.camera.zoom=.74;battle.game.visualQuality="high";battle.game.settings.weatherIntensity=1;')
            for weather in ['cloudy','rain','fog','wind','snow','sun']:
                page.evaluate('(kind)=>{battle.game.weather.set(kind);battle.ui.nodes.weatherSelect.value=kind;battle.ui.refreshWeather();}',weather)
                page.wait_for_timeout(650)
                check('Effet visuel et pool météo '+weather,lambda w=weather:truth(f'battle.renderer.weatherLayer.kind==="{w}" && battle.renderer.weatherLayer.activeCount>0 && battle.renderer.weatherLayer.activeCount<=320 && battle.renderer.weatherParticles.every(p=>Number.isFinite(p.pos.x+p.pos.y))'))
                page.screenshot(path=str(ROOT/'artifacts'/('weather-'+weather+'.png')))
            # Vérifier le réglage de densité sur un véritable contexte haute densité.
            retina=browser.new_page(viewport={'width':1200,'height':850},device_scale_factor=2)
            retina.on('pageerror',lambda e:errors.append(str(e)))
            retina.goto(url+'/?view=play');retina.wait_for_function('window.battle!==undefined')
            assert retina.evaluate('pixelDensity()===1.5 && width===document.querySelector("#canvasHost").clientWidth')
            retina.locator('#settingsButton').click();retina.locator('#qualitySelect').select_option('fluid')
            assert retina.evaluate('pixelDensity()===1 && battle.game.visualQuality==="fluid"')
            ui_results.append({'name':'Densité automatique et mode fluide sur écran DPR 2','pass':True})
            retina.close()
            check('Aucune erreur JavaScript', lambda: (_ for _ in ()).throw(AssertionError(str(errors))) if errors else None)
            report={'core':results,'ui':ui_results,'errors':errors}
            (ROOT/'artifacts/browser-results.json').write_text(json.dumps(report,ensure_ascii=False,indent=2),encoding='utf-8')
            print(json.dumps({'ui':ui_results,'errors':errors},ensure_ascii=False,indent=2))
        browser.close()
    server.shutdown()


if __name__ == '__main__':
    main()
