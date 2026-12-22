"""Run in a temporary venv with fonttools and brotli installed."""
from pathlib import Path
import json, urllib.request as web, hashlib
from fontTools import subset
from fontTools.ttLib import TTFont
root=Path(__file__).resolve().parent
chars=set(map(ord,(root/'hanzi.txt').read_text().strip()))
out=root/'fonts'
out.mkdir(exist_ok=True)
def fetch(url):
    with web.urlopen(url,timeout=90) as r: return r.read()
repo='lxgw/LxgwWenKai'
release=json.loads(fetch('https://api.github.com/repos/'+repo+'/releases/latest'))
tag=release['tag_name']
license_data=fetch('https://raw.githubusercontent.com/'+repo+'/'+tag+'/OFL.txt')
assert b'OPEN FONT LICENSE' in license_data.upper()
(out/'OFL.txt').write_bytes(license_data)
report=[release['html_url']]
for weight in ['Regular','Medium']:
    name='LXGWWenKai-'+weight
    asset=next(a for a in release['assets'] if a['name'].lower()==name.lower()+'.ttf')
    url=asset['browser_download_url']
    raw=fetch(url)
    digest='sha256:'+hashlib.sha256(raw).hexdigest()
    if asset.get('digest'): assert asset['digest']==digest
    import io
    font=TTFont(io.BytesIO(raw))
    opt=subset.Options()
    opt.name_IDs=['*']
    opt.name_languages=['*']
    s=subset.Subsetter(options=opt)
    s.populate(unicodes=chars)
    s.subset(font)
    for rec in font['name'].names:
        label={1:'Teahouse Kai',2:weight,3:'TeahouseKai-'+weight+'-'+tag,4:'Teahouse Kai '+weight,6:'TeahouseKai-'+weight,16:'Teahouse Kai',17:weight}.get(rec.nameID)
        if label: rec.string=label.encode(rec.getEncoding())
    font.flavor='woff2'
    path=out/('teahouse-kai-'+weight.lower()+'.woff2')
    font.save(path)
    check=TTFont(path)
    missing=chars-set(check.getBestCmap())
    assert len(missing)<len(chars)*0.1
    report.extend([url,digest,weight+' missing '+str(len(missing))+': '+''.join(map(chr,sorted(missing)))])
(out/'sources.txt').write_text('\n'.join(report))
print('\n'.join(report))
