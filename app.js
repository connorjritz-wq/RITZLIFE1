
const STORAGE_KEY='ritzlife_save_v1';
let catalogs={degrees:[],cars:[],homes:[],markets:[],jobs:[],biznames:[],employees:[]};
const screen=document.getElementById('screen');

function rnd(a,b){return Math.floor(Math.random()*(b-a+1))+a}
function clamp(v,lo,hi){return Math.min(hi,Math.max(lo,v))}
function choice(a){return a[Math.floor(Math.random()*a.length)]}
function toast(msg){const t=document.createElement('div'); t.className='toast'; t.textContent=msg; document.body.appendChild(t); setTimeout(()=>t.remove(),1400);}
function logActivity(msg){ state.activity.unshift({t:Date.now(),msg}); state.activity=state.activity.slice(0,120); save(); }
function save(){const s={...state, traits:[...state.traits]}; localStorage.setItem(STORAGE_KEY, JSON.stringify(s));}
function load(){try{const raw=localStorage.getItem(STORAGE_KEY); if(!raw) return null; const p=JSON.parse(raw); p.traits=new Set(p.traits||[]); return p;}catch{return null}}

function genParents(){
  const moms=['Emily','Sophia','Olivia','Ava','Isabella','Mia','Amelia','Harper','Evelyn','Abigail'];
  const dads=['Liam','Noah','William','James','Oliver','Benjamin','Elijah','Lucas','Mason','Logan'];
  const meet=['met in college','met at a coffee shop','were high-school sweethearts','met at work','met at a concert','met online','met at the gym','met traveling'];
  return { mom:choice(moms), dad:choice(dads), story:`Your mom ${choice(moms)} and dad ${choice(dads)} ${choice(meet)}. After a whirlwind romance, you were born at a local hospital.` };
}

function newGame(){
  const parents=genParents();
  return {
    name:'Baby', age:0, money:0, debt:0,
    health:rnd(70,100), happiness:rnd(60,100), stress:0,
    smarts:rnd(30,60), looks:rnd(40,80), physique:30, fame:0,
    gpa:0, sportSkill:0, childhood:true,
    traits:new Set(['Newborn']),
    parents, birthStory: parents.story,
    career:null,
    education:{level:'None', enrolled:false, yearsRemaining:0, school:'None', scholarship:false},
    homes:[], cars:[],
    relationships:[{id:crypto.randomUUID(),name:parents.mom,relation:'Mother',affection:rnd(70,100)},
                   {id:crypto.randomUUID(),name:parents.dad,relation:'Father',affection:rnd(70,100)}],
    spouse:null, children:[],
    inventory:[],
    companies:[],
    activity:[],
    difficulty:{incomeMult:1,costMult:1},
    uiTheme:'light'
  }
}
let state=load()||newGame();

async function init(){
  document.documentElement.setAttribute('data-theme', state.uiTheme||'light');
  const files=['catalogs/degrees.json','catalogs/cars.json','catalogs/homes.json','catalogs/markets.json','catalogs/jobs.json','catalogs/biznames.json','catalogs/employees.json'];
  const [d,c,h,m,j,bz,emp] = await Promise.all(files.map(p=>fetch(p).then(r=>r.json())));
  catalogs={degrees:d,cars:c,homes:h,markets:m,jobs:j,biznames:bz,employees:emp};
  renderHome(); wireNav();
}

function navigate(v){ document.querySelectorAll('#bottomnav button').forEach(b=>b.classList.remove('active')); const btn=document.querySelector(`#bottomnav button[data-view="${v}"]`); if(btn) btn.classList.add('active'); const map={home:renderHome,career:renderCareer,education:renderEducation,business:renderBusiness,assets:renderAssets,market:renderMarket,health:renderHealth,relationships:renderRelationships,settings:renderSettings}; (map[v]||renderHome)(); }
function wireNav(){ document.querySelectorAll('#bottomnav button').forEach(b=>b.onclick=()=>navigate(b.dataset.view)); }
document.getElementById('ageBtn').onclick=()=>ageUp();

