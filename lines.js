function parseLine(data){
 const {stations,seed,target,limit,cut,repairCut,extra}=data
 if(![1,2].includes(data.version)||!Array.isArray(stations)||stations.length<2||stations.length>10||
    !Number.isSafeInteger(seed)||!Number.isFinite(target)||target<=0||
    !Number.isSafeInteger(limit)||limit<0||!Number.isSafeInteger(extra)||extra<1||
    ![cut,repairCut].every(x=>Number.isFinite(x)&&x>0&&x<100))
   throw Error('Check the seed, target, limits and reduction percentages.')
 const settings=stations.map(({name,art,cycleSec,variation,mtbfSec,mttrSec,slots})=>{
   if(typeof name!=='string'||name.length>32||!Number.isInteger(art)||art<0||art>9||
      !Number.isFinite(variation)||!Number.isSafeInteger(slots)||slots<0||
      ![cycleSec,mtbfSec,mttrSec].every(Number.isFinite))throw Error('Invalid station settings.')
   // The first file format cycled through five machine illustrations.
   return Object.assign([cycleSec,variation,mtbfSec,mttrSec,slots],{label:name,art:data.version===1?art%5:art})
 })
 new Line(settings.map(([cycle,v,mtbf,mttr])=>({cycle,jitter:v/100,mtbf,mttr})),settings.slice(0,-1).map(r=>r[4]),seed)
 return settings
}
const controls=['seed','target','limit','cut','repairCut','extra']
function lineData(){
 const data={version:2,stations:rows.map(r=>({
   name:r.label||'',art:r.art,cycleSec:r[0],variation:r[1],mtbfSec:r[2],mttrSec:r[3],slots:r[4]
 }))}
 for(const id of controls)data[id]=$(id).valueAsNumber
 parseLine(data)
 return data
}
function loadData(data){
 const settings=parseLine(data)
 for(const id of controls)$(id).value=data[id]
 rows=settings
 const select=$('example')
 select.querySelector('[data-custom]')?.remove()
 const option=new Option('Custom line')
 option.dataset.custom='true'
 select.add(option)
 select.selectedIndex=select.options.length-1
 $('story').textContent='Loaded from your saved configuration.'
 configure()
}
function setupFiles(){
 const status=$('fileStatus')
 $('saveLine').onclick=()=>{
   try{
     const file=new Blob([JSON.stringify(lineData(),null,2)],{type:'application/json'})
     const link=document.createElement('a')
     link.href=URL.createObjectURL(file)
     link.download='BufferLab-line.json'
     link.click()
     setTimeout(()=>URL.revokeObjectURL(link.href),30000)
     status.textContent='Download requested. Only settings are saved.'
   }catch(e){status.textContent=e.message}
 }
 $('loadLine').onclick=()=>$('lineFile').click()
 $('lineFile').onchange=async e=>{
   const file=e.target.files[0]
   e.target.value=''
   if(!file)return
   try{
     if(file.size>65536)throw Error('File too large')
     const data=JSON.parse(await file.text())
     parseLine(data)
     if(!confirm('Replace the current setup and reset the run?'))return
     loadData(data)
     status.textContent='Loaded '+file.name
   }catch{status.textContent='Unable to load this file. Choose a valid BufferLab JSON file.'}
 }
}
