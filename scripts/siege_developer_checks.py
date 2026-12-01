"""Modèles générés, siège réel, réglages DOM, sauvegarde et mobile dans Chrome."""
import json


def run_siege_developer_checks(browser, url, root):
    results, errors = [], []
    page = browser.new_page(viewport={'width': 1440, 'height': 960}, accept_downloads=True)
    page.set_default_timeout(30000)
    page.on('pageerror', lambda e: errors.append(str(e)))

    def load(target=page):
        target.goto(url + '/?view=play')
        target.wait_for_function('window.battle!==undefined')
        target.evaluate('noLoop()')
        target.evaluate('()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
        target.evaluate('document.querySelector("#deploymentTip").dataset.dismissed="true";battle.game.settings.weatherIntensity=0;battle.renderer.draw(0,1)')

    def check(name, expression, target=page):
        assert target.evaluate(expression), name
        results.append({'name': name, 'pass': True})

    def slider(key, value, target=page):
        target.locator('#dev-'+key.replace('.', '-')).evaluate('(e,v)=>{e.value=v;e.dispatchEvent(new Event("input",{bubbles:true}));}', str(value))

    load()
    check('Quatre modeles de drakes, six poses par modele et six etats de chateau charges', 'battle.renderer.atlas.dragons.size===4&&[...battle.renderer.atlas.dragons.values()].every(frames=>frames.length===6)&&battle.renderer.atlas.castles.length===6&&!spriteLoadErrors.length')
    check('Transparence des nouveaux atlas preservee', '(()=>{const frames=[...battle.renderer.atlas.dragons.values()].flat().concat(battle.renderer.atlas.castles);return frames.every(c=>{const p=c.getContext("2d").getImageData(0,0,1,1).data;return p[3]<30;});})()')
    for index, element in enumerate(['ocean', 'mountain', 'cloud', 'frost']):
        page.evaluate('''index=>{
          const g=battle.game;g.loadLevel(index);g.weather.set('cloudy');g.settings.weatherIntensity=0;const d=g.dragon,c=g.commander;
          c.pos.set(d.pos.x-250,d.pos.y+100);c.previousPos.set(c.pos);g.units=[c,g.enemyCommander];d.flightPhase=d.previousFlightPhase=.5;
          battle.camera.setZoom(1.1);battle.camera.center({x:d.pos.x,y:d.pos.y-160});battle.ui.refreshWeather();battle.ui.refresh();battle.renderer.draw(0,1);
        }''', index)
        check('Drake adapte a la carte '+element, f'battle.game.dragon.element==="{element}"&&battle.game.level.goal==="castle"')
        page.screenshot(path=str(root / 'artifacts' / ('drake-'+element+'.png')))
    page.evaluate('battle.game.loadLevel(0);battle.ui.refresh()')
    page.keyboard.press('F2')
    check('F2 ouvre le mode developpeur, plus de 80 parametres exposes', 'document.querySelector("#developerDialog").open&&battle.game.developer.specs.length>=80')
    page.locator('#devEnabled').check()
    page.locator('#devScope').select_option('unit.archer')
    page.evaluate('window.testArcher=battle.game.units.find(u=>!u.team&&u.type==="archer");testArcher.hp=testArcher.maxHp*.4')
    slider('unit.archer.hp', 400)
    slider('unit.archer.speed', 170)
    slider('unit.archer.sight', 900)
    slider('unit.archer.damage', 90)
    check('Curseurs de classe : PV ratio vitesse detection et degats modifies', 'testArcher.maxHp===400&&Math.abs(testArcher.hp/testArcher.maxHp-.4)<.001&&battle.game.unitStat(testArcher,"speed")===170&&battle.game.unitStat(testArcher,"sight")===900&&battle.game.unitStat(testArcher,"damage")===90')
    page.screenshot(path=str(root / 'artifacts/developer-class.png'))
    page.locator('#devScope').select_option('team0')
    slider('team0.damage', 3)
    check('Modificateur de camp multiplie les vrais degats', 'battle.game.unitStat(testArcher,"damage")===270')
    page.locator('#devScope').select_option('castle0')
    page.evaluate('battle.game.castles[0].hp=battle.game.castles[0].maxHp*.5')
    slider('castle0.hp', 40000)
    slider('castle0.damage', 120)
    check('Curseurs du chateau : PV ratio et defenses immediats', 'battle.game.castles[0].maxHp===40000&&battle.game.castles[0].hp===20000&&battle.game.castleStat(battle.game.castles[0],"damage")===360')
    page.locator('#devScope').select_option('dragon')
    slider('dragon.fireRadius', 400)
    slider('dragon.castTime', .3)
    check('Curseurs du dragon relies au pouvoir', 'battle.game.dragonStat("fireRadius")===400&&battle.game.dragonStat("castTime")===.3')
    page.screenshot(path=str(root / 'artifacts/developer-dragon.png'))
    page.locator('#devDragonCharge').click()
    check('Commande dev recharge le pacte', 'battle.game.dragonBond==="ready"&&battle.game.dragon.bound&&!battle.game.dragonHeart.alive')
    page.locator('#devPause').click()
    page.locator('#devPause').click()
    page.evaluate('window.beforeStep=battle.game.time;window.beforeIntegration=battle.game.commander.integrations')
    page.locator('#devStep').click()
    check('Pas a pas : une integration puis retour en pause', 'battle.game.phase==="paused"&&Math.abs(battle.game.time-beforeStep-Config.step)<1e-8&&battle.game.commander.integrations===beforeIntegration+1')
    page.locator('#devHeal').click()
    check('Commande de soin appliquee aux unites et batiments', 'battle.game.units.every(u=>!u.alive||u.hp===u.maxHp)&&battle.game.castles.every(c=>c.hp===c.maxHp)')
    with page.expect_download() as info:
        page.locator('#devExport').click()
    info.value.save_as(str(root / 'artifacts/developer-preset.json'))
    exported = json.loads((root / 'artifacts/developer-preset.json').read_text(encoding='utf-8'))
    assert exported['version'] == 1 and exported['values']['unit.archer.hp'] == 400
    results.append({'name': 'Export JSON reel du preset', 'pass': True})
    page.locator('#devEnabled').uncheck()
    check('Desactivation restaure les statistiques normales', '!battle.game.developer.enabled&&testArcher.maxHp===Config.units.archer.hp')
    page.reload()
    page.wait_for_function('window.battle!==undefined')
    page.evaluate('noLoop()')
    check('Reglages et mode desactive restaures apres rechargement', '!battle.game.developer.enabled&&battle.game.developer.values["unit.archer.hp"]===400')
    page.keyboard.press('F2')
    exported['values']['unit.archer.hp'] = 610
    page.locator('#devImport').set_input_files({'name': 'preset.json', 'mimeType': 'application/json', 'buffer': json.dumps(exported).encode('utf-8')})
    page.wait_for_function('battle.game.developer.enabled&&battle.game.units.find(u=>u.type==="archer").maxHp===610')
    check('Import JSON applique aux instances existantes', 'battle.game.units.filter(u=>u.type==="archer").every(u=>u.maxHp===610)')
    page.locator('#devImport').set_input_files({'name': 'invalid.json', 'mimeType': 'application/json', 'buffer': b'{"version":99,"values":{}}'})
    page.wait_for_function('document.querySelector("#devFeedback").textContent.includes("Import impossible")')
    check('Import invalide refuse sans modifier le preset', 'battle.game.developer.values["unit.archer.hp"]===610')
    page.locator('#devReset').click()
    check('Reset revient aux valeurs de reference', 'battle.game.units.find(u=>u.type==="archer").maxHp===Config.units.archer.hp&&battle.game.dragonStat("fireRadius")===240')
    page.locator('#devEnabled').uncheck()
    page.keyboard.press('F2')
    check('F2 ferme la fenetre meme apres edition', '!document.querySelector("#developerDialog").open')

    page.evaluate('''()=>{
      const g=battle.game;g.loadLevel(0);g.weather.set('cloudy');g.settings.weatherIntensity=0;g.dragon.alive=false;const castle=g.castles[1],u=g.commander,e=g.enemyCommander,p=g.map.nearestFree(castle.pos.x-420,castle.pos.y,30);
      castle.base.damage=0;u.pos.set(p.x,p.y);u.previousPos.set(u.pos);u.order={x:p.x,y:p.y,mode:'hold'};e.alive=false;g.units=[u,e];g.grid.rebuild(g.units);g.start();g.select('commander');
      battle.camera.setZoom(1.05);battle.camera.center({x:castle.pos.x-120,y:castle.pos.y+80});battle.ui.refresh();battle.renderer.draw(0,1);
    }''')
    check('La perte du commandant ennemi ne termine plus la bataille', 'battle.game.phase==="battle"&&!battle.game.enemyCommander.alive')
    p = page.evaluate('(()=>{const c=battle.game.castles[1],p=battle.camera.project(c.pos);p.y-=130*battle.camera.zoom;return p;})()')
    host = page.locator('#canvasHost').bounding_box()
    page.mouse.click(host['x']+p['x'], host['y']+p['y'])
    check('Vrai clic sur le modele du chateau donne un ordre de siege', 'battle.game.commander.order.mode==="attack"&&battle.game.commander.order.targetId===battle.game.castles[1].id')
    page.evaluate('for(let i=0;i<900;i++)battle.game.tick(1/60);battle.ui.refresh();battle.renderer.draw(0,1)')
    check('Siege au clic : poursuite et degats reels sur les murailles', 'battle.game.castles[1].hp<battle.game.castles[1].maxHp&&battle.game.phase==="battle"')
    page.screenshot(path=str(root / 'artifacts/castle-siege.png'))
    page.evaluate('battle.game.castles[1].hp=battle.game.castles[1].maxHp*.3;battle.ui.refresh();battle.renderer.draw(0,1)')
    page.screenshot(path=str(root / 'artifacts/castle-damaged.png'))
    page.evaluate('battle.game.castles[1].hp=1;for(let i=0;i<120;i++)battle.game.tick(1/60);battle.ui.refresh();battle.renderer.draw(0,1)')
    check('Destruction du chateau : vraie victoire et barre de PV a zero', 'battle.game.phase==="victory"&&!battle.game.castles[1].alive&&document.querySelector("#castleBar1").style.width==="0%"')
    page.screenshot(path=str(root / 'artifacts/castle-victory.png'))
    page.evaluate('''()=>{
      const g=battle.game;g.loadLevel(0);
      const c=g.commander,e=g.enemyCommander,u=g.formation.members(g,'all')[0];
      g.units=[c,u,e];g.start();g.rally();g.pause();
      battle.camera.locked=true;
      c.hp=1;e.pos.set(c.pos.x+35,c.pos.y);e.attackTimer=0;e.thinkTimer=0;
      battle.ui.refresh();
    }''')
    page.locator('#developerButton').click()
    page.locator('#devEnabled').check()
    page.locator('#devStep').click()
    check('Mort pendant le pas à pas : pause conservée et survivant sélectionné', '(()=>{const g=battle.game,u=g.formation.members(g,"all")[0];return !g.commander.alive&&g.phase==="paused"&&g.time===Config.step&&g.selected.has(u.id)&&!u.followFormation&&u.order.mode==="hold"})()')
    page.locator('#devPause').click()
    page.keyboard.press('F2')
    page.evaluate('draw();battle.ui.refresh()')
    check('La bataille reprend et la caméra repasse en mode libre', 'battle.game.phase==="battle"&&!battle.camera.locked&&document.querySelector("#cameraLabel").textContent==="Caméra libre"')
    page.evaluate('battle.game.castles[0].takeDamage(1e9,true,battle.game);battle.game.updateObjectives(0);battle.ui.refresh()')
    check('Destruction du chateau allie declenche la defaite', 'battle.game.phase==="defeat"&&document.querySelector("#resultDescription").textContent.includes("château")')

    context = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    touch = context.new_page()
    touch.on('pageerror', lambda e: errors.append(str(e)))
    load(touch)
    touch.locator('#developerButton').tap()
    touch.locator('#devEnabled').check()
    touch.locator('#devScope').select_option('castle1')
    slider('castle1.hp', 30000, touch)
    check('Mode developpeur tactile : curseur fonctionnel et dialogue dans ecran', '(()=>{const r=document.querySelector("#developerDialog").getBoundingClientRect();return battle.game.castles[1].maxHp===30000&&r.left>=0&&r.right<=innerWidth&&r.height<=innerHeight&&document.documentElement.scrollWidth<=innerWidth;})()', touch)
    check('Commandes de simulation et de soin visibles sur mobile', '(()=>{const r=document.querySelector("#developerDialog").getBoundingClientRect();return ["devStep","devHeal","devDragonCharge"].every(id=>document.getElementById(id).getBoundingClientRect().bottom<=r.bottom);})()', touch)
    touch.screenshot(path=str(root / 'artifacts/developer-mobile.png'))
    assert not errors, errors
    results.append({'name': 'Aucune erreur JavaScript sur siege, modeles et developpement', 'pass': True})
    (root / 'artifacts/siege-developer-results.json').write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding='utf-8')
    context.close()
    page.close()
    return results
