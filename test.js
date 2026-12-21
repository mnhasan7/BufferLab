const Line=require('./engine')
const assert=require('node:assert/strict')
const line=(a,b,c)=>new Line([{cycle:a},{cycle:b}],[c])
for(const c of [0,1,10]){
  assert.equal(line(10,10,c).advance(3600).output,359)
  assert.equal(line(5,10,c).advance(3600).output,359)
  assert.equal(line(10,5,c).advance(3600).output,359)
}
assert.equal(line(5,10,0).advance(10).m[0].state,'blocked')
assert.equal(line(10,5,0).advance(15).m[1].state,'starved')
const l=line(10,10,0).advance(5)
assert.ok(l.fail(0,20))
assert.equal(l.advance(34).output,0)
assert.equal(l.advance(1).output,1)
assert.throws(()=>line(0,1,1))
for(let seed=0;seed<50;seed++){
  const make=()=>new Line(Array(10).fill({cycle:4,mtbf:100,mttr:20,jitter:.2}),[0,1,2,3,0,1,2,0,5],seed)
  const a=make().advance(3600)
  assert.deepEqual(a,make().advance(3600))
  assert.equal(a.output,make().advance(1800).advance(1800).output)
  assert.equal(a.started-a.output,a.q.reduce((x,y)=>x+y,0)+a.m.filter(m=>m.state!=='starved').length)
  a.q.forEach((q,i)=>assert.ok(q>=0&&q<=a.cap[i]))
  for(const m of a.m) assert.ok(Math.abs(Object.values(m.totals).reduce((x,y)=>x+y)-3600)<1e-7)
}
console.log('Timing, blocking, starvation, repair, validation and 50 seeded conservation checks passed')
const Trends=require('./trends')
const shift=new Trends(new Line(Array(3).fill({cycle:10}),[3,3]))
shift.advance(59)
assert.equal(shift.samples.length,0)
shift.advance(28800-59)
assert.equal(shift.line.output,2878)
assert.equal(shift.samples.length,480)
assert.deepEqual(shift.samples[0],{minute:1,rate:240,inventory:0})
shift.advance(60)
assert.equal(shift.samples[0].minute,2)
assert.equal(shift.samples.at(-1).minute,481)
const queue=new Trends(line(5,10,1))
queue.advance(60)
assert.equal(queue.samples[0].inventory,50/60)
console.log('Shift output, sampling, rolling window and buffer averages passed')
const optimize=require('./optimizer')
const scenarios=require('./scenarios')
function size(index,changes={}){
  const [,target,,rows]=scenarios[index]
  return optimize({target,limit:30,seed:42,
    machines:rows.map(([cycle,j=0,mtbf,mttr])=>({cycle,jitter:j/100,mtbf,mttr})),
    current:rows.slice(0,-1).map(row=>row[4]??3),...changes},undefined,Line)
}
assert.deepEqual(size(0).result.cap,[0,0])
assert.equal(size(1).success,false)
assert.equal(size(3,{limit:0}).success,false)
assert.throws(()=>size(0,{target:0}))
assert.throws(()=>size(0,{limit:1.5}))
for(let i=2;i<scenarios.length;i++){
  const {result,success}=size(i)
  assert.ok(success)
  assert.ok(result.cap.every(n=>Number.isInteger(n)&&n>=0&&n<=30))
  assert.ok(result.mean>=scenarios[i][1]&&result.check.mean>=scenarios[i][1])
}
console.log('All six sizing scenarios, input validation and capacity limits passed')
const compareGains=require('./study')
function study(index){
  const [,target,,rows]=scenarios[index]
  return compareGains({seed:42,cut:10,extra:10,
    machines:rows.map(([cycle,j=0,mtbf,mttr])=>({cycle,jitter:j/100,mtbf,mttr})),
    current:rows.slice(0,-1).map(row=>row[4]??3)},Line)
}
for(let i=0;i<6;i++){
 const report=study(i)
 assert.equal(report.tests.length,2*scenarios[i][3].length-1+scenarios[i][3].filter(r=>r[2]>0).length)
 const top=report.tests[0]
 if(i===0)assert.ok(report.tests.every(r=>!r.clear))
 if(i===1){
   assert.equal(top.i,1)
   assert.equal(top.type,'cycle')
   assert.equal(top.gain,25)
   assert.ok(report.tests.filter(r=>r.type==='buffer').every(r=>r.gain===0))
 }
 if(i===2)assert.ok(report.tests.some(r=>r.type==='mttr'&&r.i===0&&r.to===36))
}

