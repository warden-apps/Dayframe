'use strict';
const {icon,esc,badge,fmt,short,time,range,landscape}=UI;
const today=()=>DF.key(new Date());
const dayNow=today();
const prefix='dayframe.v1.';
let problem='',mode='demo',theme='light',db,stored=null;
let page='Planner',day=dayNow,month=day.slice(0,7)+'-01',mobile=false,adding=false;
let period=30,toastTimer,expanded='',jumpTo=dayNow;
const app=document.querySelector('#app'),dialog=document.querySelector('#dialog'),body=document.querySelector('#dialog-body');
function pref(k,f){try{return localStorage.getItem(prefix+k)||f;}catch{return f;}}
mode=pref('workspace','demo')==='real'?'real':'demo';
theme=pref('theme','light')==='dark'?'dark':'light';
function load(){
  problem='';
  try{
    stored=localStorage.getItem(prefix+mode);
    if(stored!==null){db=JSON.parse(stored);if(!DF.validate(db))throw Error();return;}
    db=mode==='demo'?DF.demo(today(),new Date()):DF.empty();
    const data=JSON.stringify(db);localStorage.setItem(prefix+mode,data);stored=data;
  }catch{db=DF.empty();problem='Local data could not be loaded. Check browser storage access or restore a backup in Settings.';}
}
function setPref(k,v){try{localStorage.setItem(prefix+k,v);}catch{notify('Browser preferences could not be saved.');}}
function notify(msg){clearTimeout(toastTimer);const t=document.querySelector('#toast');t.textContent=msg;toastTimer=setTimeout(()=>t.textContent='',3600);}
function mutate(edit,message,restore=false){
  if(problem&&!restore){notify(problem);return false;}
  try{
    if(localStorage.getItem(prefix+mode)!==stored){load();closeDialog();render();notify('Another window changed this planner. Review the latest data and try again.');return false;}
    const next=structuredClone(db);edit(next);
    if(!DF.validate(next))throw Error('invalid');
    const data=JSON.stringify(next);localStorage.setItem(prefix+mode,data);db=next;stored=data;problem='';
    closeDialog();render();if(message)notify(message);return true;
  }catch{const msg='Could not save. Check your entries and available browser storage.';const el=body.querySelector('.form-error');if(dialog.open&&el)el.textContent=msg;else notify(msg);return false;}
}
function button(action,label,html,cls='',attrs=''){return `<button type="button" data-action="${action}" aria-label="${esc(label)}" class="${cls}" ${attrs}>${html}</button>`;}
function ib(action,label,name,attrs=''){return button(action,label,icon(name,16),'iconbtn',attrs);}
const dAttr=d=>`data-day="${esc(d)}"`;
const ref=(id,d)=>`data-id="${esc(id)}" ${dAttr(d)}`;
function btn(action,label,name,cls='',attrs=''){return button(action,label,(name?icon(name,15):'')+esc(label),'btn '+cls,attrs);}
const titleDay=d=>fmt(d,{weekday:'long',month:'long',day:'numeric',year:'numeric'});
function selectDay(d){if(!DF.validDay(d))return;day=d;jumpTo=d;month=d.slice(0,7)+'-01';}
function shiftMonth(n){const d=DF.date(month);d.setMonth(d.getMonth()+n);month=DF.key(d);render();}
function calendar(){
  const first=DF.monday(month);let cells='';
  for(let i=0;i<42;i++){
    const d=DF.add(first,i);if(i>=35&&d.slice(0,7)!==month.slice(0,7)&&i%7===0)break;
    cells+=button('date',titleDay(d),Number(d.slice(-2)),[d.slice(0,7)!==month.slice(0,7)?'out':'',d===today()?'current':'',d===day?'selected':''].join(' '),dAttr(d));
  }
  return `<div class="calendar"><div class="cal-head"><span>${fmt(month,{month:'long',year:'numeric'})}</span><span>${ib('month-prev','Previous month','left')}${ib('month-next','Next month','right')}</span></div><div class="cal-grid cal-days">${['M','T','W','T','F','S','S'].map(x=>'<span>'+x+'</span>').join('')}</div><div class="cal-grid">${cells}</div></div>`;
}
function sidebar(){
 const routes=[['Planner','grid'],['Today','today'],['Habits','habits'],['Trend','progress']];
 return `<button class="scrim" aria-label="Close navigation" data-action="menu"></button><aside class="sidebar"><div class="brand"><img src="dayframe.svg" alt="">Dayframe</div><div class="nav-label">Planner</div><nav class="nav" aria-label="Planner">${routes.map(([p,i])=>button('nav',p,icon(i)+p,page===p?'active':'',`data-page="${p}" ${page===p?'aria-current="page"':''}`)).join('')}</nav>${calendar()}<div class="sidebar-foot">${button('nav','Settings',icon('settings',17)+'Settings','settings-nav','data-page="Settings"')}${button('workspace','Switch workspace',`<span>${icon('layers',17)}</span><span><strong>${mode==='demo'?'Demo workspace':'My planner'}</strong><small>${mode==='demo'?'Sample data':'Personal workspace'}</small></span>${icon('down',14)}`,'workspace')}</div></aside>`;
}
function head(){
 const sub=['Planner','Today'].includes(page)?titleDay(day):page==='Habits'?'Your routines and weekly goals.':page==='Trend'?'Your habit history over time.':'Workspace, appearance, and backups.';
 let controls='';
 if(page==='Today') controls=`<div class="add-wrap">${button('add-menu','Add new',icon('plus',15)+'Add new'+icon('down',13),'btn primary','aria-expanded="'+adding+'"')}${adding?'<div class="add-menu">'+[['event','Event','week'],['task','Task','check'],['habit','Habit','habits']].map(([a,t,i])=>button('new-'+a,'Add '+t,icon(i,15)+t)).join('')+'</div>':''}</div>`;
 if(page==='Planner')controls=btn('add-plan','Add','plus','primary',dAttr(day)+' title="Add to '+esc(titleDay(day))+'"');
 if(page==='Habits')controls=btn('new-habit','Add habit','plus','primary');
 return `<header class="page-head"><div><h1>${page==='Today'&&day!==today()?'Day overview':page==='Planner'?'Daily planner':page}</h1><p>${sub}</p></div>${controls}</header>`;
}
function topbar(){return `<header class="topbar"><div class="crumb">${ib('menu','Toggle navigation','menu').replace('class="iconbtn"','class="iconbtn mobile-menu"')}<span>${mode==='demo'?'Demo workspace':'My planner'}</span>${icon('right',12)}<b>${page}</b></div><div class="top-tools"><span class="local"><i></i>${problem?'Storage issue':'Local only'}</span><div class="theme-switch" aria-label="Theme">${['light','dark'].map(t=>button('theme',t+' theme',icon(t==='light'?'sun':'moon',14),theme===t?'active':'','data-theme-choice="'+t+'" aria-pressed="'+(theme===t)+'"')).join('')}</div></div></header>`;}
function empty(msg,action,label){return `<div class="empty">${esc(msg)}${action?'<br>'+btn(action,label,'plus'):''}</div>`;}
function ruleText(r){if(r.kind==='measure')return 'Numeric log'+(r.unit?' · '+esc(r.unit):'');if(r.kind==='check')return 'One check-in';return esc(r.reg)+' '+esc(r.unit)+' goal';}
function habitRow(s,d){
 const {r,h,v,done}=s,attr=ref(h.id,d);
 const info=v!==undefined?(r.kind==='check'?(done?'Completed':'Missed'):esc(v)+' '+esc(s.basis==='min'?(r.minUnit??r.unit):r.unit)+' logged'):ruleText(r);
 const desc=(v!==undefined && r.kind==='quantity' && v<r.reg && done)?' · Minimum met':'';
 return `<div class="habit-row">${badge(r.style)}${button('log-edit','Edit log for '+r.name,'<strong>'+esc(r.name)+'</strong><small>'+info+desc+'</small>','row-text',attr)}${button(done?'log-edit':'quick',done?'Edit completed log for '+r.name:'Log '+r.name,icon(done?'check':'plus',16),'log-btn '+(done?'done':''),attr+(d>today()?' disabled':''))}</div>`;
}
function habitPanel(){
 const s=DF.stats(db,day),flex=s.items.filter(x=>x.available&&(!x.scheduled||x.r.kind==='measure')),percent=s.due.length?Math.round(100*s.count/s.due.length):0;
 return `<section class="panel"><div class="panel-top"><h2 class="panel-title">${icon('habits')}Due habits</h2>${button('nav','View habits','View habits '+icon('right',12),'section-link','data-page="Habits"')}</div><div class="panel-body"><div class="habit-progress"><div class="progress-meta"><span><strong>${s.count} of ${s.due.length}</strong> complete</span><span>${percent}%</span></div><div class="bar"><i style="width:${percent}%"></i></div></div>${s.due.map(h=>habitRow(h,day)).join('')||empty('No habits scheduled for this day.',s.items.length?'':'new-habit','Add a habit')}${flex.length?'<div class="flex-label">Other check-ins</div>'+flex.map(h=>habitRow(h,day)).join(''):''}</div></section>`;
}
function next(){
 const n=new Date(),now=DF.pad(n.getHours())+':'+DF.pad(n.getMinutes());
 if(day<today())return DF.events(db,day).find(e=>e.start);
 return DF.nextEvent(db,day,day===today()?now:'00:00');
}
function hero(e){
 const future=e?.occurrence&&e.occurrence!==day;
 return `<section class="hero">${landscape()}<div class="hero-copy"><div class="kicker"><i class="eyedot"></i>${day<today()?'First event':'Up next'}</div><h2>${e?esc(e.title):'An open schedule'}</h2>${e?`<div class="hero-meta"><span>${icon('clock',14)}${future?short(e.occurrence)+' · ':''}${range(e.start,e.end)}</span>${e.location?'<span>'+icon('pin',14)+esc(e.location)+'</span>':''}</div><div>${button('event-edit','View '+e.title,'<i class="eyedot"></i>'+esc(e.category||'Event'),'pill',ref(e.id,e.occurrence||day))}</div>`:btn('new-event','Add an event','plus')}</div></section>`;
}
function taskRow(e,d){
 const done=!!db.tasks[d]?.[e.id];return `<div class="task-row">${button('task-toggle',(done?'Undo ':'Complete ')+e.title,done?icon('check',13):'','task-box '+(done?'done':''),ref(e.id,d)+' aria-pressed="'+done+'"'+(d>today()?' disabled':''))}${button('event-edit','Edit '+e.title,esc(e.title),'task-name '+(done?'strike':''),ref(e.id,d))}${e.every?icon('repeat',13):''}</div>`;
}
function schedule(up){
 const list=DF.events(db,day),timed=list.filter(e=>e.start),tasks=list.filter(e=>!e.start);
 const lines=timed.map(e=>`<div class="eventline ${up?.id===e.id?'up':''}"><span class="event-time">${time(e.start)}</span><span class="track"><i></i></span><div>${button('event-edit','View '+e.title,'<strong>'+esc(e.title)+'</strong><small>'+range(e.start,e.end)+'</small><span class="event-tag">'+esc(e.category||'Event')+'</span>'+(e.overlap?' <span class="event-tag overlap">Overlap</span>':''),'event-text',ref(e.id,day))}${e.type==='task'?taskRow({...e,title:'Mark complete'},day):''}</div></div>`).join('');
 return `<section class="panel schedule"><div class="panel-top"><h2 class="panel-title">${icon('clock')}Schedule</h2>${button('nav','Open planner','View planner '+icon('right',12),'section-link','data-page="Planner"')}</div><div class="panel-body"><div class="timeline">${lines||empty('No timed events.','new-event','Add event')}</div>${tasks.length?'<div class="all-day"><div class="timelabel">Anytime tasks</div>'+tasks.map(e=>taskRow(e,day)).join('')+'</div>':''}</div><div class="panel-footer">${icon('week',13)}${timed.length} scheduled ${timed.length===1?'event':'events'}${tasks.length?' · '+tasks.length+' anytime '+(tasks.length===1?'task':'tasks'):''}</div></section>`;
}
function todayPage(){const e=next();return hero(e)+'<div class="today-grid">'+habitPanel()+schedule(e)+'</div>';}
function targets(r) {
  return r.min+' '+(r.minUnit??r.unit)+' / '+r.reg+' '+r.unit;
}
function scheduleItem(e,d,full=false) {
  const attr=ref(e.id,d),kind=e.category.toLowerCase(),task=e.type==='task',done=!!db.tasks[d]?.[e.id];
  const tone=task?'task':kind.includes('shift')?'shift':kind.includes('appointment')?'appointment':'event';
  const when=e.start?range(e.start,e.end):'Anytime';
  const meta=full?[when,e.category,e.location,e.every?'Every '+e.every+' days':''].filter(Boolean).join(' · '):when;
  const glyph=task?button('task-toggle',(done?'Undo ':'Complete ')+e.title,done?icon('check',12):'','task-box '+(done?'done':''),attr+(d>today()?' disabled':'')+' aria-pressed="'+done+'"'):icon(tone==='shift'?'briefcase':tone==='appointment'?'week':'clock',16);
  return `<div class="plan-event ${tone}"><span class="plan-glyph">${glyph}</span>${button('event-edit','Edit '+e.title,'<strong class="'+(done?'strike':'')+'">'+esc(e.title)+'</strong><small>'+esc(meta)+'</small>','plan-event-text',attr)}${e.overlap?'<span class="event-tag overlap">Overlap</span>':''}${full&&d>=today()?ib('move-event','Move '+e.title,'arrow',attr):''}</div>`;
}
function plannerCell(s,d) {
  if(!s) return '';
  const {h,r,v,done,scheduled}=s, future=d>today(), logged=v!==undefined;
  const measure=r.kind==='measure';
  let action=logged||measure?'log-edit':'quick';
  let label=logged?'Correct ':measure?'Record ':'Check off ';
  let state=done?'logged':scheduled?'due':'optional';
  let mark=done?icon('check',13):'';
  let value='';
  if(measure || (logged&&!done)){
    value=logged?String(v):'—';mark='';
  }
  if(future){
    action='place-plan';label='Plan ';
    if(scheduled){
      const flexible=r.freq==='weekly';
      action=flexible?'move-plan':'daily-plan';
      label=flexible?'Move ':'View daily plan for ';
    }
    state=scheduled?'planned':'available';
    mark=scheduled?'<i></i>':icon('plus',12);value='';
  }
  const unit=s.basis==='min'?(r.minUnit??r.unit):r.unit;
  const hint=logged&&!future && r.kind!=='check' ? ' · '+v+' '+unit : '';
  const title=label+r.name+' · '+short(d)+hint;
  const glyph=value?'<span class="matrix-value">'+esc(value)+'</span>':'<span class="matrix-mark">'+mark+'</span>';
  const chip='<span class="chip-name">'+esc(r.name)+'</span>';
  const attrs=ref(h.id,d)+' title="'+esc(title)+'"'+(!future&&!measure?' role="checkbox" aria-checked="'+done+'"':'');
  return button(action,label+r.name+' on '+d,glyph+chip,'matrix-action '+state,attrs);
}
function agendaSummary(events,d) {
  if(!events.length)return '<span class="free-day">Open</span>';
  let preview=events.slice(0,2);
  if(events.length>2){
    const matches=(e,pattern)=>e.type!=='task' && pattern.test(e.category+' '+e.title);
    const shift=events.find(e=>matches(e,/\bshift\b/i));
    const appointment=events.find(e=>e!==shift && matches(e,/\b(?:appointment|appt)\b/i));
    if(shift&&appointment)preview=events.filter(e=>e===shift||e===appointment);
  }
  const entries=preview.map(e=>{
    const completed=e.type==='task'&&!!db.tasks[d]?.[e.id];
    const type=e.type==='task'?'check':e.category.toLowerCase().includes('shift')?'briefcase':'week';
    const timing=e.start?range(e.start,e.end):'Anytime';
    const leading=e.type==='task'&&d<=today()
      ? button('task-toggle',(completed?'Undo ':'Complete ')+e.title,completed?icon('check',12):'','task-box agenda-task-toggle '+(completed?'done':''),ref(e.id,d)+' aria-pressed="'+completed+'"')
      : '<span class="summary-icon">'+icon(type,15)+'</span>';
    return '<div class="agenda-summary">'+leading+'<div><strong class="'+(completed?'strike':'')+'" title="'+esc(e.title)+'">'+esc(e.title)+'</strong><small>'+esc(timing)+(completed?' · Done':'')+(e.overlap?' · Overlap':'')+'</small></div></div>';
  }).join('');
  const extra=events.length-preview.length;
  const more=extra?button('open-agenda','Show '+extra+' more for '+d,'+'+extra+' more','agenda-more',dAttr(d)+' aria-expanded="'+(expanded===d)+'"'):'';
  return '<div class="agenda-preview">'+entries+more+'</div>';
}
function dayDetails(d,events,items,span) {
  const movable=d===today()?items.filter(s=>s.scheduled && s.r.freq==='weekly' && s.v===undefined):[];
  const moves=movable.map(s=>btn('move-plan','Move '+s.r.name,'arrow','',ref(s.h.id,d))).join('');
  return `<tr class="agenda-detail"><td colspan="${span}"><section class="day-details" aria-label="Full agenda"><div class="detail-heading"><h3>${fmt(d,{weekday:'long',month:'short',day:'numeric'})}</h3>${moves}</div>${events.map(e=>scheduleItem(e,d,true)).join('')||'<p class="quiet">No events or tasks.</p>'}</section></td></tr>`;
}
const phonePlanner=matchMedia('(max-width:760px)');
function habitCells(habits,byId,d){
  const buttons=habits.map(h=>plannerCell(byId.get(h.id),d));
  if(!phonePlanner.matches) return buttons.map(b=>b?'<td class="matrix-habit">'+b+'</td>':'<td class="matrix-habit inactive" aria-label="Inactive on this date">—</td>').join('');
  if(!buttons.some(Boolean))return '';
  const arrow=dir=>'<button type="button" class="lane-arrow" data-habit-step="'+dir+'" aria-label="'+(dir<0?'Previous':'Next')+' habits for '+d+'">'+icon(dir<0?'left':'right',13)+'</button>';
  return '<td class="mobile-habits" colspan="'+habits.length+'"><div class="habit-strip">'+arrow(-1)+'<div class="habit-lane" role="group" aria-label="Habits for '+d+'">'+buttons.join('')+'</div>'+arrow(1)+'</div></td>';
}
function plannerRow(d,habits,events) {
  const stats=DF.stats(db,d),byId=new Map(stats.items.map(s=>[s.h.id,s]));
  const current=d===today(),selected=d===day,open=expanded===d;
  const dateLabel='<span class="matrix-day">'+fmt(d,{weekday:'short'})+'</span><b>'+short(d)+'</b>'+icon(open?'down':'right',12);
  const dateButton=button('expand-day','Full agenda for '+d,dateLabel,'matrix-date',dAttr(d)+' aria-expanded="'+open+'"'+(current?' aria-current="date"':''));
  const score=stats.score===null?'':`<span class="matrix-score" title="${stats.count} of ${stats.due.length} complete"><b>${stats.score}%</b><i style="--score:${stats.score}%"></i></span>`;
  return `<tr class="planner-row ${current?'current':''} ${selected?'selected':''}" data-row="${d}"><td class="matrix-schedule">${agendaSummary(events,d)}</td><th scope="row" class="matrix-row-date">${dateButton}</th>${habitCells(habits,byId,d)}<td class="matrix-total">${score}</td></tr>`+(open?dayDetails(d,events,stats.items,habits.length+3):'');
}
function weekPage() {
  const start=DF.monday(day),dates=Array.from({length:7},(_,i)=>DF.add(start,i));
  const days=Array.from({length:21},(_,i)=>DF.add(start,i-7));
  const habits=db.habits.filter(h=>days.some(d=>DF.rule(h,d)));
  const agendas=new Map(days.map(d=>[d,DF.events(db,d).sort((a,b)=>Number(!a.start)-Number(!b.start))]));
  const strip=dates.map(d=>button('date',titleDay(d),'<small>'+fmt(d,{weekday:'short'})+'</small><b>'+Number(d.slice(-2))+'</b><i class="'+(agendas.get(d).length?'has-events':'')+'"></i>','strip-day '+(day===d?'selected':''),dAttr(d)+' aria-pressed="'+(d===day)+'"')).join('');
  const headers=habits.map(h=>{
    const r=DF.rule(h,day)||DF.rule(h,days.findLast(d=>DF.rule(h,d)));
    return '<th scope="col" class="routine-header">'+badge(r.style,14)+'<span>'+esc(r.name)+'</span></th>';
  }).join('');
  const minimum=300+habits.length*90;
  return `<section class="week-strip" aria-label="Week navigator"><div class="strip-month"><span>${DF.date(day).getFullYear()}</span><strong>${fmt(day,{month:'long'})}</strong></div><div class="strip-days">${strip}</div></section>
  <div class="planner-tools"><div class="spread-title">${icon('grid',16)}<h2>Planner grid</h2></div><div class="matrix-key"><span><i class="key-logged">${icon('check',10)}</i>Logged</span><span><i class="key-planned">•</i>Planned</span></div><div class="calendar-nav">${ib('week-prev','Previous week','left')}${button('this-week','Jump to today','Today')}${ib('week-next','Next week','right')}</div></div>
  <section class="planner-book" data-workspace="${mode}"><div class="planner-scroll" tabindex="0" aria-label="Scrollable planner dates"><table class="matrix" aria-label="Daily planner" style="--matrix-min:${minimum}px"><colgroup><col class="col-schedule"><col class="col-date">${habits.map(()=>'<col>').join('')}<col class="col-score"></colgroup><thead><tr><th scope="col">Schedule</th><th scope="col">Date</th>${headers}<th scope="col">Score</th></tr></thead><tbody>${days.map(d=>plannerRow(d,habits,agendas.get(d))).join('')}</tbody></table></div><div class="grid-pan" hidden><span>Habit columns</span><button class="iconbtn" type="button" data-grid-step="-1" aria-label="Scroll columns left">${icon('left',15)}</button><input type="range" class="grid-slider" min="0" value="0" aria-label="Horizontal grid position"><button type="button" class="iconbtn" data-grid-step="1" aria-label="Scroll columns right">${icon('right',15)}</button></div></section>`;
}
function selectPlannerRow(d) {
  if(day===d)return;
  const sameWeek=DF.monday(d)===DF.monday(day);
  selectDay(d);expanded='';
  if(sameWeek)jumpTo='';
}
function habitsPage(){
 const items=DF.stats(db,today()).items;
 if(!items.length)return '<section class="panel library">'+empty('Your routine starts with one habit.','new-habit','Add habit')+'</section>';
 return ['daily','weekly'].map(freq=>{const hs=items.filter(s=>s.r.freq===freq);if(!hs.length)return '';return `<h2 class="group-head">${freq==='daily'?'Daily habits':'Flexible weekly goals'} · ${hs.length}</h2><section class="panel library">${hs.map(({r,h})=>`<div class="habit-row">${badge(r.style)}<div class="row-text"><strong>${esc(r.name)}</strong><small>${r.kind==='quantity'?esc(targets(r)):ruleText(r)}</small></div><span class="pill">${freq==='daily'?'Daily':r.quota+'× per week'}</span>${ib('habit-edit','Edit '+r.name,'edit','data-id="'+h.id+'"')}</div>`).join('')}</section>`;}).join('');
}
function tabset(group,opts,active){return '<div class="tabs" aria-label="'+esc(group)+'">'+opts.map(x=>button(group,String(x),group==='period'?x+' days':esc(x),active===x?'active':'','data-value="'+x+'" aria-pressed="'+(active===x)+'"')).join('')+'</div>';}
function progressPage(){
 const end=day<today()?day:today(),start=DF.add(end,1-period),days=Array.from({length:period},(_,i)=>DF.add(start,i)),series=days.map(d=>DF.stats(db,d));
 const logged=series.filter(s=>s.score!==null),average=logged.length?Math.round(logged.reduce((a,s)=>a+s.score,0)/logged.length):null;
 const tabs='<div class="sectionbar"><h2>Daily scores</h2>'+tabset('period',[30,90],period)+'</div>';
 const w=850,h=176,left=34,step=(w-left)/period,bw=Math.min(17,step*.62);
 const bars=series.map((s,i)=>{if(s.score===null)return '';const height=Math.max(2,s.score/100*146);return `<rect x="${left+i*step+(step-bw)/2}" y="${158-height}" width="${bw}" height="${height}" rx="2" fill="#839876"><title>${days[i]} · ${s.score}%</title></rect>`;}).join('');
 const chart=`<svg class="chart" viewBox="0 0 ${w} ${h}" preserveAspectRatio="none" role="img" aria-label="Daily completion scores for ${period} days">${[0,50,100].map(v=>`<text x="0" y="${161-v*1.46}" fill="var(--muted)" font-size="11">${v}%</text><line x1="34" x2="850" y1="${158-v*1.46}" y2="${158-v*1.46}" class="chart-grid"/>`).join('')}${bars}</svg>`;
 return tabs+`<div class="stats">${[['Average score',average===null?'—':average+'%'],['Days logged',logged.length],['Habit completions',series.reduce((a,s)=>a+s.count,0)]].map(([l,v])=>'<div class="panel stat"><small>'+l+'</small><strong>'+v+'</strong></div>').join('')}</div><section class="panel"><div class="panel-top"><h2>Daily score</h2><span class="pill">${period}-day trend</span></div><div class="chart-area">${chart}<div class="chart-dates"><span>${short(start)}</span><span>${short(end)}</span></div><p class="chart-note">Each bar is a logged day. Meeting a minimum counts as complete.</p></div></section>`;
}
function settingsPage(){
 const row=(name,desc,control)=>`<div class="storage-line"><div><h3>${name}</h3><p>${desc}</p></div>${control}</div>`;
 return `<section class="panel library">${row('Workspace',mode==='demo'?'Demo workspace uses sample habits and events.':'My planner stores your personal habits and events.',btn('workspace','Switch workspace','layers'))}${row('Appearance','Choose matte white or matte black.',btn('theme','Use '+(theme==='light'?'black':'white')+' theme',theme==='light'?'moon':'sun','','data-theme-choice="'+(theme==='light'?'dark':'light')+'"'))}${row('Back up this workspace','Download habits, routine history, events, and logs as a JSON file.',btn('backup','Save backup','save'))}${row('Restore a backup','Restore a Dayframe backup to its matching workspace.',btn('restore','Choose file','restore'))}</section>`;
}
let plannerResize;
function enableGridPanning(scroller,lanePositions){
 const footer=scroller.nextElementSibling,slider=footer.querySelector('.grid-slider');
 const strips=Array.from(scroller.querySelectorAll('.habit-strip'));
 function updateEnds(container,viewport){
   const atStart=viewport.scrollLeft<1, atEnd=viewport.scrollLeft+viewport.clientWidth>=viewport.scrollWidth-1;
   container.querySelector(':scope > button:first-of-type').disabled=atStart;
   container.querySelector(':scope > button:last-of-type').disabled=atEnd;
 }
 function syncGrid(){
   slider.value=Math.round(scroller.scrollLeft);
   updateEnds(footer,scroller);
 }
 function resize(){
   const limit=scroller.scrollWidth-scroller.clientWidth;
   footer.hidden=phonePlanner.matches||limit<2;
   slider.max=Math.max(0,limit);
   if(!footer.hidden)syncGrid();
   for(const strip of strips){
     const lane=strip.querySelector('.habit-lane');
     strip.classList.toggle('overflowing',lane.scrollWidth>strip.clientWidth+1);
     updateEnds(strip,lane);
   }
 }
 resize();
 plannerResize=new ResizeObserver(resize);
 plannerResize.observe(scroller);
 // Restore the horizontal position of each day independently after a log or edit.
 for(const strip of strips){
   const lane=strip.querySelector('.habit-lane');
   lane.scrollLeft=lanePositions.get(strip.closest('[data-row]').dataset.row)||0;
   updateEnds(strip,lane);
   lane.addEventListener('scroll',()=>updateEnds(strip,lane),{passive:true});
 }
 scroller.addEventListener('scroll',()=>{if(!footer.hidden)syncGrid();},{passive:true});
 slider.addEventListener('input',()=>{scroller.scrollLeft=Number(slider.value);});
 function pageAcross(viewport,step){
   viewport.scrollBy({left:step*Math.max(95,viewport.clientWidth*.7),behavior:matchMedia('(prefers-reduced-motion: reduce)').matches?'instant':'smooth'});
 }
 footer.addEventListener('click',ev=>{
   const arrow=ev.target.closest('[data-grid-step]');
   if(arrow)pageAcross(scroller,Number(arrow.dataset.gridStep));
 });
 scroller.addEventListener('click',ev=>{
   const arrow=ev.target.closest('[data-habit-step]');
   if(arrow)pageAcross(arrow.parentElement.querySelector('.habit-lane'),Number(arrow.dataset.habitStep));
 });
 // Touch and trackpads use native scrolling. A mouse can also drag the grid.
 let start,dragged=false;
 scroller.addEventListener('pointerdown',ev=>{
   start=null;dragged=false;
   if(footer.hidden||ev.pointerType!=='mouse'||ev.button!==0||ev.target.closest('.matrix-schedule,.agenda-detail'))return;
   start={x:ev.clientX,y:ev.clientY,left:scroller.scrollLeft};
 });
 scroller.addEventListener('pointermove',ev=>{
   if(!start||ev.buttons!==1)return;
   const dx=ev.clientX-start.x;
   if(!dragged){
     if(Math.abs(dx)<7||Math.abs(dx)<Math.abs(ev.clientY-start.y))return;
     dragged=true;scroller.setPointerCapture(ev.pointerId);scroller.classList.add('dragging');
   }
   scroller.scrollLeft=start.left-dx;
 });
 const release=()=>{start=null;scroller.classList.remove('dragging');};
 scroller.addEventListener('pointerup',release);
 scroller.addEventListener('pointercancel',release);
 scroller.addEventListener('click',ev=>{
   if(dragged && ev.detail){ev.preventDefault();ev.stopImmediatePropagation();dragged=false;}
 },true);
}
phonePlanner.addEventListener('change',()=>{if(page==='Planner'){jumpTo=day;render();}});
function render(){
 document.documentElement.dataset.theme=theme;document.title='Dayframe · '+page;
 const previous=app.querySelector('.planner-scroll');
 plannerResize?.disconnect();
 const lanePositions=new Map();
 if(previous?.parentElement.dataset.workspace===mode){
   previous.querySelectorAll('.habit-lane').forEach(lane=>{
     if(lane.scrollLeft)lanePositions.set(lane.closest('[data-row]').dataset.row,lane.scrollLeft);
   });
 }
 const position=previous?.scrollTop, horizontal=previous?.parentElement.dataset.workspace===mode?previous.scrollLeft:0;
 const focused=previous?.querySelector('.matrix-action:focus-visible');
 const views={Planner:weekPage,Today:todayPage,Habits:habitsPage,Trend:progressPage,Settings:settingsPage};
 app.innerHTML=`<div class="shell ${page==='Planner'?'planning':''} ${mobile?'open':''}">${sidebar()}<div class="main-column">${topbar()}<main id="main" tabindex="-1">${problem?'<div class="warning">'+esc(problem)+'</div>':''}${head()}${views[page]()}</main></div></div>`;
 const scroller=app.querySelector('.planner-scroll');
 if(scroller){
   const row=scroller.querySelector('[data-row="'+(jumpTo||day)+'"]');
   const header=scroller.querySelector('thead');
   const top=row?row.getBoundingClientRect().top-scroller.getBoundingClientRect().top-header.offsetHeight:0;
   scroller.scrollTop=jumpTo||position===undefined ? Math.max(0,top) : position;
   scroller.scrollLeft=horizontal;
   enableGridPanning(scroller,lanePositions);
   if(focused){
     const selector='[data-row="'+focused.dataset.day+'"] .matrix-action[data-id="'+CSS.escape(focused.dataset.id)+'"]';
     scroller.querySelector(selector)?.focus({preventScroll:true});
   }
   jumpTo='';
 }
}

