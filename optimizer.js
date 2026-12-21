function optimize({machines, current, seed, limit, target}, progress=()=>{}, Engine=Line){
  if(!Number.isSafeInteger(limit)||limit<0||!Number.isFinite(target)||target<=0)
    throw Error('Enter a positive target and a nonnegative whole-number buffer limit.')
  const sum=a=>a.reduce((x,y)=>x+y,0)
  const cache=new Map()
  function trials(cap,start,count){
    return Array.from({length:count},(_,i)=>
      new Engine(machines,cap,(seed>>>0)+start+i).advance(28800).output/8)
  }
  function evaluate(cap){
    const key=cap.join(',')
    if(!cache.has(key)){
      const mean=sum(trials(cap,0,12))/12
      cache.set(key,{cap:[...cap],mean,total:sum(cap)})
      progress(cache.size)
    }
    return cache.get(key)
  }
  const uniform=n=>evaluate(current.map(()=>n))
  const baseline=evaluate(current)
  const zero=uniform(0)
  const allowed=r=>r.cap.every(x=>x<=limit)
  const meets=r=>r.mean>=target
  const smallest=(a,b)=>a.total-b.total||b.mean-a.mean
  // Start with equal capacities, then trim individual gaps in both orders.
  if(!meets(zero)){
    let lo=0,hi=limit
    uniform(hi)
    while(hi-lo>1){
      const mid=lo+Math.floor((hi-lo)/2)
      if(meets(uniform(mid))) hi=mid
      else lo=mid
    }
    const start=[...cache.values()].filter(r=>allowed(r)&&meets(r)).sort(smallest)[0]
    if(start){
      for(const order of [Object.keys(current),Object.keys(current).reverse()]){
        let best=start
        for(const i of order){
          let low=-1,high=best.cap[i]
          while(high-low>1){
            const cap=[...best.cap]
            cap[i]=low+Math.floor((high-low)/2)
            const result=evaluate(cap)
            if(meets(result)){best=result;high=cap[i]}
            else low=cap[i]
          }
        }
      }
    }
  }
  function summary(r,start,n){
    const rates=trials(r.cap,start,n)
    const mean=sum(rates)/n
    const se=Math.sqrt(sum(rates.map(x=>(x-mean)**2))/(n*(n-1)))
    return {mean,lower:mean-2*se,upper:mean+2*se,hits:rates.filter(x=>x>=target).length,
      min:Math.min(...rates),max:Math.max(...rates),n}
  }
  const options=[...cache.values()].filter(allowed)
  const candidates=options.filter(meets).sort(smallest)
  const fastest=options.sort((a,b)=>b.mean-a.mean||a.total-b.total)[0]
  // Recheck a short list, including the strongest tested fallback.
  const shortlist=[...candidates.slice(0,5),...candidates.filter(r=>r.cap.every(n=>n===r.cap[0])),fastest]
  if(allowed(baseline)&&meets(baseline)) shortlist.push(baseline)
  const screened=[...new Set(shortlist)].filter(meets).sort(smallest)
  for(const r of screened){
    r.screen=summary(r,12,30)
    if(r.screen.lower>=target)break
  }
  const result=screened.find(r=>r.screen.lower>=target)||
    screened.sort((a,b)=>b.screen.mean-a.screen.mean)[0]||fastest
  // Freeze the selection before measuring it on previously unused shifts.
  baseline.check=summary(baseline,42,100)
  if(result!==baseline)result.check=summary(result,42,100)
  return {baseline,result,success:result.check.lower>=target,count:cache.size,target}
}
if(typeof module!=='undefined') module.exports=optimize