console.log('Bottleneck and buffer comparisons passed')

// Independent integer-millisecond reference for serial lines starting empty.
// The first part travels through all stages. Subsequent parts follow the slowest.
for(const ms of [[14400,14400],[2400,2400],[625,800,750],[32400,38000,35250,36000,33000],[90000,120000,108000],[125,125,125]]){
  const makeLine=()=>new Line(ms.map(x=>({cycle:x/1000})),ms.slice(1).map((_,i)=>i%2?5:0))
  for(const duration of [3600,28800]){
    const expected=1+Math.floor((duration*1000-ms.reduce((a,b)=>a+b))/Math.max(...ms))
    assert.equal(makeLine().advance(duration).output,expected)
    const dashboard=new Trends(makeLine())
    dashboard.advance(duration)
    assert.equal(dashboard.line.output,expected)
    assert.equal(dashboard.samples.reduce((s,x)=>s+x.rate/60,0),expected)
  }
}
const playback=new Trends(line(14.4,14.4,0))
for(let i=0;i<36000;i++)playback.advance(.1)
assert.equal(playback.samples.length,60)
assert.equal(playback.line.output,249)
assert.equal(line(14.4,14.4,0).advance(3599.99999).output,248)
// Unlimited demand and a faster second station keep the feeder busy.
// Long-run rate = ideal rate times MTBF / (MTBF + MTTR).
for(const [cycle,mtbf,mttr] of [[30,7200,300],[6,600,60],[20,1800,180]]){
  const expected=3600/cycle*mtbf/(mtbf+mttr)
  let total=0
  for(let i=1;i<=40;i++){
    const trial=new Line([{cycle,mtbf,mttr},{cycle:cycle/2}],[0],i*997)
    total+=trial.advance(28800*10).output
  }
  const rate=total/(40*80)
  console.log({cycle,mtbf,mttr,expected,rate})
  assert.ok(Math.abs(rate/expected-1)<.01)
}
console.log('Fractional cycles, playback, shift totals and reliability benchmarks passed')
// A feeder stops at second 46 for 40 seconds. Four waiting parts bridge
// downstream starts at seconds 55, 65, 75 and 85. Without storage it waits.
for(const [slots,finished] of [[0,8],[5,11]]){
  const outage=line(5,10,slots).advance(46)
  assert.ok(outage.fail(0,40))
  assert.equal(outage.advance(74).output,finished)
}
console.log('Buffer protection during a known feeder outage passed')


// A layout that looks good during selection must still fail on weak fresh shifts.
class OptimisticSearch {
  constructor(machines,cap,seed){this.seed=seed}
  advance(){return {output:this.seed<42?880:720}}
}
const independent=optimize({machines:[{},{}],current:[1],seed:0,target:100,limit:2},undefined,OptimisticSearch)
assert.equal(independent.success,false)
assert.equal(independent.result.check.hits,0)
assert.equal(independent.result.check.mean,90)
const maintenance=compareGains({machines:[{cycle:20,mtbf:120,mttr:120},{cycle:10}],current:[1],
 seed:42,target:110,cut:1,extra:1,repairCut:50},Line)
assert.equal(maintenance.confirmation.type,'mttr')
assert.equal(maintenance.confirmation.to,60)
assert.ok(maintenance.confirmation.clear)
assert.ok(maintenance.confirmation.hits<=100)
console.log('Fresh shift validation and maintenance comparison passed')
