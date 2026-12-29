import numpy as np,datetime as D
E0=D.datetime(2000,1,1,12)
hrs=lambda dt:(dt-E0).total_seconds()/3600        # local (+07) hours since J2000 noon local
def pt(d,h):
    a,b=(h.split('.')+['0'])[:2];return hrs(D.datetime.fromisoformat(d))+int(a)+int(b)/60
def parse(v,d):
    v=v.split();o=[]
    for i in range(0,8,2):
        if v[i]!='x':o.append((+1 if i<4 else -1,float(v[i]),pt(d,v[i+1])))
    return o
OBS={}
for l in open('obs.txt'):
    d,vt,pa,nb=l.strip().split('|')
    for s,v in(('VT',vt),('PA',pa),('NB',nb)):OBS.setdefault(s,[]).append((d,parse(v,d)))
OFF=[(a,b,s,parse(v,b)) for a,b,s,v in(l.strip().split('|') for l in open('off.txt'))]
# name: (hour multiple, s,h,p, const, nodal class)
DEF={'SA':(0,0,1,0,77,'1'),'SSA':(0,0,2,0,0,'1'),
'Q1':(15,-3,1,1,270,'O1'),'O1':(15,-2,1,0,270,'O1'),'P1':(15,0,-1,0,270,'1'),'K1':(15,0,1,0,90,'K1'),'J1':(15,1,1,-1,90,'J1'),
'2N2':(30,-4,2,2,0,'M2'),'MU2':(30,-4,4,0,0,'M2'),'N2':(30,-3,2,1,0,'M2'),'NU2':(30,-3,4,-1,0,'M2'),'M2':(30,-2,2,0,0,'M2'),'L2':(30,-1,2,-1,180,'M2'),'S2':(30,0,0,0,0,'1'),'K2':(30,0,2,0,0,'K2')}
COMP={'MO3':('M2','O1'),'MK3':('M2','K1'),'SK3':('S2','K1'),'M4':('M2','M2'),'MN4':('M2','N2'),'MS4':('M2','S2'),'M6':('M2','M2','M2'),'2MS6':('M2','M2','S2'),'2MK5':('M2','M2','K1'),'2MO5':('M2','M2','O1')}
def nod(c,N):
    N=np.radians(N);C,S=np.cos(N),np.sin(N)
    return {'1':(1+0*C,0*C),'M2':(1-.037*C,-2.1*S),'K1':(1.006+.115*C,-8.9*S),'O1':(1.009+.187*C,10.8*S),'K2':(1.024+.286*C,-17.7*S),'J1':(1.013+.168*C,-12.9*S)}[c]
def Z(name,t):
    "complex f*exp(i(V+u)) at local hours t; clock hour is LOCAL"
    t=np.asarray(t,float)
    if name in COMP:
        z=1+0j
        for c in COMP[name]:z=z*Z(c,t)
        return z
    T=(t-7)/24/36525;s=218.3164477+481267.88123421*T;h=280.4664567+36000.76982779*T;p=83.3532465+4069.0137287*T;N=125.04452-1934.136261*T
    m,a,b,c,k,n=DEF[name];f,u=nod(n,N)
    return f*np.exp(1j*np.radians(m*((t+12)%24)+a*s+b*h+c*p+k+u))
VTC={'M2':(.77,38.84),'K1':(.59,312.92),'O1':(.45,263.41),'S2':(.30,80.63),'SA':(.22,354.09),'P1':(.18,308.76),'N2':(.16,15.94),'K2':(.09,94.26),'Q1':(.08,243.03),'SSA':(.05,97.78),'NU2':(.03,21.44),'MK3':(.02,188.56),'2N2':(.02,351.55),'MU2':(.02,319.14),'J1':(.02,351.78),'L2':(.02,60.36),'MO3':(.01,130.47)}
def vt(t,shift=0):
    return sum(a*np.real(Z(n,np.asarray(t)+shift)*np.exp(-1j*np.radians(g))) for n,(a,g) in VTC.items())
def turns(fn,a,b,step=.05):
    t=np.arange(a,b,step);y=fn(t);o=[]
    for i in range(1,len(t)-1):
        if (y[i]-y[i-1])*(y[i+1]-y[i])<=0 and y[i]!=y[i-1]:
            k=1 if y[i]>y[i-1] else -1;den=y[i-1]-2*y[i]+y[i+1];q=.5*(y[i-1]-y[i+1])/den if den else 0
            o.append((k,y[i],t[i]+q*step))
    return o
def score(fn,days,maxgap=4.5):
    dt=[];dh=[];miss=0;n=0
    for d,o in days:
        a=pt(d,'0.0');T=turns(fn,a-6,a+31)
        for k,h,t in o:
            n+=1;c=[(abs(x[2]-t),x) for x in T if x[0]==k]
            if not c or min(c)[0]>maxgap:miss+=1;continue
            x=min(c)[1];dt.append((x[2]-t)*60);dh.append(x[1]-h)
    return np.array(dt),np.array(dh),miss,n
def rep(l,r):
    dt,dh,m,n=r;print(f'{l:34s} n{n} miss{m} | time med|e| {np.median(abs(dt)):.0f} mean|e| {np.mean(abs(dt)):.0f} p90 {np.percentile(abs(dt),90):.0f} bias {np.mean(dt):+.0f} min | height mean|e| {np.mean(abs(dh)):.2f} bias {np.mean(dh):+.2f}')
