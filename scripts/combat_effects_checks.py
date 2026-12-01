"""Animations, impacts et rendu sans mutation dans le vrai navigateur du jeu."""
import json


def run_combat_effects_checks(browser, url, root):
    page = browser.new_page(viewport={'width': 1440, 'height': 960})
    errors, results = [], []
    page.on('pageerror', lambda e: errors.append(str(e)))
    page.goto(url + '/?view=play')
    page.wait_for_function('window.battle !== undefined')
    page.evaluate('noLoop()')
    page.evaluate('()=>new Promise(resolve=>requestAnimationFrame(()=>requestAnimationFrame(resolve)))')
    page.evaluate('''()=>{
      noLoop();document.querySelector('#deploymentTip').dataset.dismissed='true';
      const g=battle.game;g.weather.set('cloudy');g.settings.weatherIntensity=0;g.start();g.units=[];g.selected.clear();
      window.combatPairs=Object.keys(Config.units).map((type,i)=>{
        const a=new Unit(600+i*103,1620,type,0),b=new Unit(636+i*103,1640,'infantry',1);
        a.target=b;a.state='attaque';a.attackTimer=.1;b.order={x:b.pos.x,y:b.pos.y,mode:'hold'};g.units.push(a,b);return {a,b};
      });
      g.commander=combatPairs[0].a;g.enemyCommander=combatPairs[0].b;g.grid.rebuild(g.units);
      battle.camera.setZoom(2);battle.camera.center({x:820,y:1600});battle.ui.refreshWeather();battle.ui.refresh();battle.renderer.draw(0,1);
    }''')

    def check(name, expression):
        assert page.evaluate(expression), name + ' ' + str(page.evaluate('window.combatCheckState||null'))
        results.append({'name': name, 'pass': True})

    check('Anticipation des cinq classes avant le coup', 'combatPairs.every(({a})=>battle.renderer.poseFor(a)==="attack"&&battle.renderer.attackProgress(a)<0)')
    page.screenshot(path=str(root / 'artifacts/combat-anticipation.png'))
    page.evaluate('window.beforeAttackImage=document.querySelector("#canvasHost canvas").toDataURL();for(const {a,b}of combatPairs)a.attack(battle.game,b);battle.renderer.draw(0,1)')
    check('Declenchement visuel des cinq classes', 'combatPairs.every(({a})=>battle.renderer.attackProgress(a)===0)')
    check('Image modifiee par les attaques', 'window.beforeAttackImage!==document.querySelector("#canvasHost canvas").toDataURL()')
    page.evaluate('''()=>{
      const g=battle.game;
      for(const {a,b}of combatPairs){
        if(a.base.range>100){const p=g.projectiles.find(p=>p.source===a);p.pos.set(b.pos);p.previousPos.set(p.pos);p.update(0,g);}
        a.previousAttackAge=a.attackAge=.07;b.hitTime=.15;b.flash=.1;
      }
      for(const p of g.effects)p.update(.08);
      battle.renderer.draw(0,1);
    }''')
    check('Sang, etincelles, traces au sol et explosion visibles', '["blood","hit","stain","spell"].every(kind=>battle.game.effects.some(p=>p.kind===kind&&p.alive))')
    page.screenshot(path=str(root / 'artifacts/combat-impacts.png'))
    check('Rendu des impacts sans mutation ni tirage aleatoire', '''(()=>{
      const g=battle.game,snapshot=()=>JSON.stringify({seed:g.seed,units:g.units.map(u=>[u.pos.x,u.pos.y,u.vel.x,u.vel.y,u.attackAge,u.hitTime,u.hp,u.facing]),effects:g.effects.map(p=>[p.pos.x,p.pos.y,p.life,p.integrations]),projectiles:g.projectiles.map(p=>[p.pos.x,p.pos.y,p.life])});
      const before=snapshot();for(const zoom of [.5,1,2.2]){battle.camera.setZoom(zoom);battle.renderer.draw(0,.5);}return before===snapshot();
    })()''')
    check('Fin de geste puis retour a la garde', '''(()=>{
      for(const {a}of combatPairs){a.previousAttackAge=a.attackAge=1;a.attackTimer=.5;}return combatPairs.every(({a})=>battle.renderer.poseFor(a)==='idle');
    })()''')
    check('Brouillard : effets ennemis caches hors vision', '''(()=>{
      const g=battle.game;g.weather.set('fog');g.effects=[];g.effect(2600,1600,'spell',1);g.effect(2600,1600,'stain',1);
      battle.camera.setZoom(2);battle.camera.center({x:2600,y:1600});battle.renderer.draw(0,1);const effects=g.effects;g.effects=[];battle.renderer.draw(0,1);const blank=document.querySelector('#canvasHost canvas').toDataURL();
      g.effects=effects;battle.renderer.draw(0,1);return effects.every(p=>!g.isVisible(p))&&blank===document.querySelector('#canvasHost canvas').toDataURL();
    })()''')
    page.evaluate('''()=>{
      const g=battle.game;g.weather.set('cloudy');g.effects=[];const {a,b}=combatPairs[0];a.attack(g,b);b.takeDamage(9999,false,g,a);
      for(const p of g.effects)p.update(.28);battle.camera.center({x:820,y:1600});battle.renderer.draw(0,1);
    }''')
    page.screenshot(path=str(root / 'artifacts/combat-fallen.png'))
    check('Corps au sol avec extinction progressive', 'battle.game.effects.some(p=>p.kind==="fall"&&p.ground&&p.life<p.duration)')
    check('Pause : animation et particules figees au rendu', '''(()=>{
      const g=battle.game;g.pause();battle.renderer.draw(0,1);
      const snapshot=()=>JSON.stringify({units:g.units.map(u=>[u.attackAge,u.attackTimer,u.hitTime,u.flash,u.pos.x,u.pos.y]),effects:g.effects.map(p=>[p.life,p.pos.x,p.pos.y])}),beforeState=snapshot();
      const canvas=document.querySelector('#canvasHost canvas'),ctx=canvas.getContext('2d'),pixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;g.tick(1);battle.renderer.draw(0,.3);
      const afterPixels=ctx.getImageData(0,0,canvas.width,canvas.height).data;let difference=0;
      for(let i=0;i<pixels.length;i++)difference+=Math.abs(pixels[i]-afterPixels[i]);
      // Le readback GPU peut changer quelques pixels d'anticrenelage : tolerance moyenne < 0,001/255.
      return beforeState===snapshot()&&difference/pixels.length<.001;
    })()''')
    check('Combat reel : effets bornes pendant une melee prolongee', '''(()=>{
      const g=battle.game;g.loadLevel(0);g.weather.set('cloudy');g.units=g.units.filter(u=>u.type!=='cavalry');
      g.commander.hp=g.commander.maxHp=5000;g.enemyCommander.hp=g.enemyCommander.maxHp=5000;let allied=0,enemy=0;
      for(const u of g.units){
        const i=u.team?enemy++:allied++,p=g.map.nearestFree(700+(u.team?70:0)+(i%3)*25,1600+Math.floor(i/3)*33,u.radius);u.pos.set(p.x,p.y);u.previousPos.set(u.pos);u.order={x:p.x,y:p.y,mode:'hold'};
      }
      g.grid.rebuild(g.units);g.start();let seen=false;
      for(let i=0;i<360;i++){g.tick(1/60);seen ||= g.effects.some(p=>p.kind==='blood');if(g.effects.length>180)return false;}
      battle.camera.setZoom(1.65);battle.camera.center({x:770,y:1730});battle.ui.refreshWeather();battle.ui.refresh();battle.renderer.draw(0,1);
      return seen&&g.effects.length>0&&g.units.some(u=>u.hp<u.maxHp);
    })()''')
    page.screenshot(path=str(root / 'artifacts/combat-battle-effects.png'))
    check('Rendu après la mort du commandant quand un soldat boucle son animation de marche', '''(() => {
      const {game:g,camera,renderer}=battle;
      g.loadLevel(0);g.start();g.time=60;
      const c=g.commander,e=g.enemyCommander;
      const u=new Unit(c.pos.x-180,c.pos.y+110,'infantry',0);
      g.units=[c,u,e];
      c.hp=1;e.pos.set(c.pos.x+35,c.pos.y);e.previousPos.set(e.pos);e.attackTimer=e.thinkTimer=0;
      u.order={x:u.pos.x+400,y:u.pos.y,mode:'move'};
      u.vel.set(50,0);u.animationPhase=u.previousAnimationPhase=1023.9;
      camera.setZoom(.95);camera.center(c.pos);
      g.tick(Config.step);
      if(c.alive||u.previousAnimationPhase>=0||u.animationPhase<0||renderer.poseFor(u)!=='walk')return false;
      for(const alpha of [0,.1,.5,1])renderer.draw(0,alpha);
      const before=g.time;g.tick(Config.step);renderer.draw(0,.1);
      return g.phase==='battle'&&g.time>before&&u.alive&&g.selected.has(u.id);
    })()''')
    check('Rendu du dragon à la jonction de deux cycles de vol', '''(() => {
      const {game:g,camera,renderer}=battle,d=g.dragon;
      camera.center(d.pos);
      d.flightPhase=d.previousFlightPhase=Math.PI*200-.03;
      g.tick(Config.step);
      if(d.previousFlightPhase>=0||d.flightPhase<0)return false;
      for(const alpha of [0,.1,.5,1])renderer.draw(0,alpha);
      return true;
    })()''')
    page.evaluate('loop()')
    page.wait_for_function('battle.game.time>60.25', timeout=5000)
    assert not errors, errors
    results.append({'name': 'Aucune erreur JavaScript dans les nouveaux rendus', 'pass': True})
    (root / 'artifacts/combat-effects-results.json').write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding='utf-8')
    page.close()
    return results
