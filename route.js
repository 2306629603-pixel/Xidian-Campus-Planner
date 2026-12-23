const {centers}=data
const nodes=[],edges=[],graph=[],stops={}
function project([x,y],i){
 const [u,v]=data.edges[i], [a,b]=data.nodes[u], [c,d]=data.nodes[v]
 const dx=c-a,dy=d-b
 const t=Math.max(0,Math.min(1,((x-a)*dx+(y-b)*dy)/(dx*dx+dy*dy)))
 const point=[a+t*dx,b+t*dy]
 return {i,t,point,distance:Math.hypot(x-point[0],y-point[1])}
}
function nearby(p){
 return data.edges.map((_,i)=>project(p,i)).sort((a,b)=>a.distance-b.distance)
}
const distance=([x,y],[a,b])=>Math.hypot(x-a,y-b)
const defaults={}
for(const [name,p] of Object.entries(centers)){
 defaults[name]=nearby(p).find(q=>Object.values(defaults).every(r=>distance(q.point,r.point)>3))
}
// 丁香宿舍区优先沿两排楼间的道路落点，避免分配到外围道路。
const lane=data.edges.findIndex(pair=>pair.some(k=>String(data.nodes[k])==='1508,1879')&&pair.some(k=>String(data.nodes[k])==='1208,1724'))
if(lane>=0)for(const num of [14,15]){
 const n='丁香'+num+'号楼'
 defaults[n]=project(centers[n],lane)
}
// Always rebuild from the original roads so moving a pin leaves no stale splits.
function rebuild(custom={}){
 nodes.splice(0,nodes.length,...data.nodes)
 edges.length=0
 const cuts=data.edges.map(()=>[])
 for(const name of Object.keys(centers)){
  const q=custom[name]||defaults[name]
  cuts[q.i].push({...q,name})
 }
 data.edges.forEach(([a,b],i)=>{
  let last=a
  for(const {t,point,name} of cuts[i].sort((x,y)=>x.t-y.t)){
   const id=t===0?a:t===1?b:nodes.push(point)-1
   stops[name]=id
   if(last!==id)edges.push([last,id])
   last=id
  }
  if(last!==b)edges.push([last,b])
 })
 graph.length=0
 for(const p of nodes)graph.push([])
 for(const [a,b] of edges){
  const d=distance(nodes[a],nodes[b])
  graph[a].push([b,d]);graph[b].push([a,d])
 }
}
rebuild()
function shortest(start){
 const d=nodes.map(()=>Infinity),prev=[],seen=[]
 d[start]=0
 for(;;){
  let u=-1
  for(let i=0;i<d.length;i++)if(!seen[i]&&d[i]<(u<0?Infinity:d[u]))u=i
  if(u<0)return {d,prev}
  seen[u]=true
  for(const [v,w] of graph[u])if(d[v]>d[u]+w){d[v]=d[u]+w;prev[v]=u}
 }
}
// Each index represents a visit. Passing a pin on a leg does not consume a visit.
function solve(names,end='',manual=false){
 const visits=names.slice()
 const back=end==='back'
 if(back)visits.push(names[0])
 const final=back?visits.length-1:end?visits.lastIndexOf(end):-1
 const ids=visits.map(n=>stops[n]), cache=new Map()
 const trees=ids.map(id=>{
  if(!cache.has(id))cache.set(id,shortest(id))
  return cache.get(id)
 })
 let best=Infinity,order
 function visit(seq,rest,total){
  if(total>=best)return
  const prev=seq.at(-1)
  if(!rest.length){
   if(final>0){
    if(ids[prev]===ids[final])return
    total+=trees[prev].d[ids[final]]
    seq=[...seq,final]
   }
   if(total<best){best=total;order=seq}
   return
  }
  const tried=new Set()
  for(const j of manual?rest.slice(0,1):rest){
   if(ids[j]===ids[prev]||tried.has(ids[j]))continue
   tried.add(ids[j])
   visit([...seq,j],rest.filter(k=>k!==j),total+trees[prev].d[ids[j]])
  }
 }
 visit([0],ids.map((_,i)=>i).filter(i=>i&&i!==final),0)
 if(!order)return null
 const path=[ids[0]],legs=[]
 for(let i=1;i<order.length;i++){
  let v=ids[order[i]],part=[]
  legs.push(trees[order[i-1]].d[v])
  while(v!==path.at(-1)){part.push(v);v=trees[order[i-1]].prev[v]}
  path.push(...part.reverse())
 }
 return {best,path,legs,order:order.map(i=>visits[i])}
}
