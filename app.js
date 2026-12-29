/* App matrimonios, primera etapa. Sale de la maqueta aprobada: mismas pantallas, ahora con datos reales.
   Sin pagos: los aportes quedan registrados como prueba. La casa está hecha en Blender y siempre se ve en foto.
   casa/<vista>/ trae la casa vacía y las capas de cada regalo; casa/capas.js dice dónde va cada una. regalos/ trae la foto de cada regalo para la lista. */
const VISTAS = { piso1: { name: "Piso 1", src: "casa/piso1/vacio.webp" }, piso2: { name: "Piso 2", src: "casa/piso2/vacio.webp" }, patio: { name: "Patio", src: "casa/patio/vacio.webp" } };
/* c: centro de la pieza, s: lado del cuadro que se muestra al abrirla, e: dónde va su letrero si no es el centro. La casa mide 1024 por lado. */
const ROOMS = {
  living: { name: "Living", v: "piso1", c: [288, 430], s: 476 },
  cocina: { name: "Cocina y comedor", v: "piso1", c: [655, 545], s: 500, e: [585, 590] },
  entrada: { name: "Entrada", v: "piso1", c: [475, 262], s: 340 },
  logia: { name: "Logia", v: "piso1", c: [868, 540], s: 330, e: [865, 500] },
  dorm: { name: "Dormitorio", v: "piso2", c: [262, 430], s: 440 },
  bano: { name: "Baño", v: "piso2", c: [655, 385], s: 290 },
  pieza: { name: "Pieza de invitados", v: "piso2", c: [835, 545], s: 380 },
  estar: { name: "Sala de estar", v: "piso2", c: [545, 660], s: 450 },
  patio: { name: "Terraza", v: "patio", c: [640, 380], s: 540 },
  jardin: { name: "Jardín", v: "patio", c: [440, 590], s: 600 }
};
const vistaDe = k => ROOMS[k] ? ROOMS[k].v : null, enVista = g => !!g.at && vistaDe(g.room) === S.vista;
/* Dónde está el objeto de cada regalo: [x, y, ancho, alto], y su punto: [x, y, medio ancho, medio alto] */
const TIPO = { s: "-sombra", a: "-apoyo", r: "", f: "-frente" }, OBJ = {}, PARTES = {};
for (const v in CAPAS) CAPAS[v].forEach(l => { l.src = `casa/${v}/${l.k}${TIPO[l.t]}.webp`; (PARTES[l.k] = PARTES[l.k] || []).push(l.src); if (l.t === "r") OBJ[l.k] = l.c });
const PUNTO = { planta: [141, 408], veladores: [262, 322] };
const puntoDe = k => { const o = OBJ[k], p = PUNTO[k]; return o ? [p ? p[0] : o[0] + o[2] / 2, p ? p[1] : o[1] + o[3] / 2, Math.max(15, o[2] / 2), Math.max(15, o[3] / 2)] : null };
/* Lo que existe dibujado en la casa. Los novios eligen cuáles van en su lista y les ponen precio. */
const CAT = [
  ["sofa", "living", "Sofá", 1], ["sillon", "living", "Sillón", 1], ["tele", "living", "Televisor", 1], ["centro", "living", "Mesa de centro", 0], ["librero", "living", "Librero", 0], ["planta", "living", "Plantas", 0],
  ["comedor", "cocina", "Mesa y sillas de comedor", 1], ["florero", "cocina", "Florero", 0], ["refrigerador", "cocina", "Refrigerador", 1], ["horno", "cocina", "Cocina y horno", 1], ["campana", "cocina", "Campana", 0], ["vajilla", "cocina", "Vajilla y copas", 0],
  ["pisos", "cocina", "Pisos de la isla", 0], ["tetera", "cocina", "Tetera", 0], ["batidora", "cocina", "Batidora", 0], ["viaje", "entrada", "Luna de miel", 1],
  ["lavadora", "logia", "Lavadora", 1], ["aspiradora", "logia", "Aspiradora", 0], ["plancha", "logia", "Plancha", 0],
  ["cama", "dorm", "Cama", 1], ["comoda", "dorm", "Cómoda", 0], ["veladores", "dorm", "Lámparas de velador", 0], ["alfombra", "dorm", "Alfombra", 0], ["cuadro", "dorm", "Cuadro", 0],
  ["escritorio", "pieza", "Escritorio", 0], ["cama2", "pieza", "Cama de invitados", 1], ["librero2", "pieza", "Librero bajo", 0], ["toallas", "bano", "Juego de toallas", 0], ["espejo", "bano", "Espejo", 0],
  ["sofacama", "estar", "Sofá cama", 1], ["divan", "estar", "Diván", 1], ["tocadiscos", "estar", "Tocadiscos", 0], ["parlante", "estar", "Parlante", 0], ["lampara", "estar", "Lámpara de pie", 0],
  ["mesapatio", "patio", "Comedor de exterior", 1], ["quitasol", "patio", "Quitasol", 0], ["parrilla", "patio", "Parrilla", 1],
  ["reposeras", "jardin", "Reposeras", 1], ["fogon", "jardin", "Fogón", 0], ["hamaca", "jardin", "Hamaca", 0], ["cortadora", "jardin", "Cortadora de pasto", 0]
].map(([key, room, name, multi]) => ({ key, room, name, multi: !!multi, at: puntoDe(key) }));
const CATK = Object.fromEntries(CAT.map(c => [c.key, c]));

const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s), clp = n => "$" + Math.round(n).toLocaleString("es-CL");
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
const store = (k, v) => v === undefined ? JSON.parse(localStorage.getItem(k) || "null") : localStorage.setItem(k, JSON.stringify(v));
const DISP = store("mat_disp") || (store("mat_disp", crypto.randomUUID()), store("mat_disp"));
let MIS = store("mat_mis") || {};
const saveMis = () => store("mat_mis", MIS);

const S = { slug: null, asGuest: false, tab: "home", vista: "piso1", room: null, gift: null, step: "gift", amount: null, name: store("mat_nombre") || "", filter: "all", gf: "all", elegidos: new Set(), abiertos: new Set(), recien: null, antes: null, cara: "gente", mesa: null, pz: null, trivia: null, pending: null, design: 0, saved: "" };
let D = null, W = null, G = [];
const clave = () => S.slug && MIS[S.slug] && MIS[S.slug].clave || null;
const mode = () => !S.slug ? "home" : clave() && !S.asGuest ? "couple" : "guest";
const pct = g => Math.min(1, g.got / g.price), byId = id => G.find(g => g.id === id || g.key === id), isDone = g => pct(g) >= 1, hid = g => g.key || g.id;
const roomName = g => ROOMS[g.room] ? ROOMS[g.room].name : FUERA[g.room] || "Otros regalos";
const total = () => G.reduce((a, g) => a + g.got, 0);
const days = (w = W) => { const h = new Date(); return Math.max(0, Math.round((Date.parse(w.fecha + "T00:00:00Z") - Date.UTC(h.getFullYear(), h.getMonth(), h.getDate())) / 864e5)) };
const fdate = (w = W, y = true) => new Intl.DateTimeFormat("es-CL", { weekday: "long", day: "numeric", month: "long", ...(y ? { year: "numeric" } : {}), timeZone: "UTC" }).format(new Date(w.fecha + "T12:00:00Z")).replace(",", "");
const cap = t => t[0].toUpperCase() + t.slice(1), dnum = (w = W) => w.fecha.split("-").reverse().map((x, i) => i === 2 ? x.slice(2) : x);
const faltan = (w = W) => { const n = days(w); return n === 0 ? yaFue(w) ? "Ya fue" : "Es hoy" : n === 1 ? "Falta 1 día" : `Faltan ${n} días` };
const linkInv = () => location.origin + location.pathname + "#/m/" + S.slug;
const linkPersonal = g => linkInv() + "/" + g.clave;
const linkNov = () => location.origin + location.pathname + "#/n/" + S.slug + "/" + clave();

const ICON = {
  caja: '<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3 9h18V6H3zM12 6v14M12 6c-1-3-5-3-4 0M12 6c1-3 5-3 4 0"/>',
  sillon: '<path d="M7 11V8a3 3 0 013-3h4a3 3 0 013 3v3"/><path d="M4 12a2 2 0 014 0v3h8v-3a2 2 0 014 0v6H4z"/><path d="M7 18v2M17 18v2"/>', refrigerador: '<rect x="6" y="3" width="12" height="18" rx="2"/><path d="M6 10h12M9 6v2M9 13v3"/>',
  batidora: '<path d="M6 5h11a2.5 2.5 0 010 5H9V5"/><path d="M7 10v7H5v3h14v-3H9"/><path d="M12 13h6a3 3 0 01-6 0z"/>', tocadiscos: '<rect x="3" y="6" width="18" height="13" rx="2"/><circle cx="10" cy="12.5" r="4"/><path d="M18 9v5l-2 2"/>', divan: '<path d="M4 9v9M4 13h13a3 3 0 013 3v2M4 16h16M6 13V9h4v4"/>',
  viaje: '<rect x="5" y="7" width="14" height="13" rx="2"/><path d="M9 7V4h6v3M9 11v5M15 11v5"/>',
  toallas: '<path d="M8 9H4V6a2 2 0 014 0v12h10V6a2 2 0 00-2-2H6"/><path d="M8 15h10"/>', espejo: '<circle cx="12" cy="10" r="6"/><path d="M12 16v4M8 20h8"/>',
  sofacama: '<path d="M5 11V8a2 2 0 012-2h10a2 2 0 012 2v3"/><path d="M3 12a2 2 0 014 0v3h10v-3a2 2 0 014 0v5H3z"/><path d="M6 17v2M18 17v2"/>', parlante: '<rect x="7" y="3" width="10" height="18" rx="2"/><circle cx="12" cy="14" r="3"/><circle cx="12" cy="7.5" r="1"/>',
  lampara: '<path d="M9 3h6l3 8H6z"/><path d="M12 11v9M8 20h8"/>', lavadora: '<rect x="5" y="3" width="14" height="18" rx="2"/><circle cx="12" cy="13" r="4"/><path d="M8 6.5h2"/>',
  aspiradora: '<path d="M14 3l-3 14"/><rect x="6" y="17" width="9" height="4" rx="1.5"/><path d="M14 3h4"/>', plancha: '<path d="M4 17h16l-1.5-6a3 3 0 00-3-2H9a5 5 0 00-5 5z"/><path d="M9 9V7h7"/>', parrilla: '<path d="M5 9h14a7 7 0 01-14 0z"/><path d="M9 15l-2 6M15 15l2 6M9 6V4M12 6V3M15 6V4"/>',
  mail: '<rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 8l9 6 9-6"/>', mesa: '<circle cx="12" cy="12" r="4.5"/><circle cx="12" cy="3.5" r="1.2"/><circle cx="12" cy="20.5" r="1.2"/><circle cx="3.5" cy="12" r="1.2"/><circle cx="20.5" cy="12" r="1.2"/>',
  nota: '<path d="M9 18V5l11-2v13"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="17.5" cy="16" r="2.5"/>', guia: '<path d="M9 6h11M9 12h11M9 18h11"/><path d="M3 6l1.5 1.5L7 5M3 12l1.5 1.5L7 11M3 18l1.5 1.5L7 17"/>',
  cal: '<rect x="3.5" y="5" width="17" height="15" rx="2"/><path d="M3.5 10h17M8 3v4M16 3v4"/>', gente: '<circle cx="9" cy="8" r="3.5"/><path d="M2.5 20a6.5 6.5 0 0113 0M16 4.8a3.5 3.5 0 010 6.4M18 14.5a6.5 6.5 0 013.5 5.5"/>',
  home: '<path d="M4 11l8-7 8 7v8a1 1 0 01-1 1h-4v-6h-6v6H5a1 1 0 01-1-1z"/>', list: '<path d="M8 6h12M8 12h12M8 18h12"/><circle cx="4" cy="6" r="1"/><circle cx="4" cy="12" r="1"/><circle cx="4" cy="18" r="1"/>',
  book: '<path d="M12 20s-7-4.4-7-10a4 4 0 017-2.6A4 4 0 0119 10c0 5.6-7 10-7 10z"/>', chart: '<path d="M4 20V10M10 20V4M16 20v-7M21 20H3"/>', mas: '<circle cx="5" cy="12" r="1.4"/><circle cx="12" cy="12" r="1.4"/><circle cx="19" cy="12" r="1.4"/>'
};
const svg = k => `<svg viewBox="0 0 24 24" aria-hidden="true">${ICON[k]}</svg>`;
const BACK = '<svg width="11" height="11" viewBox="0 0 16 16" aria-hidden="true" style="margin-right:3px"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const CHECK = '<svg width="13" height="13" viewBox="0 0 14 14" aria-hidden="true"><path d="M2.5 7.5l3 3 6-7" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const GO = '<svg class="go" width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M6 3l5 5-5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>';
const foto = (g, ancha) => `background-image:url(regalos/${g.key}${ancha ? "-ancha" : ""}.webp)`;
const icono = g => svg(ICON[g.key] ? g.key : g.room === "viaje" ? "viaje" : "caja"), thumb = g => g.at ? `<span class="th" style="${foto(g)}"></span>` : `<span class="th">${icono(g)}</span>`;

/* ---------- color y letra de cada matrimonio: los valores están en tema.css ---------- */
const COLORES = [["olivo", "Olivo"], ["burdeos", "Burdeos"], ["cielo", "Cielo"]];
const LETRAS = [["clasica", "Clásica"], ["fina", "Fina"], ["moderna", "Moderna"]];
const deLista = (L, k) => (L.find(x => x[0] === k) || L[0])[0];
function tema() { const d = document.body.dataset; d.color = deLista(COLORES, W && W.color); d.letra = deLista(LETRAS, W && W.letra); d.tab = S.tab; d.modo = mode() }
/* Los nombres llenan el ancho: se busca el tamaño más grande que cabe. Un nombre muy largo se parte en dos líneas. */
function ajustar() { $$(".ajusta").forEach(el => { const max = +el.dataset.max, w = el.clientWidth; el.classList.remove("parte"); el.style.fontSize = max + "px"; const real = Math.max(...[...el.children].map(c => c.firstChild.getBoundingClientRect().width)); const f = Math.min(max, Math.floor(max * w / real * .985)); el.classList.toggle("parte", f < 44); el.style.fontSize = Math.max(44, f) + "px" }) }
const nombres = (w, max) => `<h1 class="nombres ajusta" data-max="${max}"><span><span>${esc(w.a)}</span></span> <span><span>&amp; ${esc(w.b)}</span></span></h1>`;
if (document.fonts) document.fonts.addEventListener("loadingdone", () => ajustar());

/* ---------- datos ---------- */
/* un aviso viejo se va al cambiar de hoja: si no, "Falta decir..." queda encima de "Confirmado" */
function sinToast() { if (Date.now() - (toast.d || 0) > 400) $("#toast").classList.remove("on") }
function toast(t) { toast.d = Date.now(); const el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 3400) }
async function call(fn, args) { try { return await API.rpc(fn, args) } catch (e) { toast(e.message || "Algo falló. Prueba de nuevo."); throw e } }
const own = extra => ({ p_slug: S.slug, p_clave: clave(), ...extra });
/* cuánto se ve cada regalo en la casa: 0 no está, 1 está puesto */
const lvl = {}; const target = g => isDone(g) ? 1 : 0;
function ingest(d) {
  D = d; W = d.m;
  G = (usa("milista") ? d.regalos : []).map(r => { const c = CATK[r.clave]; return { id: r.id, key: r.clave, room: c ? c.room : r.pieza === "terraza" ? "patio" : r.pieza, name: r.nombre, price: r.precio, got: r.recibido, multi: r.entre_varios, who: r.quienes || [], at: c ? c.at : null } });
  const keep_ = S.pending ? S.pending.hid : drop.key; Object.keys(lvl).forEach(k => { if (!G.some(g => g.key === k)) delete lvl[k] });
  G.forEach(g => { if (!g.at) return; if (!lvl[g.key]) lvl[g.key] = { a: target(g), k: 1 }; else if (g.key !== keep_) { lvl[g.key].a = target(g); lvl[g.key].k = 1 } });
  const me = MIS[S.slug] || (MIS[S.slug] = {}); Object.assign(me, { a: W.a, b: W.b, fecha: W.fecha, diseno: W.diseno, parte: W.parte, sinParte: !usa("invita") }); if (d.yo_regale) me.regale = true; if (me.inv) { if (d.yo) Object.assign(me.inv, d.yo); else delete me.inv } saveMis();
  if (!W.horario) W.horario = []; if (!W.historia) W.historia = {}; if (!W.parte) W.parte = {}; if (!W.guia) W.guia = {};
  document.title = `${W.a} ${yo(W.b)} ${W.b}`;
}
/* la clave del link personal: dice a quién invitaron, si va con su pareja y si va a la comida o recién a la fiesta */
const miInv = () => (MIS[S.slug] && MIS[S.slug].inv || {}).clave || null;
async function load() {
  const k = clave();
  if (k) { const [p, v] = await Promise.all([call("mat_panel", own()), call("mat_ver", { p_slug: S.slug, p_disp: DISP, p_yo: miInv() })]); p.canciones = v.canciones; p.yo_regale = v.yo_regale; p.yo = v.yo; if (v.vans) p.vans = v.vans; ingest(p) }
  else ingest(await call("mat_ver", { p_slug: S.slug, p_disp: DISP, p_yo: miInv() }));
}
/* guardar campos del matrimonio sin recargar toda la pantalla: junta los cambios y los manda cada 0,6 s */
let saveT = 0, saveQ = {};
function saveSoon(patch) { Object.assign(saveQ, patch); Object.assign(W, patch); clearTimeout(saveT); mark("Guardando"); saveT = setTimeout(flush, 600) }
addEventListener("pagehide", () => flush()); /* lo último que se cambió se guarda aunque cierren al tiro */
async function flush() { clearTimeout(saveT); const q = saveQ; saveQ = {}; if (!Object.keys(q).length) return; try { await call("mat_guardar", own({ p_datos: q })); mark("Cambios guardados"); Object.assign(MIS[S.slug], { a: W.a, b: W.b, fecha: W.fecha, diseno: W.diseno, parte: W.parte, sinParte: !usa("invita") }); saveMis() } catch (e) { mark("No se guardó") } }
function mark(t) { S.saved = t; const el = $("#saved"); if (el) el.textContent = t }

/* ---------- la casa: una foto vacía donde aparece cada regalo cuando se completa ---------- */
const stageEl = document.createElement("div"); stageEl.className = "stage"; stageEl.id = "stage";
stageEl.innerHTML = `<div class="world" id="world"><div class="silueta"><canvas id="cv" role="img" aria-label="La casa de los novios vista desde arriba"></canvas><canvas id="cvr" aria-hidden="true"></canvas></div><div class="pins" id="pins"></div></div>
  <button type="button" class="back" id="back"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>Toda la casa</button>
  <button type="button" class="peek" id="peek">Verla completa</button>`;
const vistasEl = document.createElement("div"); vistasEl.className = "vistas"; vistasEl.setAttribute("role", "group"); vistasEl.setAttribute("aria-label", "Parte de la casa");
vistasEl.innerHTML = Object.entries(VISTAS).map(([k, v]) => `<button type="button" data-vista="${k}">${v.name}</button>`).join("");
const world = stageEl.querySelector("#world");
/* La casa se dibuja en dos lienzos: la casa entera y, encima, la pieza abierta con todo el detalle de la imagen.
   Las coordenadas son siempre las de la casa (1024 por lado). Las capas de cada regalo van en cuatro partes: sombra suave, apoyo
   (el contacto oscuro, que aparece recién al tocar el piso), el objeto y el frente (lo que de la casa queda delante de él). */
