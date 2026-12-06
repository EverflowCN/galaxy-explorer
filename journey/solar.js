/* Solar exploration bridge: use the original astronomy engine and controls. */
(function(){
 'use strict';
 const entry=document.getElementById('j-enter-solar');if(!entry)return;
 const ready=typeof enterSolar==='function'&&typeof exitSolar==='function'&&typeof solarScene!=='undefined'&&typeof renderer!=='undefined'&&!!renderer&&typeof solarNav!=='undefined';
 if(!ready){entry.disabled=true;entry.title='当前设备无法启用三维太阳系';return}
 const panel=document.createElement('section');panel.id='journey-solar-tools';panel.hidden=true;panel.setAttribute('aria-label','太阳系探索工具');
 panel.innerHTML='<div class="j-eyebrow">SOLAR SYSTEM</div><h2>太阳系探索</h2><p id="j-solar-info">拖动旋转、双指缩放；点击行星查看资料与飞行入口。</p><div class="j-solar-actions"><button id="j-solar-up" type="button">返回上一级</button><button id="j-solar-base" type="button">地球学习基地</button><button id="j-solar-exit" type="button">返回考研宇宙</button></div><p>演示模式：轨道、大小与速度采用可读性压缩，并非实时天文预报。学习基地是虚拟世界。</p>';
 document.body.append(panel);
 const $=id=>document.getElementById(id);
 let previous='';
 function sync(){
  const mode=viewMode,active=mode==='solar'||mode==='sky';
  const signature=mode+'|'+(active?solarNav.level+'|'+solarNav.selectedId+'|'+solarNav.cameraStack.length:'');
  if(signature===previous)return;previous=signature;
  document.body.classList.toggle('journey-solar-active',active);panel.hidden=!active;
  if(active){
   const body=mode==='solar'&&SOLAR_BY_ID[solarNav.selectedId];
   $('j-solar-info').textContent=mode==='sky'?'地球天空 · 可返回地球':body?'当前探索 · '+(body.info.hans||body.info.en).name:'太阳系总览 · 太阳、八大行星及卫星';
   $('j-solar-up').disabled=mode!=='sky'&&!solarNav.cameraStack.length&&solarNav.level==='overview';
  }
 }
 function enter(){
  if(viewMode!=='galaxy')return;
  if(typeof setBeaconLang==='function')setBeaconLang('hans');
  enterSolar();sync();
 }
 function backToGalaxy(){
  if(viewMode==='sky'&&typeof returnSkyToEarth==='function')returnSkyToEarth();
  if(viewMode==='solar')exitSolar();
  sync();return viewMode==='galaxy'
 }
 entry.addEventListener('click',enter);
 $('j-solar-up').addEventListener('click',()=>{if(viewMode==='sky')returnSkyToEarth();else if(viewMode==='solar')leaveSolarLevel();sync()});
 $('j-solar-exit').addEventListener('click',backToGalaxy);
 $('j-solar-base').addEventListener('click',()=>{if(backToGalaxy())window.EverflowJourney?.openStudyBase()});
 window.JourneySolar={sync};
 if(window.GALAXY_PREVIEW_START==='solar'||new URLSearchParams(location.search).get('solar')==='1')enter();
})();
