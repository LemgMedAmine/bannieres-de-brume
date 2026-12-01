"""Entraînement réel du réseau dans le Worker, sans renderer ni sauvegarde de campagne."""
import json
import time


def run_evolution_checks(browser, url, root, train=False):
    page = browser.new_page(viewport={'width': 1440, 'height': 960})
    page.set_default_timeout(120000)
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url + '/?view=play')
    page.wait_for_function('window.battle!==undefined')
    page.evaluate('noLoop()')

    def run(brain, options):
        return page.evaluate('''args=>new Promise((resolve,reject)=>{
          const worker=new Worker('src/trainingWorker.js');window.evolutionWorker=worker;
          worker.onerror=e=>{worker.terminate();reject(new Error(e.message));};
          worker.onmessage=e=>{window.evolutionProgress=e.data;if(e.data.type==='error'){worker.terminate();reject(new Error(e.data.message));}if(e.data.type==='complete'||e.data.type==='validated'){worker.terminate();resolve(e.data.data);}};
          worker.postMessage({type:'start',brain:args.brain,options:args.options});
        })''', {'brain': brain, 'options': options})

    before = page.evaluate('JSON.stringify({time:battle.game.time,save:localStorage.getItem("bannieres-save-v1"),phase:battle.game.phase})')
    seconds = 120 if train else 12
    baseline = run(page.evaluate('NeuralBrain.charge().export()'), {'population': 1, 'seconds': seconds, 'generations': 1})
    print('Neural baseline: '+json.dumps(baseline['best']), flush=True)
    starter = run(page.evaluate('NeuralBrain.starter().export()'), {'population': 1, 'seconds': seconds, 'generations': 1})
    print('Neural starter: '+json.dumps(starter['best']), flush=True)
    report = {'baseline': baseline, 'starter': starter, 'errors': errors}
    if train:
        began = time.monotonic()
        trained = run(starter['brain'], {'population': 8, 'seconds': 120, 'generations': 3})
        report['trainingWallSeconds'] = round(time.monotonic()-began, 2)
        report['trained'] = trained
        assert all(a['best'] <= b['best'] for a, b in zip(trained['history'], trained['history'][1:])), 'Elite regression'
        print('Neural trained: '+json.dumps({'best': trained['best'], 'history': trained['history'], 'wallSeconds': report['trainingWallSeconds']}), flush=True)
        validated = run(trained['brain'], {'population': 1, 'seconds': 180, 'trials': 3, 'generations': 1, 'validation': True})
        report['validation'] = validated
        print('Neural validation: '+json.dumps(validated['best']), flush=True)
        model = {'version': 1, 'kind': 'bannieres-neuroevolution', 'scenario': 'citadel-v1', 'trained': True, 'brain': trained['brain'], 'training': {k: v for k, v in trained.items() if k != 'brain'}, 'validation': {'wins': validated['best']['wins'], 'fitness': validated['bestFitness'], 'trials': validated['best']['trials']}}
        (root/'assets/ai/champion.json').write_text(json.dumps(model, ensure_ascii=False, indent=2), encoding='utf-8')
    after = page.evaluate('JSON.stringify({time:battle.game.time,save:localStorage.getItem("bannieres-save-v1"),phase:battle.game.phase})')
    assert before == after, 'Training changed live game or campaign'
    assert not errors, errors
    (root/'artifacts/evolution-results.json').write_text(json.dumps(report, ensure_ascii=False, indent=2), encoding='utf-8')
    page.close()
    return [{'name': 'Worker neuronal : vraies simulations et aucun effet sur la partie', 'pass': True}]
