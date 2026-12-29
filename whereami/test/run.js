// node whereami/test/run.js : sun times and compass correction against reference values
// (PyEphem for the sun, the geomagnetism package's WMM 2025 for declination)
const S=require('../sky.js'),assert=require('assert');
const near=(a,b,e,n)=>assert(Math.abs(a-b)<=e,`${n}: ${a} not ${b}`);
{const d=S.day(1798477200e3,1798477200e3+864e5,10.7295,106.709);near(d.rise.time/1e3,1798499393,10,'Saigon rise');near(d.rise.az,113.51,.05,'Saigon rise az');near(d.set.time/1e3,1798540811,10,'Saigon set');near(d.set.az,246.52,.05,'Saigon set az')}
{const d=S.day(1798455600e3,1798455600e3+864e5,-36.8485,174.7622);near(d.rise.time/1e3,1798477358,10,'Auckland rise');near(d.rise.az,120.28,.05,'Auckland rise az');near(d.set.time/1e3,1798530161,10,'Auckland set');near(d.set.az,239.76,.05,'Auckland set az')}
{const d=S.day(1813359600e3,1813359600e3+864e5,51.75,-1.25);near(d.rise.time/1e3,1813376753,10,'Oxford June rise');near(d.rise.az,48.67,.05,'Oxford June rise az');near(d.set.time/1e3,1813436811,10,'Oxford June set');near(d.set.az,311.35,.05,'Oxford June set az')}
const T=Date.UTC(2026,11,29);
near(S.declination(10.7295,106.709,T),-.63,.02,'Saigon declination');
near(S.declination(-36.8485,174.7622,T),20.35,.02,'Auckland declination');
near(S.declination(51.75,-1.25,T),.86,.02,'Oxford declination');
assert.deepEqual(S.day(T,T+864e5,78,15),{rise:null,set:null,up:false});
// Moon: full 2027-01-22 12:17 UTC, new 2027-01-07 20:24 UTC; Saigon to Oxford by WGS84 geodesic
near(S.nextPhase(T,180)/6e4,Date.UTC(2027,0,22,12,17)/6e4,20,'full moon');
near(S.nextPhase(T,0)/6e4,Date.UTC(2027,0,7,20,24)/6e4,20,'new moon');
{const r=S.route(10.7295,106.709,51.752,-1.2577);near(r.az,323.84,.3,'route');near(r.km,10281.8,30,'distance')}
// Tide: same answers as tide-fit/final.py, then real gauge peaks on 27 Dec 2026 (Nha Be 05:00 and 19:00, Phu An 06:00 and 20:00)
const W=require('../tide.js'),vn=(d,h)=>Date.parse(d+'T'+h+':00+07:00');
near(W.level(vn('2026-12-29','07:00')),1.3076,.001,'tide a');near(W.level(vn('2027-01-15','13:00')),-.3508,.001,'tide b');near(W.level(vn('2027-07-01','03:00')),.5333,.001,'tide c');
{const q=W.turns(vn('2026-12-27','00:00'),vn('2026-12-28','00:00')).filter(x=>x.high);assert.equal(q.length,2);near(q[0].time/6e4,vn('2026-12-27','05:30')/6e4,45,'high 1');near(q[1].time/6e4,vn('2026-12-27','19:30')/6e4,45,'high 2')}
console.log('ok');
