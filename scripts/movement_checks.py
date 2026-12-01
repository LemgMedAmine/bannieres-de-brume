"""Gestes reels souris/tactile, complement des tests deterministes de simulation."""
import json
from menu_navigation import open_command, close_command


def run_movement_checks(browser, url, root):
    results, errors = [], []
    page = browser.new_page(viewport={'width': 1440, 'height': 960})
    page.set_default_timeout(120000)
    page.on('pageerror', lambda e: errors.append(str(e)))

    def check(name, expression, target=page):
        assert target.evaluate(expression), name
        results.append({'name': name, 'pass': True})

    def ready(target):
        target.goto(url + '/?view=play')
        try:
            target.wait_for_function('window.battle!==undefined', timeout=120000)
        except Exception:
            print('Game load errors:', errors, flush=True)
            raise
        target.evaluate('noLoop();battle.camera.setZoom(.85);battle.camera.center({x:550,y:1100});document.querySelector("#deploymentTip").dataset.dismissed="true";battle.ui.refresh();battle.renderer.draw(0,1)')

    def point(target, x, y, body=False):
        close_command(target)
        p = target.evaluate('p=>battle.camera.project(p)', {'x': x, 'y': y})
        host = target.locator('#canvasHost').bounding_box()
        return (host['x'] + p['x'], host['y'] + p['y'] - (25 if body else 0))

    def click_world(x, y):
        page.mouse.click(*point(page, x, y))

    def advance(seconds, target=page):
        target.evaluate('seconds=>{for(let i=0;i<seconds*60;i++)battle.game.tick(1/60);battle.ui.refresh();battle.renderer.draw(0,1)}', seconds)

    ready(page)
    click_world(670, 1100)
    check('Clic gauche sur le sol place le commandant et conserve sa selection', 'Math.abs(battle.game.commander.pos.x-670)<1 && battle.game.selected.has(battle.game.commander.id)')
    page.keyboard.press('Escape')
    click_world(690, 1300)
    check('Clic sans selection reprend automatiquement le commandant', 'battle.game.selected.size===1 && Math.abs(battle.game.commander.pos.y-1300)<1')
    before = page.evaluate('({x:battle.game.commander.pos.x,y:battle.game.commander.pos.y})')
    page.mouse.move(*point(page, before['x'], before['y'], True))
    page.mouse.down()
    page.mouse.move(*point(page, 670, 1450, True), steps=6)
    check('Glissement : apercu sans deplacer physiquement avant relachement', 'battle.input.drag.mode==="placement" && battle.game.commander.pos.y<1301')
    page.evaluate('battle.renderer.draw(0,1);battle.input.show()')
    page.screenshot(path=str(root/'artifacts/placement-preview.png'))
    page.mouse.up()
    check('Glisser-deposer une troupe dans le camp', 'Math.abs(battle.game.commander.pos.x-670)<1 && Math.abs(battle.game.commander.pos.y-1450)<1')
    click_world(80, 1100)
    check('Clic hors camp refuse avec marqueur rouge', 'battle.game.commander.pos.x<671 && battle.game.orderMarkers.at(-1).valid===false')
    open_command(page,'army')
    page.locator('#rosterList canvas[role="button"]').nth(2).click()
    check('Portrait selectionne une classe entiere', 'battle.game.selected.size===battle.game.roster.mage && battle.game.units.filter(u=>battle.game.selected.has(u.id)).every(u=>u.type==="mage")')
    click_world(670, 1200)
    check('Placement de groupe au clic garde la selection', 'battle.game.selected.size===battle.game.roster.mage && battle.game.units.filter(u=>battle.game.selected.has(u.id)).every(u=>u.order.mode==="hold")')
    # Reinitialiser les positions pour comparer preparation et activation.
    page.evaluate('battle.game.loadLevel(0);battle.camera.center(battle.game.level.spawn);window.placementBefore=battle.game.units.filter(u=>!u.team).map(u=>[u.pos.x,u.pos.y]);battle.ui.refresh()')
    open_command(page,'formation')
    page.locator('[data-formation="line"]').click()
    advance(1)
    check('Choisir un modele prepare la formation sans bouger les troupes', 'battle.game.units.filter(u=>!u.team).every((u,i)=>!u.followFormation&&u.pos.x===placementBefore[i][0]&&u.pos.y===placementBefore[i][1])')
    page.locator('#activateFormation').click()
    check('Bouton active le rassemblement de toute armee', 'battle.game.formation.activeCount(battle.game,"all")===100')
    advance(1)
    check('Les sprites marchent pendant le rassemblement avant bataille', 'battle.game.phase==="deployment" && battle.game.time===0 && battle.game.units.some(u=>!u.team&&u.followFormation&&battle.renderer.poseFor(u)==="walk")')
    page.screenshot(path=str(root/'artifacts/formation-assembling.png'))
    advance(29)
    page.screenshot(path=str(root/'artifacts/formation-ready.png'))
    page.locator('#releaseFormation').click()
    check('Placement libre desactive le suivi', 'battle.game.formation.activeCount(battle.game,"all")===0')
    page.evaluate('battle.game.loadLevel(0);battle.camera.center({x:760,y:1620});battle.ui.refresh()')
    # Le corps du personnage doit etre cliquable, pas seulement ses pieds.
    page.locator('#selectAll').click()
    page.mouse.click(*point(page, 630, 1620, True))
    check('Clic sur le corps du sprite selectionne le commandant', 'battle.game.selected.size===1 && battle.game.selected.has(battle.game.commander.id)')
    page.locator('#startButton').click()
    click_world(1000, 1800)
    check('En bataille le clic sol donne une destination sans teleportation', 'battle.game.commander.pos.x<631 && Math.abs(battle.game.commander.order.x-1000)<1 && battle.game.commander.order.mode==="move"')
    advance(3)
    check('Le commandant avance vers la destination cliquee', 'battle.game.commander.pos.x>730 && battle.game.commander.pos.y>1620')
    page.locator('#selectAll').click()
    click_world(1000, 1600)
    check('Ordre de marche collectif garde toutes les troupes selectionnees', 'battle.game.selected.size===battle.game.armySize+1 && battle.game.units.filter(u=>!u.team).every(u=>u.order.mode==="move"&&!u.followFormation)')
    page.evaluate('const g=battle.game;g.loadLevel(0);g.commander.pos.set(790,1850);g.commander.previousPos.set(g.commander.pos)')
    open_command(page,'formation')
    page.locator('[data-formation="circle"]').click()
    page.locator('#editFormation').click()
    check('L’éditeur cadre les 100 places autour du commandant', '''(() => {
      const {game:g,ui}=battle,{x,scale}=ui.formationCanvasFrame;
      return x===280&&g.formation.members(g).every(({slot:s})=>s.centered&&Math.abs(s.x*scale)<=171&&Math.abs(s.y*scale)<=171);
    })()''')
    page.locator('#formationDialog [data-close]').last.click()
    page.locator('#activateFormation').click()
    check('Activation du cercle autour du commandant en déploiement', '''(() => {
      const {game:g}=battle,f=g.formation,c=g.commander.pos,units=f.members(g,'all');
      const center=units.reduce((sum,u)=>sum.add(f.target(g,u,createVector())),createVector()).div(units.length);
      return f.activeCount(g,'all')===100&&center.dist(c)<1;
    })()''')
    page.close()

    # Vrais evenements tactiles Chromium : tap, drag et pinch.
    context = browser.new_context(viewport={'width': 769, 'height': 1250}, has_touch=True, is_mobile=True, device_scale_factor=1)
    touch = context.new_page()
    touch.on('pageerror', lambda e: errors.append(str(e)))
    ready(touch)
    touch.evaluate('battle.camera.setZoom(.74);battle.camera.center({x:550,y:1100})')
    touch.touchscreen.tap(*point(touch, 680, 1100))
    check('Tap tactile sur le sol place la selection', 'Math.abs(battle.game.commander.pos.x-680)<1', touch)
    touch.touchscreen.tap(*point(touch, 680, 1100, True))
    check('Tap tactile sur le corps selectionne le commandant', 'battle.game.selected.has(battle.game.commander.id)', touch)
    cdp = context.new_cdp_session(touch)

    def gesture(points, end_points):
        def send(kind, positions):
            cdp.send('Input.dispatchTouchEvent', {'type': kind, 'touchPoints': [{'x': x, 'y': y, 'id': i+1} for i,(x,y) in enumerate(positions)]})
        send('touchStart', points)
        for step in range(1, 7):
            send('touchMove', [(a+(c-a)*step/6,b+(d-b)*step/6) for (a,b),(c,d) in zip(points,end_points)])
        send('touchEnd', [])

    gesture([point(touch,680,1100,True)], [point(touch,680,1350,True)])
    check('Glisser au doigt pose la troupe dans le camp', 'Math.abs(battle.game.commander.pos.y-1350)<1', touch)
    old = touch.evaluate('({camera:battle.camera.pos.x,x:battle.game.commander.pos.x,y:battle.game.commander.pos.y})')
    p = point(touch, 850, 1000)
    gesture([p], [(p[0]-65,p[1]+40)])
    check('Glisser au doigt sur le sol deplace la camera sans donner ordre', f'battle.camera.pos.x>{old["camera"]}+40 && battle.game.commander.pos.x==={old["x"]} && battle.game.commander.pos.y==={old["y"]}', touch)
    zoom = touch.evaluate('battle.camera.zoom')
    host = touch.locator('#canvasHost').bounding_box()
    center = (host['x']+host['width']/2,host['y']+host['height']*.4)
    gesture([(center[0]-45,center[1]),(center[0]+45,center[1])],[(center[0]-85,center[1]),(center[0]+85,center[1])])
    check('Pincement a deux doigts ajuste le zoom', f'battle.camera.zoom>{zoom}*1.5', touch)
    touch.evaluate('battle.game.loadLevel(0);battle.camera.setZoom(.74);battle.camera.center({x:550,y:1100});battle.ui.refresh()')
    open_command(touch,'formation')
    touch.locator('#activateFormation').tap()
    advance(2, touch)
    check('Activation tactile lance la formation avant bataille', 'battle.game.time===0 && battle.game.formation.activeCount(battle.game,"all")===100', touch)
    touch.screenshot(path=str(root/'artifacts/formation-touch.png'))
    check('Aucun debordement horizontal sur ecran tactile', 'document.documentElement.scrollWidth<=innerWidth', touch)
    touch.locator('#startButton').tap()
    touch.locator('#selectCommander').tap()
    touch.touchscreen.tap(*point(touch,900,1150))
    advance(3, touch)
    check('En bataille le commandant marche vers le point touche', 'battle.game.commander.pos.x>500 && battle.game.commander.order.mode==="move"', touch)
    touch.set_viewport_size({'width':390,'height':844})
    touch.wait_for_function('battle.camera.viewport.w===document.querySelector("#canvasHost").clientWidth')
    touch.evaluate('battle.game.loadLevel(0);battle.ui.refresh();battle.renderer.draw(0,1)')
    check('Sur petit ecran la vue initiale cadre toutes les troupes', 'battle.game.units.filter(u=>!u.team).every(u=>{const p=battle.camera.project(u.pos);return p.x>=0&&p.x<=battle.camera.viewport.w&&p.y>=0&&p.y<=battle.camera.viewport.h})',touch)
    touch.screenshot(path=str(root/'artifacts/placement-small-touch.png'))
    context.close()
    assert not errors, errors
    results.append({'name':'Aucune erreur JavaScript pendant gestes souris et tactiles','pass':True})
    (root/'artifacts/movement-results.json').write_text(json.dumps({'checks':results,'errors':errors},ensure_ascii=False,indent=2),encoding='utf-8')
    return results
