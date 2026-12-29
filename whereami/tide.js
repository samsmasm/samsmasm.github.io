// Tide at Phu My Hung, HCMC. Pure functions, no page access. How the numbers were made: tide-fit/README.md
const Tide=(()=>{
const RAD=Math.PI/180,H=36e5,ZONE=7*H;   // the river keeps Vietnam time, whatever the phone says
// [name, size in metres, phase in degrees], fitted to Nha Be and Phu An gauges, Sep to Dec 2026
const MEAN=0.2279,PARTS=[["M2",0.8878,109.1],["NU2",0.0346,91.7],["MU2",0.0231,29.4],["L2",0.0231,130.62],["2N2",0.0231,61.81],["S2",0.3099,148.57],["K2",0.093,162.2],["N2",0.1278,76.84],["K1",0.5562,342.58],["P1",0.1697,338.42],["J1",0.0189,21.44],["O1",0.3873,297.32],["Q1",0.0689,276.94],["M4",0.0469,55.26],["MS4",0.0353,87.15],["MN4",0.0058,118.26],["MO3",0.0362,209.18],["MK3",0.078,267.57],["SK3",0.0172,15.77],["SA",0.1632,354.09],["SSA",0.0371,97.78]];
// clock multiple, then moon s, sun h, perigee p, constant, nodal family
const DEF={SA:[0,0,1,0,77,0],SSA:[0,0,2,0,0,0],Q1:[15,-3,1,1,270,'O1'],O1:[15,-2,1,0,270,'O1'],P1:[15,0,-1,0,270,0],K1:[15,0,1,0,90,'K1'],J1:[15,1,1,-1,90,'J1'],
'2N2':[30,-4,2,2,0,'M2'],MU2:[30,-4,4,0,0,'M2'],N2:[30,-3,2,1,0,'M2'],NU2:[30,-3,4,-1,0,'M2'],M2:[30,-2,2,0,0,'M2'],L2:[30,-1,2,-1,180,'M2'],S2:[30,0,0,0,0,0],K2:[30,0,2,0,0,'K2']};
const COMP={MO3:['M2','O1'],MK3:['M2','K1'],SK3:['S2','K1'],M4:['M2','M2'],MN4:['M2','N2'],MS4:['M2','S2']};
// 18.6-year swing: f=a+b cos N, u=c sin N
const NOD={M2:[1,-.037,-2.1],K1:[1.006,.115,-8.9],O1:[1.009,.187,10.8],K2:[1.024,.286,-17.7],J1:[1.013,.168,-12.9]};
// Metres, on the zero the weather office uses for these gauges
function level(ms){
  const t=(ms+ZONE-Date.UTC(2000,0,1,12))/H,T=(t-7)/24/36525,clock=(((t+12)%24)+24)%24;
  const s=218.3164477+481267.88123421*T,h=280.4664567+36000.76982779*T,p=83.3532465+4069.0137287*T,N=(125.04452-1934.136261*T)*RAD,seen={};
  const one=n=>{
    if(seen[n])return seen[n];
    const [m,a,b,c,k,fam]=DEF[n],q=fam?NOD[fam]:[1,0,0];
    return seen[n]=[q[0]+q[1]*Math.cos(N),m*clock+a*s+b*h+c*p+k+q[2]*Math.sin(N)];
  };
  let y=MEAN;
  for(const [n,A,g] of PARTS){
    let f=1,v=0;for(const c of COMP[n]||[n]){const o=one(c);f*=o[0];v+=o[1]}
    y+=A*f*Math.cos((v-g)*RAD);
  }
  return y;
}
// High and low waters between two times: [{high, time, m}]
function turns(from,to){
  const step=H/10,out=[];let a=level(from-step),b=level(from);
  for(let t=from;t<to;t+=step){
    const c=level(t+step);
    if((b-a)*(c-b)<=0&&b!==a){const d=a-2*b+c,q=d?.5*(a-c)/d:0;out.push({high:b>a,time:t+q*step,m:b-.25*(a-c)*q})}
    a=b;b=c;
  }
  return out;
}
const midnight=ms=>Math.floor((ms+ZONE)/(24*H))*24*H-ZONE;   // start of that day in Vietnam
return {level,turns,midnight,ZONE};
})();
if(typeof module!=='undefined')module.exports=Tide;
