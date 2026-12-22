/* El clima del día del matrimonio, con los datos libres de Open-Meteo (CC BY 4.0, gratis solo sin fines comerciales).
   Si falta mucho: lo normal de esa fecha, sacado de los últimos 10 años. Desde dos semanas antes: el pronóstico.
   A Open-Meteo solo se le manda la comuna y la fecha. Si algo falla devuelve null y la app no muestra nada. */
const CLIMA = (() => {
  const DIAS = 14, AÑOS = 10, HORAS = 6, KEY = "mat_clima";
  const TZ = "America/Santiago", hoy = () => new Date().toLocaleDateString("en-CA", { timeZone: TZ });
  const dia = (f, n) => new Date(Date.parse(f + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10);
  const faltan = f => Math.round((Date.parse(f) - Date.parse(hoy())) / 864e5);
  const leer = () => { try { return JSON.parse(localStorage.getItem(KEY)) || {} } catch (e) { return {} } };
  const pide = async (url, q) => { const r = await fetch(url + "?" + new URLSearchParams(q)); if (!r.ok) throw new Error("clima " + r.status); return r.json() };
  const cielo = c => c === 0 ? "Despejado" : c <= 2 ? "Parcialmente nublado" : c === 3 ? "Nublado" : c <= 48 ? "Neblina" : c <= 57 ? "Llovizna" : c <= 67 || c >= 80 && c <= 82 ? "Lluvia" : c <= 77 || c === 85 || c === 86 ? "Nieve" : "Tormenta";

  /* la comuna es lo último de la dirección: "Camino Real 123, Pirque" */
  async function lugar(direccion) {
    for (const x of String(direccion || "").split(",").map(s => s.trim()).filter(s => s.length > 2 && !/\d/.test(s)).reverse()) {
      const r = await pide("https://geocoding-api.open-meteo.com/v1/search", { name: x, count: 3, language: "es", countryCode: "CL" });
      const p = (r.results || []).find(y => /^(PPL|ADM)/.test(y.feature_code)); if (p) return { nombre: x, latitude: p.latitude, longitude: p.longitude };
    }
    return null;
  }
  async function normal(p, fecha) {
    const y = +hoy().slice(0, 4), md = fecha.slice(4) === "-02-29" ? "-02-28" : fecha.slice(4), fechas = [];
    for (let a = y; fechas.length < AÑOS; a--) if (dia(a + md, 7) <= dia(hoy(), -7)) fechas.push(a + md); /* los datos llegan con unos 5 días de atraso */
    const l = await Promise.all(fechas.map(f => pide("https://archive-api.open-meteo.com/v1/archive", { latitude: p.latitude, longitude: p.longitude, start_date: dia(f, -7), end_date: dia(f, 7), daily: "temperature_2m_max,temperature_2m_min,precipitation_sum", timezone: TZ })));
    const v = k => l.flatMap(r => r.daily[k]).filter(n => n != null), prom = k => { const n = v(k); return Math.round(n.reduce((s, x) => s + x, 0) / n.length) }, ll = v("precipitation_sum");
    return { tipo: "normal", max: prom("temperature_2m_max"), min: prom("temperature_2m_min"), lluvia: ll.filter(n => n >= 1).length / ll.length, años: AÑOS };
  }
  async function pronostico(p, fecha) {
    const r = await pide("https://api.open-meteo.com/v1/forecast", { latitude: p.latitude, longitude: p.longitude, start_date: fecha, end_date: fecha, daily: "weather_code,temperature_2m_max,temperature_2m_min,precipitation_probability_max", hourly: "temperature_2m", timezone: TZ }), d = r.daily;
    if (d.temperature_2m_max[0] == null || d.weather_code[0] == null) return null;
    return { tipo: "pronostico", max: Math.round(d.temperature_2m_max[0]), min: Math.round(d.temperature_2m_min[0]), cielo: cielo(d.weather_code[0]), lluvia: d.precipitation_probability_max[0], horas: r.hourly.temperature_2m };
  }
  return async function (direccion, fecha) {
    const n = faltan(fecha); if (!(n >= 0) || !direccion) return null;
    const cerca = n <= DIAS, k = [cerca ? "p" : "n", direccion, fecha].join("|"), c = leer()[k];
    if (c && Date.now() - c.t < (cerca ? HORAS : 24 * 60) * 36e5) return c.v;
    try {
      const p = await lugar(direccion); if (!p) return null;
      const v = cerca && await pronostico(p, fecha) || await normal(p, fecha); v.lugar = p.nombre;
      const o = Object.entries({ ...leer(), [k]: { t: Date.now(), v } }).sort((a, b) => b[1].t - a[1].t).slice(0, 8); /* se guardan los últimos 8 */
      localStorage.setItem(KEY, JSON.stringify(Object.fromEntries(o))); return v;
    } catch (e) { return null }
  }
})();
