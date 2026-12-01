"""Prepare licensed medieval recordings locally; Chrome decodes OGG/MP3 to PCM."""
import base64
import hashlib
import io
import json
import pathlib
import shutil
import threading
import urllib.request
import wave
import zipfile
from http.server import ThreadingHTTPServer
from duel_checks import ROOT, QuietHandler, sync_playwright

CACHE=ROOT/'artifacts/audio-sources'
OUT=ROOT/'assets/audio'
SOURCES={
    'rpg-real.zip':('Kenney','https://opengameart.org/content/50-rpg-sound-effects','https://opengameart.org/sites/default/files/RPGsounds_Kenney.zip'),
    'sword.zip':('StarNinjas','https://opengameart.org/content/20-sword-sound-effects-attacks-and-clashes','https://opengameart.org/sites/default/files/sword_-_starninjas_1.zip'),
    'clash.zip':('StarNinjas','https://opengameart.org/content/20-sword-sound-effects-attacks-and-clashes','https://opengameart.org/sites/default/files/sword_clash_-_starninjas_0.zip'),
    'weapons.zip':('artisticdude','https://opengameart.org/content/rpg-sound-pack','https://opengameart.org/sites/default/files/rpg_sound_pack.zip'),
    'music.wav':('RandomMind','https://opengameart.org/content/medieval-the-old-tower-inn','https://opengameart.org/sites/default/files/Loop_The_Old_Tower_Inn.wav'),
    'battle.mp3':('RandomMind','https://opengameart.org/content/medieval-battle','https://opengameart.org/sites/default/files/battle_8.mp3'),
    'victory.mp3':('RandomMind','https://opengameart.org/content/medieval-victory-theme','https://opengameart.org/sites/default/files/victory_0.mp3'),
    'defeat.mp3':('RandomMind','https://opengameart.org/content/medieval-defeat-theme','https://opengameart.org/sites/default/files/defeat_0.mp3'),
}


