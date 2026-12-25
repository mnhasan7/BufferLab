// Track completed minutes independently of the UI refresh rate.
class Trends {
  constructor(line){
    this.line=line
    this.samples=[]
    this.output=this.area=0
    this.next=60
  }
  advance(seconds){
    const line=this.line
    while(this.next-line.time<=seconds+1e-10){
      const slice=this.next-line.time
      line.advance(slice)
      seconds=Math.max(0,seconds-slice)
      const area=line.area.reduce((sum,x)=>sum+x,0)
      this.samples.push({
        minute:this.next/60,
        rate:(line.output-this.output)*60,
        inventory:(area-this.area)/60
      })
      if(this.samples.length>480) this.samples.shift()
      this.output=line.output
      this.area=area
      this.next+=60
    }
    line.advance(seconds)
  }
}

// Keep individual minute readings visible behind the trailing five-minute mean.
function drawTrends(samples,container,caption,target){
 const rate=document.getElementById('plot').selectedIndex===0
 const last=samples.at(-1)
 const values=samples.map(s=>rate?s.rate:s.inventory)
 const goal=rate&&target>0?target:0
 const top=Math.max(1,Math.ceil(Math.max(goal,...values)))
 const x=i=>49+390*i/Math.max(1,values.length-1)
 const y=v=>147-128*v/top
 const line=(points,offset,stroke,width)=>`<polyline fill="none" stroke="${stroke}" stroke-width="${width}" stroke-linejoin="round"
    points="${points.map((v,i)=>x(i+offset)+','+y(v)).join(' ')}"/>`
 const rolling=values.slice(4).map((_,i)=>values.slice(i,i+5).reduce((a,b)=>a+b,0)/5)
 const smooth=rate&&rolling.length>0
 const value=smooth?rolling.at(-1):values.at(-1)
 const label=rate?(smooth?'5 min avg · parts/h':'Latest minute · parts/h'):'Avg. queue · parts'
 const tick=n=>n>=10000?n.toExponential(1):Number(n.toFixed(2))
 container.innerHTML=`<strong>${last?Number(value.toFixed(2)):'—'}</strong>${label}
 <svg viewBox="0 0 464 180" role="img" aria-label="${label} by minute">
 ${[0,top/2,top].map(v=>`<path d="M49 ${y(v)}h390"/><text x="42" y="${y(v)+4}" text-anchor="end">${tick(v)}</text>`).join('')}
 ${goal?`<line x1="49" x2="439" y1="${y(goal)}" y2="${y(goal)}" stroke="#27765f" stroke-dasharray="5 4" stroke-width="1.6"/>`:''}
 ${smooth?line(values,0,'#bcbcb8',1):''}
 ${line(smooth?rolling:values,smooth?4:0,'#151515',2)}
 ${last?`<circle cx="${x(values.length-1)}" cy="${y(value)}" r="3" />
 <text x="49" y="170">${samples[0].minute}</text><text x="244" y="170" text-anchor="middle">Minute</text>
 <text x="439" y="170" text-anchor="end">${values.length>1?last.minute:''}</text>`:''}
 </svg>`
 caption.textContent=last?
   (goal?'Dashed line = target of '+goal+' parts/h. ':'')+
   (smooth?'Gray shows each minute. Black shows the last five minutes averaged at each point.':rate?'Each minute scaled to an hourly rate.':'Time-weighted inventory across all buffers.') :
   'Run for one simulated minute to see the first reading.'
}
if(typeof module!=='undefined') module.exports=Trends
