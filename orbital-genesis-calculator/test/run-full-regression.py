import subprocess
from pathlib import Path
for f in sorted(Path('test').glob('*.cjs')):
 if any(x in f.name for x in ['bench','profile','long-throughput','long-file']): continue
 try:
  r=subprocess.run(['node',str(f)],capture_output=True,text=True,encoding='utf-8',errors='replace',timeout=120)
  print(f.name,r.returncode,flush=True)
  if r.returncode: print(r.stdout[-3000:],r.stderr[-3000:],flush=True)
 except Exception as e: print(f.name,e,flush=True)
print('DONE',flush=True)
