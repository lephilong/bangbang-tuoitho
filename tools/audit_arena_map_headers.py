"""Read only the 36-byte headers of public, ordinary .map files at a pinned revision.

This inventories identifiers, not geometry. It does not interpret map chunks or
infer an identity from a filename. The tree JSON is a saved GitHub recursive tree.
"""
import argparse
from concurrent.futures import ThreadPoolExecutor
import hashlib
import json
from pathlib import Path
import re
import struct
import urllib.parse
import urllib.request


def main():
    cli=argparse.ArgumentParser(description=__doc__)
    cli.add_argument('--tree',type=Path,required=True)
    cli.add_argument('--repository',required=True)
    cli.add_argument('--revision',required=True)
    cli.add_argument('--output',type=Path,required=True)
    args=cli.parse_args()
    if not re.fullmatch(r'[A-Za-z0-9_.-]+/[A-Za-z0-9_.-]+',args.repository):
        cli.error('Expected owner/repository')
    if not re.fullmatch(r'[a-f0-9]{40}',args.revision):cli.error('Pin a full revision')
    tree=json.loads(args.tree.read_bytes())
    if tree.get('truncated') is not False:raise ValueError('A complete tree is required')
    rows=[r for r in tree['tree'] if r['type']=='blob' and r['path'].endswith('.map')]

    def read(row):
        path=row['path']
        if '..' in Path(path).parts or path.startswith('/'):raise ValueError('Invalid relative path')
        url='https://raw.githubusercontent.com/'+args.repository+'/'+args.revision+'/'+urllib.parse.quote(path,safe='/')
        result=dict(path=path,url=url,treeBlobSha=row['sha'])
        try:
            request=urllib.request.Request(url,headers={'User-Agent':'BangBang-source-review','Range':'bytes=0-35'})
            with urllib.request.urlopen(request,timeout=15) as response:
                raw=response.read(36)
                result.update(httpStatus=response.status,contentRange=response.headers.get('Content-Range'))
            if len(raw)!=36:raise ValueError('Incomplete header')
            values=struct.unpack('<9i',raw)
            result.update(header=list(values),headerSha256=hashlib.sha256(raw).hexdigest())
        except Exception as exc:
            result.update(error=type(exc).__name__,httpStatus=getattr(exc,'code',result.get('httpStatus')))
        return result

    with ThreadPoolExecutor(max_workers=6) as pool:results=list(pool.map(read,rows))
    report=dict(repository=args.repository,revision=args.revision,treeTruncated=False,
        inspected=len(results),headerBytes=36,geometryRecovered=False,
        candidate130=[r['path'] for r in results if r.get('header',[0,0])[1]==130],
        failures=[r['path'] for r in results if 'error' in r],files=results)
    args.output.write_bytes((json.dumps(report,ensure_ascii=False,indent=2)+'\n').encode())
    print(json.dumps({k:v for k,v in report.items() if k!='files'}))


if __name__=='__main__':main()
