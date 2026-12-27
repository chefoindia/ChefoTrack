import re,sys
sys.path.insert(0,'.')
from or_text import OR
s=open('brochure.html',encoding='utf8').read()
# word order differs in Odia: rewrite the page-12 contact sentence as a whole
old='Call or WhatsApp <b style="color:var(--ink)">Rakesh Biswal</b>, Sales &amp; Marketing — we will set up your company with you, the same day.'
assert s.count(old)==1
s=s.replace(old,'<b style="color:var(--ink)">ରାକେଶ ବିଶ୍ୱାଳ</b> (ସେଲ୍ସ ଓ ମାର୍କେଟିଂ) ଙ୍କୁ କଲ୍ ବା WhatsApp କରନ୍ତୁ — ସେହି ଦିନ ଆପଣଙ୍କ ସହ କମ୍ପାନୀ ସେଟଅପ୍ କରିଦେବୁ।')
s=s.replace('<html lang="en">','<html lang="or">').replace('<title>ChefoTrack — Brochure</title>','<title>ChefoTrack — ଓଡ଼ିଆ ବ୍ରୋସର୍</title>')
s=s.replace('family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800','family=Noto+Sans+Oriya:wght@300;400;500;600;700;800&family=Plus+Jakarta+Sans:wght@300;400;500;600;700;800')
s=s.replace('</style>','''
  /* Odia edition: Odia glyphs from Noto Sans Oriya, roomier lines for the vowel signs, no tight tracking */
  body{ font-family:"Plus Jakarta Sans","Noto Sans Oriya","Nirmala UI",sans-serif; line-height:1.62; }
  *{ letter-spacing:0 !important; }
  .title{ line-height:1.28; }
  h1,h3{ line-height:1.32; }
  .cover h1{ font-size:25pt; line-height:1.34; margin-top:18mm; }
  .cover .sub{ font-size:10.6pt; }
</style>''',1)
s=s.replace('img/t/task-en.jpg','img/t/task-or.jpg').replace('img/t/billing-en.jpg','img/t/billing-or.jpg')  # pictures with Odia text
s=s.replace('<div class="crop" style="height:80mm"><img src="img/s/portal-history.jpg"','<div class="crop" style="height:72mm"><img src="img/s/portal-history.jpg"')
import html as H
miss=[]
out=[];pos=0;skip=0
for m in re.finditer(r'<[^>]+>',s):
    text=s[pos:m.start()]
    if text.strip() and not skip:
        norm=' '.join(H.unescape(text).split())
        icon=re.match(r'(\{\{i:[a-z0-9-]+\}\})\s*(.*)$',norm)
        if icon and icon.group(2) in OR:
            text=text.replace(text.strip(),icon.group(1)+' '+H.escape(OR[icon.group(2)],quote=False))
        elif icon and icon.group(2):
            miss.append(norm)
        elif norm in OR:
            lead=text[:len(text)-len(text.lstrip())]; trail=text[len(text.rstrip()):]
            text=lead+H.escape(OR[norm],quote=False)+trail
        elif re.search('[A-Za-z]{3}',norm)  and norm not in ('Chefo','Track','ChefoTrack','ChefoTrack Owner','ChefoTrack Field','ChefoTrack Owner · ChefoTrack Field','₹99','+91 99381 79834','24×7'):
            miss.append(norm)
    out.append(text); tag=m.group(0); out.append(tag); pos=m.end()
    t=tag.lower()
    if re.match(r'<(style|script|svg)\b',t): skip+=1
    elif re.match(r'</(style|script|svg)>',t): skip-=1
out.append(s[pos:])
open('brochure-or.html','w',encoding='utf8').write(''.join(out))
print('untranslated:',len(miss)); print('\n'.join(dict.fromkeys(miss)))
