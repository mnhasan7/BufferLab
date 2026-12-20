function compareGains({machines,current,seed,cut,extra},Engine=Line){
  if(!(cut>0&&cut<100)||!Number.isSafeInteger(extra)||extra<1)
    throw Error('Use a cycle reduction between 0 and 100% and a positive whole number of slots.')
  function shifts(stations,cap){
    return Array.from({length:10},(_,i)=>
      new Engine(stations,cap,(seed>>>0)+i).advance(28800).output/8)
  }
  const mean=a=>a.reduce((s,v)=>s+v,0)/a.length
  const base=shifts(machines,current)
  const baseline=mean(base)
  const tests=[]
  function record(type,i,from,to,rates){
    const delta=rates.map((r,j)=>r-base[j])
    const gain=mean(delta)
    const se=Math.sqrt(delta.reduce((s,d)=>s+(d-gain)**2,0)/90)
    tests.push({type,i,from,to,rate:mean(rates),gain,wins:delta.filter(d=>d>0).length,
      clear:gain>2*se})
  }
  machines.forEach((m,i)=>{
    const cycle=m.cycle*(1-cut/100)
    if(cycle<0.001)throw Error('A reduced cycle would fall below 0.001 s. Try a smaller reduction.')
    const changed=machines.slice()
    changed[i]={...m,cycle}
    record('cycle',i,m.cycle,cycle,shifts(changed,current))
  })
  current.forEach((size,i)=>{
    const cap=current.slice()
    cap[i]+=extra
    record('buffer',i,size,cap[i],shifts(machines,cap))
  })
  return {baseline,tests:tests.sort((a,b)=>b.gain-a.gain)}
}
if(typeof module!=='undefined') module.exports=compareGains

let studyWorker
function clearStudy(){
  studyWorker?.terminate()
  studyWorker=null
  $('compare').disabled=false
  $('abortStudy').hidden=true
  $('study').replaceChildren()
}

function showStudy({baseline,tests}){
  clearStudy()
  const fmt=n=>Number(n.toFixed(4))
  const signed=n=>(n>0?'+':'')+fmt(n)
  const label=r=>r.type==='cycle'?
    `${stationLabel(r.i)} cycle · ${fmt(r.from)} → ${fmt(r.to)} s`:
    `${stationLabel(r.i)} → ${stationLabel(r.i+1)} · ${r.from} → ${r.to} slots`
  const gain=r=>signed(r.gain)+' parts/h'+(baseline?' ('+signed(100*r.gain/baseline)+'%)':'')
  const best=tests.find(r=>r.clear)
  const machines=tests.filter(r=>r.type==='cycle'&&r.clear)
  const leaders=machines.filter(r=>r.gain===machines[0].gain)
  const buffer=tests.find(r=>r.type==='buffer')
  const diagnosis=leaders.length?
    'Likely cycle bottleneck'+(leaders.length>1?'s':'')+' · '+leaders.map(r=>stationLabel(r.i)).join(', '):
    'No clear single-machine cycle bottleneck'
  $('study').innerHTML=`
    <h3>${diagnosis}</h3>
    <p>Baseline <b>${fmt(baseline)} parts/h</b> · Target ${$('target').valueAsNumber} parts/h</p>
    ${best?`<b>Try ${label(best)}</b> · ${gain(best)} · ${best.rate>=$('target').valueAsNumber?'Meets target on average':'Still below target on average'}`:
      'No clear gain. Check for equally paced stations or downtime before increasing storage.'}
    <p>Best cycle trial · ${label(tests.find(r=>r.type==='cycle'))} · ${gain(tests.find(r=>r.type==='cycle'))}<br>
    Best buffer trial · ${label(buffer)} · ${gain(buffer)}</p>
    <table><tr><th>Single change<th>Parts/h<th>Gain (parts/h)<th>Gain (%)<th>Shifts improved<th>Signal</tr>
    ${tests.map(r=>`<tr><td>${label(r)}<td>${fmt(r.rate)}<td>${signed(r.gain)}<td>${baseline?signed(100*r.gain/baseline):'—'}<td>${r.wins}/10<td>${r.clear?'<b>Clear gain</b>':'No clear gain'}</tr>`).join('')}</table>
    <p>Each shift lasts eight hours. A clear gain exceeds twice the standard error of the paired differences. This screening rule compares each change to baseline. Close rankings can reverse with another seed. Costs and combined changes are excluded.</p>
    ${best?'<button id="tryChange">Apply suggested change and reset run</button>':''}`
  labelReport($('study'))
  if(best)$('tryChange').onclick=()=>{
    rows[best.i][best.type==='cycle'?0:4]=best.to
    configure()
  }
}

function setupStudy(){
  $('cut').oninput=$('extra').oninput=$('abortStudy').onclick=clearStudy
  $('target').addEventListener('input',clearStudy)
  $('compare').onclick=()=>{
    clearStudy()
    const fail=msg=>{clearStudy();$('study').textContent=msg}
    if(!sim||!($('target').valueAsNumber>0))return fail('Check station settings, seed and target.')
    const source=`${Line.toString()}
      ${compareGains.toString()}
      onmessage=e=>{
        try{postMessage(compareGains(e.data))}
        catch(error){postMessage({error:error.message})}
      }`
    const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
    try{
      studyWorker=new Worker(url)
      $('compare').disabled=true
      $('abortStudy').hidden=false
      $('study').textContent='Comparing eight-hour shifts…'
      studyWorker.onmessage=({data})=>data.error?fail(data.error):showStudy(data)
      studyWorker.onerror=e=>fail(e.message||'Unable to start analysis.')
      studyWorker.postMessage({machines:sim.m,current:sim.cap,seed:$('seed').valueAsNumber,
        cut:$('cut').valueAsNumber,extra:$('extra').valueAsNumber})
    }catch(e){fail(e.message)}
    finally{URL.revokeObjectURL(url)}
  }
}


