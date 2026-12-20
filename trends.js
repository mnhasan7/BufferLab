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

function drawTrends(samples,container,caption){
  const last=samples.at(-1)
  caption.textContent=last
    ? 'Minutes '+samples[0].minute+'–'+last.minute+' · Each point covers one minute. Values show the latest completed minute.'
    : 'The first point appears after 60 simulated seconds. Charts retain the latest eight hours.'
  function chart(key,label,color,digits){
    const max=Math.max(1,Math.ceil(Math.max(...samples.map(s=>s[key]))))
    const x=i=>48+390*i/Math.max(1,samples.length-1)
    const y=v=>142-126*v/max
    const points=samples.map((s,i)=>x(i)+','+y(s[key])).join(' ')
    const value=last?last[key].toFixed(digits):'—'
    return `<div><strong style="color:${color}">${value}</strong>${label}
      <svg viewBox="0 0 464 176" role="img" aria-label="${label} by simulation minute">
      ${[0,max/2,max].map(v=>`<path stroke="#365061" d="M48 ${y(v)}h390"/>
        <text x="42" y="${y(v)+4}" text-anchor="end">${v}</text>`).join('')}
      <polyline points="${points}" stroke="${color}" stroke-width="2" fill="none"/>
      ${last?`<circle cx="${x(samples.length-1)}" cy="${y(last[key])}" r="4" fill="${color}"/>
        <text x="48" y="166">${samples[0].minute}</text>
        <text x="243" y="166" text-anchor="middle">Minute</text>
        <text x="438" y="166" text-anchor="end">${samples.length>1?last.minute:''}</text>`:''}
      </svg></div>`
  }
  container.innerHTML=document.getElementById('plot').selectedIndex===0?chart('rate','Throughput (parts/h)','#00897a',0)
    :chart('inventory','Average queued parts','#b06e12',2)
}
if(typeof module!=='undefined') module.exports=Trends

