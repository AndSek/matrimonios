/* App matrimonios, primera etapa. Sale de la maqueta aprobada: mismas pantallas, ahora con datos reales.
   Sin pagos: los aportes quedan registrados como prueba. La imagen de la casa es un render hecho con IA
   que Andro aprobó. casa/ trae la casa y cada pieza en grande; regalos/ trae la foto de cada regalo. */
const THREE_URL = "https://cdnjs.cloudflare.com/ajax/libs/three.js/r128/three.min.js";
const ROOMS = {
  living: { f: 1, name: "Living", c: [236, 470], s: 470 }, cocina: { f: 1, name: "Cocina y comedor", c: [505, 300], s: 450 },
  dorm: { f: 1, name: "Dormitorio", c: [815, 525], s: 430 }, pieza: { f: 1, name: "Pieza de invitados", c: [530, 755], s: 450 },
  bano: { f: 2, name: "Baño" }, estar: { f: 2, name: "Sala de estar" }, logia: { f: 2, name: "Logia" }, terraza: { f: 2, name: "Terraza" }
};
/* Lo que existe dibujado en la casa. Los novios eligen cuáles van en su lista y les ponen precio. */
const CAT = [
  ["sofa", "living", "Sofá", 1, [288, 530, 112, 80]], ["tele", "living", "Televisor", 1, [168, 600, 66, 56]], ["centro", "living", "Mesa de centro", 0, [203, 555, 36, 28]],
  ["librero", "living", "Librero", 0, [305, 312, 44, 92]], ["planta", "living", "Plantas", 0, [80, 528, 30, 46]],
  ["comedor", "cocina", "Mesa y sillas de comedor", 1, [392, 425, 78, 66]], ["florero", "cocina", "Florero", 0, [397, 398, 16, 22]], ["horno", "cocina", "Horno y encimera", 1, [608, 292, 44, 44]],
  ["campana", "cocina", "Campana", 0, [626, 200, 30, 42]], ["vajilla", "cocina", "Vajilla y copas", 0, [553, 165, 52, 40]], ["pisos", "cocina", "Pisos de la isla", 0, [468, 385, 36, 34]], ["tetera", "cocina", "Tetera", 0, [612, 268, 16, 16]],
  ["cama", "dorm", "Cama", 1, [835, 560, 100, 78]], ["comoda", "dorm", "Cómoda", 0, [715, 430, 44, 46]], ["veladores", "dorm", "Lámparas de velador", 0, [790, 412, 24, 26]],
  ["alfombra", "dorm", "Alfombra", 0, [745, 618, 60, 34]], ["cuadro", "dorm", "Cuadro", 0, [878, 402, 40, 34]],
  ["escritorio", "pieza", "Escritorio", 0, [372, 712, 62, 60]], ["cama2", "pieza", "Cama de invitados", 1, [545, 790, 96, 72]], ["librero2", "pieza", "Librero bajo", 0, [650, 700, 56, 56]],
  ["toallas", "bano", "Juego de toallas", 0], ["espejo", "bano", "Espejo", 0],
  ["sofacama", "estar", "Sofá cama", 1], ["parlante", "estar", "Parlante", 0], ["lampara", "estar", "Lámpara de pie", 0],
  ["lavadora", "logia", "Lavadora", 1], ["aspiradora", "logia", "Aspiradora", 0], ["plancha", "logia", "Plancha", 0],
  ["parrilla", "terraza", "Parrilla", 1], ["viaje", "terraza", "Luna de miel", 1]
].map(([key, room, name, multi, at]) => ({ key, room, name, multi: !!multi, at: at || null }));
const CATK = Object.fromEntries(CAT.map(c => [c.key, c]));