const lienzo = n => { const c = document.createElement("canvas"); c.width = c.height = n; return c.getContext("2d") };
const capa = id => { const c = stageEl.querySelector(id); return { c, ctx: c.getContext("2d"), img: null, x: 0, y: 0, w: 1024 } };
const casaL = capa("#cv"), piezaL = capa("#cvr"), fotos = {}, lista = {};
const cargar = src => fotos[src] || (fotos[src] = new Promise((ok, no) => { const i = new Image(); i.onload = () => { lista[src] = i; ok(i) }; i.onerror = () => { delete fotos[src]; no(new Error("no cargó " + src)) }; i.src = src }));
const traerPuesto = k => Promise.all((PARTES[k] || []).map(src => cargar(src).catch(() => { })));
const cuadroPieza = k => { const { c, s } = ROOMS[k], m = v => Math.max(0, Math.min(1024 - s, v - s / 2)); return [m(c[0]), m(c[1]), s] };
function ponerImg(L, img, x, y, w, n) { L.img = img; L.x = x; L.y = y; L.w = w; L.c.width = L.c.height = Math.min(n, Math.round(w * img.naturalWidth / 1024)); L.c.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${w}px`; pintarCapa(L) }
async function verPieza(k) {
  piezaL.c.classList.remove("on"); if (!k || !ROOMS[k].c) return;
  try { const img = await cargar(VISTAS[vistaDe(k)].src); if (S.room !== k) return; ponerImg(piezaL, img, ...cuadroPieza(k), 1536); piezaL.c.classList.add("on") } catch (e) { /* sin la pieza en grande se sigue viendo la casa entera */ }
}
/* cambia entre los pisos y el patio; devuelve cuando la imagen ya está puesta */
async function verVista(v) {
  S.vista = v; stageEl.dataset.vista = v; vistasEl.querySelectorAll("button").forEach(b => b.setAttribute("aria-pressed", b.dataset.vista === v));
  try { const img = await cargar(VISTAS[v].src); if (S.vista !== v) return; ponerImg(casaL, img, 0, 0, 1024, 2048) } catch (e) { toast("No se pudo cargar la imagen de la casa. Recarga la página.") }
}
function cambiarVista(v) {
  if (v === S.vista && !S.room) return; const otra = v !== S.vista; leave(); if (!otra) return;
  dropFin(); casaL.img = null; casaL.ctx.setTransform(1, 0, 0, 1, 0, 0); casaL.ctx.clearRect(0, 0, casaL.c.width, casaL.c.height); verVista(v); pins(); if (!reduce) world.querySelector(".silueta").animate([{ opacity: 0 }, { opacity: 1 }], { duration: 260, easing: "ease-out" })
}
const puestos = todos => new Set(G.filter(g => enVista(g) && OBJ[g.key] && (todos || lvl[g.key] && lvl[g.key].a > 0)).map(g => g.key));
const encuadra = (c, L) => { const e = L.c.width / L.w; c.setTransform(e, 0, 0, e, -L.x * e, -L.y * e); c.imageSmoothingQuality = "high" };
/* pone en c, de atrás hacia adelante, las capas que cumplan */
function ponCapas(c, L, si) {
  CAPAS[S.vista].forEach((l, n) => { if (!si(l, n)) return; const [x, y, w, h] = l.c, i = lista[l.src]; if (i && x < L.x + L.w && y < L.y + L.w && x + w > L.x && y + h > L.y) c.drawImage(i, x, y, w, h) })
}
function ponFondo(c, L) { const e = L.img.naturalWidth / 1024; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.imageSmoothingQuality = "high"; c.clearRect(0, 0, L.c.width, L.c.width); c.drawImage(L.img, L.x * e, L.y * e, L.w * e, L.w * e, 0, 0, L.c.width, L.c.width); encuadra(c, L) }
let buscando = false;
function pintarCapa(L, c = L.ctx, todos) {
  if (!L.img) return; const van = puestos(todos); ponFondo(c, L); ponCapas(c, L, l => van.has(l.k));
  const faltan = [...van].filter(k => PARTES[k].some(src => !lista[src])); if (faltan.length && !buscando) { buscando = true; Promise.all(faltan.map(traerPuesto)).then(() => { buscando = false; if (faltan.every(k => PARTES[k].every(src => lista[src]))) paint() }) }
}
function paint() { if (cae) return; pintarCapa(casaL); if (piezaL.c.classList.contains("on")) pintarCapa(piezaL) }
/* Mientras un regalo baja, lo demás no cambia: lo que va entre sus capas queda pintado una vez y en cada cuadro se dibuja solo lo que se mueve. */
let cae = null;
function preparaCaida(key) {
  const L = piezaL.c.classList.contains("on") ? piezaL : casaL, van = puestos(); van.delete(key); const mias = CAPAS[S.vista].map((l, n) => l.k === key ? n : -1).filter(n => n >= 0);
  const tramos = [-1, ...mias].map((desde, i) => { const c = lienzo(L.c.width), hasta = i < mias.length ? mias[i] : 1e9; if (i) encuadra(c, L); else ponFondo(c, L); let algo = !i; ponCapas(c, L, (l, n) => { const va = n > desde && n < hasta && van.has(l.k); algo = algo || va; return va }); return algo ? c.canvas : null });
  cae = { L, key, tramos, mias: mias.map(n => CAPAS[S.vista][n]) }
}
function pintaCaida() {
  const { L, key, tramos, mias } = cae, c = L.ctx, v = lvl[key], n = L.c.width, k = v.k || 1, kx = k * (2 - (v.p || 1)), ky = k * (v.p || 1); c.setTransform(1, 0, 0, 1, 0, 0); c.clearRect(0, 0, n, n);
  tramos.forEach((t, j) => {
    c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; if (t) c.drawImage(t, 0, 0); const l = mias[j], i = l && lista[l.src]; if (!i) return; const [x, y, w, h] = l.c; encuadra(c, L);
    c.globalAlpha = Math.max(0, Math.min(1, l.t === "s" ? v.s : l.t === "a" ? (v.s - .85) / .15 : v.a));
    if (l.t === "r") c.drawImage(i, x + w * (1 - kx) / 2, y - (v.y || 0) + h * (1 - ky) * (v.p ? 1 : .5), w * kx, h * ky); else c.drawImage(i, x, y, w, h)
  })
}
let peeking = false;
async function peek() {
  if (peeking) return; peeking = true; $("#peek").textContent = "Así queda con todo"; const v = S.vista, fin = () => { peeking = false; $("#peek").textContent = "Verla completa"; paint() };
  await Promise.all(G.filter(enVista).map(g => traerPuesto(g.key))); if (S.vista !== v || S.room || !casaL.img) return fin();
  const n = casaL.c.width, hoy = lienzo(n), toda = lienzo(n); pintarCapa(casaL, hoy); pintarCapa(casaL, toda, true);
  const t0 = performance.now(), Dd = reduce ? 1500 : 3600; (function f(t) { const k = Math.max(0, (t - t0) / Dd); if (k >= 1 || S.vista !== v || S.room || cae) return fin();
    const c = casaL.ctx; c.setTransform(1, 0, 0, 1, 0, 0); c.globalAlpha = 1; c.clearRect(0, 0, n, n); c.drawImage(hoy.canvas, 0, 0); c.globalAlpha = reduce ? 1 : k < .2 ? k / .2 : k > .8 ? 1 - (k - .8) / .2 : 1; c.drawImage(toda.canvas, 0, 0); requestAnimationFrame(f) })(t0)
}
let vista = { k: 1, x: 0, y: 0 };
/* ---------- la cámara va al regalo ----------
   foco es el regalo elegido. Con su hoja abierta (body.mira) queda al centro de lo que la hoja deja a la vista; alto deja aire arriba para verlo caer. */
let foco = null;
const pon = v => { world.style.transform = `translate(${v.x.toFixed(1)}px,${v.y.toFixed(1)}px) scale(${v.k.toFixed(4)})`; world.style.setProperty("--k", (1 / v.k).toFixed(4)) };
const arribaDe = b => innerWidth < 980 && (b.top < 50 || b.top > innerHeight * .3) ? 58 : b.top;
function verFoco(Ww, H) {
  const [x, y, w, h] = OBJ[foco.key], alto = foco.alto || 0; let a = 0, b = H;
  if (document.body.classList.contains("mira")) {
    const caja = stageEl.getBoundingClientRect(), hoja = $("#sheet");
    if (innerWidth < 980) { hoja.style.left = ""; b = Math.max(120, Math.min(H, innerHeight - hoja.offsetHeight - arribaDe(caja))) }
    else { const u = $("#under").getBoundingClientRect(); hoja.style.left = `${Math.min(u.left + u.width / 2, innerWidth - hoja.offsetWidth / 2)}px`; a = Math.max(0, 60 - caja.top); b = Math.min(H, innerHeight - caja.top) }
  }
  const k = Math.min(Ww / (w * 1.5), (b - a) / ((h + alto) * 1.4), Math.min(Ww, H) / 230);
  return { k, x: Ww / 2 - (x + w / 2) * k, y: (a + b) / 2 - (y + (h - alto) / 2) * k }
}
function setFoco(f) { foco = f; stageEl.querySelectorAll(".pin").forEach(b => b.classList.toggle("foco", !!f && b.dataset.gift === String(f.id))); setView() }
function mirar(g) {
  if (mode() !== "guest" || S.tab !== "casa" || !g.at || !OBJ[g.key] || !ROOMS[g.room]) return; document.body.classList.add("mira");
  if (S.room !== g.room) enter(g.room); else { dropFin(); alInicio() } setFoco({ id: g.id, key: g.key })
}
function setView() {
  const Ww = stageEl.clientWidth, H = stageEl.clientHeight; if (!Ww) return; if (foco) return pon(vista = verFoco(Ww, H)); const q = S.room && cuadroPieza(S.room), r = q ? { c: [q[0] + q[2] / 2, q[1] + q[2] / 2], s: q[2] } : { c: [512, 512], s: 1000 }, k = Math.min(Ww, H) / r.s;
  vista = { k, x: Ww / 2 - r.c[0] * k, y: H / 2 - r.c[1] * k };
  pon(vista)
}
/* ---------- el regalo que llega ----------
   Cuando se completa, el objeto mismo baja hasta su lugar, con su sombra, y se asienta. Lo que va en el muro o tendido en el piso
   no cae: se posa. Si todavía falta plata no se pone nada en la casa; solo avanza el anillo de su punto. */
const drop = { n: 0, key: null }, POSA = ["cuadro", "espejo", "campana", "alfombra", "vajilla"];
const quieto = L => { delete L.y; delete L.s; delete L.p; L.k = 1 };
function dropFin(ok) {
  if (!drop.key) return; const g = byId(drop.key), L = lvl[drop.key], fin = drop.fin; drop.n++; cae = null; drop.key = drop.fin = null; stageEl.classList.remove("llega"); const f = foco; if (f && f.alto) setTimeout(() => { if (foco === f) setFoco(null) }, ok ? 1100 : 0);
  if (g && L) { quieto(L); L.a = target(g); paint() } if (fin) fin(ok)
}
async function llegaRegalo(g, from, to, fin) {
  dropFin(); drop.key = g.key; drop.fin = fin; const turno = ++drop.n, L = lvl[g.key], sigue = () => turno === drop.n, listo = to >= 1; L.a = 0; quieto(L);
  const espera = ms => new Promise(ok => setTimeout(ok, ms)), entra = S.room !== g.room; paint(); if (entra) enter(g.room); else alInicio(); const alto = Math.max(70, Math.min(190, OBJ[g.key][3] * 1.15)); setFoco({ id: g.id, key: g.key, alto });
  await Promise.all([espera(entra ? 1050 : 900), cargar(VISTAS[vistaDe(g.room)].src).catch(() => { }), listo && Promise.all([g.key, ...puestos()].map(traerPuesto))]); if (!sigue()) return;
  const pin = stageEl.querySelector(`.pin[data-gift="${g.id}"]`); if (pin) { pin.classList.add("sube"); setTimeout(() => pin.classList.remove("sube"), 700) }
  if (!listo) { await espera(500); if (sigue()) dropFin(true); return }
  stageEl.classList.add("llega"); const posa = POSA.includes(g.key), CAE = posa ? 620 : 420 + alto * 1.1, FIN = CAE + (posa ? 0 : 420); preparaCaida(g.key); const t0 = performance.now();
  (function f(ahora) {
    if (!sigue()) return; const t = Math.max(0, ahora - t0);
    if (posa) { const k = Math.min(1, t / CAE), u = 1 - Math.pow(1 - k, 3); L.a = Math.min(1, k * 2.2); L.k = 1.14 - .14 * u; L.y = 10 * (1 - u); L.s = u * u }
    else if (t < CAE) { const k = t / CAE; L.a = Math.min(1, k * 4); L.y = alto * (1 - k * k); L.s = k * k * k; L.p = 1 }
    else { const k = Math.min(1, (t - CAE) / 420), b = Math.max(0, Math.sin(Math.min(1, k / .62) * Math.PI)); L.a = 1; L.y = b * alto * .035; L.s = 1 - b * .12; L.p = 1 - Math.sin(Math.min(1, k * 3.2) * Math.PI) * .035 }
    if (t < FIN) { pintaCaida(); requestAnimationFrame(f) } else dropFin(true)
  })(t0)
}
function roomCount(k) { const n = G.filter(g => g.room === k); return [n.filter(isDone).length, n.length] }
const cnt_ = ([d, n]) => n ? `${d}/${n}` : "";
function pins() {
  const P = stageEl.querySelector("#pins"); P.innerHTML = Object.keys(ROOMS).filter(k => vistaDe(k) === S.vista).map(k => { const r = ROOMS[k];
    return `<button type="button" class="rl ${S.room ? "" : "on"}" data-room="${k}" style="left:${(r.e || r.c)[0]}px;top:${(r.e || r.c)[1] - 30}px"><span>${r.name}<i>${cnt_(roomCount(k))}</i></span></button>` }).join("") +
    G.filter(enVista).map(g => { const p = pct(g), d = p >= 1; return `<button type="button" class="pin ${d ? "done" : p > 0 ? "part" : ""} ${S.room === g.room ? "on" : ""} ${foco && foco.id === g.id ? "foco" : ""}" data-gift="${g.id}" data-pinroom="${g.room}" style="left:${g.at[0]}px;top:${g.at[1]}px;--p:${p * 100}%" aria-label="${esc(g.name)}"><span>${d ? CHECK : ""}</span><b>${esc(g.name)}</b></button>` }).join("");
}
function stageState() { $("#back").classList.toggle("on", !!S.room); $("#peek").style.display = S.room ? "none" : ""; const l = $("#regalos"); if (l) l.style.display = S.room ? "none" : "" /* adentro de una pieza ya están los suyos */ }
function mountStage() { const slot = $("#stageSlot"); if (!slot) return; dropFin(); foco = null; document.body.classList.remove("mira"); slot.append(vistasEl, stageEl); S.room = null; verPieza(null); verVista(S.vista); pins(); stageState(); setView(); paint() }
new ResizeObserver(setView).observe(stageEl);
world.addEventListener("click", e => {
  if (e.target.closest("button")) return; const r = world.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 1024, y = (e.clientY - r.top) / r.height * 1024;
  const near = () => { let best = null, bd = 1e9; for (const k in ROOMS) { if (vistaDe(k) !== S.vista) continue; const c = ROOMS[k].c; const d = Math.hypot(x - c[0], y - c[1]); if (d < bd) { bd = d; best = k } } return [best, bd] };
  if (!S.room) { const [k, d] = near(); if (d < 260) enter(k); return }
  let best = null, bd = 1e9; G.forEach(g => { if (!g.at || g.room !== S.room) return; const d = Math.hypot((x - g.at[0]) / (g.at[2] * 1.2), (y - g.at[1]) / (g.at[3] * 1.2)); if (d < bd) { bd = d; best = g } });
  if (best && bd < 1) return openGift(best.id); const [k, d] = near(); if (k !== S.room && d < 230) enter(k)
});
world.addEventListener("pointermove", e => {
  if (e.pointerType !== "mouse" || !S.room) return; const r = world.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 1024, y = (e.clientY - r.top) / r.height * 1024; let hot = null;
  G.forEach(g => { if (g.at && g.room === S.room && Math.hypot((x - g.at[0]) / (g.at[2] * 1.2), (y - g.at[1]) / (g.at[3] * 1.2)) < 1) hot = hot || g.id });
  stageEl.querySelectorAll(".pin").forEach(p => p.classList.toggle("hot", p.dataset.gift === hot))
});
function showPins() { stageEl.querySelectorAll(".rl").forEach(b => b.classList.toggle("on", !S.room || !ROOMS[S.room].c)); stageEl.querySelectorAll(".pin").forEach(b => b.classList.toggle("on", b.dataset.pinroom === S.room)) }
function alInicio() { const b = stageEl.getBoundingClientRect(); if (innerWidth < 980 || b.bottom < innerHeight * .5) { if (b.top < 50 || b.top > innerHeight * .3) scrollTo({ top: scrollY + b.top - 58, behavior: reduce ? "auto" : "smooth" }) } }
async function enter(k) {
  if (S.tab !== "casa" || mode() !== "guest") return; const r = ROOMS[k]; if (drop.key && !(byId(drop.key) && byId(drop.key).room === k)) dropFin(); foco = null;
  if (vistaDe(k) !== S.vista) { S.room = null; verPieza(null); verVista(vistaDe(k)); pins() }
  S.room = k; setView(); showPins(); stageState(); $("#under").innerHTML = roomHTML(k);
  verPieza(k); if (r.c) alInicio()
}
function leave() { if (!S.room) return; dropFin(); foco = null; S.room = null; verPieza(null); setView(); showPins(); stageState(); $("#under").innerHTML = overviewHTML(); bars() }


/* ---------- piezas comunes ---------- */
const priceLine = g => isDone(g) ? `<span class="state">${CHECK}Listo</span>` : g.multi ? `<span class="muted num">${clp(g.got)} de ${clp(g.price)}</span>` : `<span class="muted num">${clp(g.price)}</span>`;
function giftCard(g) {
  const d = isDone(g), linea = d ? "Ya está regalado" : g.multi ? `${clp(g.got)} de ${clp(g.price)}` : clp(g.price);
  return `<button type="button" class="gift ${g.at ? "" : "dib"} ${d ? "fin" : ""}" data-gift="${g.id}"${g.at ? ` style="${foto(g, 1)}"` : ""}>${g.at ? "" : icono(g)}<span class="in"><b>${esc(g.name)}</b><span class="num">${d ? CHECK : ""}${linea}</span>${g.multi && !d ? `<span class="bar"><i style="width:${pct(g) * 100}%"></i></span>` : ""}</span></button>`
}
function giftRow(g) { return `<button type="button" class="row" data-gift="${g.id}">${thumb(g)}<span class="grow"><b>${esc(g.name)}</b>${priceLine(g)}${g.multi && !isDone(g) ? `<span class="bar"><i style="width:${pct(g) * 100}%"></i></span>` : ""}</span>${GO}</button>` }
function countUp(el, from, to, ms = 800) { if (!el) return; if (reduce) { el.textContent = clp(to); return } const t0 = performance.now(); (function tk(t) { let k = Math.max(0, Math.min(1, (t - t0) / ms)); k = 1 - Math.pow(1 - k, 4); el.textContent = clp(from + (to - from) * k); if (k < 1) requestAnimationFrame(tk) })(t0) }
const aviso = () => `<p class="notice">Cada regalo es un aporte en plata de libre disposición para los novios. No es la compra ni el despacho del producto de la imagen.</p>`;
function confetti() {
  if (reduce) return; const c = $("#fx"), x = c.getContext("2d"), Ww = c.width = innerWidth, H = c.height = innerHeight, cols = ["#161514", "#1f5a43", "#c9a25a", "#d9d6d0", "#b98452"];
  const P = Array.from({ length: 90 }, (_, i) => ({ x: Ww / 2 + (Math.random() - .5) * 80, y: H * .62, vx: (Math.random() - .5) * 15, vy: -8 - Math.random() * 13, s: 5 + Math.random() * 6, r: Math.random() * 6, vr: (Math.random() - .5) * .4, c: cols[i % cols.length], o: i % 2 }));
  const t0 = performance.now(); (function f(t) { const k = Math.max(0, (t - t0) / 2200); x.clearRect(0, 0, Ww, H); if (k >= 1) return;
    P.forEach(p => { p.vy += .42; p.vx *= .985; p.x += p.vx; p.y += p.vy; p.r += p.vr; x.save(); x.translate(p.x, p.y); x.rotate(p.r); x.globalAlpha = Math.max(0, 1 - k * k); x.fillStyle = p.c; x.fillRect(-p.s / 2, -p.s / 3, p.s, p.s * (p.o ? .66 : .3)); x.restore() }); requestAnimationFrame(f) })(t0)
}
const bars = () => requestAnimationFrame(() => requestAnimationFrame(() => $$(".bar i[data-w]").forEach(i => i.style.width = i.dataset.w)));
const head = (t, s, back) => `<div>${back && mode() === "couple" ? `<button type="button" class="lnk bk" data-tab="${PADRE[S.tab]}">${BACK}${NOMBRES[PADRE[S.tab]]}</button>` : ""}<h2>${t}</h2>${s ? `<p class="muted" style="margin-top:4px">${s}</p>` : ""}</div>`;
/* en el teléfono va todo en una columna, en este orden; en el computador, en dos (pc.css) */
const lados = (a, b, c = "") => `<div class="lados ${c}"><div class="la">${a}</div><div class="lb">${b}</div></div>`;
const between = (a, b) => `<div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px">${a}${b}</div>`;
async function share(url, text) { if (navigator.share) { try { await navigator.share({ text, url }); return } catch (e) { if (e.name === "AbortError") return } } try { await navigator.clipboard.writeText(url); toast("Link copiado. Pégalo donde quieras mandarlo.") } catch (e) { openSheet(`<div class="stack"><h2>Copia este link</h2><label class="f">Link<input type="text" readonly value="${esc(url)}" onfocus="this.select()"></label></div>`) } }

/* ---------- invitaciones ---------- */
/* Las flores son grabados de "Cognoscite lilia" (Rijksmuseum, dominio público): toman el color de la letra. */
/* Partes de matrimonio formales. El texto sigue la fórmula que se usa en Chile: los papás de cada uno arriba,
   "participan a usted el matrimonio de sus hijos", la ceremonia, la recepción y R.S.V.P. al pie. */
const ESTILOS = { formal: "Formales", cursiva: "En cursiva", flores: "Con flores", moderna: "Modernas" };
const DES = [{ k: "in1", c: "formal", name: "Tradicional", note: "Blanca, con marco en relieve", o: { l: "mayus", p: "lino", b: "relieve", c: "negro" } }, { k: "in3", c: "formal", name: "Dorada", note: "Monograma y filete dorados", o: { p: "marfil", b: "dorado", c: "negro" } }, { k: "in4", c: "formal", name: "Marina", note: "Borde y tinta azul marino", o: { p: "lino", b: "marco", c: "azul" } },
  { k: "in8", c: "formal", name: "Lineal", note: "Horizontal, con la fecha al centro", h: 1, o: { p: "hilado", b: "sin", c: "negro" } },
  { k: "in2", c: "cursiva", name: "Inglesa", v: "Vertical", note: "Marfil, con el monograma en relieve", o: { l: "inglesa", p: "marfil", b: "sin", c: "negro" } }, { k: "in7", de: "in2", c: "cursiva", name: "Inglesa", v: "Horizontal", note: "Tinta azul y marco en relieve", h: 1, o: { l: "inglesa", p: "texturado", b: "relieve", c: "azul" } },
  { k: "in5", c: "cursiva", name: "Hilado", note: "Papel hilado, con una ramita dorada", h: 1, o: { l: "inglesa", p: "hilado", b: "sin", c: "negro" } }, { k: "in6", c: "cursiva", name: "Verjurado", note: "Marfil, como los partes de los años 20", h: 1, o: { l: "inglesa", p: "verjurado", b: "sin", c: "negro" } },
  { k: "t2a", c: "cursiva", dos: 1, name: "Dos tarjetas", v: "Burdeos", note: "Doble filete burdeos, y una tarjeta chica para la fiesta", h: 1, o: { l: "inglesa", p: "texturado", b: "doble", c: "negro", f: "burdeos" } }, { k: "t2b", de: "t2a", c: "cursiva", dos: 1, name: "Dos tarjetas", v: "Marino", note: "Papel hilado, filete fino y tinta azul", h: 1, o: { l: "inglesa", p: "hilado", b: "fino", c: "azul" } },
  { k: "t2c", de: "t2a", c: "cursiva", dos: 1, name: "Dos tarjetas", v: "Relieve", note: "Marfil, con el marco en relieve y sin color", h: 1, o: { l: "inglesa", p: "verjurado", b: "relieve", c: "negro" } }, { k: "t2d", de: "t2a", c: "cursiva", dos: 1, name: "Dos tarjetas", v: "Verde", note: "Filete verde y tinta gris", h: 1, o: { l: "inglesa", p: "texturado", b: "grueso", c: "gris", f: "verde" } },
  { k: "fl1", c: "flores", name: "Rosa", note: "Una rosa silvestre, de un grabado antiguo", o: { l: "garamond", p: "lino", b: "sin", c: "verde" } }, { k: "fl2", c: "flores", name: "Madreselva", note: "Horizontal, con la flor a un lado", h: 1, o: { l: "garamond", p: "hilado", b: "sin", c: "azul" } },
  { k: "d1", c: "moderna", name: "Clásica", note: "Blanca, con marco fino", o: { m: "blanca" } }, { k: "d2", c: "moderna", name: "Noche", note: "Azul oscuro, letra grande", o: { m: "noche" } }, { k: "d3", c: "moderna", name: "Limón", note: "Amarilla, directa", o: { m: "limon" } }, { k: "d4", c: "moderna", name: "Olivo", note: "Verde, con una rama de olivo", o: { m: "olivo" } }, { k: "d5", c: "moderna", name: "Granada", note: "Burdeos, en diagonal", o: { m: "granada" } }, { k: "d6", c: "moderna", name: "Cielo", note: "Celeste, fecha grande", o: { m: "cielo" } }];
const desDe = w => DES.find(d => d.k === dis(w)), fam = k => (d => d.de || d.k)(DES.find(d => d.k === k)), VAR = k => DES.filter(d => d.k === k || d.de === k);
/* un diseño que viene en varias versiones (v) se muestra una sola vez: la que están mirando, la elegida o la primera */
const LD = () => DES.filter(d => d.c === S.cat && !d.de).map(d => { const l = VAR(d.k), x = (S.var || {})[d.k]; return l.find(y => y.k === x) || l.find(y => y.k === W.diseno) || d });
const dis = w => DES.some(d => d.k === w.diseno) ? w.diseno : "in1";
/* personalizar: cada diseño trae su letra, fondo, borde y color; lo que cambian los novios se guarda en parte.est[diseño] */
const EST = {
  l: ["Letra", { inglesa: "Inglesa", garamond: "Garamond", cormorant: "Cormorant", mayus: "Mayúsculas" }],
  p: ["Fondo", { liso: "Liso", lino: "Lino", marfil: "Lino marfil", hilado: "Hilado", verjurado: "Verjurado", texturado: "Texturado" }],
  b: ["Borde", { sin: "Sin borde", fino: "Fino", doble: "Doble", grueso: "Grueso", marco: "Marco", relieve: "En relieve", dorado: "Dorado" }],
  c: ["Color de la letra", { negro: "Negro", gris: "Gris", azul: "Azul", verde: "Verde", burdeos: "Burdeos", dorado: "Dorado" }],
  f: ["Color del borde", { negro: "Negro", gris: "Gris", azul: "Azul", verde: "Verde", burdeos: "Burdeos", dorado: "Dorado" }],
  m: ["Color", { blanca: "Blanca", noche: "Noche", limon: "Limón", olivo: "Olivo", granada: "Granada", cielo: "Cielo" }]
};
const estDe = (k, w) => { const e = ((w.parte || {}).est || {})[k] || {}; return Object.fromEntries(Object.entries(e).filter(([x, v]) => EST[x] && EST[x][1][v])) };
function invCls(k, w = W) {
  const o = DES.find(d => d.k === k).o, e = estDe(k, w), c = ["inv", k];
  ["l", "p", "c", "m"].forEach(x => e[x] && c.push(`x${x}-${e[x]}`));
  /* si cambia el borde o su color, el borde se dibuja de nuevo; si no, queda el del diseño */
  if (e.b || e.f) c.push("xb", `xb-${e.b || o.b}`, `xf-${e.f || o.f || e.c || o.c}`);
  return c.join(" ")
}
const yo = n => /^\s*(h?[ií]|y[^aeiouáéíóú])/i.test(n) ? "e" : "y";
const PARTE_TIPO = ["Religiosa", "Civil"], TENIDAS = ["Tenida formal", "Traje oscuro", "Tenida de etiqueta", "Tenida de cóctel", "Tenida elegante sport"];
/* quién invita a quién: la persona sola o con su pareja (nunca más de dos), y a qué: "comida" es todo (ceremonia, comida y fiesta), "cena" es todo menos la ceremonia y "fiesta", solo la fiesta. La ceremonia también se apaga para todos en usar.js */
const esFiesta = yo => !!yo && yo.invitado_a === "fiesta", conPareja = yo => !!yo && !!yo.mas_uno, vaCer = yo => usa("ceremonia") && (!yo || !["fiesta", "cena"].includes(yo.invitado_a));
const aqueTxt = v => v === "fiesta" ? "Solo fiesta" : v !== "cena" && usa("ceremonia") ? "Ceremonia, comida y fiesta" : "Comida y fiesta";
const aqueOps = v => [v === "cena" && !usa("ceremonia") ? "cena" : "comida", ...(usa("ceremonia") ? ["cena"] : []), "fiesta"].map(k => `<option value="${k}" ${v === k ? "selected" : ""}>${aqueTxt(k)}</option>`).join("");
/* en las listas del teléfono se dice solo si no va a todo */
const aqueCorto = g => esFiesta(g) || g.invitado_a === "cena" && usa("ceremonia") ? aqueTxt(g.invitado_a) : "", aqueVa = g => enLista([vaCer(g) && "la ceremonia", !esFiesta(g) && "la comida", "la fiesta"].filter(Boolean));
/* dónde llega cada uno: el que no va a la ceremonia, directo a la recepción */
const sitioDe = yo => { const p = W.parte || {}; return !vaCer(yo) && (p.rec || p.recdir) ? [p.rec || "", p.recdir || ""] : [W.lugar || "", W.direccion || ""] };
const yPareja = g => !conPareja(g) ? "" : g.pareja ? ` ${yo(g.pareja)} ${esc(g.pareja)}` : " y pareja";
const YO = () => mode() === "guest" && D && D.yo || null;
const CEREMONIA = /ceremonia|misa|civil|iglesia/i, FIESTA = /fiesta|baile/i;
const horasDe = (w, yo) => { const l = (w.horario || []).filter(h => h[0] || h[1]); const i = l.findIndex(h => FIESTA.test(h[1])); return l.filter((h, n) => CEREMONIA.test(h[1]) ? vaCer(yo) : !esFiesta(yo) || i >= 0 && n >= i) };
/* a qué hora parte lo suyo */
const horaDe = (w, yo) => (horasDe(w, yo).filter(h => h[0]).find((h, i, l) => !vaCer(yo) || CEREMONIA.test(h[1]) || !l.some(x => CEREMONIA.test(x[1]))) || [""])[0];
const enIngles = w => new Intl.DateTimeFormat("en-US", { weekday: "long", month: "long", day: "numeric", year: "numeric", timeZone: "UTC" }).format(new Date(w.fecha + "T12:00:00Z"));
const partesFecha = w => { const d = new Date(w.fecha + "T12:00:00"), x = o => d.toLocaleDateString("es-CL", o); return [x({ weekday: "long" }), x({ month: "long" }), String(d.getDate()).padStart(2, "0"), d.getFullYear()] };
/* la dirección va aparte, en su línea, y no entre paréntesis en medio de la frase. Si hay dos lugares, cada una dice de cuál es */
function direcciones(p, sl, sd, cer) {
  const una = (l, d) => l && d ? [esc(l), esc(d)] : null, a = una(sl, sd), b = cer ? una(p.rec, p.recdir) : null, l = [a, b].filter(Boolean);
  return { dirA: a ? a[1] : "", dirB: b ? b[1] : "", dir: l.length > 1 ? l.map(x => x.join(": ")).join("<br>") : l.length ? l[0][1] : "" }
}
/* al pie: hasta cuándo se responde, a quién y la tenida, si la escribieron */
const pieParte = (w, p, hasta) => [`R.S.V.P.${w.limite && w.limite < w.fecha ? ` ${hasta(w.limite)}` : ""}`, esc(p.rsvp), esc(p.tenida)].filter(Boolean).join("<br>");
function textoParte(w, quien) {
  const p = w.parte || {}, a = (p.na || w.a || "").trim(), b = (p.nb || w.b || "").trim();
  const ing = quien ? !!quien.en : !!S.en; const papas = [[p.pa1, p.pa2], [p.pb1, p.pb2]].map(l => l.map(x => (x || "").trim()).filter(Boolean)), n = papas[0].length + papas[1].length, ambos = papas[0].length && papas[1].length;
  const cer = vaCer(quien), fi = esFiesta(quien), hora = horaDe(w, quien), otro = !cer && (p.rec || p.recdir);
  const sl = (otro ? p.rec : w.lugar) || "", sd = (otro ? p.recdir : w.direccion) || "", sitio = sl || sd, U = conPareja(quien) ? "ustedes" : "usted", le = conPareja(quien) ? "les" : "le";
  if (ing) return textoIngles(w, quien, { a, b, papas, n, ambos, hora, cer, fi, sl, sd });
  const en = (l, d) => l || d ? ` en ${esc(l || d)}` : "", dirs = direcciones(p, sl, sd, cer);
  return {
    a: esc(a), b: esc(b), y: yo(b), ia: esc((a[0] || "").toUpperCase()), ib: esc((b[0] || "").toUpperCase()), papas: papas.map(l => l.map(esc)), n,
    participan: !n ? `Participamos a ${U} nuestro matrimonio` : `${n > 1 ? "Participan" : "Participa"} a ${U} el matrimonio de${ambos ? " sus hijos" : ""}`,
    invitan: `y ${le} ${!n ? "invitamos" : n > 1 ? "invitan" : "invita"}`,
    U, le, ambos, hora: hora ? `${esc(hora)} hrs.` : "", fecha: partesFecha(w), nombre: quien ? esc(quien.nombre) + yPareja(quien) : "", para: quien ? conPareja(quien) ? `Invitación para ${esc(quien.nombre)}${yPareja(quien)}` : `Invitación personal para ${esc(quien.nombre)}` : "",
    cer, fi, acto: !cer ? fi ? "a la fiesta" : "a la recepción" : `a la ceremonia${p.tipo ? " " + esc(p.tipo.toLowerCase()) : ""}`, desde: esc(hora), aa: esc(p.aa), ab: esc(p.ab),
    cuando: `que se ${cer ? "efectuará" : "ofrecerá"}${sitio ? en(sl, sd) + "," : ""} el ${fdate(w)}${hora ? `, a las ${esc(hora)} horas` : ""}`,
    cuandoSin: `que se ${cer ? "efectuará" : "ofrecerá"}${sitio ? en(sl, sd) : ""}`,
    recepcion: !cer ? "" : p.rec || p.recdir ? `y a una recepción${en(p.rec, p.recdir)}` : "y a la recepción que se ofrecerá a continuación",
    ...dirs, pie: pieParte(w, p, l => `hasta el ${new Date(l + "T12:00:00").toLocaleDateString("es-CL", { day: "numeric", month: "long" })}`), lugarFecha: esc(p.pie)
  }
}
/* el mismo parte, en inglés, para quien no lee español */
function textoIngles(w, quien, { a, b, papas, n, ambos, hora, cer, fi, sl, sd }) {
  const p = w.parte || {}, en = (l, d) => l || d ? ` at ${esc(l || d)}` : "", dirs = direcciones(p, sl, sd, cer), d = new Date(w.fecha + "T12:00:00"), x = o => d.toLocaleDateString("en-US", o), sitio = en(sl, sd), be = n === 1 ? "is" : "are";
  const quienes = quien ? esc(quien.nombre) + (!conPareja(quien) ? "" : ` and ${esc(quien.pareja) || "guest"}`) : "", rec = `${en(p.rec, p.recdir)}`;
  return {
    ing: 1, a: esc(a), b: esc(b), y: "and", ia: esc((a[0] || "").toUpperCase()), ib: esc((b[0] || "").toUpperCase()), papas: papas.map(l => l.map(esc)), n, be, ambos,
    participan: !n ? "We are pleased to announce our marriage" : `${be} pleased to announce the marriage of${ambos ? " their children" : ""}`, invitan: `and request${n === 1 ? "s" : ""} the pleasure of your company`,
    hora: esc(hora), fecha: [x({ weekday: "long" }), x({ month: "long" }), String(d.getDate()), String(d.getFullYear())], nombre: quienes, para: quienes && `Invitation for ${quienes}`,
    cer, fi, acto: !cer ? fi ? "at the party" : "at the reception" : `at the ${({ Religiosa: "religious ", Civil: "civil " })[p.tipo] || ""}ceremony`, desde: esc(hora), aa: esc(p.aa), ab: esc(p.ab),
    cuando: `to be held${sitio}${sitio ? "," : ""} on ${enIngles(w)}${hora ? `, at ${esc(hora)}` : ""}`, cuandoSin: `to be held${sitio}`,
    recepcion: !cer ? "" : rec ? `and at the reception${rec}` : "and at the reception to follow",
    ...dirs, pie: pieParte(w, p, l => `by ${new Date(l + "T12:00:00").toLocaleDateString("en-US", { month: "long", day: "numeric" })}`), lugarFecha: esc(p.pie)
  }
}
/* las modernas: poco texto, con el nombre del invitado y desde qué hora es la fiesta, si no va a la comida */
function modernaHTML(k, w, quien) {
  const t = textoParte(w, quien), I = (es, en) => t.ing ? en : es, f = `<span class="when">${I(cap(fdate(w)), enIngles(w))}</span>`, d = dnum(w), a = esc(w.a), b = esc(w.b), y = t.y, p = quien ? `<span class="pa">${t.para}${t.cer ? "" : `<br>${t.fi ? I("Fiesta", "Party") : I("Comida y fiesta", "Dinner and party")}${t.desde ? ` ${I("desde las", "from")} ${t.desde}` : ""}`}</span>` : "";
  return `<span class="md">${({ d1: `<span class="fr"><span class="sm">${I("Nos casamos", "We are getting married")}</span><span class="nm">${a} <em>&amp;</em> ${b}</span>${f}${p}</span>`,
    d2: `<span class="nm">${a}<br><em>&amp;</em> ${b}</span><span class="ft">${f}<span class="sm">${I("¿Nos acompañas?", "Will you join us?")}</span>${p}</span>`,
    d3: `<span class="sm">${d.join(".")}</span><span class="nm">${a}<br>${y} ${b}<br>${I("se casan", "are getting married")}</span><span class="ft"><span class="sm">${I("¿Vienes?", "Will you come?")}</span>${p}</span>`,
    d4: `${RAMITA}<span class="nm">${a}<br><em>${y}</em> ${b}</span><span class="ft">${f}${p}</span>`,
    d5: `<span class="nm">${a}</span><span class="amp">&amp;</span><span class="nm r">${b}</span>${f}${p}`,
    d6: `<span class="big">${d.join("<br>")}</span><span class="ft"><span class="nm2">${a} ${y} ${b}</span><span class="sm">${I("Nos casamos. ¿Nos acompañas?", "We are getting married. Will you join us?")}</span>${p}</span>` })[k]}</span>`
}
function invHTML(k, w = W, quien = null) {
  if (k[0] === "d") return modernaHTML(k, w, quien);
  const t = textoParte(w, quien), s = (c, x) => x ? `<span class="${c}">${x}</span>` : "";
  const papas = t.n ? `<span class="pp">${t.papas.map(l => `<span>${l.map(x => `<b>${x}</b>`).join("")}</span>`).join("")}</span>` : "", pie = `<span class="pi${t.lugarFecha ? "" : " uno"}"><span>${t.pie}</span>${t.lugarFecha ? `<span>${t.lugarFecha}</span>` : ""}</span>`, dir = s("di", t.dir);
  const mono = `<span class="mo"><i>${t.ia}</i><i>${t.ib}</i></span>`, nm = `<span class="nm"><span>${t.a}</span> <span>${t.y} ${t.b}</span></span>`, nm3 = `<span class="nm"><span>${t.a}</span><small>${t.y}</small><span>${t.b}</span></span>`;
  const rec = s("tx", t.recepcion && t.recepcion + "."), para = s("tx pa", t.para);
  const inv = s("tx", `${t.invitan} ${t.acto} ${t.cuando}${t.recepcion ? "" : "."}`) + rec + dir + para;
  const novios = `<em>${t.a} ${t.y} ${t.b}</em>`, I = (es, en) => t.ing ? en : es, une = l => l.join(` ${t.ing ? "and" : yo(l[1] || "")} `), juntos = s("tx ju", t.papas.filter(l => l.length).map(une).join("<br>"));
  if (k.startsWith("t2")) return `<span class="c1"><span class="pt">${papas}${s("tx", t.participan)}<span class="nm"><span>${t.a} ${t.aa}</span><span>${t.aa || t.ab ? "" : `${t.y} `}${t.b} ${t.ab}</span></span>${s("tx", t.cer ? `${t.invitan} ${t.acto} ${t.cuando}.` : I(`que se efectuará el ${fdate(w)}.`, `on ${enIngles(w)}.`))}${s("di", t.cer && t.dirA)}${s("lf", t.lugarFecha)}</span></span>
    <span class="c2"><span class="pt">${s("tx", (x => `${x[0].toUpperCase()}${x.slice(1)}.`)(t.cer ? t.recepcion : `${I(t.invitan.slice(2), "The pleasure of your company is requested")} ${t.acto} ${t.cuandoSin}${t.hora ? I(`, a las ${t.desde} horas`, `, at ${t.desde}`) : ""}`))}${s("di", t.cer ? t.dirB : t.dirA)}${s("tx", t.pie)}${para}</span></span>`;
  const cuerpo = ({
    in1: papas + s("tx", t.participan) + nm + inv + pie,
    in2: mono + papas + s("tx", t.participan) + nm + inv + pie,
    in5: RAMITA + s("tx", t.papas.filter(l => l.length).map(l => une(l)).join(`<br>${I("junto a", "together with")}<br>`)) + (t.n ? "" : nm)
      + s("tx", I(t.n === 1 ? "tiene el agrado de invitar a" : "tienen el agrado de invitar a", `${t.n === 1 ? "has" : "have"} the pleasure of inviting`)) + `<span class="ln">${t.nombre}</span>`
      + s("tx", ((es, en) => I(t.n ? `${es}l matrimonio de${t.ambos ? " sus hijos" : ""}` : `${es === "a" ? "a" : es.slice(0, -1) + "e"} su matrimonio`, t.n ? `${en} the marriage of${t.ambos ? " their children" : ""}` : `${en} their marriage`))(t.cer ? "a" : `${t.acto} de`, t.cer ? "to" : t.fi ? "to the party for" : "to the reception for")) + (t.n ? nm : "") + s("tx", `${t.cuando}${t.recepcion ? ` ${t.recepcion}` : ""}.`) + dir + pie,
    in6: `<span class="bl">${t.n ? `${t.papas.filter(l => l.length).map(l => une(l)).join(", ")}${t.ambos ? "," : ""} ${t.participan[0].toLowerCase()}${t.participan.slice(1)} ${novios}` : I(`${novios} participan a ${t.U} su matrimonio`, `${novios} are pleased to announce their marriage`)} ${I(`y ${t.le} ${t.n === 1 ? "invita" : "invitan"}`, t.invitan)} ${t.acto} ${t.cuando}${t.recepcion ? ` ${t.recepcion}` : ""}.</span>` + dir + s("lf", t.lugarFecha) + `<span class="pi${t.para ? "" : " uno"}"><span>${t.pie}</span>${t.para ? `<span>${t.para}</span>` : ""}</span>`,
    in7: papas + s("tx", t.participan) + nm + inv + pie,
    in8: papas + s("tx", t.participan) + nm3 + s("tx", `${t.invitan} ${t.acto} ${t.cuandoSin}${t.recepcion ? ` ${t.recepcion}` : ""}.`) + dir
      + `<span class="fe"><small>${t.fecha[1]}</small><span>${t.fecha[0]}</span><b>${t.fecha[2]}</b><span>${t.hora}</span><small>${t.fecha[3]}</small></span>` + para + pie,
    in3: mono + papas + s("tx", t.participan) + nm3 + inv + pie,
    in4: nm3 + s("tx", t.n ? I("junto a sus padres", "together with their parents") : "") + papas + s("tx", I(`tienen el agrado de invitar a ${t.U} ${t.acto} de su matrimonio, ${t.cuando}${t.recepcion ? "" : "."}`, `request the pleasure of your company ${t.acto} ${t.cer ? "of" : "for"} their marriage, ${t.cuando}${t.recepcion ? "" : "."}`)) + rec + dir + para + pie,
    fl1: juntos + s("tx", t.participan) + nm + inv + pie, fl2: juntos + s("tx", t.participan) + nm + inv + pie })[k];
  return `${k === "in3" ? FILETE : k.startsWith("fl") ? '<span class="flor"></span>' : ""}<span class="pt">${cuerpo}</span>`
}
const RAMITA = '<svg class="ra" viewBox="0 0 126 44" aria-hidden="true"><defs><linearGradient id="oroR" x1="0" y1="0" x2="1" y2=".4"><stop offset="0" stop-color="#8f6b25"/><stop offset=".35" stop-color="#cfa850"/><stop offset=".6" stop-color="#a37b2e"/><stop offset=".85" stop-color="#d9b868"/><stop offset="1" stop-color="#8f6b25"/></linearGradient></defs><path d="M6.0 30.0 19.5 25.0 33.0 20.6 46.5 17.5 60.0 16.2 73.5 16.8 87.0 19.4 100.5 23.6 114.0 29.1" fill="none" stroke="url(#oroR)" stroke-width="1.1"/><path d="M19.0 25.2Q23.0 30.2 30.6 30.2Q25.4 24.7 19.0 25.2M23.3 23.6Q28.6 20.0 29.1 12.4Q23.3 17.2 23.3 23.6M31.9 20.9Q36.0 26.4 43.9 27.1Q38.7 21.0 31.9 20.9M36.2 19.7Q42.0 16.1 43.3 8.2Q36.8 13.0 36.2 19.7M44.9 17.8Q48.7 23.9 56.9 25.7Q51.9 18.9 44.9 17.8M49.2 17.1Q55.5 13.8 57.9 5.7Q50.7 10.2 49.2 17.1M57.8 16.3Q60.9 22.9 69.1 25.9Q64.8 18.3 57.8 16.3M62.2 16.2Q69.0 13.5 72.6 5.7Q64.7 9.3 62.2 16.2M70.8 16.5Q72.7 23.2 80.0 27.0Q77.2 19.3 70.8 16.5M75.1 17.0Q81.9 15.6 86.2 8.6Q78.3 10.8 75.1 17.0M83.8 18.6Q84.5 25.2 91.1 29.5Q89.5 21.8 83.8 18.6M88.1 19.6Q94.7 19.3 99.5 13.1Q91.7 14.1 88.1 19.6M96.7 22.3Q96.7 28.5 102.5 33.1Q102.0 25.7 96.7 22.3M101.0 23.8Q107.3 24.3 112.3 18.8Q104.9 18.8 101.0 23.8M108.6 26.8Q112.2 31.5 119.2 31.2Q114.5 26.0 108.6 26.8" fill="url(#oroR)"/></svg>';
const FILETE = '<svg class="fi" viewBox="0 0 250 350" aria-hidden="true"><path d="M20 10H230A10 10 0 0 0 240 20V330A10 10 0 0 0 230 340H20A10 10 0 0 0 10 330V20A10 10 0 0 0 20 10Z" stroke-width="1.1"/><path d="M23 13.5H227A12 12 0 0 0 236.500 23V327A12 12 0 0 0 227 336.500H23A12 12 0 0 0 13.500 327V23A12 12 0 0 0 23 13.500Z" stroke-width=".4"/></svg>';
/* si el texto es largo, achica la letra hasta que quepa entero */
function ajustaPartes() { $$(".inv .pt, .inv .md").forEach(p => { let z = 1; p.style.setProperty("--z", 1); while (z > .62 && (p.scrollHeight > p.clientHeight + 1 || p.scrollWidth > p.clientWidth + 1)) p.style.setProperty("--z", z -= .03) }) }
document.fonts.addEventListener("loadingdone", ajustaPartes);
/* la invitación a pantalla completa; si es horizontal y el teléfono está parado, se gira para que se lea */
function verGrande(el) {
  const d = document.createElement("dialog"), k = [...el.classList].find(c => DES.some(x => x.k === c)), h = !!DES.find(x => x.k === k).h;
  d.className = `gran${h ? " h" : ""}`; d.setAttribute("aria-label", "Invitación en grande"); d.innerHTML = `<div class="${el.className.replace(/ (solo|mini)\b/g, "")}">${el.innerHTML}</div><button type="button" class="btn sec">Cerrar</button>`;
  d.onclick = () => d.close(); d.onclose = () => { d.remove(); el.isConnected && el.focus() }; document.body.append(d); d.showModal(); ajustaPartes()
}
let caruRaf = 0;
function caruPaint() {
  caruRaf = 0; const c = $("#caru"); if (!c) return; const mid = c.scrollLeft + c.clientWidth / 2; let best = 0, bd = 1e9;
  $$("#caru .inv").forEach((el, i) => { const w = el.offsetWidth, d = (el.offsetLeft + w / 2 - mid) / w, a = Math.min(1.6, Math.abs(d)); if (a < bd) { bd = a; best = i }
    el.style.transform = `translateY(${(a * 14).toFixed(1)}px) rotate(${(Math.max(-1.6, Math.min(1.6, d)) * 4).toFixed(2)}deg) scale(${(1 - a * .13).toFixed(3)})`; el.style.opacity = (1 - a * .28).toFixed(2); el.style.zIndex = 10 - Math.round(a * 4) });
  if (best !== S.design) { S.design = best; desInfo() }
}
/* hoja para personalizar: la invitación queda arriba, a la vista, mientras se elige */
const estOps = k => Object.keys(DES.find(d => d.k === k).o).includes("m") ? ["m"] : ["l", "p", "b", "f", "c"];
function persoFilas(k) {
  const o = DES.find(d => d.k === k).o, e = estDe(k, W), b = e.b || o.b;
  return estOps(k).filter(x => x !== "f" || !["sin", "relieve", "dorado"].includes(b)).map(x => {
    const [t, ops] = EST[x], v = e[x] || (x === "f" ? o.f || e.c || o.c : o[x]) || "", color = "cfm".includes(x);
    return `<div class="stack efila"><span class="f">${t}${color ? `: ${ops[v].toLowerCase()}` : ""}</span><div class="${color ? "tonos" : "chips"}" role="group" aria-label="${t}">${x === "l" && !o.l ? `<button type="button" class="chip" data-est="l:" aria-pressed="${!v}">Original</button>` : ""}${Object.entries(ops).map(([n, l]) => `<button type="button" class="${color ? `tono x${x}-${n}` : "chip"}" data-est="${x}:${n}" aria-pressed="${v === n}"${color ? ` aria-label="${l}"` : ""}>${color ? "" : l}</button>`).join("")}</div></div>`
  }).join("") + `<button type="button" class="btn txt" data-est="" ${Object.keys(e).length ? "" : "hidden"}>Volver al original</button>`
}
function persoSheet(k) {
  S.perso = k;
  openSheet(`<h2 style="padding-right:44px">Personalizar ${DES.find(d => d.k === k).name}</h2><div class="pver"><div class="${invCls(k)}" id="pver">${invHTML(k)}</div></div><div class="stack" id="pfilas">${persoFilas(k)}</div>
    <button type="button" class="btn pri" id="persook">${W.diseno === k ? "Listo" : "Elegir esta invitación"}</button>`);
  ajustaPartes()
}
function persoPon(v) {
  const k = S.perso, [x, n] = v.split(":"), o = DES.find(d => d.k === k).o, est = { ...(W.parte.est || {}) }, e = { ...estDe(k, W) };
  if (!x) delete est[k]; else { if (!n || n === o[x]) delete e[x]; else e[x] = n; if (Object.keys(e).length) est[k] = e; else delete est[k] }
  W.parte.est = est; saveSoon({ parte: W.parte });
  $("#pver").className = invCls(k); $$("#caru .inv").forEach((el, i) => el.className = invCls(LD()[i].k)); $("#pfilas").innerHTML = persoFilas(k); ajustaPartes();
  const b = $(`#pfilas [data-est="${v}"]`); if (b && !b.hidden) b.focus({ preventScroll: true })
}
function desInfo() { const d = LD()[S.design], on = !!W.diseno && dis(W) === d.k; $("#desname").textContent = d.name; $("#desnote").textContent = d.note; $$("#dots button").forEach((b, i) => b.setAttribute("aria-pressed", i === S.design)); const p = $("#pickdes"); p.disabled = on; p.textContent = on ? "Esta es la invitación elegida" : `Elegir la invitación ${d.name}`;
  const l = VAR(d.de || d.k), v = $("#desvar"); v.hidden = l.length < 2; v.innerHTML = l.length < 2 ? "" : l.map(x => `<button type="button" class="chip" data-var="${x.k}" aria-pressed="${x.k === d.k}">${x.v}</button>`).join("") }
/* otra versión del mismo diseño: cambia la que se ve, sin moverse de lugar */
function desVar(k) { (S.var = S.var || {})[fam(k)] = k; const el = $$("#caru .inv")[S.design]; el.className = invCls(k); el.innerHTML = invHTML(k); ajustaPartes(); caruGo(S.design, false); caruPaint(); desInfo(); $(`#desvar [data-var="${k}"]`).focus({ preventScroll: true }) }
function caruGo(i, smooth) { const c = $("#caru"), el = c && c.children[i]; if (!el) return; c.scrollTo({ left: el.offsetLeft + el.offsetWidth / 2 - c.clientWidth / 2, behavior: smooth && !reduce ? "smooth" : "auto" }) }
function mountCarousel() {
  const c = $("#caru"); if (!c) return; c.addEventListener("scroll", () => { if (!caruRaf) caruRaf = requestAnimationFrame(caruPaint) }, { passive: true });
  let down = null; c.addEventListener("pointerdown", e => { if (e.pointerType === "mouse") down = { x: e.clientX, l: c.scrollLeft, m: false } });
  addEventListener("pointermove", e => { if (!down || !c.isConnected) return; const dx = e.clientX - down.x; if (Math.abs(dx) > 4) { down.m = true; c.classList.add("drag"); c.scrollLeft = down.l - dx } });
  addEventListener("pointerup", () => { if (!down) return; const m = down.m; down = null; if (m && c.isConnected) { c.dataset.moved = 1; setTimeout(() => { c.classList.remove("drag"); delete c.dataset.moved; caruGo(S.design, true) }, 0) } });
  ajustaPartes(); caruGo(S.design, false); caruPaint(); desInfo()
}

/* ---------- invitados y mesas ---------- */
const GRP = () => ({ ...Object.fromEntries(grupos().map(g => [g.k, [g.n, COLG[g.c % COLG.length]]])), "": ["Sin grupo", "#77736c"] });
const grp = g => GRP()[g.grupo] || GRP()[""];
const ini = n => esc(n.replace(/^T[íi][oa] /, "").slice(0, 2));
const RS = { si: ["Va", "ok"], quizas: ["Tal vez", "later"], no: ["No va", "no"], "": ["Sin responder", "none"] };
const TODOS = () => D.invitados || [], INV = () => TODOS().filter(g => !g.espera); /* los de la lista de espera no cuentan en nada */
/* cuántas personas van, separadas por comida y solo fiesta: es lo que piden la comida y las mesas */
const cnt = () => { const l = r => INV().filter(g => g.respuesta === r), van = f => l("si").filter(g => esFiesta(g) === f).reduce((s, g) => s + 1 + g.acompanantes, 0); return { comida: van(false), fiesta: van(true), quizas: l("quizas").length, no: l("no").length, "": l("").length, faltan: [...l("quizas"), ...l("")].reduce((s, g) => s + 1 + +conPareja(g), 0) } };
const piden = () => INV().filter(g => g.cambio && g.cambio.estado === "pendiente");
/* lo que respondió o pide un invitado, dicho a los novios */
const queDice = (g, x) => x.respuesta === "no" ? "no va" : x.acompanantes ? `van los dos, con ${esc(x.pareja) || "su pareja"}` : conPareja(g) ? "va sin pareja" : "va";
const GF = { all: () => true, comida: g => g.respuesta === "si" && !esFiesta(g), fiesta: g => g.respuesta === "si" && esFiesta(g), quizas: g => g.respuesta === "quizas", no: g => g.respuesta === "no", "": g => !g.respuesta };
const seatable = () => INV().filter(g => !esFiesta(g)).filter(g => g.respuesta === "si" || g.respuesta === "quizas");
/* al que respondió tal vez y va con su pareja se le guardan los dos puestos: una pareja nunca se separa */
const seats = g => 1 + (g.respuesta === "si" ? g.acompanantes : g.respuesta === "quizas" && conPareja(g) ? 1 : 0);
let mesaT = 0; function saveMesas() { clearTimeout(mesaT); mesaT = setTimeout(() => call("mat_mesas", own({ p_lista: INV().map(g => ({ id: g.id, mesa: g.mesa })) })).catch(() => { }), 500) }
/* a la pareja que anotó el invitado los novios puede que no la conozcan: siempre se les dice de quién es */
const parejaDe = g => `${g.pareja}, pareja de ${g.nombre}`;
/* lo que hay que saber de un invitado, además de su grupo */
const notasDe = g => [!conPareja(g) || g.respuesta === "no" ? "" : g.respuesta !== "si" ? "Con pareja" : !g.acompanantes ? "Va sin pareja" : g.pareja ? g.pareja_inv ? parejaDe(g) : "" : "Van los dos, falta el nombre de su pareja", (q => q ? `Responde ${q.nombre}` : "")(g.por && deId(g.por)), ...(g.respuesta === "si" ? [dietaDe(g.extra, "d"), g.acompanantes ? dietaDe(g.extra, "p") : ""] : [])].filter(Boolean);
const mesaTxt = g => (m => m ? nombreMesa(m) : esFiesta(g) || g.respuesta === "no" ? "" : "Sin mesa")(g.mesa && W.mesas && W.mesas.lista ? mesaId(g.mesa) : null);
/* en el computador la lista es una tabla que se ordena por columna */
const GCOL = [["n", "Nombre", g => norma(g.nombre)], ["g", "Grupo", g => g.grupo ? norma(grp(g)[0]) : "zz"], ["a", "Invitado a", g => esFiesta(g) ? 2 : aqueCorto(g) ? 1 : 0], ["d", "Detalle", g => notasDe(g).length ? norma(notasDe(g).join(" ")) : "zz"], ["m", "Mesa", g => (t => /^Mesa \d/.test(t) ? "a" + t.replace(/\D/g, "").padStart(3, "0") : t === "Sin mesa" ? "y" : t ? "b" + t : "z")(mesaTxt(g))], ["r", "Respuesta", g => ["si", "quizas", "", "no"].indexOf(g.respuesta)]];
const gcab = () => `<div class="gcab solopc" role="group" aria-label="Ordenar la lista">${GCOL.filter(c => c[0] !== "m" || usa("mesas")).map(([k, t]) => `<button type="button" data-gs="${k}" aria-pressed="${S.gs === k}">${t}${S.gs === k ? `<i class="${S.gd < 0 ? "baja" : ""}"></i>` : ""}</button>`).join("")}</div>`;
const gOrden = l => { const c = enPC() && GCOL.find(x => x[0] === S.gs); return c ? l.map(g => [c[2](g), g]).sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0) * (S.gd || 1)).map(x => x[1]) : l };
const guestRows = () => gOrden(INV().filter(GF[S.gf] || GF.all).filter(g => norma(S.gq || "").split(" ").every(q => norma(`${g.nombre} ${g.pareja}`).includes(q)))).map(g => { const n = notasDe(g).map(esc), gr = g.grupo ? grp(g)[0] : g.origen === "invitado" ? "Respondió por el link. Falta ponerle grupo" : "Sin grupo"; return `<button type="button" class="row gst" data-inv="${g.id}"><span class="gav" style="--c:${grp(g)[1]}">${ini(g.nombre)}</span><span class="grow"><b>${esc(g.nombre)}${g.respuesta === "si" && g.acompanantes && g.pareja ? yPareja(g) : ""}</b><span class="muted">${[gr, ...n, aqueCorto(g)].filter(Boolean).join(". ").replace(/\.\. /g, ". ")}</span></span>${enPC() ? `<span class="tc">${gr}</span><span class="tc">${aqueTxt(g.invitado_a)}</span><span class="tc">${n.join(". ").replace(/\.\. /g, ". ")}</span>${usa("mesas") ? `<span class="tc">${esc(mesaTxt(g))}</span>` : ""}` : ""}<span class="state ${RS[g.respuesta][1]}">${RS[g.respuesta][0]}</span></button>` }).join("") || `<p class="muted" style="padding:14px 0">${INV().length ? "No hay nadie con eso." : "Todavía no hay nadie. Agréguenlos de a uno, o peguen la lista desde Excel o WhatsApp."}</p>`;
const conteoHTML = n => { const t = (k, l) => `<div><b class="num">${n[k]}</b><span>${l}</span></div>`;
  return `<div class="stack conteo"><h3>${n.comida + n.fiesta ? `${n.comida + n.fiesta === 1 ? "Va 1 persona" : `Van ${n.comida + n.fiesta} personas`}` : "Todavía no confirma nadie"}</h3><div class="kpis dos">${t("comida", "A la comida")}${t("fiesta", "Solo a la fiesta")}</div><div class="kpis tres">${t("quizas", "Tal vez")}${t("no", "No van")}${t("", "Sin responder")}</div>${n.faltan ? `<p class="muted">Si confirman todos los que faltan, se suman hasta ${n.faltan} ${n.faltan === 1 ? "persona" : "personas"}.</p>` : ""}${(c => usa("ceremonia") && c !== n.comida ? `<p class="muted">A la ceremonia ${c === 1 ? "va 1" : `van ${c}`}.</p>` : "")(INV().filter(g => g.respuesta === "si" && vaCer(g)).reduce((s, g) => s + 1 + g.acompanantes, 0))}</div>` };
