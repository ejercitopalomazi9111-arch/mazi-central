import sys,json
from pypdf import PdfReader
p,o=sys.argv[1:];r=PdfReader(p);D={}
for k,v in r.named_destinations.items():
    n=r.get_destination_page_number(v)
    if n is not None:D[k.lstrip('/')]=n+1
json.dump(D,open(o,'w'));print(p,len(D),{k:D[k] for k in('c1','c32','glos','bib') if k in D})
