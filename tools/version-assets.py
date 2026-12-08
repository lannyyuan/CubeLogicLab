"""Set the release revision in HTML and local browser module URLs.
Usage: python3 tools/version-assets.py 0.6.1
Run on each release; do not change the portable case schema version.
"""
import re,sys
from pathlib import Path
v=sys.argv[1]
assert re.fullmatch(r'\d+\.\d+\.\d+',v)
root=Path(__file__).resolve().parents[1]/'dist'
def suffix(m): return m[1]+m[2]+'?v='+v+m[3]
for p in (root/'index.html',root/'lesson.html'):
 s=p.read_text()
 s=re.sub(r'((?:src|href)=["\'])([\w./-]+\.(?:m?js|css|html))(?:\?v=[\d.]+)?(["\'])',suffix,s)
 s=re.sub(r'(<title>Cube Logic Lab)(?: · V[\d.]+)?( · Learn)?</title>',lambda m:m[1]+' · V'+v+(m[2] or '')+'</title>',s)
 s=re.sub(r'SPATIAL REASONING / V[\d.]+','SPATIAL REASONING / V'+v,s)
 if p.name=='index.html':
  s=re.sub(r'<span id="labRelease"[^>]*>.*?</span>','',s)
  s=re.sub(r'<div class="heading">Cube Logic Lab\s*</div>','<div class="heading">Cube Logic Lab <span id="labRelease" data-i18n-ignore style="font-size:11px;font-weight:500;color:#94a4ba">V'+v+'</span></div>',s)
 else:
  s=re.sub(r'<span id="lessonRelease"[^>]*>.*?</span>','',s)
  s=s.replace('<button id="languageToggle"', '<span id="lessonRelease" class="eyebrow" data-i18n-ignore>V'+v+'</span><button id="languageToggle"')
 p.write_text(s)
for p in (root/'js').glob('*.js'):
 s=p.read_text()
 s=re.sub(r'(\bfrom\s+["\'])(\.{1,2}/[\w./-]+\.m?js)(?:\?v=[\d.]+)?(["\'])',suffix,s)
 # The dynamic worker URL is also tied to the release.
 s=re.sub(r"(\.worker\.js)(?:\?v=[\d.]+)?(['\"]\))",r'\g<1>?v='+v+r'\2',s)
 if p.read_text()!=s:p.write_text(s)
(root/'VERSION').write_text(v+'\n')