const punto = t => t.replace(/\.?$/, "."); /* "Daniela P." ya trae su punto */
const pidenHTML = () => { const l = piden(); return l.length ? `<div class="box stack"><h3>${l.length === 1 ? "Te piden un cambio" : `Te piden ${l.length} cambios`}</h3>${l.map(g => `<div class="pide"><b>${esc(g.nombre)}</b><p>Confirmó que ${punto(queDice(g, g))} Ahora pide: ${punto(queDice(g, g.cambio))}</p>${g.cambio.nota ? `<p class="muted">“${esc(g.cambio.nota)}”</p>` : ""}<div class="pair"><button type="button" class="btn pri" data-resuelve="${g.id}" data-ok="1">Aceptar</button><button type="button" class="btn sec" data-resuelve="${g.id}" data-ok="">No aceptar</button></div></div>`).join("")}</div>` : "" };

const caps = () => (W.historia.caps || []).filter(c => c && (c.x || "").trim());

const muestraHTML = (c = "") => `<div class="muestra ${c}">${nombres(W, 84)}<p class="cuando"><span>${fdate().replace(/^\S+ /, "")}</span></p>${usa("milista") ? `<img src="casa/completa.webp" alt="" class="casita">` : ""}</div>`;
/* ---------- vistas ---------- */
const VISTA = { resv: "reserva", encv: "encargado" }; /* páginas con link propio, y a qué pantalla de los novios vuelven */
const PEST = { home: [], guest: [["casa", "Regalos", "caja"], ["dia", "El día", "cal"], ["historia", "Historia", "book"], ["musica", "Música", "nota"]], couple: [["panel", "Inicio", "home"], ["invitados", "Invitados", "gente"], ["fiesta", "El día", "cal"], ["plata", "Plata", "chart"], ["milista", "Regalos", "caja"]] };
const TABS = { home: [], get guest() { return PEST.guest.filter(x => !DEINV[x[0]] || usa(DEINV[x[0]])) }, get couple() { return PEST.couple.filter(x => usa(x[0])) } }; /* sin lo que apagaron en usar.js */
function thumbSeg() { const b = $("#modes button[aria-pressed=true]"), t = $("#modes .thumb"); if (b) { t.style.width = b.offsetWidth + "px"; t.style.transform = `translateX(${b.offsetLeft}px)` } }
function render() {
  acomoda();
  const m = mode(), local = W && W.ejemplo ? "Lista de ejemplo: todo es inventado" : API.remoto ? "" : "Mockup: lo que hagas se guarda solo en este navegador";
  $("#modes").style.display = S.slug && clave() ? "" : "none"; $$("#modes button").forEach(b => b.setAttribute("aria-pressed", b.dataset.as === m)); thumbSeg();
  $("#gohome").innerHTML = VISTA[S.tab] && MIS[S.resSlug] && MIS[S.resSlug].clave ? `<b>${BACK}Volver a mi matrimonio</b>Así lo ve quien recibe el link` : m === "home" ? `<b>Listas de novios</b>${local || "Nombre provisorio"}` : `<b>${BACK}Mis matrimonios</b>${local || esc(W.a + " y " + W.b)}`;
  const nav = $("#nav"), cur = m === "couple" ? raiz(S.tab) : S.tab === "grupo" ? "casa" : S.tab; nav.innerHTML = TABS[m].map(([k, l, i]) => `<button type="button" data-tab="${k}" aria-pressed="${cur === k}">${svg(i)}${l}</button>`).join(""); nav.style.display = TABS[m].length > 1 ? "" : "none"; 
  if (stageEl.parentNode) stageEl.remove();
  tema(); $("#view").innerHTML = `<div class="view">${VIEWS[S.tab]()}</div>`; scrollTo(0, 0); after(); lado(); if (S.baja) { S.baja = 0; const r = $("#regalos"); if (r) r.scrollIntoView({ block: "start" }) }
}
function keep() { const y = scrollY; acomoda(); tema(); if (stageEl.parentNode) stageEl.remove(); $("#view").innerHTML = `<div class="view" style="animation:none">${VIEWS[S.tab]()}</div>`; after(); lado(); scrollTo(0, y) }
function after() { ajustar(); if (S.tab === "casa") mountStage(); if (S.tab === "dia") avLeido(); if (S.tab === "milista") countUp($("#tot"), 0, total(), 1000); bars(); if (S.tab === "invita") mountCarousel(); else ajustaPartes(); pintaClima() }
function overviewHTML() {
  if (!G.length) return `<div class="empty"><p>La lista todavía no tiene regalos.</p><p class="muted">${clave() ? "Agrégalos desde Mi lista, en la vista de novios." : "Vuelve cuando los novios la tengan lista."}</p></div>`;
  const d = G.filter(isDone).length, rooms = Object.keys(ROOMS);
  return `${avCasa()}${vansCasa()}
  <div class="prog"><div class="top"><b>${d} de ${G.length} regalos listos</b><span class="muted">La casa se arma con cada regalo</span></div><span class="bar"><i data-w="${d / G.length * 100}%" style="width:0"></i></span></div>
  <div class="rows solopc">${rooms.map(k => { const [a, n] = roomCount(k); return `<button type="button" class="row" data-room="${k}" style="min-height:52px"><span class="grow"><b>${ROOMS[k].name}</b></span><span class="muted num">${n ? `${a} de ${n}` : "Sin regalos"}</span>${GO}</button>` }).join("")}</div>`
}
function roomHTML(k) { const l = G.filter(g => g.room === k).sort((a, b) => a.price - b.price); return `<div><h2>${ROOMS[k].name}</h2><p class="muted" style="margin-top:4px">${l.length ? "Toca un regalo en la casa o elige acá." : "Los novios no pidieron nada para esta pieza."}</p></div><div class="rows">${l.map(giftRow).join("")}</div>${l.length ? aviso() : ""}` }
const BANDS = { all: ["Todos", () => true], b1: ["Hasta $100.000", g => g.price <= 100000], b2: ["$100.000 a $500.000", g => g.price > 100000 && g.price <= 500000], b3: ["Más de $500.000", g => g.price > 500000] };
/* la lista completa, debajo de la casa */
function regalosHTML() {
  const list = G.filter(BANDS[S.filter][1]).sort((a, b) => isDone(a) - isDone(b) || pct(b) - pct(a) || a.price - b.price); /* primero los que están por completarse; al final los ya regalados */
  return `${head("Regalos", (n => n === 0 ? "Ya están todos regalados." : n === 1 ? "Queda 1 por regalar." : `Quedan ${n} por regalar.`)(G.filter(g => !isDone(g)).length))}
  ${colCaja()}
  <div class="chips">${Object.keys(BANDS).map(k => `<button type="button" class="chip" data-filter="${k}" aria-pressed="${S.filter === k}">${BANDS[k][0]}</button>`).join("")}</div>
  ${list.length ? `<div class="vitrina">${list.map(giftCard).join("")}</div>` : `<p class="muted">No hay regalos en ese rango.</p>`}${aviso()}`
}
function pintaRegalos() { const l = $("#regalos"); if (l) l.innerHTML = regalosHTML() }
const RSL = { si: "Confirmaste que vas", quizas: "Respondiste tal vez", no: "Avisaste que no vas", "": "Falta que confirmes" };
const wcard = (slug, w) => `<button type="button" class="wed" data-wed="${esc(slug)}">${w.sinParte ? `<span class="fmini" aria-hidden="true"><b class="num">${+w.fecha.slice(8)}</b>${new Date(w.fecha + "T12:00:00").toLocaleDateString("es-CL", { month: "long" })}</span>` : `<span class="${invCls(dis(w), w)} mini" aria-hidden="true">${invHTML(dis(w), w)}</span>`}
  <span class="grow"><b>${esc(w.a)} ${yo(w.b)} ${esc(w.b)}</b><span class="muted">${cap(fdate(w))}</span><span class="muted num">${faltan(w)}</span>
  ${w.clave ? `<span class="state">Tu lista</span>` : `<span class="state ${w.inv && w.inv.respuesta === "si" ? "ok" : w.inv ? "no" : "later"}">${w.inv && w.inv.respuesta === "si" ? CHECK : ""}${RSL[w.inv ? w.inv.respuesta : ""]}</span>`}</span>${GO}</button>`;
