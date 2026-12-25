const states=['running','blocked','starved','down']
function initUI(){
 $('target').addEventListener('input',()=>{ if(sim)render();else updatePace() })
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
 $('title').textContent={live:'BufferLab',build:'Line setup',opt:'Optimize line'}[id]
 $('subtitle').textContent={live:'Simulate production lines and size buffers.',build:'Set the sequence, timing and storage.',opt:'Compare capacity and recovery options.'}[id]
 document.querySelectorAll('#tabs button').forEach(b=>{
   b.classList.toggle('active',b.dataset.view===id)
   if(b.dataset.view===id)b.setAttribute('aria-current','page')
   else b.removeAttribute('aria-current')
 })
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
 const tool=rows[i].art
 const heads=[
 '<circle cx="59" cy="65" r="19" fill="#eee" stroke-dasharray="4 2" stroke-width="3"/><circle cx="59" cy="65" r="5"/><path d="M59 49v9M43 65h9M59 72v9M66 65h9"/>',
 '<path fill="#ccc" d="M23 53h16v7h40v-7h15v24H79v-7H39v7H23Z"/><path d="M39 55v19m40-19v19M45 60v10m28-10v10"/>',
 '<path d="M42 38h34v17h-8v10h-6v12h-6V65h-6V55h-8Z" fill="#ddd"/><path d="M42 55h34M50 60h18M56 71l6-4m-6 9 6-4"/>',
 '<rect x="46" y="39" width="26" height="19" fill="#eee"/><circle cx="59" cy="50" r="5"/><path d="M56 58L38 80M62 58l18 22M59 58v22" stroke-dasharray="3 3"/>',
 '<path d="M38 49v31m14-31v31m14-31v31m14-31v31" stroke-dasharray="5 4"/><path fill="#eee" d="M30 40h58v8H30Z"/>',
 '<path d="M39 40h40v10H39zM55 50h8v7h-8z" fill="#ccc"/><path d="M59 57v16" stroke-dasharray="4 2"/>',
 '<circle cx="36" cy="54" r="10"/><circle cx="36" cy="54" r="4"/><path d="M26 54v18h24" fill="none"/><rect x="74" y="60" width="14" height="18" fill="#ccc"/>',
 '<path d="M34 47h50v9H34zM40 56v9m19-9v9m19-9v9" fill="#ddd"/>',
 '<path d="M41 43h36v13H41zM46 56v15h6m20-15v15h-6" fill="none" stroke-width="3"/>',
 '<path d="M26 78V49h12v29zm54 0V49h12v29zM38 58h42v8H38z" fill="#ddd"/><path d="M59 43v32m-8-28h16"/>'
 ]
 const stock=tool===5||tool===6?
   '<path d="M55 58h8v6l5 5v15H50V69l5-5z"/><path d="M51 73h16v8H51z" fill="#888"/>':
   tool===7?'<path d="M36 65h46v19H36z" fill="url(#hatch)"/><path d="M36 65l-8-7m54 7 8-7"/>':
   '<rect x="44" y="76" width="30" height="9" fill="#484846"/>'
 return `<svg viewBox="0 0 160 142" aria-hidden="true" fill="var(--paper)" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round">
 <path d="M3 134h151" stroke="#aaa" stroke-width="1"/>
 <path d="M17 123v10h16v-10m81 0v10h16v-10M107 12v10" stroke-width="3"/>
 <rect x="101" y="2" width="12" height="14" rx="2" fill="var(--tone)"/>
 <path d="M7 30L22 20h131L139 30Z"/>
 <path d="M139 30l14-10v96l-14 10z" fill="url(#hatch)"/>
 <rect x="7" y="30" width="132" height="96" rx="1"/>
 <rect x="16" y="37" width="85" height="60" rx="2"/>
 <path d="M20 40v53h77V40" fill="#f2f2ef" stroke-width="1"/>
 <g class="tool head${tool}">${heads[tool]}</g>
 <g class="stock">${stock}</g>
 <path d="M21 85h75v5H21z" fill="#ccc"/>
 <rect x="16" y="100" width="85" height="3" fill="#d6d6d4" stroke="none"/>
 <rect class="cycle" x="16" y="100" width="0" height="3" fill="currentColor" stroke="none"/>
 <rect x="108" y="38" width="24" height="40" rx="1"/>
 <path d="M112 43h16v10h-16z" fill="#222"/>
 <path stroke-width="3" stroke-dasharray="3 3" d="M113 60h16m-16 6h16m-16 6h16"/>
 <circle cx="120" cy="90" r="5" fill="#ddd"/>
 <path d="M7 108h132M15 114h32m-32 5h32"/>
 <text x="130" y="122" font-family="Consolas, monospace" font-size="13" stroke="none" fill="currentColor" text-anchor="end">M${i+1}</text></svg>`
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
 ['Avg. throughput',(sim.output*3600/t).toFixed(1),'parts/h','M3 19V5M3 19H22M6 15L11 10L15 13L21 6M16 6H21V11'],
 ['Finished',sim.output,'parts','M3 7L12 2L21 7V17L12 22L3 17ZM3 7L12 12L21 7M12 12V22M8 5L17 10'],
 ['In process',sim.started-sim.output,'parts','M2 7L12 2L22 7L12 12ZM2 12L12 17L22 12M2 17L12 22L22 17'],
 ['Elapsed time',clock,'','M12 3A9 9 0 1 0 12.01 3M12 7V12L16 14']]
 $('metrics').innerHTML=metrics.map(([label,value,unit,d])=>`<div class="metric"><svg aria-hidden="true" viewBox="0 0 24 24"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linejoin="round" d="${d}"/></svg><div>${label}<strong>${value} <small>${unit}</small></strong></div></div>`).join('')
 if(!$('flow').firstChild){
   $('flow').innerHTML='<div class="track">'+sim.m.map((m,i)=>`<button data-i="${i}" class="machine"><div class="stationName">${name(i)}</div>${art(i)}<span></span></button>`+(i<sim.q.length?'<div class="gap"><div class="boxes"></div><div class="belt"></div><output></output></div>':'')).join('')+'</div>'
 }
 document.querySelectorAll('.machine').forEach((el,i)=>{
   const m=sim.m[i]
   el.className='machine '+m.state
   el.querySelector('.cycle').setAttribute('width',m.duration?85*(1-m.left/m.duration):0)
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
 drawTrends(trends.samples,$('charts'),$('window'),$('target').valueAsNumber)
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
 const position=id=>width*(1-(id-loaded+.5)*stride/100)
 function move(node,from,to,exit){
   node.style.left=exit?'115%':(100-(+node.dataset.id-loaded+.5)*stride)+'%'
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
     Math.max(-width*.15,width*(1-(id-previous.loaded+.5)*stride/100)):-width*(.15+Math.max(0,id-(previous?.end??id))*.2)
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
