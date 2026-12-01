"""Création de cartes et réglages utilisés par de vrais essais neuronaux."""
import json
from menu_navigation import sim_tab, scene_tab


def run_scenario_checks(browser,url,root):
    results,errors=[],[]
    page=browser.new_page(viewport={'width':1440,'height':1000},accept_downloads=True)
    page.set_default_timeout(120000)
    page.on('pageerror',lambda e:errors.append(str(e)))
    page.goto(url+'/?view=play');page.wait_for_function('window.battle?.ui.autoLab.best')
    page.evaluate('noLoop();window.liveBefore=JSON.stringify({level:battle.game.level,units:battle.game.units.map(u=>[u.id,u.pos.x,u.hp]),settings:battle.game.settings,dev:localStorage.getItem("bannieres-dev-v1"),campaign:localStorage.getItem("bannieres-save-v1"),brain:battle.ui.autoLab.brain.export()})')

    def check(name,expression,target=page):
        assert target.evaluate(expression),name
        results.append({'name':name,'pass':True})

    def value(selector,v,target=page):
        target.locator(selector).fill(str(v));target.locator(selector).dispatch_event('input')

    page.locator('#simulationTab').click();sim_tab(page,'settings');page.locator('#simEditScenario').click()
    check('Editeur accessible depuis la simulation avec 133 variables','document.getElementById("scenarioDialog").open&&battle.simulation.editor.fields.size===133&&!battle.simulation.running')
    page.locator('#sceneFiles summary').click()
    page.locator('#sceneTemplate').select_option('blank');page.locator('#sceneNew').click();page.locator('#sceneName').fill('Mon terrain IA')
    check('Niveau vierge editable sans changement des cartes de campagne','battle.simulation.editor.draft.level.walls.length===0&&Levels.length===5')
    scene_tab(page,'army')
    for team,roster in [(0,{'infantry':3,'archer':2,'mage':1,'cavalry':0}),(1,{'infantry':2,'archer':1,'mage':1,'cavalry':0})]:
        for kind,n in roster.items():value('#scene-roster'+str(team)+'-'+kind,n)

    def draw(tool,a,b=None):
        scene_tab(page,'map')
        page.locator('#sceneTool').select_option(tool)
        page.locator('#sceneCanvas').scroll_into_view_if_needed()
        r=page.locator('#sceneCanvas').bounding_box()
        def p(point):return (r['x']+point[0]/4800*r['width'],r['y']+point[1]/3300*r['height'])
        x,y=p(a);page.mouse.move(x,y);page.mouse.down()
        if b:
            x,y=p(b);page.mouse.move(x,y,steps=5)
        page.mouse.up()

    draw('walls',(1800,700),(1950,1100));draw('water',(2250,50),(2550,3250));draw('bridges',(2150,1400),(2650,1850));draw('heart',(2400,1650));draw('castle1',(3950,950));draw('rocks',(1700,2300))
    check('Placements reels au pointeur : murs eau pont coeur chateau et rocher','(()=>{const l=battle.simulation.editor.draft.level;return l.walls.length===1&&l.water.length===1&&l.bridges.length===1&&l.rocks.length===1&&Math.abs(l.heart.x-2400)<2&&Math.abs(l.castles[1].y-950)<2;})()')
    page.locator('#sceneUndo').click();check('Annuler retire la derniere edition de carte','battle.simulation.editor.draft.level.rocks.length===0')
    draw('select',(1875,900),(1925,950))
    page.locator('#sceneCoordinates input').first.fill('1800');page.locator('#sceneCoordinates input').first.dispatch_event('change')
    check('Un element existant se deplace et accepte des coordonnees exactes','Math.abs(battle.simulation.editor.draft.level.walls[0][0]-1800)<1')
    scene_tab(page,'variables')
    page.locator('#sceneSearch').fill('wander');value('#scene-steering-wanderRadius',95);value('#scene-steering-wanderWeight',2.5)
    check('Vrais curseurs Wander et champs numeriques synchronises','battle.simulation.editor.draft.parameters["steering.wanderWeight"]===2.5&&document.querySelector("#scene-steering-wanderRadius").previousElementSibling.value==="95"')
    page.locator('#sceneSearch').fill('Points de vie');value('#scene-unit-infantry-hp',420)
    page.locator('#sceneSearch').fill('chateau')
    page.locator('#sceneSearch').fill('');page.locator('#sceneScope').select_option('castle1');value('#scene-castle1-hp',7300)
    page.locator('#sceneScope').select_option('ai');value('#scene-ai-decisionTime',.5)
    page.locator('#sceneScope').select_option('steering');page.locator('#sceneCheck').click()
    check('Verification effectue un vrai placement et controle la navigation','document.getElementById("sceneFeedback").textContent.includes("Niveau valide")')
    page.evaluate('document.querySelector(".scene-layout").scrollTop=0')
    scene_tab(page,'map')
    page.screenshot(path=str(root/'artifacts/scenario-editor.png'))
    with page.expect_download() as info:page.locator('#sceneExport').click()
    info.value.save_as(str(root/'artifacts/custom-scenario.json'))
    exported=json.loads((root/'artifacts/custom-scenario.json').read_text(encoding='utf-8'))
    assert exported['parameters']['steering.wanderWeight']==2.5
    results.append({'name':'Export JSON du niveau et de tous ses coefficients','pass':True})
    bad=json.loads(json.dumps(exported));bad['level']['walls']=[[100,100,-500,400]]
    page.locator('#sceneImport').set_input_files({'name':'bad.json','mimeType':'application/json','buffer':json.dumps(bad).encode()})
    page.wait_for_function('document.getElementById("sceneFeedback").textContent.includes("Import impossible")')
    check('Import invalide refuse sans perdre le niveau edite','battle.simulation.editor.draft.level.name==="Mon terrain IA"')
    page.locator('#sceneImport').set_input_files({'name':'level.json','mimeType':'application/json','buffer':json.dumps(exported).encode()})
    page.wait_for_function('document.getElementById("sceneFeedback").textContent.includes("Niveau importé")')
    page.locator('#sceneApply').click()
    check('La simulation utilise vraiment carte effectifs PV et Wander personnalises','(()=>{const g=battle.simulation.display;return !document.getElementById("scenarioDialog").open&&g.level.name==="Mon terrain IA"&&g.units.length===12&&g.castles[1].maxHp===7300&&g.dragon.steering.wanderRadius===95&&g.dragon.steering.wanderWeight===2.5&&g.units.find(u=>!u.team&&u.type==="infantry").maxHp===420&&!g.map.isBlocked(2400,1650,20)&&g.map.isBlocked(2400,800,20);})()')
    check('Bibliotheque de niveaux persiste avec les parametres','JSON.parse(localStorage.getItem("bannieres-scenarios-v1"))[0].parameters["steering.wanderRadius"]===95')
    page.evaluate('window.customID=battle.simulation.scenario.id;document.getElementById("simDuration").value=20;document.getElementById("simPopulation").value=4;battle.simulation.speed=64;battle.simulation.startConfigured();for(let i=0;i<2500&&battle.simulation.job.generation<2;i++)battle.simulation.advance(.1);battle.simulation.refresh();battle.simulation.draw(0,16)')
    check('Entrainement de deux generations dans le niveau cree','battle.simulation.job.generation===2&&battle.simulation.job.history[0].episodes===4&&battle.simulation.job.options.scenario.id===customID')
    check('Le meilleur du niveau est conserve separement','JSON.parse(localStorage.getItem("bannieres-scenario-brains-v1"))[customID].brain.weights.length===540')
    check('Cartes normales modificateurs campagne et cerveau standard restent intacts','liveBefore===JSON.stringify({level:battle.game.level,units:battle.game.units.map(u=>[u.id,u.pos.x,u.hp]),settings:battle.game.settings,dev:localStorage.getItem("bannieres-dev-v1"),campaign:localStorage.getItem("bannieres-save-v1"),brain:battle.ui.autoLab.brain.export()})')
    page.screenshot(path=str(root/'artifacts/scenario-training.png'))
    page.evaluate('window.carriedBrain=JSON.stringify(battle.simulation.job.champion.export());document.getElementById("simOrigin").value="current";battle.simulation.newSeries()')
    check('Une nouvelle serie peut reprendre les poids du meilleur precedent sans reutiliser ses scores','JSON.stringify(battle.simulation.job.champion.export())===carriedBrain&&battle.simulation.job.history.length===0')
    page.locator('#simTest').click()
    page.evaluate('window.testWeights=JSON.stringify(battle.simulation.job.population[0].export());for(let i=0;i<1500&&!battle.simulation.job.completed;i++)battle.simulation.advance(.1);battle.simulation.refresh()')
    check('Test sans mutation : un seul cerveau termine et garde exactement ses poids','battle.simulation.job.completed&&!battle.simulation.running&&battle.simulation.job.options.population===1&&JSON.stringify(battle.simulation.job.champion.export())===testWeights')
    # Le Worker accepte les mêmes scénarios que le mode visible.
    worker=page.evaluate('''()=>new Promise((resolve,reject)=>{const w=new Worker('src/trainingWorker.js');w.onerror=e=>{w.terminate();reject(new Error(e.message));};w.onmessage=e=>{if(e.data.type==='error'){w.terminate();reject(new Error(e.data.message));}if(e.data.type==='complete'){w.terminate();resolve(e.data.data);}};w.postMessage({type:'start',brain:battle.ui.autoLab.brain.export(),options:{scenario:battle.simulation.scenario,population:1,seconds:5,generations:1}});})''')
    assert worker['completed'] and worker['options']['scenario']['level']['name']=='Mon terrain IA'
    results.append({'name':'Worker et simulation visible acceptent les memes scenarios','pass':True})
    page.reload();page.wait_for_function('window.battle?.simulation');page.evaluate('noLoop()');page.locator('#simulationTab').click()
    sim_tab(page,'settings')
    page.locator('#simScenario').select_option(exported['id'])
    check('Niveau et cerveau retrouves apres rechargement','battle.simulation.scenario.level.name==="Mon terrain IA"&&battle.simulation.editor.savedBrain(battle.simulation.scenario)!==null')
    context=browser.new_context(viewport={'width':390,'height':844},has_touch=True,is_mobile=True);mobile=context.new_page();mobile.on('pageerror',lambda e:errors.append(str(e)))
    mobile.goto(url+'/?view=play');mobile.wait_for_function('window.battle?.simulation');mobile.locator('#simulationTab').tap();sim_tab(mobile,'settings');mobile.locator('#simEditScenario').tap()
    check('Editeur mobile cadre dans la fenetre sans debordement','(()=>{const r=document.getElementById("scenarioDialog").getBoundingClientRect();return r.left>=0&&r.right<=innerWidth&&r.height<=innerHeight&&document.documentElement.scrollWidth<=innerWidth;})()',mobile)
    scene_tab(mobile,'variables')
    mobile.locator('#sceneSearch').fill('wander');value('#scene-steering-wanderWeight',3,mobile)
    check('Coefficients modifiables au toucher sur mobile','battle.simulation.editor.draft.parameters["steering.wanderWeight"]===3',mobile)
    mobile.screenshot(path=str(root/'artifacts/scenario-mobile.png'))
    assert not errors,errors
    results.append({'name':'Aucune erreur JavaScript dans creation entrainement et test personnalises','pass':True})
    (root/'artifacts/scenario-results.json').write_text(json.dumps(results,ensure_ascii=False,indent=2),encoding='utf-8')
    context.close();page.close();return results
