/* Adaptation of Galaxy Explorer's existing Three.js scene and camera flyTo.
   Original renderer, shaders, assets, copyright and attribution remain intact.
   Independent study layer; local data is never uploaded. */
(function(){
 'use strict';
 if(new URLSearchParams(location.search).get('astronomy')==='1')return;
 const M=window.JourneyModel,K='everflow-odyssey-v1';if(!M)return;document.title='Everflow Odyssey · 考研远征';
 let stored;try{stored=JSON.parse(localStorage.getItem(K)||'null')}catch{}
 let state=M.normalize(stored),selected=null,landing=false,saveError=false,editingWorld=null;
 const root=document.createElement('div');root.id='journey-app';
 root.innerHTML='<header class="j-header"><div><span class="j-eyebrow">EVERFLOW / ODYSSEY</span><h1>考研远征</h1><p>沿着自己的航线，抵达目标。</p></div><button id="j-enter-solar" type="button">探索太阳系 →</button></header><aside class="j-panel"><div class="j-eyebrow">PERSONAL JOURNEY</div><h2>我的旅程</h2><p id="j-current"></p><div class="j-route-summary" id="j-route-summary"></div><button id="j-locate-ship" type="button" disabled>定位我的飞船</button><button id="j-next-stage" type="button" disabled>探索下一阶段</button><p id="j-crowd">群体分布 · 尚未连接真实匿名统计</p><p class="j-muted">选择星球可以探索；只有主动标记才改变你的阶段。</p><div id="j-stages"></div><button id="j-create" type="button">＋ 创建星球</button><button id="j-home" type="button">返回宇宙视角</button><div class="j-backup-actions"><button id="j-export" type="button">导出旅程</button><button id="j-import" type="button">导入备份</button><input id="j-backup-file" type="file" accept=".json,application/json" hidden></div><div id="j-status" role="status"></div></aside><div id="j-markers" aria-label="考研星球"></div><section id="j-detail" hidden><button id="j-close" aria-label="关闭星球详情">×</button><div class="j-eyebrow">DESTINATION</div><h2 id="j-name"></h2><p id="j-desc"></p><button id="j-set" type="button">标记为我的当前阶段</button><button id="j-land" type="button">降临大陆 →</button><div id="j-world-actions" hidden><button id="j-edit-world" type="button">编辑星球</button><button id="j-delete-world" type="button">删除星球</button></div></section><section id="j-surface" hidden aria-label="学科大陆"><header><button id="j-back" type="button">← 返回星球</button><span class="j-eyebrow">CONTINENT EXPLORATION</span></header><h2 id="j-surface-title"></h2><div id="j-map"></div><div id="j-subjects"></div><p class="j-muted">探索记录保存在本浏览器；访问大陆不等于掌握考点。英语与政治入口待接入。</p></section><dialog id="j-dialog"><form id="j-form"><h2 id="j-dialog-title">创建自定义星球</h2><label>名称<input name="name" maxlength="40" required></label><label>目标描述<textarea name="desc" maxlength="160" rows="3"></textarea></label><label>颜色<input name="color" type="color" value="#89acf2"></label><div class="j-actions"><button id="j-cancel" type="button">取消</button><button id="j-dialog-submit" type="submit">创建星球</button><p id="j-dialog-error" role="alert"></p></div></form></dialog>';
 document.body.append(root);document.body.classList.add('journey-mode');
 const $=id=>document.getElementById(id),worlds=()=>[...M.stages,...state.worlds],worldName=w=>w.name.endsWith('星')?w.name:w.name+'星';
 const hasGL=typeof THREE!=='undefined'&&typeof scene!=='undefined'&&typeof camera!=='undefined'&&typeof controls!=='undefined'&&typeof renderer!=='undefined'&&!!renderer;
 let group=null,surface=null,routeGroup=null,ship=null,shipLabel=null,shipMotion=null;const visuals=new Map(),markerEls=new Map();const reducedMotion=matchMedia('(prefers-reduced-motion: reduce)');
 function save(){try{localStorage.setItem(K,JSON.stringify(state));saveError=false}catch{saveError=true}$('j-status').textContent=saveError?'本地保存失败，本次修改仅在当前页面有效。':''}
 function downloadBackup(){const blob=new Blob([M.exportWorld(state)],{type:'application/json'}),url=URL.createObjectURL(blob),a=document.createElement('a');a.href=url;a.download='everflow-odyssey-'+new Date().toISOString().slice(0,10)+'.json';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1000)}
 $('j-export').onclick=downloadBackup;$('j-import').onclick=()=>$('j-backup-file').click();
 $('j-backup-file').onchange=async e=>{const file=e.target.files?.[0];e.target.value='';if(!file)return;try{if(file.size>M.BACKUP_LIMIT)throw Error('备份文件超过 1 MB');const next=M.importWorld(await file.text());if(!confirm('导入备份将替换当前浏览器的旅程：'+next.worlds.length+' 颗自定义星球、'+next.tasks.length+' 项任务、'+next.visited.length+' 条探索记录。建议先导出当前旅程。确定替换？'))return;
  // Persist before replacing live state; a storage failure must leave the current trip intact.
  localStorage.setItem(K,JSON.stringify(next));$('j-home').click();for(const id of Array.from(visuals.keys()))clearVisual(id);state=next;saveError=false;paint();$('j-status').textContent='旅程备份已恢复。';
 }catch(err){$('j-status').textContent='导入失败：'+(err?.message||'无法读取文件')}};
 function button(text,fn){const b=document.createElement('button');b.type='button';b.textContent=text;b.addEventListener('click',fn);return b}
 function makeTexture(world){
  const canvas=document.createElement('canvas');canvas.width=256;canvas.height=128;const x=canvas.getContext('2d'),rand=M.seeded(M.hash(world.id));
  x.fillStyle=world.color;x.fillRect(0,0,256,128);for(let i=0;i<160;i++){const a=rand()*256,b=rand()*128,r=rand()*18+1;x.fillStyle=i%3===0?'rgba(4,15,27,.27)':'rgba(230,238,255,.11)';x.beginPath();x.ellipse(a,b,r,r*.46,rand()*6,0,Math.PI*2);x.fill()}
  const t=new THREE.CanvasTexture(canvas);t.encoding=THREE.sRGBEncoding;return t
 }
 function createVisual(w,index){
  if(!hasGL)return;
  const angle=-Math.PI*.7+index*2.399963,dist=95+Math.floor(index/6)*42+(index%6)*29;
  const position=new THREE.Vector3(Math.cos(angle)*dist,12+Math.sin(index*1.6)*19,Math.sin(angle)*dist);
  const planet=new THREE.Mesh(new THREE.SphereGeometry(index<6?10:7,32,24),new THREE.MeshStandardMaterial({color:0xffffff,map:makeTexture(w),roughness:.95,emissive:new THREE.Color(w.color),emissiveIntensity:.17}));planet.position.copy(position);
  const halo=new THREE.Mesh(new THREE.SphereGeometry(index<6?10.5:7.4,24,16),new THREE.MeshBasicMaterial({color:w.color,transparent:true,opacity:.14,side:THREE.BackSide,depthWrite:false}));planet.add(halo);group.add(planet);visuals.set(w.id,{planet,position});
  const marker=button(worldName(w),()=>choose(w.id,true));marker.className='j-marker';marker.style.setProperty('--world-color',w.color);marker.dataset.world=w.id;$('j-markers').append(marker);markerEls.set(w.id,marker)
 }
 if(hasGL){group=new THREE.Group();group.name='EverflowStudyWorlds';scene.add(group);group.add(new THREE.AmbientLight(0xc6d6ff,.7));const sun=new THREE.DirectionalLight(0xffe1bc,1.2);sun.position.set(0,200,300);group.add(sun)}
 else $('j-status').textContent='当前浏览器没有可用 WebGL，仍可使用阶段列表与大陆地图。';
 function clearVisual(id){const v=visuals.get(id);if(v){v.planet.traverse(o=>{o.geometry?.dispose();if(o.material){o.material.map?.dispose();o.material.dispose()}});group.remove(v.planet);visuals.delete(id)}markerEls.get(id)?.remove();markerEls.delete(id)}
 function disposeObject(obj){if(!obj)return;obj.traverse(o=>{o.geometry?.dispose();if(o.material){for(const m of [].concat(o.material)){m.map?.dispose();m.dispose()}}});obj.parent?.remove(obj)}
 function paintRoute(){
  const route=M.stageRoute(state.stage),current=worlds().find(w=>w.id===state.stage);
  const summary=$('j-route-summary');summary.replaceChildren();
  for(const [i,s] of M.stages.entries()){const node=document.createElement('span');node.className='j-route-node'+(state.stage===s.id?' current':i<route.index?' earlier':'');node.title=s.name;node.setAttribute('aria-label',s.name+(state.stage===s.id?' · 当前阶段':''));summary.append(node)}
  const label=document.createElement('small');label.textContent=route.index>=0?'阶段 '+(route.index+1)+' / '+M.stages.length+' · 自主标记':current?'自定义星球 · 不计入标准阶段':'尚未标记当前阶段';summary.append(label);
  $('j-locate-ship').disabled=!current;$('j-next-stage').disabled=!route.next;$('j-next-stage').textContent=route.next?'探索下一阶段 · '+worldName(M.stages.find(w=>w.id===route.next)):'探索下一阶段';
  if(!hasGL)return;
  disposeObject(routeGroup);routeGroup=new THREE.Group();routeGroup.name='StudyStageRoute';group.add(routeGroup);
  for(const link of route.segments){const a=visuals.get(link.from),b=visuals.get(link.to);if(!a||!b)continue;const mid=a.position.clone().lerp(b.position,.5);mid.y+=45;const curve=new THREE.QuadraticBezierCurve3(a.position,mid,b.position);const geom=new THREE.BufferGeometry().setFromPoints(curve.getPoints(40));const material=new THREE.LineDashedMaterial({color:link.traversed?0x90d7c1:0x839fc7,transparent:true,opacity:link.traversed?.7:.28,dashSize:5,gapSize:3});const line=new THREE.Line(geom,material);line.computeLineDistances();routeGroup.add(line)}
  const v=current&&visuals.get(current.id);if(!v){disposeObject(ship);ship=null;shipLabel?.remove();shipLabel=null;shipMotion=null;return}
  const target=v.position.clone().add(new THREE.Vector3(0,20,0));
  if(!ship){ship=new THREE.Group();ship.name='PersonalStudyShip';const hull=new THREE.Mesh(new THREE.ConeGeometry(2.5,9,4),new THREE.MeshBasicMaterial({color:0xd9f3ff}));hull.rotation.x=Math.PI/2;ship.add(hull);const wings=new THREE.Mesh(new THREE.BoxGeometry(8,.6,2.5),new THREE.MeshBasicMaterial({color:0x8cccf6}));ship.add(wings);const glow=new THREE.Mesh(new THREE.SphereGeometry(1.6,8,6),new THREE.MeshBasicMaterial({color:0x83dcff,transparent:true,opacity:.8}));glow.position.z=-5;ship.add(glow);group.add(ship);ship.position.copy(target);shipLabel=button('我的飞船',()=>{if(state.stage)choose(state.stage,true)});shipLabel.className='j-ship-marker';$('j-markers').append(shipLabel)}
  if(ship.position.distanceTo(target)>.01){shipMotion={start:ship.position.clone(),target:target.clone(),time:performance.now()};if(reducedMotion.matches){ship.position.copy(target);shipMotion=null}}else shipMotion=null;
 }
 function paint(){
  const live=new Set(worlds().map(w=>w.id));for(const id of visuals.keys())if(!live.has(id))clearVisual(id);
  const current=worlds().find(w=>w.id===state.stage);$('j-current').textContent=current?'当前阶段 · '+current.name:'当前阶段 · 尚未设置';
  const list=$('j-stages');list.replaceChildren();for(const [i,w] of worlds().entries()){
   if(!visuals.has(w.id))createVisual(w,i);
   const b=button(worldName(w),()=>choose(w.id,true));b.className='j-stage';b.style.setProperty('--world-color',w.color);b.dataset.world=w.id;b.setAttribute('aria-current',state.stage===w.id?'true':'false');const dot=document.createElement('i');b.prepend(dot);if(state.stage===w.id){const tag=document.createElement('small');tag.textContent='你在这里';b.append(tag)}list.append(b);
   const mark=markerEls.get(w.id);if(mark){mark.classList.toggle('current',state.stage===w.id);mark.setAttribute('aria-current',state.stage===w.id?'true':'false')}
  }
  paintRoute();
 }
 function exitSurface(){if(surface){surface.dispose();surface=null}document.body.classList.remove('journey-surface-active');if(hasGL)controls.enabled=true}
 function choose(id,fly){
  const w=worlds().find(s=>s.id===id);if(!w)return;exitSurface();selected=w;landing=false;$('j-surface').hidden=true;$('j-detail').hidden=false;$('j-name').textContent=worldName(w);$('j-desc').textContent=w.desc||'自定义学习目标';$('j-set').textContent=state.stage===id?'已标记为当前阶段':'标记为我的当前阶段';$('j-set').disabled=state.stage===id;$('j-world-actions').hidden=!state.worlds.some(w=>w.id===id);
  if(fly&&hasGL&&typeof flyTo==='function'&&visuals.has(id)){const p=visuals.get(id).position,dir=camera.position.clone().sub(p);if(dir.lengthSq()<1)dir.set(0,.4,1);dir.normalize();flyTo(p.clone().addScaledVector(dir,68),p,1100)}
 }
 function svgNode(name,attrs){const n=document.createElementNS('http://www.w3.org/2000/svg',name);Object.entries(attrs).forEach(([k,v])=>n.setAttribute(k,String(v)));return n}
 function showSurface(){
  if(!selected)return;landing=true;if(hasGL&&window.JourneySurface&&!surface){try{if(typeof flyState!=='undefined')flyState=null;controls.enabled=false;surface=window.JourneySurface.createSurface({THREE,renderer,model:M,world:selected,reducedMotion,onSubject:explore});document.body.classList.add('journey-surface-active')}catch(err){exitSurface();$('j-status').textContent='三维地形不可用，已保留二维地图。'}}$('j-detail').hidden=true;$('j-surface').hidden=false;for(const el of markerEls.values())el.hidden=true;if(shipLabel)shipLabel.hidden=true;$('j-surface-title').textContent=worldName(selected)+' · 学科大陆';
  const svg=svgNode('svg',{viewBox:'0 0 320 220',role:'group','aria-label':'程序生成的大陆地图'}),points=M.terrain(selected.id),poly=svgNode('polygon',{points:points.map(p=>p.join(',')).join(' '),fill:selected.color,stroke:'#c7def8','stroke-width':'1.5'});svg.append(poly);
  const seed=M.seeded(M.hash(selected.id+'-terrain'));for(let i=0;i<45;i++){const a=seed()*Math.PI*2,r=Math.sqrt(seed())*62,x=160+Math.cos(a)*r,y=110+Math.sin(a)*r*.72;svg.append(svgNode('path',{d:'M'+(x-4)+' '+(y+3)+' L'+x+' '+(y-4)+' L'+(x+4)+' '+(y+3),fill:'none',stroke:'#142f3d','stroke-opacity':'.34','stroke-width':'1'}))}
  const coords=[[122,81],[194,81],[122,141],[194,141]];
  M.subjects.forEach((s,i)=>{const [x,y]=coords[i],g=svgNode('g',{tabindex:0,role:'button','aria-label':'探索'+s.name});const c=svgNode('circle',{cx:x,cy:y,r:12,fill:'#0d243c',stroke:'#fff','stroke-width':state.visited.includes(selected.id+'/'+s.id)?2:1});const t=svgNode('text',{x,y:y+22,'text-anchor':'middle',fill:'#071524','font-size':10,'font-weight':'600'});t.textContent=s.name;g.append(c,t);g.addEventListener('click',()=>explore(s));g.addEventListener('keydown',e=>{if(e.key==='Enter'||e.key===' '){e.preventDefault();explore(s)}});svg.append(g)});
  $('j-map').replaceChildren(svg);const list=$('j-subjects');list.replaceChildren();M.subjects.forEach(s=>{const b=button(s.name+(state.visited.includes(selected.id+'/'+s.id)?' · 已访问':''),()=>explore(s));list.append(b)});$('j-back').focus()
 }
 function explore(s){if(!selected)return;const key=selected.id+'/'+s.id;if(!state.visited.includes(key)){state=M.normalize({...state,visited:[...state.visited,key]});save();showSurface()}const old=$('j-region');if(old)old.remove();const panel=document.createElement('div');panel.id='j-region';const h=document.createElement('h3');h.textContent=s.name;const p=document.createElement('p');p.textContent=selected.desc||'自定义目标';panel.append(h,p);if(s.href){const a=document.createElement('a');a.href=s.href;a.target='_blank';a.rel='noopener noreferrer';a.textContent='进入 Everflow 学习区域 ↗';panel.append(a)}else{const msg=document.createElement('p');msg.textContent='该学科的正式学习入口尚未接入。';panel.append(msg)}$('j-subjects').after(panel);renderTasks(panel,s)}
 function newId(prefix){return prefix+(globalThis.crypto?.randomUUID?.()||Date.now().toString(36)+'-'+Math.random().toString(36).slice(2,10))}
 function renderTasks(panel,s){
  const previous=panel.querySelector('.j-tasks');previous?.remove();const section=document.createElement('section');section.className='j-tasks';
  const stats=M.taskStats(state,selected.id,s.id),heading=document.createElement('h3');heading.textContent='学习任务 · '+stats.done+'/'+stats.total;
  const progress=document.createElement('progress');progress.max=Math.max(1,stats.total);progress.value=stats.done;progress.setAttribute('aria-label','自定义任务完成进度');section.append(heading,progress);
  const list=document.createElement('div');list.className='j-task-list';
  for(const t of state.tasks.filter(t=>t.world===selected.id&&t.subject===s.id)){const row=document.createElement('div');row.className='j-task';const label=document.createElement('label'),check=document.createElement('input'),name=document.createElement('span');check.type='checkbox';check.checked=t.done;name.textContent=t.title;check.addEventListener('change',()=>{state=M.toggleTask(state,t.id);save();renderTasks(panel,s);const target=panel.querySelector('[data-task="'+t.id+'"] input');target?.focus()});row.dataset.task=t.id;label.append(check,name);row.append(label,button('删除',()=>{if(!confirm('删除这项学习任务？'))return;state=M.removeTask(state,t.id);save();renderTasks(panel,s)}));list.append(row)}
  const form=document.createElement('form');form.className='j-task-form';const input=document.createElement('input');input.placeholder='例如：重做2024数学二第20题';input.maxLength=120;input.required=true;input.setAttribute('aria-label','新学习任务');const add=document.createElement('button');add.type='submit';add.textContent='添加任务';const error=document.createElement('p');error.setAttribute('role','alert');form.append(input,add,error);form.addEventListener('submit',e=>{e.preventDefault();try{state=M.addTask(state,{id:newId('task-'),world:selected.id,subject:s.id,title:input.value.trim(),done:false});save();renderTasks(panel,s);panel.querySelector('.j-task-form input')?.focus()}catch(err){error.textContent=err.message}});section.append(list,form);panel.append(section)
 }
 $('j-locate-ship').onclick=()=>{if(state.stage)choose(state.stage,true)};
 $('j-next-stage').onclick=()=>{const next=M.stageRoute(state.stage).next;if(next)choose(next,true)};
 $('j-set').onclick=()=>{if(!selected)return;state=M.normalize({...state,stage:selected.id});save();paint();choose(selected.id,false)};
 $('j-land').onclick=()=>{const region=$('j-region');region?.remove();showSurface()};
 $('j-back').onclick=()=>{if(selected)choose(selected.id,false)};
 $('j-close').onclick=()=>{$('j-detail').hidden=true;selected=null};
 $('j-home').onclick=()=>{exitSurface();landing=false;selected=null;$('j-surface').hidden=true;$('j-detail').hidden=true;if(hasGL&&typeof flyTo==='function')flyTo(new THREE.Vector3(0,529,715),new THREE.Vector3(0,0,0),1100)};
 function openWorldEditor(w){editingWorld=w?.id||null;const form=$('j-form');form.reset();$('j-dialog-title').textContent=w?'编辑自定义星球':'创建自定义星球';$('j-dialog-submit').textContent=w?'保存修改':'创建星球';$('j-dialog-error').textContent='';if(w){form.elements.name.value=w.name;form.elements.desc.value=w.desc;form.elements.color.value=w.color}$('j-dialog').showModal()}
 $('j-create').onclick=()=>openWorldEditor(null);$('j-edit-world').onclick=()=>{if(selected&&state.worlds.some(w=>w.id===selected.id))openWorldEditor(selected)};
 $('j-delete-world').onclick=()=>{if(!selected||!state.worlds.some(w=>w.id===selected.id)||!confirm('删除此自定义星球及所属学习任务？此操作无法撤销。'))return;state=M.removeWorld(state,selected.id);save();$('j-home').click();paint()};
 $('j-cancel').onclick=()=>$('j-dialog').close();
 $('j-form').onsubmit=e=>{e.preventDefault();const d=new FormData(e.currentTarget);try{const world={id:editingWorld||newId('custom-'),name:String(d.get('name')).trim(),desc:String(d.get('desc')).trim(),color:String(d.get('color'))};state=editingWorld?M.editWorld(state,editingWorld,world):M.addWorld(state,world);if(editingWorld)clearVisual(editingWorld);save();paint();$('j-dialog').close();choose(world.id,true)}catch(err){$('j-dialog-error').textContent=err.message}};
 if(hasGL){const ray=new THREE.Raycaster(),v=new THREE.Vector2();let down=null;renderer.domElement.addEventListener('pointerdown',e=>{down=[e.clientX,e.clientY]});renderer.domElement.addEventListener('pointerup',e=>{if(!down||landing||viewMode!=='galaxy'||Math.hypot(e.clientX-down[0],e.clientY-down[1])>5){down=null;return}down=null;const r=renderer.domElement.getBoundingClientRect();v.set((e.clientX-r.left)/r.width*2-1,-(e.clientY-r.top)/r.height*2+1);ray.setFromCamera(v,camera);const hit=ray.intersectObjects([...visuals.values()].map(v=>v.planet),false)[0];if(hit){for(const [id,obj] of visuals)if(obj.planet===hit.object){choose(id,true);break}}})}
 window.EverflowJourney={openStudyBase(){choose(state.stage||'launch',false);const region=$('j-region');region?.remove();showSurface()},renderSurface(now){return !!(surface&&surface.render(now))},frame(){if(!hasGL)return;if(ship&&shipMotion){const t=reducedMotion.matches?1:Math.min(1,(performance.now()-shipMotion.time)/1200);ship.position.lerpVectors(shipMotion.start,shipMotion.target,t*t*(3-2*t));if(t===1)shipMotion=null}if(ship&&shipLabel){const p=ship.position.clone().project(camera);shipLabel.hidden=landing||p.z>=1||p.z<=-1||Math.abs(p.x)>1||Math.abs(p.y)>1;if(!shipLabel.hidden){shipLabel.style.left=(p.x*.5+.5)*innerWidth+'px';shipLabel.style.top=(-p.y*.5+.5)*innerHeight+'px'}}for(const [id,v] of visuals){if(!reducedMotion.matches)v.planet.rotation.y+=.002;const p=v.position.clone().project(camera),el=markerEls.get(id);if(!el)continue;el.hidden=landing||p.z>=1||p.z<=-1||Math.abs(p.x)>1||Math.abs(p.y)>1;if(!el.hidden){el.style.left=(p.x*.5+.5)*innerWidth+'px';el.style.top=(-p.y*.5+.5)*innerHeight+'px'}}}};
 paint();
})();
