"""Passage du chef et bascule E dans le vrai navigateur."""
import json


def run_passage_checks(browser,url,root):
    results,errors=[],[]
    page=browser.new_page(viewport={'width':1440,'height':960})
    page.set_default_timeout(120000)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url+'/?view=play');page.wait_for_function('window.battle!==undefined')
    page.evaluate('noLoop();document.querySelector("#deploymentTip").dataset.dismissed="true";battle.ui.refresh()')

    def check(name,expression):
        assert page.evaluate(expression),name
        results.append({'name':name,'pass':True})

    def advance(seconds):
        page.evaluate('s=>{for(let i=0;i<s*60;i++)battle.game.tick(1/60);battle.ui.refresh();battle.renderer.draw(0,1)}',seconds)

    # Une vraie formation, puis commande du chef au clic a travers ses rangs.
    page.evaluate('''()=>{
      const g=battle.game;g.weather.set('cloudy');g.enemyCommander.base={...g.enemyCommander.base,speed:0,damage:0};
      g.units=g.units.filter(u=>!u.team||u===g.enemyCommander);g.formation.activate(g,'all');
      battle.ui.refreshWeather();battle.camera.center({x:550,y:1620});
    }''')
    advance(35)
    page.locator('#startButton').click()
    p=page.evaluate('battle.camera.project({x:90,y:1620})');host=page.locator('#canvasHost').bounding_box()
    page.mouse.click(host['x']+p['x'],host['y']+p['y'])
    check('Clic du chef donne destination a travers les rangs', 'battle.game.commander.order.mode==="move"&&Math.abs(battle.game.commander.order.x-90)<1')
    page.evaluate('window.passageStart=battle.game.commander.pos.x')
    advance(1.3)
    check('Les soldats degagent le couloir du chef en mouvement', 'battle.game.formation.members(battle.game,"all").some(u=>u.yieldTime>0&&u.passageState==="ecartement")')
    page.screenshot(path=str(root/'artifacts/leader-yield.png'))
    page.evaluate('battle.ui.toggleDebug();battle.renderer.draw(0,1)')
    page.screenshot(path=str(root/'artifacts/leader-yield-debug.png'))
    check('Debug exporte mode, cap et etat de passage', '(()=>{const d=battle.ui.diagnostics();return !d.chargeMode&&d.units.some(u=>u.passage==="ecartement"&&Number.isFinite(u.travelHeading)&&u.yieldTime>0)})()')
    check('Rendu debug ne modifie pas trajectoires ni etats de passage', '(()=>{const g=battle.game,before=JSON.stringify(g.units.map(u=>[u.pos.x,u.pos.y,u.yieldTime,u.integrations]));battle.renderer.draw(0,.5);return before===JSON.stringify(g.units.map(u=>[u.pos.x,u.pos.y,u.yieldTime,u.integrations]))})()')
    page.evaluate('battle.ui.toggleDebug()')
    advance(28)
    check('Le chef a traverse et les troupes sont reformees dans son dos', '(()=>{const g=battle.game,c=g.commander,h=c.travelHeading;return c.pos.x<passageStart-300&&g.formation.members(g,"all").every(u=>u.yieldTime===0&&(u.pos.x-c.pos.x)*Math.cos(h)+(u.pos.y-c.pos.y)*Math.sin(h)<-45&&u.pos.dist(g.formation.target(g,u,createVector()))<40)})()')
    page.screenshot(path=str(root/'artifacts/leader-reformed.png'))
    page.keyboard.press('e')
    check('E active charge et indicateur sans rappel de formation', 'battle.game.chargeMode&&document.querySelector("#chargeButton").getAttribute("aria-pressed")==="true"&&battle.game.units.filter(u=>!u.team).every(u=>!u.followFormation&&u.order.mode==="charge")')
    page.keyboard.press('e')
    check('E suivant remet toute la troupe en suivi derriere chef', '!battle.game.chargeMode&&battle.game.formation.members(battle.game,"all").every(u=>u.followFormation)&&document.querySelector("#chargeButton").getAttribute("aria-pressed")==="false"')
    # Croisement en charge avec le chef immobile, sans retour aux emplacements.
    page.evaluate('''()=>{
      const g=battle.game;g.loadLevel(0);g.weather.set('cloudy');const c=g.commander,y=g.level.spawn.y;
      c.pos.set(900,y);c.previousPos.set(c.pos);g.enemyCommander.base={...g.enemyCommander.base,speed:0,damage:0};
      const troops=[-55,0,55].map(d=>new Unit(630,y+d,'infantry',0));g.units=[c,...troops,g.enemyCommander];window.chargeTroops=troops;
      battle.camera.setZoom(1.15);battle.camera.center({x:950,y});g.grid.rebuild(g.units);battle.ui.refreshWeather();battle.ui.refresh();
    }''')
    page.keyboard.press('e')
    page.evaluate('const g=battle.game,c=g.commander;c.order={x:c.pos.x,y:c.pos.y,mode:"hold"};for(const u of chargeTroops)u.order={x:1350,y:c.pos.y,mode:"charge"}')
    advance(3)
    check('En charge les troupes contournent le chef au lieu de degager puis attendre', 'battle.game.chargeMode&&chargeTroops.some(u=>u.passageState==="contournement")&&chargeTroops.every(u=>u.yieldTime===0&&!u.followFormation)')
    page.screenshot(path=str(root/'artifacts/leader-charge-bypass.png'))
    advance(12)
    check('Assaut continue apres depassement du chef', 'chargeTroops.every(u=>u.pos.x>1100&&u.order.mode==="charge"&&!u.followFormation)&&Math.abs(battle.game.commander.pos.x-900)<1')
    page.locator('#chargeButton').click()
    check('Bouton charge permet aussi de revenir en formation', '!battle.game.chargeMode&&chargeTroops.every(u=>u.followFormation)')
    # Une pause ou un champ de saisie ne doivent pas etre contournes par E.
    page.locator('#startButton').click()
    page.locator('#startButton').blur();page.keyboard.press('e')
    page.evaluate('window.frozenPassage=JSON.stringify(battle.game.units.map(u=>[u.pos.x,u.pos.y]));battle.game.tick(1)')
    check('E en pause change mode sans faire avancer les unites', 'battle.game.phase==="paused"&&battle.game.chargeMode&&frozenPassage===JSON.stringify(battle.game.units.map(u=>[u.pos.x,u.pos.y]))')
    page.locator('#settingsButton').click();page.locator('#param-speed').focus();page.keyboard.press('e')
    check('E respecte le focus des curseurs', 'battle.game.chargeMode')
    assert not errors,errors
    results.append({'name':'Aucune erreur JavaScript dans le suivi et les modes de passage','pass':True})
    (root/'artifacts/passage-results.json').write_text(json.dumps({'checks':results,'errors':errors},ensure_ascii=False,indent=2),encoding='utf-8')
    page.close();return results
