"use strict";
// Imported skinned GLB models; the tactical p5 renderer remains independent.
class DuelRenderer {
  constructor(host,combat,onReady,onError){
    this.host=host;this.combat=combat;this.ready=false;this.reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;this.crowd=[];this.characters=new Map();this.lastTime=0;
    for(let team=0;team<2;team++)for(let row=0;row<3;row++)for(let col=0;col<10;col++){
      const f=new DuelFighter(team?'boss':'aelis',team),angle=(team?1:-1)*(.12+col*.102),radius=435+row*45;
      f.pos.set(Math.sin(angle)*radius,-Math.cos(angle)*radius);f.facing=Math.atan2(-f.pos.x,-f.pos.y);this.crowd.push(f);
    }
    this.initialize().then(()=>{this.ready=true;this.draw();onReady();}).catch(error=>{this.error=error.message;onError(error);});
    this.observer=new ResizeObserver(()=>this.resize());this.observer.observe(host);
  }
  async initialize(){
    const [T,{GLTFLoader},{DRACOLoader},{clone}]=await Promise.all([import('../vendor/three.module.js'),import('../vendor/GLTFLoader.js'),import('../vendor/DRACOLoader.js'),import('../vendor/SkeletonUtils.js')]);this.T=T;this.cloneRig=clone;
    this.webgl=new T.WebGLRenderer({antialias:true,alpha:false,powerPreference:'high-performance'});this.webgl.setPixelRatio(Math.min(1.5,devicePixelRatio||1));
    this.webgl.shadowMap.enabled=true;this.webgl.shadowMap.type=T.PCFSoftShadowMap;this.webgl.toneMapping=T.ACESFilmicToneMapping;this.webgl.toneMappingExposure=1.18;this.host.appendChild(this.webgl.domElement);
    this.scene=new T.Scene();this.scene.background=new T.Color('#b1c5ca');this.scene.fog=new T.Fog('#b1c5ca',1100,3200);this.camera=new T.PerspectiveCamera(43,1,5,6500);this.resize();
    this.environment();this.landscape();
    const draco=new DRACOLoader();draco.setDecoderPath('vendor/');draco.setWorkerLimit(2);const loader=new GLTFLoader().setDRACOLoader(draco),names=['silver-knight','azure-champion','t1-sentinel','silver-knight-lod','t1-sentinel-lod'];
    const assets=await Promise.all(names.map(name=>loader.loadAsync('assets/models/'+name+'.glb')));this.assets=Object.fromEntries(names.map((name,i)=>[name,assets[i]]));
    this.makeCharacter('aelis','silver-knight',165);this.makeCharacter('kael','azure-champion',178);this.makeCharacter('boss','t1-sentinel',188);
    this.makeCrowd(0,'silver-knight-lod');this.makeCrowd(1,'t1-sentinel-lod');draco.dispose();this.makeEffects();
  }
  resize(){if(!this.webgl)return;const w=Math.max(1,this.host.clientWidth),h=Math.max(1,this.host.clientHeight);this.webgl.setSize(w,h);this.camera.aspect=w/h;this.camera.updateProjectionMatrix();}
  environment(){
    const T=this.T;this.scene.add(new T.HemisphereLight('#d1e7ff','#7c7351',2.1));
    const sun=new T.DirectionalLight('#fff1d3',3.5);sun.position.set(-260,540,330);sun.castShadow=true;sun.shadow.mapSize.set(2048,2048);sun.shadow.camera.left=-780;sun.shadow.camera.right=780;sun.shadow.camera.top=650;sun.shadow.camera.bottom=-650;sun.shadow.camera.far=1600;sun.shadow.normalBias=.7;sun.shadow.bias=-.00015;this.scene.add(sun);
    const rim=new T.DirectionalLight('#9bbdff',1.6);rim.position.set(350,210,-250);this.scene.add(rim);
    // A local HDR-like studio sky supplies readable reflections on metal armour.
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=256;const g=canvas.getContext('2d'),gradient=g.createLinearGradient(0,0,0,256);gradient.addColorStop(0,'#d2e7ff');gradient.addColorStop(.42,'#b2c5ce');gradient.addColorStop(.52,'#f0e7cc');gradient.addColorStop(.58,'#4c5940');gradient.addColorStop(1,'#28322c');g.fillStyle=gradient;g.fillRect(0,0,512,256);g.fillStyle='#fff8de';g.fillRect(90,30,35,95);g.fillStyle='#b8d1ef';g.fillRect(350,25,60,85);
    const sky=new T.CanvasTexture(canvas);sky.mapping=T.EquirectangularReflectionMapping;sky.colorSpace=T.SRGBColorSpace;const pmrem=new T.PMREMGenerator(this.webgl);this.envTarget=pmrem.fromEquirectangular(sky);this.scene.environment=this.envTarget.texture;sky.dispose();pmrem.dispose();
  }
  landscape(){
    const T=this.T;let seed=733;const rnd=()=>{seed=seed*16807%2147483647;return seed/2147483647;};
    const canvas=document.createElement('canvas');canvas.width=512;canvas.height=512;const ctx=canvas.getContext('2d');ctx.fillStyle='#727955';ctx.fillRect(0,0,512,512);
    for(let i=0;i<34000;i++){const x=rnd()*512,y=rnd()*512;ctx.fillStyle=i%3?'rgba(28,45,22,.13)':'rgba(205,194,126,.17)';ctx.fillRect(x,y,1+rnd()*2,1+rnd()*4);}
    const texture=new T.CanvasTexture(canvas);texture.wrapS=texture.wrapT=T.RepeatWrapping;texture.repeat.set(22,22);texture.colorSpace=T.SRGBColorSpace;texture.anisotropy=4;
    const floor=new T.Mesh(new T.PlaneGeometry(6000,6000),new T.MeshStandardMaterial({map:texture,color:'#87936d',roughness:1}));floor.rotation.x=-Math.PI/2;floor.receiveShadow=true;this.scene.add(floor);
    const circle=new T.Mesh(new T.RingGeometry(400,403,160),new T.MeshStandardMaterial({color:'#d2bc82',roughness:.9,side:T.DoubleSide}));circle.rotation.x=-Math.PI/2;circle.position.y=.35;this.scene.add(circle);
    const hillMaterial=new T.MeshStandardMaterial({color:'#75876a',roughness:1});
    for(let i=0;i<12;i++){const hill=new T.Mesh(new T.SphereGeometry(1,32,16),hillMaterial);hill.scale.set(420,100+rnd()*150,240);hill.position.set((i-5.5)*400,-35,-1550-rnd()*220);this.scene.add(hill);}
    const leaf=new T.MeshStandardMaterial({color:'#3c604b',roughness:1}),wood=new T.MeshStandardMaterial({color:'#63513c',roughness:1}),foliage=new T.SphereGeometry(1,12,10),trunk=new T.CylinderGeometry(4,8,100,9);
    for(let i=0;i<24;i++){const x=(i-11.5)*135,z=-860-rnd()*170,stem=new T.Mesh(trunk,wood);stem.position.set(x,45,z);this.scene.add(stem);for(let j=0;j<4;j++){const crown=new T.Mesh(foliage,leaf);crown.scale.set(35+rnd()*25,35+rnd()*22,30+rnd()*24);crown.position.set(x+(rnd()-.5)*38,100+j*11,z+(rnd()-.5)*25);this.scene.add(crown);}}
    this.banners=[];for(let team=0;team<2;team++)for(const z of [-265,265]){
      const pole=new T.Mesh(new T.CylinderGeometry(2,2.8,225,12),new T.MeshStandardMaterial({color:'#8f7e53',metalness:.55,roughness:.4}));pole.position.set((team?1:-1)*620,112,z);this.scene.add(pole);
      const flag=new T.Mesh(new T.PlaneGeometry(66,95,12,8),new T.MeshStandardMaterial({color:team?'#8d302e':'#226878',roughness:.95,side:T.DoubleSide}));flag.position.set(pole.position.x+34,166,z);flag.userData.base=Float32Array.from(flag.geometry.attributes.position.array);this.scene.add(flag);this.banners.push(flag);
    }
  }
  makeCharacter(kit,asset,height){
    const T=this.T,gltf=this.assets[asset],model=this.cloneRig(gltf.scene),root=new T.Group();root.add(model);this.scene.add(root);model.updateMatrixWorld(true);
    const bounds=new T.Box3().setFromObject(model),size=bounds.getSize(new T.Vector3()),center=bounds.getCenter(new T.Vector3()),scale=height/size.y;
    model.scale.multiplyScalar(scale);model.position.set(-center.x*scale,-bounds.min.y*scale,-center.z*scale);
    const materials=[];let triangles=0,bones=0;
    model.traverse(o=>{if(o.isBone)bones++;if(o.isMesh){o.castShadow=true;o.receiveShadow=true;o.frustumCulled=false;triangles+=(o.geometry.index?.count||o.geometry.attributes.position.count)/3;o.material=o.material.clone();o.material.roughness=Math.max(.4,o.material.roughness||.5);o.material.envMapIntensity=.6;materials.push({material:o.material,emissive:o.material.emissive.clone()});}});
    const mixer=new T.AnimationMixer(model),clips=new Map(gltf.animations.map(a=>[a.name,a]));
    // Every rig uses the same named Mixamo joints. Borrow only rotations for
    // missing combat clips, preserving each character's own proportions/root.
    for(const source of ['azure-champion','t1-sentinel'])for(const clip of this.assets[source].animations)if(!clips.has(clip.name))clips.set(clip.name,new T.AnimationClip(clip.name,clip.duration,clip.tracks.filter(t=>t.name.endsWith('.quaternion')).map(t=>t.clone())));
    const actions=new Map();for(const [name,clip]of clips)actions.set(name,mixer.clipAction(clip));
    const bonesByName={};model.traverse(o=>{if(o.isBone)bonesByName[o.name.replace(/^mixamorig[:_]?/,'')]=o;});
    const entry={root,model,mixer,actions,materials,triangles,bones,bonesByName,state:null,attack:null,scale};this.characters.set(kit,entry);
    // Calibrate the grip once in the shared sword stance, in this rig's proportions.
    const stance=actions.get('idle');stance.reset().play();mixer.update(.2);root.updateMatrixWorld(true);
    this.equipment(entry,kit);
    mixer.stopAllAction();entry.motion=new DuelAnimation(T,entry);root.visible=false;
    const ring=new T.Mesh(new T.RingGeometry(32,33,64),new T.MeshBasicMaterial({color:DuelFighter.kits[kit].color,side:T.DoubleSide,transparent:true,opacity:.8}));ring.rotation.x=-Math.PI/2;ring.position.y=.5;root.add(ring);
  }
  equipment(entry,kit){
    const T=this.T,boss=kit==='boss',gold=new T.MeshStandardMaterial({color:boss?'#bd8e54':'#d6bd7e',metalness:.82,roughness:.28}),steel=new T.MeshStandardMaterial({color:boss?'#aeb1b8':'#dbe2e4',metalness:.88,roughness:.24}),leather=new T.MeshStandardMaterial({color:'#342621',roughness:.9});
    const sword=new T.Group(),bladeShape=new T.Shape();bladeShape.moveTo(-4.5,5);bladeShape.lineTo(-4,61);bladeShape.lineTo(0,77);bladeShape.lineTo(4,61);bladeShape.lineTo(4.5,5);bladeShape.closePath();
    const blade=new T.Mesh(new T.ExtrudeGeometry(bladeShape,{depth:2,bevelEnabled:true,bevelSegments:3,bevelSize:.8,bevelThickness:.65,steps:1}),steel);blade.position.z=-1;sword.add(blade);
    const guardShape=new T.Shape();guardShape.moveTo(-18,-2);guardShape.quadraticCurveTo(-11,5,0,1);guardShape.quadraticCurveTo(11,5,18,-2);guardShape.lineTo(18,-5);guardShape.quadraticCurveTo(8,0,0,-3);guardShape.quadraticCurveTo(-8,0,-18,-5);guardShape.closePath();
    const guard=new T.Mesh(new T.ExtrudeGeometry(guardShape,{depth:4,bevelEnabled:true,bevelSegments:3,bevelSize:1,bevelThickness:.7}),gold);guard.position.z=-2;sword.add(guard);
    const grip=new T.Mesh(new T.CylinderGeometry(2.4,2.8,16,16),leather);grip.position.y=-11;sword.add(grip);
    for(let i=0;i<6;i++){const wrap=new T.Mesh(new T.TorusGeometry(2.7,.45,5,16),gold);wrap.rotation.x=Math.PI/2;wrap.position.y=-5-i*2.4;sword.add(wrap);}
    const pommel=new T.Mesh(new T.SphereGeometry(4,16,12),gold);pommel.position.y=-23;pommel.scale.set(1,1.15,.7);sword.add(pommel);
    const gem=new T.Mesh(new T.SphereGeometry(1.8,12,8),new T.MeshStandardMaterial({color:DuelFighter.kits[kit].color,emissive:DuelFighter.kits[kit].color,emissiveIntensity:.3,metalness:.2,roughness:.15}));gem.position.set(0,-23,2.7);sword.add(gem);
    const fuller=new T.Mesh(new T.CylinderGeometry(.45,.45,47,7),gold);fuller.position.set(0,32,2.5);sword.add(fuller);
    const shield=new T.Group(),shape=new T.Shape();shape.moveTo(-24,28);shape.quadraticCurveTo(0,36,24,28);shape.quadraticCurveTo(25,-6,0,-37);shape.quadraticCurveTo(-25,-6,-24,28);
    const rim=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:4,bevelEnabled:true,bevelSegments:4,bevelSize:2,bevelThickness:1.2,curveSegments:24}),gold);shield.add(rim);
    const face=new T.Mesh(new T.ExtrudeGeometry(shape,{depth:3,bevelEnabled:true,bevelSegments:3,bevelSize:1,bevelThickness:.8,curveSegments:24}),new T.MeshStandardMaterial({color:boss?'#701e23':kit==='kael'?'#163e70':'#284b66',metalness:.52,roughness:.38}));face.scale.set(.89,.89,1);face.position.z=4;shield.add(face);
    const crestShape=new T.Shape();for(let i=0;i<16;i++){const angle=i*Math.PI/8,r=i%2?7:15,x=Math.sin(angle)*r,y=Math.cos(angle)*r;if(i===0)crestShape.moveTo(x,y);else crestShape.lineTo(x,y);}crestShape.closePath();const crest=new T.Mesh(new T.ExtrudeGeometry(crestShape,{depth:2,bevelEnabled:true,bevelSize:.5,bevelThickness:.4,bevelSegments:2}),gold);crest.position.set(0,3,8);shield.add(crest);
    const bossGem=gem.clone();bossGem.position.set(0,3,11);bossGem.scale.setScalar(2);shield.add(bossGem);
    for(let i=0;i<10;i++){const angle=i*Math.PI/5,rivet=new T.Mesh(new T.SphereGeometry(1.2,8,6),steel);rivet.position.set(Math.sin(angle)*19,Math.cos(angle)*24+1,7);shield.add(rivet);}
    sword.scale.setScalar(1/entry.scale);shield.scale.setScalar(1/entry.scale);entry.bonesByName.RightHand.add(sword);entry.bonesByName.LeftHand.add(shield);entry.sword=sword;entry.shield=shield;
    // Equipment stays in hand space. Cancelling the wrist's world rotation every
    // frame made blades spin independently of the strike and shields slide around.
    const handRotation=new T.Quaternion(),desired=new T.Quaternion(),gripOffset=new T.Vector3(0,11,0);
    entry.bonesByName.RightHand.getWorldQuaternion(handRotation);
    desired.setFromEuler(new T.Euler(.55,0,-.12));sword.quaternion.copy(handRotation).invert().multiply(desired).normalize();
    sword.position.copy(gripOffset).applyQuaternion(sword.quaternion).multiplyScalar(1/entry.scale);
    entry.bonesByName.LeftHand.getWorldQuaternion(handRotation);
    desired.setFromEuler(new T.Euler(.08,-.4,0));shield.quaternion.copy(handRotation).invert().multiply(desired).normalize();
    shield.position.set(-3,6,8).applyQuaternion(handRotation.invert()).multiplyScalar(1/entry.scale);
    entry.swordGrip=sword.quaternion.clone();entry.shieldGrip=shield.quaternion.clone();
    for(const equipment of [sword,shield])equipment.traverse(o=>{if(o.isMesh){o.castShadow=true;o.receiveShadow=true;}});
  }
  makeCrowd(team,asset){
    const T=this.T,gltf=this.assets[asset],model=this.cloneRig(gltf.scene);model.updateMatrixWorld(true);
    const bounds=new T.Box3().setFromObject(model),height=bounds.max.y-bounds.min.y,scale=113/height;
    const mixer=new T.AnimationMixer(model),idle=gltf.animations.find(a=>a.name==='idle');if(idle){mixer.clipAction(idle).play();mixer.update(.2);}
    const bones={};model.traverse(o=>{if(o.isBone)bones[o.name.replace(/^mixamorig[:_]?/,'')]=o;});
    // Bake a salute into a static LOD, then instance it instead of skinning 60 rigs.
    if(bones.RightArm)bones.RightArm.rotation.z-=1.1;if(bones.RightForeArm)bones.RightForeArm.rotation.x-=.6;model.updateMatrixWorld(true);
    const meshes=[];model.traverse(o=>{if(!o.isMesh)return;if(o.isSkinnedMesh)o.skeleton.update();const geometry=o.geometry.clone(),position=geometry.attributes.position,v=new T.Vector3();
      for(let i=0;i<position.count;i++){v.fromBufferAttribute(position,i);if(o.isSkinnedMesh)o.applyBoneTransform(i,v);v.applyMatrix4(o.matrixWorld);v.set((v.x-(bounds.min.x+bounds.max.x)/2)*scale,(v.y-bounds.min.y)*scale,(v.z-(bounds.min.z+bounds.max.z)/2)*scale);position.setXYZ(i,v.x,v.y,v.z);}
      geometry.deleteAttribute('skinIndex');geometry.deleteAttribute('skinWeight');geometry.computeVertexNormals();geometry.computeBoundingSphere();const batch=new T.InstancedMesh(geometry,o.material,30);batch.castShadow=false;batch.receiveShadow=true;batch.frustumCulled=false;this.scene.add(batch);meshes.push(batch);
    });
    const hand=new T.Vector3();bones.RightHand.getWorldPosition(hand);hand.set((hand.x-(bounds.min.x+bounds.max.x)/2)*scale,(hand.y-bounds.min.y)*scale,(hand.z-(bounds.min.z+bounds.max.z)/2)*scale);
    const sourceBlade=this.characters.get(team?'boss':'aelis').sword.children[0],weapons=new T.InstancedMesh(sourceBlade.geometry,sourceBlade.material,30);weapons.frustumCulled=false;this.scene.add(weapons);
    if(!this.crowdBatches)this.crowdBatches=[];this.crowdBatches.push({team,meshes,weapons,hand});
  }
  makeEffects(){
    const T=this.T;this.sparkGeometry=new T.BufferGeometry();this.sparkPositions=new Float32Array(24*7*3);this.sparkGeometry.setAttribute('position',new T.BufferAttribute(this.sparkPositions,3));this.sparkGeometry.setDrawRange(0,0);
    this.sparks=new T.Points(this.sparkGeometry,new T.PointsMaterial({color:'#ffe4a7',size:6,transparent:true,opacity:.9,depthWrite:false}));this.sparks.frustumCulled=false;this.scene.add(this.sparks);
    this.auras=[0,1].map(()=>{const mesh=new T.Mesh(new T.TorusGeometry(60,1.2,6,70),new T.MeshBasicMaterial({color:'#8bdfff',transparent:true,opacity:.6}));mesh.rotation.x=Math.PI/2;this.scene.add(mesh);return mesh;});
    this.dummy=new T.Object3D();
  }
  animateCharacter(f,dt){
    const entry=this.characters.get(f.kit);entry.motion.pose(f,dt);
    for(const item of entry.materials){item.material.emissive.copy(item.emissive);if(f.flash>0)item.material.emissive.setRGB(.22,.11,.04);}
  }
  draw(presentationDt=0){
    if(!this.ready)return;const c=this.combat,T=this.T,dt=c.finished&&!this.presentationPaused?Math.min(.1,presentationDt):c.time>=this.lastTime?Math.min(.1,c.time-this.lastTime):0;this.lastTime=c.time;
    for(const entry of this.characters.values())entry.root.visible=false;this.animateCharacter(c.player,dt);this.animateCharacter(c.boss,dt);
    const mx=(c.player.pos.x+c.boss.pos.x)/2,mz=(c.player.pos.y+c.boss.pos.y)/2,sep=Math.hypot(c.player.pos.x-c.boss.pos.x,c.player.pos.y-c.boss.pos.y),portrait=this.host.clientWidth<this.host.clientHeight,dist=(portrait?1210:920)+Math.max(0,sep-300)*.22;
    const fov=portrait?54:43;if(this.camera.fov!==fov){this.camera.fov=fov;this.camera.updateProjectionMatrix();}
    this.camera.position.set(mx*.2+35,dist*.47,dist+mz*.15);this.camera.lookAt(mx*.2,portrait?88:70,mz*.15-60);
    const time=this.reduced?0:c.time;
    for(const batch of this.crowdBatches){let i=0;for(const f of this.crowd)if(f.team===batch.team){const bounce=Math.max(0,Math.sin(time*3+f.id))*.9;this.dummy.scale.setScalar(1);this.dummy.position.set(f.pos.x,bounce,f.pos.y);this.dummy.rotation.set(0,f.facing,Math.sin(time*2.7+f.id)*.012);this.dummy.updateMatrix();for(const mesh of batch.meshes)mesh.setMatrixAt(i,this.dummy.matrix);
      const h=batch.hand,s=Math.sin(f.facing),co=Math.cos(f.facing);this.dummy.position.set(f.pos.x+co*h.x+s*h.z,h.y+bounce,f.pos.y-s*h.x+co*h.z);this.dummy.rotation.set(-.25+Math.sin(time*3+f.id)*.13,f.facing,-.2);this.dummy.scale.setScalar(.65);this.dummy.updateMatrix();batch.weapons.setMatrixAt(i,this.dummy.matrix);i++;}for(const mesh of batch.meshes)mesh.instanceMatrix.needsUpdate=true;batch.weapons.instanceMatrix.needsUpdate=true;}
    for(const flag of this.banners){const pos=flag.geometry.attributes.position,base=flag.userData.base;for(let i=0;i<pos.count;i++)pos.setZ(i,base[i*3+2]+Math.sin(time*2+base[i*3]*.07)*5*(base[i*3]+33)/66);pos.needsUpdate=true;flag.geometry.computeVertexNormals();}
    let index=0;for(const e of c.events)for(let i=0;i<7;i++){const radius=(.5-e.life)*105+9;this.sparkPositions[index++]=e.pos.x+Math.cos(i*2.4)*radius;this.sparkPositions[index++]=85+Math.sin(i*1.7)*radius;this.sparkPositions[index++]=e.pos.y+Math.sin(i*2.4)*radius;}
    this.sparkGeometry.attributes.position.needsUpdate=true;this.sparkGeometry.setDrawRange(0,index/3);
    [c.player,c.boss].forEach((f,i)=>{const aura=this.auras[i];aura.visible=f.buff>0||f.attack?.kind==='ultimate';aura.position.set(f.pos.x,2,f.pos.y);aura.material.color.set(f.spec.color);aura.scale.setScalar(f.attack?.kind==='ultimate'?1+Math.sin(c.time*10)*.3:1);});
    this.webgl.render(this.scene,this.camera);
  }
}
