const states=['running','blocked','starved','down']
function initUI(){
 $('target').addEventListener('input',updatePace)
 $('assumptions').onclick=()=>{
   $('guide').querySelector('details').open=true
   $('guide').showModal()
 }
 $('example').selectedIndex=4
 $('help').onclick=()=>$('guide').showModal()
 $('plot').onchange=()=>{if(sim)render()}
 $('legend').innerHTML=states.map(s=>`<span class="${s}">${s}</span>`).join('')
 document.querySelectorAll('[data-view]').forEach(b=>b.onclick=()=>view(b.dataset.view))
 view('live')
 $('flow').onclick=e=>{
   const station=e.target.closest('[data-i]')
   if(!station||!sim)return
   const i=+station.dataset.i
   if(sim.m[i].state==='running'&&confirm('Stop M'+(i+1)+' '+stationName(i)+' for 60 simulated seconds?')){
     sim.fail(i,60);render()
   }
 }
 $('opt').addEventListener('click',e=>{
   if(['apply','tryChange'].includes(e.target.id))view('live')
 })
}
function view(id){
 for(const name of ['live','build','opt'])$(name).hidden=name!==id
 $('title').textContent={live:'Production line',build:'Line setup',opt:'Optimize line'}[id]
 document.querySelectorAll('#tabs button').forEach(b=>b.classList.toggle('active',b.dataset.view===id))
 if(id!=='live')stop()
}
function updateStatus(){
 $('flow').classList.toggle('play',!!timer)
 $('status').textContent=timer?'● Running':sim?.time?'Ⅱ Paused':'Ready'
}
function clearDisplay(){
 $('pace').textContent=''
 for(const id of ['error','metrics','flow','stats'])$(id).replaceChildren()
 updateStatus()
}
function art(i){
 const heads=[
 '<circle cx="59" cy="65" r="20" fill="#b6cbd2" stroke="#edf6f9" stroke-width="4" stroke-dasharray="4 2"/><circle cx="59" cy="65" r="6" fill="#426074"/>',
 '<path fill="#b2cad2" d="M28 50H43V57H74V50H89V78H74V70H43V78H28Z"/><path d="M43 53V74M74 53V74" stroke="#436175" stroke-width="4"/>',
 '<path fill="#dae5ec" d="M42 39H76V56H67V67H62V78H56V67H51V56H42Z"/>',
 '<path d="M46 40H72V59H46Z" fill="#adbec9"/><circle cx="59" cy="53" r="6" fill="#13374c"/><path fill="#63eed1" opacity=".65" d="M59 59L37 83H81Z"/>',
 '<path stroke="#92e6ee" stroke-width="3" stroke-dasharray="5 4" d="M38 48V80M52 48V80M66 48V80M80 48V80"/><path stroke="#c6d8dc" stroke-width="7" d="M31 44H87"/>'
 ]
 return `<svg viewBox="0 0 160 142" aria-hidden="true">
 <ellipse cx="80" cy="132" rx="77" ry="6" fill="#dce5e9"/>
 <path fill="#2a475b" d="M18 115H35V133H18ZM124 115H141V133H124ZM107 10H112V30H107Z"/>
 <rect x="103" y="2" width="13" height="13" rx="3" fill="var(--tone)" stroke="#345264"/>
 <path fill="#9eb5bf" stroke="#426174" d="M6 30L18 20H143L154 30V118L144 128H6Z"/>
 <rect x="6" y="29" width="138" height="98" rx="4" fill="#e2edf0" stroke="#476375" stroke-width="1.6"/>
 <path fill="#fff" d="M9 28L19 21H141L133 28Z"/>
 <path fill="#315268" d="M7 104H144V126H7Z"/>
 <rect x="15" y="36" width="88" height="62" rx="4" fill="#47687b"/>
 <rect x="20" y="40" width="78" height="53" rx="2" fill="#18394d"/>
 <path d="M22 41H47L24 85H22ZM53 41H62L36 92H27Z" fill="#fff" opacity=".08"/>
 <g class="tool head${rows[i].art%5}">${heads[rows[i].art%5]}</g>
 <g class="stock"><rect x="44" y="74" width="30" height="11" rx="2" fill="#ffbf61"/>
 <path d="M47 76H71" stroke="#ffe5aa" stroke-width="2"/></g>
 <rect x="25" y="94" width="68" height="3" rx="1" fill="#263c50"/>
 <rect class="cycle" x="25" y="94" width="68" height="3" rx="1" fill="#69f2d4"/>
 <path d="M23 88H95" stroke="#9ab3bc" stroke-width="7"/>
 <rect x="111" y="39" width="26" height="43" rx="3" fill="#304e60"/>
 <path stroke="#70ddca" stroke-width="10" d="M115 50H133"/>
 <path stroke="#c1d7e1" stroke-width="12" stroke-dasharray="3 3" d="M116 68H134"/>
 <circle cx="124" cy="91" r="5" fill="#f16c57" stroke="#e4bc52" stroke-width="2"/>
 <path stroke="#14b39c" stroke-width="5" d="M7 105H144"/>
 <path stroke="#75909f" stroke-width="9" stroke-dasharray="2 4" d="M18 117H54"/>
 <text x="132" y="122" font-family="Consolas" font-size="13" fill="white" text-anchor="end">M${i+1}</text></svg>`
}
function updatePace(){
 const target=$('target').valueAsNumber
 const diff=sim?.time?100*(sim.output*3600/sim.time/target-1):0
 $('pace').textContent=!(target>0)?'Enter a positive target':!sim?.time?'Run to compare with target':
   'Run average · '+(Math.abs(diff)<.05?'Within 0.05% of target':Math.abs(diff).toFixed(1)+'% '+(diff>0?'above':'below')+' target')
}
function render(){
 updatePace()
 updateStatus()
 const t=sim.time||1

 const name=safeName
 const clock=[Math.floor(t/3600),Math.floor(t/60)%60,Math.floor(sim.time)%60].map(n=>String(n).padStart(2,'0')).join(':')
 const metrics=[
 ['Avg. throughput',(sim.output*3600/t).toFixed(1),'parts/h','#dbf6ef','#008574','M3 19V5M3 19H22M6 15L11 10L15 13L21 6M16 6H21V11'],
 ['Finished',sim.output,'parts','#e5efff','#426acc','M3 7L12 2L21 7V17L12 22L3 17ZM3 7L12 12L21 7M12 12V22M8 5L17 10'],
 ['In process',sim.started-sim.output,'parts','#fff1d7','#b87519','M2 7L12 2L22 7L12 12ZM2 12L12 17L22 12M2 17L12 22L22 17'],
 ['Elapsed time',clock,'','#edeafe','#7359bf','M12 3A9 9 0 1 0 12.01 3M12 7V12L16 14']]
 $('metrics').innerHTML=metrics.map(([label,value,unit,bg,fg,d])=>`<div class="metric"><svg style="--bg:${bg};--fg:${fg}" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="${d}"/></svg><div>${label}<strong>${value} <small>${unit}</small></strong></div></div>`).join('')
 if(!$('flow').firstChild){
   $('flow').innerHTML='<div class="track">'+sim.m.map((m,i)=>`<button data-i="${i}" class="machine"><div class="stationName">${name(i)}</div>${art(i)}<span></span></button>`+(i<sim.q.length?'<div class="gap"><div class="boxes"></div><div class="belt"></div><output></output></div>':'')).join('')+'</div>'
 }
 document.querySelectorAll('.machine').forEach((el,i)=>{
   const m=sim.m[i]
   el.className='machine '+m.state
   el.querySelector('.cycle').setAttribute('width',m.duration?68*(1-m.left/m.duration):0)
   el.querySelector('span').textContent=m.state
   el.title=stationName(i)+' · '+m.cycle+' s cycle · '+(m.state==='running'?'Click to trigger a 60 s fault':m.state)
 })
 document.querySelectorAll('.gap').forEach((el,i)=>{
   paintQueue(el,sim.m[i+1].loaded,sim.q[i],sim.cap[i])
 })
 $('stats').innerHTML='<table><tr><th>Station<th>Time by state<th>Running<th>Avg. queue</tr>'+sim.m.map((m,i)=>{
   const bars=states.map(s=>`<i class="${s}" style="width:${100*m.totals[s]/t}%"></i>`).join('')
   const detail=states.map(s=>s+' '+(100*m.totals[s]/t).toFixed(1)+'%').join(' · ')
   return `<tr><td>M${i+1} ${name(i)}<td style="width:42%;min-width:100px"><div class="bar" title="${detail}" aria-label="${detail}">${bars}</div><td>${(100*m.totals.running/t).toFixed(1)}%<td>${i<sim.area.length?(sim.area[i]/t).toFixed(2):'—'}</tr>`
 }).join('')+'</table>'
 drawTrends(trends.samples,$('charts'),$('window'))
}

