"""Audit structurel sans dépendance ; complète les tests exécutés dans Chrome."""
import json
import math
import pathlib
import re
import struct

ROOT = pathlib.Path(__file__).resolve().parents[1]


def main():
    results = []
    html = (ROOT / 'index.html').read_text(encoding='utf-8')
    scripts = re.findall(r'<script src="([^"]+)"', html)
    results.append({'name': 'p5 local chargé avant Vehicle et sketch en dernier', 'pass': scripts[0] == 'vendor/p5.min.js' and scripts[2] == 'src/vehicle.js' and scripts[-1] == 'src/sketch.js'})
    results.append({'name': 'Tous les scripts référencés existent', 'pass': all((ROOT / s).is_file() for s in scripts)})
    for path in sorted((ROOT / 'src').glob('*.js')):
        code = path.read_text(encoding='utf-8')
        classes = re.findall(r'^class\s+(\w+)', code, re.MULTILINE)
        valid = len(classes) <= 1 and (not classes or path.stem == classes[0][0].lower() + classes[0][1:])
        results.append({'name': f'Une classe par fichier et nom cohérent : {path.name}', 'pass': valid})
        assert not re.search(r'console\.log|\bprint\(', code), path
    results.append({'name': 'Aucune dépendance réseau pour jouer', 'pass': not re.search(r'<(?:script|link)[^>]+(?:src|href)="https?://', html)})
    results.append({'name': 'Source de référence conservée', 'pass': (ROOT / 'PRINCIPES_DE_CODE.md').stat().st_size == 16204})
    for name in ['commander','infantry','archer','mage','cavalry']:
        path=ROOT/'assets'/'sprites'/(name+'.png')
        header=path.read_bytes()[:26] if path.is_file() else b''
        valid=False
        if len(header)==26 and header[:8]==b'\x89PNG\r\n\x1a\n':
            width,height=struct.unpack('>II',header[16:24])
            valid=width>=1600 and height>=800 and header[25]==6
        results.append({'name':f'Planche générée RGBA haute résolution : {name}', 'pass':valid})
    for name in ['sprites/idle.png','environment/materials.png','environment/props.png']:
        path=ROOT/'assets'/name
        header=path.read_bytes()[:26] if path.is_file() else b''
        valid=len(header)==26 and header[:8]==b'\x89PNG\r\n\x1a\n'
        if valid:
            width,height=struct.unpack('>II',header[16:24]);valid=width>=1500 and height>=700
            if name!='environment/materials.png':valid=valid and header[25]==6
        results.append({'name':'Décor ou repos généré : '+name,'pass':valid})
    for name in ['dragons/ocean.png','dragons/mountain.png','dragons/cloud.png','dragons/frost.png','buildings/castles.png']:
        path=ROOT/'assets'/name
        header=path.read_bytes()[:26] if path.is_file() else b''
        valid=len(header)==26 and header[:8]==b'\x89PNG\r\n\x1a\n'
        if valid:
            width,height=struct.unpack('>II',header[16:24]);valid=width>=1024 and height>=1024 and header[25]==6
        results.append({'name':'Modèle de siège ou drake généré RGBA : '+name,'pass':valid})
    prompts=ROOT/'assets'/'dragons'/'prompts.json'
    results.append({'name':'Prompts des drakes et châteaux conservés','pass':prompts.is_file() and bool(json.loads(prompts.read_text(encoding='utf-8')).get('generation'))})
    worker = (ROOT / 'src/trainingWorker.js').read_text(encoding='utf-8')
    imports = re.findall(r"'([a-zA-Z]+\.js)'", worker)
    results.append({'name':'Dépendances du Worker local présentes', 'pass':bool(imports) and all((ROOT/'src'/name).is_file() for name in imports)})
    champion = json.loads((ROOT/'assets/ai/champion.json').read_text(encoding='utf-8'))
    brain = champion['brain']
    results.append({'name':'Champion neuronal fourni : architecture et 540 poids finis', 'pass':brain['architecture']==[20,16,12] and len(brain['weights'])==540 and all(isinstance(w,(float,int)) and math.isfinite(w) and abs(w)<=8 for w in brain['weights'])})
    results.append({'name':'Champion issu de simulations et validation séparée conservées', 'pass':champion['trained'] is True and len(champion['training']['history'])>=3 and len(champion['validation']['trials'])==3 and champion['validation']['wins']>=1})
    for result in results:
        print(('PASS ' if result['pass'] else 'FAIL ') + result['name'])
    (ROOT / 'artifacts/audit-results.json').write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding='utf-8')
    assert all(r['pass'] for r in results)


if __name__ == '__main__':
    main()