const $ = s => document.querySelector(s), $$ = s => document.querySelectorAll(s), clp = n => "$" + Math.round(n).toLocaleString("es-CL");
const esc = s => String(s == null ? "" : s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const reduce = matchMedia("(prefers-reduced-motion:reduce)").matches;
const store = (k, v) => v === undefined ? JSON.parse(localStorage.getItem(k) || "null") : localStorage.setItem(k, JSON.stringify(v));
const DISP = store("mat_disp") || (store("mat_disp", crypto.randomUUID()), store("mat_disp"));
let MIS = store("mat_mis") || {};
const saveMis = () => store("mat_mis", MIS);

const S = { slug: null, asGuest: false, tab: "home", view: "foto", room: null, floor: 1, gift: null, step: "gift", amount: null, showName: true, name: store("mat_nombre") || "", filter: "all", gf: "all", pick: null, justSat: null, trivia: null, pending: null, design: 0, extraT: 0, saved: "" };
let D = null, W = null, G = [];
const clave = () => S.slug && MIS[S.slug] && MIS[S.slug].clave || null;
const mode = () => !S.slug ? "home" : clave() && !S.asGuest ? "couple" : "guest";
const pct = g => Math.min(1, g.got / g.price), byId = id => G.find(g => g.id === id || g.key === id), isDone = g => pct(g) >= 1, hid = g => g.key || g.id;
const roomName = g => g.key === "viaje" ? "Fondo entre varios" : ROOMS[g.room] ? ROOMS[g.room].name : "Otros regalos";
const total = () => G.reduce((a, g) => a + g.got, 0);
const days = (w = W) => Math.max(0, Math.ceil((Date.parse(w.fecha + "T12:00:00Z") - Date.now()) / 864e5));
const fdate = (w = W, y = true) => new Intl.DateTimeFormat("es-CL", { weekday: "long", day: "numeric", month: "long", ...(y ? { year: "numeric" } : {}), timeZone: "UTC" }).format(new Date(w.fecha + "T12:00:00Z")).replace(",", "");
const cap = t => t[0].toUpperCase() + t.slice(1), dnum = (w = W) => w.fecha.split("-").reverse().map((x, i) => i === 2 ? x.slice(2) : x);
const faltan = (w = W) => { const n = days(w); return n === 0 ? "Es hoy o ya fue" : n === 1 ? "Falta 1 día" : `Faltan ${n} días` };
const linkInv = () => location.origin + location.pathname + "#/m/" + S.slug;
const linkPersonal = g => linkInv() + "/" + g.clave;
const linkNov = () => location.origin + location.pathname + "#/n/" + S.slug + "/" + clave();

const ICON = {
  caja: '<rect x="4" y="9" width="16" height="11" rx="1.5"/><path d="M3 9h18V6H3zM12 6v14M12 6c-1-3-5-3-4 0M12 6c1-3 5-3 4 0"/>',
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
const thumb = g => g.at ? `<span class="th" style="${foto(g)}"></span>` : `<span class="th">${svg(ICON[g.key] ? g.key : "caja")}</span>`;

/* ---------- datos ---------- */
function toast(t) { const el = $("#toast"); el.textContent = t; el.classList.add("on"); clearTimeout(toast.t); toast.t = setTimeout(() => el.classList.remove("on"), 3400) }
async function call(fn, args) { try { return await API.rpc(fn, args) } catch (e) { toast(e.message || "Algo falló. Prueba de nuevo."); throw e } }
const own = extra => ({ p_slug: S.slug, p_clave: clave(), ...extra });
const lvl = {}; const lv = p => p >= 1 ? 1 : p > 0 ? .28 + .4 * p : 0, target = g => lv(pct(g));
function ingest(d) {
  D = d; W = d.m;
  G = d.regalos.map(r => { const c = CATK[r.clave]; return { id: r.id, key: r.clave, room: r.pieza, name: r.nombre, price: r.precio, got: r.recibido, multi: r.entre_varios, who: r.quienes || [], at: c ? c.at : null } });
  const keep_ = S.pending ? S.pending.hid : drop.key; Object.keys(lvl).forEach(k => { if (!G.some(g => g.key === k)) delete lvl[k] });
  G.forEach(g => { if (!g.at) return; if (!lvl[g.key]) lvl[g.key] = { a: target(g), k: 1 }; else if (g.key !== keep_) { lvl[g.key].a = target(g); lvl[g.key].k = 1 } });
  const me = MIS[S.slug] || (MIS[S.slug] = {}); Object.assign(me, { a: W.a, b: W.b, fecha: W.fecha, diseno: W.diseno, parte: W.parte }); if (d.yo_regale) me.regale = true; if (me.inv) { if (d.yo) Object.assign(me.inv, d.yo); else delete me.inv } saveMis();
  if (!W.horario) W.horario = []; if (!W.historia) W.historia = {}; if (!W.parte) W.parte = {}; if (!W.guia) W.guia = {};
  document.title = `${W.a} y ${W.b}`;
}
/* la clave del link personal: dice a quién invitaron, si va con su pareja y si va a la comida o recién a la fiesta */
const miInv = () => (MIS[S.slug] && MIS[S.slug].inv || {}).clave || null;
async function load() {
  const k = clave();
  if (k) { const [p, v] = await Promise.all([call("mat_panel", own()), call("mat_ver", { p_slug: S.slug, p_disp: DISP, p_yo: miInv() })]); p.canciones = v.canciones; p.yo_regale = v.yo_regale; p.yo = v.yo; ingest(p) }
  else ingest(await call("mat_ver", { p_slug: S.slug, p_disp: DISP, p_yo: miInv() }));
  if (gl.ready) { sync3d(); labels3d() }
}
/* guardar campos del matrimonio sin recargar toda la pantalla: junta los cambios y los manda cada 0,6 s */
let saveT = 0, saveQ = {};
function saveSoon(patch) { Object.assign(saveQ, patch); Object.assign(W, patch); clearTimeout(saveT); mark("Guardando"); saveT = setTimeout(flush, 600) }
async function flush() { clearTimeout(saveT); const q = saveQ; saveQ = {}; if (!Object.keys(q).length) return; try { await call("mat_guardar", own({ p_datos: q })); mark("Cambios guardados"); Object.assign(MIS[S.slug], { a: W.a, b: W.b, fecha: W.fecha, diseno: W.diseno, parte: W.parte }); saveMis() } catch (e) { mark("No se guardó") } }
function mark(t) { S.saved = t; const el = $("#saved"); if (el) el.textContent = t }

/* ---------- la casa: dos vistas (foto con zonas que toman color, o 3D) ---------- */
const stageEl = document.createElement("div"); stageEl.className = "stage"; stageEl.id = "stage";
stageEl.innerHTML = `<div class="world" id="world"><canvas id="cv" role="img" aria-label="La casa de los novios vista desde arriba"></canvas><canvas id="cvr" aria-hidden="true"></canvas><div class="pins" id="pins"></div></div>
  <canvas id="caja" aria-hidden="true"></canvas>
  <div class="gl" id="gl"></div>
  <div class="p2"><div><h3>Segundo piso</h3><p class="muted" style="margin-top:6px">En la vista Foto falta la imagen de este piso. Míralo en 3D.</p><button type="button" class="btn pri" data-view="3d" style="margin-top:14px">Ver en 3D</button></div></div>
  <button type="button" class="back" id="back"><svg width="16" height="16" viewBox="0 0 16 16" aria-hidden="true"><path d="M10 3L5 8l5 5" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"/></svg>Toda la casa</button>
  <div class="seg floors" role="group" aria-label="Piso"><button type="button" data-floor="1">Piso 1</button><button type="button" data-floor="2">Piso 2</button></div>
  <div class="seg views" role="group" aria-label="Vista"><button type="button" data-view="foto">Foto</button><button type="button" data-view="3d">3D</button></div>
  <button type="button" class="peek" id="peek">Verla completa</button>`;
const world = stageEl.querySelector("#world"), glEl = stageEl.querySelector("#gl");
/* La casa se dibuja en dos capas: la casa entera y, encima, la pieza abierta con cuatro veces más detalle.
   Las coordenadas son siempre las de la casa (1024 por lado); cada capa usa los pixeles que traiga su imagen. */
const capa = id => { const c = stageEl.querySelector(id); return { c, ctx: c.getContext("2d"), img: null, x: 0, y: 0, w: 1024 } };
const casaL = capa("#cv"), piezaL = capa("#cvr"), fotos = {};
const cargar = src => fotos[src] || (fotos[src] = new Promise((ok, no) => { const i = new Image(); i.onload = () => ok(i); i.onerror = () => { delete fotos[src]; no(new Error("no cargó " + src)) }; i.src = src }));
function ponerImg(L, img, x, y, w) { L.img = img; L.x = x; L.y = y; L.w = w; L.c.width = L.c.height = img.naturalWidth; L.c.style.cssText = `left:${x}px;top:${y}px;width:${w}px;height:${w}px`; pintarCapa(L) }
const cuadroPieza = k => { const { c, s } = ROOMS[k], m = v => Math.max(0, Math.min(1024 - s, v - s / 2)); return [m(c[0]), m(c[1]), s] };
async function verPieza(k) {
  piezaL.c.classList.remove("on"); if (!k || !ROOMS[k].c) return;
  try { const img = await cargar(`casa/${k}.webp`); if (S.room !== k) return; velo(); ponerImg(piezaL, img, ...cuadroPieza(k)); piezaL.c.classList.add("on") } catch (e) { /* sin la pieza en grande se sigue viendo la casa entera */ }
}
cargar("casa/casa.webp").then(img => { velo(); ponerImg(casaL, img, 0, 0, 1024) }).catch(() => toast("No se pudo cargar la imagen de la casa. Recarga la página."));
/* El velo tapa lo que todavía no se regala y deja huecos donde ya hay color. Con él la foto pasa a gris claro. */
const VQ = .5, vC = document.createElement("canvas"), vx = vC.getContext("2d"); vC.width = vC.height = 1024 * VQ;
let peekK = 0;
function velo() {
  vx.setTransform(1, 0, 0, 1, 0, 0); vx.globalCompositeOperation = "source-over"; vx.clearRect(0, 0, vC.width, vC.height); vx.fillStyle = "#f2f2f2"; vx.fillRect(0, 0, vC.width, vC.height);
  vx.globalCompositeOperation = "destination-out"; vx.setTransform(VQ, 0, 0, VQ, 0, 0);
  G.forEach(g => { const L = lvl[g.key]; if (!g.at || !L || L.a <= 0) return; const [x, y, rx, ry] = g.at; vx.save(); vx.translate(x, y); vx.scale(rx * 1.5 * L.k, ry * 1.5 * L.k);
    const gr = vx.createRadialGradient(0, 0, 0, 0, 0, 1); gr.addColorStop(0, `rgba(0,0,0,${L.a})`); gr.addColorStop(.62, `rgba(0,0,0,${L.a})`); gr.addColorStop(1, "rgba(0,0,0,0)"); vx.fillStyle = gr; vx.fillRect(-1, -1, 2, 2); vx.restore() });
  if (peekK > 0) { vx.fillStyle = `rgba(0,0,0,${peekK})`; vx.fillRect(0, 0, 1024, 1024) }
}
function pintarCapa(L) {
  if (!L.img) return; const c = L.ctx, n = L.c.width, tapar = () => c.drawImage(vC, L.x * VQ, L.y * VQ, L.w * VQ, L.w * VQ, 0, 0, n, n);
  c.globalCompositeOperation = "source-over"; c.globalAlpha = 1; c.drawImage(L.img, 0, 0, n, n);
  c.globalCompositeOperation = "saturation"; tapar(); c.globalCompositeOperation = "source-over"; c.globalAlpha = .378; tapar(); c.globalAlpha = 1
}
/* mientras algo se anima dentro de una pieza se pinta solo esa capa; la casa entera se pone al día al final */
function paint(animando) { velo(); const p = piezaL.c.classList.contains("on"); if (p) pintarCapa(piezaL); if (!p || !animando) pintarCapa(casaL) }
function reveal(key, from, to) {
  const L = lvl[key]; if (!L) return; const a0 = lv(from), a1 = lv(to), k0 = from > 0 ? 1 : .2; if (reduce) { L.a = a1; L.k = 1; return paint() }
  const t0 = performance.now(), turno = drop.n; (function f(t) { if (turno !== drop.n) return; const k = Math.max(0, Math.min(1, (t - t0) / 1100)), e = 1 - Math.pow(1 - k, 4); L.a = a0 + (a1 - a0) * Math.min(1, e * 1.6); L.k = k0 + (1 - k0) * e; paint(k < 1); if (k < 1) requestAnimationFrame(f) })(t0)
}
let peeking = false;
function peek() {
  if (peeking) return; peeking = true; $("#peek").textContent = "Así queda con todo";
  if (S.view === "3d" && gl.ready) { CAT.forEach((c, i) => { const g = byId(c.key); if (H3.has(c.key) && !(g && isDone(g))) setTimeout(() => H3.fill(c.key, g ? pct(g) : 0, 1), reduce ? 0 : i * 45) });
    setTimeout(() => { CAT.forEach(c => { const g = byId(c.key); H3.has(c.key) && H3.set(c.key, g ? pct(g) : 0) }); peeking = false; $("#peek").textContent = "Verla completa" }, reduce ? 1500 : 4200); return }
  const t0 = performance.now(), Dd = reduce ? 1500 : 3600; (function f(t) { const k = Math.max(0, (t - t0) / Dd); peekK = reduce ? (k < 1 ? 1 : 0) : k < .3 ? k / .3 : k > .75 ? Math.max(0, 1 - (k - .75) / .25) : 1; paint(k < 1);
    if (k < 1) requestAnimationFrame(f); else { peekK = 0; paint(); peeking = false; $("#peek").textContent = "Verla completa" } })(t0)
}
let vista = { k: 1, x: 0, y: 0 };
function setView() {
  const Ww = stageEl.clientWidth, H = stageEl.clientHeight; if (!Ww) return; const r = S.room && ROOMS[S.room].c ? ROOMS[S.room] : { c: [512, 512], s: 1024 }, k = Math.min(Ww, H) / r.s;
  vista = { k, x: Ww / 2 - r.c[0] * k, y: H / 2 - r.c[1] * k };
  world.style.transform = `translate(${vista.x.toFixed(1)}px,${vista.y.toFixed(1)}px) scale(${k.toFixed(4)})`; world.style.setProperty("--k", (1 / k).toFixed(4))
}
/* ---------- el regalo que llega: la caja cae, se abre y lo que había adentro toma color ----------
   caja.webp trae los cuadros en filas de 6: 0 la caja sin sombra, 1 la sombra sola, y del 2 al 29 cómo se abre.
   El punto donde la caja toca el piso está en (.5, .694) de cada cuadro y la caja ocupa 1/3.2 del ancho. */
const CAJA = { src: "casa/caja.webp", col: 6, n: 28, lado: 3.2, px: .5, py: .694 }, drop = { n: 0, key: null };
const T_CAE = 520, T_POSA = 380, T_ABRE = 1150, T_SALE = 480;
function dropFin(ok) {
  if (!drop.key) return; const g = byId(drop.key), L = lvl[drop.key], fin = drop.fin; drop.n++; drop.key = drop.fin = null; stageEl.classList.remove("llega");
  const c = stageEl.querySelector("#caja"); c.width = c.height = 0; if (g && L) { L.a = target(g); L.k = 1; paint() } if (fin) fin(ok)
}
async function llegaRegalo(g, from, to, fin) {
  dropFin(); drop.key = g.key; drop.fin = fin; const turno = ++drop.n, L = lvl[g.key], sigue = () => turno === drop.n; L.a = lv(from); L.k = 1; paint();
  const espera = ms => new Promise(ok => setTimeout(ok, ms)), entra = S.room !== g.room; if (entra) enter(g.room); else alInicio();
  const [hoja] = await Promise.all([cargar(CAJA.src).catch(() => null), espera(entra ? 1050 : 380)]); if (!sigue()) return;
  if (!hoja) { reveal(g.key, from, to); await espera(1150); return sigue() && dropFin(true) }
  stageEl.classList.add("llega"); const c = stageEl.querySelector("#caja"), x = c.getContext("2d"), q = hoja.naturalWidth / CAJA.col, [gx, gy, rx, ry] = g.at;
  const ancho = Math.max(36, Math.min(84, Math.min(rx, ry) * 1.1));
  let abre = false; const t0 = performance.now();
  (function f(ahora) {
    if (!sigue()) return; const t = Math.max(0, ahora - t0), dpr = Math.min(3, devicePixelRatio || 1), W0 = stageEl.clientWidth, H0 = stageEl.clientHeight;
    if (c.width !== Math.round(W0 * dpr) || c.height !== Math.round(H0 * dpr)) { c.width = Math.round(W0 * dpr); c.height = Math.round(H0 * dpr) }
    x.setTransform(dpr, 0, 0, dpr, 0, 0); x.clearRect(0, 0, W0, H0); x.imageSmoothingQuality = "high";
    const lado = ancho * CAJA.lado * vista.k, px = vista.x + gx * vista.k, py = vista.y + (gy + ry * .35) * vista.k;
    const cuadro = (i, alfa, sube = 0, sx = 1, sy = 1) => { x.globalAlpha = Math.max(0, Math.min(1, alfa)); x.drawImage(hoja, i % CAJA.col * q, Math.floor(i / CAJA.col) * q, q, q, px - lado * CAJA.px * sx, py - sube - lado * CAJA.py * sy, lado * sx, lado * sy) };
    if (t < T_CAE) { const k = t / T_CAE, alto = 1 - k * k; cuadro(1, .15 + .85 * k * k, 0, 1 + alto * .25, 1 + alto * .25); cuadro(0, t / 110, alto * (py + lado * .1)) }
    else if (t < T_CAE + T_POSA) { const k = (t - T_CAE) / T_POSA, r = Math.sin(k * Math.PI * 2.5) * Math.pow(1 - k, 2) * .13; cuadro(2, 1, 0, 1 + r * .7, 1 - r) }
    else { const u = t - T_CAE - T_POSA, i = Math.min(CAJA.n - 1, Math.floor(u / T_ABRE * CAJA.n)), s = Math.max(0, (u - T_ABRE * .8) / T_SALE);
      if (!abre && u > T_ABRE * .38) { abre = true; reveal(g.key, from, to) }
      if (s < 1) cuadro(2 + i, 1 - s * s * (3 - 2 * s), s * lado * .03) }
    if (t < T_CAE + T_POSA + T_ABRE * .38 + 1200) requestAnimationFrame(f); else dropFin(true)
  })(t0)
}
function roomCount(k) { const n = G.filter(g => g.room === k); return [n.filter(isDone).length, n.length] }
const cnt_ = ([d, n]) => n ? `${d}/${n}` : "";
function pins() {
  const P = stageEl.querySelector("#pins"); P.innerHTML = Object.keys(ROOMS).filter(k => ROOMS[k].c).map(k => { const r = ROOMS[k];
    return `<button type="button" class="rl ${S.room ? "" : "on"}" data-room="${k}" style="left:${r.c[0]}px;top:${r.c[1] - 30}px"><span>${r.name}<i>${cnt_(roomCount(k))}</i></span></button>` }).join("") +
    G.filter(g => g.at).map(g => { const p = pct(g), d = p >= 1; return `<button type="button" class="pin ${d ? "done" : p > 0 ? "part" : ""} ${S.room === g.room ? "on" : ""}" data-gift="${g.id}" data-pinroom="${g.room}" style="left:${g.at[0]}px;top:${g.at[1]}px;--p:${p * 100}%" aria-label="${esc(g.name)}"><span>${d ? CHECK : ""}</span><b>${esc(g.name)}</b></button>` }).join("");
  labels3d()
}
/* vista 3D: three.js y la escena se cargan recién la primera vez que se pide */
const gl = { tried: false, ready: false, boxes: new Set() }; let three = null;
function load3() { return three || (three = new Promise((ok, no) => { const add = (src, next) => { const s = document.createElement("script"); s.src = src; s.onload = next; s.onerror = () => no(new Error("no cargó " + src)); document.head.appendChild(s) }; add(THREE_URL, () => add("scene.js", ok)) })) }
async function init3d() {
  if (gl.tried) return gl.ready; gl.tried = true; glEl.innerHTML = `<div class="nogl"><p>Cargando la casa en 3D</p></div>`;
  try { await load3(); glEl.innerHTML = ""; gl.ready = H3.init(glEl, { reduce, onRoom: k => k ? enter(k) : leave(), onGift: k => byId(k) && openGift(k) }) } catch (e) { console.error(e); gl.ready = false }
  if (gl.ready) { sync3d(); labels3d() } else glEl.innerHTML = `<div class="nogl"><p>No pudimos mostrar la casa en 3D en este navegador. Usa la vista Foto.</p></div>`; return gl.ready
}
function sync3d() { G.forEach(g => { const h = hid(g); if (S.pending && S.pending.hid === h) return; if (H3.has(h)) H3.set(h, pct(g)); else if (ROOMS[g.room]) { H3.addBox(h, g.room, pct(g)); gl.boxes.add(h) } }) }
function labels3d() {
  if (!gl.ready) return; Object.keys(ROOMS).forEach(k => H3.roomLabel(k, `<span>${ROOMS[k].name}<i>${cnt_(roomCount(k))}</i></span>`));
  G.forEach(g => { if (!H3.has(hid(g))) return; const d = isDone(g); H3.giftLabel(hid(g), `<span>${d ? CHECK : ""}${esc(g.name)}</span>`, d) }); H3.refreshLabels()
}
function stageState() {
  stageEl.classList.toggle("v3d", S.view === "3d"); stageEl.classList.toggle("f2", S.floor === 2);
  stageEl.querySelectorAll("[data-floor]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.floor === S.floor)); stageEl.querySelectorAll(".views [data-view]").forEach(b => b.setAttribute("aria-pressed", b.dataset.view === S.view));
  $("#back").classList.toggle("on", !!S.room); $("#peek").style.display = S.room || (S.view === "foto" && S.floor === 2) ? "none" : ""
}
function mountStage() { const slot = $("#stageSlot"); if (!slot) return; dropFin(); slot.appendChild(stageEl); S.room = null; verPieza(null); if (S.view === "3d" && gl.ready) { H3.floor(S.floor); H3.nudge() } pins(); stageState(); setView(); paint() }
async function setViewMode(v) {
  if (v === S.view) return; dropFin(); S.view = v; S.room = null; verPieza(null); stageState();
  if (v === "3d") { await init3d(); if (gl.ready) { sync3d(); H3.floor(S.floor) } } else { G.forEach(g => { if (lvl[g.key]) { lvl[g.key].a = target(g); lvl[g.key].k = 1 } }); paint() }
  setView(); pins(); showPins(); stageState(); if ($("#under")) { $("#under").innerHTML = overviewHTML(); bars() }
}
new ResizeObserver(setView).observe(stageEl);
world.addEventListener("click", e => {
  if (e.target.closest("button")) return; const r = world.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 1024, y = (e.clientY - r.top) / r.height * 1024;
  const near = () => { let best = null, bd = 1e9; for (const k in ROOMS) { const c = ROOMS[k].c; if (!c) continue; const d = Math.hypot(x - c[0], y - c[1]); if (d < bd) { bd = d; best = k } } return [best, bd] };
  if (!S.room) { const [k, d] = near(); if (d < 260) enter(k); return }
  let best = null, bd = 1e9; G.forEach(g => { if (!g.at || g.room !== S.room) return; const d = Math.hypot((x - g.at[0]) / (g.at[2] * 1.2), (y - g.at[1]) / (g.at[3] * 1.2)); if (d < bd) { bd = d; best = g } });
  if (best && bd < 1) return openGift(best.id); const [k, d] = near(); if (k !== S.room && d < 230) enter(k)
});
world.addEventListener("pointermove", e => {
  if (e.pointerType !== "mouse" || !S.room) return; const r = world.getBoundingClientRect(), x = (e.clientX - r.left) / r.width * 1024, y = (e.clientY - r.top) / r.height * 1024; let hot = null;
  G.forEach(g => { if (g.at && g.room === S.room && Math.hypot((x - g.at[0]) / (g.at[2] * 1.2), (y - g.at[1]) / (g.at[3] * 1.2)) < 1) hot = hot || g.id });
  stageEl.querySelectorAll(".pin").forEach(p => p.classList.toggle("hot", p.dataset.gift === hot))
});
function showPins() { stageEl.querySelectorAll(".rl").forEach(b => b.classList.toggle("on", !S.room && S.floor === 1)); stageEl.querySelectorAll(".pin").forEach(b => b.classList.toggle("on", b.dataset.pinroom === S.room)) }
function alInicio() { if (innerWidth < 980) { const b = stageEl.getBoundingClientRect(); if (b.top < 50 || b.top > innerHeight * .3) scrollTo({ top: scrollY + b.top - 58, behavior: reduce ? "auto" : "smooth" }) } }
async function enter(k) {
  if (S.tab !== "casa" || mode() !== "guest") return; const r = ROOMS[k]; if (drop.key && !(byId(drop.key) && byId(drop.key).room === k)) dropFin();
  if (S.view === "foto" && !r.c) { S.view = "3d"; stageState(); await init3d(); if (gl.ready) sync3d() }
  S.floor = r.f; S.room = k; if (S.view === "3d" && gl.ready) H3.focus(k); setView(); showPins(); stageState(); $("#under").innerHTML = roomHTML(k);
  if (S.view === "foto") verPieza(k); alInicio()
}
function leave() { if (!S.room) return; dropFin(); S.room = null; verPieza(null); if (S.view === "3d" && gl.ready) H3.focus(null); setView(); showPins(); stageState(); $("#under").innerHTML = overviewHTML(); bars() }
function setFloor(n) { dropFin(); S.floor = n; S.room = null; verPieza(null); if (S.view === "3d" && gl.ready) H3.floor(n); setView(); showPins(); stageState(); $("#under").innerHTML = overviewHTML(); bars() }

/* ---------- piezas comunes ---------- */
const priceLine = g => isDone(g) ? `<span class="state">${CHECK}Listo</span>` : g.multi ? `<span class="muted num">${clp(g.got)} de ${clp(g.price)}</span>` : `<span class="muted num">${clp(g.price)}</span>`;
function giftCard(g) { return `<button type="button" class="gift" data-gift="${g.id}">${thumb(g)}<span class="in"><b>${esc(g.name)}</b>${priceLine(g)}${g.multi && !isDone(g) ? `<span class="bar" style="margin-top:4px"><i style="width:${pct(g) * 100}%"></i></span>` : ""}</span></button>` }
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
const head = (t, s, back) => `<div>${back && mode() === "couple" ? `<button type="button" class="lnk bk" data-tab="mas">${BACK}Más</button>` : ""}<h2>${t}</h2>${s ? `<p class="muted" style="margin-top:4px">${s}</p>` : ""}</div>`;
const between = (a, b) => `<div style="display:flex;justify-content:space-between;align-items:baseline;gap:10px">${a}${b}</div>`;
async function share(url, text) { if (navigator.share) { try { await navigator.share({ text, url }); return } catch (e) { if (e.name === "AbortError") return } } try { await navigator.clipboard.writeText(url); toast("Link copiado. Pégalo donde quieras mandarlo.") } catch (e) { openSheet(`<div class="stack"><h2>Copia este link</h2><label class="f">Link<input type="text" readonly value="${esc(url)}" onfocus="this.select()"></label></div>`) } }

/* ---------- invitaciones ---------- */
/* Partes de matrimonio formales. El texto sigue la fórmula que se usa en Chile: los papás de cada uno arriba,
   "participan a usted el matrimonio de sus hijos", la ceremonia, la recepción y R.S.V.P. al pie. */
const ESTILOS = { formal: "Formales", cursiva: "En cursiva", doble: "Dos tarjetas", moderna: "Modernas" };
const DES = [{ k: "in1", c: "formal", name: "Tradicional", note: "Blanca, con marco en relieve", o: { l: "mayus", p: "lino", b: "relieve", c: "negro" } }, { k: "in2", c: "formal", name: "Inglesa", note: "Marfil, con letra inglesa", o: { l: "inglesa", p: "marfil", b: "sin", c: "negro" } }, { k: "in3", c: "formal", name: "Dorada", note: "Monograma y filete dorados", o: { p: "marfil", b: "dorado", c: "negro" } }, { k: "in4", c: "formal", name: "Marina", note: "Borde y tinta azul marino", o: { p: "lino", b: "marco", c: "azul" } },
  { k: "in8", c: "formal", name: "Lineal", note: "Horizontal, con la fecha al centro", h: 1, o: { p: "hilado", b: "sin", c: "negro" } },
  { k: "in5", c: "cursiva", name: "Hilado", note: "Papel hilado, con una ramita dorada", h: 1, o: { l: "inglesa", p: "hilado", b: "sin", c: "negro" } }, { k: "in6", c: "cursiva", name: "Verjurado", note: "Marfil, como los partes de los años 20", h: 1, o: { l: "inglesa", p: "verjurado", b: "sin", c: "negro" } }, { k: "in7", c: "cursiva", name: "Azul", note: "Tinta azul y marco en relieve", h: 1, o: { l: "inglesa", p: "texturado", b: "relieve", c: "azul" } },
  { k: "t2a", c: "doble", name: "Burdeos", note: "Doble filete burdeos, y una tarjeta chica para la fiesta", h: 1, o: { l: "inglesa", p: "texturado", b: "doble", c: "negro", f: "burdeos" } }, { k: "t2b", c: "doble", name: "Marino", note: "Papel hilado, filete fino y tinta azul", h: 1, o: { l: "inglesa", p: "hilado", b: "fino", c: "azul" } },
  { k: "t2c", c: "doble", name: "Relieve", note: "Marfil, con el marco en relieve y sin color", h: 1, o: { l: "inglesa", p: "verjurado", b: "relieve", c: "negro" } }, { k: "t2d", c: "doble", name: "Verde", note: "Filete verde y tinta gris", h: 1, o: { l: "inglesa", p: "texturado", b: "grueso", c: "gris", f: "verde" } },
  { k: "d1", c: "moderna", name: "Clásica", note: "Blanca, con marco fino", o: { m: "blanca" } }, { k: "d2", c: "moderna", name: "Noche", note: "Azul oscuro, letra grande", o: { m: "noche" } }, { k: "d3", c: "moderna", name: "Limón", note: "Amarilla, directa", o: { m: "limon" } }, { k: "d4", c: "moderna", name: "Olivo", note: "Verde, con una rama de olivo", o: { m: "olivo" } }, { k: "d5", c: "moderna", name: "Granada", note: "Burdeos, en diagonal", o: { m: "granada" } }, { k: "d6", c: "moderna", name: "Cielo", note: "Celeste, fecha grande", o: { m: "cielo" } }];
const desDe = w => DES.find(d => d.k === dis(w)), LD = () => DES.filter(d => d.c === S.cat);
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
/* quién invita a quién: la persona sola o con su pareja (nunca más de dos). A la ceremonia van todos; después, a la comida o recién a la fiesta */
const esFiesta = yo => !!yo && yo.invitado_a === "fiesta", conPareja = yo => !!yo && !!yo.mas_uno;
const YO = () => mode() === "guest" && D && D.yo || null;
const CEREMONIA = /ceremonia|misa|civil|iglesia/i, FIESTA = /fiesta|baile/i;
const horasDe = (w, yo) => { const l = (w.horario || []).filter(h => h[0] || h[1]); if (!esFiesta(yo)) return l; const i = l.findIndex(h => FIESTA.test(h[1])); return l.filter((h, n) => i >= 0 && n >= i || CEREMONIA.test(h[1])) };
const partesFecha = w => { const d = new Date(w.fecha + "T12:00:00"), x = o => d.toLocaleDateString("es-CL", o); return [x({ weekday: "long" }), x({ month: "long" }), String(d.getDate()).padStart(2, "0"), d.getFullYear()] };
function textoParte(w, quien) {
  const p = w.parte || {}, a = (p.na || w.a || "").trim(), b = (p.nb || w.b || "").trim();
  const papas = [[p.pa1, p.pa2], [p.pb1, p.pb2]].map(l => l.map(x => (x || "").trim()).filter(Boolean)), n = papas[0].length + papas[1].length, ambos = papas[0].length && papas[1].length;
  const hs = (w.horario || []).filter(h => h[0]), hora = (hs.find(h => CEREMONIA.test(h[1])) || !esFiesta(quien) && hs[0] || [""])[0], horaF = (hs.find(h => FIESTA.test(h[1])) || [""])[0];
  const sl = w.lugar || "", sd = w.direccion || "", sitio = sl || sd, U = conPareja(quien) ? "ustedes" : "usted", le = conPareja(quien) ? "les" : "le";
  const en = (l, d) => l ? ` en ${esc(l)}${d ? ` (${esc(d)})` : ""}` : d ? ` en ${esc(d)}` : "";
  return {
    a: esc(a), b: esc(b), y: yo(b), ia: esc((a[0] || "").toUpperCase()), ib: esc((b[0] || "").toUpperCase()), papas: papas.map(l => l.map(esc)), n,
    participan: !n ? `Participamos a ${U} nuestro matrimonio` : `${n > 1 ? "Participan" : "Participa"} a ${U} el matrimonio de${ambos ? " sus hijos" : ""}`,
    invitan: `y ${le} ${!n ? "invitamos" : n > 1 ? "invitan" : "invita"}`,
    U, le, ambos, hora: hora ? `${esc(hora)} hrs.` : "", fecha: partesFecha(w), nombre: quien ? esc(quien.nombre) + (conPareja(quien) ? " y pareja" : "") : "", para: quien ? conPareja(quien) ? `Invitación para ${esc(quien.nombre)} y pareja` : `Invitación personal para ${esc(quien.nombre)}` : "",
    acto: `a la ceremonia${p.tipo ? " " + esc(p.tipo.toLowerCase()) : ""}`, horaF: esc(horaF), aa: esc(p.aa), ab: esc(p.ab),
    cuando: `que se efectuará${sitio ? en(sl, sd) + "," : ""} el ${fdate(w)}${hora ? `, a las ${esc(hora)} horas` : ""}`,
    cuandoSin: `que se efectuará${sitio ? en(sl, sd) : ""}`,
    recepcion: esFiesta(quien) ? `y a una fiesta${horaF ? ` después de las ${esc(horaF)} horas` : ""}${en(p.rec, p.recdir)}` : p.rec || p.recdir ? `y a una recepción${en(p.rec, p.recdir)}` : "y a la recepción que se ofrecerá a continuación",
    pie: [["R.S.V.P.", esc(p.rsvp)].filter(Boolean).join(" "), esc(p.tenida)].filter(Boolean).join("<br>"), lugarFecha: esc(p.pie)
  }
}
/* las modernas: poco texto, con el nombre del invitado y desde qué hora es la fiesta, si no va a la comida */
function modernaHTML(k, w, quien) {
  const f = `<span class="when">${cap(fdate(w))}</span>`, d = dnum(w), a = esc(w.a), b = esc(w.b), y = yo(w.b), t = textoParte(w, quien), p = quien ? `<span class="pa">${t.para}${esFiesta(quien) ? `<br>Ceremonia y fiesta${t.horaF ? ` desde las ${t.horaF}` : ""}` : ""}</span>` : "";
  return `<span class="md">${({ d1: `<span class="fr"><span class="sm">Nos casamos</span><span class="nm">${a} <em>&amp;</em> ${b}</span>${f}${p}</span>`,
    d2: `<span class="nm">${a}<br><em>&amp;</em> ${b}</span><span class="ft">${f}<span class="sm">¿Nos acompañas?</span>${p}</span>`,
    d3: `<span class="sm">${d.join(".")}</span><span class="nm">${a}<br>${y} ${b}<br>se casan</span><span class="ft"><span class="sm">¿Vienes?</span>${p}</span>`,
    d4: `${RAMITA}<span class="nm">${a}<br><em>${y}</em> ${b}</span><span class="ft">${f}${p}</span>`,
    d5: `<span class="nm">${a}</span><span class="amp">&amp;</span><span class="nm r">${b}</span>${f}${p}`,
    d6: `<span class="big">${d.join("<br>")}</span><span class="ft"><span class="nm2">${a} ${y} ${b}</span><span class="sm">Nos casamos. ¿Nos acompañas?</span>${p}</span>` })[k]}</span>`
}
function invHTML(k, w = W, quien = null) {
  if (k[0] === "d") return modernaHTML(k, w, quien);
  const t = textoParte(w, quien), s = (c, x) => x ? `<span class="${c}">${x}</span>` : "";
  const papas = t.n ? `<span class="pp">${t.papas.map(l => `<span>${l.map(x => `<b>${x}</b>`).join("")}</span>`).join("")}</span>` : "", pie = `<span class="pi"><span>${t.pie}</span><span>${t.lugarFecha}</span></span>`;
  const mono = `<span class="mo"><i>${t.ia}</i><i>${t.ib}</i></span>`, nm = `<span class="nm"><span>${t.a}</span> <span>${t.y} ${t.b}</span></span>`, nm3 = `<span class="nm"><span>${t.a}</span><small>${t.y}</small><span>${t.b}</span></span>`;
  const rec = s("tx", t.recepcion && t.recepcion + "."), para = s("tx pa", t.para);
  const inv = s("tx", `${t.invitan} ${t.acto} ${t.cuando}${t.recepcion ? "" : "."}`) + rec + para;
  const novios = `<em>${t.a} ${t.y} ${t.b}</em>`;
  if (k.startsWith("t2")) return `<span class="c1"><span class="pt">${papas}${s("tx", t.participan)}<span class="nm"><span>${t.a} ${t.aa}</span><span>${t.aa || t.ab ? "" : `${t.y} `}${t.b} ${t.ab}</span></span>${s("tx", `${t.invitan} ${t.acto} ${t.cuando}.`)}${s("lf", t.lugarFecha)}</span></span>
    <span class="c2"><span class="pt">${s("tx", `${t.recepcion[0].toUpperCase()}${t.recepcion.slice(1)}.`)}${s("tx", t.pie)}${para}</span></span>`;
  const cuerpo = ({
    in1: papas + s("tx", t.participan) + nm + inv + pie,
    in2: mono + papas + s("tx", t.participan) + nm + inv + pie,
    in5: RAMITA + s("tx", t.papas.filter(l => l.length).map(l => l.join(` ${yo(l[1] || "")} `)).join("<br>junto a<br>")) + (t.n ? "" : nm)
      + s("tx", t.n === 1 ? "tiene el agrado de invitar a" : "tienen el agrado de invitar a") + `<span class="ln">${t.nombre}</span>`
      + s("tx", (t.n ? "al " : "a ") + (t.n ? `matrimonio de${t.ambos ? " sus hijos" : ""}` : "su matrimonio")) + (t.n ? nm : "") + s("tx", `${t.cuando}${t.recepcion ? ` ${t.recepcion}` : ""}.`) + pie,
    in6: `<span class="bl">${t.n ? `${t.papas.filter(l => l.length).map(l => l.join(` ${yo(l[1] || "")} `)).join(", ")}${t.ambos ? "," : ""} ${t.participan[0].toLowerCase()}${t.participan.slice(1)} ${novios}` : `${novios} participan a ${t.U} su matrimonio`} y ${t.le} ${t.n === 1 ? "invita" : "invitan"} ${t.acto} ${t.cuando}${t.recepcion ? ` ${t.recepcion}` : ""}.</span><span class="lf">${t.lugarFecha}</span>` + `<span class="pi"><span>${t.pie}</span><span>${t.para}</span></span>`,
    in7: papas + s("tx", t.participan) + nm + inv + pie,
    in8: papas + s("tx", t.participan) + nm3 + s("tx", `${t.invitan} ${t.acto} ${t.cuandoSin}${t.recepcion ? ` ${t.recepcion}` : ""}.`)
      + `<span class="fe"><small>${t.fecha[1]}</small><span>${t.fecha[0]}</span><b>${t.fecha[2]}</b><span>${t.hora}</span><small>${t.fecha[3]}</small></span>` + para + pie,
    in3: mono + papas + s("tx", t.participan) + nm3 + inv + pie,
    in4: nm3 + s("tx", t.n ? "junto a sus padres" : "") + papas + s("tx", `tienen el agrado de invitar a ${t.U} ${t.acto} de su matrimonio, ${t.cuando}${t.recepcion ? "" : "."}`) + rec + para + pie })[k];
  return `${k === "in3" ? FILETE : ""}<span class="pt">${cuerpo}</span>`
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
  openSheet(`<h2>Personalizar ${DES.find(d => d.k === k).name}</h2><div class="pver"><div class="${invCls(k)}" id="pver">${invHTML(k)}</div></div><div class="stack" id="pfilas">${persoFilas(k)}</div>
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
function desInfo() { const d = LD()[S.design], on = !!W.diseno && dis(W) === d.k; $("#desname").textContent = d.name; $("#desnote").textContent = d.note; $$("#dots button").forEach((b, i) => b.setAttribute("aria-pressed", i === S.design)); const p = $("#pickdes"); p.disabled = on; p.textContent = on ? "Esta es la invitación elegida" : `Elegir la invitación ${d.name}` }
function caruGo(i, smooth) { const c = $("#caru"), el = c && c.children[i]; if (!el) return; c.scrollTo({ left: el.offsetLeft + el.offsetWidth / 2 - c.clientWidth / 2, behavior: smooth && !reduce ? "smooth" : "auto" }) }
function mountCarousel() {
  const c = $("#caru"); if (!c) return; c.addEventListener("scroll", () => { if (!caruRaf) caruRaf = requestAnimationFrame(caruPaint) }, { passive: true });
  let down = null; c.addEventListener("pointerdown", e => { if (e.pointerType === "mouse") down = { x: e.clientX, l: c.scrollLeft, m: false } });
  addEventListener("pointermove", e => { if (!down || !c.isConnected) return; const dx = e.clientX - down.x; if (Math.abs(dx) > 4) { down.m = true; c.classList.add("drag"); c.scrollLeft = down.l - dx } });
  addEventListener("pointerup", () => { if (!down) return; const m = down.m; down = null; if (m && c.isConnected) { c.dataset.moved = 1; setTimeout(() => { c.classList.remove("drag"); delete c.dataset.moved; caruGo(S.design, true) }, 0) } });
  ajustaPartes(); caruGo(S.design, false); caruPaint(); desInfo()
}

/* ---------- invitados y mesas ---------- */
const GRP = () => ({ fa: [`Familia de ${W.a}`, "#b4532a"], fb: [`Familia de ${W.b}`, "#2d5d8a"], am: ["Amigos", "#1f5a43"], tr: ["Trabajo", "#6a4c93"], "": ["Sin grupo", "#77736c"] });
const grp = g => GRP()[g.grupo] || GRP()[""];
const ini = n => esc(n.replace(/^T[íi][oa] /, "").slice(0, 2));
const RS = { si: ["Va", "ok"], quizas: ["Tal vez", "later"], no: ["No va", "no"], "": ["Sin responder", "none"] };
const INV = () => D.invitados || [];
const cnt = () => ({ si: INV().filter(g => g.respuesta === "si").reduce((s, g) => s + 1 + g.acompanantes, 0), quizas: INV().filter(g => g.respuesta === "quizas").length, no: INV().filter(g => g.respuesta === "no").length, "": INV().filter(g => !g.respuesta).length });
const seatable = () => INV().filter(g => !esFiesta(g)).filter(g => g.respuesta === "si" || g.respuesta === "quizas");
const seats = g => 1 + (g.respuesta === "si" ? g.acompanantes : 0), used = t => INV().filter(g => g.mesa === t).reduce((s, g) => s + seats(g), 0);
const nTables = () => Math.max(1, S.extraT, ...INV().map(g => g.mesa), Math.ceil(seatable().reduce((s, g) => s + seats(g), 0) / W.sillas));
let mesaT = 0; function saveMesas() { clearTimeout(mesaT); mesaT = setTimeout(() => call("mat_mesas", own({ p_lista: INV().map(g => ({ id: g.id, mesa: g.mesa })) })).catch(() => { }), 500) }
const guestRows = () => INV().filter(g => S.gf === "all" || g.respuesta === S.gf).map(g => `<button type="button" class="row gst" data-inv="${g.id}"><span class="gav" style="--c:${grp(g)[1]}">${ini(g.nombre)}</span><span class="grow"><b>${esc(g.nombre)}${g.respuesta === "si" && g.acompanantes ? ` <span class="muted">con su pareja</span>` : ""}</b><span class="muted">${g.grupo ? grp(g)[0] : g.origen === "invitado" ? "Respondió por el link. Falta ponerle grupo" : "Sin grupo"}${conPareja(g) && !g.acompanantes ? ". Con pareja" : ""}${esFiesta(g) ? ". A la fiesta, sin comida" : ""}</span></span><span class="state ${RS[g.respuesta][1]}">${RS[g.respuesta][0]}</span></button>`).join("") || `<p class="muted" style="padding:14px 0">${INV().length ? "Nadie en este grupo." : "Todavía no hay invitados. Agrégalos acá arriba, o espera a que respondan por el link."}</p>`;
const kpiHTML = n => [["si", "Van"], ["quizas", "Tal vez"], ["no", "No van"], ["", "Sin responder"]].map(([k, l]) => `<div><b class="num">${n[k]}</b><span>${l}</span></div>`).join("");

/* ---------- guía: se marca sola según lo que ya está hecho ---------- */
const caps = () => (W.historia.caps || []).filter(c => c && (c.x || "").trim());
const TODO = () => [
  ["Crear la lista", "Nombres y fecha.", "", true],
  ["Elegir los regalos", "Lo que quieren para la casa, de todos los precios.", "milista", G.length > 0],
  ["Completar el día", "Lugar, dirección y horario.", "datos", !!(W.lugar && W.direccion && W.horario.length)],
  ["Escribir su historia", "Tres capítulos cortos para los invitados.", "historiaEd", caps().length > 0],
  ["Elegir la invitación", "Un diseño del carrusel.", "invita", !!W.diseno],
  ["Mandar la invitación", "Por WhatsApp, a cada invitado con su propio link. Este paso lo marcas tú.", "invitados", !!W.guia.mandada, "mandada"],
  ["Revisar quién va", "Y recordarles a los que no responden.", "invitados", INV().length > 0],
  ["Armar las mesas", "Con la propuesta por grupos.", "mesas", INV().some(g => g.mesa > 0)],
  ["Agradecer los regalos", "Con el mensaje sugerido.", "panel", (D.aportes || []).length > 0 && D.aportes.every(a => a.agradecido)]
].map(([t, s, go, d, k]) => ({ t, s, go, d, k }));

/* ---------- vistas ---------- */
const TABS = { home: [], guest: [["casa", "La casa", "home"], ["lista", "Regalos", "list"], ["dia", "El día", "cal"], ["historia", "Su historia", "book"], ["musica", "Canciones", "nota"]], couple: [["panel", "Resumen", "chart"], ["milista", "Mi lista", "list"], ["datos", "El día", "cal"], ["invitados", "Invitados", "gente"], ["mas", "Más", "mas"]] };
const SUB = ["invita", "mesas", "musica", "historiaEd", "guia", "cuenta"];
function thumbSeg() { const b = $("#modes button[aria-pressed=true]"), t = $("#modes .thumb"); if (b) { t.style.width = b.offsetWidth + "px"; t.style.transform = `translateX(${b.offsetLeft}px)` } }
function render() {
  const m = mode(), local = W && W.ejemplo ? "Lista de ejemplo: todo es inventado" : API.remoto ? "" : "Mockup: lo que hagas se guarda solo en este navegador";
  $("#modes").style.display = S.slug && clave() ? "" : "none"; $$("#modes button").forEach(b => b.setAttribute("aria-pressed", b.dataset.as === m)); thumbSeg();
  $("#gohome").innerHTML = m === "home" ? `<b>Listas de novios</b>${local || "Nombre provisorio"}` : `<b>${BACK}Mis matrimonios</b>${local || esc(W.a + " y " + W.b)}`;
  const nav = $("#nav"), cur = m === "couple" && SUB.includes(S.tab) ? "mas" : S.tab; nav.innerHTML = TABS[m].map(([k, l, i]) => `<button type="button" data-tab="${k}" aria-pressed="${cur === k}">${svg(i)}${l}</button>`).join(""); nav.style.display = TABS[m].length ? "flex" : "none";
  if (stageEl.parentNode) stageEl.remove();
  $("#view").innerHTML = `<div class="view">${VIEWS[S.tab]()}</div>`; scrollTo(0, 0); after()
}
function keep() { const y = scrollY; if (stageEl.parentNode) stageEl.remove(); $("#view").innerHTML = `<div class="view" style="animation:none">${VIEWS[S.tab]()}</div>`; after(); scrollTo(0, y) }
function after() { if (S.tab === "casa") mountStage(); if (S.tab === "panel") countUp($("#tot"), 0, total(), 1000); bars(); if (S.tab === "invita") mountCarousel(); else ajustaPartes() }
function overviewHTML() {
  if (!G.length) return `<div class="empty"><p>La lista todavía no tiene regalos.</p><p class="muted">${clave() ? "Agrégalos desde Mi lista, en la vista de novios." : "Vuelve cuando los novios la tengan lista."}</p></div>`;
  const d = G.filter(isDone).length, v = byId("viaje"), rooms = Object.keys(ROOMS).filter(k => ROOMS[k].f === S.floor), otros = G.filter(g => !ROOMS[g.room]);
  return `<div class="prog"><div class="top"><b>${d} de ${G.length} regalos listos</b><span class="muted">La casa toma color con cada regalo</span></div><span class="bar"><i data-w="${d / G.length * 100}%" style="width:0"></i></span></div>
  <div class="rows">${rooms.map(k => { const [a, n] = roomCount(k); return `<button type="button" class="row" data-room="${k}" style="min-height:52px"><span class="grow"><b>${ROOMS[k].name}</b></span><span class="muted num">${n ? `${a} de ${n}` : "Sin regalos"}</span>${GO}</button>` }).join("")}
  ${v ? giftRow(v) : ""}${otros.map(giftRow).join("")}</div>
  <button type="button" class="btn pri" data-tab="lista">Ver todos los regalos</button>`
}
function roomHTML(k) { const l = G.filter(g => g.room === k).sort((a, b) => a.price - b.price); return `<div><h2>${ROOMS[k].name}</h2><p class="muted" style="margin-top:4px">${l.length ? "Toca un regalo en la casa o elige acá." : "Los novios no pidieron nada para esta pieza."}</p></div><div class="rows">${l.map(giftRow).join("")}</div>${l.length ? aviso() : ""}` }
const BANDS = { all: ["Todos", () => true], b1: ["Hasta $100.000", g => g.price <= 100000], b2: ["$100.000 a $500.000", g => g.price > 100000 && g.price <= 500000], b3: ["Más de $500.000", g => g.price > 500000] };
const RSL = { si: "Confirmaste que vas", quizas: "Respondiste tal vez", no: "Avisaste que no vas", "": "Falta que confirmes" };
const wcard = (slug, w) => `<button type="button" class="wed" data-wed="${esc(slug)}"><span class="${invCls(dis(w), w)} mini" aria-hidden="true">${invHTML(dis(w), w)}</span>
  <span class="grow"><b>${esc(w.a)} y ${esc(w.b)}</b><span class="muted">${cap(fdate(w))}</span><span class="muted num">${faltan(w)}</span>
  ${w.clave ? `<span class="state">Tu lista</span>` : `<span class="state ${w.inv && w.inv.respuesta === "si" ? "ok" : w.inv ? "no" : "later"}">${w.inv && w.inv.respuesta === "si" ? CHECK : ""}${RSL[w.inv ? w.inv.respuesta : ""]}</span>`}</span>${GO}</button>`;
const diaHTML = w => `<div class="kv"><span class="muted">Fecha</span><b>${cap(fdate(w))}</b></div>
  <div class="kv"><span class="muted">Lugar</span><b>${esc(w.lugar) || "Por confirmar"}</b>${w.direccion ? `<span class="muted">${esc(w.direccion)}</span>` : ""}</div>
  ${w.parte && (w.parte.rec || w.parte.recdir) ? `<div class="kv"><span class="muted">${esFiesta(YO()) ? "Fiesta" : "Recepción"}</span><b>${esc(w.parte.rec || w.parte.recdir)}</b>${w.parte.rec && w.parte.recdir ? `<span class="muted">${esc(w.parte.recdir)}</span>` : ""}</div>` : ""}
  ${w.dress || w.nota ? `<div class="kv"><span class="muted">Dress code</span><b>${esc(w.dress) || "Sin indicación"}</b>${w.nota ? `<span class="muted">${esc(w.nota)}</span>` : ""}</div>` : ""}`;
const schedHTML = () => { const l = horasDe(W, YO()); return l.length ? `<div><h3>Horario</h3><div class="sched">${l.map(([h, t]) => `<b>${esc(h)}</b><span>${esc(t)}</span>`).join("")}</div></div>` : "" };
const DRESS = ["Formal", "Elegante sport", "Cóctel", "Libre"];
const pin = (k, l, ph, max = 80, aria = "") => `<label class="f">${l}<input type="text" data-p="${k}" value="${esc(W.parte[k])}" placeholder="${ph}" maxlength="${max}" autocomplete="off"${aria ? ` aria-label="${aria}"` : ""}></label>`;
const pintaPartes = () => { $$("#caru .inv").forEach((el, i) => el.innerHTML = invHTML(LD()[i].k)); ajustaPartes() };
const VIEWS = {
  home() {
    const all = Object.entries(MIS).filter(([, w]) => w.a && w.fecha), mine = all.filter(([, w]) => w.clave), inv = all.filter(([, w]) => !w.clave).sort((a, b) => a[1].fecha < b[1].fecha ? -1 : 1);
    return `<div class="col"><div><h2>Tus matrimonios</h2><p class="muted" style="margin-top:4px">${all.length ? "El tuyo y los que abriste en este navegador." : "Arma tu lista de novios o abre una invitación con su link."}</p></div>
  ${mine.length ? `<div class="stack"><h3>Tu matrimonio</h3>${mine.map(([s, w]) => wcard(s, w)).join("")}</div>` : ""}
  ${inv.length ? `<div class="stack">${between("<h3>Te invitaron</h3>", `<span class="muted num">${inv.length} ${inv.length === 1 ? "matrimonio" : "matrimonios"}</span>`)}${inv.map(([s, w]) => wcard(s, w)).join("")}</div>` : ""}
  <div class="stack">${API.remoto ? "" : `<button type="button" class="btn ${all.length ? "sec" : "pri"}" id="ejemplo">Ver una lista de ejemplo</button>`}<button type="button" class="btn ${mine.length || !API.remoto ? "sec" : "pri"}" id="crear">Crear mi lista de novios</button>
    <div class="addsong"><label class="f">¿Te mandaron una invitación?<input type="text" id="pegar" placeholder="Pega acá el link" autocomplete="off"></label><button type="button" class="btn sec" id="abrir">Abrir</button></div></div>
  <p class="notice">${API.remoto ? "" : "Esto es un mockup para mostrar la idea. Lo que hagas queda solo en este navegador: no lo ve nadie más y los links no se abren en otro teléfono. "}Los pagos todavía no están activos: las listas funcionan en modo de prueba y no se mueve plata.</p></div>` },
  dia() {
    const me = MIS[S.slug].inv || {}, r = me.respuesta || "";
    return `<div class="col">${W.diseno ? `<button type="button" class="${invCls(dis(W))} solo" data-gran aria-label="Ver la invitación en grande">${invHTML(dis(W), W, YO())}</button><p class="muted gnota">Toca la invitación para verla en grande.</p>` : ""}${head("El día", `${esc(W.a)} y ${esc(W.b)} se casan el ${fdate()}.`)}
  <div class="stack"><div><h3>Tu confirmación</h3><p class="muted" style="margin-top:4px">${RSL[r]}.</p></div>
    <label class="f">Tu nombre<input type="text" id="rname" value="${esc(me.nombre || S.name)}" placeholder="Cómo te conocen los novios" autocomplete="name"></label>
    <div class="rsvp">${[["si", "Voy"], ["quizas", "Tal vez"], ["no", "No puedo"]].map(([k, l]) => `<button type="button" data-wrsvp="${k}" aria-pressed="${r === k}">${l}</button>`).join("")}</div>
    ${r === "si" && conPareja(D.yo) ? `<div class="plus"><span class="grow"><b>¿Vas con tu pareja?</b><span class="muted">Los novios ven cuántos son.</span></span><div class="step"><button type="button" data-plus="-1" aria-label="Uno menos" ${me.acompanantes ? "" : "disabled"}>−</button><b class="num">${me.acompanantes || 0}</b><button type="button" data-plus="1" aria-label="Uno más" ${(me.acompanantes || 0) < 1 ? "" : "disabled"}>+</button></div></div>` : ""}</div>
  <div class="kvs">${diaHTML(W)}</div>
  <div class="pair">${W.direccion ? `<button type="button" class="btn sec" id="mapa">Cómo llegar</button>` : ""}<button type="button" class="btn sec" id="calen">Al calendario</button></div>
  ${schedHTML()}</div>` },
  datos() {
    return `<div class="col">${head("El día", `Lo que ven tus invitados. <span id="saved">${S.saved || "Cada cambio se guarda solo."}</span>`)}
  <div class="stack"><div class="pair"><label class="f">Nombre<input type="text" data-w="a" value="${esc(W.a)}" maxlength="40"></label><label class="f">Nombre<input type="text" data-w="b" value="${esc(W.b)}" maxlength="40"></label></div>
    <label class="f">Fecha<input type="date" data-w="fecha" value="${esc(W.fecha)}"></label>
    <label class="f">Lugar<input type="text" data-w="lugar" value="${esc(W.lugar)}" placeholder="Nombre del lugar" maxlength="120"></label><label class="f">Dirección<input type="text" data-w="direccion" value="${esc(W.direccion)}" placeholder="Calle, número y comuna" maxlength="200"></label></div>
  <div class="stack"><h3>Dress code</h3><div class="chips">${DRESS.map(d => `<button type="button" class="chip" data-dress="${d}" aria-pressed="${W.dress === d}">${d}</button>`).join("")}</div>
    <label class="f">Nota para los invitados<input type="text" data-w="nota" value="${esc(W.nota)}" placeholder="Por ejemplo, si es al aire libre" maxlength="300"></label></div>
  <div class="stack"><h3>Horario</h3>${W.horario.map(([h, t], i) => `<div class="hr three"><input type="time" data-sh="${i}" value="${esc(h)}" aria-label="Hora"><input type="text" data-st="${i}" value="${esc(t)}" placeholder="Qué pasa a esa hora" aria-label="Qué pasa a esa hora" maxlength="60"><button type="button" class="xr" data-delh="${i}" aria-label="Quitar esta hora">×</button></div>`).join("")}
    <button type="button" class="btn sec" id="addh">Agregar una hora</button></div>
  <div class="stack">${between("<h3>Así lo ven</h3>", `<span class="muted">Se actualiza mientras escribes</span>`)}<div class="kvs box" id="prev">${diaHTML(W)}</div>
    <button type="button" class="btn pri" data-as="guest" data-to="dia">Verlo como invitado</button></div></div>` },
  casa() { return `<div class="casa"><div class="hero"><h1>${esc(W.a)} <em>&amp;</em> ${esc(W.b)}</h1><p>Se casan el ${fdate()}. ${faltan()}.</p></div><div class="stageslot" id="stageSlot"></div><div class="under" id="under">${overviewHTML()}</div></div>` },
  lista() {
    const list = G.filter(BANDS[S.filter][1]).sort((a, b) => a.price - b.price);
    return `<div class="col wide">${head("Regalos", G.length ? "Ordenados de menor a mayor precio." : "")}
  ${G.length ? `<div class="chips">${Object.keys(BANDS).map(k => `<button type="button" class="chip" data-filter="${k}" aria-pressed="${S.filter === k}">${BANDS[k][0]}</button>`).join("")}</div>
  ${list.length ? `<div class="grid wide">${list.map(giftCard).join("")}</div>` : `<p class="muted">No hay regalos en ese rango.</p>`}${aviso()}` : `<div class="empty"><p>La lista todavía no tiene regalos.</p></div>`}</div>` },
  historia() {
    const H = W.historia, c = H.caps || [], t = H.trivia || {}, has = i => c[i] && (c[i].x || "").trim(), cap_ = (i, n, body) => `<div class="chap"><p class="when">Capítulo ${n}</p>${c[i].t ? `<h3>${esc(c[i].t)}</h3>` : ""}${body}</div>`;
    const txt = i => `<p class="story">${esc(c[i].x)}</p>`, trivOn = t.q && (t.ops || []).filter(Boolean).length >= 2, open2 = !trivOn || S.trivia === 1 || MIS[S.slug].trivia, regale = MIS[S.slug].regale;
    if (![0, 1, 2].some(has)) return `<div class="col">${head("Su historia")}<div class="empty"><p>${esc(W.a)} y ${esc(W.b)} todavía no escriben su historia.</p>${clave() ? `<p class="muted">Se escribe desde Más, en la vista de novios.</p>` : ""}</div></div>`;
    let n = 0; return `<div class="col">${head("Su historia", "Los capítulos se abren a medida que avanzas.")}<div class="tl">
  ${has(0) ? cap_(0, ++n, txt(0)) : ""}
  ${has(1) ? cap_(1, ++n, open2 ? txt(1) : `<div class="lockbox"><p><b>Responde para abrirlo.</b> ${esc(t.q)}</p><div class="chips">${t.ops.map((o, i) => o ? `<button type="button" class="chip" style="background:#fff" data-triv="${i}">${esc(o)}</button>` : "").join("")}</div>${S.trivia === 0 ? `<p class="muted">Casi. Prueba otra.</p>` : ""}</div>`) : ""}
  ${has(2) ? cap_(2, ++n, regale ? txt(2) : `<div class="lockbox"><p class="muted">Se abre cuando haces tu regalo.</p><button type="button" class="btn pri" data-tab="casa">Ir a la casa</button></div>`) : ""}
  <button type="button" class="btn sec" data-tab="dia">Ver el horario y el lugar</button></div></div>` },
  historiaEd() {
    const H = W.historia, c = H.caps || [], t = H.trivia || {}, ph = ["Cómo nos conocimos", "El primer viaje", "Un mensaje para ti"], hint = ["Se ve apenas entran.", "Se abre respondiendo la pregunta de abajo.", "Se abre cuando el invitado hace su regalo."];
    return `<div class="col">${head("Su historia", `Tres capítulos cortos. <span id="saved">${S.saved || "Cada cambio se guarda solo."}</span>`, 1)}
  ${[0, 1, 2].map(i => `<div class="stack"><div><h3>Capítulo ${i + 1}</h3><p class="muted" style="margin-top:2px">${hint[i]}</p></div><label class="f">Título<input type="text" data-ct="${i}" value="${esc(c[i] && c[i].t)}" placeholder="${ph[i]}" maxlength="80"></label><label class="f">Texto<textarea data-cx="${i}" maxlength="2000">${esc(c[i] && c[i].x)}</textarea></label></div>`).join("")}
  <div class="stack"><div><h3>Pregunta para abrir el capítulo 2</h3><p class="muted" style="margin-top:2px">Si la dejas vacía, el capítulo 2 queda abierto.</p></div><label class="f">Pregunta<input type="text" data-tq value="${esc(t.q)}" placeholder="Por ejemplo: ¿dónde fue la primera cita?" maxlength="120"></label>
    ${[0, 1, 2].map(i => `<div class="hr opt3"><input type="text" data-to="${i}" value="${esc((t.ops || [])[i])}" placeholder="Opción ${i + 1}" aria-label="Opción ${i + 1}" maxlength="60"><button type="button" class="chip" data-tok="${i}" aria-pressed="${(t.ok || 0) === i}">Correcta</button></div>`).join("")}</div>
  <p class="notice">Las fotos y el video de la historia están pendientes: todavía no se pueden subir.</p>
  <button type="button" class="btn pri" data-as="guest" data-to="historia">Verla como invitado</button></div>` },
  panel() {
    const A = (D.aportes || []).slice().reverse(), who = new Set(A.map(a => a.nombre).filter(Boolean)).size;
    return `<div class="col"><div class="bal"><span class="lab">${W.modo_prueba ? "Aportes de prueba" : "Recibido hasta hoy"}</span><span class="big num" id="tot">${clp(0)}</span><span class="sub">${faltan()} para el matrimonio.${W.modo_prueba ? " No se ha movido plata." : ""}</span>
    <div class="acts"><button type="button" data-tab="milista">Agregar regalo</button><button type="button" id="share">Compartir mi lista</button></div></div>
  <div class="stats"><div class="stat"><b class="num">${A.length}</b><span>aportes</span></div><div class="stat"><b class="num">${G.filter(isDone).length} de ${G.length}</b><span>regalos listos</span></div><div class="stat"><b class="num">${who}</b><span>personas</span></div></div>
  ${!G.length ? `<div class="empty"><p>Tu lista está vacía.</p><p class="muted">Parte eligiendo los regalos que quieren para la casa.</p><button type="button" class="btn pri" data-tab="milista" style="margin-top:14px">Elegir regalos</button></div>` : ""}
  <div><h3>Últimos aportes</h3>${A.length ? `<div class="rows" style="margin-top:6px">${A.map(f => `<div class="row"><span class="av">${esc((f.nombre || "?").trim()[0].toUpperCase())}</span><span class="grow"><b>${esc(f.nombre) || "Sin nombre"}</b><span class="muted num">${clp(f.monto)} · ${esc(f.regalo)}</span>${f.saludo ? `<span class="muted">“${esc(f.saludo)}”</span>` : ""}</span>${f.agradecido ? `<span class="state">${CHECK}Agradecido</span>` : `<button type="button" class="chip" data-thank="${f.id}">Agradecer</button>`}</div>`).join("")}</div>` : `<p class="muted" style="margin-top:6px">Todavía no llega ninguno. Comparte tu lista para partir.</p>`}</div>
  <div class="rows"><label class="sw">Mostrar quiénes aportaron, sin montos<input type="checkbox" id="showwho" ${W.mostrar_nombres ? "checked" : ""}></label></div>
  <div class="rows"><button type="button" class="row" data-tab="guia" style="min-height:52px"><span class="grow"><b>Guía paso a paso</b><span class="muted">${(x => `${x.filter(y => y.d).length} de ${x.length} pasos listos`)(TODO())}</span></span>${GO}</button></div>
  <p class="notice">Los pagos todavía no están activos. Los aportes que ves son de prueba: sirven para ver cómo funciona la lista, no mueven plata.</p></div>` },
  milista() {
    const free = k => CAT.filter(c => c.room === k && !G.some(g => g.key === c.key));
    return `<div class="col">${head("Mi lista", "Cada regalo vive en una pieza de la casa. Tú le pones el precio.")}
  <div class="box stack"><h3>Agregar un regalo de la casa</h3>${Object.keys(ROOMS).map(k => free(k).length ? `<div><p class="muted" style="margin-bottom:8px">${ROOMS[k].name}</p><div class="chips">${free(k).map(c => `<button type="button" class="chip" style="background:#fff" data-cat="${c.key}">${c.name}</button>`).join("")}</div></div>` : "").join("") || `<p class="muted">Ya agregaste todo lo que hay en la casa.</p>`}
    <button type="button" class="btn sec" style="background:#fff" id="otro">Agregar otro regalo</button></div>
  ${G.length ? `<div>${between(`<h3>En la lista</h3>`, `<span class="muted num">${G.length} ${G.length === 1 ? "regalo" : "regalos"}</span>`)}<div class="rows" style="margin-top:6px">${G.slice().sort((a, b) => a.price - b.price).map(giftRow).join("")}</div></div>` : ""}</div>` },
  invitados() {
    return `<div class="col">${head("Invitados", "Cada uno tiene su propia invitación: solo o con su pareja, y a la comida o recién a la fiesta. Toca a alguien para mandársela.")}
  <div class="kpis">${kpiHTML(cnt())}</div>
  <div class="box stack"><h3>Agregar un invitado</h3><div class="pair"><label class="f">Nombre<input type="text" id="iname" style="background:#fff" autocomplete="off" maxlength="60"></label><label class="f">Grupo<select id="igrp" style="background:#fff">${Object.entries(GRP()).map(([k, v]) => `<option value="${k}">${esc(v[0])}</option>`).join("")}</select></label></div><label class="f">Invitado a<select id="ia" style="background:#fff"><option value="comida">Ceremonia y comida</option><option value="fiesta">Ceremonia y fiesta, sin comida</option></select></label><label class="check"><input type="checkbox" id="imas">Va con su pareja</label><button type="button" class="btn pri" id="addinv">Agregar invitado</button></div>
  <div class="chips">${[["all", "Todos"], ["si", "Van"], ["quizas", "Tal vez"], ["no", "No van"], ["", "Sin responder"]].map(([k, l]) => `<button type="button" class="chip" data-gf="${k}" aria-pressed="${S.gf === k}">${l}</button>`).join("")}</div>
  <div class="rows" id="glist">${guestRows()}</div></div>` },
  mas() {
    const r = (k, t, s) => `<button type="button" class="row" data-tab="${k}" style="min-height:56px"><span class="grow"><b>${t}</b><span class="muted">${s}</span></span>${GO}</button>`;
    return `<div class="col">${head("Más")}<div class="rows">${r("invita", "Invitación", W.diseno ? `Elegida: ${DES.find(d => d.k === dis(W)).name}` : "Elige un diseño y mándala por WhatsApp")}${r("mesas", "Mesas", `${INV().filter(g => g.mesa).length} de ${seatable().length} personas con mesa`)}${r("musica", "Canciones", `${D.canciones.length} propuestas`)}${r("historiaEd", "Su historia", caps().length ? `${caps().length} de 3 capítulos escritos` : "Todavía sin escribir")}${r("guia", "Guía paso a paso", (x => `${x.filter(y => y.d).length} de ${x.length} pasos listos`)(TODO()))}${r("cuenta", "Pagos, tarifa y tu link", "Qué está activo y qué falta")}</div></div>` },
  cuenta() {
    const o = (t, d, s) => `<div class="row" style="align-items:flex-start"><span class="grow"><b>${t}</b><span class="muted">${d}</span></span>${s ? `<span class="state later">${s}</span>` : ""}</div>`;
    return `<div class="col">${head("Pagos, tarifa y tu link", "", 1)}
  <div class="stack"><h3>Tu link de novios</h3><p class="muted">Es la única llave para editar esta lista. Guárdalo: quien lo tenga puede editarla, y si lo pierdes no hay cómo recuperarlo todavía.</p><button type="button" class="btn sec" id="copynov">Copiar mi link de novios</button></div>
  <div><h3>Qué falta</h3><div class="rows" style="margin-top:6px">${o("Pagos reales", "Hoy los aportes son de prueba. Falta elegir el proveedor de pagos y cómo llega la plata a tu cuenta.", "Pendiente")}${o("Tarifa", "Hay tres opciones conversadas: comisión por regalo, cuota fija o mixta. Los montos no están definidos.", "Por definir")}${o("Avisos por WhatsApp", "El aviso automático cuando llega un regalo.", "Pendiente")}${o("Fotos por QR", "Un código por mesa para juntar las fotos de la fiesta.", "Pendiente")}${o("Entrar con cuenta", "Hoy se entra solo con el link, sin correo ni clave.", "Por definir")}</div></div></div>` },
  invita() {
    S.cat = S.cat || desDe(W).c; const L = LD(); S.design = Math.max(0, L.findIndex(d => d.k === dis(W))); const d = L[S.design];
    return `<div class="col">${head("La invitación", "Elige un diseño y escribe lo que dice. Desliza para verlos y toca uno para verlo en grande.", 1)}
  <div class="chips" role="group" aria-label="Estilo">${Object.entries(ESTILOS).map(([k, l]) => `<button type="button" class="chip" data-cat="${k}" aria-pressed="${S.cat === k}">${l}</button>`).join("")}</div>
  <div class="caru" id="caru" aria-label="Diseños de invitación">${L.map((x, i) => `<button type="button" class="${invCls(x.k)}" data-des="${i}" aria-label="Diseño ${x.name}">${invHTML(x.k)}</button>`).join("")}</div>
  <div class="caruinfo"><div><b id="desname">${d.name}</b><span class="muted" id="desnote">${d.note}</span></div><div class="dots" id="dots">${L.map((x, i) => `<button type="button" data-des="${i}" aria-label="${x.name}" aria-pressed="${i === S.design}"></button>`).join("")}</div></div>
  <div class="stack"><button type="button" class="btn pri" id="pickdes"></button><button type="button" class="btn sec" id="perso">Personalizar</button><button type="button" class="btn sec" data-tab="invitados">Mandarla a cada invitado</button>
  <p class="notice">Cada invitado recibe su propio link. Su invitación dice su nombre, si va solo o con su pareja, y si va a la comida o recién a la fiesta.</p></div>
  <div class="stack"><div><h3>Lo que dice el parte</h3><p class="muted" style="margin-top:4px">Se actualiza mientras escribes. <span id="saved">${S.saved || "Cada cambio se guarda solo."}</span></p></div>
    <div class="pair">${pin("na", `Nombre de ${esc(W.a)}`, "Como va en el parte", 60)}${pin("nb", `Nombre de ${esc(W.b)}`, "Como va en el parte", 60)}</div>
    <div class="pair">${pin("aa", `Apellidos de ${esc(W.a)}`, "Opcional", 60)}${pin("ab", `Apellidos de ${esc(W.b)}`, "Opcional", 60)}</div>
    <p class="muted">Los apellidos salen en los diseños de dos tarjetas.</p>
    ${pin("pa1", `Papás de ${esc(W.a)}`, "Nombre y apellidos")}${pin("pa2", "", "Nombre y apellidos", 80, `Papás de ${esc(W.a)}, segunda persona`)}
    ${pin("pb1", `Papás de ${esc(W.b)}`, "Nombre y apellidos")}${pin("pb2", "", "Nombre y apellidos", 80, `Papás de ${esc(W.b)}, segunda persona`)}
    <p class="muted">Si los dejas en blanco, invitan ustedes. Si alguien falleció, se acostumbra poner una cruz después del nombre: †</p>
    <div class="stack"><span class="f">Ceremonia</span><div class="chips">${PARTE_TIPO.map(x => `<button type="button" class="chip" data-tipo="${x}" aria-pressed="${W.parte.tipo === x}">${x}</button>`).join("")}</div></div>
    ${pin("rec", "Recepción, si es en otro lugar", "Nombre del lugar", 120)}${pin("recdir", "Dirección de la recepción", "Calle, número y comuna", 200)}
    <div class="stack">${pin("tenida", "Tenida, solo si quieren ponerla", "En blanco no sale en el parte", 60).replace("<input", '<input list="tenidas"')}<datalist id="tenidas">${TENIDAS.map(x => `<option value="${x}">`).join("")}</datalist>
    <p class="muted">En un parte se asume que la tenida es formal, así que no hace falta decirlo.</p></div>
    ${pin("rsvp", "Teléfono o correo para confirmar", "Opcional, también confirman en la app", 80)}${pin("pie", "Ciudad y fecha del parte", "Santiago, diciembre de 2026", 60)}
    <button type="button" class="btn sec" data-tab="datos">Cambiar la fecha, la hora o el lugar</button></div></div>` },
  mesas() {
    const free = seatable().filter(g => !g.mesa), n = nTables(), CAPN = W.sillas;
    return `<div class="col">${head("Mesas", "Toca a una persona y después la mesa. Para sacarla, tócala en su mesa.", 1)}
  ${!seatable().length ? `<div class="empty"><p>Todavía no hay a quién sentar.</p><p class="muted">Acá aparecen los invitados que van y los que respondieron tal vez.</p><button type="button" class="btn pri" data-tab="invitados" style="margin-top:14px">Ir a invitados</button></div>` : `
  <div class="plus"><span class="grow"><b>Sillas por mesa</b></span><div class="step"><button type="button" data-sillas="-1" aria-label="Una menos" ${CAPN > 2 ? "" : "disabled"}>−</button><b class="num">${CAPN}</b><button type="button" data-sillas="1" aria-label="Una más" ${CAPN < 20 ? "" : "disabled"}>+</button></div></div>
  <div class="stack">${between("<h3>Sin mesa</h3>", `<span class="muted num">${free.length} de ${seatable().length}</span>`)}
    <div class="chips" id="free">${free.length ? free.map(g => `<button type="button" class="chip who" data-seat="${g.id}" aria-pressed="${S.pick === g.id}"><i style="--c:${grp(g)[1]}"></i>${esc(g.nombre)}${seats(g) > 1 ? ` más ${seats(g) - 1}` : ""}</button>`).join("") : `<p class="muted">Todos tienen mesa.</p>`}</div>
    <div class="legend">${Object.values(GRP()).map(([l, c]) => `<span><i style="--c:${c}"></i>${esc(l)}</span>`).join("")}</div></div>
  <div class="tables">${Array.from({ length: n }, (_, k) => k + 1).map(t => { const at = INV().filter(g => g.mesa === t), ss = at.flatMap(g => Array.from({ length: seats(g) }, (_, i) => ({ g, main: !i }))), u = ss.length, N = Math.max(CAPN, u);
      return `<div class="tbl ${S.pick && u < CAPN ? "can" : ""}"><button type="button" class="top" data-table="${t}" aria-label="Mesa ${t}"><b>Mesa ${t}</b><span class="num">${u} de ${CAPN}</span></button>
    ${Array.from({ length: N }, (_, i) => { const s = ss[i], a = i / N * Math.PI * 2 - Math.PI / 2, x = 50 + Math.cos(a) * 41, y = 50 + Math.sin(a) * 41; return s ? `<button type="button" class="seat on ${S.justSat === s.g.id ? "pop" : ""}" data-unseat="${s.g.id}" style="left:${x}%;top:${y}%;--c:${grp(s.g)[1]}" aria-label="${esc(s.g.nombre)}, sacar de la mesa">${s.main ? ini(s.g.nombre) : "+"}</button>` : `<span class="seat" style="left:${x}%;top:${y}%"></span>` }).join("")}</div>` }).join("")}</div>
  <div class="pair"><button type="button" class="btn pri" id="auto">Proponer mesas</button><button type="button" class="btn sec" id="addT">Agregar una mesa</button></div><button type="button" class="btn txt" id="clearT">Vaciar las mesas</button>
  <p class="notice">La propuesta junta a cada grupo en una mesa. Se sientan los que van, con sus acompañantes, y los que respondieron tal vez.</p>`}</div>` },
  musica() {
    const L = D.canciones.slice().sort((a, b) => b.votos - a.votos), max = Math.max(...L.map(x => x.votos), 1);
    return `<div class="col">${head("Canciones", "Cada invitado propone y vota. Las más votadas suben.", 1)}
  <div class="stack"><label class="f">Proponer una canción<input type="text" id="song" placeholder="Nombre de la canción" autocomplete="off" maxlength="80"></label><div class="addsong"><label class="f">Artista<input type="text" id="artist" placeholder="Quién la canta" autocomplete="off" maxlength="80"></label><button type="button" class="btn pri" id="addsong">Proponer</button></div></div>
  ${L.length ? `<div class="songs" id="songs">${L.map((x, i) => `<div class="song" data-song="${x.id}"><span class="pos num">${i + 1}</span><span class="grow"><b>${esc(x.titulo)}</b><span class="muted">${esc(x.artista)}</span><span class="bar thin"><i style="width:${x.votos / max * 100}%"></i></span></span>
    <button type="button" class="vote" data-vote="${x.id}" aria-pressed="${x.mio}" aria-label="Votar por ${esc(x.titulo)}"><svg width="14" height="14" viewBox="0 0 14 14" aria-hidden="true"><path d="M7 2.5l4.5 5h-9z" fill="currentColor"/><path d="M7 7v4.5" stroke="currentColor" stroke-width="2.4" stroke-linecap="round"/></svg><span class="num">${x.votos}</span></button></div>`).join("")}</div>` : `<div class="empty"><p>Todavía no hay canciones.</p><p class="muted">Propón la primera.</p></div>`}
  <p class="notice">Armar la lista en Spotify con las más votadas está pendiente.</p></div>` },
  guia() {
    const T = TODO(), d = T.filter(x => x.d).length, nx = T.find(x => !x.d);
    return `<div class="col">${head("Guía para los novios", "El paso a paso para dejar todo listo. Se va marcando sola.", 1)}
  <div class="prog"><div class="top"><b><span class="num">${d}</span> de ${T.length} pasos listos</b><span class="muted">${nx ? "Sigue: " + nx.t.toLowerCase() : "Todo listo"}</span></div><span class="bar"><i style="width:${d / T.length * 100}%"></i></span></div>
  <div class="rows">${T.map(x => `<div class="row todo ${x.d ? "done" : ""}">${x.k ? `<button type="button" class="tick" data-todo="${x.k}" aria-pressed="${x.d}" aria-label="${esc(x.t)}">${CHECK}</button>` : `<span class="tick" aria-pressed="${x.d}">${CHECK}</span>`}<span class="grow"><b>${x.t}</b><span class="muted">${x.s}</span></span>${x.go ? `<button type="button" class="lnk" data-tab="${x.go}">Abrir</button>` : ""}</div>`).join("")}</div></div>` }
};

/* ---------- hojas ---------- */
function openSheet(html) { $("#sheet").innerHTML = `<div class="grab"></div><button type="button" class="x" id="close" aria-label="Cerrar">×</button>${html}`; $("#sheet").scrollTop = 0; $("#sheet").classList.add("on"); $("#scrim").classList.add("on") }
function closeSheet() { const was = $("#sheet").classList.contains("on"); $("#sheet").classList.remove("on"); $("#scrim").classList.remove("on"); if (was && S.pending) playPending() }
function refreshUnder() { pins(); if ($("#under")) { $("#under").innerHTML = S.room ? roomHTML(S.room) : overviewHTML(); bars() } }
function playPending() {
  const p = S.pending; if (!p) return; S.pending = null; const g = byId(p.id); if (!g) return; const inCasa = mode() === "guest" && S.tab === "casa", h = hid(g);
  if (lvl[g.key] && !(inCasa && S.view === "foto")) { lvl[g.key].a = target(g); lvl[g.key].k = 1; paint() }
  if (gl.ready && !(inCasa && S.view === "3d")) H3.set(h, p.to);
  if (!inCasa) return; refreshUnder();
  const aviso_ = () => toast(p.to >= 1 ? `${g.name}: listo. Ya tiene color en la casa.` : `Tu aporte ya se nota en la casa.`);
  if (S.view === "foto") { if (!g.at) return; if (reduce) { reveal(g.key, p.from, p.to); return aviso_() } return llegaRegalo(g, p.from, p.to, ok => ok && aviso_()) }
  if (gl.ready) { if (S.room !== g.room && H3.has(h)) enter(g.room); H3.fill(h, p.from, p.to) }
  aviso_()
}
function openGift(id) { const g = byId(id); if (!g) return; if (mode() === "couple") return regaloSheet(g); S.gift = g.id; S.step = "gift"; S.amount = null; giftSheet() }
function giftSheet() {
  const g = byId(S.gift), left = g.price - g.got, done = left <= 0;
  if (S.step === "gift") {
    const opts = g.multi ? [20000, 50000, 100000].filter(a => a < left).concat([left]) : [g.price]; if (!S.amount) S.amount = g.multi ? null : g.price;
    return openSheet(`<div class="stack">${g.at ? `<div class="shot" style="${foto(g, 1)}"></div>` : ""}<div><p class="muted">${roomName(g)}</p><h2>${esc(g.name)}</h2></div>
    ${g.multi ? `<div><p class="num" style="margin-bottom:8px"><b>${clp(g.got)}</b> <span class="muted">de ${clp(g.price)}</span></p><span class="bar pv" style="height:6px"><i class="pre" id="pre" style="width:${Math.min(1, (g.got + (S.amount || 0)) / g.price) * 100}%"></i><i style="width:${pct(g) * 100}%"></i></span></div>` : ""}
    ${W.mostrar_nombres && g.who.length ? `<p class="who">${done ? "Lo regalaron" : "Ya aportaron"}: ${g.who.map(esc).join(", ")}.</p>` : ""}
    ${done ? `<p class="state">${CHECK}Este regalo ya está completo</p>` : `
    <div><h3 style="margin-bottom:10px">${g.multi ? "¿Con cuánto quieres aportar?" : "Monto del regalo"}</h3><div class="chips">${opts.map(a => `<button type="button" class="chip num" data-amt="${a}" aria-pressed="${S.amount === a}">${a === left && g.multi ? "Completarlo, " : ""}${clp(a)}</button>`).join("")}</div>
      ${g.multi && left > 20000 ? `<label class="rng"><span><span class="muted">O elige otro monto</span><b class="num" id="amtv">${S.amount ? clp(S.amount) : ""}</b></span><input type="range" id="amtr" min="${Math.min(10000, left)}" max="${left}" step="5000" value="${S.amount || 10000}" aria-label="Monto del aporte"></label>` : ""}</div>
    <label class="f">Tu nombre<input type="text" id="gname" value="${esc(S.name)}" placeholder="Cómo te conocen los novios" autocomplete="name" maxlength="60"></label>
    <label class="check"><input type="checkbox" id="gshow" ${S.showName ? "checked" : ""}>Que mi nombre aparezca entre quienes aportaron</label>
    <button type="button" class="btn pri" id="topay" ${S.amount ? "" : "disabled"}>Continuar</button>`}</div>`)
  }
  if (S.step === "pay" && g.at) cargar(CAJA.src).catch(() => { });
  if (S.step === "pay") return openSheet(`<div class="stack"><div><p class="muted">${esc(g.name)}</p><p class="amt num">${clp(S.amount)}</p></div>
    <div class="box"><p style="font-weight:600">Los pagos todavía no están activos</p><p class="muted" style="margin-top:4px">Esta lista está en modo de prueba. Si sigues, tu aporte queda anotado como prueba para ver cómo funciona: no se mueve plata y ${esc(W.a)} y ${esc(W.b)} no reciben nada.</p></div>
    ${aviso()}<button type="button" class="btn pri" id="pay">Anotar aporte de prueba</button><button type="button" class="btn txt" id="backgift">Volver</button></div>`);
  const inCasa = S.tab === "casa";
  openSheet(`<div class="stack"><div style="display:flex;gap:14px;align-items:center"><span class="okmark"><svg width="26" height="26" viewBox="0 0 30 30" aria-hidden="true"><path d="M8 15.5l5 5L22.5 10" fill="none" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></span><div><h2>Aporte de prueba anotado</h2><p class="muted">No se movió plata.</p></div></div>
    ${g.multi ? `<div><p class="num" style="margin-bottom:8px"><b>${clp(g.got)}</b> <span class="muted">de ${clp(g.price)}</span></p><span class="bar" style="height:6px"><i data-w="${pct(g) * 100}%" style="width:${S.prev * 100}%"></i></span></div>` : ""}
    <label class="f">Déjales un saludo<textarea id="msg" placeholder="Escribe unas palabras para los novios" maxlength="600"></textarea></label>
    <button type="button" class="btn pri" id="send">${inCasa ? "Enviar saludo y ver la casa" : "Enviar saludo"}</button>
    ${!inCasa ? `<button type="button" class="btn sec" id="gocasa">Verlo en la casa</button>` : ""}
    ${caps().length ? `<button type="button" class="btn txt" id="gohist">Se abrió un capítulo de su historia. Verlo</button>` : ""}</div>`);
  requestAnimationFrame(() => requestAnimationFrame(() => $$(".sheet .bar i[data-w]").forEach(i => i.style.width = i.dataset.w)))
}
async function pay(btn) {
  btn.disabled = true; const g0 = byId(S.gift), from = pct(g0), h = hid(g0);
  try { S.aporte = await call("mat_aportar", { p_slug: S.slug, p_disp: DISP, p_datos: { regalo_id: g0.id, monto: S.amount, nombre: S.name.trim(), mostrar_nombre: S.showName } }) } catch (e) { btn.disabled = false; await load().catch(() => { }); return }
  S.pending = { id: g0.id, hid: h, from, to: from }; await load(); const g = byId(S.gift); S.pending.to = pct(g); S.prev = from; MIS[S.slug].regale = true; saveMis();
  S.step = "done"; giftSheet(); confetti();
  $$(`#view [data-gift="${g.id}"]`).forEach(el => { if (el.classList.contains("gift")) el.outerHTML = giftCard(g); else if (el.classList.contains("row")) el.outerHTML = giftRow(g) })
}
function regaloSheet(g, c) {
  const nuevo = !g, n = g ? g.name : c ? c.name : "", multi = g ? g.multi : c ? c.multi : false;
  S.edit = { id: g && g.id, clave: c ? c.key : null, pieza: c ? c.room : null };
  openSheet(`<div class="stack"><div><p class="muted">${g ? roomName(g) : c ? ROOMS[c.room].name : "Aparece en la casa 3D como una caja de regalo"}</p><h2>${nuevo ? "Agregar regalo" : "Editar regalo"}</h2></div>
    <label class="f">Qué es<input type="text" id="nname" value="${esc(n)}" placeholder="Por ejemplo: juego de sábanas" maxlength="80"></label>
    <div class="pair"><label class="f">Precio en pesos<input type="text" id="nprice" inputmode="numeric" value="${g ? g.price : ""}" placeholder="200000"></label>
    ${nuevo && !c ? `<label class="f">Pieza<select id="nroom">${Object.keys(ROOMS).map(k => `<option value="${k}">${ROOMS[k].name}</option>`).join("")}</select></label>` : "<span></span>"}</div>
    <label class="check"><input type="checkbox" id="nmulti" ${multi ? "checked" : ""}>Se puede regalar entre varios</label>
    <button type="button" class="btn pri" id="saveg">${nuevo ? "Agregar a la lista" : "Guardar regalo"}</button>
    ${g ? (g.got ? `<p class="notice">Ya tiene aportes por ${clp(g.got)}, así que no se puede borrar.</p>` : `<button type="button" class="btn txt" id="delg">Quitar de la lista</button>`) : ""}</div>`)
}
function invSheet(g) {
  S.edit = { ...g };
  openSheet(`<div class="stack"><h2>${esc(g.nombre)}</h2>
    <button type="button" class="${invCls(dis(W))} solo" id="epre" data-gran aria-label="Ver la invitación en grande">${invHTML(dis(W), W, g)}</button>
    <label class="check"><input type="checkbox" id="emas" ${g.mas_uno ? "checked" : ""}>Va con su pareja</label>
    <label class="f">Invitado a<select id="ea"><option value="comida">Ceremonia y comida</option><option value="fiesta" ${esFiesta(g) ? "selected" : ""}>Ceremonia y fiesta, sin comida</option></select></label>
    <button type="button" class="btn pri" id="sendinv">Mandar su invitación por WhatsApp</button><button type="button" class="btn sec" id="copyinv">Copiar su link</button>
    <label class="f">Nombre<input type="text" id="ename" value="${esc(g.nombre)}" maxlength="60"></label>
    <label class="f">Grupo<select id="egrp">${Object.entries(GRP()).map(([k, v]) => `<option value="${k}" ${g.grupo === k ? "selected" : ""}>${esc(v[0])}</option>`).join("")}</select></label>
    <label class="f">Respuesta<select id="eres">${Object.entries(RS).map(([k, v]) => `<option value="${k}" ${g.respuesta === k ? "selected" : ""}>${v[0]}</option>`).join("")}</select></label>
    <button type="button" class="btn sec" id="saveinv">Guardar cambios</button><button type="button" class="btn txt" id="delinv">Quitar de la lista</button></div>`);
  ajustaPartes()
}
const invForm = () => ({ id: S.edit.id, nombre: $("#ename").value.trim(), grupo: $("#egrp").value, respuesta: $("#eres").value, mas_uno: $("#emas").checked, invitado_a: $("#ea").value });
/* el WhatsApp que acompaña la invitación: formal, o más suelto si el diseño es moderno. A quien va a la fiesta le dice la hora de la fiesta */
function mensajeInv(g, link) {
  const dos = conPareja(g), fi = esFiesta(g), hs = W.horario || [], h = (hs.find(x => x[0] && (fi ? FIESTA : CEREMONIA).test(x[1])) || [""])[0];
  const firma = `${W.a} ${yo(W.b)} ${W.b}`, cuando = `el ${fdate()}${h ? ` a las ${h}` : ""}`;
  if (desDe(W).c === "moderna") return `Hola, ${g.nombre}. ¡Nos casamos! ${fi ? `La fiesta es ${cuando}` : `Es ${cuando}`} y queremos que ${dos ? "estén" : "estés"} ahí.\n\nAcá está ${dos ? "su" : "tu"} invitación: ${link}\n\n${firma}`;
  return `${g.nombre}: queremos ${dos ? "invitarlos" : "invitarte"} a ${fi ? "la fiesta de " : ""}nuestro matrimonio, ${cuando}. Nos haría muy felices que nos ${dos ? "acompañen" : "acompañes"}.\n\nAcá está ${dos ? "su" : "tu"} invitación: ${link}\n\nUn abrazo,\n${firma}`
}
const pintaInv = () => { if ($("#epre")) { const f = invForm(); $("#epre").innerHTML = invHTML(dis(W), W, { ...f, nombre: f.nombre || S.edit.nombre }); ajustaPartes() } };
/* antes de mandar se guarda lo que se ve, para que el link diga lo mismo que la invitación */
const guardaInv = () => call("mat_invitado_guardar", own({ p_datos: invForm() })).then(load);
function ics() {
  const d = W.fecha.replace(/-/g, ""), h = (horasDe(W, YO()).find(x => /^\d\d:\d\d$/.test(x[0])) || [])[0], e = s => String(s).replace(/([,;\\])/g, "\\$1");
  const nx = new Date(Date.parse(W.fecha + "T12:00:00Z") + 864e5).toISOString().slice(0, 10).replace(/-/g, "");
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Lista de novios//ES", "BEGIN:VEVENT", "UID:" + S.slug + "@lista-de-novios", "DTSTAMP:" + new Date().toISOString().replace(/[-:]|\.\d+/g, ""),
    h ? `DTSTART:${d}T${h.replace(":", "")}00` : `DTSTART;VALUE=DATE:${d}`, h ? "DURATION:PT8H" : `DTEND;VALUE=DATE:${nx}`, "SUMMARY:" + e(`Matrimonio de ${W.a} y ${W.b}`), W.lugar || W.direccion ? "LOCATION:" + e([W.lugar, W.direccion].filter(Boolean).join(", ")) : "", "URL:" + linkInv(), "END:VEVENT", "END:VCALENDAR"].filter(Boolean);
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([L.join("\r\n")], { type: "text/calendar" })); a.download = "matrimonio.ics"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}
async function rsvp(r, ac) {
  const me = MIS[S.slug].inv || {}, nombre = $("#rname").value.trim(); if (!nombre) { $("#rname").focus(); return toast("Escribe tu nombre para responder.") }
  const res = await call("mat_responder", { p_slug: S.slug, p_datos: { id: me.id, clave: me.clave, nombre, respuesta: r, acompanantes: r === "si" ? ac : 0 } });
  MIS[S.slug].inv = { ...res, nombre, respuesta: r, acompanantes: r === "si" ? ac : 0 }; saveMis(); S.name = nombre; store("mat_nombre", nombre); keep();
  if (ac === (me.acompanantes || 0) || r !== "si") toast(r === "si" ? `Listo. ${W.a} y ${W.b} ya saben que vas.` : "Respuesta guardada. Puedes cambiarla después.")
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
  if (t.dataset.as) { await flush(); S.asGuest = t.dataset.as === "guest"; S.tab = t.dataset.to || (S.asGuest ? "casa" : "panel"); S.room = null; closeSheet(); return render() }
  if (t.dataset.tab) { await flush(); const k = t.dataset.tab, m = mode(); if (m === "guest" && !TABS.guest.some(x => x[0] === k)) return; if (m === "couple" && !TABS.couple.some(x => x[0] === k) && !SUB.includes(k)) { S.asGuest = true } S.tab = k; S.room = null; closeSheet(); return render() }
  if (t.dataset.floor) return setFloor(+t.dataset.floor);
  if (t.dataset.view) return setViewMode(t.dataset.view);
  if (t.id === "peek") return peek();
  if (t.dataset.room) return S.room === t.dataset.room ? null : enter(t.dataset.room);
  if (t.id === "back") return leave();
  if (t.dataset.gift) return openGift(t.dataset.gift);
  if (t.dataset.filter) { S.filter = t.dataset.filter; return keep() }
  if (t.dataset.amt) { S.amount = +t.dataset.amt; $$("[data-amt]").forEach(b => b.setAttribute("aria-pressed", b === t)); $("#topay").disabled = false; return amtSync() }
  if (t.id === "topay") { S.name = $("#gname").value; store("mat_nombre", S.name.trim()); S.showName = $("#gshow").checked; S.step = "pay"; return giftSheet() }
  if (t.id === "backgift") { S.step = "gift"; return giftSheet() }
  if (t.id === "pay") return pay(t);
  if (t.id === "close") return closeSheet();
  if (t.id === "send") { const v = $("#msg").value.trim(), had = !!S.pending && S.tab === "casa"; if (v) { try { await call("mat_saludar", { p_id: S.aporte, p_disp: DISP, p_saludo: v }) } catch (e) { return } } closeSheet(); if (!had) toast(v ? "Saludo enviado a los novios." : "Listo."); return }
  if (t.id === "gocasa") { const p = S.pending, g = byId(S.gift); S.pending = null; $("#sheet").classList.remove("on"); $("#scrim").classList.remove("on"); S.tab = "casa";
    if (!g.at) { S.view = "3d"; await init3d() } S.floor = ROOMS[g.room] ? ROOMS[g.room].f : 1; if (lvl[g.key]) lvl[g.key].a = lv(p.from); render(); if (gl.ready) H3.set(hid(g), p.from);
    return setTimeout(async () => { if (ROOMS[g.room]) await enter(g.room); setTimeout(() => { S.pending = p; playPending() }, reduce ? 0 : 1000) }, reduce ? 0 : 350) }
  if (t.id === "gohist") { const p = S.pending, g = p && byId(p.id); if (g && lvl[g.key]) { lvl[g.key].a = target(g); paint() } if (g && gl.ready) H3.set(hid(g), p.to); S.pending = null; closeSheet(); S.tab = "historia"; return render() }
  if (t.dataset.triv) { const ok = +t.dataset.triv === (W.historia.trivia.ok || 0); S.trivia = ok ? 1 : 0; if (ok) { MIS[S.slug].trivia = true; saveMis() } return keep() }
  if (t.id === "gohome") { if (!S.slug) return; await flush(); location.hash = "#/"; return }
  if (t.dataset.wed) { location.hash = "#/m/" + t.dataset.wed; return }
  if (t.id === "crear") return openSheet(`<div class="stack"><div><h2>Crear mi lista de novios</h2><p class="muted" style="margin-top:4px">Con esto queda armada. Después eliges los regalos.</p></div>
    <div class="pair"><label class="f">Tu nombre<input type="text" id="ca" autocomplete="given-name" maxlength="40"></label><label class="f">El de tu pareja<input type="text" id="cb" autocomplete="off" maxlength="40"></label></div>
    <label class="f">Fecha del matrimonio<input type="date" id="cf"></label><button type="button" class="btn pri" id="crearok">Crear la lista</button>
    <p class="notice">Queda guardado un link de novios en este navegador: es la llave para editar la lista.</p></div>`);
  if (t.id === "crearok") { t.disabled = true; try { const r = await call("mat_crear", { p_datos: { a: $("#ca").value, b: $("#cb").value, fecha: $("#cf").value } }); MIS[r.slug] = { clave: r.clave }; saveMis(); closeSheet(); S.tab = "guia"; location.hash = "#/m/" + r.slug } catch (e) { t.disabled = false } return }
  if (t.id === "ejemplo") { t.disabled = true; try { const r = await call("mat_ejemplo", {}); MIS[r.slug] = { clave: r.clave }; saveMis(); location.hash = "#/m/" + r.slug } catch (e) { t.disabled = false } return }
  if (t.id === "abrir") { const m = $("#pegar").value.match(/#\/[mn]\/[a-z0-9-]+(\/[a-f0-9-]+)?/); if (!m) return toast("Ese link no es de una lista. Cópialo completo desde la invitación."); location.hash = m[0]; return }
  if (t.dataset.wrsvp) return rsvp(t.dataset.wrsvp, (MIS[S.slug].inv || {}).acompanantes || 0).catch(() => { });
  if (t.dataset.plus) return rsvp("si", Math.max(0, Math.min(1, ((MIS[S.slug].inv || {}).acompanantes || 0) + +t.dataset.plus))).catch(() => { });
  if (t.id === "mapa") return window.open("https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent([W.lugar, W.direccion].filter(Boolean).join(", ")), "_blank", "noopener");
  if (t.id === "calen") return ics();
  if (t.dataset.tipo) { W.parte.tipo = W.parte.tipo === t.dataset.tipo ? "" : t.dataset.tipo; saveSoon({ parte: W.parte }); $$("[data-tipo]").forEach(b => b.setAttribute("aria-pressed", b.dataset.tipo === W.parte.tipo)); return pintaPartes() }
  if (t.dataset.dress) { saveSoon({ dress: W.dress === t.dataset.dress ? "" : t.dataset.dress }); $$("[data-dress]").forEach(b => b.setAttribute("aria-pressed", b.dataset.dress === W.dress)); $("#prev").innerHTML = diaHTML(W); return }
  if (t.id === "addh") { W.horario.push(["", ""]); saveSoon({ horario: W.horario }); return keep() }
  if (t.dataset.delh) { W.horario.splice(+t.dataset.delh, 1); saveSoon({ horario: W.horario }); return keep() }
  if (t.dataset.tok) { const H = W.historia; H.trivia = H.trivia || {}; H.trivia.ok = +t.dataset.tok; $$("[data-tok]").forEach(b => b.setAttribute("aria-pressed", b === t)); return histPatch() }
  if (t.dataset.cat) { await flush(); S.cat = t.dataset.cat; return keep() }
  if (t.dataset.des) { if ($("#caru").dataset.moved) return; if (+t.dataset.des === S.design && t.closest("#caru")) return verGrande(t); return caruGo(+t.dataset.des, true) }
  if (t.id === "pickdes") { saveSoon({ diseno: LD()[S.design].k }); desInfo(); return toast(`Invitación ${LD()[S.design].name} elegida.`) }
  if (t.id === "sendinv" || t.id === "copyinv") {
    const f = invForm(), l = linkPersonal(S.edit); if (!f.nombre) return toast("Falta el nombre del invitado.");
    if (t.id === "sendinv") open("https://wa.me/?text=" + encodeURIComponent(mensajeInv(f, l)), "_blank", "noopener");
    else try { await navigator.clipboard.writeText(l); toast(`Link de ${f.nombre} copiado.`) } catch (x) { toast("No se pudo copiar el link.") }
    return guardaInv().then(keep, () => { })
  }
  if (t.id === "share") return share(linkInv(), `Lista de novios de ${W.a} y ${W.b}`);
  if (t.id === "copynov") return share(linkNov(), "Mi link de novios");
  if (t.dataset.cat) return regaloSheet(null, CATK[t.dataset.cat]);
  if (t.id === "otro") return regaloSheet(null, null);
  if (t.id === "saveg") { const E = S.edit, n = $("#nname").value.trim(), p = parseInt($("#nprice").value.replace(/\D/g, ""), 10); if (!n || !p) return toast("Falta el nombre o el precio del regalo.");
    t.disabled = true; try { await call("mat_regalo_guardar", own({ p_datos: { id: E.id, clave: E.clave, pieza: E.pieza || ($("#nroom") && $("#nroom").value) || "", nombre: n, precio: p, entre_varios: $("#nmulti").checked } })) } catch (e) { t.disabled = false; return }
    closeSheet(); await load(); keep(); return toast(E.id ? "Regalo guardado." : `${n} quedó en la lista.`) }
  if (t.id === "delg") { closeSheet(); return act(() => call("mat_regalo_borrar", own({ p_id: S.edit.id }))) }
  if (t.dataset.thank) { const f = D.aportes.find(a => a.id === t.dataset.thank); S.edit = { id: f.id };
    return openSheet(`<div class="stack"><div><p class="muted">${clp(f.monto)} · ${esc(f.regalo)}</p><h2>Agradecer a ${esc(f.nombre) || "quien aportó"}</h2></div>
    <label class="f">Mensaje sugerido<textarea id="tmsg">${esc(f.nombre ? f.nombre + ", m" : "M")}uchas gracias por el regalo. Nos ayuda un montón con ${esc(f.regalo.toLowerCase())}. Nos vemos en el matrimonio. ${esc(W.a)} y ${esc(W.b)}</textarea></label>
    <button type="button" class="btn pri" id="wsp">Abrir WhatsApp con este mensaje</button><p class="notice">Lo mandas tú desde tu WhatsApp, eligiendo a quién. Puedes cambiar el texto antes. Al abrirlo, el aporte queda marcado como agradecido.</p></div>`) }
  if (t.id === "wsp") { window.open("https://wa.me/?text=" + encodeURIComponent($("#tmsg").value), "_blank", "noopener"); closeSheet(); return act(() => call("mat_agradecer", own({ p_id: S.edit.id }))) }
  if (t.id === "addinv") { const n = $("#iname").value.trim(); if (!n) { $("#iname").focus(); return toast("Falta el nombre del invitado.") } return act(() => call("mat_invitado_guardar", own({ p_datos: { nombre: n, grupo: $("#igrp").value, respuesta: "", mas_uno: $("#imas").checked, invitado_a: $("#ia").value } }))) }
  if (t.dataset.inv) return invSheet(INV().find(g => g.id === t.dataset.inv));
  if (t.id === "saveinv") { const d = invForm(); return act(async () => { await call("mat_invitado_guardar", own({ p_datos: d })); closeSheet() }) }
  if (t.id === "delinv") { closeSheet(); return act(() => call("mat_invitado_borrar", own({ p_id: S.edit.id }))) }
  if (t.dataset.gf != null && t.classList.contains("chip")) { S.gf = t.dataset.gf; $$("[data-gf]").forEach(b => b.setAttribute("aria-pressed", b === t)); $("#glist").innerHTML = guestRows(); return }
  if (t.dataset.sillas) { saveSoon({ sillas: Math.max(2, Math.min(20, W.sillas + +t.dataset.sillas)) }); return keep() }
  if (t.dataset.seat) { S.pick = S.pick === t.dataset.seat ? null : t.dataset.seat; S.justSat = null; return keep() }
  if (t.dataset.table) { const n = +t.dataset.table; if (!S.pick) return toast("Primero toca a una persona de la lista de arriba."); const g = INV().find(x => x.id === S.pick); if (used(n) + seats(g) > W.sillas) return toast(`En la mesa ${n} no caben.`);
    g.mesa = n; S.justSat = g.id; S.pick = null; saveMesas(); return keep() }
  if (t.dataset.unseat) { const g = INV().find(x => x.id === t.dataset.unseat); g.mesa = 0; S.justSat = null; S.pick = g.id; saveMesas(); keep(); return toast(`${g.nombre} quedó sin mesa. Toca otra mesa para moverla.`) }
  if (t.id === "auto") { INV().forEach(g => g.mesa = 0); let tb = 1; ["fa", "fb", "am", "tr", ""].forEach(k => { const l = seatable().filter(g => (GRP()[g.grupo] ? g.grupo : "") === k); if (!l.length) return; if (used(tb) > 0) tb++; l.forEach(g => { if (used(tb) + seats(g) > W.sillas) tb++; g.mesa = tb }) });
    S.pick = null; S.justSat = null; S.extraT = 0; saveMesas(); keep(); return toast("Mesas propuestas por grupo. Puedes mover a quien quieras.") }
  if (t.id === "addT") { S.extraT = nTables() + 1; return keep() }
  if (t.id === "clearT") { INV().forEach(g => g.mesa = 0); S.pick = null; S.justSat = null; S.extraT = 0; saveMesas(); return keep() }
  if (t.dataset.vote) return act(() => call("mat_votar", { p_id: t.dataset.vote, p_disp: DISP }));
  if (t.id === "addsong") { const v = $("#song").value.trim(); if (!v) { $("#song").focus(); return toast("Escribe el nombre de la canción.") } return act(() => call("mat_cancion_proponer", { p_slug: S.slug, p_disp: DISP, p_titulo: v, p_artista: $("#artist").value })) }
  if (t.dataset.todo) { W.guia[t.dataset.todo] = !W.guia[t.dataset.todo]; saveSoon({ guia: W.guia }); return keep() }
});
function amtSync() { const g = byId(S.gift), p = $("#pre"), r = $("#amtr"), v = $("#amtv"); if (p) p.style.width = Math.min(1, (g.got + (S.amount || 0)) / g.price) * 100 + "%"; if (r && +r.value !== S.amount) r.value = S.amount; if (v) v.textContent = clp(S.amount) }
document.addEventListener("input", e => {
  const el = e.target, d = el.dataset;
  if (el.id === "amtr") { S.amount = +el.value; $$("[data-amt]").forEach(b => b.setAttribute("aria-pressed", +b.dataset.amt === S.amount)); $("#topay").disabled = false; return amtSync() }
  if (d.w) { if ((d.w === "a" || d.w === "b" || d.w === "fecha") && !el.value.trim()) return; saveSoon({ [d.w]: el.value }); const p = $("#prev"); if (p) p.innerHTML = diaHTML(W); return }
  if (d.p) { W.parte[d.p] = el.value; saveSoon({ parte: W.parte }); return pintaPartes() }
  if (d.sh) { W.horario[+d.sh][0] = el.value; return saveSoon({ horario: W.horario }) }
  if (d.st) { W.horario[+d.st][1] = el.value; return saveSoon({ horario: W.horario }) }
  const H = W && W.historia; if (!H) return;
  if (d.ct || d.cx) { H.caps = H.caps || []; const i = +(d.ct || d.cx); for (let k = 0; k <= i; k++) H.caps[k] = H.caps[k] || { t: "", x: "" }; H.caps[i][d.ct ? "t" : "x"] = el.value; return histPatch() }
  if ("tq" in d) { H.trivia = H.trivia || {}; H.trivia.q = el.value; return histPatch() }
  if (d.to) { H.trivia = H.trivia || {}; H.trivia.ops = H.trivia.ops || ["", "", ""]; H.trivia.ops[+d.to] = el.value; return histPatch() }
});
document.addEventListener("change", e => { if (["emas", "ea", "ename"].includes(e.target.id)) return pintaInv(); if (e.target.id === "showwho") saveSoon({ mostrar_nombres: e.target.checked }) });
document.addEventListener("keydown", e => {
  if (e.key === "Enter" && (e.target.id === "song" || e.target.id === "artist")) $("#addsong").click();
  if (e.key === "Enter" && e.target.id === "iname") $("#addinv").click();
  if (e.key === "Enter" && e.target.id === "pegar") $("#abrir").click();
  if (e.key === "Escape") { if ($("#sheet").classList.contains("on")) closeSheet(); else if (S.room) leave() }
});
$("#scrim").addEventListener("click", closeSheet); addEventListener("resize", thumbSeg);

/* ---------- rutas: #/ (inicio), #/m/slug (invitado o novios), #/n/slug/clave (link de novios) ---------- */
let personal = false; /* se abrió un link personal: se entra como invitado, a El día */
async function route() {
  const h = location.hash.replace(/^#\/?/, "").split("/");
  if (h[0] === "n" && h[1] && h[2]) { MIS[h[1]] = { ...(MIS[h[1]] || {}), clave: h[2] }; saveMis(); history.replaceState(null, "", "#/m/" + h[1]); return route() }
  if (h[0] === "m" && h[1] && h[2]) { MIS[h[1]] = { ...(MIS[h[1]] || {}), inv: { clave: h[2] } }; saveMis(); S.slug = null; personal = true; history.replaceState(null, "", "#/m/" + h[1]); return route() }
  closeSheet();
  if (h[0] === "m" && h[1]) {
    if (gl.tried && S.slug && S.slug !== h[1]) return location.reload(); /* la casa 3D se arma una vez por lista */
    const first = S.slug !== h[1]; S.slug = h[1];
    if (first) { Object.assign(S, { asGuest: false, room: null, floor: 1, pick: null, trivia: null, pending: null, extraT: 0, saved: "", gf: "all", filter: "all" }); $("#view").innerHTML = `<div class="col"><p class="muted">Cargando</p></div>`; $("#nav").style.display = "none" }
    try { await load() } catch (e) {
      const mine = MIS[h[1]]; if (mine && !mine.a) { delete MIS[h[1]]; saveMis() } S.slug = null;
      $("#modes").style.display = "none"; $("#gohome").innerHTML = "<b>Listas de novios</b>"; $("#view").innerHTML = `<div class="col"><div class="empty"><p>No pudimos abrir esta lista.</p><p class="muted">Revisa que el link esté completo${API.remoto ? "" : ". En modo local, las listas solo se abren en el navegador donde se crearon"}.</p><button type="button" class="btn pri" id="gohome2" style="margin-top:14px" onclick="location.hash='#/'">Ir al inicio</button></div></div>`; return
    }
    if (first) S.tab = S.tab === "guia" && clave() ? "guia" : clave() ? "panel" : "casa";
    if (personal) { personal = false; if (D.yo) { S.asGuest = true; S.tab = "dia"; if (!S.name) S.name = D.yo.nombre } }
    return render()
  }
  S.slug = null; D = W = null; G = []; S.tab = "home"; document.title = "Lista de novios"; render()
}
addEventListener("hashchange", route);
route();