let submitForm=null,focusBefore=null;
function closeDialog(){if(dialog.open)dialog.close();submitForm=null;}
function modal(title,content,handler=null){
 if(!dialog.open)focusBefore=document.activeElement?.getAttribute('aria-label');
 body.innerHTML=`<div class="modal-head"><h2 id="dialog-title">${esc(title)}</h2>${ib('close','Close dialog','x')}</div>${content}`;
 dialog.setAttribute('aria-labelledby','dialog-title');submitForm=handler;
 if(!dialog.open)dialog.showModal();
 const field=body.querySelector('input:not([type=hidden]),select');if(field)field.focus();
}
const input=(name,label,{value='',type='text',extra='',required=true}={})=>`<label>${label}<input name="${name}" type="${type}" value="${esc(value)}" ${extra} ${required?'required':''}></label>`;
const select=(name,label,options,value)=>`<label>${label}<select name="${name}">${options.map(([v,l])=>'<option value="'+esc(v)+'" '+(String(v)===String(value)?'selected':'')+'>'+esc(l)+'</option>').join('')}</select></label>`;
const form=(content,save='Save',other='')=>`<form class="form">${content}<p class="form-error" role="alert"></p><div class="modal-actions">${other}${btn('close','Cancel','')}<button class="btn primary" type="submit">${esc(save)}</button></div></form>`;
const error=message=>{body.querySelector('.form-error').textContent=message;};
function showWorkspace(){
 const choices=[['real','My planner','Your personal habits, events, and logs.','device'],['demo','Demo workspace','Explore Dayframe with sample data.','layers']];
 modal('Choose workspace',choices.map(([k,l,desc,i])=>button('switch',l,icon(i,21)+'<span><strong>'+l+'</strong><small>'+desc+'</small></span>'+icon(k===mode?'check':'right',16),'choice','data-mode="'+k+'"')).join(''));
}
function habitForm(h,plannedDate=''){
 const r=h?DF.rule(h,today()):{name:'',kind:'check',unit:'',min:1,reg:1,quota:3,style:0,freq:'daily'};
 if(!r)return;
 let controls=input('name','Habit name',{value:r.name,extra:'maxlength="100" placeholder="e.g. Morning stretch"'});
 controls+=select('kind','Tracking',[['check','Check-in'],['quantity','Minimum and regular target'],['measure','Numeric measurement']],r.kind);
 controls+='<div data-fields="unit">'+input('unit','Regular target or measurement unit',{value:r.unit,extra:'maxlength="24" placeholder="e.g. pages, minutes, kg"',required:false})+'</div>';
 controls+='<div class="fields" data-fields="targets">'+input('min','Minimum target',{value:r.min,type:'number',extra:'min="0.000001" max="1000000000" step="any"'})+input('reg','Regular target',{value:r.reg,type:'number',extra:'min="0.000001" max="1000000000" step="any"'})+'</div>';
 controls+='<div data-fields="min-unit">'+input('minUnit','Minimum target unit',{value:r.minUnit??r.unit,extra:'maxlength="24" placeholder="Same as regular unit"',required:false})+'</div>';
 controls+=select('freq','Schedule',[['daily','Every day'],['weekly','Flexible weekly goal']],r.freq);
 controls+='<div data-fields="quota">'+input('quota','Days per week',{value:r.quota,type:'number',extra:'min="1" max="7" step="1"'})+'<p>Choose your days from Monday to Sunday. Schedule individual days in the planner to include them in the daily score.</p></div>';
 controls+='<label>Habit icon</label><div class="icon-choices">'+UI.styles.map((i,n)=>button('style',i,badge(n,18),n===r.style?'active':'','data-style="'+n+'" aria-pressed="'+(n===r.style)+'"')).join('')+'</div><input type="hidden" name="style" value="'+r.style+'">';
 if(!h&&plannedDate)controls+='<p data-fields="planned-date">This weekly habit will be scheduled for '+esc(short(plannedDate))+'.</p>';
 controls+='<p>'+ (h?'Routine changes apply from today. Earlier scores keep their original targets.':'Your routine begins today, '+short(today())+'.')+'</p>';
 modal(h?'Edit habit':'New habit',form(controls,h?'Save changes':'Create habit',h?btn('archive','Archive','','danger','data-id="'+h.id+'"'):''),f=>{
   const kind=f.get('kind'),min=kind==='quantity'?Number(f.get('min')):1,reg=kind==='quantity'?Number(f.get('reg')):1;
   if(!f.get('name').trim())return error('Enter a habit name.');
   const unit=(f.get('unit')||'').trim(),minUnit=(f.get('minUnit')||'').trim()||unit;
   if(kind==='quantity' && minUnit===unit && reg<min)return error('The regular target must be at least the minimum.');
   const rule={from:today(),archived:false,name:f.get('name').trim(),kind,unit:kind==='check'?'':unit,minUnit:kind==='quantity'?minUnit:unit,min,reg,freq:f.get('freq'),quota:f.get('freq')==='weekly'?Number(f.get('quota')):7,style:Number(f.get('style'))};
   mutate(n=>{if(h)DF.writeRule(n.habits.find(x=>x.id===h.id),today(),rule);else {
     const habit={id:DF.id(),rules:[rule]};n.habits.push(habit);
     if(plannedDate>=today()&&rule.freq==='weekly')DF.plan(n,habit,plannedDate);
   }},h?'Habit updated.':'Habit created.');
 });
 syncForm();
}
function syncForm(){
 const f=body.querySelector('form');if(!f)return;
 const toggle=(key,show)=>{const el=f.querySelector('[data-fields="'+key+'"]');if(el){el.hidden=!show;el.querySelectorAll('input,select').forEach(x=>x.disabled=!show);}};
 if(f.elements.kind){toggle('unit',f.elements.kind.value!=='check');toggle('targets',f.elements.kind.value==='quantity');toggle('min-unit',f.elements.kind.value==='quantity');toggle('quota',f.elements.freq.value==='weekly');toggle('planned-date',f.elements.freq.value==='weekly');}
 if(f.elements.timing){toggle('times',f.elements.timing.value==='timed');}
 if(f.elements.repeat){toggle('custom',f.elements.repeat.value==='custom');toggle('until',f.elements.repeat.value!=='0');}
}
function eventForm(e,type='event',onDay=day){
 const edit=!!e;if(e)type=e.type;
 const v=e||{title:'',day:onDay,start:'09:00',end:'10:00',category:'',location:'',every:0,until:''};
 const timed=e?!!e.start:type==='event';
 let c=input('title',type==='task'?'Task name':'Event title',{value:v.title,extra:'maxlength="100" placeholder="e.g. '+(type==='task'?'Change aligners':'Deep work session')+'"'});
 c+=input('day','Start date',{value:v.day,type:'date',extra:'min="1900-01-01" max="9999-12-31"'});
 if(type==='task')c+=select('timing','Timing',[['any','Anytime · no reminder'],['timed','Scheduled time']],timed?'timed':'any');
 c+='<div class="fields" data-fields="times">'+input('start','Start time',{type:'time',value:v.start||'09:00'})+input('end','End time',{type:'time',value:v.end||'10:00'})+'</div>';
 c+='<div class="fields">'+input('category','Category',{value:v.category,extra:'maxlength="40" placeholder="e.g. Focus"',required:false})+input('location','Location',{value:v.location,extra:'maxlength="100" placeholder="Optional"',required:false})+'</div>';
 c+=select('repeat','Repeat',[['0','Does not repeat'],['1','Every day'],['7','Every week'],['custom','Every N days']],[0,1,7].includes(v.every)?v.every:'custom');
 c+='<div data-fields="custom">'+input('interval','Repeat every (days)',{type:'number',value:v.every||10,extra:'min="1" max="3650" step="1"'})+'</div><div data-fields="until">'+input('until','Last occurrence on or before (optional)',{type:'date',value:v.until,required:false})+'</div>';
 if(edit&&e.every)c+='<p>Changes apply to the entire recurring series.</p>';
 if(edit&&onDay>=today())c+=btn('move-event',e.every?'Move this occurrence':'Move to another date','arrow','',ref(e.id,onDay));
 modal((edit?'Edit ':'New ')+type,form(c,edit?'Save changes':'Create '+type,edit?btn('delete-event','Delete','','danger','data-id="'+e.id+'"'):''),f=>{
   if(!f.get('title').trim())return error('Enter a name.');
   const timed=type==='event'||f.get('timing')==='timed',start=timed?f.get('start'):'',end=timed?f.get('end'):'';
   if(timed&&end<=start)return error('Choose an end time after the start time on the same day.');
   const every=f.get('repeat')==='custom'?Number(f.get('interval')):Number(f.get('repeat')),until=every?f.get('until')||'':'';
   if(until&&until<f.get('day'))return error('Choose an end date on or after the start date.');
   const record={...e,id:e?.id||DF.id(),title:f.get('title').trim(),day:f.get('day'),start,end,every,until,type,location:f.get('location').trim(),category:f.get('category').trim()};
   mutate(n=>{if(edit)n.events[n.events.findIndex(x=>x.id===e.id)]=record;else n.events.push(record);},edit?'Schedule updated.':type==='event'?'Event created.':'Task created.');
 });
 syncForm();
}
function logForm(h,d){
 const s=DF.status(db,h,d);if(!s||d>today()){notify('Logs are available on or before today.');return;}
 const r=s.r,quantity=r.kind!=='check';
 let c='<p>'+esc(titleDay(d))+'</p>';
 if(DF.mixed(r))c+=select('basis','Log in',[['min','Minimum · '+r.min+' '+r.minUnit],['reg','Regular · '+r.reg+' '+r.unit]],s.v===undefined?'min':s.basis);
 if(quantity)c+=input('value','Logged value'+(!DF.mixed(r)&&r.unit?' ('+esc(r.unit)+')':''),{value:s.v??(DF.mixed(r)?r.min:r.kind==='quantity'?r.reg:''),type:'number',extra:'data-min="'+r.min+'" data-reg="'+r.reg+'" step="any" min="'+(r.kind==='measure'?'-1000000000':'0')+'" max="1000000000"'});
 if(r.kind==='quantity')c+='<p>Minimum '+r.min+' '+esc(r.minUnit??r.unit)+' · Regular '+r.reg+' '+esc(r.unit)+'</p>';
 if(r.kind==='measure')c+='<p>Measurements are kept outside the daily score.</p>';
 if(r.kind==='check')c+=select('value','Check-in',[['1','Completed'],['0','Missed']],s.v??1);
 modal(r.name,form(c,'Save log',s.v===undefined?'':btn('remove-log','Clear log','','danger',ref(h.id,d))),f=>{if(d>today())return error('Choose today or a past date.');const amount=Number(f.get('value'));mutate(n=>DF.log(n,h,d,DF.mixed(r)?{amount,basis:f.get('basis')}:amount),'Log saved.');});
}
function quick(h,d){
 const s=DF.status(db,h,d);if(!s||d>today())return;
 if(s.r.kind==='measure'){logForm(h,d);return;}
 mutate(n=>DF.log(n,h,d,DF.mixed(s.r)?{amount:s.r.min,basis:'min'}:s.r.reg),'Logged '+s.r.name+'.');
}
function addPlan(d) {
  const choice=(a,title,detail,i)=>button(a,title,icon(i,21)+'<span><strong>'+esc(title)+'</strong><small>'+esc(detail)+'</small></span>'+icon('right',15),'choice',dAttr(d));
  const eligible=db.habits.filter(h=>{const s=DF.status(db,h,d);return s&&!s.scheduled;});
  let choices=choice('new-event','Timed event','A shift, appointment, or time block.','week')+choice('new-task','Task','An anytime or recurring task.','check');
  if(d>=today() && eligible.length)choices+=choice('choose-habit','Schedule a habit','Choose a habit for this date.','habits');
  choices+=choice('create-routine','New routine','Create a daily habit or flexible weekly goal.','plus');
  modal('Plan for '+short(d),choices);
}
function chooseHabit(d) {
  const candidates=db.habits.filter(h=>{const s=DF.status(db,h,d);return s&&!s.scheduled;});
  modal('Schedule a habit',candidates.map(h=>button('place-plan','Schedule '+DF.rule(h,d).name,esc(DF.rule(h,d).name)+icon('plus',16),'choice',ref(h.id,d))).join(''));
}
function previewDate(d){
  const area=body.querySelector('.move-preview');if(!area)return;
  const events=DF.validDay(d)?DF.events(db,d):[];
  area.textContent=events.map(e=>e.title+' · '+(e.start?range(e.start,e.end):'Anytime')).join('\n')||'Open schedule';
}
function movePlan(h,e,from) {
  if(from<today()||(h&&DF.rule(h,from)?.freq!=='weekly'))return;
  const name=h?DF.rule(h,from).name:e.title;
  const dest=DF.add(from,1);
  let fields='<p>Move '+esc(name)+' from '+esc(short(from))+'.</p>';
  fields+=input('destination','Move to',{type:'date',value:dest,extra:'min="'+today()+'" max="9999-12-31"'});
  fields+='<div class="move-preview" aria-live="polite"></div>';
  if(e?.every)fields+='<p>This moves this occurrence only.</p>';
  const remove=h && from>today() ? btn('unplan','Remove from this date','','',ref(h.id,from)) : '';
  modal('Move '+name,form(fields,'Move plan',remove),f=>{
    const to=f.get('destination');
    if(!DF.validDay(to)||to<today()||to===from)return error('Choose another date from today onward.');
    if(h){
      try{DF.plan(structuredClone(db),h,to,from);}catch(err){return error(err.message);}
      mutate(n=>DF.plan(n,h,to,from),'Moved '+name+' to '+short(to)+'.');
    }else{
      if(db.tasks[from]?.[e.id])return error('Clear this task’s check-in before moving it.');
      mutate(n=>{
        const original=n.events.find(x=>x.id===e.id);
        if(original.every){
          original.skip=[...(original.skip||[]),from];
          n.events.push({...original,id:DF.id(),day:to,every:0,until:'',skip:[]});
        }else original.day=to;
      },'Moved '+name+' to '+short(to)+'.');
    }
  });
  previewDate(dest);
}
function confirmAction(title,msg,label,act){
 modal(title,form('<p>'+esc(msg)+'</p>',label),()=>act());
}
function backup(){
 if(problem){notify(problem);return;}
 const data=JSON.stringify({app:'Dayframe',format:1,workspace:mode,exported:new Date().toISOString(),data:db},null,2);
 const url=URL.createObjectURL(new Blob([data],{type:'application/json'})),a=document.createElement('a');
 a.href=url;a.download='Dayframe-'+mode+'-'+today()+'.json';document.body.appendChild(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(url),1500);notify('Backup download started.');
}
document.querySelector('#restore-file').addEventListener('change',async ev=>{
 const file=ev.target.files[0];ev.target.value='';if(!file)return;
 try{
   const b=JSON.parse(await file.text());
   if(b.app!=='Dayframe'||b.format!==1||!['real','demo'].includes(b.workspace)||!DF.validate(b.data))throw Error();
   if(b.workspace!==mode){notify('Switch to '+(b.workspace==='real'?'My planner':'Demo workspace')+' to restore this backup.');return;}
   confirmAction('Restore this workspace?',`This will replace the current ${mode==='real'?'personal':'demo'} workspace with ${b.data.habits.length} habits and ${b.data.events.length} events or task series from “${file.name}”.`,'Restore backup',()=>mutate(n=>{for(const k of Object.keys(n))delete n[k];Object.assign(n,b.data);},'Backup restored.',true));
 }catch{notify('This file is not a valid Dayframe backup.');}
});
document.addEventListener('click',ev=>{
 const b=ev.target.closest('button[data-action]');
 if(!b){if(adding){adding=false;render();}return;}
 const a=b.dataset.action,d=b.dataset.day||day,id=b.dataset.id,h=db.habits.find(v=>v.id===id),e=db.events.find(v=>v.id===id);
 if(b.closest('.matrix-action') && d!==day){
   selectPlannerRow(d);
   if(a!=='quick'&&a!=='place-plan')render();
 }
 if(a!=='add-menu'&&adding){adding=false;app.querySelector('.add-menu')?.remove();app.querySelector('[data-action="add-menu"]')?.setAttribute('aria-expanded','false');}
 if(a==='nav'){page=b.dataset.page;mobile=false;if(page==='Today'||page==='Planner')selectDay(today());render();window.scrollTo(0,0);}
 else if(a==='menu'){mobile=!mobile;render();}
 else if(a==='theme'){theme=b.dataset.themeChoice;setPref('theme',theme);render();}
 else if(a==='workspace')showWorkspace();
 else if(a==='switch'){mode=b.dataset.mode;setPref('workspace',mode);load();expanded='';page='Planner';selectDay(today());mobile=false;closeDialog();render();notify(mode==='real'?'My planner opened.':'Demo workspace opened.');}
 else if(a==='date'){selectDay(d);page='Planner';mobile=false;render();}
 else if(a==='month-prev'||a==='month-next')shiftMonth(a==='month-prev'?-1:1);
 else if(['week-prev','week-next','this-week'].includes(a)){selectDay(a==='this-week'?today():DF.add(day,a==='week-prev'?-7:7));render();}
 else if(a==='expand-day'){selectPlannerRow(d);expanded=expanded===d?'':d;render();}
 else if(a==='open-agenda'){
   selectPlannerRow(d);expanded=d;render();
   app.querySelector('.day-details .plan-event')?.scrollIntoView({block:'nearest',inline:'nearest'});
 }
 else if(a==='add-plan')addPlan(d);
 else if(a==='choose-habit')chooseHabit(d);
 else if(a==='place-plan'&&h&&d>=today())mutate(n=>DF.plan(n,h,d),'Habit scheduled.');
 else if(a==='daily-plan'&&h&&d>today()){
   const r=DF.rule(h,d);
   if(r?.freq==='daily')modal(r.name,'<p class="dialog-note">Scheduled for '+esc(titleDay(d))+' as part of your daily routine.</p><div class="modal-actions">'+btn('close','Cancel','')+btn('unplan','Remove from this date','','',ref(h.id,d))+'</div>');
 }
 else if(a==='unplan'&&h&&d>today())mutate(n=>{
   n.plans??={};n.plans[d]??={};n.plans[d][h.id]=false;
 },'Plan removed from '+short(d)+'.');
 else if(a==='move-plan'&&h)movePlan(h,null,d);
 else if(a==='move-event'&&e)movePlan(null,e,d);
 else if(a==='add-menu'){adding=!adding;render();}
 else if(a==='close')closeDialog();
 else if(a==='new-event'||a==='new-task')eventForm(null,a==='new-event'?'event':'task',d);
 else if(a==='create-routine')habitForm(null,d>=today()?d:'');
 else if(a==='new-habit'||a==='habit-edit')habitForm(h);
 else if(a==='event-edit'&&e)eventForm(e,e.type,d);
 else if(a==='style'){body.querySelector('input[name="style"]').value=b.dataset.style;body.querySelectorAll('[data-action="style"]').forEach(x=>{x.classList.toggle('active',x===b);x.setAttribute('aria-pressed',x===b);});}
 else if(a==='archive'&&h){confirmAction('Archive habit?','This ends the routine from today. Earlier logs and scores stay in your history.','Archive habit',()=>mutate(n=>DF.writeRule(n.habits.find(x=>x.id===id),today(),{archived:true}),'Habit archived.'));}
 else if(a==='delete-event'&&e){confirmAction('Delete '+e.type+'?',e.every?'This removes the entire recurring series and its task check-ins.':'This removes “'+e.title+'” from your schedule.','Delete '+e.type,()=>mutate(n=>{n.events=n.events.filter(x=>x.id!==id);for(const row of Object.values(n.tasks))delete row[id];},'Schedule updated.'));}
 else if(a==='quick'&&h)quick(h,d);
 else if(a==='log-edit'&&h)logForm(h,d);
 else if(a==='remove-log'&&h)mutate(n=>DF.log(n,h,d,undefined),'Log cleared.');
 else if(a==='task-toggle'&&e&&d<=today())mutate(n=>{n.tasks[d]??={};if(n.tasks[d][id])delete n.tasks[d][id];else n.tasks[d][id]=true;},'Task updated.');
 else if(a==='period'){period=Number(b.dataset.value);render();}
 else if(a==='backup')backup();
 else if(a==='restore')document.querySelector('#restore-file').click();
});
body.addEventListener('submit',ev=>{ev.preventDefault();if(submitForm)submitForm(new FormData(ev.target));});
body.addEventListener('change',ev=>{
 syncForm();
 if(ev.target.name==='destination')previewDate(ev.target.value);
 if(ev.target.name==='basis'){
   const value=ev.target.form.elements.value;
   value.value=value.dataset[ev.target.value];
 }
});
dialog.addEventListener('close',()=>{if(!dialog.open&&focusBefore){const target=Array.from(app.querySelectorAll('button[aria-label]')).find(b=>b.getAttribute('aria-label')===focusBefore&&b.offsetWidth);target?.focus({preventScroll:true});}});
dialog.addEventListener('click',e=>{if(e.target===dialog){const r=dialog.getBoundingClientRect();if(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom)closeDialog();}});
document.addEventListener('keydown',e=>{if(e.key==='Escape'&&(adding||mobile)){adding=false;mobile=false;render();}});
window.addEventListener('storage',e=>{if(e.key===prefix+mode&&!dialog.open){load();render();}});
let observedDay=today(),observedMinute='';
setInterval(()=>{const current=today(),n=new Date(),minute=n.getHours()+':'+n.getMinutes();if(dialog.open||adding||mobile)return;if(current!==observedDay){if(day===observedDay)selectDay(current);observedDay=current;render();}else if(page==='Today'&&minute!==observedMinute)render();observedMinute=minute;},60000);
load();render();



