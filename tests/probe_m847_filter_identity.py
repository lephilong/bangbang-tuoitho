import importlib.util,sys,asyncio
from pathlib import Path
repo=Path(__file__).resolve().parent.parent
sys.path.insert(0,str(repo/'tests'))
import audit_m846_skin_pixels as m
import argparse
p=argparse.ArgumentParser(description='Identity ColorMatrix control on original SWF: expected to expose offline Ruffle cache/raster mismatch');p.add_argument('--source-root',type=Path,default=repo/'.work/m846/source');p.add_argument('--output',type=Path,default=repo/'.work/m847/filter-identity');args=p.parse_args()
m.SOURCE_ROOT=args.source_root.resolve();m.OUT=args.output.resolve();m.OUT.mkdir(parents=True,exist_ok=True)
m.SPECS=m.SPECS[:1]
m.FILTERS={'none':None,'identity':[1,0,0,0,0,0,1,0,0,0,0,0,1,0,0,0,0,0,1,0],'freeze':m.FILTERS['freeze']}
asyncio.run(m.main())