function annualUpkeep(){
  // Education
  if(state.education.enrolled && state.education.yearsRemaining>0){
    const deg=catalogs.degrees.find(d=>d.id===state.education.level);
    if(deg){
      if(!state.education.scholarship) state.debt += deg.tuitionPerYear;
      state.smarts = clamp(state.smarts + rnd(2,4),0,100);
      state.education.yearsRemaining--;
      if(state.education.yearsRemaining<=0){ state.education.enrolled=false; state.traits.add('Graduate'); toast('Graduated! 🎓'); logActivity('Graduated '+deg.name); }
    }
  }
  // Companies finances
  state.companies = state.companies.filter(co=>{
    const payroll = (co.employees||[]).reduce((s,e)=>s+(e.salary||0),0);
    const contractRevenue = (co.contracts||[]).reduce((s,k)=>s+(k.revenuePerYear||0),0);
    const salesCount = (co.employees||[]).filter(e=>e.role==='Sales Rep').length;
    const wonNew = Math.random() < (salesCount*0.05) ? Math.round(10000 + Math.random()*40000) : 0;
    if(wonNew){ co.contracts.push({id:crypto.randomUUID(), name:'Auto Win '+(1+Math.floor(Math.random()*999)), capacity:5, revenuePerYear:wonNew, years:2}); }
    const opex = (co.opex||0) + (co.facility||1)*5000;
    const revenue = contractRevenue;
    const expenses = payroll + opex;
    co.lastRevenue = revenue;
    co.lastProfit = revenue - expenses;
    co.cash = (co.cash||0) + (co.lastProfit||0);
    co.contracts = (co.contracts||[]).map(k=>({...k, years: k.years-1})).filter(k=>k.years>0);
    if(co.cash < 0){
      logActivity(co.name+' went bankrupt');
      return false;
    }
    return true;
  });
}

function ageUp(){
  if(state.childhood){
    state.age++;
    state.gpa = clamp( (state.gpa*0.9) + (state.smarts/100)*0.4 + (state.sportSkill/100)*0.1 + rnd(-5,5)/100, 0, 4.0 );
    if(state.age>=18){ state.childhood=false; toast('Childhood over'); }
  } else {
    state.age++;
    if(state.career) state.money += Math.round(state.career.salary*(state.difficulty.incomeMult||1));
  }
  annualUpkeep();
  state.health = clamp(state.health - rnd(0,2), 0, 100);
  save(); renderHome();
}

function pills(){ return `<div class="pills">
  <div class="pill"><span>Age</span><strong>${state.age}</strong></div>
  <div class="pill"><span>Money</span><strong>$${state.money}</strong></div>
  <div class="pill"><span>Debt</span><strong>$${state.debt}</strong></div>
  <div class="pill"><span>Health</span><strong>${state.health}</strong></div>
  <div class="pill"><span>GPA</span><strong>${state.gpa.toFixed(2)}</strong></div>
  <div class="pill"><span>Sports</span><strong>${state.sportSkill}</strong></div>
</div>`; }

function renderHome(){
  const storyCard = state.age===0 ? `<div class="card"><h1>Your Birth</h1><p>${state.birthStory}</p><p class="muted">Tap +Age to grow.</p></div>` : '';
  screen.innerHTML = `${storyCard} ${pills()}
  <div class="card"><h2>Activity</h2><ul class="list" id="activityList"></ul></div>
  <div class="card"><h2>Shortcuts</h2><div class="grid3">
    <button class="secondary" onclick="navigate('education')">Study / Sports</button>
    <button class="secondary" onclick="navigate('career')">Find Jobs</button>
    <button class="secondary" onclick="navigate('business')">Manage Company</button>
  </div></div>`;
  const act=state.activity||[]; const listEl=document.getElementById('activityList');
  listEl.innerHTML = act.length? act.slice(0,12).map(a=>`<li><div>${new Date(a.t).toLocaleDateString()}</div><div>${a.msg}</div></li>`).join('') : '<p class="muted">No recent events.</p>';
  ensureThemeButton();
}