def main():
    CACHE.mkdir(parents=True,exist_ok=True)
    for name,(_,_,url) in SOURCES.items():
        if not (CACHE/name).exists():urllib.request.urlretrieve(url,CACHE/name)
    inputs={}
    selections={
        'rpg-real.zip':{'ui':'OGG/bookFlip1.ogg','dodge':'OGG/cloth1.ogg','step':'OGG/footstep02.ogg','wood':'OGG/chop.ogg','creak':'OGG/creak2.ogg'},
        'sword.zip':{'swing':'sword - StarNinjas/sword.4.ogg','heavy':'sword - StarNinjas/sword.7.ogg'},
        'clash.zip':{'hit':'sword_clash.3.ogg','shield':'sword_clash.6.ogg','parry':'sword_clash.1.ogg'},
        'weapons.zip':{'magic':'RPG Sound Pack/battle/spell.wav','bow':'RPG Sound Pack/battle/swing2.wav','fire':'RPG Sound Pack/NPC/fireball.wav','start':'RPG Sound Pack/battle/sword-unsheathe.wav','mail':'RPG Sound Pack/inventory/chainmail1.wav'},
    }
    # All outputs are recordings or edits/layers of recordings; no synthesized bleeps.
    for archive,items in selections.items():
        with zipfile.ZipFile(CACHE/archive) as z:
            for key,name in items.items():
                if name not in z.namelist():
                    if key=='fire':name='RPG Sound Pack/battle/magic1.wav'
                    else:raise ValueError(name)
                target=CACHE/(key+pathlib.Path(name).suffix);target.write_bytes(z.read(name));inputs[key]=target
            if archive=='rpg-real.zip':(OUT/'KENNEY-LICENSE.txt').write_bytes(z.read('license.txt'))
    for key in ['victory','defeat']:inputs[key]=CACHE/(key+'.mp3')
    server=ThreadingHTTPServer(('127.0.0.1',0),QuietHandler)
    threading.Thread(target=server.serve_forever,daemon=True).start()
    sounds=[]
    try:
        with sync_playwright() as p:
            browser=p.chromium.launch(executable_path='C:/Program Files/Google/Chrome/Application/chrome.exe',headless=True)
            page=browser.new_page()
            page.goto(f'http://127.0.0.1:{server.server_port}/tests/harness.html')
            page.evaluate('window.audioBuild=new AudioContext({sampleRate:22050});window.audioSamples={}')
            for key,path in inputs.items():
                page.evaluate('''async ({key,path})=>{const data=await (await fetch(path)).arrayBuffer();const b=await audioBuild.decodeAudioData(data);const m=new Float32Array(b.length);for(let c=0;c<b.numberOfChannels;c++){const v=b.getChannelData(c);for(let i=0;i<m.length;i++)m[i]+=v[i]/b.numberOfChannels;}audioSamples[key]=m;}''',{'key':key,'path':'/'+path.relative_to(ROOT).as_posix()})
            for name in ['ui','swing','heavy','hit','shield','parry','bow','magic','dodge','step','fire','start','victory','defeat','ambience']:
                encoded=page.evaluate('''name=>{
                    let samples;
                    if(name==='ambience'){
                        samples=new Float32Array(22050*24);
                        for(const [key,start,gain]of [['mail',.5,.14],['step',3,.1],['dodge',5,.16],['creak',8,.13],['step',11,.1],['mail',14,.12],['creak',19,.13],['dodge',22,.15]]){const v=audioSamples[key],off=Math.floor(start*22050);for(let i=0;i<v.length&&i+off<samples.length;i++)samples[i+off]+=v[i]*gain;}
                    }else{
                        const src=audioSamples[name],rate=name==='heavy'?.82:1,max=name==='ui'?.28:name==='start'?1.5:name==='victory'||name==='defeat'?7:4;
                        samples=new Float32Array(Math.min(Math.ceil(src.length/rate),Math.floor(max*22050)));
                        for(let i=0;i<samples.length;i++){const j=i*rate,k=Math.floor(j);samples[i]=(src[k]||0)*(1-j+k)+(src[k+1]||0)*(j-k);}
                        if(name==='shield'){const wood=audioSamples.wood;for(let i=0;i<samples.length;i++)samples[i]=samples[i]*.7+(wood[i]||0)*.4;}
                    }
                    let peak=0;for(const x of samples)peak=Math.max(peak,Math.abs(x));const gain=name==='ambience'?1:.78/Math.max(.01,peak),bytes=new Uint8Array(samples.length*2),view=new DataView(bytes.buffer);
                    for(let i=0;i<samples.length;i++){const fade=Math.min(1,i/110,(samples.length-i)/660);view.setInt16(i*2,Math.round(Math.max(-.94,Math.min(.94,samples[i]*gain*fade))*32767),true);}
                    let text='';for(let i=0;i<bytes.length;i+=8192)text+=String.fromCharCode(...bytes.subarray(i,i+8192));return btoa(text);
                }''',name)
                pcm=base64.b64decode(encoded)
                with wave.open(str(OUT/(name+'.wav')),'wb') as w:w.setparams((1,2,22050,len(pcm)//2,'NONE','not compressed'));w.writeframes(pcm)
                sounds.append({'name':name,'file':name+'.wav','seconds':len(pcm)/44100,'provenance':'CC0 recorded Foley / authored medieval composition'})
            browser.close()
    finally:server.shutdown()
    shutil.copyfile(CACHE/'music.wav',OUT/'music.wav')
    shutil.copyfile(CACHE/'battle.mp3',OUT/'battleMusic.mp3')
    sounds.extend([{'name':'music','file':'music.wav','title':'The Old Tower Inn','author':'RandomMind','loop':True}, {'name':'battleMusic','file':'battleMusic.mp3','title':'Medieval: Battle','author':'RandomMind','loop':True}])
    sources=[{'name':name,'author':author,'page':page,'download':url,'license':'CC0-1.0','sha256':hashlib.sha256((CACHE/name).read_bytes()).hexdigest()} for name,(author,page,url) in SOURCES.items()]
    (OUT/'manifest.json').write_text(json.dumps({'version':2,'theme':'medieval acoustic / recorded weapons','generator':'scripts/prepare_medieval_audio.py','sounds':sounds,'sources':sources},ensure_ascii=False,indent=2),encoding='utf-8')
    print(f'{len(sounds)} medieval audio assets prepared.',flush=True)


if __name__=='__main__':main()
