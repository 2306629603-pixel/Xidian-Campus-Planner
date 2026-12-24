const pageSource=require('fs').readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0]
const src=pageSource.replace('overview();example()','overview();baselineExample()')
new Function(pageSource)
eval(src.split('const $=')[0]+ `
const names=Object.keys(stops),dist=names.map(n=>shortest(stops[n]).d)
for(const a of dist)for(const i of Object.values(stops))if(!isFinite(a[i]))throw Error()
function test(ns){
 const r=solve(ns), memo={}
 function dp(n,left){
 if(!left.length)return 0
 return memo[[n,...left]]??=Math.min(...left.map(m=>dist[names.indexOf(n)][stops[m]]+dp(m,left.filter(k=>k!==m))))
 }
 const sum=r.path.slice(1).reduce((s,v,i)=>s+graph[r.path[i]].find(([u])=>u===v)[1],0)
 if(Math.abs(sum-dp(ns[0],ns.slice(1)))>1e-6)throw Error()
 console.log(edges.length,r.order,Math.round(sum))
}
test(['丁香餐厅','信远楼','图书馆','竹园餐厅']);test(names.slice(0,9))
`)
const elements={}
const document={getElementById:id=>elements[id]??={setAttribute(){}}}
const assert=require('node:assert/strict')
eval(src+`
console.log(lastRoute.best,lastRoute.rows)
assert.equal(lastRoute.rows.length,7)
assert.equal(lastRoute.order.at(-1),$('start').value)
assert(lastRoute.rows.every(t=>t.at==null||t.at===t.begin))
assert.equal(lastRoute.path.at(-1),lastRoute.path[0])
assert(schedule('A楼',480,'',[{place:'B楼',at:480,duration:60}]).error)
const a={place:'A楼',at:500,duration:60},b={place:'A楼',at:600,duration:30},c={place:'图书馆',duration:10}
assert.deepEqual(schedule('A楼',500,'A楼',[b,c,a]).order,['A楼','A楼','图书馆','A楼'])
assert(schedule('A楼',1430,'',[{place:'A楼',duration:30}]).error)
assert.equal(schedule('A楼',480,'B楼',[c]).order.at(-1),'B楼')
assert.equal(schedule('A楼',480,'',[c]).order.at(-1),'图书馆')
$('when').style={};$('modal').showModal=()=>{};$('modal').close=()=>{}
toggle('A楼');$('taskForm').onsubmit({preventDefault(){}})
assert.equal(tasks.length,7);assert(!lastRoute)
openTask(true,null,6);$('at').value='08:00';$('taskForm').onsubmit({preventDefault(){}});plan()
assert($('result').innerHTML.includes('赶不上'))
console.log('schedule OK')
`)

