from pathlib import Path
from tempfile import TemporaryDirectory
import subprocess, sys
base=Path(__file__).resolve().parent
source=(base/'campus.osm').read_text(encoding='utf8')
with TemporaryDirectory() as tmp:
 for name in ('丁香餐厅','十五号楼','3866964','287806713','1434552854'):
  target=Path(tmp)/'campus.osm'
  target.write_text(source.replace('"'+name+'"','"missing"'),encoding='utf8')
  result=subprocess.run([sys.executable,'-X','utf8',str(base/'build.py')],cwd=tmp,capture_output=True)
  assert result.returncode and b'ValueError' in result.stderr and not (Path(tmp)/'map.js').exists(),(name,result.stderr)
  print(name,'OK')
