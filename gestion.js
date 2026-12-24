/* Lo que ordena la lista de invitados: pegarla completa, hasta cuándo confirman y qué se les pregunta, cuánto cuesta y la hoja para la banquetera.
   W.limite: fecha tope para confirmar. W.preguntas: { dieta, bus, busn, aloja, alojan, off: lo apagado, ver usar.js }. W.costos (solo novios): { comida, fiesta, mesa, minimo, fijos: [[nombre, monto]] }.
   En cada invitado, extra: { d, dt, p, pt, bus, aloja }: d y p son las dietas de él y de su pareja, dt y pt sus alergias. */
const DIETA = { vegetariana: "Vegetariana", vegana: "Vegana", gluten: "Sin gluten", lactosa: "Sin lactosa" };
const PR = () => W.preguntas || (W.preguntas = { dieta: true });
const largo = f => fdate({ fecha: f }, false); /* "sábado 14 de marzo" */
const minus = t => t[0].toLowerCase() + t.slice(1), enLista = l => l.length < 2 ? l.join("") : `${l.slice(0, -1).join(", ")} y ${l[l.length - 1]}`;
const limiteOk = () => !!W.limite && W.limite < W.fecha;
const quedan = () => { const h = new Date(); return Math.round((Date.parse(W.limite + "T00:00:00Z") - Date.UTC(h.getFullYear(), h.getMonth(), h.getDate())) / 864e5) };
const plazo = () => { const n = quedan(); return n < 0 ? "El plazo ya pasó" : n === 0 ? "El plazo es hoy" : n === 1 ? "Queda 1 día" : `Quedan ${n} días` };
const sinConfirmar = () => INV().filter(g => g.respuesta === "" || g.respuesta === "quizas");