function renderEducation(){
  const degOptions = catalogs.degrees.map(d=>`<option value="${d.id}">${d.name} — $${d.tuitionPerYear}/yr • ${d.years}y</option>`).join('');
  screen.innerHTML = `<div class="card"><h1>School</h1><p>Improve GPA & sports; earn scholarships; enroll in university/trade school.</p></div>${pills()}
  <div class="card"><h2>Childhood</h2><div class="grid3">
    <button class="yellow" id="classroom">Classroom</button>
    <button class="yellow" id="study">Study</button>
    <button class="yellow" id="clubs">Clubs</button>
    <button class="yellow" id="practice">Sports Practice</button>
    <button class="yellow" id="game">Sports Game</button>
    <button class="secondary" id="tutor">Hire Tutor ($100)</button>
  </div></div>
  <div class="card"><h2>University</h2><div class="row"><select id="degSel">${degOptions}</select><button id="enroll">Enroll</button></div></div>
  <div class="row"><button class="secondary" onclick="navigate('home')">Back</button></div>`;
  document.getElementById('classroom').onclick=()=>{ state.smarts=clamp(state.smarts+2,0,100); logActivity('Classroom'); toast('Classroom +smarts'); save(); navigate('home'); };
  document.getElementById('study').onclick=()=>{ state.smarts=clamp(state.smarts+3,0,100); state.gpa=clamp(state.gpa+0.05,0,4.0); logActivity('Studied'); toast('Studied'); save(); navigate('home'); };
  document.getElementById('clubs').onclick=()=>{ state.happiness=clamp(state.happiness+2,0,100); logActivity('Clubs'); toast('Clubs'); save(); navigate('home'); };
  document.getElementById('practice').onclick=()=>{ state.sportSkill=clamp(state.sportSkill+3,0,100); logActivity('Practice'); toast('Practice'); save(); navigate('home'); };
  document.getElementById('game').onclick=()=>{ if(rnd(1,100)<= (40 + Math.floor(state.sportSkill/2))){ state.fame=clamp((state.fame||0)+1,0,100); toast('You won!'); logActivity('Won sports game'); } else { toast('Lost the game'); logActivity('Lost sports game'); } save(); navigate('home'); };
  document.getElementById('tutor').onclick=()=>{ if(state.money<100) return toast('Need $100'); state.money-=100; state.gpa=clamp(state.gpa+0.15,0,4.0); logActivity('Tutor +GPA'); toast('Tutor'); save(); navigate('home'); };
  document.getElementById('enroll').onclick=()=>{ const id=document.getElementById('degSel').value; const d=catalogs.degrees.find(x=>x.id===id); if(!d) return; state.education={level:d.id,enrolled:true,yearsRemaining:d.years,school:d.school||'University',scholarship:(state.gpa>=3.5)}; logActivity('Enrolled '+d.name); toast('Enrolled'); save(); navigate('home'); };
}

function renderCareer(){
  const options = catalogs.jobs.map(j=>`<option value="${j.id}">${j.title} — $${j.salary}/yr</option>`).join('');
  screen.innerHTML = `<div class="card"><h1>Jobs</h1></div>${pills()}
  <div class="card"><h2>${state.career? 'Your Job' : 'Find a Job'}</h2>
    ${state.career? `<div class="grid2">
      <div class="pill"><span>Title</span><strong>${state.career.title}</strong></div>
      <div class="pill"><span>Salary</span><strong>$${state.career.salary}</strong></div>
      <div class="pill"><span>Hours</span><strong>${state.career.hours||40}/wk</strong></div>
      <div class="pill"><span>Perf</span><strong>${state.career.performance??50}</strong></div>
    </div>
    <div class="row"><button id="raise">Request Raise</button><button id="promote" class="secondary">Seek Promotion</button><button id="quit" class="secondary">Quit</button></div>`
    : `<div class="row"><select id="jobSel">${options}</select><input id="jobHours" type="number" value="40" placeholder="Hours/wk"><button id="apply">Apply</button></div>`}
  </div>
  <div class="row"><button class="secondary" onclick="navigate('home')">Back</button></div>`;
  if(!state.career){
    document.getElementById('apply').onclick=()=>{ const id=document.getElementById('jobSel').value; const j=catalogs.jobs.find(x=>x.id===id); if(!j) return; state.career={id:j.id,title:j.title,salary:j.salary,hours:parseInt(document.getElementById('jobHours').value||'40',10),performance:50,ladder:j.ladder||[],level:0}; logActivity('Hired as '+j.title); toast('Hired'); save(); navigate('home'); };
  } else {
    document.getElementById('quit').onclick=()=>{ state.career=null; logActivity('Quit job'); toast('Quit'); save(); navigate('home'); };
    document.getElementById('raise').onclick=()=>{ if(rnd(1,100)<=40){ state.career.salary=Math.round(state.career.salary*1.07); logActivity('Raise to $'+state.career.salary); toast('Raise'); } else toast('Denied'); save(); renderCareer(); };
    document.getElementById('promote').onclick=()=>{ if((state.career.performance||0)>=70 && state.career.ladder && state.career.level<state.career.ladder.length-1){ state.career.level++; const rung=state.career.ladder[state.career.level]; state.career.title=rung.title; state.career.salary=rung.salary; state.career.performance=40; logActivity('Promoted to '+state.career.title); toast('Promoted'); } else toast('Not ready'); save(); renderCareer(); };
  }
}

