import xml.etree.ElementTree as ET, math,json,collections
root=ET.parse('campus.osm')
P={n.get('id'):(round((float(n.get('lon'))-108.81)*92200),round((34.141-float(n.get('lat')))*111000)) for n in root.findall('node')}
def tags(n):return {t.get('k'):t.get('v') for t in n.findall('tag')}
W=[(n.get('id'),[t.get('ref') for t in n.findall('nd')],tags(n)) for n in root.findall('way')]
def center(a):return [round(sum(v)/len(v)) for v in zip(*(P[i] for i in a))]
border=next([P[x] for x in a] for i,a,t in W if i=='287806713')
def inside(p):
 x,y=p
 return sum((b>y)!=(d>y) and x<a+(c-a)*(y-b)/(d-b) for (a,b),(c,d) in zip(border,border[1:]))%2
G=collections.defaultdict(set)
areas=[];places={}
for i,a,t in W:
 if t.get('highway') in 'footway residential service steps path living_street unclassified pedestrian tertiary'.split() and t.get('access') not in ('no','private') and t.get('foot') not in ('no','private') and t.get('area')!='yes':
  for u,v in zip(a,a[1:]):
   if inside(P[u]) and inside(P[v]) and inside(center([u,v])) and P[u]!=P[v]:
    G[u].add(v);G[v].add(u)
 if not inside(center(a)) or i=='287806713':continue
 kind='water' if t.get('natural')=='water' else 'green' if 'leisure' in t or t.get('landuse') in ('grass','forest') else 'block' if 'building' in t else ''
 if i=='1434552854':kind='arena'
 if kind and a[0]==a[-1]:areas.append([kind,[P[x] for x in a]])
 name=t.get('name','').replace('西安电子科技大学长安校区','')
 if i=='1434552854':places['远望谷体育馆']=a
 if name in '图书馆 丁香餐厅 竹园餐厅 海棠餐厅 A楼 B楼 C楼 D楼 E楼 F楼 G楼 信远楼 行政楼 北操场 南操场 网安大楼 新综合楼 大学生活动中心 工程训练中心'.split():places[name]=a
left=set(G);groups=[]
while left:
 q=[left.pop()]
 for u in q:
  for v in sorted(G[u]):
   if v in left:left.remove(v);q.append(v)
 groups.append(q)
nodes=sorted(max(groups,key=len));print(len(nodes),len(G))
edges=[[j,nodes.index(v)] for j,u in enumerate(nodes) for v in sorted(G[u]) if v>u]

# 9号楼的外轮廓在 OSM 中分为两段，按公共端点连接。
ways={i:a for i,a,t in W}
relation=root.find("relation[@id='3866964']")
outer=[ways[m.get('ref')] for m in relation.findall('member') if m.get('role')=='outer']
ring=list(outer.pop(0))
while outer:
 for part in outer:
  if ring[-1] in (part[0],part[-1]):
   ring.extend((part if part[0]==ring[-1] else part[::-1])[1:])
   outer.remove(part)
   break
 else:raise ValueError('九号楼轮廓不连续')
assert ring[0]==ring[-1]
areas.append(['block',[P[u] for u in ring]])
dorms={t.get('name'):a for i,a,t in W if t.get('building')=='dormitory' and inside(center(a))}
dorms['九号楼']=ring
for number,label in enumerate('一 二 三 四 五 六 七 八 九 十 十一 十二 十三 十四 十五'.split(),1):
 zone='竹园' if number<=4 else '海棠' if number<=10 else '丁香'
 places[f'{zone}{number}号楼']=dorms[label+'号楼']
centers={name:[(min(v)+max(v))/2 for v in zip(*(P[x] for x in a))] for name,a in places.items()}
open('map.js','w',encoding='utf8').write('const data='+json.dumps(dict(border=border,areas=areas,nodes=[P[u] for u in nodes],edges=edges,centers=centers),ensure_ascii=False))
from pathlib import Path
def read(f):return Path(f).read_text(encoding='utf-8-sig')
Path('index.html').write_text(read('template.html').replace('/*DATA*/',read('map.js')+'\n'+read('route.js')+'\n'+read('schedule.js')),encoding='utf8')