eval(src+`
const baseline=lastRoute.best
let min=Infinity
function enumerate(place,rest,t,d){
 if(!rest.length){min=Math.min(min,d+shortest(stops[place]).d[stops[$('start').value]]);return}
 for(const job of rest){
  if(job.after?.some(id=>rest.some(t=>t.id===id)))continue
  const leg=shortest(stops[place]).d[stops[job.place]],arr=t+Math.ceil(leg/78)
  if(job.at!=null&&arr>job.at)continue
  const leave=(job.at??Math.max(arr,job.lo??0))+job.duration
  if(leave>(job.hi??1440))continue
  enumerate(job.place,rest.filter(x=>x!==job),leave,d+leg)
 }
}
enumerate($('start').value,tasks,450,0)
assert(Math.abs(min-baseline)<1e-6)
console.log('Enumeration OK',min)
`)
eval(src+`
const job=(duration,lo,hi,title='任务')=>({place:'A楼',duration,lo,hi,title})
const fixed=(at,duration)=>({place:'A楼',duration,at})
const run=(ts,limit=720)=>schedule('A楼',480,'',ts,78,limit)
assert.equal(run([job(30,600,630)]).finish,630)
assert.match(run([job(31,600,630)]).error,/差 1 分钟/)
assert.match(run([job(5,600,590)]).error,/须晚于/)
assert.match(run([fixed(490,30),fixed(510,40)]).error,/重叠 10/)
assert.equal(run([fixed(490,30),fixed(520,40)]).finish,560)
assert.match(run([fixed(500,20),fixed(540,20),job(45,480,580)]).error,/最长可用 20/)
const pair=[job(35,500,560,'甲'),job(30,500,560,'乙'),job(10,600,650,'丙')]
const problem=run(pair).error
assert(problem.includes('甲')&&problem.includes('乙')&&!problem.includes('丙'))
assert.equal(pair.length,3)
assert.equal(run([job(10,490,500)],500).finish,500)
assert.equal(run([job(10,1430,1440)],1440).finish,1440)
assert(run([job(10,490,500)],499).error)
assert(run([job(10,490,500)],480).error)
baselineExample()
assert(lastRoute.rows.every(t=>t.at!=null||!t.duration||t.begin>=t.lo&&t.leave<=t.hi))
assert.equal(lastRoute.rows.filter(t=>t.duration).length,tasks.length)
conflictExample()
assert(!lastRoute&&$('result').innerHTML.includes('7 分钟')&&!map.innerHTML.includes('polyline'))
console.log($('result').innerHTML)
$('limit').value='18:12';plan();assert.equal(lastRoute.finish,1092)
$('limit').value='18:11';plan();assert(!lastRoute)
console.log('V2.1 OK')
`)
eval(src+`
const a={id:1,place:'A楼',title:'打印',duration:10},b={...a,id:2,title:'交材料',after:[1],lo:510},c={...a,id:3,title:'还书',at:495}
const run=ts=>schedule('A楼',480,'',ts,78,540)
assert.deepEqual(run([b,c,a]).rows.map(t=>t.id),[1,3,2])
assert.deepEqual(run([{...b,after:[1,3],at:510},c,a]).rows.map(t=>t.id),[1,3,2])
assert.match(run([b,{...a,after:[2]}]).error,/循环/)
assert.match(run([b,{...a,lo:530}]).error,/先后顺序/)
assert.match(run([b]).error,/不存在/)
assert.deepEqual(run([{...a,at:480},{...b,lo:490}]).rows.map(t=>t.begin),[480,490])
baselineExample()
console.log(lastRoute.rows.map(t=>clockText(t.begin)+t.title))
openTask(false,null,4)
$('dep'+tasks[5].id).checked=true
$('taskForm').onsubmit({preventDefault(){}})
assert.match($('warning').textContent,/循环/)
openTask(false,null,5)
$('title').value='提交材料'
$('taskForm').onsubmit({preventDefault(){}})
assert.deepEqual(tasks[5].after,[tasks[4].id])
const confirm=()=>true
removeTask(4)
assert.deepEqual(tasks[4].after,[])
console.log('V2.2 OK')
`)
const memory={}
const localStorage={getItem:k=>memory[k],setItem:(k,v)=>memory[k]=v}
eval(src+`
map.style={};map.classList={toggle(){}}
$('pinDialog').showModal=()=>{};$('pinDialog').close=()=>{}
const originalLength=edges.reduce((s,[a,b])=>s+distance(nodes[a],nodes[b]),0)
function pin(name,action,favorite,k){
 setPicking(true)
 const [a,b]=data.edges[0].map(i=>data.nodes[i])
 const point=a.map((v,i)=>v+k*(b[i]-v))
 previewPin(point,nearby(point)[0])
 $('pinName').value=name;$('favorite').checked=favorite
 $('pinForm').onsubmit({preventDefault(){},submitter:{value:action}})
}
pin('图书馆南门','start',true,.2)
pin('打印店','end',false,.7)
pin('快递站','task',false,.2)
assert.equal($('place').value,'快递站')
assert.equal(stops['图书馆南门'],stops['快递站'])
assert(edges.every(([a,b])=>a!==b))
assert(Math.abs(originalLength-edges.reduce((s,[a,b])=>s+distance(nodes[a],nodes[b]),0))<1e-6)
assert(!validName('打印店')&&!validName('A楼')&&!validName('<script>'))
assert.equal($('start').value,'图书馆南门')
assert.equal($('end').value,'打印店')
tasks=[];$('taskForm').onsubmit({preventDefault(){}});plan()
assert.deepEqual(lastRoute.order,['图书馆南门','快递站','打印店'])
`)
eval(src+`
assert(pins.has('图书馆南门')&&!pins.has('打印店'))
deletePin('图书馆南门')
assert.equal(pins.size,0)
console.log('V2.3 OK')
`)
eval(src+`
const many=names.slice(0,20).map((place,i)=>({place,id:i+1,duration:10}))
for(const end of ['','丁香14号楼']){
 console.time('20 tasks')
 const r=schedule('丁香14号楼',420,end,many)
 console.timeEnd('20 tasks')
 console.log(r.best,r.limited)
 assert.equal(new Set(r.rows.filter(t=>t.duration).map(t=>t.id)).size,20)
}
assert(schedule('A楼',420,'',many.concat(many[0])).error)
const chain=many.map((t,i)=>({...t,after:i?[i]:[]}))
assert.deepEqual(schedule('A楼',420,'',chain).rows.map(t=>t.id),many.map(t=>t.id))
tasks=many;render();assert.equal($('counter').textContent,'20 / 20')
console.log('V2.4 OK')
`)
eval(src+`
const jobs=[['B楼',10,512,650],['E楼',15,568,650],['A楼',60,0,1440],['E楼',15,486,638]].map(([place,duration,lo,hi],i)=>({id:i+1,place,duration,lo,hi,after:i===3?[1]:[]}))
for(const lo of [512,494]){
 jobs[0].lo=lo
 const r=schedule('E楼',485,'',jobs,78,650)
 assert.equal(r.finish,606)
 assert(Math.abs(r.best-1520.141069553321)<1e-7)
}
assert.equal(names.length,35)
assert.equal(dorms.length,15)
assert(shortest(0).d.every(Number.isFinite))
assert(graph.every(row=>row.every(([,d])=>Number.isFinite(d)&&d>0)))
console.log('V2.4.1 tie and graph OK')
`)
eval(src+`
for(const bike of [false,true])for(const peak of [false,true]){
 $('peak').checked=peak
 mode(bike)
 assert.equal(lastRoute.finish,bike?1084:1092)
 assert.equal(lastRoute.rows.some(t=>t.busy),false)
 assert(lastRoute.rows.every(t=>t.begin===t.depart+t.travel+t.wait))
 assert(lastRoute.rows.every(t=>t.at==null||t.begin===t.at))
 assert(lastRoute.rows.find(t=>t.title==='打印资料').leave<=lastRoute.rows.find(t=>t.title==='交材料').begin)
}
const many=names.slice(0,20).map((place,i)=>({id:i+1,place,duration:10}))
const m=travelModel(true,true)
console.time('20 dynamic')
const res=schedule('A楼',420,'A楼',many,78,1440,new Map(),true,m)
console.timeEnd('20 dynamic')
assert.equal(res.rows.filter(t=>t.duration).length,20)
assert.equal(data.edges.length,data.kinds.length)
assert(data.kinds.includes(2))
assert(data.kinds.every((k,i)=>!k||data.corridor[i]===1||loadByRoad[i]<3))
const riding=timedTree(stops['图书馆'],720,true,true)
assert(Object.values(stops).every(v=>isFinite(riding.at[v])))
assert.equal(arrivalAt(450,240,0,true,false),451)
assert.equal(arrivalAt(450,78,1,true,false),451)
assert.equal(arrivalAt(450,78,2,true,true),Infinity)
assert.equal(arrivalAt(719,156,1,false,true,3),723)
assert.equal(arrivalAt(749,78,1,false,true,0),750)
for(const [a,b] of peaks)for(const t of [a,b]){
 assert(arrivalAt(t-.1,200,0,true,true,3)<=arrivalAt(t,200,0,true,true,3))
}
for(const bike of [true,false])for(const peak of [true,false]){
 const t=timedTree(stops['图书馆'],725,bike,peak)
 let hasPush=false
 for(const [u,links] of graph.entries()){
  for(const [v,d,k,i] of links){
   assert(t.at[v]<=arrivalAt(t.at[u],d,k,bike,peak,loadByRoad[i])+1e-7)
   if(t.prev[v]===u){
    assert(!bike||k!==2)
    assert(Math.abs(t.at[v]-arrivalAt(t.at[u],d,k,bike,peak,loadByRoad[i]))<1e-7)
    if(bike&&k===1&&t.push[v]>0)hasPush=true
   }
  }
 }
 if(bike)assert(hasPush)
}
console.log('V2.5 OK')
`)
eval(src+`
// Exhaustive order check, with and without a deadline, for each new mode.
for(const [bike,peak] of [[true,false],[false,true],[true,true]]){
 const model=travelModel(bike,peak)
 for(const depart of [447,575,719,725,734,1049,1064]){
  const start='海棠7号楼',end='丁香14号楼'
  const jobs=['图书馆','信远楼','行政楼','B楼'].map((place,id)=>({id,place,duration:8,after:id===2?[1]:[]}))
  jobs[0].lo=depart+14
  jobs[3].at=depart+45
  let earliest=Infinity
  function enumerate(p,time,left){
   if(!left.length){
    earliest=Math.min(earliest,time+model.leg(p,end,time).travel)
    return
   }
   for(const t of left){
    if(t.after.some(id=>left.some(x=>x.id===id)))continue
    const arrive=time+model.leg(p,t.place,time).travel
    if(t.at!=null&&arrive>t.at)continue
    enumerate(t.place,(t.at??Math.max(arrive,t.lo??0))+t.duration,left.filter(x=>x!==t))
   }
  }
  enumerate(start,depart,jobs)
  assert(Number.isFinite(earliest))
  const run=limit=>schedule(start,depart,end,jobs,78,limit,new Map(),true,model)
  assert.equal(run(earliest).finish,earliest)
  assert(run(earliest-1).error)
 }
}
console.log('42 timed schedule comparisons OK')
`)