function renderBusiness(){
  const marketOpts = catalogs.markets.map(m=>`<option value="${m.id}">${m.name} — $${m.annualSize}/yr</option>`).join('');
  const cos = state.companies.map((co,i)=>`<li><div>${co.name}<span style="color:#888"> (${marketName(co.marketId)})</span></div><div>Cash $${co.cash||0} • Profit $${co.lastProfit??0} <button data-manage="${i}" class="secondary">Manage</button></div></li>`).join('') || '<p class="muted">No companies yet.</p>';
  screen.innerHTML = `<div class="card"><h1>Business</h1></div>${pills()}
  <div class="card"><h2>Your Companies</h2><ul class="list">${cos}</ul>
    <div class="row"><input id="coName" placeholder="Company name"><select id="marketSel">${marketOpts}</select><button id="createCo">Create</button></div>
  </div>
  <div class="row"><button class="secondary" onclick="navigate('home')">Back</button></div>`;
  document.getElementById('createCo').onclick=()=>{ const name=document.getElementById('coName').value.trim()||choice(catalogs.biznames); const m=document.getElementById('marketSel').value; state.companies.push({id:crypto.randomUUID(),name,marketId:m,facility:1,capacity:50,opex:20000,cash:50000,employees:[],contracts:[],quality:50,satisfaction:50,lastRevenue:0,lastProfit:0}); logActivity('Started company: '+name); toast('Company created'); save(); renderBusiness(); };
  screen.querySelectorAll('[data-manage]').forEach(btn=>btn.onclick=()=>renderCompany(parseInt(btn.dataset.manage,10)));
}