const diaHTML = w => `<div class="kv"><span class="muted">Fecha</span><b>${cap(fdate(w))}</b></div>
  <div class="kv"><span class="muted">Lugar</span><b>${esc(sitioDe(YO())[0]) || "Por confirmar"}</b>${sitioDe(YO())[1] ? `<span class="muted">${esc(sitioDe(YO())[1])}</span>` : ""}</div>
  ${vaCer(YO()) && w.parte && (w.parte.rec || w.parte.recdir) ? `<div class="kv"><span class="muted">Recepción</span><b>${esc(w.parte.rec || w.parte.recdir)}</b>${w.parte.rec && w.parte.recdir ? `<span class="muted">${esc(w.parte.recdir)}</span>` : ""}</div>` : ""}
  ${w.dress || w.nota ? `<div class="kv"><span class="muted">Dress code</span><b>${esc(w.dress) || "Sin indicación"}</b>${w.nota ? `<span class="muted">${esc(w.nota)}</span>` : ""}</div>` : ""}`;
const schedHTML = () => { const l = horasDe(W, YO()); return l.length ? `<div><h3>Horario</h3><div class="sched">${l.map(([h, t]) => `<b>${esc(h)}</b><span>${esc(t)}</span>`).join("")}</div></div>` : "" };
/* el clima llega después de dibujar la página; si no hay dato, no aparece */
function climaHTML(c) {
  const de10 = Math.round(c.lluvia * 10), hs = c.tipo === "normal" ? [] : horasDe(W, YO()).filter(([h, t]) => /^(0[6-9]|1\d|2[0-3]):/.test(h) && (CEREMONIA.test(t) || FIESTA.test(t)) && c.horas[+h.slice(0, 2)] != null);
  return `<h3>El clima</h3><p class="grados num">${c.max}°<span>${c.min}° de mínima</span></p>
  ${c.tipo === "normal" ? `<p>Es lo normal para esa fecha en ${esc(c.lugar)}. ${c.lluvia < .02 ? "Casi nunca llueve." : de10 < 1 ? "Rara vez llueve." : `Llueve ${de10} de cada 10 días.`}</p><p class="muted">Promedio de los últimos ${c.años} años. Dos semanas antes aparece acá el pronóstico.` : `<p>${c.cielo} en ${esc(c.lugar)}${c.lluvia == null ? "" : c.lluvia < 5 ? ", sin lluvia a la vista" : `, con ${c.lluvia}% de probabilidad de lluvia`}.${hs.length ? ` ${hs.map(([h, t], i) => `${i ? "a" : "A"} las ${esc(h)} (${esc(t.toLowerCase())}), ${Math.round(c.horas[+h.slice(0, 2)])}°`).join("; ")}.` : ""}</p><p class="muted">Pronóstico de hoy. Se afina a medida que se acerca el día.`} Datos de <a href="https://open-meteo.com/" target="_blank" rel="noopener">Open-Meteo</a>.</p>`
}
async function pintaClima() {
  if (!$("#clima") || !W) return; const k = W.direccion + W.lugar + W.fecha, c = await CLIMA(W.direccion || W.lugar, W.fecha), el = $("#clima"); if (!el || !W || k !== W.direccion + W.lugar + W.fecha) return;
  el.hidden = !c; el.innerHTML = c ? climaHTML(c) : ""
}
const DRESS = ["Formal", "Elegante sport", "Cóctel", "Libre"];
const pin = (k, l, ph, max = 80, aria = "") => `<label class="f">${l}<input type="text" data-p="${k}" value="${esc(W.parte[k])}" placeholder="${ph}" maxlength="${max}" autocomplete="off"${aria ? ` aria-label="${aria}"` : ""}></label>`;
/* cómo es la ceremonia y dónde la recepción: van con el parte o, si lo apagaron, en Lugar y horario */
const tipoHTML = () => `<div class="chips">${PARTE_TIPO.map(x => `<button type="button" class="chip" data-tipo="${x}" aria-pressed="${W.parte.tipo === x}">${x}</button>`).join("")}</div>`;
const recHTML = () => pin("rec", "Recepción, si es en otro lugar", "Nombre del lugar", 120) + pin("recdir", "Dirección de la recepción", "Calle, número y comuna", 200);
const pintaPartes = () => { $$("#caru .inv").forEach((el, i) => el.innerHTML = invHTML(LD()[i].k)); ajustaPartes() };
const VIEWS = {
  home() {
    const all = Object.entries(MIS).filter(([, w]) => w.a && w.fecha), mine = all.filter(([, w]) => w.clave), inv = all.filter(([, w]) => !w.clave).sort((a, b) => a[1].fecha < b[1].fecha ? -1 : 1);
    return `${all.length ? "" : `<section class="franja entrada"><h1>Una casa que se llena con cada regalo</h1><img src="casa/completa.webp" alt="Casa amoblada vista desde arriba" class="casita"></section>`}<div class="col puerta">${all.length ? `<div><h2>Tus matrimonios</h2><p class="muted" style="margin-top:4px">El tuyo y los que abriste en este navegador.</p></div>` : ""}
  ${mine.length ? `<div class="stack"><h3>Tu matrimonio</h3>${mine.map(([s, w]) => wcard(s, w)).join("")}</div>` : ""}
  ${inv.length ? `<div class="stack">${between("<h3>Te invitaron</h3>", `<span class="muted num">${inv.length} ${inv.length === 1 ? "matrimonio" : "matrimonios"}</span>`)}${inv.map(([s, w]) => wcard(s, w)).join("")}</div>` : ""}
  <div class="stack">${mine.length ? "" : `<button type="button" class="btn pri" id="crear">Crear mi matrimonio</button><button type="button" class="btn sec" data-entra="n">Ya tengo uno</button>`}<button type="button" class="btn sec" data-entra="m">Me invitaron</button>${mine.length ? `<button type="button" class="btn txt" id="crear">Crear otro matrimonio</button>` : ""}${API.remoto ? "" : `<button type="button" class="btn txt" id="ejemplo">Ver un matrimonio de ejemplo</button>`}</div>
  <p class="notice">${API.remoto ? "" : "Esto es un mockup para mostrar la idea. Lo que hagas queda solo en este navegador: no lo ve nadie más y los links no se abren en otro teléfono. "}Los pagos todavía no están activos: las listas funcionan en modo de prueba y no se mueve plata.</p></div>` },
  dia() {
    const ese = YO(), [sitio, dir] = sitioDe(ese), P = W.parte || {};
    const [sem, num, , mes, , an] = fdate().split(" ");
    return `<div class="dia${esHoy() ? " es-hoy" : ""}"><section class="franja" ${esHoy() ? "hidden" : ""}><h1 class="fecha"><span class="sem">${cap(sem)}</span> <span class="n">${num}</span> <span class="mes">de ${mes}, ${an}</span></h1>
    <div class="donde"><b>${esc(sitio) || "Lugar por confirmar"}</b>${dir ? `<span>${esc(dir)}</span>` : ""}${vaCer(ese) && (P.rec || P.recdir) ? `<span>Recepción: ${esc([P.rec, P.recdir].filter(Boolean).join(", "))}</span>` : ""}
      ${W.dress || W.nota ? `<span>${[W.dress && `Dress code: ${esc(W.dress.toLowerCase())}.`, esc(W.nota)].filter(Boolean).join(" ")}</span>` : ""}</div></section>
  <div class="col">${esHoy() ? hoyGuest(ese) : yaFue() ? despuesGuest() : ""}${esHoy() || yaFue() ? "" : avGuest()}${esHoy() && ese && ese.respuesta === "si" ? `<details class="pliega"><summary><b>Tu confirmación</b></summary>${asistencia(ese)}</details>` : yaFue() ? "" : asistencia(ese)}${yaFue() ? "" : cargoHTML(ese)}
  ${esHoy() || yaFue() ? "" : vansGuest(ese)}
  ${usa("capitanes") ? capGuest(ese) : ""}
  ${esHoy() || yaFue() ? "" : schedHTML()}
  <div id="clima" hidden></div>
  <div class="pair" ${yaFue() || esHoy() ? "hidden" : ""}>${sitio || dir ? `<button type="button" class="btn sec" id="mapa">Cómo llegar</button>` : ""}<button type="button" class="btn sec" id="calen">Al calendario</button></div>
  ${esHoy() ? vansGuest(ese) : ""}
  ${usa("faq") ? faqGuest() : ""}
  ${W.diseno && usa("invita") ? `<div><button type="button" class="${invCls(dis(W))} solo" data-gran aria-label="Ver la invitación en grande">${invHTML(dis(W), W, ese)}</button><p class="muted gnota">Toca la invitación para verla en grande.</p></div>` : ""}</div></div>` },
  estilo() {
    return `<div class="col">${head("Color y letra", `Cambian toda la página que ven tus invitados. <span id="saved">${S.saved || "Cada cambio se guarda solo."}</span>`, 1)}
  ${lados(muestraHTML(), `<div class="stack"><h3>Color</h3><div class="colores">${COLORES.map(([k, n]) => `<button type="button" data-estilo="color" data-v="${k}" data-color="${k}" aria-pressed="${document.body.dataset.color === k}"><i></i>${n}</button>`).join("")}</div></div>
  <div class="stack"><h3>Letra</h3><div class="letras">${LETRAS.map(([k, n]) => `<button type="button" data-estilo="letra" data-v="${k}" data-letra="${k}" aria-pressed="${document.body.dataset.letra === k}"><span>${esc(W.a[0])}&amp;${esc(W.b[0])}</span>${n}</button>`).join("")}</div></div>
  <button type="button" class="btn pri" data-as="guest" data-to="casa">Verla como invitado</button>`)}</div>` },
  datos() {
    return `<div class="col">${head("Lugar y horario", `Lo que ven tus invitados. <span id="saved">${S.saved || "Cada cambio se guarda solo."}</span>`, 1)}
  ${lados(`<div class="stack"><div class="pair"><label class="f">Nombre<input type="text" data-w="a" value="${esc(W.a)}" maxlength="40"></label><label class="f">Nombre<input type="text" data-w="b" value="${esc(W.b)}" maxlength="40"></label></div>
    <label class="f">Fecha${campoFecha(`data-w="fecha" required`, W.fecha)}</label>
    <label class="f">Lugar<input type="text" data-w="lugar" value="${esc(W.lugar)}" placeholder="Nombre del lugar" maxlength="120"></label><label class="f">Dirección<input type="text" data-w="direccion" value="${esc(W.direccion)}" placeholder="Calle, número y comuna" maxlength="200"></label></div>
  <div class="stack"><h3>Dress code</h3><div class="chips">${DRESS.map(d => `<button type="button" class="chip" data-dress="${d}" aria-pressed="${W.dress === d}">${d}</button>`).join("")}</div>
    <label class="f">Nota para los invitados<input type="text" data-w="nota" value="${esc(W.nota)}" placeholder="Por ejemplo, si es al aire libre" maxlength="300"></label></div>
  ${usa("invita") ? "" : `<div class="stack"><h3>Ceremonia y recepción</h3>${tipoHTML()}${recHTML()}</div>`}
  <div class="stack"><h3>Horario</h3>${horarioTop()}${usa("ceremonia") ? "" : `<p class="muted">La ceremonia está apagada: los invitados no ven esa hora.</p>`}${W.horario.map(([h, t], i) => `<div class="hr three">${campoHora(`data-sh="${i}"`, h)}<input type="text" data-st="${i}" value="${esc(t)}" placeholder="Qué pasa a esa hora" aria-label="Qué pasa a esa hora" maxlength="60"><button type="button" class="xr" data-delh="${i}" aria-label="Quitar esta hora">×</button></div>`).join("")}
    <button type="button" class="btn sec" id="addh">Agregar una hora</button></div>`, `<div class="stack">${between("<h3>Así lo ven</h3>", `<span class="muted">Se actualiza mientras escribes</span>`)}<div class="kvs box" id="prev">${diaHTML(W)}</div>
    <div id="clima" hidden></div>
    <button type="button" class="btn pri" data-as="guest" data-to="dia">Verlo como invitado</button></div>`, "form")}</div>` },
  casa() { return `<div class="casa"><div class="hero">${nombres(W, 104)}<p class="cuando"><span>${fdate().replace(/^\S+ /, "")}</span><span class="num">${faltan()}</span></p></div><div class="stageslot" id="stageSlot"></div><div class="under" id="under">${overviewHTML()}</div></div>${G.length ? `<section class="col wide" id="regalos">${regalosHTML()}</section>` : ""}` },
  historia() {
    const H = W.historia, c = H.caps || [], t = H.trivia || {}, has = i => c[i] && (c[i].x || "").trim(), cap_ = (i, n, body) => `<div class="chap"><p class="when">Capítulo ${n}</p>${c[i].t ? `<h3>${esc(c[i].t)}</h3>` : ""}${body}</div>`;
    const txt = i => `<p class="story">${esc(c[i].x)}</p>`, trivOn = t.q && (t.ops || []).filter(Boolean).length >= 2, open2 = !trivOn || S.trivia === 1 || MIS[S.slug].trivia, y = D.yo, abierto = MIS[S.slug].regale || y && (y.respuesta === "si" || y.respuesta === "no");
    if (![0, 1, 2].some(has)) return `<div class="col">${head("Su historia")}<div class="empty"><p>${novios()} todavía no escriben su historia.</p>${clave() ? `<p class="muted">Se escribe en Inicio, en Lo que ven tus invitados.</p>` : ""}</div></div>`;
    let n = 0; return `<div class="col">${head("Su historia", "Los capítulos se abren a medida que avanzas.")}<div class="tl">
  ${has(0) ? cap_(0, ++n, txt(0)) : ""}
  ${has(1) ? cap_(1, ++n, open2 ? txt(1) : `<div class="lockbox"><p><b>Responde para abrirlo.</b> ${esc(t.q)}</p><div class="chips">${t.ops.map((o, i) => o ? `<button type="button" class="chip" data-triv="${i}">${esc(o)}</button>` : "").join("")}</div>${S.trivia === 0 ? `<p class="muted">Casi. Prueba otra.</p>` : ""}</div>`) : ""}
  ${has(2) ? cap_(2, ++n, abierto ? txt(2) + (MIS[S.slug].regale || !G.length ? "" : `<p class="muted" style="margin-top:14px">Si quieres hacerles un regalo, elige de su lista. <button type="button" class="lnk" data-tab="lista">Ver los regalos</button></p>`) : `<div class="lockbox"><p class="muted">Se abre cuando confirmas si vas.</p><button type="button" class="btn pri" data-tab="dia">Confirmar</button></div>`) : ""}
  <button type="button" class="btn sec" data-tab="dia">Ver el horario y el lugar</button></div></div>` },
  historiaEd() {
    const H = W.historia, c = H.caps || [], t = H.trivia || {}, ph = ["Cómo nos conocimos", "El primer viaje", "Un mensaje para ti"], hint = ["Se ve apenas entran.", "Se abre respondiendo la pregunta de abajo.", "Se abre cuando el invitado confirma si va."];
    return `<div class="col">${head("Su historia", `Tres capítulos cortos. <span id="saved">${S.saved || "Cada cambio se guarda solo."}</span>`, 1)}
  <div class="trio">${[0, 1, 2].map(i => `<div class="stack"><div><h3>Capítulo ${i + 1}</h3><p class="muted" style="margin-top:2px">${hint[i]}</p></div><label class="f">Título<input type="text" data-ct="${i}" value="${esc(c[i] && c[i].t)}" placeholder="${ph[i]}" maxlength="80"></label><label class="f">Texto<textarea data-cx="${i}" maxlength="2000">${esc(c[i] && c[i].x)}</textarea></label></div>`).join("")}</div>
  <div class="stack medio"><div><h3>Pregunta para abrir el capítulo 2</h3><p class="muted" style="margin-top:2px">Si la dejas vacía, el capítulo 2 queda abierto.</p></div><label class="f">Pregunta<input type="text" data-tq value="${esc(t.q)}" placeholder="Por ejemplo: ¿dónde fue la primera cita?" maxlength="120"></label>
    ${[0, 1, 2].map(i => `<div class="hr opt3"><input type="text" data-to="${i}" value="${esc((t.ops || [])[i])}" placeholder="Opción ${i + 1}" aria-label="Opción ${i + 1}" maxlength="60"><button type="button" class="chip" data-tok="${i}" aria-pressed="${(t.ok || 0) === i}">Correcta</button></div>`).join("")}</div>
  <p class="notice">Las fotos y el video de la historia están pendientes: todavía no se pueden subir.</p>
  <button type="button" class="btn pri" data-as="guest" data-to="historia">Verla como invitado</button></div>` },
  panel() { return inicioHTML() },
  milista() {
    const A = (D.aportes || []).slice().reverse(), who = new Set(A.map(a => a.nombre).filter(Boolean)).size, gr = f => (D.colectas || []).find(c => c.id === f.colecta_id);
    const fila = f => `<div class="row"><span class="av">${esc((f.nombre || "?").trim()[0].toUpperCase())}</span><span class="grow"><b>${esc(f.nombre) || "Sin nombre"}</b><span class="muted num">${clp(f.monto)} · ${esc(f.regalo)}</span>${gr(f) ? `<span class="muted">Regalo grupal: ${esc(gr(f).nombre)}</span>` : ""}${f.saludo ? `<span class="muted">“${esc(f.saludo)}”</span>` : ""}</span>${f.agradecido ? `<span class="state">${CHECK}Agradecido</span>` : `<button type="button" class="chip" data-thank="${f.id}">Agradecer</button>`}</div>`;
    return `<div class="col"><div class="bal ancha"><span class="lab">${W.modo_prueba ? "Aportes de prueba" : "Recibido hasta hoy"}</span><span class="big num" id="tot">${clp(0)}</span><span class="sub">${who ? `De ${pers(who)}, en ${A.length} ${A.length === 1 ? "aporte" : "aportes"}.` : "Todavía no llega ninguno."}${W.modo_prueba ? " No se ha movido plata." : ""}</span>
    <div class="acts"><button type="button" id="share">Compartir la lista</button><button type="button" id="masreg">Agregar un regalo</button></div></div>
  ${lados(`${A.length ? `<div><h3>Aportes</h3><div class="rows" style="margin-top:6px">${A.slice(0, 5).map(fila).join("")}</div>${A.length > 5 ? `<details class="pliega"><summary><b>Ver los otros ${A.length - 5}</b></summary><div class="rows">${A.slice(5).map(fila).join("")}</div></details>` : ""}</div>` : `<div class="solopc"><h3>Aportes</h3><p class="muted" style="margin-top:4px">Acá aparecen a medida que llegan, para agradecerlos.</p></div>`}`, `${G.length ? `<div>${between(`<h3>La lista</h3>`, `<span class="muted num">${G.filter(isDone).length} de ${G.length} completos</span>`)}<div class="rows dobles" style="margin-top:6px">${G.slice().sort((a, b) => a.price - b.price).map(giftRow).join("")}</div></div>` : `<div class="empty"><p>La lista está vacía.</p><p class="muted">Cada regalo aparece en una pieza de la casa y ustedes le ponen el precio.</p></div>`}`, "gira")}
  <p class="notice">Los pagos todavía no están activos. Los aportes que ven son de prueba y no mueven plata.</p></div>` },
  invitados() {
    const hay = INV().length;
    return `<div class="col">${head("Invitados")}
  ${pidenHTML()}${hay ? conteoHTML(cnt()) : ""}
  ${menuHTML("invitados")}
  <div class="stack lista ${usa("mesas") ? "" : "sinmesas"}"><div class="entre"><h3>La lista</h3><button type="button" class="lnk" data-tab="grupos">Editar los grupos</button></div><div class="pair"><button type="button" class="btn pri" data-o="nuevo">Agregar</button><button type="button" class="btn sec" id="subelista">Subir planilla</button></div>
  ${hay ? `<input type="search" class="solo" id="gbusca" value="${esc(S.gq)}" placeholder="Buscar por nombre" aria-label="Buscar por nombre" autocomplete="off">
  <div class="chips">${[["all", "Todos"], ["comida", "A la comida"], ["fiesta", "Solo fiesta"], ["quizas", "Tal vez"], ["no", "No van"], ["", "Sin responder"]].map(([k, l]) => `<button type="button" class="chip" data-gf="${k}" aria-pressed="${S.gf === k}">${l}</button>`).join("")}</div>` : ""}
  ${hay ? gcab() : ""}<div class="rows" id="glist">${guestRows()}</div></div></div>` },
  grupos() { return gruposHTML() },
  fiesta() { return fiestaHTML() },
  plata() { return plataHTML() },
  pagina() { return paginaHTML() }, usar() { return usarHTML() },
  faq() { return faqHTML() }, avisos() { return avisosHTML() }, esedia() { return esediaHTML() },
  plan() { return planHTML() },
  cupos() { return cuposHTML() },
  proveedores() { return proveedoresHTML() },
  reserva() { return reservaHTML() },
  capitanes() { return capitanesHTML() },
  minuto() { return minutoHTML() },
  encargado() { return encargadoHTML() },
  imprimir() { return imprimirHTML() },
  grupo() { return grupoHTML() },
  resv() { return resVista() },
  encv() { return encVista() },
  cuenta() {
    const o = (t, d, s) => `<div class="row" style="align-items:flex-start"><span class="grow"><b>${t}</b><span class="muted">${d}</span></span>${s ? `<span class="state later">${s}</span>` : ""}</div>`;
    return `<div class="col">${head("Tu link y ajustes", "", 1)}
  ${lados(`<div class="stack"><h3>Tu link de novios</h3><p class="muted">Es la única llave para editar esta lista. Guárdalo: quien lo tenga puede editarla, y si lo pierdes no hay cómo recuperarlo todavía.</p><button type="button" class="btn sec" id="copynov">Copiar mi link de novios</button></div>`, `  <div><h3>Qué falta</h3><div class="rows" style="margin-top:6px">${o("Pagos reales", "Hoy los aportes son de prueba. Falta elegir el proveedor de pagos y cómo llega la plata a tu cuenta.", "Pendiente")}${o("Tarifa", "Hay tres opciones conversadas: comisión por regalo, cuota fija o mixta. Los montos no están definidos.", "Por definir")}${o("Avisos por WhatsApp", "El aviso automático cuando llega un regalo.", "Pendiente")}${o("Fotos por QR", "Un código por mesa para juntar las fotos de la fiesta.", "Pendiente")}${o("Entrar con cuenta", "Hoy se entra solo con el link, sin correo ni clave.", "Por definir")}</div></div>`)}</div>` },
  invita() {
    S.cat = S.cat || desDe(W).c; const L = LD(); S.design = Math.max(0, L.findIndex(d => d.k === dis(W))); const d = L[S.design];
    return `<div class="col">${head("La invitación", "Elige un diseño y escribe lo que dice. Desliza para verlos y toca uno para verlo en grande.", 1)}
  ${lados(`<div class="chips" role="group" aria-label="Estilo">${Object.entries(ESTILOS).map(([k, l]) => `<button type="button" class="chip" data-cat="${k}" aria-pressed="${S.cat === k}">${l}</button>`).join("")}</div>
  <div class="caru" id="caru" aria-label="Diseños de invitación">${L.map((x, i) => `<button type="button" class="${invCls(x.k)}" data-des="${i}" aria-label="Diseño ${x.name}">${invHTML(x.k)}</button>`).join("")}</div>
  <div class="caruinfo"><div><b id="desname">${d.name}</b><span class="muted" id="desnote">${d.note}</span></div><div class="dots" id="dots">${L.map((x, i) => `<button type="button" data-des="${i}" aria-label="${x.name}" aria-pressed="${i === S.design}"></button>`).join("")}</div></div><div class="chips" id="desvar" role="group" aria-label="Versión" hidden></div>
  <div class="stack"><button type="button" class="btn pri" id="pickdes"></button><button type="button" class="btn sec" id="perso">Personalizar</button><button type="button" class="btn sec" data-tab="invitados">Mandarla a cada invitado</button><button type="button" class="btn txt" data-o="sinparte">Hacemos los partes por otro lado</button>
  <p class="notice">Cada invitado recibe su propio link. Su invitación dice su nombre, si va solo o con su pareja, y a qué va: ceremonia, comida y fiesta, o solo la fiesta.</p></div>`, `<div class="stack"><div><h3>Lo que dice el parte</h3><p class="muted" style="margin-top:4px">Se actualiza mientras escribes. <span id="saved">${S.saved || "Cada cambio se guarda solo."}</span></p></div>
    <div class="pair">${pin("na", `Nombre de ${esc(W.a)}`, "Como va en el parte", 60)}${pin("nb", `Nombre de ${esc(W.b)}`, "Como va en el parte", 60)}</div>
    <div class="pair">${pin("aa", `Apellidos de ${esc(W.a)}`, "Opcional", 60)}${pin("ab", `Apellidos de ${esc(W.b)}`, "Opcional", 60)}</div>
    <p class="muted">Los apellidos salen en los diseños de dos tarjetas.</p>
    ${pin("pa1", `Papás de ${esc(W.a)}`, "Nombre y apellidos")}${pin("pa2", "", "Nombre y apellidos", 80, `Papás de ${esc(W.a)}, segunda persona`)}
    ${pin("pb1", `Papás de ${esc(W.b)}`, "Nombre y apellidos")}${pin("pb2", "", "Nombre y apellidos", 80, `Papás de ${esc(W.b)}, segunda persona`)}
    <p class="muted">Si los dejas en blanco, invitan ustedes. Si alguien falleció, se acostumbra poner una cruz después del nombre: †</p>
    <div class="stack"><span class="f">Ceremonia</span>${tipoHTML()}</div>
    ${recHTML()}
    <div class="stack">${pin("tenida", "Tenida, solo si quieren ponerla", "En blanco no sale en el parte", 60).replace("<input", '<input list="tenidas"')}<datalist id="tenidas">${TENIDAS.map(x => `<option value="${x}">`).join("")}</datalist>
    <p class="muted">En un parte se asume que la tenida es formal, así que no hace falta decirlo.</p></div>
    ${pin("rsvp", "Teléfono o correo para confirmar", "Opcional, también confirman en la app", 80)}${pin("pie", "Ciudad y fecha del parte", "Opcional, en blanco no sale", 60)}
    <button type="button" class="btn sec" data-tab="datos">Cambiar la fecha, la hora o el lugar</button></div>`, "queda")}</div>` },
  mesas() { return mesasHTML() },
  confirmar() { return confirmarHTML() },
  costo() { return costoHTML() },
  banquetera() { return banqueteraHTML() },
  musica() {
    const nov = mode() === "couple", L = nov ? masVotadas() : D.canciones.slice().sort((a, b) => b.votos - a.votos), max = Math.max(...L.map(x => x.votos), 1);
    return `<div class="col">${head(nov ? "Música" : "Canciones", nov ? "Lo que piden los invitados, los momentos clave y lo que no va." : "Cada invitado propone y vota. Las más votadas suben.", 1)}
  ${nov ? `<button type="button" class="btn pri" data-o="djwsp">Mandarle todo al DJ por WhatsApp</button>` : ""}
  ${(nov ? (a, b) => lados(`<h3>Lo que piden</h3>${a}${b}`, djHTML()) : (a, b) => lados(a, b, "propone"))(`<div class="stack"><label class="f">Proponer una canción<input type="text" id="song" placeholder="Nombre de la canción" autocomplete="off" maxlength="80"></label><div class="addsong"><label class="f">Artista<input type="text" id="artist" placeholder="Quién la canta" autocomplete="off" maxlength="80"></label><button type="button" class="btn ${nov ? "sec" : "pri"}" id="addsong">Proponer</button></div></div>`, `${L.length ? `<div class="songs" id="songs">${L.map((x, i) => `<div class="song" data-song="${x.id}"><span class="pos num">${i + 1}</span><span class="grow"><b>${esc(x.titulo)}</b><span class="muted">${esc(x.artista)}</span><span class="bar thin"><i style="width:${x.votos / max * 100}%"></i></span></span>
    <button type="button" class="vote" data-vote="${x.id}" aria-pressed="${x.mio}" aria-label="Votar por ${esc(x.titulo)}"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 2.5l4.5 5h-9z" fill="currentColor"/><path d="M7 7v4.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg><span class="num">${x.votos}</span></button>${nov ? `<button type="button" class="xr" data-o="vetacan" data-i="${esc(x.titulo)}" aria-label="Vetar ${esc(x.titulo)}">×</button>` : ""}</div>`).join("")}</div>` : `<div class="empty"><p>Todavía no hay canciones.</p><p class="muted">Propón la primera.</p></div>`}`)}${nov ? `<p class="notice">Armar la lista en Spotify con las más votadas está pendiente.</p>` : ""}</div>` }
};

