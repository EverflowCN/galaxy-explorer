/* Solar exploration bridge: use the original astronomy engine and controls. */
(function(){
 'use strict';
 const entry=document.getElementById('j-enter-solar');if(!entry)return;
 const ready=typeof enterSolar==='function'&&typeof exitSolar==='function'&&typeof solarScene!=='undefined'&&typeof renderer!=='undefined'&&!!renderer&&typeof solarNav!=='undefined';
 if(!ready){entry.disabled=true;entry.title='当前设备无法启用三维太阳系';return}
 const panel=document.createElement('section');panel.id='journey-solar-tools';panel.hidden=true;panel.setAttribute('aria-label','太阳系探索工具');
 panel.innerHTML='<div class="j-eyebrow">SOLAR SYSTEM</div><h2>太阳系探索</h2><p id="j-solar-info">拖动旋转、双指缩放；点击行星查看资料与飞行入口。</p><div class="j-solar-actions"><button id="j-solar-up" type="button">返回上一级</button><button id="j-solar-focus" type="button" disabled>飞往天体</button><button id="j-solar-land" type="button" disabled>降临地表</button><button id="j-solar-base" type="button">地球学习基地</button><button id="j-solar-exit" type="button">返回考研宇宙</button></div><p>演示模式：轨道、大小与速度采用可读性压缩，并非实时天文预报。学习基地是虚拟世界。</p>';
 document.body.append(panel);
 const $=id=>document.getElementById(id);
 let previous='',landscape=null,landedId=null,oldPaused=false;
 const rocky=new Set(['mercury','earth','moon','mars']);
 function stopLandscape(){if(!landscape)return;landscape.dispose();landscape=null;landedId=null;document.body.classList.remove('journey-planet-landed');if(viewMode==='solar'){solarControls.enabled=true;setSolarPaused(oldPaused);solarFrameLast=0}previous=''}
 function land(){const id=solarNav.selectedId;if(viewMode!=='solar'||!rocky.has(id)||landscape||solarFly||solarWarp||solarScaleAnim||solarScaleBlend>0)return;const body=SOLAR_BY_ID[id];if(!body||!window.JourneySurface||!window.JourneyModel)return;
  oldPaused=solarPaused;setSolarPaused(true);solarControls.enabled=false;
  try{landscape=window.JourneySurface.createSurface({THREE,renderer,model:{...window.JourneyModel,subjects:[]},world:{id:'solar-'+id,color:body.color},terrainProfile:id,reducedMotion:matchMedia('(prefers-reduced-motion: reduce)'),onSubject:()=>{}});landedId=id;document.body.classList.add('journey-planet-landed');previous='';sync()}
  catch(e){solarControls.enabled=true;setSolarPaused(oldPaused);$('j-solar-info').textContent='地表场景加载失败，仍可探索太阳系。'}
 }

 function sync(){
  const mode=viewMode,active=mode==='solar'||mode==='sky';
  const busy=!!(solarFly||solarWarp||solarScaleAnim||solarScaleBlend>0);
  const signature=mode+'|'+(active?solarNav.level+'|'+solarNav.selectedId+'|'+solarNav.cameraStack.length+'|'+busy+'|'+landedId:'');
  if(signature===previous)return;previous=signature;
  document.body.classList.toggle('journey-solar-active',active);panel.hidden=!active;
  if(active){
   const body=mode==='solar'&&SOLAR_BY_ID[solarNav.selectedId];
   $('j-solar-info').textContent=mode==='sky'?'地球天空 · 可返回地球':body?'当前探索 · '+(body.info.hans||body.info.en).name:'太阳系总览 · 太阳、八大行星及卫星';
   $('j-solar-up').disabled=!landscape&&mode!=='sky'&&!solarNav.cameraStack.length&&solarNav.level==='overview';
   $('j-solar-up').textContent=landscape?'返回行星轨道':'返回上一级';
   $('j-solar-focus').disabled=!!landscape||busy||mode!=='solar'||!body;
   $('j-solar-land').disabled=!!landscape||busy||mode!=='solar'||!body||!rocky.has(body.id);
   if(landscape){$('j-solar-info').textContent=(SOLAR_BY_ID[landedId].info.hans||SOLAR_BY_ID[landedId].info.en).name+' · 程序生成地貌（非真实地理数据）';$('j-solar-base').hidden=landedId!=='earth'}else $('j-solar-base').hidden=false;
  }
 }
 function enter(){
  if(viewMode!=='galaxy')return;
  if(typeof setBeaconLang==='function')setBeaconLang('hans');
  enterSolar();sync();
 }
 function backToGalaxy(){
  stopLandscape();
  if(viewMode==='sky'&&typeof returnSkyToEarth==='function')returnSkyToEarth();
  if(viewMode==='solar')exitSolar();
  sync();return viewMode==='galaxy'
 }
 entry.addEventListener('click',enter);
 $('j-solar-up').addEventListener('click',()=>{if(landscape)stopLandscape();else if(viewMode==='sky')returnSkyToEarth();else if(viewMode==='solar')leaveSolarLevel();sync()});
 $('j-solar-focus').addEventListener('click',()=>{if(viewMode==='solar'&&solarNav.selectedId&&!landscape)flySolarTo(solarNav.selectedId);sync()});
 $('j-solar-land').addEventListener('click',land);
 window.addEventListener('keydown',e=>{if(landscape&&e.key==='Escape'){e.preventDefault();e.stopImmediatePropagation();stopLandscape();sync()}},true);
 $('j-solar-exit').addEventListener('click',backToGalaxy);
 $('j-solar-base').addEventListener('click',()=>{if(backToGalaxy())window.EverflowJourney?.openStudyBase()});
 window.JourneySolar={sync,renderSurface(now){return !!(landscape&&landscape.render(now))}};
 if(window.GALAXY_PREVIEW_START==='solar'||new URLSearchParams(location.search).get('solar')==='1')enter();
})();