function renderCompany(idx){
  const co=state.companies[idx];
  const roles = catalogs.employees.map(e=>`<option value="${e.id}">${e.title} (base $${e.baseSalary})</option>`).join('');
  const staff = (co.employees||[]).map((e,i)=>`<li><div>${e.role}</div><div>$${e.salary} <button data-pay="${i}" class="secondary">Pay↑</button> <button data-paydn="${i}" class="secondary">Pay↓</button> <button data-fire="${i}" class="secondary">Fire</button></div></li>`).join('') || '<p class="muted">No employees yet.</p>';
  const usedCap = (co.contracts||[]).reduce((s,k)=>s+k.capacity,0);
  const freeCap = Math.max(0,(co.capacity||0)-usedCap);
  const contracts = (co.contracts||[]).map((k,i)=>`<li><div>${k.name}</div><div>Cap ${k.capacity} • $${k.revenuePerYear}/yr • ${k.years}y <button data-drop="${i}" class="secondary">Drop</button></div></li>`).join('') || '<p class="muted">No contracts.</p>';
  screen.innerHTML = `<div class="card"><h1>${co.name}</h1></div>
  <div class="grid2">
    <div class="pill"><span>Market</span><strong>${marketName(co.marketId)}</strong></div>
    <div class="pill"><span>Facility</span><strong>Lv ${co.facility}</strong></div>
    <div class="pill"><span>Capacity</span><strong>${usedCap}/${co.capacity} (free ${freeCap})</strong></div>
    <div class="pill"><span>Cash</span><strong>$${co.cash||0}</strong></div>
    <div class="pill"><span>Revenue (yr)</span><strong>$${co.lastRevenue||0}</strong></div>
    <div class="pill"><span>Profit (yr)</span><strong>$${co.lastProfit||0}</strong></div>
  </div>
  <div class="card"><h2>Staff</h2>
    <ul class="list">${staff}</ul>
    <div class="row"><select id="roleSel">${roles}</select><input id="salaryInp" type="number" placeholder="Salary" value="70000"><button id="hire">Hire</button></div>
  </div>
  <div class="card"><h2>Contracts</h2>
    <ul class="list" id="clist">${contracts}</ul>
    <div class="row"><button id="findContracts" class="secondary">Find Contracts</button></div>
  </div>
  <div class="card"><h2>Operations</h2>
    <div class="row"><button id="upgrade" class="yellow">Upgrade Facility ($25k)</button><button id="inject" class="secondary">Inject $10k</button><button id="dividend" class="secondary">Withdraw $10k</button></div>
  </div>
  <div class="row"><button class="secondary" onclick="renderBusiness()">Back</button></div>`;
  document.getElementById('hire').onclick=()=>{ const roleId=document.getElementById('roleSel').value; const role=catalogs.employees.find(e=>e.id===roleId); if(!role) return; const sal=parseInt(document.getElementById('salaryInp').value||role.baseSalary,10); if(isNaN(sal)||sal<20000) return toast('Invalid salary'); co.employees.push({id:crypto.randomUUID(),role:role.title,salary:sal}); co.capacity += (role.capacityBoost||0); co.quality = (co.quality||50) + (role.qualityBoost||0); logActivity('Hired '+role.title+' at '+co.name); toast('Hired'); save(); renderCompany(idx); };
  document.querySelectorAll('[data-fire]').forEach(b=>b.onclick=()=>{ const i=parseInt(b.dataset.fire,10); const e=co.employees[i]; co.employees.splice(i,1); logActivity('Fired '+(e?.role||'employee')+' at '+co.name); toast('Fired'); save(); renderCompany(idx); });
  document.querySelectorAll('[data-pay]').forEach(b=>b.onclick=()=>{ const i=parseInt(b.dataset.pay,10); co.employees[i].salary = Math.round((co.employees[i].salary||0)*1.05); toast('Pay +5%'); save(); renderCompany(idx); });
  document.querySelectorAll('[data-paydn]').forEach(b=>b.onclick=()=>{ const i=parseInt(b.dataset.paydn,10); co.employees[i].salary = Math.max(20000, Math.round((co.employees[i].salary||0)*0.95)); toast('Pay -5%'); save(); renderCompany(idx); });
  function genDeals(){ const avail = Array.from({length:4}).map(()=>{ const cap=rnd(5,30); const yrs=rnd(1,3); const rev=8000*cap + rnd(5000,20000); const name=marketName(co.marketId)+' Contract '+rnd(100,999); return {id:crypto.randomUUID(), name, capacity:cap, years:yrs, revenuePerYear:rev}; }); const el=document.getElementById('clist'); el.insertAdjacentHTML('beforeend', avail.map((k,i)=>`<li><div>${k.name}</div><div>Cap ${k.capacity} • $${k.revenuePerYear}/yr • ${k.years}y <button data-sign="${i}" class="secondary">Sign</button></div></li>`).join('')); el.querySelectorAll('[data-sign]').forEach((b,i)=>b.onclick=()=>{ const offer=avail[i]; const used=(co.contracts||[]).reduce((s,k)=>s+k.capacity,0); if(used + offer.capacity > co.capacity) return toast('Not enough capacity'); co.contracts.push(offer); logActivity('Signed '+offer.name); toast('Contract signed'); save(); renderCompany(idx); }); }
  document.getElementById('findContracts').onclick=genDeals;
  document.querySelectorAll('[data-drop]').forEach(b=>b.onclick=()=>{ const i=parseInt(b.dataset.drop,10); const k=co.contracts[i]; co.contracts.splice(i,1); logActivity('Dropped '+k.name); toast('Contract dropped'); save(); renderCompany(idx); });
  document.getElementById('upgrade').onclick=()=>{ if(co.cash<25000) return toast('Company needs $25k'); co.cash-=25000; co.facility++; co.capacity += 25; co.opex += 5000; logActivity('Upgraded facility at '+co.name); toast('Upgraded'); save(); renderCompany(idx); };
  document.getElementById('inject').onclick=()=>{ if(state.money<10000) return toast('You need $10k'); state.money-=10000; co.cash=(co.cash||0)+10000; logActivity('Injected $10k into '+co.name); toast('Injected'); save(); renderCompany(idx); };
  document.getElementById('dividend').onclick=()=>{ if((co.cash||0)<10000) return toast('Company needs cash'); co.cash-=10000; state.money+=10000; logActivity('Withdrew $10k from '+co.name); toast('Withdrawn'); save(); renderCompany(idx); };
}

