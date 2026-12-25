// Run node viewport-test.js and open the generated file beside index.html.
const fs=require('node:fs')
const head=`<!doctype html><meta charset="utf-8"><title>BufferLab viewport tests</title>
<pre id="result">Testing…</pre>
<script>
const widths=[320,375,390,430,768,1024,1440]
const results=[]
onmessage=e=>{
 if(!e.data?.labTest)return
 results.push(e.data.labTest)
 document.querySelector('#result').textContent=results.join(' | ')
}
</script>
`
const checks=`<script>
window.onerror=msg=>parent.postMessage({labTest:innerWidth+' '+msg},'*')
window.onload=()=>{
 const errors=[]
 function check(id){
   view(id)
   for(const e of [document.documentElement,...document.querySelectorAll('section,#config,#stats,#metrics,nav,#tabs')]){
     if(e.clientWidth&&e.scrollWidth>e.clientWidth+2)errors.push(id+' '+(e.id||e.tagName)+' overflow '+(e.scrollWidth-e.clientWidth))
   }
 }
 check('live')
 function checkParts(){
   for(const gap of document.querySelectorAll('.gap')){
     const lane=gap.firstChild.getBoundingClientRect()
     for(const part of gap.firstChild.children){
       const box=part.getBoundingClientRect()
       if(box.left<lane.left-1||box.right>lane.right+1||box.top<lane.top-1||box.bottom>lane.bottom+1)errors.push('part outside belt')
     }
   }
 }
 checkParts()
 if(!$('charts').querySelector('line')||$('charts').querySelectorAll('polyline').length!==2)errors.push('target and trend')
 $('plot').selectedIndex=1
 $('plot').onchange()
 if($('charts').querySelector('line'))errors.push('target on queue chart')
 $('plot').selectedIndex=0
 $('plot').onchange()
 if(innerWidth<=900){
   const verifyFlow=()=>{
     const machines=[...document.querySelectorAll('.machine')]
     const gaps=[...document.querySelectorAll('.gap')]
     if($('flow').scrollWidth>$('flow').clientWidth||machines.some(m=>m.getBoundingClientRect().right>innerWidth))errors.push('line overflow')
     gaps.forEach((g,i)=>{
       const lane=g.firstChild.getBoundingClientRect()
       if(!g.firstChild.clientWidth||lane.height<=lane.width||lane.top<machines[i].getBoundingClientRect().bottom-1||lane.bottom>machines[i+1].getBoundingClientRect().top+1)errors.push('vertical conveyor')
     })
   }
   verifyFlow()
   for(let i=0;i<5;i++)$('plus').click()
   verifyFlow()
   $('example').onchange()
   advance(3600)
 }
 if(!$('pace').textContent.includes('above'))errors.push('target')
 $('assumptions').click()
 if(!$('guide').querySelector('details').open)errors.push('assumptions')
 $('guide').close()
 $('help').click()
 if(!$('guide').open)errors.push('guide')
 $('guide').close()
 check('build')
 for(const [id,value] of [['0_3',5],['0_2',2]]){
    $(id).value=value
    $(id).dispatchEvent(new Event('input',{bubbles:true}))
 }
 if(sim.m[0].mtbf!==7200||sim.m[0].mttr!==300)errors.push('units')
 const saved=JSON.stringify(lineData())
 const legacy=JSON.parse(saved)
 legacy.version=1
 legacy.stations.forEach((station,i)=>station.art=i+5)
 if(parseLine(legacy).some((row,i)=>row.art!==i))errors.push('legacy graphics')
 if(parseLine({...legacy,version:2}).some((row,i)=>row.art!==i+5))errors.push('new graphics')
 $('minus').click()
 loadData(JSON.parse(saved))
 if(JSON.stringify(lineData())!==saved||sim.time!==0)errors.push('save/load')
 try{loadData({...lineData(),stations:[]});errors.push('invalid file accepted')}catch{}
 if(JSON.stringify(lineData())!==saved)errors.push('invalid file changed line')
 $('example').selectedIndex=1
 $('example').onchange()
 const custom=$('config').querySelector('[data-name="1"]')
 custom.value='Press <A> & Trim'
 custom.dispatchEvent(new Event('input',{bubbles:true}))
 $('0_4').value=7
 $('0_4').dispatchEvent(new Event('input',{bubbles:true}))
 $('config').querySelector('[data-index="1"][data-move="1"]').click()
 if(sim.m[2].cycle!==16||sim.cap[0]!==7||stationName(2)!=='Press <A> & Trim')errors.push('reorder')
 $('config').querySelector('[data-index="2"][data-move="-1"]').click()
 if(document.querySelectorAll('.stationName')[1].textContent!=='Press <A> & Trim')errors.push('rename')
 const args={machines:sim.m,current:sim.cap,seed:42,cut:10,extra:10,target:240,limit:5}
 showStudy(compareGains(args))
 showSizing(optimize(args))
 for(const id of ['study','answer','stats'])if(!$(id).textContent.includes('Press <A> & Trim'))errors.push(id+' name')
 check('opt')
 $('tryChange').click()
 if($('live').hidden||sim.m[1].cycle!==14.4)errors.push('apply')
 $('hour').click()
 if(sim.time!==3600)errors.push('jump')
 parent.postMessage({labTest:innerWidth+' '+(errors.join(',')||'PASS')},'*')
}
</script>
`
const page=fs.readFileSync('index.html','utf8')+checks
const source=JSON.stringify(page).replaceAll('<','\\u003c')
fs.writeFileSync('mobile-test.html',head+`<script>
for(const width of widths){
  const frame=document.createElement('iframe')
  frame.width=width
  frame.height=800
  frame.srcdoc=${source}
  document.body.append(frame)
}
</script>`)
