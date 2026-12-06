/* Original procedural study continent, sharing Galaxy Explorer's renderer.
   Fictional terrain transition, not spherical planetary physics. */
(function(root){
 'use strict';
 function elevation(model,id,x,z){
  const p=(model.hash(id)%10000)/1300,r=Math.hypot(x,z),coast=.80+.055*Math.sin(Math.atan2(z,x)*5+p)+.05*Math.cos(Math.atan2(z,x)*3-p);
  return (coast-r)*.26+Math.max(0,1-r/coast)*Math.max(0,.5+.22*Math.sin(x*17+p)*Math.cos(z*14-p)+.12*Math.sin((x+z)*29+p)+.1*Math.cos(z*43-x*19+p))*.42-.025;
 }
 const profiles={earth:{sky:'#a0c5d9',land:'#526d42',rock:'#76817a',water:true},mercury:{sky:'#080b12',land:'#928273',rock:'#b9aaa0',water:false},moon:{sky:'#080b12',land:'#898a8e',rock:'#c2c4c8',water:false},mars:{sky:'#ba866b',land:'#ad6847',rock:'#d6a07b',water:false}};
 function rockyElevation(model,id,x,z){const rng=model.seeded(model.hash(id)),craters=Array.from({length:10},()=>({x:rng()*1.9-.95,z:rng()*1.9-.95,r:.09+rng()*.19,depth:.022+rng()*.035}));let h=.045*Math.sin(x*11+z*3)+.03*Math.cos(z*13-x*5)+.017*Math.sin(x*37+z*23);for(const c of craters){const d=Math.hypot(x-c.x,z-c.z)/c.r;h-=c.depth*Math.exp(-d*d*2.8);h+=c.depth*.5*Math.exp(-Math.pow((d-1)*5,2))}return h}
 function createSurface({THREE,renderer,model,world,reducedMotion,onSubject,terrainProfile}){
  const profile=profiles[terrainProfile]||profiles.earth,dry=!profile.water;const scene=new THREE.Scene();scene.background=new THREE.Color(profile.sky);scene.fog=new THREE.Fog(profile.sky,260,730);
  const camera=new THREE.PerspectiveCamera(46,Math.max(1,innerWidth)/Math.max(1,innerHeight),.4,1300);
  const orbit=new THREE.OrbitControls(camera,renderer.domElement);orbit.enableDamping=true;orbit.minDistance=35;orbit.maxDistance=550;orbit.maxPolarAngle=Math.PI*.48;orbit.target.set(0,2,0);
  const geometry=new THREE.PlaneGeometry(260,260,96,96);geometry.rotateX(-Math.PI/2);
  const p=geometry.attributes.position,colors=[],grass=new THREE.Color(world.color).lerp(new THREE.Color('#526d42'),.56),forest=new THREE.Color('#3a6555'),stone=new THREE.Color('#76817a'),snow=new THREE.Color('#e1e6de');
  const height=(x,z)=>(dry?rockyElevation(model,world.id,x/115,z/115):elevation(model,world.id,x/115,z/115))*60;const dryLand=new THREE.Color(profile.land),dryRock=new THREE.Color(profile.rock);
  for(let i=0;i<p.count;i++){const x=p.getX(i),z=p.getZ(i),h=height(x,z);p.setY(i,h);let c=dry?dryLand.clone().lerp(dryRock,Math.min(1,Math.max(0,(h+4)/10))):h<0?new THREE.Color('#366575'):h<2.5?new THREE.Color('#b8ae8a'):h<10?grass.clone().lerp(forest,(h-2.5)/7.5):h<19?forest.clone().lerp(stone,(h-10)/9):stone.clone().lerp(snow,Math.min(1,(h-19)/10));c.multiplyScalar(.94+.12*Math.sin(x*1.7+z*.9));colors.push(c.r,c.g,c.b)}
  geometry.setAttribute('color',new THREE.Float32BufferAttribute(colors,3));geometry.computeVertexNormals();scene.add(new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({vertexColors:true,roughness:1})));
  if(!dry){const water=new THREE.Mesh(new THREE.PlaneGeometry(1400,1400),new THREE.MeshStandardMaterial({color:'#275f83',roughness:.62}));water.rotation.x=-Math.PI/2;water.position.y=-.1;scene.add(water)}
  scene.add(new THREE.HemisphereLight(0xe9f4ff,0x647c63,1.3));const sun=new THREE.DirectionalLight(0xffe2ae,1.4);sun.position.set(-150,230,110);scene.add(sun);
  const targets=[],zones=[[-42,-33],[42,-33],[-42,33],[42,33]],mg=model.subjects.length?new THREE.CylinderGeometry(1.7,2.8,11,6):null,mm=model.subjects.length?new THREE.MeshStandardMaterial({color:'#e4edff',emissive:'#7097d0',emissiveIntensity:.38}):null;
  for(const [i,s] of model.subjects.entries()){const [x,z]=zones[i],y=Math.max(0,height(x,z));const m=new THREE.Mesh(mg,mm);m.position.set(x,y+5.5,z);m.userData.subject=s.id;scene.add(m);targets.push(m);
   const c=document.createElement('canvas');c.width=256;c.height=64;const ctx=c.getContext('2d');ctx.fillStyle='rgba(7,16,32,.8)';ctx.fillRect(0,0,256,64);ctx.textAlign='center';ctx.textBaseline='middle';ctx.font='bold 34px sans-serif';ctx.fillStyle='#fff';ctx.fillText(s.name,128,32);const t=new THREE.CanvasTexture(c);t.encoding=THREE.sRGBEncoding;
   const sprite=new THREE.Sprite(new THREE.SpriteMaterial({map:t,transparent:true}));sprite.scale.set(39,9.75,1);sprite.position.set(x,y+16,z);sprite.userData.subject=s.id;scene.add(sprite);targets.push(sprite)}
  const start=new THREE.Vector3(185,390,215),end=new THREE.Vector3(140,114,178);camera.position.copy(start);camera.lookAt(orbit.target);orbit.enabled=false;
  let started=null,ready=false,disposed=false,down=null;const ray=new THREE.Raycaster(),v=new THREE.Vector2();
  function pointerDown(e){if(ready&&e.button===0)down=[e.clientX,e.clientY]}
  function pointerUp(e){const old=down;down=null;if(!ready||!old||Math.hypot(e.clientX-old[0],e.clientY-old[1])>5)return;const r=renderer.domElement.getBoundingClientRect();if(!r.width||!r.height)return;v.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(v,camera);const hit=ray.intersectObjects(targets,false)[0];if(hit){const subject=model.subjects.find(s=>s.id===hit.object.userData.subject);if(subject)onSubject(subject)}}
  renderer.domElement.addEventListener('pointerdown',pointerDown);renderer.domElement.addEventListener('pointerup',pointerUp);
  return {render(now){if(disposed)return false;const a=Math.max(1,innerWidth)/Math.max(1,innerHeight);if(a!==camera.aspect){camera.aspect=a;camera.updateProjectionMatrix()}
   if(started===null)started=now;if(!ready){const t=reducedMotion.matches?1:Math.min(1,(now-started)/1850);camera.position.lerpVectors(start,end,1-Math.pow(1-t,3));camera.lookAt(orbit.target);if(t>=1){ready=true;orbit.enabled=true;orbit.update()}}else orbit.update();
   renderer.setRenderTarget(null);renderer.clear();renderer.render(scene,camera);return true},
   dispose(){if(disposed)return;disposed=true;orbit.dispose();renderer.domElement.removeEventListener('pointerdown',pointerDown);renderer.domElement.removeEventListener('pointerup',pointerUp);const gs=new Set(),ms=new Set(),ts=new Set();scene.traverse(o=>{if(o.geometry)gs.add(o.geometry);if(o.material)for(const m of [].concat(o.material)){ms.add(m);if(m.map)ts.add(m.map)}});for(const t of ts)t.dispose();for(const m of ms)m.dispose();for(const g of gs)g.dispose()}};
 }
 root.JourneySurface={createSurface,elevation,rockyElevation};
})(window);
