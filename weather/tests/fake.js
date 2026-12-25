// Fake Open-Meteo answers for the tests: forecast (any models, hourly and daily) and air quality.
// Times start at local midnight today, like the real API with timezone=auto.
function seeded(seed) {
  let a = seed >>> 0;
  return () => { a = (a + 0x6d2b79f5) >>> 0; let t = a; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function pad(n) { return String(n).padStart(2, '0'); }
function one(lat, lon, q, ci) {
  const off = Math.round(lon / 15) * 3600;
  const days = +(q.get('forecast_days') || 3);
  const local = new Date(Date.now() + off * 1000);
  const base = Date.UTC(local.getUTCFullYear(), local.getUTCMonth(), local.getUTCDate());
  const times = [], dtimes = [];
  for (let i = 0; i < days * 24; i++) { const t = new Date(base + i * 3600000); times.push(t.toISOString().slice(0, 13) + ':00'); }
  for (let d = 0; d < days; d++) dtimes.push(new Date(base + d * 86400000).toISOString().slice(0, 10));
  const hv = (q.get('hourly') || '').split(',').filter(Boolean);
  const dv = (q.get('daily') || '').split(',').filter(Boolean);
  const models = (q.get('models') || '').split(',').filter(Boolean);
  const hourly = { time: times }, daily = { time: dtimes };
  const warm = 30 - Math.abs(lat) * 0.35;
  const mk = models.length ? models : [''];
  mk.forEach((m, mi) => {
    const R = seeded(ci * 100 + mi * 7 + 1), sfx = m ? '_' + m : '';
    const reach = m === 'meteofrance_seamless' ? 4 * 24 : days * 24; // shorter horizon, like the real one
    const rainHour = 13 + R() * 5, rainAmt = mi % 3 === 0 ? 0 : 1 + R() * 6;
    const col = {};
    for (let i = 0; i < days * 24; i++) {
      const h = i % 24, d = Math.floor(i / 24), di = Math.sin(((h - 9) / 24) * 2 * Math.PI);
      const t = warm + d * 0.3 * (mi - 3) * 0.3 + (mi - 3.5) * 0.3 + 4.5 * di + (R() - 0.5) * 0.4;
      const rh = Math.max(20, Math.min(98, 72 - 14 * di + (mi - 3) * 1.5));
      const pr = Math.max(0, rainAmt * Math.exp(-0.5 * Math.pow((h - rainHour - d * 0.7) / 1.4, 2)) - 0.05);
      const v = {
        temperature_2m: t, relative_humidity_2m: rh, dew_point_2m: t - (100 - rh) / 5, apparent_temperature: t + 3.5 + di,
        precipitation: mi === 3 && pr === 0 ? -0.1 : +pr.toFixed(1), cloud_cover: Math.round(40 + 40 * R()), wind_speed_10m: 6 + 6 * R(), wind_gusts_10m: 14 + 14 * R(),
        shortwave_radiation: h >= 6 && h <= 18 ? Math.round(850 * Math.sin(((h - 6) / 12) * Math.PI)) : 0,
        uv_index: mi === 1 ? (h >= 6 && h <= 18 ? +(9 * Math.sin(((h - 6) / 12) * Math.PI)).toFixed(1) : 0) : null,
        cape: mi === 4 ? null : Math.round(Math.max(0, 900 * di)), surface_pressure: 1009 + mi,
        pm2_5: 20 + 10 * di, us_aqi: Math.round(55 + 15 * di)
      };
      Object.keys(v).forEach((k) => { (col[k] = col[k] || []).push(i < reach && v[k] !== null ? +(+v[k]).toFixed(1) : null); });
    }
    hv.forEach((k) => { hourly[k + sfx] = col[k] || times.map(() => null); });
    const dayAgg = (k, f) => dtimes.map((_, d) => { const s = col[k].slice(d * 24, d * 24 + 24).filter((x) => x !== null); return s.length ? +f(s).toFixed(1) : null; });
    dv.forEach((k) => {
      if (k === 'sunrise' || k === 'sunset') daily[k + sfx] = dtimes.map((t) => t + (k === 'sunrise' ? 'T06:00' : 'T17:45'));
      else if (k === 'temperature_2m_max') daily[k + sfx] = dayAgg('temperature_2m', (s) => Math.max(...s));
      else if (k === 'temperature_2m_min') daily[k + sfx] = dayAgg('temperature_2m', (s) => Math.min(...s));
      else if (k === 'apparent_temperature_max') daily[k + sfx] = dayAgg('apparent_temperature', (s) => Math.max(...s));
      else if (k === 'wind_gusts_10m_max') daily[k + sfx] = dayAgg('wind_gusts_10m', (s) => Math.max(...s));
      else if (k === 'precipitation_sum') daily[k + sfx] = dayAgg('precipitation', (s) => s.reduce((a, b) => a + b, 0));
    });
  });
  const o = { latitude: lat, longitude: lon, utc_offset_seconds: off, hourly };
  if (dv.length) o.daily = daily;
  return o;
}
function fake(url) {
  const u = new URL(url), q = u.searchParams;
  if (/geocoding-api/.test(u.host)) {
    const n = (q.get('name') || '').toLowerCase();
    return n.startsWith('ballarat') ? { results: [{ id: 2174, name: 'Ballarat', latitude: -37.56, longitude: 143.85, country: 'Australia', admin1: 'Victoria' }] } : {};
  }
  const la = q.get('latitude').split(',').map(Number), lo = q.get('longitude').split(',').map(Number);
  const out = la.map((lat, i) => one(lat, lo[i], q, Math.round(lat * 10 + lo[i])));
  return out.length === 1 ? out[0] : out;
}
module.exports = { fake };