eval(src+`
assert.equal(loadByRoad.length,data.edges.length)
assert(loadByRoad.filter(x=>!x).length>900)
assert(data.corridor.every((c,i)=>c!==1||loadByRoad[i]===3))
assert.equal(arrivalAt(475,78,0,false,true,3),476)
assert.equal(arrivalAt(720,78,0,false,true,0),721)
assert(Math.abs(arrivalAt(734,78,0,false,true,3)-(736-1/3))<1e-7)
for(const n of ['A楼','B楼','C楼']){
 const model=travelModel(false,true)
 for(const time of [720,1050])assert(model.leg(n,'海棠餐厅',time).travel>model.leg(n,'海棠餐厅',480).travel)
}
for(const [a,b] of [[720,735],[1050,1065]]){
 assert.equal(arrivalAt(a,78,0,false,true,3),a+3)
 assert.equal(arrivalAt(a,78,0,false,true,2),a+1.7)
 assert.equal(arrivalAt(b,78,0,false,true,3),b+1)
 assert.equal(arrivalAt(a-1,78,0,false,true,3),a)
 assert(Math.abs(arrivalAt(b-1,78,0,false,true,3)-(b+2/3))<1e-7)
}
for(const n of ['A楼','B楼','C楼']){
 const from=stops[n],{prev}=shortest(from)
 for(let v=stops['海棠餐厅'];v!==from;v=prev[v])assert(loadByRoad[graph[v].find(([u])=>u===prev[v])[3]]>0)
 const m=travelModel(false,true)
 console.log(n,[720,735,1050,1065].map(time=>m.leg(n,'海棠餐厅',time).travel))
}
console.log('V2.5.2 OK')
`)
eval(src+`
for(const bike of [false,true]){
 for(const time of [720,735,1050,1065]){
  $('start').value='B楼';$('depart').value='07:30';$('end').value=''
  tasks=[{place:'B楼',at:time-60,duration:60},{place:'海棠餐厅',after:[1],duration:20}]
  tasks[0].id=1;tasks[1].id=2
  for(const enabled of [true,false]){
   $('peak').checked=enabled;mode(bike)
   const leg=lastRoute.rows[1]
   assert.equal(leg.depart,time)
   assert.equal(!!leg.busy,enabled&&[720,1050].includes(time))
   assert.equal(map.innerHTML.includes('class="heat"'),false)
  }
 }
}
console.log('V2.5.3 OK')
`)

