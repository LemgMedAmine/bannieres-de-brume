"""Dragon, collecte physique du cœur, clavier R et visée tactile dans Chrome."""
import json


def run_dragon_checks(browser, url, root):
    results, errors = [], []
    page = browser.new_page(viewport={'width': 1440, 'height': 960})
    page.set_default_timeout(30000)
    page.on('pageerror', lambda e: errors.append(str(e)))

    def load(target):
        target.goto(url + '/?view=play')
        target.wait_for_function('window.battle!==undefined')
        target.evaluate('noLoop()')
        target.evaluate('()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
        target.evaluate('document.querySelector("#deploymentTip").dataset.dismissed="true";battle.game.weather.set("cloudy");battle.game.settings.weatherIntensity=0;battle.ui.refreshWeather();battle.ui.refresh();battle.renderer.draw(0,1)')

    def check(name, expression, target=page):
        assert target.evaluate(expression), name
        results.append({'name': name, 'pass': True})

    def point(target, expression):
        p = target.evaluate('expr=>battle.camera.project(eval(expr))', expression)
        host = target.locator('#canvasHost').bounding_box()
        return host['x']+p['x'], host['y']+p['y']

    def advance(seconds, target=page):
        target.evaluate('seconds=>{for(let i=0;i<seconds*60;i++)battle.game.tick(1/60);battle.ui.refresh();battle.renderer.draw(0,1)}', seconds)

    def fixture(target):
        target.evaluate('''()=>{
          const g=battle.game,h=g.dragonHeart.pos,c=g.commander,e=g.enemyCommander,s=g.units.find(u=>u.type==='infantry'&&!u.team);
          const from=g.map.nearestFree(h.x-160,h.y,50);s.pos.set(from.x,from.y);s.previousPos.set(s.pos);s.order={x:from.x,y:from.y,mode:'hold'};
          const camp=g.map.nearestFree(h.x-260,h.y+110,50);c.pos.set(camp.x,camp.y);c.previousPos.set(c.pos);c.order={x:camp.x,y:camp.y,mode:'hold'};
          e.pos.set(4350,3000);e.previousPos.set(e.pos);e.base={...e.base,speed:0,damage:0,sight:0};e.order={x:e.pos.x,y:e.pos.y,mode:'hold'};
          g.units=[c,s,e];g.grid.rebuild(g.units);g.dragon.pos.set(h.x+170,h.y);g.dragon.previousPos.set(g.dragon.pos);g.dragon.attackTimer=999;
          g.start();g.select('infantry');battle.camera.setZoom(1.3);battle.camera.center({x:h.x+100,y:h.y-60});battle.ui.refresh();battle.renderer.draw(0,1);
        }''')

    load(page)
    check('Depart reel : 100 soldats dans chacun des deux camps', 'battle.game.armySize===100&&battle.game.units.filter(u=>u.team===1&&u.type!=="commander").length===100&&document.querySelector("#armyValue").textContent==="100"')
    check('Recrutement bloque a 100, budget suffisant et bouton dragon verrouille', 'battle.game.cost<=battle.game.budget&&document.querySelector("#dragonAbility").disabled&&[...document.querySelectorAll("[data-delta]")].filter(b=>b.dataset.delta==="1").every(b=>b.disabled)')
    page.screenshot(path=str(root / 'artifacts/dragon-armies-100.png'))
    fixture(page)
    page.screenshot(path=str(root / 'artifacts/dragon-wild-heart.png'))
    page.mouse.click(*point(page, 'battle.game.dragonHeart.pos'))
    check('Clic sur le coeur envoie un soldat a sa position', 'battle.game.units.find(u=>u.type==="infantry").order.mode==="move"&&battle.game.dragonBond==="wild"')
    page.evaluate('''()=>{const g=battle.game;for(let i=0;i<2400&&g.dragonBond==='wild';i++)g.tick(1/60);battle.ui.refresh();battle.renderer.draw(0,1);}''')
    check('Collecte par marche physique : pacte pret, coeur retire, dragon apaise', 'battle.game.dragonBond==="ready"&&!battle.game.dragonHeart.alive&&battle.game.dragon.bound&&!document.querySelector("#dragonAbility").disabled')
    page.mouse.move(20, 20)
    page.keyboard.press('r')
    check('R hors terrain ne consomme pas le feu', 'battle.game.dragonBond==="ready"')
    page.locator('#settingsButton').click()
    page.locator('#param-speed').focus()
    page.keyboard.press('r')
    check('R protege les champs de saisie', 'battle.game.dragonBond==="ready"')
    page.locator('#closeSettings').click()
    page.evaluate('document.activeElement.blur();battle.game.pause();battle.ui.refresh()')
    page.mouse.move(*point(page, 'battle.game.dragonHeart.pos'))
    page.keyboard.press('r')
    check('R et bouton indisponibles en pause', 'battle.game.dragonBond==="ready"&&document.querySelector("#dragonAbility").disabled')
    page.evaluate('''()=>{
      const g=battle.game,h=g.dragonHeart.pos;g.pause();window.fireAim={x:Math.min(4600,h.x+600),y:h.y+120};const e=g.enemyCommander;e.pos.set(fireAim.x,fireAim.y);e.previousPos.set(e.pos);e.hp=e.maxHp=5000;e.order={x:e.pos.x,y:e.pos.y,mode:'hold'};
      g.grid.rebuild(g.units);window.alliedHealth=g.units.filter(u=>!u.team).map(u=>u.hp);battle.camera.center({x:h.x+390,y:h.y-60});battle.ui.refresh();battle.renderer.draw(0,1);
    }''')
    page.mouse.move(*point(page, 'fireAim'))
    page.keyboard.down('r')
    page.keyboard.down('r')
    page.keyboard.up('r')
    check('R vise le point de la souris et consomme exactement une charge', 'battle.game.dragonBond==="spent"&&battle.game.dragon.empowered&&Math.hypot(battle.game.dragon.aim.x-fireAim.x,battle.game.dragon.aim.y-fireAim.y)<.01')
    advance(1.2)
    check('Une boule geante est effectivement lancee apres preparation', 'battle.game.projectiles.filter(p=>p instanceof DragonFireball&&p.empowered).length===1')
    page.screenshot(path=str(root / 'artifacts/dragon-fireball.png'))
    advance(.7)
    check('Explosion geante : cible blessee, allies epargnes et sol brule', 'battle.game.enemyCommander.hp<5000&&battle.game.units.filter(u=>!u.team).every((u,i)=>u.hp===alliedHealth[i])&&battle.game.effects.some(p=>p.kind==="firestorm"&&p.effectRadius===240)')
    page.screenshot(path=str(root / 'artifacts/dragon-firestorm.png'))
    page.keyboard.press('r')
    advance(1.5)
    check('Appuis suivants ne rechargent pas le pouvoir', 'battle.game.dragonBond==="spent"&&!battle.game.projectiles.some(p=>p instanceof DragonFireball&&p.empowered)&&document.querySelector("#dragonAbility").disabled')
    check('Dessiner le dragon ne modifie pas sa physique ni ses horloges', '''(()=>{const d=battle.game.dragon,snapshot=()=>JSON.stringify([d.pos.x,d.pos.y,d.vel.x,d.vel.y,d.flightPhase,d.castTime,d.integrations,battle.game.seed]);const before=snapshot();battle.renderer.draw(0,.5);battle.renderer.draw(0,1);return before===snapshot();})()''')
    page.evaluate('battle.game.loadLevel(0);battle.ui.refresh()')
    page.keyboard.press('Shift+r')
    check('Maj R conserve le rassemblement des 100 soldats', 'battle.game.formation.activeCount(battle.game,"all")===100&&battle.game.dragonBond==="wild"')

    context = browser.new_context(viewport={'width': 390, 'height': 844}, has_touch=True, is_mobile=True)
    touch = context.new_page()
    touch.on('pageerror', lambda e: errors.append(str(e)))
    load(touch)
    check('Petit ecran : panneau du pacte dans la surface du jeu', '(()=>{const p=document.querySelector("#dragonPanel").getBoundingClientRect(),c=document.querySelector("#canvasHost").getBoundingClientRect();return p.left>=c.left&&p.right<=c.right&&p.bottom<=c.bottom&&document.documentElement.scrollWidth<=innerWidth;})()', touch)
    fixture(touch)
    touch.evaluate('''()=>{const g=battle.game;g.units.find(u=>u.type==='infantry').pos.set(g.dragonHeart.pos);g.grid.rebuild(g.units);g.collectDragonHeart();battle.camera.setZoom(1);battle.camera.center({x:g.dragonHeart.pos.x+170,y:g.dragonHeart.pos.y+200});battle.ui.refresh();battle.renderer.draw(0,1);}''')
    touch.locator('#dragonAbility').tap()
    check('Bouton tactile active la visee sans consommer', 'battle.input.dragonAimMode&&battle.game.dragonBond==="ready"', touch)
    touch.screenshot(path=str(root / 'artifacts/dragon-mobile.png'))
    host = touch.locator('#canvasHost').bounding_box()
    tap = (host['x']+host['width']*.55, host['y']+host['height']*.52)
    expected = touch.evaluate('p=>battle.camera.unproject(p.x,p.y)', {'x': tap[0]-host['x'], 'y': tap[1]-host['y']})
    touch.touchscreen.tap(*tap)
    check('Toucher du terrain lance le pouvoir a la bonne position', f'battle.game.dragonBond==="spent"&&!battle.input.dragonAimMode&&Math.hypot(battle.game.dragon.aim.x-{expected["x"]},battle.game.dragon.aim.y-{expected["y"]})<1', touch)
    assert not errors, errors
    results.append({'name': 'Aucune erreur JavaScript sur ordinateur et tactile', 'pass': True})
    (root / 'artifacts/dragon-results.json').write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding='utf-8')
    context.close()
    page.close()
    return results
