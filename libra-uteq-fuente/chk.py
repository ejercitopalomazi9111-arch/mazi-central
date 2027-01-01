import subprocess,glob,re,os
bad=[];tot=0
for f in sorted(glob.glob('dp/*.pdf')):
    x=subprocess.run(['pdftotext','-bbox',f,'-'],capture_output=True,text=True).stdout.split('<page ')[1:]
    tot+=len(x);n=len(__import__('pptx').Presentation(f[:-3]+'pptx').slides)
    if n!=len(x):bad.append((f,'paginas',n,len(x)))
    for i,p in enumerate(x[1:],2):
        W,H=map(float,re.search(r'width="([\d.]+)" height="([\d.]+)"',p).groups());k=H/7.5
        m=max([float(w[1]) for w in re.findall(r'yMin="([\d.]+)"[^>]*yMax="([\d.]+)"',p) if float(w[0])/k<6.98] or [0])/k
        ti=[float(a[1])/k for a in re.findall(r'yMin="([\d.]+)"[^>]*yMax="([\d.]+)"',p) if .6<float(a[0])/k<1.42]
        if m>6.97 or (ti and max(ti)>1.5):bad.append((os.path.basename(f)[:20],i,round(m,2),round(max(ti or[0]),2)))
print(tot,len(bad),bad[:40])
