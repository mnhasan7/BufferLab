/** Serial production line. Time in seconds, blocking after service. */
class Line {
  constructor(machines, capacities, seed=42) {
    const valid = x => Number.isFinite(x) && x >= 0
    if (machines.length<2 || machines.length>10 || capacities.length!==machines.length-1 ||
        capacities.some(x=>!Number.isSafeInteger(x)||x<0)) throw Error('Check machine count and buffer sizes')
    this.cap=[...capacities]
    this.q=capacities.map(()=>0)
    this.area=capacities.map(()=>0)
    this.seed=seed>>>0
    this.time=this.started=this.output=0
    this.m=machines.map(({cycle,mtbf=0,mttr=0,jitter=0})=>{
      if(!valid(cycle)||cycle<0.001||!valid(mtbf)||!valid(mttr)||(mtbf && (mttr<0.001||mtbf<0.001))||!valid(jitter)||jitter>=1)
        throw Error('Check cycle, failure and repair times and variation')
      return {cycle,mtbf,mttr,jitter,state:'starved',left:0,loaded:0,duration:0,life:this.draw(mtbf),repair:0,
        totals:{running:0,blocked:0,starved:0,down:0}}
    })
    this.settle()
  }
  random(){
    this.seed=(Math.imul(1664525,this.seed)+1013904223)>>>0
    return (this.seed+0.5)/4294967296
  }
  draw(mean){return mean ? -mean*Math.log(this.random()) : Infinity}
  fail(i,seconds){
    const m=this.m[i]
    if(!m||m.state!=='running'||!Number.isFinite(seconds)||seconds<=0) return false
    m.state='down'
    m.repair=seconds
    return true
  }
  settle(){
    // Downstream first. Repeat for simultaneous releases and direct handoffs.
    let changed
    do {
      changed=false
      for(let i=this.m.length-1;i>=0;i--){
        const m=this.m[i], prev=this.m[i-1]
        if(m.state==='blocked'){
          if(i===this.q.length) this.output++
          else if(this.q[i]<this.cap[i]) this.q[i]++
          else continue
          m.state='starved'
          changed=true
        }
        if(m.state!=='starved') continue
        if(!i) this.started++
        else if(this.q[i-1]) this.q[i-1]--
        else if(prev.state==='blocked') prev.state='starved'
        else continue
        m.state='running'
        m.left=m.cycle*(1+(m.jitter ? (2*this.random()-1)*m.jitter : 0))
        m.duration=m.left
        m.loaded++
        changed=true
      }
    } while(changed)
  }
  advance(seconds){
    if(!Number.isFinite(seconds)||seconds<0) throw Error('Invalid duration')
    // Compensate repeated advances (including 0.1 s playback ticks).
    if(!seconds)return this
    const increment=seconds-(this.clockError||0)
    const end=this.time+increment
    this.clockError=(end-this.time)-increment
    let carry=0
    while(this.time<end){
      const remaining=end-this.time-carry
      let dt=remaining
      for(const m of this.m){
        if(m.state==='running') dt=Math.min(dt,m.left,m.life)
        if(m.state==='down') dt=Math.min(dt,m.repair)
      }
      for(let i=0;i<this.q.length;i++) this.area[i]+=dt*this.q[i]
      // Retain the fraction lost when adding a short event to a long shift.
      if(dt===remaining)this.time=end
      else{
        const next=this.time+(dt+carry)
        carry=(dt+carry)-(next-this.time)
        this.time=next
      }
      for(const m of this.m){
        m.totals[m.state]+=dt
        if(m.state==='down'){
          m.repair-=dt
          if(m.repair<=1e-9) m.state='running'
        } else if(m.state==='running'){
          m.left-=dt
          m.life-=dt
          // Treat residuals of at most one nanosecond as simultaneous.
          if(m.left<=1e-9) m.state='blocked'
          else if(m.life<=1e-9){
            m.state='down'
            m.repair=this.draw(m.mttr)
            m.life=this.draw(m.mtbf)
          }
        }
      }
      this.settle()
    }
    return this
  }
}
if(typeof module!=='undefined') module.exports=Line
