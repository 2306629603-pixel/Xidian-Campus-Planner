const src=require('fs').readFileSync('index.html','utf8').split('<script>')[1].split('</script>')[0]
new Function(src)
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
example()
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
example()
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