/* ---------- hojas ---------- */
function openSheet(html) { sinToast(); $("#sheet").innerHTML = `<div class="grab"></div><button type="button" class="x" id="close" aria-label="Cerrar">×</button>${html}`; $("#sheet").scrollTop = 0; if (document.body.classList.contains("mira")) setView(); else $("#sheet").style.left = ""; $("#sheet").classList.add("on"); $("#scrim").classList.add("on") }
function closeSheet() { const was = $("#sheet").classList.contains("on"); if (was) sinToast(); $("#sheet").classList.remove("on"); $("#scrim").classList.remove("on"); if (document.body.classList.contains("mira")) { document.body.classList.remove("mira"); setFoco(null) } if (was && S.pending) playPending() }
function refreshUnder() { pins(); if ($("#under")) { $("#under").innerHTML = S.room ? roomHTML(S.room) : overviewHTML(); bars() } pintaRegalos() }
function playPending() {
  const p = S.pending; if (!p) return; S.pending = null; const g = byId(p.id); if (!g) return; const inCasa = mode() === "guest" && S.tab === "casa";
  if (lvl[g.key] && !inCasa) { lvl[g.key].a = target(g); lvl[g.key].k = 1; paint() }
  if (!inCasa) return; refreshUnder();
  const enCasa = g.at && OBJ[g.key], aviso_ = () => toast(p.to >= 1 ? enCasa ? `${g.name}: ya está en la casa.` : `${g.name}: listo.` : enCasa ? "Tu aporte ya se sumó. Llega a la casa cuando se complete." : "Tu aporte quedó anotado.");
  if (!enCasa || reduce) { if (lvl[g.key]) { lvl[g.key].a = target(g); lvl[g.key].k = 1; paint() } return aviso_() }
  llegaRegalo(g, p.from, p.to, ok => ok && aviso_())
}
function openGift(id, col = "", lista) { const g = byId(id); if (!g) return; if (mode() === "couple") return regaloSheet(g); S.col = col; S.gift = g.id; S.step = "gift"; S.amount = null; if (!lista) mirar(g); giftSheet() } /* desde la lista no se mueve la casa: al cerrar, queda donde iba */
function giftSheet() {
  const g = byId(S.gift), left = g.price - g.got, done = left <= 0, enCasa = document.body.classList.contains("mira"); /* con la casa a la vista basta una foto chica */
  if (S.step === "gift") {
    const opts = g.multi ? [20000, 50000, 100000].filter(a => a <= left - 1000).concat([left]) : [g.price]; if (!S.amount) S.amount = g.multi ? null : g.price;
    return openSheet(`<div class="stack">${enCasa ? `<div class="gmini">${thumb(g)}` : g.at ? `<div class="shot" style="${foto(g, 1)}"></div>` : ""}<div><p class="muted">${roomName(g)}</p><h2>${esc(g.name)}</h2></div>${enCasa ? "</div>" : ""}
    ${g.multi ? `<div><p class="num" style="margin-bottom:8px"><b>${clp(g.got)}</b> <span class="muted">de ${clp(g.price)}</span></p><span class="bar pv" style="height:6px"><i class="pre" id="pre" style="width:${Math.min(1, (g.got + (S.amount || 0)) / g.price) * 100}%"></i><i style="width:${pct(g) * 100}%"></i></span></div>` : ""}
    ${done ? `<p class="state">${CHECK}Este regalo ya está completo</p>` : `
    <div><h3 style="margin-bottom:10px">${g.multi ? "¿Con cuánto quieres aportar?" : "Monto del regalo"}</h3><div class="chips">${opts.map(a => `<button type="button" class="chip num" data-amt="${a}" aria-pressed="${S.amount === a}">${a === left && g.multi ? "Completarlo, " : ""}${clp(a)}</button>`).join("")}</div>
      ${g.multi && left > 20000 ? `<label class="rng"><span><span class="muted">O elige otro monto</span><b class="num" id="amtv">${S.amount ? clp(S.amount) : ""}</b></span><input type="range" id="amtr" min="${Math.min(10000, left)}" max="${left}" step="5000" value="${S.amount || 10000}" aria-label="Monto del aporte"></label>` : ""}</div>
    <label class="f">Tu nombre<input type="text" id="gname" value="${esc(S.name)}" placeholder="Cómo te conocen los novios" autocomplete="name" maxlength="60"></label>
    <p class="muted">Tu nombre y el monto los ven solo los novios.</p>
    <button type="button" class="btn pri" id="topay" ${S.amount ? "" : "disabled"}>Continuar</button>${g.multi && !S.col ? `<button type="button" class="btn txt" data-o="colnueva" data-i="${g.id}">Armar un grupo para este regalo</button>` : ""}`}</div>`)
  }
  if (S.step === "pay" && g.at) traerPuesto(g.key);
  if (S.step === "pay") return openSheet(`<div class="stack"><div><p class="muted">${esc(g.name)}</p><p class="amt num">${clp(S.amount)}</p></div>
    <div class="box"><p style="font-weight:600">Los pagos todavía no están activos</p><p class="muted" style="margin-top:4px">Esta lista está en modo de prueba. Si sigues, tu aporte queda anotado como prueba para ver cómo funciona: no se mueve plata y ${novios()} no reciben nada.</p></div>
    ${aviso()}<button type="button" class="btn pri" id="pay">Anotar aporte de prueba</button><button type="button" class="btn txt" id="backgift">Volver</button></div>`);
  const inCasa = S.tab === "casa";
  openSheet(`<div class="stack"><div style="display:flex;gap:14px;align-items:center"><span class="okmark"><svg width="26" height="26" viewBox="0 0 30 30" aria-hidden="true"><path d="M8 15.5l5 5L22.5 10" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span><div><h2>Aporte de prueba anotado</h2><p class="muted">No se movió plata.</p></div></div>
    ${g.multi ? `<div><p class="num" style="margin-bottom:8px"><b>${clp(g.got)}</b> <span class="muted">de ${clp(g.price)}</span></p><span class="bar" style="height:6px"><i data-w="${pct(g) * 100}%" style="width:${S.prev * 100}%"></i></span></div>` : ""}
    <label class="f">Déjales un saludo<textarea id="msg" placeholder="Escribe unas palabras para los novios" maxlength="600"></textarea></label>
    <button type="button" class="btn pri" id="send">${inCasa ? "Enviar saludo y ver la casa" : "Enviar saludo"}</button>
    ${!inCasa ? `<button type="button" class="btn sec" id="gocasa">Verlo en la casa</button>` : ""}
    ${S.col ? `<button type="button" class="btn sec" id="gogrupo">Volver al regalo grupal</button>` : ""}</div>`);
  requestAnimationFrame(() => requestAnimationFrame(() => $$(".sheet .bar i[data-w]").forEach(i => i.style.width = i.dataset.w)))
}
async function pay(btn) {
  btn.disabled = true; const g0 = byId(S.gift), from = pct(g0), h = hid(g0);
  try { S.aporte = await call("mat_aportar", { p_slug: S.slug, p_disp: DISP, p_datos: { regalo_id: g0.id, monto: S.amount, nombre: S.name.trim(), ...(S.col ? { colecta_id: S.col } : {}) } }) } catch (e) { btn.disabled = false; await load().catch(() => { }); return }
  S.pending = { id: g0.id, hid: h, from, to: from }; await load(); const g = byId(S.gift); S.pending.to = pct(g); S.prev = from; MIS[S.slug].regale = true; saveMis();
  if (S.tab === "grupo") { S.colD = await call("mat_colecta_ver", { p_slug: S.slug, p_id: S.col }).catch(() => S.colD); keep() }
  S.step = "done"; giftSheet(); confetti();
  $$(`#view [data-gift="${g.id}"]`).forEach(el => { if (el.classList.contains("gift")) el.outerHTML = giftCard(g); else if (el.classList.contains("row")) el.outerHTML = giftRow(g) })
}
function masRegalo() {
  const free = k => CAT.filter(c => c.room === k && !G.some(g => g.key === c.key));
  const casa = Object.keys(ROOMS).map(k => free(k).length ? `<div><p class="muted" style="margin-bottom:8px">${ROOMS[k].name}</p><div class="chips">${free(k).map(c => `<button type="button" class="chip" data-cat="${c.key}">${c.name}</button>`).join("")}</div></div>` : "").join("");
  openSheet(`<div class="stack"><div><h2>Agregar un regalo</h2><p class="muted">Elijan una idea y pónganle el precio.</p></div><div><details class="pliega" open><summary><b>Para la casa</b><span class="muted">Se dibuja al completarse</span></summary><div class="stack">${casa || `<p class="muted">Ya agregaron todo lo que hay en la casa.</p>`}</div></details>${Object.entries(FUERA).map(([k, n]) => `<details class="pliega"><summary><b>${n}</b><span class="muted">${k === "viaje" ? "Por partes" : "Lo que quieran"}</span></summary><div class="stack"><p class="muted">Salen en la lista, sin dibujo en la casa. El nombre se puede cambiar.</p><div class="chips">${ideasHTML(k)}</div></div></details>`).join("")}</div><button type="button" class="btn sec" id="otro">Escribir otra cosa</button></div>`)
}
function regaloSheet(g, c) {
  const nuevo = !g, n = g ? g.name : c ? c.name : "", multi = g ? g.multi : c ? c.multi : false;
  S.edit = { id: g && g.id, clave: c ? c.key : null, pieza: c ? c.room : null };
  openSheet(`<div class="stack"><div><p class="muted">${g ? roomName(g) : c ? roomName(c) : "Queda en la lista de regalos"}</p><h2>${nuevo ? "Agregar regalo" : "Editar regalo"}</h2>${g && g.who.length ? `<p class="muted">Aportaron ${enLista([...new Set(g.who)].map(esc))}. Esto lo ven solo ustedes.</p>` : ""}</div>
    <label class="f">Qué es<input type="text" id="nname" value="${esc(n)}" placeholder="Por ejemplo: juego de sábanas" maxlength="80"></label>
    <div class="pair"><label class="f">Precio en pesos<input type="text" id="nprice" class="plata" inputmode="numeric" value="${g ? miles(g.price) : ""}" placeholder="200.000"></label>
    ${nuevo && !c ? `<label class="f">Dónde va<select id="nroom">${Object.entries(FUERA).reverse().map(([k, n]) => `<option value="${k}">${n}</option>`).join("")}${Object.keys(ROOMS).map(k => `<option value="${k}">${ROOMS[k].name}</option>`).join("")}</select></label>` : "<span></span>"}</div>
    <label class="check"><input type="checkbox" id="nmulti" ${multi ? "checked" : ""}>Se puede regalar entre varios</label>
    <button type="button" class="btn pri" id="saveg">${nuevo ? "Agregar a la lista" : "Guardar regalo"}</button>
    ${g ? (g.got ? `<p class="notice">Ya tiene aportes por ${clp(g.got)}, así que no se puede borrar.</p>` : `<button type="button" class="btn txt" id="delg">Quitar de la lista</button>`) : ""}</div>`)
}
const RESP = [["", "Sin responder"], ["si", "Va"], ["si2", "Van los dos"], ["quizas", "Tal vez"], ["no", "No va"]];
function invSheet(g) {
  S.edit = { ...g }; conExtra(g); const p = g.por && deId(g.por), cargo = TODOS().filter(x => x.por === g.id), r0 = g.respuesta === "si" && g.acompanantes ? "si2" : g.respuesta, falta = g.respuesta === "" || g.respuesta === "quizas";
  openSheet(`<div class="stack"><div><h2>${conQuien(g)}</h2><p class="muted">${[esc(grp(g)[0]), g.espera ? "En lista de espera" : "", g.pareja_inv && g.acompanantes ? esc(parejaDe(g)) : "", cargo.length ? `Responde también por ${enLista(cargo.map(x => esc(x.nombre)))}` : ""].filter(Boolean).join(". ").replace(/\.\. /g, ". ")}</p></div>
    ${g.espera ? `<button type="button" class="btn pri" data-o="invitar" data-i="${g.id}">Pasar a la lista de invitados</button>` : `<div class="stack"><div><h3>Su respuesta</h3><p class="muted">Si les avisó por otro lado, anótenla acá.</p></div><div class="chips">${RESP.map(([k, l]) => `<button type="button" class="chip" data-er="${k}" aria-pressed="${r0 === k}" ${k === "si2" && !g.mas_uno ? "hidden" : ""}>${l}</button>`).join("")}</div><input type="hidden" id="eres" value="${r0}"></div>
    <div class="stack" id="eextra"></div>
    ${falta && !g.espera && horasPorVer() ? `<div class="aviso">El horario todavía es el recomendado${horaDe(W, g) ? `: le va a decir que parte a las ${horaDe(W, g)}` : ""}. <button type="button" class="lnk" data-tab="datos">Revisarlo</button></div>` : ""}
    <button type="button" class="btn ${falta ? "pri" : "sec"}" id="sendinv">${p ? `Mandársela a ${esc(p.nombre)}` : usa("invita") ? "Mandar su invitación por WhatsApp" : "Mandar su link para confirmar"}</button>${falta ? `<button type="button" class="btn sec" id="recuerda">Recordarle que confirme</button>` : ""}`}
    <details class="pliega" ${falta && !g.espera ? "open" : ""}><summary><b>Su invitación</b><span class="muted" id="einv"></span></summary><div class="stack">
    ${usa("invita") ? `<button type="button" class="${invCls(dis(W))} solo" id="epre" data-gran aria-label="Ver la invitación en grande">${invHTML(dis(W), W, g)}</button>` : ""}
    <label class="check"><input type="checkbox" id="emas" ${g.mas_uno ? "checked" : ""}>Va con su pareja</label>
    <label class="f" id="eparl" ${g.mas_uno ? "" : "hidden"}>Nombre de su pareja<input type="text" id="epar" value="${esc(g.pareja)}" placeholder="Si no lo sabes, se lo pedimos al confirmar" maxlength="60" autocomplete="off"></label>
    <label class="f">Invitado a<select id="ea">${aqueOps(g.invitado_a)}</select></label>
    <label class="check"><input type="checkbox" id="een" ${g.en ? "checked" : ""}>${usa("invita") ? "Su invitación y su mensaje van" : "Su mensaje va"} en inglés</label>${g.espera ? "" : `<button type="button" class="btn txt" id="copyinv">Copiar su link</button>`}</div></details>
    <details class="pliega"><summary><b>Sus datos</b><span class="muted">${g.fono ? "+" + esc(g.fono) : "Sin teléfono"}</span></summary><div class="stack">
    <label class="f">Nombre<input type="text" id="ename" value="${esc(g.nombre)}" maxlength="60"></label>
    <label class="f">Teléfono, para abrir su chat directo<input type="text" id="efono" inputmode="tel" value="${g.fono ? "+" + esc(g.fono) : ""}" placeholder="Opcional" maxlength="20" autocomplete="off"></label>
    <label class="f">Grupo<select id="egrp">${Object.entries(GRP()).map(([k, v]) => `<option value="${k}" ${g.grupo === k ? "selected" : ""}>${esc(v[0])}</option>`).join("")}</select></label>
    <label class="f">Quién responde por esta invitación<select id="epor"><option value="">Responde directo</option>${cargo.length ? "" : INV().filter(x => x.id !== g.id && !x.por).sort((a, b) => a.nombre.localeCompare(b.nombre, "es")).map(x => `<option value="${x.id}" ${g.por === x.id ? "selected" : ""}>${esc(x.nombre)}</option>`).join("")}</select></label><p class="muted">Sirve para quien no usa el teléfono: otro invitado confirma desde su propio link.</p>
    ${g.espera ? "" : `<button type="button" class="btn txt" data-o="aespera">Pasar a la lista de espera</button>`}<button type="button" class="btn txt" id="delinv">Quitar de la lista</button></div></details>
    <button type="button" class="btn sec" id="saveinv">Guardar cambios</button></div>`);
  ajustaPartes(); pintaExtra()
}
function nuevoSheet(esp) {
  openSheet(`<div class="stack"><div><h2>${esp ? "Agregar a la lista de espera" : "Agregar un invitado"}</h2>${esp ? `<p class="muted">No recibe nada hasta que lo pasen a invitados.</p>` : ""}</div><label class="f">Nombre<input type="text" id="iname" autocomplete="off" maxlength="60"></label><label class="f">Grupo<select id="igrp">${Object.entries(GRP()).map(([k, v]) => `<option value="${k}" ${S.igrp === k ? "selected" : ""}>${esc(v[0])}</option>`).join("")}</select></label><label class="f">Invitado a<select id="ia">${aqueOps("comida")}</select></label><label class="check"><input type="checkbox" id="imas">Va con su pareja</label><button type="button" class="btn pri" id="addinv" data-esp="${esp ? 1 : ""}">Agregar</button></div>`); $("#iname").focus()
}
const eRes = () => $("#eres") ? $("#eres").value : "", ponRes = v => { $("#eres").value = v; $$("[data-er]").forEach(b => b.setAttribute("aria-pressed", b.dataset.er === v)) };
const invForm = () => ({ id: S.edit.id, nombre: $("#ename").value.trim(), grupo: $("#egrp").value, respuesta: eRes().replace("2", ""), acompanantes: eRes() === "si2" ? 1 : 0, mas_uno: $("#emas").checked, pareja: $("#epar").value.trim(), invitado_a: $("#ea").value, fono: fonoDe($("#efono").value), extra: S.extra, en: $("#een").checked, por: $("#epor").value });
/* si va, los novios también pueden anotar su dieta, el bus y el alojamiento */
const pintaExtra = () => { const f = invForm(), x = $("#eextra"); $("#einv").textContent = `${f.mas_uno ? "Con pareja" : "Va solo"}, ${minus(aqueTxt(f.invitado_a))}`.replace("Va solo", "Una persona"); if (!x) return; x.hidden = f.respuesta !== "si" || !hayPreguntas(f); x.innerHTML = x.hidden ? "" : preguntasHTML(f, f.acompanantes, f.pareja, "ellos") };
/* el WhatsApp que acompaña la invitación: formal, o más suelto si el diseño es moderno. A quien va a la fiesta le dice la hora de la fiesta */
function mensajeInv(g, link) {
  const dos = conPareja(g), fi = esFiesta(g), cer = vaCer(g), h = horaDe(W, g);
  const quien = `${g.nombre}${dos && g.pareja ? ` ${yo(g.pareja)} ${g.pareja}` : ""}`, firma = `${W.a} ${yo(W.b)} ${W.b}`, cuando = `el ${fdate()}${h ? ` a las ${h}` : ""}`, tope = limiteOk() && quedan() >= 0 ? ` ${dos ? "Confirmen" : "Confirma"} ahí mismo hasta el ${largo(W.limite)}.` : "";
  if (g.en) return `Hello, ${g.nombre}${dos && g.pareja ? ` and ${g.pareja}` : ""}. We are getting married on ${enIngles(W)}${cer && h ? `, at ${h}` : ""}, and we would love to have you ${fi ? "at the party" : "with us"}${!cer && h ? `, from ${h}` : ""}.\n\n${usa("invita") ? "Here is your invitation" : "Here are the details"}: ${link}${limiteOk() && quedan() >= 0 ? `\n\nPlease let us know there by ${enIngles({ fecha: W.limite })}. "Voy" means yes and "No puedo" means no.` : `\n\nYou can reply there: "Voy" means yes and "No puedo" means no.`}\n\n${W.a} and ${W.b}`;
  const aca = usa("invita") ? `Acá está ${dos ? "su" : "tu"} invitación` : `Acá ${dos ? "pueden confirmar y ver" : "puedes confirmar y ver"} los detalles`;
  if (usa("invita") && desDe(W).c === "moderna") return `Hola, ${punto(quien)} ¡Nos casamos! ${fi ? "La fiesta es" : cer ? "Es" : "La celebración es"} ${cuando} y queremos que ${dos ? "estén" : "estés"} ahí.\n\n${aca}: ${link}${tope && `\n\n${tope.trim()}`}\n\n${firma}`;
  return `${quien}: queremos ${dos ? "invitarlos" : "invitarte"} a ${fi ? "la fiesta de " : cer ? "" : "la celebración de "}nuestro matrimonio, ${cuando}. Nos haría muy felices que nos ${dos ? "acompañen" : "acompañes"}.\n\n${aca}: ${link}${tope && `\n\n${tope.trim()}`}\n\nUn abrazo,\n${firma}`
}
const pintaInv = () => { if ($("#emas")) { const m = $("#emas").checked, o = $("[data-er=si2]"); $("#eparl").hidden = !m; if (o) { o.hidden = !m; if (!m && eRes() === "si2") ponRes("si") } const f = invForm(); if ($("#epre")) { $("#epre").innerHTML = invHTML(dis(W), W, { ...f, nombre: f.nombre || S.edit.nombre }); ajustaPartes() } pintaExtra() } };
/* a quien responde por otro */
const mensajePor = (g, q) => `Hola, ${punto(q.nombre)} ¿Nos ayudas con la confirmación de ${g.nombre}${conPareja(g) && g.pareja ? ` ${yo(g.pareja)} ${g.pareja}` : ""} para nuestro matrimonio, el ${fdate()}? Desde tu propia invitación puedes responder las dos.\n\nEstá acá: ${linkPersonal(q)}\n\nUn abrazo,\n${W.a} ${yo(W.b)} ${W.b}`;
/* antes de mandar se guarda lo que se ve, para que el link diga lo mismo que la invitación */
const guardaInv = () => call("mat_invitado_guardar", own({ p_datos: invForm() })).then(load);
function ics() {
  const d = W.fecha.replace(/-/g, ""), h = (horasDe(W, YO()).find(x => /^\d\d:\d\d$/.test(x[0])) || [])[0], e = s => String(s).replace(/([,;\\])/g, "\\$1");
  const nx = new Date(Date.parse(W.fecha + "T12:00:00Z") + 864e5).toISOString().slice(0, 10).replace(/-/g, "");
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Lista de novios//ES", "BEGIN:VEVENT", "UID:" + S.slug + "@lista-de-novios", "DTSTAMP:" + new Date().toISOString().replace(/[-:]|\.\d+/g, ""),
    h ? `DTSTART:${d}T${h.replace(":", "")}00` : `DTSTART;VALUE=DATE:${d}`, h ? "DURATION:PT8H" : `DTEND;VALUE=DATE:${nx}`, "SUMMARY:" + e(`Matrimonio de ${W.a} ${yo(W.b)} ${W.b}`), sitioDe(YO()).some(Boolean) ? "LOCATION:" + e(sitioDe(YO()).filter(Boolean).join(", ")) : "", "URL:" + linkInv(), "END:VEVENT", "END:VCALENDAR"].filter(Boolean);
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([L.join("\r\n")], { type: "text/calendar" })); a.download = "matrimonio.ics"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
/* ---------- confirmar asistencia: al confirmar, la respuesta queda cerrada; después solo se pide el cambio ---------- */
const novios = () => `${esc(W.a)} ${yo(W.b)} ${esc(W.b)}`;
const queDigo = (y, x) => x.respuesta === "no" ? "No vas" : x.acompanantes ? `Van tú ${x.pareja ? `${yo(x.pareja)} ${esc(x.pareja)}` : "y tu pareja"}` : y.mas_uno ? "Vas sin pareja" : "Vas";
/* los que tiene a su cargo: responde por ellos desde su propio link */
const cargoHTML = y => !y || !(y.cargo || []).length ? "" : `<div class="stack">${y.cargo.map(c => {
  const ok = c.respuesta === "si" || c.respuesta === "no", pend = c.cambio && c.cambio.estado === "pendiente", va = c.respuesta === "no" ? "No va" : c.acompanantes ? `Van ${esc(c.nombre)} ${yo(c.pareja || "")} ${esc(c.pareja) || "su pareja"}` : "Va", ops = c.mas_uno ? [["si", 1, "Van los dos"], ["si", 0, "Va sin pareja"], ["no", 0, "No puede"]] : [["si", 0, "Va"], ["no", 0, "No puede"]];
  return `<div class="box stack cerrada"><div><h3>${ok ? esc(c.nombre) : `¿${c.mas_uno ? "Van" : "Va"} ${esc(c.nombre)}${c.mas_uno && c.pareja ? ` ${yo(c.pareja)} ${esc(c.pareja)}` : ""}?`}</h3><p class="muted">${ok ? "Tú respondes por esta invitación." : `Te pidieron que respondas por ${c.mas_uno ? "ellos" : "esta invitación"}. Es a ${aqueVa(c)}.`}</p></div>${ok ? `<div><span class="state">${CHECK}Confirmado</span><p class="va">${va}</p>${pend ? `<p class="muted">Pediste un cambio. Falta que lo acepten.</p>` : `<button type="button" class="lnk" data-camb="${c.id}">Pedir un cambio</button>`}</div>` : `<div class="rsvp">${ops.map(([k, ac, l]) => `<button type="button" data-wrsvp="${k}" data-ac="${ac}" data-por="${c.id}">${l}</button>`).join("")}</div>`}</div>` }).join("")}</div>`;
