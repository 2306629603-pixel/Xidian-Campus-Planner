import xml.etree.ElementTree as ET, math,json,collections
root=ET.parse('campus.osm')
P={n.get('id'):(round((float(n.get('lon'))-108.81)*92200),round((34.141-float(n.get('lat')))*111000)) for n in root.findall('node')}
def tags(n):return {t.get('k'):t.get('v') for t in n.findall('tag')}
W=[(n.get('id'),[t.get('ref') for t in n.findall('nd')],tags(n)) for n in root.findall('way')]
def center(a):return [round(sum(v)/len(v)) for v in zip(*(P[i] for i in a))]
CAMPUS='287806713'
ARENA='1434552854'
DORM9='3866964'
border=next(([P[x] for x in a] for i,a,t in W if i==CAMPUS),[])
if len(border)<4 or border[0]!=border[-1]:raise ValueError('校园边界缺失或不闭合，请检查 OSM '+CAMPUS)
def inside(p,border=border):
 x,y=p
 return sum((b>y)!=(d>y) and x<a+(c-a)*(y-b)/(d-b) for (a,b),(c,d) in zip(border,border[1:]))%2
greens=[[P[z] for z in a] for _,a,t in W if len(a)>3 and a[0]==a[-1] and inside(center(a)) and
 (t.get('landuse') in ('grass','forest','meadow') or t.get('natural') in ('wood','scrub') or t.get('leisure') in ('park','garden'))]
def garden_path(u,v):
 x,y=[(a+b)/2 for a,b in zip(P[u],P[v])]
 def clearance(a,b,c,d):
  dx,dy=c-a,d-b
  r=max(0,min(1,((x-a)*dx+(y-b)*dy)/max(1,dx*dx+dy*dy)))
  return math.hypot(x-a-r*dx,y-b-r*dy)
 return any(inside((x,y),g) and all(clearance(*a,*b)>3 for a,b in zip(g,g[1:])) for g in greens)
G=collections.defaultdict(set)
road_kind={}
road_name={}
areas=[];places={}
required=set('图书馆 丁香餐厅 竹园餐厅 海棠餐厅 A楼 B楼 C楼 D楼 E楼 F楼 G楼 信远楼 行政楼 北操场 南操场 网安大楼 新综合楼 大学生活动中心 工程训练中心'.split())
for i,a,t in W:
 if t.get('highway') in 'footway residential service steps path living_street unclassified pedestrian tertiary'.split() and t.get('access') not in ('no','private') and t.get('foot') not in ('no','private') and t.get('area')!='yes':
  for u,v in zip(a,a[1:]):
   if inside(P[u]) and inside(P[v]) and inside(center([u,v])) and P[u]!=P[v]:
    G[u].add(v);G[v].add(u)
    kind=2 if t['highway']=='steps' or t.get('bicycle')=='no' else 1 if t['highway'] in ('footway','path','pedestrian') or t.get('bicycle')=='dismount' else 0
    if kind==1 and not t.get("bicycle") and garden_path(u,v):kind=2
    pair=tuple(sorted((u,v)))
    road_name[pair]=t.get("name","")
    road_kind[pair]=max(kind,road_kind.get(pair,0))
 if not inside(center(a)) or i==CAMPUS:continue
 kind='water' if t.get('natural')=='water' else 'green' if 'leisure' in t or t.get('landuse') in ('grass','forest') else 'block' if 'building' in t else ''
 if i==ARENA:kind='arena'
 if kind and a[0]==a[-1]:areas.append([kind,[P[x] for x in a]])
 name=t.get('name','').replace('西安电子科技大学长安校区','')
 if i==ARENA:places['远望谷体育馆']=a
 if name in required:
  if name in places:raise ValueError('地点重名：'+name)
  places[name]=a
left=set(G);groups=[]
while left:
 q=[left.pop()]
 for u in q:
  for v in sorted(G[u]):
   if v in left:left.remove(v);q.append(v)
 groups.append(q)
if not groups:raise ValueError('未找到校园路网')
nodes=sorted(max(groups,key=len))
omitted=set(G)-set(nodes)
# The snapshot contains four detached stair segments. Reject new disconnected roads.
if any(t.get('highway') in 'footway residential service path living_street unclassified pedestrian tertiary'.split() and omitted.intersection(a) for _,a,t in W):
 raise ValueError('路网断开，请核对孤立道路')
print(f'主路网 {len(nodes)} 个节点，另有 {len(omitted)} 个孤立楼梯节点')
edges=[[j,nodes.index(v)] for j,u in enumerate(nodes) for v in sorted(G[u]) if v>u]

# 9号楼的外轮廓在 OSM 中分为两段，按公共端点连接。
ways={i:a for i,a,t in W}
relation=root.find(f"relation[@id='{DORM9}']")
if relation is None:raise ValueError('缺少九号楼关系 '+DORM9)
outer=[ways[m.get('ref')] for m in relation.findall('member') if m.get('role')=='outer']
if not outer:raise ValueError("缺少九号楼外轮廓")
ring=list(outer.pop(0))
while outer:
 for part in outer:
  if ring[-1] in (part[0],part[-1]):
   ring.extend((part if part[0]==ring[-1] else part[::-1])[1:])
   outer.remove(part)
   break
 else:raise ValueError('九号楼轮廓不连续')
if ring[0]!=ring[-1]:raise ValueError('九号楼轮廓未闭合')
areas.append(['block',[P[u] for u in ring]])
dorms={t.get('name'):a for i,a,t in W if t.get('building')=='dormitory' and inside(center(a))}
dorms['九号楼']=ring
for number,label in enumerate('一 二 三 四 五 六 七 八 九 十 十一 十二 十三 十四 十五'.split(),1):
 zone='竹园' if number<=4 else '海棠' if number<=10 else '丁香'
 if label+'号楼' not in dorms:raise ValueError('缺少宿舍：'+label+'号楼')
 places[f'{zone}{number}号楼']=dorms[label+'号楼']
centers={name:[(min(v)+max(v))/2 for v in zip(*(P[x] for x in a))] for name,a in places.items()}
missing=(required|{'远望谷体育馆'})-centers.keys()
if missing or len(centers)!=35 or sum(n.endswith('号楼') for n in centers)!=15:
 raise ValueError('要求 35 个地点和 15 栋宿舍，缺少：'+'、'.join(sorted(missing)))
for u,v in edges:
 d=math.dist(P[nodes[u]],P[nodes[v]])
 if not math.isfinite(d) or d<=0:raise ValueError(f'无效道路权值 {u}–{v}')
# Only the teaching-area portions of the northern roads, not the whole rings.
corridor=[]
for u,v in edges:
 a,b=nodes[u],nodes[v]
 x,y=center([a,b])
 name=road_name[a,b]
 corridor.append(1 if name=='内环北路' and x<=1816 else 2 if name=='外环北路' and 1447<=x<=1917 else 0)
if not all(k in corridor for k in (1,2)):raise ValueError('未找到 ABC 楼北侧的内外环路段')
open('map.js','w',encoding='utf8').write('const data='+json.dumps(dict(border=border,areas=areas,nodes=[P[u] for u in nodes],edges=edges,corridor=corridor,kinds=[road_kind[nodes[u],nodes[v]] for u,v in edges],centers=centers),ensure_ascii=False))
from pathlib import Path
def read(f):return Path(f).read_text(encoding='utf-8-sig')
Path('index.html').write_text(read('template.html').replace('/*DATA*/',read('map.js')+'\n'+read('route.js')+'\n'+read('schedule.js')),encoding='utf8')
