const scenarios=[
 ['Balanced line',359,'Three identical stations. Try zero storage, then introduce cycle variation.',[[10],[10],[10]]],
 ['Slow middle station',240,'A 16-second middle cycle limits nominal output to 225 parts/h. Try reducing that cycle to 14 seconds.',[[10],[16],[10]]],
 ['Unreliable feeder',320,'Frequent feeder stops leave two finishing stations waiting. Compare more storage with faster repairs.',[[8,10,180,45,5],[10],[10]]],
 ['Bottling | Labeler jams',490,'Rinse → Fill → Label → Case pack. Short labeler jams back up the filler and starve packing. Where should conveyor accumulation go?',[[6,4,0,0,1],[6.5,2,0,0,1],[5.8,7,300,50,1],[6.3,10,600,30]]],
 ['Machining | Tool changes',83,'Saw → Turn → Mill → Inspect → Wash. Long milling interruptions compete with limited pallet space. Compare extra pallets with shorter tool stops.',[[32,10,0,0,1],[38,6,1500,90,1],[35,5,900,150,1],[36,22,0,0,1],[33,5]]],
 ['Assembly | Variable manual work',152,'Pick → Assemble → Torque → Test → Pack. Uneven manual cycles and tester resets interrupt flow. Try reducing assembly variation before adding racks.',[[18,35,0,0,1],[22,45,0,0,1],[18,8,0,0,1],[20,12,480,55,1],[21,28]]]
]
if(typeof module!=='undefined') module.exports=scenarios