eval(pageSource+`
for(let i=0;i<24;i++){
 const home=$('start').value
 cycling=i%2===0;$('peak').checked=i%4<2
 example()
 assert.notEqual($('start').value,home)
 assert(lastRoute&&lastRoute.finish<=1260)
 assert.equal(lastRoute.order.at(-1),$('start').value)
 assert.equal(lastRoute.rows.filter(t=>t.duration).length,tasks.length)
 assert(lastRoute.rows.every(t=>t.at==null||t.at===t.begin))
 assert(lastRoute.rows.every(t=>!t.hi||t.begin>=t.lo&&t.leave<=t.hi))
 const pos=id=>lastRoute.rows.findIndex(t=>t.id===id)
 assert(pos(tasks[4].id)<pos(tasks[5].id))
}
console.log('Random examples OK')
`)
eval(src+`
const initial=parkingAccess()
const road=data.edges.findIndex(([a,b],i)=>data.kinds[i]===2&&initial.root[a]===a&&distance(nodes[a],nodes[b])>5)
assert(road>=0)
const [a,b]=data.edges[road].map(v=>nodes[v])
for(const [name,f] of [['林甲',.15],['林乙',.3]]){
 const p=a.map((x,j)=>x+f*(b[j]-x))
 installPin(name,p,project(p,road),false)
}
rebuild(custom)
for(const peak of [false,true]){
 const model=travelModel(true,peak)
 const jobs=[{place:'林甲',duration:5,id:1},{place:'林乙',duration:7,id:2,after:[1]}]
 const run=(end,limit=1440)=>schedule('B楼',719,end,jobs,78,limit,new Map(),true,model)
 const back=run('B楼'),one=run('')
 const [first,second,last]=back.rows
 assert(first.ride>0&&first.walk>0&&first.park!=null)
 assert.equal(first.park,last.pickup)
 assert.equal(second.ride,0)
 assert.equal(second.park,null)
 assert.equal(second.pickup,null)
 assert(second.walk>0)
 assert.equal(one.finish,second.leave)
 assert.equal(back.finish,one.finish+last.travel)
 assert(run('B楼',back.finish-1).error)
 assert.equal(run('B楼',back.finish).finish,back.finish)
 let total=0
 for(const t of back.rows){
  let now=t.depart,feet=0
  for(let j=1;j<t.path.length;j++){
   const [,d,k,i]=graph[t.path[j-1]].find(e=>e[0]===t.path[j])
   total+=d
   if(k)feet+=d
   now=arrivalAt(now,d,k,!k,peak,loadByRoad[i])
  }
  assert(Math.abs(feet-t.walk)<1e-6)
  assert.equal(Math.ceil(now-t.depart-1e-9),t.travel)
 }
 assert(Math.abs(total-back.best)<1e-6)
 const start=model.leg('林甲','B楼',720,true)
 assert.equal(start.pickup,first.park)
 assert.equal(start.path[0],stops['林甲'])
}
console.log('V2.7 parking, shared access, deadline and timed replay OK')
`)