function asistencia(y) {
  const a = !y ? "" : `<p style="margin-top:4px">Tu invitación es ${esFiesta(y) ? "solo " : ""}a ${aqueVa(y)}${y.mas_uno ? `, con ${punto(esc(y.pareja) || "tu pareja")}` : "."}</p>`;
  if (y && (y.respuesta === "si" || y.respuesta === "no")) {
    const c = y.cambio, pend = c && c.estado === "pendiente";
    return `<div class="stack"><div><h3>${esc(y.nombre)}, ${y.respuesta === "no" ? "gracias por avisar" : y.acompanantes ? "los esperamos" : "te esperamos"}</h3>${a}</div>
    <div class="box stack cerrada"><div><span class="state">${CHECK}Confirmado</span><p class="va">${queDigo(y, y)}</p></div>
      ${y.respuesta === "si" && y.acompanantes && !y.pareja ? `<div class="stack">${parejaCampo("").replace(' id="rparl"', "")}<button type="button" class="btn pri" id="ponpareja">Guardar su nombre</button></div>` : ""}
      ${detalleHTML(y)}
      <p class="muted">${pend ? `Pediste cambiarlo a: ${punto((q => q[0].toLowerCase() + q.slice(1))(queDigo(y, c)))} Falta que ${novios()} lo acepten; mientras tanto vale lo que confirmaste.` : c ? `${novios()} no aceptaron el cambio que pediste. Sigue valiendo lo que confirmaste.` : `Tu respuesta quedó cerrada, porque con ella se arma${usa("mesas") ? "n las mesas y" : ""} la comida.`}</p>
      <button type="button" class="btn sec" id="${pend ? "anulacambio" : "pidecambio"}">${pend ? "Anular la solicitud" : "Pedir un cambio"}</button></div></div>`
  }
  const ops = y && y.mas_uno ? [["si", 1, y.pareja ? "Vamos los dos" : "Voy con mi pareja"], ["si", 0, "Voy sin pareja"], ["quizas", 0, "Tal vez"], ["no", 0, "No puedo"]] : [["si", 0, "Voy"], ["quizas", 0, "Tal vez"], ["no", 0, "No puedo"]], r = y ? y.respuesta : "";
  return `<div class="stack"><div><h3>${y ? `${esc(y.nombre)}, ${y.mas_uno ? "¿vienen?" : "¿vienes?"}` : "¿Vas?"}</h3>${a}<p class="muted" style="margin-top:4px">${r === "quizas" ? "Respondiste tal vez. Cuando lo sepas, confirma acá." : y && y.mas_uno ? "Falta que confirmen." : "Falta que confirmes."}${limiteOk() ? quedan() >= 0 ? ` Hay plazo hasta el ${largo(W.limite)}.` : ` El plazo era hasta el ${largo(W.limite)}, pero todavía ${y && y.mas_uno ? "pueden" : "puedes"} responder.` : ""}</p></div>
    ${y ? "" : `<label class="f">Tu nombre<input type="text" id="rname" value="${esc(S.name)}" placeholder="Nombre y apellido" autocomplete="name"></label>`}
    <div class="rsvp ${ops.length > 3 ? "dos" : ""}">${ops.map(([k, ac, l], i) => `<button type="button" data-wrsvp="${k}" data-ac="${ac}" ${!r && !i ? `class="pri"` : ""} aria-pressed="${r === k}">${l}</button>`).join("")}</div></div>`
}
const parejaCampo = v => `<label class="f" id="rparl">Nombre de tu pareja<input type="text" id="rpar" value="${esc(v)}" placeholder="Nombre y apellido" maxlength="60" autocomplete="off"></label>`;
/* "Tal vez" se guarda al tiro; ir o no ir pasa por "Confirmo" */
function responde(r, ac, por) {
  const c = por && D.yo.cargo.find(x => x.id === por), y = c || D.yo, nombre = y ? y.nombre : $("#rname").value.trim(); if (!nombre) { $("#rname").focus(); return toast("Escribe tu nombre para responder.") }
  S.conf = { nombre, respuesta: r, acompanantes: ac, pareja: "" }; S.por = c || null; conExtra(y); if (r === "quizas") return confirma(); const n = esc(nombre);
  openSheet(`<div class="stack"><h2>${c ? r === "no" ? `¿Confirmas que ${n} no puede ir?` : ac ? `¿Confirmas que ${n} va con su pareja?` : `¿Confirmas que ${n} va${c.mas_uno ? " sin pareja" : ""}?` : r === "no" ? "¿Confirmas que no puedes ir?" : ac ? "¿Confirmas que van los dos?" : y && y.mas_uno ? "¿Confirmas que vas sin pareja?" : "¿Confirmas que vas?"}</h2>
    ${!ac ? "" : y.pareja ? `<p>${c ? "Va" : "Vas"} con ${punto(esc(y.pareja))}</p>` : parejaCampo("").replace("tu pareja", c ? "su pareja" : "tu pareja")}
    ${r === "si" ? preguntasHTML(y, ac, y && y.pareja, c ? "ellos" : "yo") : ""}
    <p class="muted">Al confirmar, ${c ? "la" : "tu"} respuesta queda cerrada: con ella ${novios()} arman ${usa("mesas") ? "las mesas y " : ""}la comida. Si después algo cambia, les puedes pedir el cambio desde acá.</p>
    <button type="button" class="btn pri" id="confirmo">Confirmo</button><button type="button" class="btn txt" id="noaun">Todavía no</button></div>`)
}
async function confirma() {
  const c = S.conf, por = S.por, me = por || MIS[S.slug].inv || {};
  if (c.acompanantes && $("#rpar")) { c.pareja = $("#rpar").value.trim(); if (!c.pareja) { $("#rpar").focus(); return toast("Falta el nombre de la pareja.") } }
  if (c.respuesta === "si") { if (avisaFalta(por || D.yo)) return; c.extra = S.extra }
  const res = await call("mat_responder", { p_slug: S.slug, p_datos: { ...c, id: me.id, clave: me.clave } });
  if (por) { closeSheet(); await load(); keep(); return toast(`Confirmado. ${W.a} ${yo(W.b)} ${W.b} ya saben que ${c.nombre} ${c.respuesta === "no" ? "no puede ir" : c.acompanantes ? "va con su pareja" : "va"}.`) }
  MIS[S.slug].inv = { ...me, ...res }; saveMis(); S.name = c.nombre; store("mat_nombre", c.nombre); closeSheet(); await load(); keep();
  if (c.respuesta === "quizas") return toast("Respuesta guardada. Cuando lo sepas, confirma acá.");
  /* con la respuesta se abre el último capítulo y, después, un recordatorio suave de la lista */
  const tres = (W.historia.caps || [])[2], hay = tres && (tres.x || "").trim(), reg = G.some(g => !isDone(g)) && !MIS[S.slug].regale, dos = c.acompanantes, no = c.respuesta === "no";
  if (!hay && !reg) return toast(`Confirmado. ${W.a} ${yo(W.b)} ${W.b} ya saben que ${no ? "no puedes ir" : dos ? "van los dos" : "vas"}.`);
  openSheet(`<div class="stack"><div><p class="state">${CHECK}Confirmado</p><h2>${no ? "Gracias por avisar" : dos ? "Los esperamos" : "Te esperamos"}</h2><p class="muted">${novios()} ya saben que ${no ? "no puedes ir" : dos ? "van los dos" : "vas"}.</p></div>
    ${hay ? `<div class="box"><h3>Se abrió el último capítulo de su historia</h3></div><button type="button" class="btn pri" data-tab="historia">Leerlo</button>` : ""}
    ${reg ? `<p>Si quieres hacerles un regalo, en su lista hay de todos los precios${esFiesta(D.yo) && colLibres().length ? ", y también se puede entre varios" : ""}.</p><button type="button" class="btn ${hay ? "sec" : "pri"}" data-tab="lista">Ver la lista de regalos</button>` : ""}<button type="button" class="btn txt" id="noaun">Ahora no</button></div>`)
}
/* las opciones salen de cómo está la respuesta hoy: nunca se ofrece lo que ya se confirmó */
function cambioSheet(por) {
  const c = por && D.yo.cargo.find(x => x.id === por), y = c || D.yo, no = y.respuesta === "no", dos = !no && y.acompanantes, par = esc(y.pareja);
  const ops = no ? y.mas_uno ? [["si", 1, c ? "Van los dos" : "Vamos los dos"], ["si", 0, c ? "Va sin pareja" : "Voy sin pareja"]] : [["si", 0, c ? "Sí va" : "Sí voy"]]
    : dos ? [["si", 0, par ? `${par} no va` : `${c ? "Su" : "Mi"} pareja no va`], (par || c) && ["si", 1, par ? `${c ? "Va" : "Voy"} con otra persona` : "Poner el nombre de su pareja"], ["no", 0, "No puede ir ninguno"]].filter(Boolean)
    : [y.mas_uno && ["si", 1, `Ahora ${c ? "va" : "voy"} con ${c ? "su" : "mi"} pareja`], ["no", 0, c ? "Ya no puede ir" : "Ya no puedo ir"]].filter(Boolean);
  const hoy = no ? c ? "no va" : "no vas" : dos ? c ? `va con ${par || "su pareja"}` : `van tú ${par ? `${yo(y.pareja)} ${par}` : "y tu pareja"}` : `${c ? "va" : "vas"}${y.mas_uno ? " sin pareja" : ""}`, una = ops.length === 1;
  S.por = c || null; S.conf = una ? { respuesta: ops[0][0], acompanantes: ops[0][1] } : null;
  openSheet(`<div class="stack"><div><h2>Pedir un cambio${c ? ` para ${esc(c.nombre)}` : ""}</h2><p class="muted" style="margin-top:4px">Hoy está confirmado que ${punto(hoy)} El cambio le llega a ${novios()}, y vale desde que lo acepten.</p></div>
    <div class="stack" style="gap:10px"><h3>¿Qué cambió?</h3><div class="rsvp lista">${ops.map(([k, ac, l]) => `<button type="button" data-cop="${k}" data-ac="${ac}" aria-pressed="${una}">${l}</button>`).join("")}</div></div>
    ${ops.some(o => o[1]) ? parejaCampo(dos ? "" : y.pareja).replace('id="rparl"', 'id="rparl" hidden').replace("Nombre de tu pareja", dos && par ? `¿Con quién ${c ? "va" : "vas"}?` : `Nombre de ${c ? "su" : "tu"} pareja`) : ""}
    <label class="f">Mensaje, si quieres explicar<textarea id="rnota" maxlength="300"></textarea></label>
    <button type="button" class="btn pri" id="mandacambio">Enviar la solicitud</button></div>`)
}
async function pideCambio(datos, listo) {
  const y = S.por || MIS[S.slug].inv; await call("mat_cambio_pedir", { p_slug: S.slug, p_datos: { ...datos, id: y.id, clave: y.clave } }); closeSheet(); await load(); keep(); toast(listo)
}
const histPatch = () => saveSoon({ historia: W.historia });

