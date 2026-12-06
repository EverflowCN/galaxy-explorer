/* Everflow Journey: deterministic local progress; no synthetic crowd metrics. */
(function(root,factory){const api=factory();if(typeof module==='object'&&module.exports)module.exports=api;else root.JourneyModel=api})(typeof globalThis!=='undefined'?globalThis:this,function(){
 const stages=[
 {id:'launch',name:'启航',color:'#a3bad9',desc:'确定目标、院校和复习计划'},
 {id:'foundation',name:'基础',color:'#64b6a0',desc:'建立基础知识体系'},
 {id:'strengthen',name:'强化',color:'#d5b17b',desc:'专题练习与方法整合'},
 {id:'papers',name:'真题',color:'#82adf3',desc:'历年真题与错题复盘'},
 {id:'sprint',name:'冲刺',color:'#e59483',desc:'模拟考试、查漏补缺与背诵'},
 {id:'arrival',name:'抵达',color:'#bd9ce6',desc:'完成初试，回顾整个旅程'}
 ];
 const subjects=[{id:'math',name:'数学大陆',href:'https://evera.top/math/'},{id:'cs',name:'408大陆',href:'https://evera.top/408/'},{id:'english',name:'英语大陆',href:null},{id:'politics',name:'政治大陆',href:null}];
 const valid=new Set(stages.map(s=>s.id));const max=60;
 function normalize(raw){const r=raw&&typeof raw==='object'?raw:{};const worlds=Array.isArray(r.worlds)?r.worlds.filter(w=>w&&typeof w.id==='string'&&/^custom-[a-z0-9-]{1,64}$/.test(w.id)&&typeof w.name==='string'&&w.name.trim()&&w.name.length<=40&&typeof w.desc==='string'&&w.desc.length<=160&&/^#[0-9a-f]{6}$/i.test(w.color)).slice(0,max):[];const seen=new Set();const unique=worlds.filter(w=>!seen.has(w.id)&&seen.add(w.id));const ids=new Set([...valid,...unique.map(w=>w.id)]);const taskIds=new Set();const tasks=Array.isArray(r.tasks)?r.tasks.filter(t=>t&&typeof t.id==='string'&&/^task-[a-z0-9-]{1,64}$/.test(t.id)&&ids.has(t.world)&&subjects.some(s=>s.id===t.subject)&&typeof t.title==='string'&&t.title.trim()&&t.title.length<=120&&!taskIds.has(t.id)&&taskIds.add(t.id)).slice(0,1000).map(t=>({id:t.id,world:t.world,subject:t.subject,title:t.title.trim(),done:t.done===true})):[];return {tasks,stage:ids.has(r.stage)?r.stage:null,worlds:unique.map(({id,name,desc,color})=>({id,name,desc,color})),visited:Array.isArray(r.visited)?[...new Set(r.visited.filter(x=>typeof x==='string'&&x.length<=100&&ids.has(x.split('/')[0])&&subjects.some(s=>s.id===x.split('/')[1])))]:[]}}
 function addWorld(state,world){if(state.worlds.length>=max)throw Error('最多创建60颗自定义星球');const next=normalize({...state,worlds:[...state.worlds,world]});if(next.worlds.length!==state.worlds.length+1)throw Error('星球名称或参数无效');return next}
 function editWorld(state,id,patch){if(!state.worlds.some(w=>w.id===id))throw Error('只能修改自定义星球');const next=normalize({...state,worlds:state.worlds.map(w=>w.id===id?{...w,name:patch.name,desc:patch.desc,color:patch.color}:w)});if(next.worlds.length!==state.worlds.length)throw Error('星球参数无效');return next}
 function removeWorld(state,id){if(!state.worlds.some(w=>w.id===id))throw Error('只能删除自定义星球');return normalize({...state,worlds:state.worlds.filter(w=>w.id!==id)})}
 function addTask(state,task){if(state.tasks.length>=1000)throw Error('任务数量已达上限');const next=normalize({...state,tasks:[...state.tasks,task]});if(next.tasks.length!==state.tasks.length+1)throw Error('任务无效');return next}
 function toggleTask(state,id){return normalize({...state,tasks:state.tasks.map(t=>t.id===id?{...t,done:!t.done}:t)})}
 function removeTask(state,id){return normalize({...state,tasks:state.tasks.filter(t=>t.id!==id)})}
 function taskStats(state,world,subject){const rows=state.tasks.filter(t=>t.world===world&&(!subject||t.subject===subject));return {total:rows.length,done:rows.filter(t=>t.done).length}}
 const BACKUP_LIMIT=1024*1024;
 function exportWorld(state){return JSON.stringify({format:'everflow-odyssey',version:1,state:normalize(state)},null,2)}
 function importWorld(text){
  if(typeof text!=='string'||text.length>BACKUP_LIMIT)throw Error('备份文件超过 1 MB');
  let doc;try{doc=JSON.parse(text)}catch{throw Error('不是合法的 JSON 备份')}
  if(!doc||doc.format!=='everflow-odyssey'||doc.version!==1||!doc.state||typeof doc.state!=='object'||Array.isArray(doc.state))throw Error('不支持的备份格式或版本');
  const raw=doc.state;if(!Array.isArray(raw.worlds)||!Array.isArray(raw.tasks)||!Array.isArray(raw.visited)||raw.worlds.length>60||raw.tasks.length>1000||raw.visited.length>264)throw Error('备份数据结构或数量无效');
  const state=normalize(raw);if(state.worlds.length!==raw.worlds.length||state.tasks.length!==raw.tasks.length||state.visited.length!==raw.visited.length||state.stage!==raw.stage)throw Error('备份存在无效、重复或孤立记录，请修复原文件');
  if(raw.visited.some(v=>typeof v!=='string'||v.split('/').length!==2))throw Error('无效大陆记录');
  return state
 }
 function stageRoute(id){const index=stages.findIndex(s=>s.id===id);return {index,previous:index>0?stages[index-1].id:null,next:index>=0&&index<stages.length-1?stages[index+1].id:null,segments:stages.slice(1).map((s,i)=>({from:stages[i].id,to:s.id,traversed:index>i}))}}
 function hash(s){let h=2166136261;for(const ch of s)h=Math.imul(h^ch.charCodeAt(0),16777619);return h>>>0}
 function seeded(seed){let n=seed>>>0;return ()=>((n=Math.imul(n,1664525)+1013904223>>>0)/4294967296)}
 function terrain(id){const rand=seeded(hash(id)),points=[];for(let i=0;i<56;i++){const a=i*Math.PI*2/56,r=78+rand()*17+8*Math.sin(a*3);points.push([Math.round(160+r*Math.cos(a)),Math.round(110+.74*r*Math.sin(a))])}return points}
 function crowd(raw){if(!raw||raw.source!=='consented-aggregate'||!Number.isInteger(raw.total)||raw.total<10||!Array.isArray(raw.stages))return null;const rows=raw.stages.filter(x=>valid.has(x?.id)&&Number.isInteger(x.count)&&x.count>=5);if(new Set(rows.map(x=>x.id)).size!==rows.length||rows.reduce((n,x)=>n+x.count,0)>raw.total)return null;return {total:raw.total,stages:rows}}
 return {stages,subjects,normalize,addWorld,editWorld,removeWorld,addTask,toggleTask,removeTask,taskStats,exportWorld,importWorld,BACKUP_LIMIT,stageRoute,terrain,crowd,hash,seeded};
});
