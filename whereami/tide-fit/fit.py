from lib import *
MAIN=['M2','S2','N2','K1','O1'];INF={'M2':['NU2','MU2','L2','2N2'],'S2':['K2'],'N2':[],'K1':['P1','J1'],'O1':['Q1']}
SH=['M4','MS4','MN4','MO3','MK3','SK3','M6','2MS6','2MK5','2MO5']
def basis(t,sh,sea):
    "columns: mean, SA scale, then complex transfer (vs Vung Tau) for each main group, then shallow-water terms"
    c=[np.ones(len(t))]
    if sea:c.append(sum(VTC[n][0]*np.real(Z(n,t)*np.exp(-1j*np.radians(VTC[n][1]))) for n in('SA','SSA')))
    for m in MAIN:
        z=sum(VTC[n][0]*Z(n,t)*np.exp(-1j*np.radians(VTC[n][1])) for n in [m]+INF[m]);c+=[z.real,z.imag]
    for n in sh:
        z=Z(n,t);c+=[z.real,z.imag]
    return np.array(c).T
def fit(days,sh=SH,sea=False,ridge=.03,rs=.25,it=6,sT=.4,sH=.10):
    O=[(k,h,t) for _,o in days for k,h,t in o];k=np.array([o[0] for o in O]);h=np.array([o[1] for o in O]);t=np.array([o[2] for o in O])
    e=.02;B=basis(t,sh,sea);dB=(basis(t+e,sh,sea)-basis(t-e,sh,sea))/(2*e);ddB=(basis(t+.5,sh,sea)-2*B+basis(t-.5,sh,sea))/.25
    n0=1+sea;x0=np.zeros(B.shape[1]);x0[0]=0
    if sea:x0[1]=1
    lag=2.6;sp=dict(M2=28.984,S2=30,N2=28.44,K1=15.041,O1=13.943)
    for i,m in enumerate(MAIN):
        a=np.radians(sp[m]*lag);x0[n0+2*i]=np.cos(a);x0[n0+2*i+1]=np.sin(a)
    # ridge: transfer near a pure delay, shallow terms near zero
    pw=np.r_[[0],[12]*sea,np.repeat([VTC[m][0]/rs for m in MAIN],2),np.full(2*len(sh),1/ridge)]
    x=x0.copy();w=np.ones(len(t));wt=np.ones(len(t))
    for _ in range(it):
        cur=np.maximum(.15,abs(ddB@x))
        A=np.r_[B*(w/sH)[:,None],dB*(wt/(cur*sT))[:,None],np.diag(pw*.5)];y=np.r_[h*w/sH,0*h,x0*pw*.5]
        x=np.linalg.lstsq(A,y,rcond=None)[0]
        r=(B@x-h)/sH;w=1/np.sqrt(1+(r/2)**2);rt=(dB@x)/(cur*sT);wt=1/np.sqrt(1+(rt/2)**2)
    return x
def model(x,sh=SH,sea=False):return lambda t:basis(np.asarray(t,float),sh,sea)@x
if __name__=='__main__':
    import itertools
    def cv(s,**k):
        "leave out one ~10 day block at a time"
        D=OBS[s];g=[D[i:i+4] for i in range(0,len(D),4)];r=[[],[],0,0]
        for b in g:
            x=fit([d for d in D if d not in b],**k);q=score(model(x,k.get('sh',SH),k.get('sea',False)),b)
            r[0]+=list(q[0]);r[1]+=list(q[1]);r[2]+=q[2];r[3]+=q[3]
        return np.array(r[0]),np.array(r[1]),r[2],r[3]
    for s in('NB','PA'):
        rep(s+' VT delayed only',score(lambda t:vt(np.asarray(t)-(2 if s=='NB' else 3)),OBS[s]))
        for sh in([],['M4','MS4'],['M4','MS4','MN4','MO3','MK3','SK3'],SH):
            for ri,rs in((.03,.25),(.08,.25),(.08,.6)):
                rep(f'{s} cv shallow{len(sh)} ridge{ri} {rs}',cv(s,sh=sh,ridge=ri,rs=rs))
    print()
    for s in('NB','PA'):
        ob=dict(OBS[s]);r=[[],[],0,0]
        for a,b,ss,p in OFF:
            if ss!=s:continue
            for k,h,t in ob[b]:
                r[3]+=1;c=[(abs(x[2]-t),x) for x in p if x[0]==k]
                if not c or min(c)[0]>4.5:r[2]+=1;continue
                x=min(c)[1];r[0].append((x[2]-t)*60);r[1].append(x[1]-h)
        rep('OFFICIAL 1-4 day ahead '+s,(np.array(r[0]),np.array(r[1]),r[2],r[3]))
