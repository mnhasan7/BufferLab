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
      const mean=sum(trials(cap,0,5))/5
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
  function check(r){
    if(!r.check){
      const rates=trials(r.cap,5,10)
      r.check={mean:sum(rates)/10,hits:rates.filter(x=>x>=target).length,
        min:Math.min(...rates),max:Math.max(...rates)}
    }
    return r
  }
  check(baseline)
  const options=[...cache.values()].filter(allowed)
  const candidates=options.filter(meets).sort(smallest)
  const fastest=options.sort((a,b)=>b.mean-a.mean||a.total-b.total)[0]
  // Recheck a short list, including the strongest tested fallback.
  const shortlist=[...candidates.slice(0,5),fastest]
  if(allowed(baseline)&&meets(baseline)) shortlist.push(baseline)
  const verified=shortlist.map(check).filter(r=>meets(r)&&meets(r.check)).sort(smallest)
  return {baseline,result:verified[0]||check(fastest),success:verified.length>0,count:cache.size}
}
if(typeof module!=='undefined') module.exports=optimize
