"""Mode observateur neuronal : générations visibles et partie conservée."""
import json
from menu_navigation import sim_tab


def run_simulation_checks(browser, url, root):
    results, errors = [], []
    page = browser.new_page(viewport={'width': 1440, 'height': 960})
    page.set_default_timeout(120000)
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url+'/?view=play')
    page.wait_for_function('window.battle?.ui.autoLab.best')
    page.evaluate('noLoop();window.originalState=JSON.stringify({time:battle.game.time,phase:battle.game.phase,units:battle.game.units.map(u=>[u.id,u.pos.x,u.pos.y,u.hp,u.order]),save:localStorage.getItem("bannieres-save-v1")})')

    def check(name, expression, target=page):
        assert target.evaluate(expression), name
        results.append({'name': name, 'pass': True})

    page.locator('#simulationTab').click()
    page.evaluate('()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
    check('Un mode Simulation IA distinct et une bataille visible', 'battle.simulation.active&&document.body.classList.contains("simulation-mode")&&battle.simulation.display!==battle.game&&battle.simulation.display.units.length===202&&battle.simulation.renderer.spectator')
    page.evaluate('battle.simulation.draw(0,16)')
    check('Vue ensemble cadre la carte entiere', '(()=>{const c=battle.camera;return c.project({x:0,y:0}).x>=-1&&c.project({x:4800,y:3300}).x<=c.viewport.w+1&&c.project({x:0,y:0}).y>=-1&&c.project({x:4800,y:3300}).y<=c.viewport.h+1;})()')
    check('Le mode montre les deux camps sans rendre IA omnisciente', 'battle.simulation.renderer.visible(battle.simulation.display.units[150])&&battle.simulation.display.autoAI.visible.length===0')
    sim_tab(page,'settings')
    for name, value in [('simPopulation',4),('simDuration',20),('simMutation',.3),('simSpeed',64)]:
        page.locator('#'+name).fill(str(value))
        page.locator('#'+name).dispatch_event('input')
    page.locator('#simStart').click()
    sim_tab(page,'settings')
    page.evaluate('for(let i=0;i<40;i++)battle.simulation.draw(.1,16)')
    check('Les curseurs pilotent de vrais essais et le cerveau prend des decisions', 'battle.simulation.job.options.population===4&&battle.simulation.job.options.seconds===20&&battle.simulation.job.options.mutation===.3&&battle.simulation.display.autoAI.decisions>0&&battle.simulation.display.time>0')
    check('Le reseau affiche ses activations reelles et les ordres passent par les formations', 'battle.simulation.display.autoAI.brain.hiddenValues.some(v=>v!==0)&&TacticalAI.shapes.includes(battle.simulation.display.autoAI.shape)')
    page.locator('#simStart').click()
    page.evaluate('window.frozen=battle.simulation.display.time;for(let i=0;i<10;i++)battle.simulation.draw(.1,16)')
    check('Pause fige la bataille observee', '!battle.simulation.running&&battle.simulation.display.time===frozen')
    page.locator('#simStep').click()
    check('Un pas effectue exactement une integration', 'Math.abs(battle.simulation.display.time-frozen-Config.step)<1e-8')
    page.locator('#simStart').click()
    # Traverser une génération entière avec le même moteur que les frames.
    page.evaluate('for(let i=0;i<3000&&battle.simulation.job.generation<2;i++)battle.simulation.draw(.1,16)')
    check('Les essais se succedent et une deuxieme generation est produite', 'battle.simulation.job.generation===2&&battle.simulation.job.history.length===1&&battle.simulation.job.history[0].episodes===4')
    check('Meilleur cerveau intact dans la generation suivante et copies mutees', 'JSON.stringify(battle.simulation.job.population[0].export())===JSON.stringify(battle.simulation.job.champion.export())&&battle.simulation.job.population.slice(1).some(b=>b.weights.some((v,i)=>v!==battle.simulation.job.champion.weights[i]))')
    check('Le meilleur mesure est sauvegarde et peut etre utilise en partie', 'JSON.stringify(JSON.parse(localStorage.getItem("bannieres-brain-v1")).brain)===JSON.stringify(battle.simulation.job.champion.export())&&!document.getElementById("simUse").disabled')
    page.evaluate('for(let i=0;i<30;i++)battle.simulation.draw(.1,16);battle.simulation.refresh()')
    page.screenshot(path=str(root/'artifacts/simulation-live.png'))
    # Interactions de caméra : aucun ordre ne doit atteindre la partie.
    host=page.locator('#canvasHost').bounding_box()
    page.mouse.move(host['x']+host['width']*.5,host['y']+host['height']*.5)
    page.mouse.down();page.mouse.move(host['x']+host['width']*.5+80,host['y']+host['height']*.5+25,steps=4);page.mouse.up()
    page.keyboard.press('e')
    check('Camera et raccourcis du simulateur ne commandent pas la partie', 'originalState===JSON.stringify({time:battle.game.time,phase:battle.game.phase,units:battle.game.units.map(u=>[u.id,u.pos.x,u.pos.y,u.hp,u.order]),save:localStorage.getItem("bannieres-save-v1")})')
    page.locator('#simExit').click()
    check('Retour a la partie avec la simulation en pause', '!battle.simulation.active&&!battle.simulation.running&&!document.body.classList.contains("simulation-mode")')
    page.locator('#simulationTab').click()
    check('Revenir dans le mode conserve la generation et le meilleur', 'battle.simulation.job.generation===2&&battle.simulation.job.bestRecord!==null&&!battle.simulation.running')
    sim_tab(page,'run')
    page.locator('#simUse').click()
    check('Utiliser le meilleur lance effectivement le jeu avec les poids mesures', '!battle.simulation.active&&battle.game.phase==="battle"&&battle.game.level.id==="citadel"&&JSON.stringify(battle.game.autoAI.brain.export())===JSON.stringify(battle.simulation.job.champion.export())')
    page.locator('#simulationTab').click()
    page.locator('#simRestart').click()
    sim_tab(page,'settings')
    page.locator('#simOrigin').select_option('random')
    page.locator('#simStart').click()
    check('Nouvelle serie avec un reseau aleatoire', 'battle.simulation.job.generation===1&&battle.simulation.job.history.length===0&&battle.simulation.job.population[0].weights.some((v,i)=>v!==battle.ui.autoLab.brain.weights[i])')
    page.locator('#simExit').click()
    context=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True)
    mobile=context.new_page();mobile.on('pageerror',lambda e:errors.append(str(e)))
    mobile.goto(url+'/?view=play');mobile.wait_for_function('window.battle?.simulation')
    mobile.evaluate('battle.game.start()')
    mobile.locator('#simulationTab').tap()
    mobile.evaluate('window.liveTime=battle.game.time')
    check('Mode simulation accessible sur mobile avec champ de bataille et boutons visibles', '(()=>{const r=document.querySelector("#canvasHost").getBoundingClientRect(),b=document.querySelector("#simStart").getBoundingClientRect();return r.width>300&&r.height>300&&b.top>0&&b.bottom<innerHeight&&document.documentElement.scrollWidth<=innerWidth;})()',mobile)
    mobile.screenshot(path=str(root/'artifacts/simulation-mobile.png'))
    mobile.locator('#simStart').tap()
    mobile.wait_for_function('battle.simulation.display.time>0')
    check('La simulation anime effectivement les armees sur mobile','battle.simulation.running&&battle.simulation.display.autoAI.decisions>0',mobile)
    check('La boucle anime le simulateur en laissant la partie en cours figee','battle.game.time===liveTime&&battle.game.phase==="battle"',mobile)
    assert not errors,errors
    results.append({'name':'Aucune erreur JavaScript dans le mode simulation','pass':True})
    (root/'artifacts/simulation-results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf-8')
    context.close();page.close()
    return results