// A serial line preserves order. The downstream load counter identifies the
// queue head even when a departure and arrival leave occupancy unchanged.
function paintQueue(gap,loaded,count,cap){
 const lane=gap.firstChild
 const previous=gap.snapshot
 const end=loaded+count
 if(previous&&previous.end===end&&previous.loaded===loaded)return
 gap.snapshot={loaded,end}
 const limit=5
 const stride=Math.min(22,100/Math.max(1,Math.min(limit,cap)))
 const animate=timer&&previous&&!matchMedia('(prefers-reduced-motion: reduce)').matches
 const duration=Math.min(800,Math.max(150,850*sim.m[+gap.previousElementSibling.dataset.i].cycle/+$('speed').value))
 const old=new Map([...lane.children].map(node=>[+node.dataset.id,node]))
 const width=lane.clientWidth
 const position=id=>width*(1-(id-loaded-.5)*stride/100)
 function move(node,from,to,exit){
   node.style.left=exit?'115%':(100-(+node.dataset.id-loaded-.5)*stride)+'%'
   if(!animate||from===to){if(exit)node.remove();return}
   const motion=node.animate([{transform:'translateX('+(from-to)+'px)'},{transform:'translateX(0)'}],
     {duration,easing:'cubic-bezier(.25,.1,.3,1)'})
   if(exit)motion.onfinish=()=>node.remove()
 }
 // Bound the number of sprites even when a fast tick covers many cycles.
 const start=animate?Math.max(previous.loaded,loaded-limit):loaded
 for(let id=start;id<Math.min(end,loaded+limit);id++){
   let node=old.get(id)
   const exiting=id<loaded
   if(!node){
     node=document.createElement('i')
     node.dataset.id=id
     node.style.width='min(19px,'+(stride*.88)+'%)'
     lane.append(node)
   }
   old.delete(id)
   const from=previous&&id<previous.end?
     Math.max(-width*.15,width*(1-(id-previous.loaded-.5)*stride/100)):-width*(.15+Math.max(0,id-(previous?.end??id))*.2)
   const to=exiting?width*1.15:position(id)
   if(!animate||from!==to||exiting)move(node,from,to,exiting)
 }
 for(const node of old.values())node.remove()
 gap.lastChild.textContent=cap?count+' / '+cap:'Direct'
 gap.classList.toggle('full',cap>0&&count===cap)
 gap.style.setProperty('--fill',(cap?100*count/cap:0)+'%')
 if(animate)gap.querySelector('.belt').animate([{backgroundPosition:'0px center'},{backgroundPosition:'48px center'}],duration)
}

// Reuse the report column titles when rows stack on small screens.
function labelReport(container){
 const table=container.querySelector('table')
 if(!table)return
 const [head,...rows]=table.rows
 for(const row of rows)for(const cell of row.cells){
   if(cell.cellIndex)cell.dataset.label=head.cells[cell.cellIndex].textContent
 }
}

