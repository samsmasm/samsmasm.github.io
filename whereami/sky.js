// Sun and compass maths for /whereami. Pure functions, no page access. Tests: node test/run.js
const Sky=(()=>{
const R=Math.PI/180,DAY=864e5,mod=(a,n)=>((a%n)+n)%n;

// Where the sun is (degrees). az: clockwise from true north. alt: above the horizon, no refraction.
function sun(ms,lat,lon){
  const d=ms/DAY-10957.5;
  const g=(357.529+.98560028*d)*R,q=280.459+.98564736*d;
  const L=(q+1.915*Math.sin(g)+.02*Math.sin(2*g))*R,e=(23.439-3.6e-7*d)*R;
  const ra=Math.atan2(Math.cos(e)*Math.sin(L),Math.cos(L)),dec=Math.asin(Math.sin(e)*Math.sin(L));
  const H=(mod(18.697374558+24.06570982441908*d,24)*15+lon)*R-ra,p=lat*R;
  return {
    alt:Math.asin(Math.sin(p)*Math.sin(dec)+Math.cos(p)*Math.cos(dec)*Math.cos(H))/R,
    az:mod(Math.atan2(-Math.cos(dec)*Math.sin(H),Math.sin(dec)*Math.cos(p)-Math.cos(dec)*Math.cos(H)*Math.sin(p))/R,360)
  };
}

// First upward and downward crossing of zero by f between two times
function cross(f,from,to){
  const out={rise:null,set:null,up:f(from)>0},step=3e5;
  for(let t=from;t<to;t+=step){
    let a=t,b=Math.min(t+step,to);const up=f(b)>0;
    if((f(a)>0)===up)continue;
    while(b-a>500){const m=(a+b)/2;if((f(m)>0)===up)b=m;else a=m}
    const k=up?'rise':'set';
    if(!out[k])out[k]={time:b};
  }
  return out;
}
// Sunrise and sunset. The sun's top edge touches the horizon at -0.833 degrees.
const EDGE=-.833;
function day(from,to,lat,lon){
  const o=cross(t=>sun(t,lat,lon).alt-EDGE,from,to);
  for(const k of ['rise','set'])if(o[k])o[k].az=sun(o[k].time,lat,lon).az;
  return o;
}
// Times when the sun is between two heights, to the minute. part: morning, evening, midday or midnight
function bands(from,to,lat,lon,lo,hi){
  const out=[],alt=t=>sun(t,lat,lon).alt;let a=null;
  for(let t=from;t<=to+6e4;t+=6e4){
    const h=alt(t),inside=t<=to&&h>=lo&&h<=hi;
    if(inside&&a===null)a=t;
    if(!inside&&a!==null){
      const b=t-6e4,h0=alt(a),h1=alt(b),m=alt((a+b)/2);
      out.push({from:a,to:b,az:sun((a+b)/2,lat,lon).az,part:m>h0&&m>h1?'midday':m<h0&&m<h1?'midnight':h1>h0?'morning':'evening'});a=null;
    }
  }
  return out;
}

// The moon: Astronomical Almanac low-precision series, good to about 0.3 degrees.
// alt is as seen from the ground. lit: 0 to 1. age: degrees past new moon. tilt: which way the lit
// edge faces as you look at it, degrees clockwise from straight up.
function moon(ms,lat,lon){
  const d=ms/DAY-10957.5,T=d/36525,S=(a,b)=>Math.sin((a+b*T)*R),C=(a,b)=>Math.cos((a+b*T)*R);
  const l=(218.32+481267.881*T+6.29*S(135,477198.87)-1.27*S(259.3,-413335.36)+.66*S(235.7,890534.22)+.21*S(269.9,954397.74)-.19*S(357.5,35999.05)-.11*S(186.5,966404.03));
  const b=(5.13*S(93.3,483202.02)+.28*S(228.2,960400.89)-.28*S(318.3,6003.15)-.17*S(217.6,-407332.21))*R;
  const px=.9508+.0518*C(135,477198.87)+.0095*C(259.3,-413335.36)+.0078*C(235.7,890534.22)+.0028*C(269.9,954397.74);
  const L=l*R,e=(23.439-3.6e-7*d)*R;
  const x=Math.cos(b)*Math.cos(L),y=Math.cos(e)*Math.cos(b)*Math.sin(L)-Math.sin(e)*Math.sin(b),z=Math.sin(e)*Math.cos(b)*Math.sin(L)+Math.cos(e)*Math.sin(b);
  const H=(mod(18.697374558+24.06570982441908*d,24)*15+lon)*R-Math.atan2(y,x),dec=Math.asin(z),p=lat*R;
  const h=Math.asin(Math.sin(p)*Math.sin(dec)+Math.cos(p)*Math.cos(dec)*Math.cos(H));
  const az=mod(Math.atan2(-Math.cos(dec)*Math.sin(H),Math.sin(dec)*Math.cos(p)-Math.cos(dec)*Math.cos(H)*Math.sin(p))/R,360);
  const g=(357.529+.98560028*d)*R,sl=280.459+.98564736*d+1.915*Math.sin(g)+.02*Math.sin(2*g);
  const age=mod(l-sl,360),alt=h/R-px*Math.cos(h);
  const s=sun(ms,lat,lon),sa=s.alt*R,ma=alt*R,da=(s.az-az)*R;
  return {alt,az,px,age,lit:(1-Math.cos(b)*Math.cos(age*R))/2,
    tilt:Math.atan2(Math.cos(sa)*Math.sin(da),Math.sin(sa)*Math.cos(ma)-Math.cos(sa)*Math.sin(ma)*Math.cos(da))/R};
}
const moonUp=m=>m.alt+.567+.2725*m.px;
function moonDay(from,to,lat,lon){
  const o=cross(t=>moonUp(moon(t,lat,lon)),from,to);
  for(const k of ['rise','set'])if(o[k])o[k].az=moon(o[k].time,lat,lon).az;
  return o;
}
// Next time the moon reaches an age (0 new, 180 full)
function nextPhase(ms,age){
  const f=t=>mod(moon(t,0,0).age-age+180,360)-180;
  let a=ms;while(!(f(a)<0&&f(a+DAY/4)>=0&&f(a)>-90))a+=DAY/4;
  let b=a+DAY/4;while(b-a>3e4){const m=(a+b)/2;if(f(m)>=0)b=m;else a=m}
  return b;
}

// Shortest route over the globe (az, km) and the steady heading a flat Mercator map shows (flat)
function route(lat1,lon1,lat2,lon2){
  const a=lat1*R,b=lat2*R,dl=(mod(lon2-lon1+180,360)-180)*R;
  const x=Math.cos(a)*Math.sin(b)-Math.sin(a)*Math.cos(b)*Math.cos(dl),y=Math.sin(dl)*Math.cos(b);
  const c=Math.atan2(Math.hypot(x,y),Math.sin(a)*Math.sin(b)+Math.cos(a)*Math.cos(b)*Math.cos(dl));
  const M=v=>Math.log(Math.tan(Math.PI/4+Math.max(-1.5706,Math.min(1.5706,v))/2));
  return {az:mod(Math.atan2(y,x)/R,360),km:c*6371.009,flat:mod(Math.atan2(dl,M(b)-M(a))/R,360)};
}

// World Magnetic Model 2025 (NOAA, public domain), good to the end of 2029.
// Order: n(n+1)/2+m. G, H in nT; g, h change per year.
const G=[0,-29351.8,-1410.8,-2556.6,2951.1,1649.3,1361,-2404.1,1243.8,453.6,895,799.5,55.7,-281.1,12.1,-233.2,368.9,187.2,-138.7,-142,20.9,64.4,63.8,76.9,-115.7,-40.9,14.9,-60.7,79.5,-77,-8.8,59.3,15.8,2.5,-11.1,14.2,23.2,10.8,-17.5,2,-21.7,16.9,15,-16.8,0.9,4.6,7.8,3,-0.2,-2.5,-13.1,2.4,8.6,-8.7,-12.9,-1.3,-6.4,0.2,2,-1,-0.6,-0.9,1.5,0.9,-2.7,-3.9,2.9,-1.5,-2.5,2.4,-0.6,-0.1,-0.6,-0.1,1.1,-1,-0.2,2.6,-2,-0.2,0.3,1.2,-1.3,0.6,0.6,0.5,-0.1,-0.4,-0.2,-1.3,-0.7],
H=[0,0,4545.4,0,-3133.6,-815.1,0,-56.6,237.5,-549.5,0,278.6,-133.9,212,-375.6,0,45.4,220.2,-122.9,43,106.1,0,-18.4,16.8,48.8,-59.8,10.9,72.7,0,-48.9,-14.4,-1,23.4,-7.4,-25.1,-2.3,0,7.1,-12.6,11.4,-9.7,12.7,0.7,-5.2,3.9,0,-24.8,12.2,8.3,-3.3,-5.2,7.2,-0.6,0.8,10,0,3.3,0,2.4,5.3,-9.1,0.4,-4.2,-3.8,0.9,-9.1,0,0,2.9,-0.6,0.2,0.5,-0.3,-1.2,-1.7,-2.9,-1.8,-2.3,0,-1.3,0.7,1,-1.4,0,0.6,-0.1,0.8,0.1,-1,0.1,0.2],
g=[0,12,9.7,-11.6,-5.2,-8,-1.3,-4.2,0.4,-15.6,-1.6,-2.4,-6,5.6,-7,0.6,1.4,0,0.6,2.2,0.9,-0.2,-0.4,0.9,1.2,-0.9,0.3,0.9,0,-0.1,-0.1,0.5,-0.1,-0.8,-0.8,0.8,-0.1,0.2,0,0.5,-0.1,0.3,0.2,0,0.2,0,-0.1,0.1,0.3,-0.3,0,0.3,-0.1,0.1,-0.1,0.1,0,0.1,0.1,0,-0.3,0,-0.1,-0.1,0,0,0,0,0,0,0,-0.1,0,0,-0.1,-0.1,-0.1,-0.1,0,0,0,0,0,0,0.1,0,0,0,-0.1,0,-0.1],
h=[0,0,-21.5,0,-27.7,-12.1,0,4,-0.3,-4.1,0,-1.1,4.1,1.6,-4.4,0,-0.5,2.2,0.4,1.7,1.9,0,0.3,-1.6,-0.4,0.9,0.7,0.9,0,0.6,0.5,-0.8,0,-1,0.6,-0.2,0,-0.2,0.5,-0.4,0.4,-0.5,-0.6,0.3,0.2,0,-0.3,0.3,-0.3,0.3,0.2,-0.1,-0.2,0.4,0.1,0,0,0,-0.2,0.1,-0.1,0.1,0,-0.1,0.2,0,0,0,0.1,0,0.1,0,0,0.1,0,0,0,0,0,0,0,-0.1,0.1,0,0,0,0,0,0,0,-0.1];
// Degrees that magnetic north sits east of true north.
function declination(lat,lon,ms){
  const yr=(ms-Date.UTC(2025,0,1))/(365.25*DAY),p=lat*R,l=lon*R;
  const A=6378.137,E2=.00669437999014,N=A/Math.sqrt(1-E2*Math.sin(p)**2);
  const x=N*Math.cos(p),z=N*(1-E2)*Math.sin(p),r=Math.hypot(x,z);
  const ct=z/r,st=Math.max(1e-9,x/r),psi=Math.asin(ct)-p;
  const P=[1],D=[0],i=(n,m)=>n*(n+1)/2+m;
  let X=0,Y=0,Z=0;
  for(let n=1;n<=12;n++){
    const q=(6371.2/r)**(n+2);
    for(let m=0;m<=n;m++){
      const k=i(n,m);
      if(m===n){
        const s=n===1?1:Math.sqrt(1-1/(2*n)),j=i(n-1,n-1);
        P[k]=s*st*P[j];D[k]=s*(st*D[j]+ct*P[j]);
      }else{
        const a=i(n-1,m),b=i(n-2,m),s=Math.sqrt((n-1)**2-m*m),w=Math.sqrt(n*n-m*m),has=m<=n-2;
        P[k]=((2*n-1)*ct*P[a]-(has?s*P[b]:0))/w;
        D[k]=((2*n-1)*(ct*D[a]-st*P[a])-(has?s*D[b]:0))/w;
      }
      const gg=G[k]+yr*g[k],hh=H[k]+yr*h[k],c=Math.cos(m*l),s=Math.sin(m*l),v=gg*c+hh*s;
      X+=q*v*D[k];Y+=q*m*(gg*s-hh*c)*P[k]/st;Z-=q*(n+1)*v*P[k];
    }
  }
  return Math.atan2(Y,X*Math.cos(psi)-Z*Math.sin(psi))/R;
}
return {sun,day,bands,moon,moonUp,moonDay,nextPhase,route,declination,mod};
})();
if(typeof module!=='undefined')module.exports=Sky;
