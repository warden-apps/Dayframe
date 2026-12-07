/* Dayframe's local calendar and scoring rules. Dates are local calendar dates. */
const DF = (() => {
  const pad = n => String(n).padStart(2, '0');
  function key(date) { return date.getFullYear() + '-' + pad(date.getMonth()+1) + '-' + pad(date.getDate()); }
  function date(day) { const [y,m,d] = day.split('-').map(Number); return new Date(y,m-1,d,12); }
  function add(day,n) { const d=date(day); d.setDate(d.getDate()+n); return key(d); }
  function distance(a,b) { return Math.round((date(b)-date(a))/86400000); }
  function monday(day) { return add(day,-((date(day).getDay()+6)%7)); }
  const validDay = x => typeof x === 'string' && /^\d{4}-\d\d-\d\d$/.test(x) && key(date(x))===x;
  const validTime = x => typeof x === 'string' && /^([01]\d|2[0-3]):[0-5]\d$/.test(x);
  const positive = x => Number.isFinite(x) && x>0 && x<=1e9;
  const whole = (n,a,b) => Number.isInteger(n) && n>=a && n<=b;
  const id = () => globalThis.crypto.randomUUID();
  const empty = () => ({version:1,habits:[],events:[],logs:{},tasks:{}});
  function rule(h,day) { const r=h.rules.findLast(v=>v.from<=day); return r && !r.archived ? r : null; }
  function value(db,h,day) { return db.logs[day]?.[h.id]; }
  function mixed(r) { return r.kind==='quantity' && (r.minUnit ?? r.unit)!==r.unit; }
  function amount(v) { return typeof v==='object' && v!==null ? v.amount : v; }
  function complete(r,v) {
    if(v===undefined) return false;
    if(r.kind==='measure') return true;
    const target=mixed(r) && v?.basis!=='min' ? r.reg : r.min;
    return amount(v)>=target;
  }
  function weeklyPrior(db,h,day) {
    let count=0;
    for(let d=monday(day); d<day; d=add(d,1)) {
      const r=rule(h,d);
      if(r && complete(r,value(db,h,d))) count++;
    }
    return count;
  }
  function status(db,h,day) {
    const r=rule(h,day);
    if(!r) return null;
    const v=value(db,h,day), done=complete(r,v);
    const prior=r.freq==='weekly' ? weeklyPrior(db,h,day) : 0;
    const scheduled=db.plans?.[day]?.[h.id] ?? (r.freq==='daily');
    return {h,r,v:amount(v),basis:v?.basis||'reg',done,prior,scheduled,available:scheduled||v!==undefined||prior<r.quota};
  }
  function stats(db,day,asOf=key(new Date())) {
    const items=db.habits.map(h=>status(db,h,day)).filter(Boolean);
    const due=items.filter(s=>s.scheduled && s.r.kind!=='measure');
    const count=due.filter(s=>s.done).length;
    const logged=day<=asOf && due.some(s=>s.v!==undefined);
    return {items,due,count,score:logged ? Math.round(count/due.length*100) : null};
  }
  function plan(db,h,to,from='',asOf=key(new Date())) {
    if(!validDay(to)||to<asOf||!rule(h,to)) throw Error('Choose an active date from today onward.');
    if(status(db,h,to).scheduled) throw Error('This habit is already planned on that date.');
    if(from && (from<asOf || !status(db,h,from)?.scheduled || value(db,h,from)!==undefined))
      throw Error('Only upcoming, unlogged plans can be moved.');
    db.plans??={};
    if(from){db.plans[from]??={};db.plans[from][h.id]=false;}
    db.plans[to]??={};db.plans[to][h.id]=true;
  }
  function occurs(e,day) {
    if(e.skip?.includes(day) || day<e.day || (e.until && day>e.until)) return false;
    return e.every ? distance(e.day,day)%e.every===0 : day===e.day;
  }
  function events(db,day) {
    const list=db.events.filter(e=>occurs(e,day)).sort((a,b)=>a.start.localeCompare(b.start)||a.title.localeCompare(b.title));
    return list.map(e=>({...e,overlap:!!e.start && list.some(v=>v.id!==e.id && v.start && e.start<v.end && v.start<e.end)}));
  }
  function nextEvent(db,day,time) {
    let next=null;
    for(const e of db.events) {
      if(!e.start) continue;
      let candidate=e.day;
      if(candidate<day && e.every) candidate=add(candidate,Math.ceil(distance(candidate,day)/e.every)*e.every);
      if(candidate===day && e.start<time && e.every) candidate=add(candidate,e.every);
      while(e.every && e.skip?.includes(candidate)) candidate=add(candidate,e.every);
      if(candidate<day || (candidate===day && e.start<time) || !occurs(e,candidate)) continue;
      if(!next || candidate+e.start<next.occurrence+next.start) next={...e,occurrence:candidate};
    }
    return next;
  }
  function writeRule(h,day,changes) {
    const current=h.rules.findLast(r=>r.from<=day);
    const r={...current,...changes,from:day};
    h.rules=h.rules.filter(v=>v.from!==day).concat(r).sort((a,b)=>a.from.localeCompare(b.from));
  }
  function log(db,h,day,v) {
    if(!db.logs[day]) db.logs[day]={};
    if(v===undefined) delete db.logs[day][h.id]; else db.logs[day][h.id]=v;
    if(!Object.keys(db.logs[day]).length) delete db.logs[day];
  }
  function validate(db) {
    const obj=x=>x && typeof x==='object' && !Array.isArray(x);
    const str=(s,max)=>typeof s==='string' && s.length<=max;
    const ident=s=>typeof s==='string' && /^[a-zA-Z0-9_-]{1,80}$/.test(s) && !(s in Object.prototype);
    const named=s=>str(s,100) && s.trim().length>0;
    if(!obj(db)||db.version!==1||!Array.isArray(db.habits)||!Array.isArray(db.events)||!obj(db.logs)||!obj(db.tasks)) return false;
    const ids=new Set();
    for(const h of db.habits) {
      if(!obj(h)||!ident(h.id)||ids.has(h.id)||!Array.isArray(h.rules)||!h.rules.length) return false;
      ids.add(h.id); let prev='';
      for(const r of h.rules) {
        if(!obj(r)||!validDay(r.from)||r.from<=prev||!named(r.name)||!['check','quantity','measure'].includes(r.kind)||!['daily','weekly'].includes(r.freq)||!whole(r.quota,1,7)||!positive(r.min)||!positive(r.reg)||(!mixed(r)&&r.reg<r.min)||!str(r.unit,24)||(r.minUnit!==undefined&&!str(r.minUnit,24))||!whole(r.style,0,7)||typeof r.archived!=='boolean') return false;
        prev=r.from;
      }
    }
    if(db.plans!==undefined && (!obj(db.plans) || !Object.entries(db.plans).every(([d,row])=>
      validDay(d) && obj(row) && Object.entries(row).every(([i,on])=>ids.has(i)&&typeof on==='boolean')))) return false;
    const validLog=v=>Number.isFinite(amount(v)) && Math.abs(amount(v))<=1e9 &&
      (typeof v==='number' || (obj(v) && ['min','reg'].includes(v.basis)));
    for(const [d,row] of Object.entries(db.logs)) {
      if(!validDay(d)||!obj(row)||Object.entries(row).some(([i,v])=>!ids.has(i)||!validLog(v))) return false;
    }
    for(const e of db.events) {
      if(!obj(e)||!ident(e.id)||ids.has(e.id)||!named(e.title)||!validDay(e.day)||!whole(e.every,0,3650)||!str(e.location,100)||!str(e.category,40)||!['event','task'].includes(e.type)) return false;
      if(e.skip!==undefined && (!Array.isArray(e.skip)||!e.skip.every(validDay))) return false;
      if(e.until!=='' && (!validDay(e.until)||e.until<e.day)) return false;
      if(e.start!=='' || e.end!=='') { if(!validTime(e.start)||!validTime(e.end)||e.end<=e.start) return false; }
      else if(e.type!=='task') return false;
      ids.add(e.id);
    }
    const taskIds=new Set(db.events.filter(e=>e.type==='task').map(e=>e.id));
    return Object.entries(db.tasks).every(([d,row])=>validDay(d)&&obj(row)&&Object.entries(row).every(([i,v])=>taskIds.has(i)&&v===true));
  }
  function demo(today,now) {
    const db=empty(), start=add(today,-92);
    const samples=[
      ['Anki','quantity','minutes',5,10,2],['Mobility','quantity','minutes',5,15,0],
      ['Read','quantity','pages',5,10,3],['Planche','check','',1,1,6],['Weight','measure','kg',1,1,5]
    ];
    samples.forEach(([name,kind,unit,min,reg,style],i)=>{
      const weekly=i===3;
      const h={id:'habit-'+i,rules:[{from:start,name,kind,unit,min,reg,style,archived:false,freq:weekly?'weekly':'daily',quota:weekly?2:7}]};
      if(i===0) h.rules[0].minUnit='cards';
      db.habits.push(h);
      for(let j=0;j<92;j++) {
        const d=add(start,j);
        if(weekly){
          if(![2,5].includes(date(d).getDay()))continue;
          db.plans??={};db.plans[d]={[h.id]:true};
        }
        if(j%17!==3 && (j*7+i*3)%11<8) log(db,h,d,kind==='measure'?Math.round((69+Math.sin(j/8))*10)/10:reg);
      }
      if(i===1)log(db,h,today,reg);
      if(weekly)plan(db,h,today,'',today);
    });
    const insert=(title,offset,start,end,category,location='',every=0,type='event')=>db.events.push({id:id(),title,day:add(today,offset),start,end,category,location,every,type,until:''});
    insert('Long shift',0,'07:00','19:00','Shift','Main building');
    insert('Change aligners',0,'','','Personal','',10,'task');
    insert('Short shift',1,'08:00','12:00','Shift','Main building');
    insert('Dentist appointment',1,'15:30','16:00','Appointment','Dental clinic');
    insert('Grocery run',1,'','','Personal','',0,'task');
    insert('Studio session',2,'10:00','11:30','Personal','Studio');
    insert('Late shift',3,'12:00','20:00','Shift','Main building');
    insert('Morning shift',-1,'08:00','14:00','Shift','Main building');
    return db;
  }
  return {pad,key,date,add,distance,monday,validDay,id,empty,rule,value,mixed,amount,complete,plan,status,stats,occurs,events,nextEvent,writeRule,log,validate,demo};
})();
if(typeof module!=='undefined') module.exports=DF;
