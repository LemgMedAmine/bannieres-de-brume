"""Archive de livraison ; exclut outils, profils de navigateur et caches."""
import pathlib
import zipfile

ROOT = pathlib.Path(__file__).resolve().parents[1]
FILES = ['index.html', 'style.css', 'LANCER_JEU.bat', 'README.md', 'HANDOFF.md', 'TASKS.md', 'PRINCIPES_DE_CODE.md', 'THIRD_PARTY_NOTICES.md']
FILES += [str(p.relative_to(ROOT)) for folder in ['src', 'vendor', 'tests'] for p in (ROOT / folder).glob('*') if p.is_file()]
FILES += [str(p.relative_to(ROOT)) for p in (ROOT / 'assets').rglob('*') if p.is_file()]
FILES += [str(p.relative_to(ROOT)) for p in (ROOT / 'scripts').glob('*.py')]
FILES += [str(p.relative_to(ROOT)) for p in (ROOT / 'artifacts').glob('*') if p.is_file() and p.suffix in ['.png', '.json']]
archive = ROOT / 'Bannieres_de_Brume.zip'
with zipfile.ZipFile(archive, 'w', zipfile.ZIP_DEFLATED) as bundle:
    for name in FILES:
        bundle.write(ROOT / name, name)
with zipfile.ZipFile(archive) as bundle:
    assert bundle.testzip() is None
    assert {'index.html', 'HANDOFF.md', 'vendor/p5.min.js', 'scripts/serve.py'} <= set(bundle.namelist())
    assert all('assets/sprites/'+name+'.png' in bundle.namelist() for name in ['commander','infantry','archer','mage','cavalry'])
    assert {'assets/sprites/idle.png','assets/environment/materials.png','assets/environment/props.png'}<=set(bundle.namelist())
    assert {'src/trainingWorker.js','src/evolutionTrainer.js','assets/ai/champion.json'}<=set(bundle.namelist())
    assert {'src/simulationMode.js','scripts/simulation_checks.py','artifacts/simulation-results.json'}<=set(bundle.namelist())
    assert {'src/scenarioSettings.js','src/scenarioEditor.js','tests/scenarioTests.js','scripts/scenario_checks.py','artifacts/scenario-results.json'}<=set(bundle.namelist())
    assert {'src/mainMenu.js','src/letterSoldier.js','scripts/menu_checks.py','scripts/menu_navigation.py','artifacts/menu-results.json'}<=set(bundle.namelist())
    assert {'src/gameAudio.js','src/modeHelp.js','scripts/generate_audio.py','scripts/experience_checks.py','assets/audio/manifest.json'}<=set(bundle.namelist())
    assert {'src/duelAnimation.js','scripts/prepare_medieval_audio.py','scripts/medieval_checks.py','assets/audio/battleMusic.mp3','assets/audio/KENNEY-LICENSE.txt'}<=set(bundle.namelist())
    assert {'assets/audio/'+name+'.wav' for name in ['ui','swing','heavy','hit','shield','parry','bow','magic','dodge','step','fire','start','victory','defeat','ambience','music']}<=set(bundle.namelist())
    assert {'vendor/three.module.js','vendor/GLTFLoader.js','vendor/DRACOLoader.js','vendor/draco_decoder.wasm','vendor/THREE-LICENSE.txt','vendor/DRACO-LICENSE.txt'}<=set(bundle.namelist())
    assert {'assets/models/'+name+'.glb' for name in ['silver-knight','azure-champion','t1-sentinel','silver-knight-lod','t1-sentinel-lod']}<=set(bundle.namelist())
    assert not any('.tools' in name or 'browser-profile' in name or '__pycache__' in name for name in bundle.namelist())
print(f'{archive.name} : {len(FILES)} fichiers, {archive.stat().st_size:,} octets, integrite OK')
