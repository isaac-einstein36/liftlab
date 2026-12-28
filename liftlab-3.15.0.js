/* LiftLab 3.15.0 add-on. Load after all other scripts, before </body>. */
(()=>{
const $=(s,r=document)=>r.querySelector(s), $$=(s,r=document)=>[...r.querySelectorAll(s)];
const S=()=>DB.get('settings')||{}, setS=(k,v)=>{const s=S();s[k]=v;DB.set('settings',s)};
const el=h=>{const d=document.createElement('div');d.innerHTML=h;return d.firstElementChild};
const chip=(on,attr,label)=>`<span class="ar-chip ${on?'on':''}" ${attr}>${label}</span>`;
const row='display:flex;gap:6px;overflow-x:auto;scrollbar-width:none;margin:0 0 10px';

document.head.appendChild(el(`<style>
[id^="liveex-"]:not(.ll-fold)>div:first-child{flex-wrap:wrap;row-gap:8px}
[id^="liveex-"]:not(.ll-fold)>div:first-child>div:nth-child(2){flex:1 1 calc(100% - 46px)!important}
[id^="liveex-"]>div:first-child>div:nth-child(2)>div:first-child{white-space:normal!important;overflow:visible!important}
#llCpt{display:none!important}
</style>`));

/* 6. new exercises */
[[6001,'B-Stance (Kickstand) Romanian Deadlift','Legs','Hamstrings','Glutes'],
 [6002,'Dumbbell Push-Up Row (Renegade Row)','Back','Middle/Upper','Chest']].forEach(([id,name,muscle,target,secondary])=>
  EXERCISE_DB.push({id,name,origName:name,muscle,target,secondary,equipment:'Dumbbell',level:'Intermediate',pp:'Pull',modality:'FW',joint:'M',ulc:muscle==='Legs'?'Lower':'Upper'}));

/* 2. compact by default (applied once, so turning it off sticks) */
if(!S().cmpDef){setS('compactLive',true);setS('cmpDef',1)}

/* 1 + 10. react to saves */
const G={strength:4,muscle:3,endurance:3,general:3};
const size=(e,n)=>{e.sets=e.sets||[];while(e.sets.length<n)e.sets.push({...(e.sets[e.sets.length-1]||{weight:'',reps:''}),completed:false,note:''});while(e.sets.length>n&&!e.sets[e.sets.length-1].completed)e.sets.pop()};
const set0=DB.set;
DB.set=function(k,v){
  const n=S_cache();
  if(n&&k==='auto_prefs'){const t=v.time;v.time=t*(G[v.goal]||3)/n;setTimeout(()=>v.time=t)}
  if(n&&k==='buildWorkout'&&v&&v.auto&&$('#apN'))v.exercises.forEach(e=>size(e,n));
  if(n&&k==='activeWorkout'&&v&&$('#apA')){const old=new Set(((DB.get(k)||{}).exercises||[]).map(e=>e.exId));v.exercises.forEach(e=>old.has(e.exId)||size(e,n))}
  const r=set0.apply(this,arguments);
  if(k==='activeWorkout')setTimeout(refreshEdit);
  return r;
};
function S_cache(){return +(DB.get('settings')||{}).buildSets||0}
const sig=()=>((App.state.activeWorkout||{}).exercises||[]).map(e=>e.exId).join();
function refreshEdit(){
  const list=$('#liveEditList');if(!list||list.dataset.sig===undefined||list.dataset.sig===sig())return;
  list.dataset.sig=sig();
  const o=list.closest('.overlay'),q=$('input[placeholder^="Search to add"]',o).value,top=$('.sheet',o).scrollTop,m=o.dataset.m||'';
  o.remove();App.openLiveEdit();
  const n=$('#liveEditList').closest('.overlay');n.dataset.m=m;
  const i=$('input[placeholder^="Search to add"]',n);i.value=q;i.oninput({target:i});
  if(q)$('#liveAddResults').innerHTML=App._liveSearchAdd(q);
  $('.sheet',n).scrollTop=top;
}

/* 5. muscle chips on the add-exercise searches */
function muscles(input,results){
  if(!input||!results)return;
  const o=input.closest('.overlay'),anchor=input.closest('.sb')||input;
  let bar=$('.llm',o);
  if(!bar){
    bar=el(`<div class="llm" style="${row}"></div>`);anchor.after(bar);
    const box=el('<div class="llmr" style="max-height:48vh;overflow-y:auto"></div>');results.after(box);
    const draw=()=>{
      const m=o.dataset.m||'',q=input.value.trim().toLowerCase();
      bar.innerHTML=['',...Object.keys(MUSCLE_META)].map(x=>chip(x===m,`data-m="${x}"`,x||'All')).join('');
      results.style.display=m?'none':'';box.style.display=m?'':'none';
      if(!m)return;
      const f=[...LL12x.famIndex().values()].filter(f=>f.ms.some(e=>e.muscle===m&&(f.n+' '+e.name+' '+e.equipment).toLowerCase().includes(q))).sort((a,b)=>a.n.localeCompare(b.n));
      box.innerHTML=LL13.famRows(f,'pick');LL13.bind(box,'pick',null,e=>e.muscle===m);
    };
    bar.onclick=e=>{const c=e.target.closest('[data-m]');if(c){o.dataset.m=c.dataset.m;draw()}};
    input.addEventListener('input',draw);draw();
  }
}

/* 3. Compact / Expanded switch */
function viewSwitch(){
  const old=$('#llCpt');if(!old)return;
  const c=!!S().compactLive;let s=$('#llSeg');
  if(!s){s=el('<div id="llSeg" class="bw-seg" style="margin:0 0 10px"></div>');old.before(s);
    s.onclick=e=>{const b=e.target.closest('[data-c]');if(b&&!!+b.dataset.c!==!!S().compactLive)LL16.compact()}}
  if(s.dataset.c!==String(c)){s.dataset.c=c;s.innerHTML=`<button data-c="1" class="${c?'on':''}">▤ Compact</button><button data-c="0" class="${c?'':'on'}">▥ Expanded</button>`}
}

/* 4. choose the weight warm-ups are built from */
const ctx=ei=>{const wk=App.state.activeWorkout,e=wk.exercises[ei];return{wk,e,pid:App.state.liveActivePid||wk.profileId}};
const work=ei=>{const{e,pid}=ctx(ei),sets=App._getSetsForProfile(e,pid)||[],s=sets.find(x=>+x.weight>0);return +(e.wuW||{})[pid]||+(s&&s.weight)||+($(`#w-${ei}-0`)||{}).value||0};
const gen0=LL11.wuGen;
LL11.wuGen=(ei,force)=>{
  const{wk,e,pid}=ctx(ei),W=work(ei),ex=getExercise(e.exId);
  if(!W)return gen0(ei,force);
  const bar=/barbell/i.test(ex.equipment)&&!/ez/i.test(ex.equipment),r=x=>Math.max(5,Math.round(x/5)*5);
  const steps=bar?(W<=65?[[45,8],[r(W*.75),3]]:[[45,10],[r(W*.5),5],[r(W*.7),3],[r(W*.85),1]]):(W<=20?[[r(W*.5),8]]:[[r(W*.4),8],[r(W*.6),5],[r(W*.8),3]]);
  const plan=[];steps.forEach(([w,reps])=>{if(w<W&&(!plan.length||w>plan[plan.length-1].weight))plan.push({weight:w,reps,completed:false})});
  if(!plan.length)return App.toast('Light enough that you don’t need a warm-up');
  (e.warm=e.warm||{})[pid]=plan;DB.set('activeWorkout',wk);
  const old=$(`#liveex-${ei} .ll-wu`);if(old)old.remove();
  App.toast(`Warm-up built for ${W} lbs`);
};
function wuFields(){
  if(!App.state.activeWorkout)return;
  $$('[id^="liveex-"] .ll-wu').forEach(box=>{
    if($('.llww',box)||!$('.wu-r',box))return;
    const ei=+box.closest('[id^="liveex-"]').id.slice(7);
    const f=el(`<div class="wu-r llww"><span class="ll-note">Working weight</span><input type="number" inputmode="decimal" value="${work(ei)||''}"><span class="ll-note">lbs</span><button class="btn btn-s btn-xs" style="margin-left:auto">Rebuild</button></div>`);
    $('.wu-h',box).after(f);
    $('button',f).onclick=()=>{const v=+$('input',f).value;if(!(v>0))return;const{wk,e,pid}=ctx(ei);(e.wuW=e.wuW||{})[pid]=v;DB.set('activeWorkout',wk);LL11.wuGen(ei,1)};
  });
}

/* 8. area picker: a newly opened muscle group starts fully selected */
function areaAll(){
  const o=$('#areaOverlay'),all=o&&$('[data-ag]',o);if(!all)return;
  const g=all.dataset.ag,seen=o._seen||(o._seen=new Set());
  if(seen.has(g))return;seen.add(g);
  if(!$('.ar-row [data-ar].on',o))all.click();
}

/* 9. in a workout, tapping a variation swaps it; ⓘ only shows info */
const detail0=App.showExerciseDetail;
App.showExerciseDetail=function(id){
  const fromPreview=!!$('#apN'),r=detail0.apply(this,arguments),view=App.state.view;
  if(fromPreview||!['build','workout_live'].includes(view))return r;
  const live=App.state.activeWorkout,w=live||DB.get('buildWorkout'),i=((w||{}).exercises||[]).findIndex(e=>e.exId===id);
  const o=$$('.overlay').pop(),first=o&&$('[data-vx]',o);if(i<0||!first)return r;
  const box=first.closest('.fc').parentElement;
  $('.ll-h',box).textContent='Swap to a variation (ⓘ = info only)';
  $$('[data-vx]',box).forEach(c=>c.innerHTML+=' <b data-info="1" style="padding:0 2px 0 6px">ⓘ</b>');
  box.addEventListener('click',ev=>{
    const c=ev.target.closest('[data-vx]');if(!c||ev.target.closest('[data-info]'))return;
    ev.stopPropagation();
    const nid=+c.dataset.vx,e=w.exercises[i];
    if(w.exercises.some(x=>x.exId===nid))return App.toast('Already in this workout');
    e.exId=nid;e.gen=false;const f=LL12x.famOf(getExercise(nid));if(f)e.fam=f.n;else delete e.fam;
    [e.sets,...Object.values(e.profileSets||{})].forEach(a=>(a||[]).forEach(s=>{if(!s.completed){s.weight='';s.reps=''}}));
    DB.set(live?'activeWorkout':'buildWorkout',w);
    o.remove();App.render();App.toast('Swapped to '+getExercise(nid).name+' ✓');
  },true);
  return r;
};

/* 10. sets per exercise: wizard time step and workout preview */
const picker=()=>{
  const p=el(`<div class="lls"><div class="ll-note" style="margin:6px 0">Sets per exercise</div><div style="${row}">${[0,2,3,4,5].map(n=>chip(n===S_cache(),`data-s="${n}"`,n||'Auto')).join('')}</div></div>`);
  p.onclick=e=>{const c=e.target.closest('[data-s]');if(!c)return;setS('buildSets',+c.dataset.s);$$('[data-s]',p).forEach(x=>x.classList.toggle('on',x===c));preview()};
  return p;
};
function preview(){
  const a=$('#apN');if(!a)return;
  const body=a.closest('.sh-body'),note=$$('.ll-note',body).find(x=>/exercises · .*about/.test(x.textContent));if(!note)return;
  if(!$('.lls',body))note.after(picker());
  const t=note.dataset.t||(note.dataset.t=note.textContent),n=S_cache();
  const m=t.match(/^(\d+) exercises · (\d+) × (.*?) · about \d+ min · (.*)$/);if(!m)return;
  const[,c,s,reps,goal]=m,per=goal==='Strength'?2.6:goal==='Endurance'?1.5:2;
  const out=n?`${c} exercises · ${n} × ${reps} · about ${Math.round(c*n*per+c*1.5)} min · ${goal}`:t;
  if(note.textContent!==out)note.textContent=out;
}
function wizard(){
  const q=$('#bwOv .wz-q');if(!q||!/How much time/.test(q.textContent)||$('#bwOv .lls'))return;
  $('#bwOv .wz-grid').after(picker());
}

/* release note in Version history */
const vh0=App.openVersionHistory;
App.openVersionHistory=function(){
  vh0.apply(this,arguments);
  const b=$$('.overlay .sh-body').pop();
  if(b)b.firstElementChild.after(el('<div style="margin-bottom:14px"><b>v3.15.0</b><div class="ll-note">Compact view by default, warm-up working weight, muscle filters when adding, set count in the builder, easier variation swaps and two new exercises.</div></div>'));
};

let t;
new MutationObserver(()=>{clearTimeout(t);t=setTimeout(()=>{
  const list=$('#liveEditList');
  if(list){if(list.dataset.sig===undefined)list.dataset.sig=sig();muscles($('input[placeholder^="Search to add"]',list.closest('.overlay')),$('#liveAddResults'))}
  muscles($('#aeQ'),$('#aeR'));
  viewSwitch();wuFields();areaAll();preview();wizard();
},80)}).observe(document.body,{childList:true,subtree:true});
})();
