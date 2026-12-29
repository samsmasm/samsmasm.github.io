from fit import *
import json
S6=['M4','MS4','MN4','MO3','MK3','SK3'];K=dict(sh=S6,ridge=.03,rs=.25,sea=True)
for s in('NB','PA'):
    tr=[d for d in OBS[s] if d[0]<'2026-12-10'];te=[d for d in OBS[s] if d[0]>='2026-12-10']
    x=fit(tr,**K);rep(s+' forward test 13-27 Dec',score(model(x,S6,True),te))
    dt,dh,_,_=score(model(x,S6,True),te)
    o=[(a,b,p) for a,b,ss,p in OFF if ss==s and b>='2026-12-10'];r=[];ob=dict(OBS[s])
    for a,b,p in o:
        for k,h,t in ob[b]:
            c=[(abs(q[2]-t),q) for q in p if q[0]==k]
            if c and min(c)[0]<4.5:r.append(abs(min(c)[1][2]-t)*60)
    print('   official same days med',np.median(r),'mean',round(np.mean(r)))
X={s:fit(OBS[s],**K) for s in('NB','PA')};P=(X['NB']+X['PA'])/2
for s in X:rep(s+' in sample',score(model(X[s],S6,True),OBS[s]))
# how far apart are highs and lows errors
for s in('NB','PA'):
    e={1:[],-1:[]}
    D=OBS[s];g=[D[i:i+4] for i in range(0,len(D),4)]
    for b in g:
        f=model(fit([d for d in D if d not in b],**K),S6,True)
        for kk in(1,-1):
            q=score(f,[(d,[o for o in os if o[0]==kk]) for d,os in b]);e[kk]+=list(q[0])
    for kk in e:print(s,'high' if kk>0 else 'low',np.round(np.percentile(np.abs(e[kk]),[50,80,90])))
print('complex transfers',{m:(round(float(np.hypot(P[2+2*i],P[3+2*i])),2),round(float(np.degrees(np.arctan2(P[3+2*i],P[2+2*i]))/dict(M2=28.984,S2=30,N2=28.44,K1=15.041,O1=13.943)[m]),2)) for i,m in enumerate(MAIN)},'mean',P[0],'sea scale',P[1])
f=model(P,S6,True)
for d in('2026-12-28','2026-12-29','2026-12-30','2026-12-31','2027-01-01'):
    a=pt(d,'0.0');print(d,' '.join(f"{'H' if k>0 else 'L'} {int((t-a))%24:02d}:{int(round(((t-a)%1)*60))%60:02d} {h:.2f}" for k,h,t in turns(f,a-1,a+25) if a<=t<a+24))
# range of the model over 3 years
t=np.arange(pt('2026-06-01','0.0'),pt('2029-06-01','0.0'),.25);y=f(t);print('range',y.min(),y.max(),np.percentile(y,[1,50,99]))
# collapse to a plain list of constituents: name, amplitude, phase (deg)
C={}
def add(n,z):C[n]=C.get(n,0)+z
for i,m in enumerate(MAIN):
    tr=P[2+2*i]-1j*P[3+2*i]           # Re(z*(a-ib)) = a Re z + b Im z
    for n in [m]+INF[m]:add(n,tr*VTC[n][0]*np.exp(-1j*np.radians(VTC[n][1])))
for i,n in enumerate(S6):add(n,P[12+2*i]-1j*P[13+2*i])
for n in('SA','SSA'):add(n,P[1]*VTC[n][0]*np.exp(-1j*np.radians(VTC[n][1])))
out=[[n,round(float(abs(z)),4),round(float((-np.degrees(np.angle(z)))%360),2)] for n,z in C.items()]
chk=lambda t:P[0]+sum(a*np.real(Z(n,t)*np.exp(-1j*np.radians(g))) for n,a,g in out)
print('collapse err',np.max(abs(chk(t[:20000])-y[:20000])))
json.dump(dict(mean=round(float(P[0]),4),c=out),open('pmh.json','w'));print(json.dumps(out))
ref=[[int(((tt+0))*1),round(float(f(np.array([float(tt)]))[0]),4)] for tt in (pt('2026-12-29','7.0'),pt('2027-01-15','13.0'),pt('2027-07-01','3.0'))];print(ref)
