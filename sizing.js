let worker
function clearSizing(){
  worker?.terminate()
  worker=null
  $('solve').disabled=false
  $('cancel').hidden=$('apply').hidden=true
  $('answer').replaceChildren()
}

function showSizing({baseline,result,success,count,target}){
  clearSizing()
  const rate=x=>Number(x.toFixed(4))
  const check=result.check
  const title=success?'Average target supported in simulation':check.mean<target?'Below target on average':'Average close to target · uncertain'
  $('answer').innerHTML=`
    <h3>${title}</h3>
    <p class="summary"><strong>${check.hits} / ${check.n} shifts</strong> reached ${target} parts/h.
    Tested average <b>${rate(check.mean)} parts/h</b> · Approximate range for the mean ${rate(check.lower)}–${rate(check.upper)}.</p>
    <table><tr><th>Storage location<th>Current slots<th>Tested slots</tr>
    ${result.cap.map((n,i)=>`<tr><td>${stationLabel(i)} → ${stationLabel(i+1)}<td>${baseline.cap[i]}<td><b>${n}</b></tr>`).join('')}
    <tr><th>Total slots<td>${baseline.total}<td>${result.total}</tr>
    <tr><th>Check average (parts/h)<td>${rate(baseline.check.mean)}<td>${rate(check.mean)}</tr>
    <tr><th>Shifts meeting target<td>${baseline.check.hits}/100<td>${check.hits}/100</tr></table>
    <details><summary>How reliable is this estimate?</summary><p>${count} layouts screened. The current and selected layouts were then checked on the same 100 fresh eight-hour shifts. Individual tested shifts ranged from ${check.min} to ${check.max} parts/h. The range for the mean uses ±2 standard errors. Its lower end must reach the target to enable Apply. Shift counts describe this sample only.</p></details>
    ${success?'':'<p>Review slow cycles and downtime, raise the slot limit or try a lower target.</p>'}`
  labelReport($('answer'))
  $('apply').hidden=!success
  $('apply').onclick=()=>{
    result.cap.forEach((n,i)=>rows[i][4]=n)
    configure()
  }
}

function setupSizing(){
  $('cancel').onclick=$('target').oninput=$('limit').oninput=clearSizing
  $('solve').onclick=()=>{
    clearSizing()
    const fail=message=>{clearSizing();$('answer').textContent=message}
    if(!sim)return fail('Correct the station settings and seed first.')
    const request={machines:sim.m,current:sim.cap,seed:$('seed').valueAsNumber,
      target:$('target').valueAsNumber,limit:$('limit').valueAsNumber}
    // A self-contained worker lets index.html run directly from disk.
    const source=`${Line.toString()}
      ${optimize.toString()}
      onmessage=e=>{
        try{postMessage({report:optimize(e.data,n=>postMessage({n}))})}
        catch(error){postMessage({error:error.message})}
      }`
    const url=URL.createObjectURL(new Blob([source],{type:'text/javascript'}))
    try{
      worker=new Worker(url)
      $('solve').disabled=true
      $('cancel').hidden=false
      $('answer').textContent='Simulating shifts…'
      worker.onerror=e=>fail(e.message||'Unable to start the simulation worker.')
      worker.onmessage=({data})=>{
        if(data.error)return fail(data.error)
        if(data.report)return showSizing(data.report)
        $('answer').textContent=data.n+' layouts tested…'
      }
      worker.postMessage(request)
    }catch(e){fail(e.message)}
    finally{URL.revokeObjectURL(url)}
  }
}


