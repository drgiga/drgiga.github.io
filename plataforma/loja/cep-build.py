import json,glob,os,math,statistics,collections,sys
src=sys.argv[1]; out=sys.argv[2]
recs=[]
for f in sorted(glob.glob(os.path.join(src,'*.json'))):
    j=json.load(open(f))
    cep=j['cep']
    if not cep.isdigit() or len(cep)!=8: continue
    try: lat=float(j.get('latitude') or 'nan'); lng=float(j.get('longitude') or 'nan')
    except: lat=lng=float('nan')
    recs.append(dict(cep=cep,rua=(j.get('logradouro') or '').strip(),bairro=(j.get('bairro') or '').strip(),cid=j['localidade'],uf=j['uf'],lat=lat,lng=lng))
# caixa grande da RMR
def inbox(r): return -8.45<r['lat']<-7.6 and -35.3<r['lng']<-34.75
groups=collections.defaultdict(list)
for r in recs:
    if r['lat']==r['lat'] and inbox(r): groups[(r['cid'],r['bairro'])].append(r)
med={k:(statistics.median(x['lat'] for x in v),statistics.median(x['lng'] for x in v)) for k,v in groups.items() if v}
def km(a,b,c,d): return math.hypot((a-c)*111,(b-d)*110)
dropped=0;filled=0
for r in recs:
    m=med.get((r['cid'],r['bairro']))
    ok=r['lat']==r['lat'] and inbox(r) and (m is None or km(r['lat'],r['lng'],*m)<4)
    if not ok:
        dropped+=1
        if m: r['lat'],r['lng']=m; filled+=1
        else: r['lat']=r['lng']=None
print('coords trocadas',dropped,'preenchidas pelo bairro',filled)
files=collections.defaultdict(list)
for r in recs: files[r['cep'][:2]+('a' if int(r['cep'][2])<5 else 'b')].append(r)
total=0
for p,rs in files.items():
    b=sorted({r['bairro'] for r in rs}); m=sorted({r['cid'] for r in rs})
    bi={x:i for i,x in enumerate(b)}; mi={x:i for i,x in enumerate(m)}
    rows={}
    for r in rs:
        row=[r['rua'],bi[r['bairro']],mi[r['cid']]]
        if r['lat'] is not None: row+= [round(r['lat']*1e4),round(r['lng']*1e4)]
        rows[r['cep'][2:]]=row
    data={'v':1,'uf':'PE','b':b,'m':m,'r':rows}
    s=json.dumps(data,ensure_ascii=False,separators=(',',':'))
    open(os.path.join(out,p+'.json'),'w').write(s); total+=len(s.encode())
    print(p,len(rs),len(s.encode()))
print('total',total)