/* ---------- eventos ---------- */
async function act(fn) { try { await fn(); await load(); keep() } catch (e) { } }
document.addEventListener("click", async e => {
  const t = e.target.closest("button"); if (!t) return;
  if (t.dataset.gran != null) return verGrande(t);
  if (t.id === "perso") return persoSheet(LD()[S.design].k);
  if (t.dataset.est != null) return persoPon(t.dataset.est);
  if (t.id === "persook") { if (W.diseno !== S.perso) { saveSoon({ diseno: S.perso }); toast(`Invitación ${DES.find(d => d.k === S.perso).name} elegida.`) } closeSheet(); return desInfo() }
  if (t.dataset.as) { await flush(); S.asGuest = t.dataset.as === "guest"; S.tab = t.dataset.to || (S.asGuest ? "casa" : "panel"); S.room = null; closeSheet(); render(); return pisa() }
  if (t.dataset.tab) { await flush(); const k = t.dataset.tab, m = mode(); if (m === "guest" && k !== "lista" && !TABS.guest.some(x => x[0] === k)) return; if (m === "couple" && !TABS.couple.some(x => x[0] === k) && !PADRE[k]) { S.asGuest = true } S.tab = k; S.room = null; closeSheet(); render(); return pisa() }
  if (t.id === "peek") return peek();
  if (t.dataset.vista) return cambiarVista(t.dataset.vista);
  if (t.dataset.room) return S.room === t.dataset.room ? null : enter(t.dataset.room);
  if (t.id === "back") return leave();
  if (t.dataset.gift) return openGift(t.dataset.gift, "", t.classList.contains("gift"));
  if (t.dataset.filter) { S.filter = t.dataset.filter; return pintaRegalos() }
  if (t.dataset.amt) { S.amount = +t.dataset.amt; $$("[data-amt]").forEach(b => b.setAttribute("aria-pressed", b === t)); $("#topay").disabled = false; return amtSync() }
  if (t.id === "topay") { S.name = $("#gname").value; store("mat_nombre", S.name.trim()); S.step = "pay"; return giftSheet() }
  if (t.id === "backgift") { S.step = "gift"; return giftSheet() }
  if (t.id === "pay") return pay(t);
  if (t.id === "close") return closeSheet();
  if (t.id === "send") { const v = $("#msg").value.trim(), had = !!S.pending && S.tab === "casa"; if (v) { try { await call("mat_saludar", { p_id: S.aporte, p_disp: DISP, p_saludo: v }) } catch (e) { return } } closeSheet(); if (!had) toast(v ? "Saludo enviado a los novios." : "Listo."); return }
  if (t.id === "gocasa") { const p = S.pending, g = byId(S.gift); S.pending = null; $("#sheet").classList.remove("on"); $("#scrim").classList.remove("on"); S.tab = "casa";
    if (lvl[g.key]) lvl[g.key].a = 0; render();
    return setTimeout(async () => { if (ROOMS[g.room]) await enter(g.room); setTimeout(() => { S.pending = p; playPending() }, reduce ? 0 : 1000) }, reduce ? 0 : 350) }
  if (t.id === "gogrupo") { const p = S.pending, g = p && byId(p.id); if (g && lvl[g.key]) { lvl[g.key].a = target(g); paint() } S.pending = null; return colAbre(S.col).catch(() => { }) }
  if (t.dataset.triv) { const ok = +t.dataset.triv === (W.historia.trivia.ok || 0); S.trivia = ok ? 1 : 0; if (ok) { MIS[S.slug].trivia = true; saveMis() } return keep() }
  if (t.id === "gohome") { if (VISTA[S.tab]) { const w = MIS[S.resSlug]; S.volver = w && w.clave ? VISTA[S.tab] : ""; location.hash = w && w.clave ? "#/m/" + S.resSlug : "#/"; return } if (!S.slug) return; await flush(); location.hash = "#/"; return }
  if (t.dataset.wed) { location.hash = "#/m/" + t.dataset.wed; return }
  if (t.dataset.entra) { const n = t.dataset.entra === "n"; return openSheet(`<div class="stack"><div><h2>${n ? "Entrar a mi matrimonio" : "Abrir mi invitación"}</h2><p class="muted" style="margin-top:4px">${n ? "Pega tu link de novios: es la llave para editarlo." : "Toca el link que te mandaron los novios, o pégalo acá. No necesitas cuenta."}</p></div><label class="f">Tu link<input type="text" id="pegar" autocomplete="off"></label><button type="button" class="btn pri" id="abrir">${n ? "Entrar" : "Abrir"}</button>${n ? `<p class="notice">Entrar con tu correo y un código está pendiente.</p>` : ""}</div>`) }
  if (t.id === "crear") return openSheet(`<div class="stack"><div><h2>Crear mi matrimonio</h2><p class="muted" style="margin-top:4px">Parte con los nombres y la fecha. El resto se completa después.</p></div>
    <div class="pair"><label class="f">Tu nombre<input type="text" id="ca" autocomplete="given-name" maxlength="40"></label><label class="f">El de tu pareja<input type="text" id="cb" autocomplete="off" maxlength="40"></label></div>
    <label class="f">Fecha del matrimonio${campoFecha(`id="cf"`, "")}</label><button type="button" class="btn pri" id="crearok">Crear mi matrimonio</button>
    <p class="notice">Queda guardado un link de novios en este navegador: es la llave para editar la lista.</p></div>`);
  if (t.id === "crearok") { t.disabled = true; try { const r = await call("mat_crear", { p_datos: { a: $("#ca").value, b: $("#cb").value, fecha: $("#cf").value } }); MIS[r.slug] = { clave: r.clave }; saveMis(); closeSheet(); S.tab = "home"; location.hash = "#/m/" + r.slug } catch (e) { t.disabled = false } return }
  if (t.id === "ejemplo") { t.disabled = true; try { const r = await call("mat_ejemplo", {}); MIS[r.slug] = { clave: r.clave }; saveMis(); location.hash = "#/m/" + r.slug } catch (e) { t.disabled = false } return }
  if (t.id === "abrir") { const m = $("#pegar").value.match(/#\/[mnre]\/[a-z0-9-]+(\/g)?(\/[a-f0-9-]+)?/); if (!m) return toast("Ese link no es de una lista. Cópialo completo desde la invitación."); location.hash = m[0]; return }
  if (t.dataset.wrsvp) return Promise.resolve(responde(t.dataset.wrsvp, +t.dataset.ac, t.dataset.por)).catch(() => { });
  if (t.id === "confirmo") { t.disabled = true; return confirma().catch(() => { }).finally(() => t.disabled = false) }
  if (t.id === "noaun") return closeSheet();
  if (t.id === "ponpareja") { const p = $("#rpar").value.trim(), y = MIS[S.slug].inv; if (!p) { $("#rpar").focus(); return toast("Falta el nombre de tu pareja.") } return act(async () => { await call("mat_extra", { p_slug: S.slug, p_datos: { id: y.id, clave: y.clave, pareja: p } }); toast(`Listo. ${W.a} ${yo(W.b)} ${W.b} ya saben con quién vas.`) }) }
  if (t.id === "pidecambio") return cambioSheet();
  if (t.dataset.camb) return cambioSheet(t.dataset.camb);
  if (t.id === "anulacambio") { S.por = null; return pideCambio({ respuesta: "" }, "Solicitud anulada.").catch(() => { }) }
  if (t.dataset.cop) { S.conf = { respuesta: t.dataset.cop, acompanantes: +t.dataset.ac }; $$("[data-cop]").forEach(b => b.setAttribute("aria-pressed", b === t)); if ($("#rparl")) $("#rparl").hidden = !S.conf.acompanantes; return }
  if (t.id === "mandacambio") { if (!S.conf) return toast("Elige qué quieres cambiar."); const p = S.conf.acompanantes ? $("#rpar").value.trim() : ""; if (S.conf.acompanantes && !p) { $("#rpar").focus(); return toast("Falta el nombre.") }
    t.disabled = true; return pideCambio({ ...S.conf, pareja: p, nota: $("#rnota").value }, `Solicitud enviada a ${W.a} ${yo(W.b)} ${W.b}.`).catch(() => { }).finally(() => t.disabled = false) }
  if (t.dataset.resuelve) { const g = INV().find(x => x.id === t.dataset.resuelve), ok = !!t.dataset.ok; return act(async () => { await call("mat_cambio_resolver", own({ p_id: g.id, p_aceptar: ok })); toast(ok ? `Cambio aceptado. ${g.nombre} ya aparece así en la lista.` : `No aceptaste el cambio. ${g.nombre} lo verá en su invitación.`) }) }
  if (t.id === "mapa") return window.open("https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(sitioDe(YO()).filter(Boolean).join(", ")), "_blank", "noopener");
  if (t.id === "calen") return ics();
  if (t.dataset.estilo) { saveSoon({ [t.dataset.estilo]: t.dataset.v }); return keep() }
  if (t.dataset.tipo) { W.parte.tipo = W.parte.tipo === t.dataset.tipo ? "" : t.dataset.tipo; saveSoon({ parte: W.parte }); $$("[data-tipo]").forEach(b => b.setAttribute("aria-pressed", b.dataset.tipo === W.parte.tipo)); return pintaPartes() }
  if (t.dataset.dress) { saveSoon({ dress: W.dress === t.dataset.dress ? "" : t.dataset.dress }); $$("[data-dress]").forEach(b => b.setAttribute("aria-pressed", b.dataset.dress === W.dress)); $("#prev").innerHTML = diaHTML(W); return }
  if (t.id === "addh") { W.horario.push(["", ""]); saveSoon({ horario: W.horario }); return keep() }
  if (t.dataset.delh) { W.horario.splice(+t.dataset.delh, 1); saveSoon({ horario: W.horario }); return keep() }
  if (t.dataset.tok) { const H = W.historia; H.trivia = H.trivia || {}; H.trivia.ok = +t.dataset.tok; $$("[data-tok]").forEach(b => b.setAttribute("aria-pressed", b === t)); return histPatch() }
  if (ESTILOS[t.dataset.cat]) { await flush(); S.cat = t.dataset.cat; return keep() }
  if (t.dataset.des) { if ($("#caru").dataset.moved) return; if (+t.dataset.des === S.design && t.closest("#caru")) return verGrande(t); return caruGo(+t.dataset.des, true) }
  if (t.dataset.var) return desVar(t.dataset.var);
  if (t.id === "pickdes") { saveSoon({ diseno: LD()[S.design].k }); desInfo(); return toast(`Invitación ${LD()[S.design].name} elegida.`) }
  if (t.id === "sendinv" || t.id === "recuerda" || t.id === "copyinv") {
    if ($("#efono").value.trim() && !fonoDe($("#efono").value)) { $("#efono").focus(); return toast("Revisa el teléfono: van los 9 números, o con el código del país.") }
    const f = invForm(), l = linkPersonal(S.edit); if (!f.nombre) return toast("Falta el nombre del invitado.");
    const q = f.por && deId(f.por); if (t.id !== "copyinv") open(`https://wa.me/${q ? q.fono : f.fono}?text=` + encodeURIComponent(q ? mensajePor(f, q) : (t.id === "recuerda" ? mensajeRec : mensajeInv)(f, l)), "_blank", "noopener");
    else try { await navigator.clipboard.writeText(l); toast(`Link de ${f.nombre} copiado.`) } catch (x) { toast("No se pudo copiar el link.") }
    return guardaInv().then(keep, () => { })
  }
  if (t.id === "share") return share(linkInv(), `Lista de novios de ${W.a} ${yo(W.b)} ${W.b}`);
  if (t.id === "copynov") return share(linkNov(), "Mi link de novios");
  if (t.dataset.cat) return regaloSheet(null, CATK[t.dataset.cat]);
  if (t.id === "otro") return regaloSheet(null, null);
  if (t.id === "saveg") { const E = S.edit, n = $("#nname").value.trim(), p = parseInt($("#nprice").value.replace(/\D/g, ""), 10); if (!n || !p) return toast("Falta el nombre o el precio del regalo.");
    t.disabled = true; try { await call("mat_regalo_guardar", own({ p_datos: { id: E.id, clave: E.clave, pieza: E.pieza || ($("#nroom") && $("#nroom").value) || "", nombre: n, precio: p, entre_varios: $("#nmulti").checked } })) } catch (e) { t.disabled = false; return }
    closeSheet(); await load(); keep(); return toast(E.id ? "Regalo guardado." : `${n} quedó en la lista.`) }
  if (t.id === "delg") { closeSheet(); return act(() => call("mat_regalo_borrar", own({ p_id: S.edit.id }))) }
  if (t.dataset.thank) return graSheet(D.aportes.find(a => a.id === t.dataset.thank));
  if (t.id === "wsp") { wsp($("#tmsg").value, fonoPor(D.aportes.find(a => a.id === S.edit.id).nombre)); closeSheet(); return act(() => call("mat_agradecer", own({ p_id: S.edit.id }))) }
  if (t.id === "addinv") { const n = $("#iname").value.trim(); if (!n) { $("#iname").focus(); return toast("Falta el nombre del invitado.") } const esp = t.dataset.esp; S.igrp = $("#igrp").value; return act(async () => { await call("mat_invitado_guardar", own({ p_datos: { nombre: n, grupo: S.igrp, respuesta: "", mas_uno: $("#imas").checked, invitado_a: $("#ia").value, ...(esp ? { espera: Math.max(0, ...ESP().map(g => g.espera)) + 1 } : {}) } })); toast(`${n} ya está en la lista${esp ? " de espera" : ""}. Puedes agregar otro.`) }).then(() => nuevoSheet(esp)) }
  if (t.dataset.inv) return invSheet(deId(t.dataset.inv));
  if (t.dataset.er != null) { const f0 = eRes(); if (f0 === t.dataset.er) return; ponRes(t.dataset.er); pintaExtra(); return guardaInv().then(() => { keep(); toast(`${S.edit.nombre}: ${RESP.find(x => x[0] === t.dataset.er)[1].toLowerCase()}. Quedó anotado.`) }, () => ponRes(f0)) }
  if (t.id === "saveinv") { if ($("#efono").value.trim() && !fonoDe($("#efono").value)) { $("#efono").focus(); return toast("Revisa el teléfono: van los 9 números, o con el código del país.") } const d = invForm(); return act(async () => { await call("mat_invitado_guardar", own({ p_datos: d })); closeSheet() }) }
  if (t.id === "delinv") { closeSheet(); return act(() => call("mat_invitado_borrar", own({ p_id: S.edit.id }))) }
  if (t.dataset.gf != null && t.classList.contains("chip")) { S.gf = t.dataset.gf; $$("[data-gf]").forEach(b => b.setAttribute("aria-pressed", b === t)); $("#glist").innerHTML = guestRows(); return }
  if (t.dataset.gs) { S.gd = S.gs === t.dataset.gs ? -(S.gd || 1) : 1; S.gs = t.dataset.gs; return keep() }
  if (t.id === "masreg") return masRegalo();
  if (t.dataset.o && organizaClic(t) || mesasClic(t) || gestionClic(t)) return;
  if (t.dataset.vote) return act(() => call("mat_votar", { p_id: t.dataset.vote, p_disp: DISP }));
  if (t.id === "addsong") { const v = $("#song").value.trim(); if (!v) { $("#song").focus(); return toast("Escribe el nombre de la canción.") } return act(() => call("mat_cancion_proponer", { p_slug: S.slug, p_disp: DISP, p_titulo: v, p_artista: $("#artist").value })) }
});
function amtSync() { const g = byId(S.gift), p = $("#pre"), r = $("#amtr"), v = $("#amtv"); if (p) p.style.width = Math.min(1, (g.got + (S.amount || 0)) / g.price) * 100 + "%"; if (r && +r.value !== S.amount) r.value = S.amount; if (v) v.textContent = clp(S.amount) }
document.addEventListener("input", e => {
  const el = e.target, d = el.dataset;
  if (el.id === "amtr") { S.amount = +el.value; const g = byId(S.gift), left = g.price - g.got; if (left - S.amount < 1000) S.amount = left; /* no se deja un resto bajo el mínimo: nadie podría completarlo */ $$("[data-amt]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.amt === S.amount)); $("#topay").disabled = false; return amtSync() }
  if (d.w) { if ((d.w === "a" || d.w === "b" || d.w === "fecha") && !el.value.trim()) return; saveSoon({ [d.w]: el.value }); const p = $("#prev"); if (p) p.innerHTML = diaHTML(W); clearTimeout(pintaClima.t); if (["fecha", "direccion", "lugar"].includes(d.w)) pintaClima.t = setTimeout(pintaClima, 1200); return }
  if (d.p) { W.parte[d.p] = el.value; saveSoon({ parte: W.parte }); return pintaPartes() }
  if (d.sh) { W.horario[+d.sh][0] = el.value; return saveSoon({ horario: W.horario }) }
  if (d.st) { W.horario[+d.st][1] = el.value; return saveSoon({ horario: W.horario }) }
  const H = W && W.historia; if (!H) return;
  if (d.ct || d.cx) { H.caps = H.caps || []; const i = +(d.ct || d.cx); for (let k = 0; k <= i; k++) H.caps[k] = H.caps[k] || { t: "", x: "" }; H.caps[i][d.ct ? "t" : "x"] = el.value; return histPatch() }
  if ("tq" in d) { H.trivia = H.trivia || {}; H.trivia.q = el.value; return histPatch() }
  if (d.to) { H.trivia = H.trivia || {}; H.trivia.ops = H.trivia.ops || ["", "", ""]; H.trivia.ops[+d.to] = el.value; return histPatch() }
});
document.addEventListener("change", e => { if (["emas", "ea", "ename", "epar", "een"].includes(e.target.id)) return pintaInv(); });
document.addEventListener("keydown", e => {
  if (e.key === "Enter" && (e.target.id === "song" || e.target.id === "artist")) $("#addsong").click();
  if (e.key === "Enter" && e.target.id === "iname") $("#addinv").click();
  if (e.key === "Enter" && e.target.id === "pegar") $("#abrir").click();
  if (e.key === "Escape") { if ($("#sheet").classList.contains("on")) closeSheet(); else if (S.room) leave() }
});
$("#scrim").addEventListener("click", closeSheet); addEventListener("resize", () => { thumbSeg(); ajustar() });

/* ---------- rutas: #/ (inicio), #/m/slug (invitado o novios), #/n/slug/clave (link de novios),
   #/m/slug/g/id (regalo grupal), #/r/slug (reserva la fecha), #/e/slug/llave (encargado del día) ---------- */
let personal = false; /* se abrió un link personal: se entra como invitado, a El día */
async function route() {
  const h = location.hash.replace(/^#\/?/, "").split("/");
  if (h[0] === "n" && h[1] && h[2]) { MIS[h[1]] = { ...(MIS[h[1]] || {}), clave: h[2] }; saveMis(); history.replaceState(null, "", "#/m/" + h[1]); return route() }
  let col = ""; if (h[0] === "m" && h[2] === "g" && h[3]) { col = h[3]; history.replaceState(null, "", "#/m/" + h[1]); h.length = 2 }
  if (h[0] === "m" && h[1] && h[2]) { MIS[h[1]] = { ...(MIS[h[1]] || {}), inv: { clave: h[2] } }; saveMis(); S.slug = null; personal = true; history.replaceState(null, "", "#/m/" + h[1]); return route() }
  closeSheet();
  if ((h[0] === "r" || h[0] === "e") && h[1]) {
    S.slug = null; S.resSlug = h[1];
    try { if (h[0] === "r") { W = (await call("mat_ver", { p_slug: h[1], p_disp: DISP, p_yo: null })).m; S.tab = "resv" } else { S.enc = await call("mat_encargado", { p_slug: h[1], p_llave: h[2] || "" }); W = S.enc.m; S.tab = "encv" } }
    catch (e) { W = null; $("#nav").style.display = $("#modes").style.display = "none"; $("#gohome").innerHTML = "<b>Listas de novios</b>"; $("#view").innerHTML = `<div class="col"><div class="empty"><p>No pudimos abrir este link.</p><p class="muted">${esc(e.message) || "Revisa que esté completo."}</p></div></div>`; return }
    document.title = `${W.a} ${yo(W.b)} ${W.b}`; return render()
  }
  if (h[0] === "m" && h[1]) {
    const first = S.slug !== h[1]; S.slug = h[1];
    if (first) { Object.assign(S, { asGuest: false, room: null, elegidos: new Set(), abiertos: new Set(), antes: null, cara: "gente", pz: null, trivia: null, pending: null, saved: "", gf: "all", gq: "", mc: "", col: "", filter: "all" }); $("#view").innerHTML = `<div class="col"><p class="muted">Cargando</p></div>`; $("#nav").style.display = "none" }
    try { await load() } catch (e) {
      const mine = MIS[h[1]]; if (mine && !mine.a) { delete MIS[h[1]]; saveMis() } S.slug = null;
      $("#modes").style.display = "none"; $("#gohome").innerHTML = "<b>Listas de novios</b>"; $("#view").innerHTML = `<div class="col"><div class="empty"><p>No pudimos abrir esta lista.</p><p class="muted">Revisa que el link esté completo${API.remoto ? "" : ". En modo local, las listas solo se abren en el navegador donde se crearon"}.</p><button type="button" class="btn pri" id="gohome2" style="margin-top:14px" onclick="location.hash='#/'">Ir al inicio</button></div></div>`; return
    }
    if (first) { S.tab = clave() ? S.volver || "panel" : esHoy() || yaFue() ? "dia" : "casa"; S.volver = "" }
    if (personal) { personal = false; if (D.yo) { S.asGuest = true; S.tab = "dia"; if (!S.name) S.name = D.yo.nombre } }
    history.replaceState(huella(), "");
    if (col) { S.asGuest = true; try { return await colAbre(col) } catch (e) { S.tab = "lista" } }
    return render()
  }
  S.slug = null; D = W = null; G = []; S.tab = "home"; document.title = "Lista de novios"; render()
}
addEventListener("hashchange", route); addEventListener("popstate", atras);
route();