/* ---------- pegar la lista completa ---------- */
const norma = s => String(s).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();
const normaG = s => norma(s).replace(/\b(de|del|la|el|los|las)\b/g, "").replace(/\s+/g, " ").trim();
const RUT = /\b\d{1,2}\.?\d{3}\.?\d{3}-[\dk]\b/i, TEL = /(?:\+|\b00)?\(?\d[\d\s().-]{6,}\d/, MAIL = /\S+@\S+\.\S+/;
const fonoDe = v => { let d = String(v).replace(/\D/g, "").replace(/^00/, ""); if (d.length === 9) d = "56" + d; return d.length >= 10 && d.length <= 15 ? d : "" };
const CON = "pareja|polol[oa]|novi[oa]|señora|espos[oa]|marido|mujer|acompañante";
const MASUNO = new RegExp(`\\s*[(,-]?\\s*(?:(?:\\+|más|mas)\\s*1|x\\s*2|(?:con|c\\/|y|e|\\+|&|más|mas)\\s*(?:su\\s+|la\\s+|el\\s+)?(?:${CON}))(?![\\wáéíóúñ])\\s*\\)?`, "i");
const JUNTOS = /\s+(?:y|e|con)\s+|\s*[&+/]\s*/i, AFIESTA = /[\s,(-]+(?:(?:solo|sólo)\s+(?:a\s+)?(?:la\s+)?|a\s+la\s+)?fiesta\s*\)?\s*$/i;
const VARIOS = /^(familia|flia|los|las)\s|\b(hij[oa]s?|niñ[oa]s?)\b/i, TITULOS = /^(nombres?|invitad[oa]s?|nombres? completos?|nombres? y apellidos?|nombre invitad[oa]|lista de invitad[oa]s)$/;
const prolijo = n => { n = n.replace(/^[\s.,;:*_·•-]+|[\s,;:*_·•-]+$/g, "").replace(/\s+/g, " "); if (n && (n === n.toUpperCase() || n === n.toLowerCase())) n = n.toLowerCase().replace(/(^|[\s'-])([a-zñáéíóúü])/g, (m, a, b) => a + b.toUpperCase()).replace(/\s(De|Del|La|Las|Los|Y)(?=\s)/g, m => m.toLowerCase()); return n.slice(0, 60) };
/* de "Ana y Pedro Soto (fiesta)" saca a cada uno. Devuelve una invitación */
function leeNombre(t) {
  const g = { nombre: "", pareja: "", mas_uno: false, invitado_a: "", fono: "", ojo: "" };
  t = t.replace(MAIL, " ").replace(RUT, " "); if (/\(\s*\+\s*1\s*\)/.test(t)) { g.mas_uno = true; t = t.replace(/\(\s*\+\s*1\s*\)/, " ") } const tel = t.match(TEL); if (tel) { g.fono = fonoDe(tel[0]); t = t.replace(tel[0], " ") }
  if (AFIESTA.test(t)) { g.invitado_a = "fiesta"; t = t.replace(AFIESTA, "") }
  const m = t.match(MASUNO); if (m) { g.mas_uno = true; g.pareja = prolijo(t.slice(m.index + m[0].length).replace(/^\W*(?=\p{L})/u, "")); t = t.slice(0, m.index) }
  else { const p = t.split(JUNTOS).map(prolijo).filter(Boolean); if (p.length === 2) { g.mas_uno = true; [t, g.pareja] = p } else if (p.length > 2) g.ojo = "varios" }
  if (VARIOS.test(t.trim()) || /\b(hij[oa]s?|niñ[oa]s?)\b/i.test(g.pareja)) g.ojo = "varios"; g.nombre = prolijo(t.replace(/\(\s*\)/g, "")); return g
}
const COLS = [["grupo", /^(grupo|lado|categoria|familia o amigos|de quien)/], ["pareja", /pareja|acompanante|1$/], ["fono", /^(tel|fono|cel|whats|movil|numero de tel)/], ["cuantos", /^(cantidad|personas|cupos|n|numero|total)$/], ["tipo", /^(invitado a|tipo|comida|fiesta|evento)/], ["apellido", /^apellidos?$/], ["nombre", /nombre|invitad/]];
function leeLista(texto) {
  const filas = texto.replace(/[\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g, "").split(/\r?\n/).map(l => l.replace(/\u00a0/g, " ")), hayTab = filas.some(l => l.includes("\t")), sep = hayTab ? "\t" : filas.filter(l => l.includes(";")).length > 1 ? ";" : null, out = [];
  let grupo = "", tipo = "", cab = null, tabla = null;
  if (sep) { /* sin títulos: la segunda columna es el grupo si se repite, el apellido si las dos son cortas, y si no, la pareja */
    const c = filas.map(l => l.split(sep).map(x => x.trim().replace(/^"|"$/g, ""))).filter(l => l.some(Boolean)), n = c[0] || [];
    if (n.filter(x => COLS.some(([, r]) => r.test(norma(x)))).length > 1 || n.filter(Boolean).length === 1 && TITULOS.test(norma(n.find(Boolean)))) { cab = {}; n.forEach((x, i) => { const k = COLS.find(([, r]) => r.test(norma(x))); if (k && !(k[0] in cab)) cab[k[0]] = i }) }
    const seg = c.map(l => l.slice(1).find(x => x && !TEL.test(x) && !MAIL.test(x) && !/^(si|sí|no|x|\d)$/i.test(x)) || "").filter(Boolean), una = c.filter(l => l[0] && !l[0].includes(" ")).length;
    tabla = seg.length > 2 && new Set(seg.map(norma)).size <= seg.length * .6 ? "grupo" : una > c.length * .7 ? "apellido" : "pareja"
  }
  filas.forEach((l, n) => {
    l = l.replace(/^\s*\[[^\]]{6,30}\]\s*[^:]{1,40}:\s*/, "").replace(/^\s*\d{1,2}[/-]\d{1,2}[/-]\d{2,4},?\s+\d{1,2}:\d{2}[^-]{0,8}-\s*[^:]{1,40}:\s*/, ""); /* lo que WhatsApp pone delante de un mensaje copiado */
    if (!l.trim()) return;
    if (sep && l.includes(sep)) {
      const c = l.split(sep).map(x => x.trim().replace(/^"|"$/g, "")); if (cab && !n || c.filter(Boolean).length === 0) return; if (cab && c.some((x, i) => i === cab.nombre && TITULOS.test(norma(x)))) return;
      let g, gr = "", par = "", cu = 0, ti = "", te = "";
      if (cab && cab.nombre != null) { const v = k => cab[k] == null ? "" : c[cab[k]] || ""; g = leeNombre([v("nombre"), v("apellido")].filter(Boolean).join(" ")); gr = v("grupo"); par = v("pareja"); cu = +v("cuantos") || 0; ti = v("tipo"); te = v("fono") }
      else {
        const r = c.filter(x => { if (!x || MAIL.test(x) || RUT.test(x)) return false; if (TEL.test(x) && !/\p{L}/u.test(x)) { te = te || x; return false } if (/^\d$/.test(x)) { cu = +x; return false } if (/^(si|sí|x)$/i.test(x)) { par = "si"; return false } if (/^no$/i.test(x)) return false; if (/^(solo |sólo )?(a la )?(fiesta|comida|cena)$/i.test(x)) { ti = x; return false } if (new RegExp(`^(\\+\\s*1|(con )?(${CON}))$`, "i").test(x)) { par = "si"; return false } return true });
        g = leeNombre(tabla === "apellido" && r[1] ? r[0] + " " + r[1] : r[0] || ""); const otro = r.slice(tabla === "apellido" ? 2 : 1); if (tabla === "pareja" && otro[0] && !gruposDe(otro[0])) par = otro[0]; else gr = otro[0] || ""
      }
      if (par && !/^(no|0|-)$/i.test(par)) { g.mas_uno = true; if (!/^(si|sí|x|\d|\+\s*1)$/i.test(par) && !g.pareja) g.pareja = prolijo(par.replace(TEL, "")) }
      if (cu === 2) g.mas_uno = true; if (cu > 2) g.ojo = "varios"; if (/fiesta/i.test(ti) && !/comida|cena/i.test(ti)) g.invitado_a = "fiesta"; if (te) g.fono = fonoDe(te); g.grupo = gr || grupo; g.invitado_a = g.invitado_a || tipo; if (g.nombre) out.push(g); return
    }
    const neg = l.trim().match(/^\*(.+)\*$/), t = l.trim().replace(/^[^\p{L}\d+(]+/u, "").replace(/^\d{1,3}\s*[.)°-]+\s*/, "").replace(/^[^\p{L}\d+(]+/u, "").trim(); if (!t || TITULOS.test(norma(t))) return;
    if (neg || /:\s*\*?$/.test(t)) { const x = t.replace(/[:*\s]+$/, ""); if (/^(solo )?(a la )?fiesta$/.test(norma(x))) { tipo = "fiesta"; grupo = "" } else if (/^(a la )?(comida|cena)$/.test(norma(x))) { tipo = ""; grupo = "" } else grupo = x.slice(0, 40); return }
    let partes = [t]; if (!RUT.test(t) && t.includes(",")) { partes = t.split(","); const u = partes[partes.length - 1]; if (!MASUNO.test(u) && !partes.slice(0, -1).some(x => JUNTOS.test(x))) partes.splice(-1, 1, ...u.split(/\s+(?:y|e)\s+/i)) /* en "Ana, Pedro y Juan" la última "y" solo cierra la lista */ }
    partes.forEach(p => { if (/^\W*(solo |sólo )?(a la )?fiesta\W*$/i.test(p)) { if (out.length) out[out.length - 1].invitado_a = "fiesta"; return } const g = leeNombre(p), a = out[out.length - 1]; if (!g.nombre) { if (g.fono && a && !a.fono) a.fono = g.fono; else if (g.mas_uno && a && partes.length > 1) a.mas_uno = true; return } if (!/\p{L}/u.test(g.nombre)) return; g.grupo = grupo; g.invitado_a = g.invitado_a || tipo; out.push(g) })
  });
  const ya = new Map(); TODOS().forEach(i => { ya.set(norma(i.nombre), "Ya está en tu lista"); if (i.pareja) ya.set(norma(i.pareja), `Ya va como pareja de ${i.nombre}`) });
  out.forEach(g => { const k = norma(g.nombre); g.nota = ya.get(k) || (g.ojo ? "Cada invitación es para una persona o una pareja. Sepáralos en líneas distintas" : ""); g.va = !g.nota; if (!ya.has(k)) ya.set(k, "Está repetido en lo que pegaste"); if (g.pareja && !ya.has(norma(g.pareja))) ya.set(norma(g.pareja), `Ya va como pareja de ${g.nombre}`) });
  return out
}
const gruposDe = n => { const k = normaG(n); return k && grupos().find(g => normaG(g.n) === k) };
/* busca el grupo por su nombre y, si no existe, lo crea */
function grupoClave(n) {
  if (!n) return null; const ya = gruposDe(n); if (ya) return ya.k; const l = MS().grupos; if (l.length >= 20) return "";
  const us = new Set([...l.map(g => g.k), ...INV().map(g => g.grupo)]); let i = 1, c = 0; while (us.has("g" + i)) i++; while (c < COLG.length - 1 && l.some(g => g.c === c)) c++;
  l.push({ k: "g" + i, n: prolijo(n).slice(0, 40), l: "", fam: /famil/i.test(n) ? 1 : 0, c }); return "g" + i
}
const contactos = () => "contacts" in navigator && "ContactsManager" in window;
function pegaSheet() {
  const P = S.pega = S.pega || { t: "", g: "", a: "comida" };
  openSheet(`<div class="stack"><div><h2>Pegar la lista completa</h2><p class="muted">Cópiala desde Excel, WhatsApp o tus notas, con una invitación por línea. La app separa las parejas, los teléfonos y los grupos.</p></div>
    <label class="f">Tu lista<textarea id="plista" class="alta" placeholder="Familia de ${esc(W.a)}:&#10;Ana Pérez y Pedro Soto&#10;Tía Carmen +56 9 1234 5678&#10;Ignacio Vera con pareja&#10;Paula Ríos, solo fiesta">${esc(P.t)}</textarea></label>
    ${contactos() ? `<button type="button" class="btn sec" id="pcont">Elegir desde mis contactos</button>` : ""}
    <label class="f">Grupo, si la lista no lo dice<select id="pgrp">${Object.entries(GRP()).reverse().map(([k, v]) => `<option value="${k}" ${P.g === k ? "selected" : ""}>${esc(v[0])}</option>`).join("")}</select></label>
    <label class="f">Invitados a, si la lista no lo dice<select id="pa"><option value="comida">Ceremonia y comida</option><option value="fiesta" ${P.a === "fiesta" ? "selected" : ""}>Ceremonia y fiesta, sin comida</option></select></label>
    <label class="check"><input type="checkbox" id="pesp" ${P.e ? "checked" : ""}>Van a la lista de espera</label>
    <button type="button" class="btn pri" id="previsa">Revisar la lista</button></div>`)
}
const pegaN = () => { const l = S.pega.l.filter(g => g.va); return [l.length, l.reduce((s, g) => s + 1 + +g.mas_uno, 0)] };
const pegaBtn = () => { const [n, p] = pegaN(); $("#pagrega").textContent = n ? `Agregar ${n} ${n === 1 ? "invitado" : "invitados"}` : "Elige a quién agregar"; $("#pagrega").disabled = !n; $("#pcuenta").textContent = `Con sus parejas son ${pers(p)}. Desmarca a quien no quieras agregar.` };
function revisaSheet() {
  const P = S.pega, L = P.l, ojo = L.filter(g => g.nota).length;
  const que = g => [g.mas_uno ? g.pareja ? `Con ${esc(g.pareja)}` : "Con pareja" : "", esc(g.grupo || (P.g && GRP()[P.g] || [""])[0]), (g.invitado_a || P.a) === "fiesta" ? "Solo fiesta" : "", g.fono ? `+${g.fono}` : ""].filter(Boolean).join(". ");
  openSheet(`<div class="stack"><div><h2>Encontramos ${L.length} ${L.length === 1 ? "invitación" : "invitaciones"}</h2><p class="muted" id="pcuenta"></p></div>
    ${ojo ? `<p class="aviso">${ojo === 1 ? "Hay 1 sin marcar para que la revises." : `Hay ${ojo} sin marcar para que las revises.`}</p>` : ""}
    <div class="rows">${L.map((g, i) => [g, i]).sort((a, b) => !!b[0].nota - !!a[0].nota).map(([g, i]) => `<label class="row check"><input type="checkbox" data-pv="${i}" ${g.va ? "checked" : ""}><span class="grow"><b>${esc(g.nombre)}</b>${que(g) ? `<span class="muted">${que(g)}</span>` : ""}${g.nota ? `<span class="rojo">${esc(g.nota)}</span>` : ""}</span></label>`).join("")}</div>
    <div class="pie"><button type="button" class="btn pri" id="pagrega"></button><button type="button" class="btn txt" id="pvolver">Cambiar lo que pegué</button></div></div>`); pegaBtn()
}
async function pegaAgrega() {
  const P = S.pega, l = P.l.filter(g => g.va), antes_ = grupos().length; const p_lista = l.map(g => { const k = grupoClave(g.grupo); return { nombre: g.nombre, pareja: g.pareja, mas_uno: g.mas_uno, grupo: k == null ? P.g : k, invitado_a: g.invitado_a || P.a, fono: g.fono, espera: !!P.e } });
  if (grupos().length > antes_) { saveSoon({ mesas: MS() }); await flush() }
  await call("mat_invitados_agregar", own({ p_lista })); S.pega = null; S.gf = "all"; closeSheet(); if (P.e) S.tab = "cupos"; await load(); keep(); toast(l.length === 1 ? "1 invitado agregado." : `${l.length} invitados agregados.`)
}

/* ---------- lo que se pregunta al confirmar ---------- */
const X0 = () => ({ d: [], dt: "", p: [], pt: "", bus: "", aloja: "" });
const dietaDe = (x, q) => { x = x || {}; return [...(x[q] || []).map(k => DIETA[k]), x[q + "t"]].filter(Boolean).join(", ") };
const pregunta = y => { const p = PR(); return { dieta: !!p.dieta && !esFiesta(y), bus: !!p.bus, aloja: !!p.aloja } }, hayPreguntas = y => Object.values(pregunta(y)).some(Boolean);
const faltaX = (y, x) => { const p = pregunta(y); x = x || {}; return p.bus && !x.bus ? "bus" : p.aloja && !x.aloja ? "aloja" : "" };
/* de: "yo" le habla al invitado; "ellos" es la misma hoja, para los novios */
function preguntasHTML(y, dos, pareja, de = "yo") {
  const p = pregunta(y), P = PR(), x = S.extra, yo_ = de === "yo", sn = (k, t, nota, si, no) => `<div class="stack preg"><div><h3>${t}</h3>${nota ? `<p class="muted">${esc(nota)}</p>` : ""}</div><div class="chips">${[["si", si], ["no", no]].map(([v, l]) => `<button type="button" class="chip" data-sn="${k}" data-v="${v}" aria-pressed="${x[k] === v}">${l}</button>`).join("")}</div></div>`;
  const dieta = (q, t) => `<div class="stack preg">${t ? `<p><b>${t}</b></p>` : ""}<div class="chips">${Object.entries(DIETA).map(([k, l]) => `<button type="button" class="chip" data-dieta="${q}" data-v="${k}" aria-pressed="${x[q].includes(k)}">${l}</button>`).join("")}</div><input type="text" class="solo" data-alergia="${q}" value="${esc(x[q + "t"])}" placeholder="Alergias u otra cosa que no ${yo_ && q === "d" ? "comas" : "coma"}" aria-label="Alergias de ${t || "la persona"}" maxlength="120" autocomplete="off"></div>`;
  return `${p.dieta ? `<div class="stack preg"><h3>¿Alguna dieta o alergia?</h3>${yo_ ? `<p class="muted">Si no hay, déjalo en blanco. Lo ven solo los novios y quien prepara la comida.</p>` : ""}</div>${dieta("d", dos ? yo_ ? "Tú" : esc(y.nombre) : "")}${dos ? dieta("p", esc(pareja) || (yo_ ? "Tu pareja" : "Su pareja")) : ""}` : ""}
  ${p.bus ? sn("bus", yo_ ? dos ? "¿Se van en el bus?" : "¿Te vas en el bus?" : "Bus", yo_ ? P.busn : "", yo_ ? dos ? "Sí, los dos" : "Sí" : "Va en el bus", yo_ ? dos ? "No, llegamos solos" : "No, llego por mi cuenta" : "Llega por su cuenta") : ""}
  ${p.aloja ? sn("aloja", yo_ ? dos ? "¿Necesitan alojamiento?" : "¿Necesitas alojamiento?" : "Alojamiento", yo_ ? P.alojan : "", yo_ ? "Sí" : "Necesita", yo_ ? "No" : "No necesita") : ""}`
}
const conExtra = y => S.extra = { ...X0(), ...JSON.parse(JSON.stringify(y && y.extra || {})) };
const avisaFalta = y => { const f = faltaX(y, S.extra); if (f) { toast(f === "bus" ? "Falta decir si usan el bus." : "Falta decir si necesitan alojamiento."); const b = $(`[data-sn="${f}"]`); if (b) b.scrollIntoView({ block: "center", behavior: reduce ? "auto" : "smooth" }) } return !!f };
/* lo que ya respondió, en la tarjeta de su confirmación */
function detalleHTML(y) {
  if (y.respuesta !== "si" || !hayPreguntas(y)) return ""; const p = pregunta(y), x = { ...X0(), ...y.extra }, dos = y.acompanantes, t = [];
  if (p.dieta) { const a = dietaDe(x, "d"), b = dos ? dietaDe(x, "p") : ""; t.push(a || b ? [a && `${dos ? "Tu comida" : "Comida"}: ${esc(minus(a))}.`, b && `La de ${esc(y.pareja) || "tu pareja"}: ${esc(minus(b))}.`].filter(Boolean).join(" ") : "Sin dietas ni alergias.") }
  if (p.bus && x.bus) t.push(x.bus === "si" ? dos ? "Se van en el bus." : "Te vas en el bus." : dos ? "Llegan por su cuenta." : "Llegas por tu cuenta."); if (p.aloja && x.aloja) t.push(x.aloja === "si" ? dos ? "Necesitan alojamiento." : "Necesitas alojamiento." : "Sin alojamiento.");
  const f = faltaX(y, x), q = [p.dieta && !dietaDe(x, "d") && !(dos && dietaDe(x, "p")) && "la comida", p.bus && !x.bus && "el bus", p.aloja && !x.aloja && "el alojamiento"].filter(Boolean);
  return f ? `<div class="stack"><p>Te falta responder sobre ${enLista(q)}.</p><button type="button" class="btn pri" id="detalles">Responder ahora</button></div>` : `<div><p>${t.join(" ")}</p><button type="button" class="lnk" id="detalles">Cambiar ${enLista([p.dieta && "la comida", p.bus && "el bus", p.aloja && "el alojamiento"].filter(Boolean))}</button></div>`
}
function detallesSheet() { const y = D.yo; conExtra(y); openSheet(`<div class="stack"><h2>${esc(y.nombre)}, cuéntales a los novios</h2>${preguntasHTML(y, y.acompanantes, y.pareja)}<button type="button" class="btn pri" id="guardadet">Guardar mis respuestas</button></div>`) }

/* ---------- novios: hasta cuándo confirman y qué responden ---------- */
const vanSi = () => INV().filter(g => g.respuesta === "si"), nP = l => l.reduce((s, g) => s + 1 + g.acompanantes, 0);
/* cada persona con dieta o alergia, con su mesa */
const conDieta = () => vanSi().filter(g => !esFiesta(g)).flatMap(g => [["d", g.nombre], ...(g.acompanantes ? [["p", g.pareja || `Pareja de ${g.nombre}`]] : [])].map(([q, n]) => ({ n, g, de: q === "p" && g.pareja ? `Pareja de ${g.nombre}` : "", que: dietaDe(g.extra, q), k: (g.extra || {})[q] || [], t: (g.extra || {})[q + "t"] })).filter(x => x.que));
const limiteNota = () => !W.limite ? "Ponla unos días antes de que la banquetera les pida el número final." : W.limite >= W.fecha ? `<span class="rojo">Tiene que ser antes del matrimonio.</span>` : `${plazo()}. Sale en la invitación de cada uno y en su WhatsApp.`;
function confirmarHTML() {
  const P = PR(), van = vanSi(), sw = (k, t, s) => `<label class="sw"><span class="grow"><b>${t}</b><span class="muted">${s}</span></span><input type="checkbox" data-preg="${k}" ${P[k] || k === "vans" && P[k] !== false ? "checked" : ""}></label>`, txt_ = (k, l, ph) => `<label class="f subf">${l}<input type="text" data-pregn="${k}" value="${esc(P[k])}" placeholder="${ph}" maxlength="160"></label>`;
  const r = (k, t, s) => `<button type="button" class="row" data-quien="${k}" style="min-height:56px"><span class="grow"><b>${t}</b><span class="muted">${s}</span></span>${GO}</button>`, sn = k => { const s = nP(van.filter(g => (g.extra || {})[k] === "si")), f = nP(van.filter(g => !(g.extra || {})[k])); return `${s === 1 ? "1 persona" : `${s} personas`}${f ? `. Falta que respondan ${f}` : ""}` }, d = conDieta().length;
  return `<div class="col">${head("Confirmaciones", `Hasta cuándo confirman y qué les preguntan. <span id="saved">${S.saved || "Cada cambio se guarda solo."}</span>`, 1)}
  ${lados(`<div class="stack"><label class="f">Fecha tope para confirmar<input type="date" data-w="limite" value="${esc(W.limite)}" max="${esc(W.fecha)}"></label><p class="muted" id="limnota">${limiteNota()}</p></div>
  <div><h3>Preguntas al confirmar</h3><div class="rows" style="margin-top:6px">${sw("dieta", "Dietas y alergias", "De cada persona que va a la comida")}${sw("bus", "Bus", "Si se van en el bus que ponen ustedes")}${P.bus ? txt_("busn", "Qué les cuentan del bus", "De dónde sale y a qué hora") : ""}${sw("aloja", "Alojamiento", "Si necesitan dónde quedarse")}${P.aloja ? txt_("alojan", "Qué les cuentan del alojamiento", "Lugares cerca o cabañas reservadas") : ""}</div></div>`, `<div><h3>Entre los invitados</h3><div class="rows" style="margin-top:6px">${sw("vans", "Compartir viajes", "El que va puede ofrecer puestos en su auto o van")}${VANS().length ? r("vans", "Viajes ofrecidos", vansTxt()) : ""}</div></div>
  ${van.length && (P.dieta || P.bus || P.aloja) ? `<div><h3>Lo que han respondido</h3><div class="rows" style="margin-top:6px">${P.dieta ? r("dieta", "Dietas y alergias", d === 1 ? "1 persona" : `${d} personas`) : ""}${P.bus ? r("bus", "En el bus", sn("bus")) : ""}${P.aloja ? r("aloja", "Con alojamiento", sn("aloja")) : ""}</div></div>` : ""}
  <button type="button" class="btn pri" data-as="guest" data-to="dia">Verlo como invitado</button>`)}</div>`
}
const QUIEN = { dieta: "Dietas y alergias", bus: "Van en el bus", aloja: "Necesitan alojamiento", vans: "Viajes ofrecidos" };
const quienL = k => k === "vans" ? VANS().map(v => [v.nombre, `Desde ${v.desde}${v.hora ? `, ${v.hora}` : ""}. ${puestosTxt(v)}. +${v.fono}`]) : k === "dieta" ? conDieta().map(x => [x.n, [x.que, x.de].filter(Boolean).join(". ")]) : vanSi().filter(g => (g.extra || {})[k] === "si").map(g => [g.nombre + (g.acompanantes ? ` ${yo(g.pareja || "")} ${g.pareja || "su pareja"}` : ""), g.acompanantes ? "2 personas" : ""]);
function quienSheet(k) { const l = quienL(k), n = k === "vans" ? 0 : k === "dieta" ? l.length : nP(vanSi().filter(g => (g.extra || {})[k] === "si")); S.quien = k; openSheet(`<div class="stack"><div><h2>${QUIEN[k]}</h2>${n ? `<p class="muted">${pers(n)}</p>` : ""}</div>${l.length ? `<div class="rows">${l.map(([n, s]) => `<div class="row" style="min-height:48px"><span class="grow"><b>${esc(n)}</b>${s ? `<span class="muted">${esc(s)}</span>` : ""}</span></div>`).join("")}</div><button type="button" class="btn pri" id="copiaquien">Copiar la lista</button>` : `<p class="muted">Todavía nadie.</p>`}</div>`) }
const confirmarTxt = (f = sinConfirmar().length) => limiteOk() ? `Hasta el ${largo(W.limite)}. ${!INV().length ? plazo() : f ? `${f === 1 ? "Falta 1" : `Faltan ${f}`} por confirmar` : "Ya confirmaron todos"}` : "Pon la fecha tope y elige qué preguntar";
function mensajeRec(g, link) {
  const dos = conPareja(g), quien = `${g.nombre}${dos && g.pareja ? ` ${yo(g.pareja)} ${g.pareja}` : ""}`, tope = limiteOk() && quedan() >= 0 ? ` Necesitamos saberlo hasta el ${largo(W.limite)}, para la comida${usa("mesas") ? " y las mesas" : ""}.` : ` Lo necesitamos para la comida${usa("mesas") ? " y las mesas" : ""}.`;
  return `Hola, ${punto(quien)} Nos falta ${dos ? "su" : "tu"} confirmación para nuestro matrimonio, el ${fdate()}.${tope}\n\n${dos ? "Pueden" : "Puedes"} confirmar acá: ${link}\n\nUn abrazo,\n${W.a} ${yo(W.b)} ${W.b}`
}

/* ---------- costo en vivo ---------- */
const KO = () => { const k = W.costos || (W.costos = {}); if (!k.fijos) k.fijos = []; return k };
const nMesas = c => W.mesas && W.mesas.lista ? W.mesas.lista.filter(m => !m.nov).length : Math.ceil(c / W.sillas);
/* c y f: personas a la comida (con los novios) y solo a la fiesta; m: mesas */
const costo = (c, f, m) => { const k = KO(), pag = Math.max(c, k.minimo || 0); return pag * (k.comida || 0) + f * (k.fiesta || 0) + m * (k.mesa || 0) + k.fijos.reduce((s, x) => s + (x[1] || 0), 0) };
function cuentas() {
  const n = cnt(), c = n.comida + 2, f = n.fiesta, m = nMesas(c), q = sinConfirmar(), qc = nQ(q.filter(g => !esFiesta(g))), qf = nQ(q.filter(esFiesta)), m2 = Math.max(m, Math.ceil((c + qc) / W.sillas));
  return { c, f, m, qc, qf, m2, hoy: costo(c, f, m), todos: costo(c + qc, f + qf, m2), mesa: costo(c + W.sillas, f, m + 1) - costo(c, f, m) }
}
const nQ = l => l.reduce((s, g) => s + 1 + +conPareja(g), 0);
const hayCosto = () => { const k = KO(); return usa("costo") && !!(k.comida || k.fiesta || k.mesa || k.fijos.some(x => x[1])) };
const costoTxt = () => hayCosto() ? `${clp(cuentas().hoy)} con los que ya confirmaron` : "Pon los precios y se calcula solo";
/* corto: el total y qué pasa si cambia la cantidad, para Plata. Completo: además, de dónde sale */
function costoRes(corto) {
  if (!hayCosto()) return `<div class="empty"><p>Pongan cuánto cobra la banquetera por persona.</p><p class="muted">Acá aparece el total, y cambia solo con cada confirmación.</p>${corto ? `<button type="button" class="btn pri" data-tab="costo" style="margin-top:14px">Poner los precios</button>` : ""}</div>`;
  const x = cuentas(), k = KO(), l = (t, s, v) => `<div class="cta"><span class="grow"><b>${t}</b><span class="muted">${s}</span></span><b class="num">${v}</b></div>`, falta = (k.minimo || 0) - x.c, fj = k.fijos.reduce((s, y) => s + (y[1] || 0), 0);
  return `<div class="bal"><span class="lab">Con los que ya confirmaron</span><span class="big num">${clp(x.hoy)}</span><span class="sub">${pers(x.c)} a la comida, contándolos a ustedes${x.f ? `, y ${x.f} solo a la fiesta` : ""}.</span></div>
  ${falta > 0 ? `<p class="aviso">El lugar cobra al menos ${k.minimo} personas a la comida. Van ${x.c}, así que pagan ${falta} de más.</p>` : ""}
  ${presRes()}
  ${corto ? `<div class="rows">${x.qc + x.qf ? l("Si van todos los que faltan", `${pers(x.qc + x.qf)} más`, clp(x.todos)) : ""}${l(`Otra mesa de ${W.sillas}`, "Lo que suma al total", "+" + clp(x.mesa))}${k.comida ? l("Una pareja más a la comida", "Sin sumar mesa", "+" + clp(costo(x.c + 2, x.f, x.m) - x.hoy)) : ""}</div>` : `<div><h3>De dónde sale</h3><div class="rows" style="margin-top:6px">${k.comida ? l("Comida", `${Math.max(x.c, k.minimo || 0)} personas a ${clp(k.comida)}`, clp(Math.max(x.c, k.minimo || 0) * k.comida)) : ""}${k.fiesta && x.f ? l("Solo fiesta", `${pers(x.f)} a ${clp(k.fiesta)}`, clp(x.f * k.fiesta)) : ""}${k.mesa ? l("Mesas", `${x.m} a ${clp(k.mesa)}`, clp(x.m * k.mesa)) : ""}${fj ? l("Gastos fijos", "No cambian con los invitados", clp(fj)) : ""}</div></div>`}`
}
const miles = n => n ? Math.round(n).toLocaleString("es-CL") : "", plata = v => Math.min(1e9, parseInt(String(v).replace(/\D/g, ""), 10) || 0);
function costoHTML() {
  const k = KO(), c = (q, l, ph) => `<label class="f">${l}<input type="text" inputmode="numeric" data-c="${q}" value="${miles(k[q])}" placeholder="${ph}" autocomplete="off"></label>`;
  return `<div class="col">${head("Precios y gastos", `Cambia con cada confirmación. Lo ven solo ustedes. <span id="saved">${S.saved}</span>`, 1)}
  ${lados(`<div class="stack ancho" id="costores">${costoRes()}</div>`, `
  <div class="stack"><h3>Precios, en pesos</h3><div class="pair">${c("comida", "Por persona a la comida", "0")}${c("fiesta", "Por persona solo fiesta", "0")}</div><div class="pair">${c("mesa", "Por mesa, como flores", "0")}${c("minimo", "Mínimo que cobra el lugar", "Personas")}</div></div>
  <div class="stack"><div><h3>Gastos fijos</h3><p class="muted">Los que no dependen de cuántos van: el lugar, la música, las fotos.</p></div>${k.fijos.map((x, i) => `<div class="hr fijo"><input type="text" data-cn="${i}" value="${esc(x[0])}" placeholder="Qué es" aria-label="Qué es" maxlength="60"><input type="text" inputmode="numeric" data-cm="${i}" value="${miles(x[1])}" placeholder="Monto" aria-label="Monto"><button type="button" class="xr" data-delc="${i}" aria-label="Quitar ${esc(x[0]) || "este gasto"}">×</button></div>`).join("")}<button type="button" class="btn sec" id="addc" ${k.fijos.length < 60 ? "" : "disabled"}>Agregar un gasto</button></div>
  <label class="f">Presupuesto total<input type="text" inputmode="numeric" class="plata" id="cpres" value="${miles(PL().pres)}" placeholder="Si ya lo tienen" autocomplete="off"></label>
  <p class="notice">Es una estimación con los precios que pusieron. El valor final lo da cada proveedor.</p>`, "queda")}</div>`
}

/* ---------- hoja para la banquetera ---------- */
function hoja() {
  const n = cnt(), ms = (W.mesas && W.mesas.lista ? MS().lista : []).filter(m => m.nov || enMesa(m.id).length), hay = usa("mesas") && INV().some(g => g.mesa), sin = seatable().filter(g => !ms.some(m => m.id === g.mesa)), D_ = conDieta(), tot = {};
  D_.forEach(x => { x.k.forEach(k => tot[DIETA[k]] = (tot[DIETA[k]] || 0) + 1); if (x.t) tot["Con alergias u otra indicación"] = (tot["Con alergias u otra indicación"] || 0) + 1 });
  const nm = g => { const m = ms.find(x => x.id === g.mesa); return m && hay ? nombreMesa(m) : "" };
  return { n, c: n.comida + 2, sin, hay, tot: Object.entries(tot), dietas: D_.map(x => ({ n: x.n, que: x.que, de: x.de, m: nm(x.g) })), mesas: hay ? ms.map(m => ({ n: m.n && !m.nov ? `${mesaNum(m)}, ${m.n}` : nombreMesa(m), p: ocupa(m), q: [...(m.nov ? [`${W.a} ${yo(W.b)} ${W.b}`] : []), ...enMesa(m.id).map(g => g.nombre + (seats(g) > 1 ? ` ${yo(g.pareja || "")} ${g.pareja || "su pareja"}` : "") + (g.respuesta === "quizas" ? " (tal vez)" : ""))] })) : [] }
}
const hoyL = () => new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "long", year: "numeric" }).format(new Date());
function banqueteraHTML() {
  const h = hoja(), t = (v, l) => `<div><b class="num">${v}</b><span>${l}</span></div>`, sinM = personas(h.sin), hs = (W.horario || []).filter(x => x[0] || x[1]), av = [h.n.faltan && `${pers(h.n.faltan)} por confirmar`, h.hay && sinM && `${pers(sinM)} sin mesa`].filter(Boolean);
  return `<div class="col hoja">${head("Hoja para la banquetera", "Se arma sola con lo que ya confirmaron.", 1)}
  ${av.length ? `<p class="aviso noimp">Todavía hay ${enLista(av)}. La hoja se actualiza sola.</p>` : ""}
  <div class="stack noimp"><button type="button" class="btn pri" id="hojawsp">Mandarla por WhatsApp</button><button type="button" class="btn sec" id="hojaimp">Imprimir o guardar en PDF</button></div>
  <div><h3>Matrimonio de ${novios()}</h3><p class="muted">${cap(fdate())}. ${W.lugar ? `${esc(W.lugar)}. ` : ""}Al ${hoyL()}.</p></div>
  <div class="kpis tres">${t(h.c, "A la comida, con los novios")}${t(h.n.fiesta, "Solo a la fiesta")}${t(h.n.faltan, "Por confirmar")}</div>
  ${lados(`${hs.length ? `<div><h3>Horario</h3><div class="sched">${hs.map(([a, b]) => `<b>${esc(a)}</b><span>${esc(b)}</span>`).join("")}</div></div>` : ""}
  <div><h3>Dietas y alergias</h3>${h.dietas.length ? `<p class="muted" style="margin-top:4px">${h.tot.map(([k, v]) => `${esc(k)}: ${v}`).join(". ")}.</p><div class="rows" style="margin-top:6px">${h.dietas.map(x => `<div class="row baja"><span class="grow"><b>${esc(x.n)}</b><span class="muted">${esc([x.que, x.de].filter(Boolean).join(". "))}</span></span><span class="muted">${esc(x.m) || (h.hay ? "Sin mesa" : "")}</span></div>`).join("")}</div>` : `<p class="muted" style="margin-top:4px">Nadie ha avisado de alguna.</p>`}</div>`, !usa("mesas") ? "" : `<div><h3>Mesas</h3>${h.hay ? `<div class="hmesas">${h.mesas.map(m => `<div><p><b>${esc(m.n)}</b> <span class="muted num">${pers(m.p)}</span></p><p class="muted">${m.q.map(esc).join(", ")}</p></div>`).join("")}${sinM ? `<div><p><b>Sin mesa</b> <span class="muted num">${pers(sinM)}</span></p><p class="muted">${h.sin.map(g => conQuien(g)).join(", ")}</p></div>` : ""}</div><button type="button" class="btn sec noimp" data-tab="mesas" style="margin-top:14px">Ver las mesas y el plano</button>` : `<p class="muted" style="margin:4px 0 12px">Todavía no reparten a los invitados.</p><button type="button" class="btn sec noimp" data-tab="mesas">Armar las mesas</button>`}</div>`)}</div>`
}
function hojaTexto() {
  const h = hoja(), sinM = personas(h.sin), hs = (W.horario || []).filter(x => x[0] || x[1]);
  return [`*Matrimonio de ${W.a} ${yo(W.b)} ${W.b}*`, cap(fdate()), [W.lugar, W.direccion].filter(Boolean).join(", "), `Datos al ${hoyL()}`, "", `*A la comida:* ${h.c}, con los novios`, `*Solo a la fiesta:* ${h.n.fiesta}`, h.n.faltan ? `*Por confirmar:* hasta ${h.n.faltan} más` : "",
    hs.length ? "\n*Horario*\n" + hs.map(x => x.filter(Boolean).join(" ")).join("\n") : "", "\n*Dietas y alergias*\n" + (h.dietas.length ? `${h.tot.map(([k, v]) => `${k}: ${v}`).join(". ")}.\n${h.dietas.map(x => `- ${x.n}${x.m ? ` (${x.m})` : ""}: ${x.que}`).join("\n")}` : "Nadie ha avisado de alguna."),
    h.hay ? "\n*Mesas*\n" + h.mesas.map(m => `${m.n} (${m.p}): ${m.q.join(", ")}`).join("\n") + (sinM ? `\nSin mesa todavía: ${sinM}` : "") : ""].filter((x, i) => x || i === 4).join("\n")
}

/* ---------- toques ---------- */
const copia = async (t, ok) => { try { await navigator.clipboard.writeText(t); toast(ok) } catch (e) { toast("No se pudo copiar.") } };
const guardaCostos = () => { saveSoon({ costos: KO() }); $("#costores").innerHTML = costoRes() };
function gestionClic(t) {
  const d = t.dataset;
  if (t.id === "pegalista") { S.pega = null; pegaSheet(); return true }
  if (t.id === "previsa") { const P = S.pega; Object.assign(P, { t: $("#plista").value, g: $("#pgrp").value, a: $("#pa").value, e: $("#pesp").checked }); P.l = leeLista(P.t); if (!P.l.length) { toast(P.t.trim() ? "No encontramos nombres en lo que pegaste." : "Pega tu lista primero."); return true } if (P.l.length > 1000) { toast("Pega hasta 1.000 invitaciones."); return true } revisaSheet(); return true }
  if (t.id === "pvolver") { pegaSheet(); return true }
  if (t.id === "pagrega") { t.disabled = true; pegaAgrega().catch(() => t.disabled = false); return true }
  if (t.id === "pcont") { navigator.contacts.select(["name", "tel"], { multiple: true }).then(l => { const x = $("#plista"); if (x && l.length) x.value = [x.value.trim(), ...l.map(c => [(c.name || [])[0], (c.tel || [])[0]].filter(Boolean).join(" "))].filter(Boolean).join("\n") }).catch(() => { }); return true }
  if (d.dieta) { const l = S.extra[d.dieta], i = l.indexOf(d.v); i < 0 ? l.push(d.v) : l.splice(i, 1); t.setAttribute("aria-pressed", i < 0); return true }
  if (d.sn) { S.extra[d.sn] = d.v; $$(`[data-sn="${d.sn}"]`).forEach(b => b.setAttribute("aria-pressed", b === t)); return true }
  if (t.id === "detalles") { detallesSheet(); return true }
  if (t.id === "guardadet") { if (avisaFalta(D.yo)) return true; const y = MIS[S.slug].inv; act(async () => { await call("mat_extra", { p_slug: S.slug, p_datos: { id: y.id, clave: y.clave, extra: S.extra } }); closeSheet(); toast("Respuestas guardadas.") }); return true }
  if (d.quien) { quienSheet(d.quien); return true }
  if (t.id === "copiaquien") { copia(`${QUIEN[S.quien]}\n${quienL(S.quien).map(([n, s]) => S.quien === "dieta" || S.quien === "vans" ? `${n}: ${s}` : n).join("\n")}`, "Lista copiada."); return true }
  if (t.id === "addc") { KO().fijos.push(["", 0]); saveSoon({ costos: KO() }); keep(); [...$$("[data-cn]")].pop().focus(); return true }
  if (d.delc) { KO().fijos.splice(+d.delc, 1); saveSoon({ costos: KO() }); keep(); return true }
  if (t.id === "hojawsp") { window.open("https://wa.me/?text=" + encodeURIComponent(hojaTexto()), "_blank", "noopener"); if (!W.guia.hoja) { W.guia.hoja = true; saveSoon({ guia: W.guia }) } return true }
  if (t.id === "hojaimp") { const a = document.title; document.title = `Hoja para la banquetera, ${W.a} ${yo(W.b)} ${W.b}`; print(); document.title = a; return true }
}
document.addEventListener("input", e => {
  const el = e.target, d = el.dataset;
  if (d.alergia) S.extra[d.alergia + "t"] = el.value;
  else if (d.w === "limite" && $("#limnota")) $("#limnota").innerHTML = limiteNota();
  else if (d.pregn) { PR()[d.pregn] = el.value; saveSoon({ preguntas: PR() }) }
  else if (d.c) { KO()[d.c] = plata(el.value); guardaCostos() }
  else if (el.id === "cpres") { PL().pres = plata(el.value); guardaPlan(); $("#costores").innerHTML = costoRes() }
  else if (d.cn) { KO().fijos[+d.cn][0] = el.value; saveSoon({ costos: KO() }) }
  else if (d.cm) { KO().fijos[+d.cm][1] = plata(el.value); guardaCostos() }
});
document.addEventListener("change", e => {
  const el = e.target, d = el.dataset;
  if (d.preg) { PR()[d.preg] = el.checked; saveSoon({ preguntas: PR() }); keep() }
  else if (d.pv) { S.pega.l[+d.pv].va = el.checked; pegaBtn() }
  else if (d.c || d.cm) el.value = miles(plata(el.value))
});
