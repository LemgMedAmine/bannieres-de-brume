"""Commandes contextuelles reelles et couverture du terrain dans le navigateur."""
import json


def run_combat_camera_checks(browser, url, root):
    results, errors = [], []
    page = browser.new_page(viewport={'width':1440,'height':960})
    page.set_default_timeout(120000)
    page.on('pageerror', lambda e: errors.append(str(e)))

    def check(name, expression, target=page):
        if not target.evaluate(expression):
            state=target.evaluate('({phase:battle.game.phase,mouse:battle.input.mouseInside,pointer:battle.input.pointer,drag:battle.input.drag?.mode,pan:battle.camera.pan,position:{x:battle.camera.pos.x,y:battle.camera.pos.y},viewport:battle.camera.viewport,locked:battle.camera.locked})')
            raise AssertionError(name+' '+json.dumps(state))
        results.append({'name':name,'pass':True})

    def load(target):
        target.goto(url+'/?view=play')
        target.wait_for_function('window.battle!==undefined')
        target.evaluate('noLoop();document.querySelector("#deploymentTip").dataset.dismissed="true";battle.ui.refresh()')

    def fixture(target=page, ranged=False):
        target.evaluate('''ranged=>{
          const g=battle.game;g.loadLevel(0);g.weather.set('cloudy');
          const c=g.commander,e=g.enemyCommander,p=g.level.spawn;
          c.order={x:c.pos.x,y:c.pos.y,mode:'hold'};
          e.pos.set(p.x+260,p.y+20);e.previousPos.set(e.pos);e.base={...e.base,speed:0,damage:0,sight:0};e.order={x:e.pos.x,y:e.pos.y,mode:'hold'};
          g.units=[c,e];
          if(ranged){const a=new Unit(p.x,p.y-100,'archer',0);g.units.push(a);g.select('archer');}else g.select('commander');
          g.grid.rebuild(g.units);battle.camera.setZoom(1);battle.camera.center({x:p.x+150,y:p.y});battle.ui.refreshWeather();battle.ui.refresh();battle.renderer.draw(0,1);
        }''', ranged)

    def point(target, expression):
        p=target.evaluate('''expression=>{
          const u=eval(expression),p=battle.camera.project(u.pos);p.y-=30*(u.type==='commander'?1.22:1.08)*battle.camera.zoom;return p;
        }''',expression)
        r=target.locator('#canvasHost').bounding_box()
        return (r['x']+p['x'],r['y']+p['y'])

    def advance(seconds,target=page):
        target.evaluate('s=>{for(let i=0;i<s*60;i++)battle.game.tick(1/60);battle.ui.refresh();battle.renderer.draw(0,1)}',seconds)

    load(page)
    check('Les deux camps sont orientes vers adversaire au depart', 'battle.game.units.every(u=>u.facing===(u.team===0?1:-1))')
    page.evaluate('battle.game.formation.activate(battle.game,"all")')
    advance(35)
    check('Rangs immobiles aligns apres vrai rassemblement', 'battle.game.formation.members(battle.game,"all").every(u=>u.vel.mag()<10&&u.facing===battle.game.commander.facing)')
    page.screenshot(path=str(root/'artifacts/formation-facing-right.png'))
    page.evaluate('battle.game.commander.facing=-1;battle.game.tick(1/60);battle.renderer.draw(0,1)')
    check('Formation stabilisee suit orientation du chef vers gauche', 'battle.game.formation.members(battle.game,"all").every(u=>u.facing===-1)')
    page.screenshot(path=str(root/'artifacts/formation-facing-left.png'))
    check('Dessiner sprites ne modifie pas leur orientation physique', '(()=>{const before=battle.game.units.map(u=>u.facing).join();battle.renderer.draw(0,.5);return before===battle.game.units.map(u=>u.facing).join()})()')
    page.evaluate('battle.game.loadLevel(0);battle.ui.refresh();battle.renderer.draw(0,1)')
    check('Bouton Charger visible avant bataille avec libelle complet', '(()=>{const b=document.querySelector("#chargeButton"),r=b.getBoundingClientRect();return !b.disabled&&b.innerText.includes("Charger")&&r.width>75&&r.right<=innerWidth})()')
    page.locator('#chargeButton').click()
    check('Charger au clic lance toute armee sans devoir selectionner tout', 'battle.game.phase==="battle"&&battle.game.selected.size===1&&battle.game.units.filter(u=>!u.team).every(u=>u.order.mode==="charge")')
    advance(2)
    page.screenshot(path=str(root/'artifacts/charge-desktop.png'))
    page.evaluate('battle.game.loadLevel(0);battle.ui.refresh()')
    page.locator('#chargeButton').blur()
    page.keyboard.press('f')
    check('Raccourci F declenche aussi charge generale', 'battle.game.phase==="battle"&&battle.game.units.filter(u=>!u.team).every(u=>u.order.mode==="charge")')
    check('Terrain agrandi et texture aux bonnes dimensions', 'battle.game.map.width===4800&&battle.game.map.height===3300&&battle.renderer.terrain.width===4800&&battle.renderer.terrain.height===2046')
    check('Vue initiale remplit ecran sans exterieur de carte', '(()=>{const a=battle.camera.unproject(0,0),b=battle.camera.unproject(width,height);return a.x>=0&&a.y>=0&&b.x<=4800&&b.y<=3300})()')
    fixture()
    page.mouse.click(*point(page,'battle.game.enemyCommander'))
    check('En preparation toucher ennemi ne lance pas un combat', 'battle.game.phase==="deployment"&&battle.game.commander.order.mode==="hold"&&battle.game.enemyCommander.hp===600')
    page.locator('#startButton').click()
    page.mouse.click(*point(page,'battle.game.enemyCommander'))
    check('Clic gauche ennemi donne attaque ciblee et marqueur rouge', 'battle.game.commander.order.mode==="attack"&&battle.game.commander.order.targetId===battle.game.enemyCommander.id&&battle.game.orderMarkers.at(-1).kind==="attack"')
    advance(1)
    check('Poursuite de la cible avant portee de melee', 'battle.game.commander.state==="poursuite"&&battle.game.commander.pos.x>660')
    page.screenshot(path=str(root/'artifacts/attack-pursuit.png'))
    advance(7)
    check('Attaques automatiques infligent des degats reels au clic', 'battle.game.enemyCommander.hp<600&&battle.game.commander.order.mode==="attack"')
    check('Les combattants regardent leur cible en melee', 'battle.game.commander.facing===(battle.game.enemyCommander.pos.x<battle.game.commander.pos.x?-1:1)')
    page.screenshot(path=str(root/'artifacts/attack-melee.png'))
    page.evaluate('const e=new Unit(950,1800,"infantry",1);e.base={...e.base,speed:0,damage:0};e.order={x:e.pos.x,y:e.pos.y,mode:"hold"};battle.game.units.push(e);window.newTarget=e;battle.game.grid.rebuild(battle.game.units);battle.renderer.draw(0,1)')
    page.mouse.click(*point(page,'window.newTarget'))
    check('Cliquer autre ennemi change immediatement de cible', 'battle.game.commander.order.targetId===newTarget.id')
    p=page.evaluate('battle.camera.project({x:1150,y:1600})')
    host=page.locator('#canvasHost').bounding_box()
    page.mouse.click(host['x']+p['x'],host['y']+p['y'])
    check('Cliquer sol annule attaque et donne un deplacement', 'battle.game.commander.order.mode==="move"&&battle.game.commander.target===null')
    fixture()
    page.locator('#startButton').click()
    page.mouse.click(*point(page,'battle.game.enemyCommander'),button='right')
    check('Clic droit ennemi donne aussi attaque ciblee', 'battle.game.commander.order.mode==="attack"')
    fixture(ranged=True)
    page.locator('#startButton').click()
    page.mouse.click(*point(page,'battle.game.enemyCommander'))
    advance(3)
    check('Archer tire et inflige des degats sur la cible cliquee', 'battle.game.units.find(u=>u.type==="archer").state==="attaque"&&battle.game.enemyCommander.hp<600')
    page.screenshot(path=str(root/'artifacts/attack-ranged.png'))
    fixture()
    page.locator('#startButton').click()
    page.evaluate('battle.game.units.push(new Unit(600,1800,"archer",0));battle.game.grid.rebuild(battle.game.units)')
    page.locator('#selectAll').click()
    page.mouse.click(*point(page,'battle.game.enemyCommander'))
    check('Attaque de groupe : meme cible pour tous les allies selectionnes', 'battle.game.units.filter(u=>!u.team).every(u=>u.order.mode==="attack"&&u.order.targetId===battle.game.enemyCommander.id)')
    # Deplacement de camera au bord de la surface de jeu.
    page.evaluate('battle.camera.locked=false;battle.camera.center({x:2400,y:1650});window.cameraBefore=battle.camera.pos.x')
    host=page.locator('#canvasHost').bounding_box()
    page.mouse.move(host['x']+host['width']-3,host['y']+host['height']*.5)
    page.evaluate('for(let i=0;i<30;i++){battle.input.tick();battle.camera.applyBehaviors(battle.game);battle.camera.update(1/60)}')
    check('Camera libre avance quand souris atteint bord du terrain', 'battle.camera.pos.x>cameraBefore+100')
    page.evaluate('battle.camera.locked=true;battle.input.tick()')
    check('Camera verrouillee ignore exploration aux bords', 'battle.camera.pan.x===0&&battle.camera.pan.y===0')
    page.mouse.move(100,100)
    # Contact des quatre coins, sur les quatre cartes, zoom minimum.
    page.evaluate('window.contact=document.createElement("canvas");contact.width=1200;contact.height=840')
    for index in range(4):
        page.evaluate('i=>{battle.game.loadLevel(i);battle.game.weather.set("cloudy");battle.camera.locked=false;battle.camera.setZoom(.01)}',index)
        for corner,(x,y) in enumerate([(0,0),(4800,0),(0,3300),(4800,3300)]):
            page.evaluate('''p=>{
              battle.camera.center(p);battle.renderer.draw(0,1);
              const ctx=contact.getContext('2d'),x=p.corner*300,y=p.index*210;
              ctx.drawImage(document.querySelector('#canvasHost canvas'),x,y,300,210);
              ctx.fillStyle='#142735e8';ctx.fillRect(x,y,300,24);ctx.fillStyle='#f3e7c7';ctx.font='12px Segoe UI';ctx.fillText(battle.game.level.name+' · coin '+(p.corner+1),x+8,y+16);
            }''',{'x':x,'y':y,'index':index,'corner':corner})
            check(f'Camera bornee carte {index+1} coin {corner+1}', '(()=>{const a=battle.camera.unproject(0,0),b=battle.camera.unproject(width,height);return a.x>=-.001&&a.y>=-.001&&b.x<=4800.001&&b.y<=3300.001})()')
    page.evaluate('contact.id="cameraContact";contact.style.cssText="position:fixed;inset:0;width:1200px;height:840px;z-index:9999";document.body.append(contact)')
    page.locator('#cameraContact').screenshot(path=str(root/'artifacts/camera-bounds-contact.png'))
    page.close()

    context=browser.new_context(viewport={'width':769,'height':1536},is_mobile=True,has_touch=True)
    touch=context.new_page();touch.set_default_timeout(120000)
    touch.on('pageerror',lambda e:errors.append(str(e)))
    load(touch);fixture(touch)
    touch.locator('#chargeButton').tap()
    check('Charger au toucher donne assaut general', 'battle.game.phase==="battle"&&battle.game.units.filter(u=>!u.team).every(u=>u.order.mode==="charge")',touch)
    fixture(touch)
    touch.locator('#startButton').tap()
    touch.touchscreen.tap(*point(touch,'battle.game.enemyCommander'))
    check('Tap ennemi donne un ordre attaque sur grand ecran portrait', 'battle.game.commander.order.mode==="attack"',touch)
    advance(8,touch)
    check('Attaque tactile poursuit et inflige des degats', 'battle.game.enemyCommander.hp<600',touch)
    touch.screenshot(path=str(root/'artifacts/attack-touch.png'))
    for size in [{'width':769,'height':1536},{'width':390,'height':844},{'width':1536,'height':769}]:
        touch.set_viewport_size(size)
        touch.wait_for_function('battle.camera.viewport.w===document.querySelector("#canvasHost").clientWidth&&battle.camera.viewport.h===document.querySelector("#canvasHost").clientHeight')
        touch.evaluate('battle.camera.setZoom(.01);battle.camera.center({x:4800,y:3300});battle.renderer.draw(0,1)')
        check(f'Redimensionnement {size["width"]}x{size["height"]} sans vide', '(()=>{const a=battle.camera.unproject(0,0),b=battle.camera.unproject(width,height);return a.x>=-.001&&a.y>=-.001&&b.x<=4800.001&&b.y<=3300.001&&document.documentElement.scrollWidth<=innerWidth})()',touch)
        check(f'Bouton Charger lisible et accessible {size["width"]}x{size["height"]}', '(()=>{const b=document.querySelector("#chargeButton"),r=b.getBoundingClientRect();return b.innerText.includes("Charger")&&r.width>60&&r.left>=0&&r.right<=innerWidth&&r.bottom<=innerHeight})()',touch)
        if size['width']==390:
            touch.screenshot(path=str(root/'artifacts/charge-mobile.png'))
    touch.set_viewport_size({'width':769,'height':1536})
    touch.wait_for_function('battle.camera.viewport.h===document.querySelector("#canvasHost").clientHeight')
    touch.evaluate('battle.game.loadLevel(0);battle.camera.setZoom(.01);battle.camera.center({x:0,y:0});battle.ui.refresh();battle.renderer.draw(0,1)')
    touch.screenshot(path=str(root/'artifacts/camera-portrait-filled.png'))
    context.close()
    assert not errors, errors
    results.append({'name':'Aucune erreur JavaScript pendant combat et exploration','pass':True})
    (root/'artifacts/combat-camera-results.json').write_text(json.dumps({'checks':results,'errors':errors},ensure_ascii=False,indent=2),encoding='utf-8')
    return results
