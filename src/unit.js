"use strict";
class Unit extends Vehicle {
  constructor(x,y,type,team,difficulty='tactician') {
    super(x,y);this.type=type;this.team=team;this.base=Config.units[type];
    this.difficulty=Config.difficulties[difficulty];const hp=team===1?this.difficulty.hp:1;
    this.maxHp=this.base.hp*hp;this.hp=this.maxHp;this.stamina=this.base.stamina;
    this.radius=type==='cavalry'?17:type==='commander'?16:11;this.maxSpeed=this.base.speed;
    this.maxForce=type==='cavalry'?300:250;this.target=null;this.order=null;this.slot=null;
    this.path=[];this.pathIndex=0;this.pathTimer=0;this.thinkTimer=(this.id%9)*.04;this.attackTimer=.3;
    this.state='formation';this.selected=false;this.neighbors=[];this.candidates=[];this.goal=createVector(x,y);
    this.runDistance=0;this.facing=team===0?1:-1;this.flash=0;this.followFormation=false;
    this.attackAge=1;this.previousAttackAge=1;this.attackDuration=type==='mage'?.55:type==='archer'?.38:.44;this.attackAngle=0;this.attackFacing=this.facing;this.attackCharged=false;this.hitTime=0;this.hitAngle=0;
    this.routeGoal=createVector(-10000,-10000);this.routePosition=createVector(x,y);this.animationPhase=this.id%8;this.previousAnimationPhase=this.animationPhase;
    this.travelHeading=team===0?0:Math.PI;this.yieldTime=0;this.yieldSide=this.motionKey%2?1:-1;this.passageState='libre';this.contactNeighbors=[];this.leaderOffset=createVector();this.clearanceGoal=createVector();
  }
  freePassageSide(game,cx,cy,nx,ny,distance,preferred){
    this.clearanceGoal.set(cx+nx*distance*preferred,cy+ny*distance*preferred);
    if(!game.map.isBlocked(this.clearanceGoal.x,this.clearanceGoal.y,this.radius+3)&&game.map.lineClear(this.pos,this.clearanceGoal,this.radius+3))return preferred;
    this.clearanceGoal.set(cx-nx*distance*preferred,cy-ny*distance*preferred);
    return !game.map.isBlocked(this.clearanceGoal.x,this.clearanceGoal.y,this.radius+3)&&game.map.lineClear(this.pos,this.clearanceGoal,this.radius+3)?-preferred:preferred;
  }
  updateLeaderPassage(game,dt){
    this.yieldTime=Math.max(0,this.yieldTime-dt);this.passageState='libre';
    const leader=game.commander;if(this.team!==0||this===leader||!leader?.alive)return;
    if(game.chargeMode&&!this.followFormation){this.yieldTime=0;return;}
    const h=leader.travelHeading,dx=Math.cos(h),dy=Math.sin(h),rx=this.pos.x-leader.pos.x,ry=this.pos.y-leader.pos.y;
    const along=rx*dx+ry*dy,lateral=-rx*dy+ry*dx,width=leader.radius+this.radius+30;
    if(leader.vel.magSq()>15**2&&along> -35&&along<110+leader.vel.mag()*.95&&Math.abs(lateral)<width){
      if(this.yieldTime<=0){const preferred=Math.abs(lateral)>5?(lateral<0?-1:1):(this.motionKey%2?1:-1);this.yieldSide=this.freePassageSide(game,leader.pos.x+dx*along,leader.pos.y+dy*along,-dy,dx,leader.radius+this.radius+38,preferred);}
      this.yieldTime=.65;
    }
    if(this.yieldTime>0)this.passageState='ecartement';
  }
  decide(game,dt) {
    this.updateLeaderPassage(game,dt);
    if(game.phase==='deployment'){
      this.pathTimer-=dt;this.target=null;this.state=this.followFormation?'rassemblement':'tenir';
      if(this.followFormation){game.formation.target(game,this,this.goal);this.planRoute(game);}return;
    }
    let attackOrder=this.team===0&&this.order?.mode==='attack',orderedTarget=null;
    if(attackOrder){
      orderedTarget=game.findTarget(this.order.targetId);if(orderedTarget&&(!orderedTarget.alive||orderedTarget.team===this.team))orderedTarget=null;
      if(!orderedTarget){this.order={x:this.pos.x,y:this.pos.y,mode:'hold'};this.target=null;this.path=[];this.pathIndex=0;attackOrder=false;}
      else if(game.isVisible(orderedTarget)){this.order.x=orderedTarget.pos.x;this.order.y=orderedTarget.pos.y;}
      else if(Math.hypot(this.order.x-this.pos.x,this.order.y-this.pos.y)<25){this.order={x:this.pos.x,y:this.pos.y,mode:'hold'};this.target=null;attackOrder=false;}
    }
    if(this.team===0&&this.order?.mode==='move'&&(this.order.x-this.pos.x)**2+(this.order.y-this.pos.y)**2<12**2&&this.vel.magSq()<18**2)this.order.mode='hold';
    const directMove=this.team===0&&(this.order?.mode==='move'||attackOrder&&!game.isVisible(orderedTarget));
    const followsLeader=this.team===0&&this.followFormation&&game.commander.alive;
    let assembling=false;
    if(followsLeader){game.formation.target(game,this,this.goal);assembling=(this.goal.x-this.pos.x)**2+(this.goal.y-this.pos.y)**2>90**2;}

    this.thinkTimer-=dt;this.attackTimer-=dt;this.pathTimer-=dt;this.flash=Math.max(0,this.flash-dt);
    const weather=game.weather;
    if(this.thinkTimer<=0&&!attackOrder){
      this.thinkTimer=this.team?this.difficulty.think:.22;
      const sight=game.unitStat(this,'sight')*weather.sight;
      game.grid.query(this.pos.x,this.pos.y,sight,this.candidates);
      let best=null,bestScore=Infinity;
      const tactical=this.team?this.difficulty.tactical:1;
      for(const other of this.candidates){
        if(other.team===this.team||!other.alive)continue;
        let score=(other.pos.x-this.pos.x)**2+(other.pos.y-this.pos.y)**2;
        if(tactical>0&&other.type===this.base.strong)score*=.48;
        if(tactical>1)score*=.5+other.hp/other.maxHp;
        if(other.id===this.preferredTargetId)score*=.3;
        if(score<bestScore&&game.map.lineClear(this.pos,other.pos)){best=other;bestScore=score;}
      }
      const castle=game.castles[1-this.team],canSiege=this.team===1||this.order?.mode==='charge'||(castle.pos.x-this.pos.x)**2+(castle.pos.y-this.pos.y)**2<(sight+castle.radius)**2;
      this.target=best||(!this.followFormation&&castle.alive&&canSiege?castle:null);
    }
    if(attackOrder)this.target=game.isVisible(orderedTarget)?orderedTarget:null;
    if(this.target&&(!this.target.alive||!(this.target instanceof Castle)&&!attackOrder&&(this.target.pos.x-this.pos.x)**2+(this.target.pos.y-this.pos.y)**2>(game.unitStat(this,'sight')*weather.sight*1.1)**2))this.target=null;
    this.state=this.order?.mode==='hold'?'tenir':this.order?.mode==='charge'?'charge':'formation';
    if(this.target&&!directMove&&!assembling&&this.yieldTime<=0){
      const d2=(this.target.pos.x-this.pos.x)**2+(this.target.pos.y-this.pos.y)**2;
      const range=game.unitStat(this,'range')+(this.target instanceof Castle?this.target.radius:0);
      if(d2<=range**2&&game.attackLine(this,this.target)){
        this.state='attaque';if(this.attackTimer<=0)this.attack(game,this.target);
      }else if(this.order?.mode!=='hold'&&!this.followFormation){this.state='poursuite';}
      const tactical=this.team?this.difficulty.tactical:1;
      if(!(this.target instanceof Castle)&&!attackOrder&&tactical&&this.base.range>100&&d2<105**2&&this.order?.mode!=='hold'&&!this.followFormation)this.state='repli';
      if(tactical>1&&this.hp<this.maxHp*.23&&this.type!=='commander')this.state='abri';
    }
    if(directMove||this.manualUntil>game.time){this.target=null;this.state='marche';}else if(assembling){this.target=null;this.state='rassemblement';}
    if(this.state==='poursuite'){
      this.goal.set(this.target.pos);
      if(this.target instanceof Castle){this.target.contactPoint(this.pos,this.goal,Math.max(this.radius+5,game.unitStat(this,'range')*.65),(this.motionKey%7-3)*.07);const free=game.map.nearestFree(this.goal.x,this.goal.y,this.radius);this.goal.set(free.x,free.y);}
      else {
        if(this.team&&this.difficulty.tactical>0){const t=Math.min(.9,Math.sqrt((this.goal.x-this.pos.x)**2+(this.goal.y-this.pos.y)**2)/Math.max(1,this.maxSpeed));this.goal.x+=this.target.vel.x*t;this.goal.y+=this.target.vel.y*t;}
        if(this.team&&this.difficulty.tactical>1&&this.type==='cavalry'){this.goal.y+=this.motionKey%2?110:-110;}
      }
    }else if(this.state==='abri'){
      const o=game.map.obstacles.reduce((best,o)=>!best||(o.pos.x-this.pos.x)**2+(o.pos.y-this.pos.y)**2<(best.pos.x-this.pos.x)**2+(best.pos.y-this.pos.y)**2?o:best,null);
      if(o){const dx=o.pos.x-this.target.pos.x,dy=o.pos.y-this.target.pos.y,d=Math.max(1,Math.hypot(dx,dy));this.goal.set(o.pos.x+dx/d*(o.radius+45),o.pos.y+dy/d*(o.radius+45));}
    }else if(this.order){this.goal.set(this.order.x,this.order.y);}
    else if(this.team===1){
      game.castles[0].contactPoint(this.pos,this.goal,Math.max(this.radius+5,game.unitStat(this,'range')*.65),(this.motionKey%7-3)*.07);
    }else if(!followsLeader)this.goal.set(this.pos);
    if(this.yieldTime>0)this.state='ecartement';
    this.planRoute(game);
  }
  planRoute(game){
    if(this.order?.mode==='hold'&&(this.goal.x-this.pos.x)**2+(this.goal.y-this.pos.y)**2<12**2){this.path=[];this.pathIndex=0;this.routeGoal.set(this.goal);return;}
    if(this.pathTimer<=0&&this.state!=='attaque'&&this.state!=='repli'){
      const changed=(this.goal.x-this.routeGoal.x)**2+(this.goal.y-this.routeGoal.y)**2>28**2;
      const distance=(this.goal.x-this.pos.x)**2+(this.goal.y-this.pos.y)**2;
      const stuck=(this.pos.x-this.routePosition.x)**2+(this.pos.y-this.routePosition.y)**2<8**2;
      if(changed||(!this.path.length&&distance>20**2)||(stuck&&distance>90**2)){
        this.path=game.navigation.findPath(this.pos,this.goal);this.pathIndex=0;this.routeGoal.set(this.goal);
      }
      this.routePosition.set(this.pos);this.pathTimer=1.1+(this.motionKey%5)*.12;
    }
  }
  applyBehaviors(game,dt) {
    const weather=game.weather;
    this.maxSpeed=game.unitStat(this,'speed')*weather.speed*(this.stamina<15?.63:1);
    this.maxForce=(this.type==='cavalry'?this.steer('cavalryForce',300):this.steer('unitForce',250))*game.settings.force*weather.grip;
    this._sum.set(0,0);
    const neighbors=game.grid.query(this.pos.x,this.pos.y,this.steer('neighborRadius',90),this.neighbors);
    const leader=game.commander,ownLeader=this.team===0&&leader?.alive&&this!==leader;
    if(this.state==='repli'&&this.target){this._sum.add(this.pursuit(this.target,true));}
    else if(this.state==='attaque')this._sum.add(this._force.set(-this.vel.x*5,-this.vel.y*5).limit(this.maxForce));
    else {
      while(this.pathIndex<this.path.length-1&&(this.pos.x-this.path[this.pathIndex].x)**2+(this.pos.y-this.path[this.pathIndex].y)**2<38**2)this.pathIndex++;
      const next=this.pathIndex>=this.path.length-1?this.goal:this.path[this.pathIndex];
      if(this.team&&this.difficulty.tactical===0&&this.state==='poursuite')this._sum.add(this.seek(next));
      else if(ownLeader&&this.followFormation&&this.pathIndex>=this.path.length-1){
        this.leaderOffset.set(this.goal.x-leader.pos.x,this.goal.y-leader.pos.y);this._sum.add(this.leaderFollowing(leader,this.leaderOffset));
      }else this._sum.add(this.arrival(next,this.pathIndex<this.path.length-1?25:65));
      if(this.followFormation&&this.type!=='commander')this._sum.add(this.flock(neighbors).mult(this.steer('flockWeight',.09)*game.settings.cohesion));
    }
    const forced=game.scenario?.behaviors[this.team],behavior=forced&&forced!=='normal'?forced:this.behaviorOverride;
    if(behavior)this._sum.set(this.experimental(game,neighbors,dt,behavior));
    if(ownLeader&&this.yieldTime>0){
      this._sum.mult(.08);this._sum.add(this.leaderFollowing(leader,this.leaderOffset,this.yieldSide).mult(1.5));
    }else if(ownLeader&&game.chargeMode&&!this.followFormation){
      const next=this.state==='attaque'&&this.target?this.target.pos:this.path[this.pathIndex]||this.goal;
      const h=Math.atan2(next.y-this.pos.y,next.x-this.pos.x),lateral=-(leader.pos.x-this.pos.x)*Math.sin(h)+(leader.pos.y-this.pos.y)*Math.cos(h),side=Math.abs(lateral)>5?(lateral>0?-1:1):this.yieldSide;
      let avoidLeader=this.leaderAvoidance(leader,next,side);
      if(avoidLeader.magSq()>1){
        const time=Math.min(.55,Math.hypot(leader.pos.x-this.pos.x,leader.pos.y-this.pos.y)/Math.max(35,this.maxSpeed)),r=leader.radius+this.radius+22;
        const freeSide=this.freePassageSide(game,leader.pos.x+leader.vel.x*time+Math.cos(h)*r*.65,leader.pos.y+leader.vel.y*time+Math.sin(h)*r*.65,-Math.sin(h),Math.cos(h),r+20,side);
        if(freeSide!==side)avoidLeader=this.leaderAvoidance(leader,next,freeSide);
        this.passageState='contournement';this._sum.mult(.25);this._sum.add(avoidLeader.mult(1.35));
      }
    }
    this.contactNeighbors.length=0;
    for(const other of neighbors){
      if(this===leader&&other.team===0&&other!==this)continue;
      if(ownLeader&&other===leader&&(this.yieldTime>0||this.passageState==='contournement'))continue;
      this.contactNeighbors.push(other);
    }
    this._sum.add(this.separation(this.contactNeighbors).mult(game.settings.separation));
    this._sum.add(this.collisionAvoidance(this.contactNeighbors).mult(this.steer('collisionWeight',.65)));
    // Priorité aux contacts imminents ; somme pondérée pour les corrections douces.
    const avoid=game.map.avoidance(this);
    if(avoid.magSq()>this.maxForce*this.maxForce*.65){this._sum.mult(.25);this._sum.add(avoid.mult(this.steer('obstaclePriority',1.5)));}
    else this._sum.add(avoid.mult(this.steer('obstacleWeight',1.2)));
    this._sum.add(this.boundaries(game.map.width,game.map.height).mult(this.steer('boundaryWeight',1)));
    this._sum.limit(this.maxForce);this.applyForce(this._sum);
    const moving=this.vel.magSq()>18**2;
    const maxStamina=game.unitStat(this,'stamina');this.stamina=Math.max(0,Math.min(maxStamina,this.stamina+(moving?-2.3*weather.fatigue*game.settings.fatigue:4.5)*dt));
    const commander=this.team===0?game.commander:game.enemyCommander;
    if(commander?.alive&&(this.pos.x-commander.pos.x)**2+(this.pos.y-commander.pos.y)**2<180**2)this.stamina=Math.min(maxStamina,this.stamina+2.2*dt);
    this.runDistance=moving?Math.min(200,this.runDistance+this.vel.mag()*dt):Math.max(0,this.runDistance-100*dt);
  }
  experimental(game,neighbors,dt,behavior=this.behaviorOverride){
    const target=this.target||game.units.find(u=>u.team!==this.team&&u.alive)||game.commander;
    const leader=game.units.find(u=>u.team===this.team&&u.type==='commander'&&u!==this)||target;
    switch(behavior){
      case 'seek':return this.seek(this.goal);
      case 'flee':return this.flee(target.pos);
      case 'arrival':return this.arrival(this.goal);
      case 'pursuit':return this.pursuit(target);
      case 'evasion':return this.pursuit(target,true);
      case 'offset':return this.offsetPursuit(target);
      case 'wander':return this.wander(dt);
      case 'path':return this.pathFollowing([game.level.spawn,...game.map.points,game.level.enemy]);
      case 'wall':return this.wallFollowing(game.map);
      case 'flow':return this.flowFollowing(game.time);
      case 'collision':return this.collisionAvoidance(neighbors);
      case 'separation':return this.separation(neighbors);
      case 'cohesion':return this.cohesion(neighbors);
      case 'alignment':return this.alignment(neighbors);
      case 'flocking':return this.flock(neighbors);
      case 'leader':return this.leaderFollowing(leader,this.slot||{x:-90,y:0});
      case 'interpose':return this.interpose(leader,target);
      case 'shadow':return this.shadow(target);
      case 'docking':return this.docking(this.goal,game.formation.angle*Math.PI/180);
      case 'hide':return this.hide(target,game.map.obstacles);
      case 'explore':return this.explore(game.map,dt);
      case 'boundaries':return this.boundaries(game.map.width,game.map.height,200);
      case 'dithering':{
        const avoid=game.map.avoidance(this);if(avoid.magSq()>1)return avoid;
        // Tirage déterministe dans le temps, sans altérer la RNG de combat.
        const sample=(Math.sin(this.motionKey*12.9898+Math.floor(game.time*10)*78.233)*43758.5453)%1;
        if(Math.abs(sample)<.65)return this.arrival(this.goal);return this.wander(dt);
      }
      default:return this._force.set(0,0);
    }
  }
  attack(game,target) {
    if(!this.alive||!target?.alive)return;
    this.attackTimer=game.unitStat(this,'cooldown')*(this.stamina<15?1.4:1);
    this.attackAge=0;this.previousAttackAge=0;this.attackAngle=Math.atan2(target.pos.y-this.pos.y,target.pos.x-this.pos.x);
    if(Math.abs(target.pos.x-this.pos.x)>6)this.facing=target.pos.x<this.pos.x?-1:1;
    this.attackFacing=this.facing;this.attackCharged=this.type==='cavalry'&&this.runDistance>115;
    game.onSound?.(this.type==='archer'?'bow':this.type==='mage'?'cast':'swing',this.pos.x,this.pos.y);
    if(this.base.range>100){
      game.projectiles.push(new Projectile(this,target,game));
      if(this.type==='mage')game.effect(this.pos.x,this.pos.y,'cast',this.team,{angle:this.attackAngle});return;
    }
    let damage=game.unitStat(this,'damage');
    if(target.type===this.base.strong)damage*=1.45;
    if(this.attackCharged){damage*=1.6;this.runDistance=0;}
    target.takeDamage(damage,false,game,this);
  }
  takeDamage(amount,magic,game,source=null) {
    if(!this.alive||amount<=0)return;
    this.hp=Math.max(0,this.hp-amount*(magic?1:1-game.unitStat(this,'armor')));this.flash=.15;
    this.hitTime=.22;this.hitAngle=source?Math.atan2(this.pos.y-source.pos.y,this.pos.x-source.pos.x):(this.facing>0?Math.PI:0);
    const options={angle:this.hitAngle,power:Math.min(1.7,.7+amount/60)};
    game.effect(this.pos.x,this.pos.y,'blood',this.team,options);
    game.effect(this.pos.x,this.pos.y,'stain',this.team,options);
    if(!magic)game.effect(this.pos.x,this.pos.y,'hit',this.team,options);
    if(this.hp===0){this.alive=false;this.vel.set(0,0);game.onUnitDeath(this);game.effect(this.pos.x,this.pos.y,'fall',this.team,{...options,type:this.type,facing:this.facing});}
  }
  updateFacing(game){
    // Le regard de combat prime sur le mouvement, notamment lors du repli.
    if(this.target?.alive&&(this.state==='attaque'||this.state==='repli')){
      const dx=this.target.pos.x-this.pos.x;if(Math.abs(dx)>6)this.facing=dx<0?-1:1;return;
    }
    const leader=game.commander,speed2=this.vel.magSq();
    if(this.followFormation&&leader?.alive&&leader!==this&&
      (speed2<10**2||speed2<28**2&&(this.goal.x-this.pos.x)**2+(this.goal.y-this.pos.y)**2<35**2)){
      this.facing=leader.facing;return;
    }
    // Les petites corrections de separation ne retournent pas une garde immobile.
    if(this.order?.mode==='hold'&&!this.behaviorOverride)return;
    if(Math.abs(this.vel.x)>12&&Math.abs(this.vel.x)>Math.abs(this.vel.y)*.25)this.facing=this.vel.x<0?-1:1;
  }
  update(dt,game) {
    this.previousAttackAge=this.attackAge;this.attackAge=Math.min(1,this.attackAge+dt);this.hitTime=Math.max(0,this.hitTime-dt);
    const x=this.pos.x,y=this.pos.y;super.update(dt);game.map.resolve(this,x,y);
    if(this.vel.magSq()>18**2)this.travelHeading=Math.atan2(this.vel.y,this.vel.x);
    this.updateFacing(game);
    this.previousAnimationPhase=this.animationPhase;
    if(this.vel.magSq()>64)this.animationPhase+=dt*18*game.settings.animationSpeed*Math.max(.65,Math.min(1.5,this.vel.mag()/this.base.speed));
    if(this.animationPhase>1024){this.animationPhase-=1024;this.previousAnimationPhase-=1024;}
    if(this.behaviorOverride==='docking'&&(this.pos.x-this.goal.x)**2+(this.pos.y-this.goal.y)**2<15**2)this.heading=game.formation.angle*Math.PI/180;
  }
}