function renderAssets(){ screen.innerHTML = `<div class="card"><h1>Assets</h1><p>Basic assets area (expand later).</p></div>${pills()}<div class="row"><button class="secondary" onclick="navigate('home')">Back</button></div>`; }
function renderMarket(){ screen.innerHTML = `<div class="card"><h1>Marketplace</h1><p>Buy/sell used goods in a later pass.</p></div>${pills()}<div class="row"><button class="secondary" onclick="navigate('home')">Back</button></div>`; }
function renderHealth(){ screen.innerHTML = `<div class="card"><h1>Health</h1><div class="grid3"><button class="yellow" onclick="state.physique=clamp((state.physique||30)+3,0,100); state.health=clamp(state.health+2,0,100); logActivity('Workout'); save(); navigate('home');">Workout</button><button class="secondary" onclick="state.stress=clamp((state.stress||0)-3,0,100); logActivity('Therapy'); save(); navigate('home');">Therapy</button></div></div>${pills()}<div class="row"><button class="secondary" onclick="navigate('home')">Back</button></div>`; }
function renderRelationships(){ const list=state.relationships.map(r=>`<li><div>${r.name}<span style="color:#888"> (${r.relation})</span></div><div>Affection ${r.affection}</div></li>`).join(''); screen.innerHTML = `<div class="card"><h1>Family</h1></div>${pills()}<div class="card"><h2>People</h2><ul class="list">${list}</ul><div class="row"><button class="yellow" onclick="state.children.push({id:crypto.randomUUID(),name:'Baby '+rnd(100,999),age:0}); logActivity('Had a child'); save(); navigate('home');">Have a child</button></div></div><div class="row"><button class="secondary" onclick="navigate('home')">Back</button></div>`; }
function renderSettings(){ screen.innerHTML = `<div class="card"><h1>Settings</h1></div>${pills()}<div class="card"><h2>Player</h2><div class="row"><input id="nameInp" value="${state.name}"><button id="saveName">Save</button><button id="themeBtn" class="secondary">Theme</button></div></div><div class="row"><button class="secondary" onclick="navigate('home')">Back</button></div>`; document.getElementById('saveName').onclick=()=>{ const v=document.getElementById('nameInp').value.trim(); if(!v) return; state.name=v; save(); toast('Saved'); }; document.getElementById('themeBtn').onclick=()=>{ const r=document.documentElement; const next=(r.getAttribute('data-theme')==='dark')?'light':'dark'; r.setAttribute('data-theme', next); state.uiTheme=next; save(); toast(next==='dark'?'Dark theme on':'Light theme on'); }; }
function ensureThemeButton(){ if(document.querySelector('.themeToggle')) return; const b=document.createElement('button'); b.className='themeToggle'; b.textContent='Theme'; b.onclick=()=>{ const r=document.documentElement; const next=(r.getAttribute('data-theme')==='dark')?'light':'dark'; r.setAttribute('data-theme', next); state.uiTheme=next; save(); toast(next==='dark'?'Dark theme on':'Light theme on'); }; document.body.appendChild(b); }
function marketName(id){const m=catalogs.markets.find(x=>x.id===id); return m?m.name:'Unknown';}

init();
