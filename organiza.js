/* Lo que arma la fiesta: el inicio de los novios, el plan, los proveedores y sus pagos, los cupos, el minuto a minuto y lo que se imprime.
   W.plan lo ven solo los novios: { ini, inv, fiesta, pres, f: {tarea: fecha}, no: {tarea: 1}, tareas: [{id,t,f,ok}], cupos: {a,b,c}, prov: [{id,n,c,f,rut,rev,pagos:[{id,q,m,f,ok}]}],
   minuto: [{id,h,t,c,q,f}], enc: {n,f,k}, veta: [], mom: {} }.
   Cada pantalla tiene un solo lugar en el menú: MENU dice en qué pestaña va y PADRE, a dónde se vuelve. Una función nueva entra en su tema, no como una opción suelta. */
const PL = () => { const p = W.plan || (W.plan = {}); ["tareas", "prov", "minuto", "veta"].forEach(k => p[k] = p[k] || []); ["f", "no", "cupos", "enc", "mom"].forEach(k => p[k] = p[k] || {}); if (!p.ini) p.ini = hoyISO(); return p };
const guardaPlan = () => saveSoon({ plan: PL() });
const id8 = () => crypto.randomUUID().slice(0, 8);
const hoyISO = () => { const d = new Date(); return new Date(d.getTime() - d.getTimezoneOffset() * 6e4).toISOString().slice(0, 10) };
const masDias = (f, n) => new Date(Date.parse(f + "T12:00:00Z") + n * 864e5).toISOString().slice(0, 10), entre = (a, b) => Math.round((Date.parse(b + "T12:00:00Z") - Date.parse(a + "T12:00:00Z")) / 864e5);
const fcorta = f => new Intl.DateTimeFormat("es-CL", { day: "numeric", month: "long", timeZone: "UTC", ...(f.slice(0, 4) === hoyISO().slice(0, 4) ? {} : { year: "numeric" }) }).format(new Date(f + "T12:00:00Z"));
const cuando = f => { const n = entre(hoyISO(), f); return n === 0 ? "Es hoy" : n === 1 ? "Es mañana" : n < 0 ? n === -1 ? "Era ayer" : `Era el ${fcorta(f)}` : n < 15 ? `En ${n} días` : `Hasta el ${fcorta(f)}` };

/* ---------- el menú ---------- */
const MENU = [
  ["panel", [["", [["plan", "El plan completo", () => { const l = TAREAS(); return `${l.filter(x => x.ok).length} de ${l.length} pasos listos` }, "guia tareas pendientes calendario tramites registro civil presupuesto"], ["pagina", "Lo que ven tus invitados", () => enLista(["Color", "letra", usa("historiaEd") && "su historia", usa("faq") && "preguntas frecuentes"].filter(Boolean)), "pagina web diseño"], ["usar", "Qué van a usar", () => usarTxt(), "apagar prender quitar esconder funciones opciones desactivar"], ["cuenta", "Tu link y ajustes", () => "La llave para editar y qué falta activar", "clave cuenta ajustes pagos tarifa"]]]]],
  ["invitados", [["", [["reserva", "Reserva la fecha", () => W.guia.reserva ? "Ya la mandaron" : "Un aviso antes de la invitación", "save the date calendario aviso"], ["invita", "Invitación", () => W.diseno ? `Elegida: ${DES.find(d => d.k === dis(W)).name}` : "Elige un diseño", "parte diseño ingles tarjeta"], ["grupos", "Grupos", () => (n => `${n} ${n === 1 ? "grupo" : "grupos"}: familia, colegio, trabajo`)(grupos().length), "grupo familia colegio trabajo lado editar amigos"], ["confirmar", "Confirmaciones", () => confirmarTxt(), "fecha tope alergias dieta bus alojamiento preguntas"], ["cupos", "Cupos y lista de espera", () => cuposTxt(), "cupo familia espera reserva"], ["avisos", "Avisos a todos", () => avisosTxt(), "anuncio mensaje cambio noticia comunicado whatsapp"]]]]],
  ["fiesta", [["Preparar", [["datos", "Lugar y horario", () => W.lugar ? esc(W.lugar) : "Falta el lugar", "direccion fecha hora dress code tenida"], ["mesas", "Mesas", () => (n => n ? `${pers(n)} con mesa` : "La app los reparte sola")(personas(seatable().filter(g => g.mesa))), "sentar puestos plano grupos"], ["capitanes", "Capitanes de mesa", () => capTxt(), "capitan juegos"], ["musica", "Música", () => D.canciones.length === 1 ? "1 canción propuesta" : `${D.canciones.length} canciones propuestas`, "dj canciones vals baile vetadas"]]],
    ["Ese día", [["minuto", "Minuto a minuto", () => PL().minuto.length ? `${PL().minuto.length} momentos, con su responsable` : "Qué pasa a cada hora y quién responde", "programa horario responsable cronograma"], ["encargado", "Encargado del día", () => PL().enc.n ? esc(PL().enc.n) : "A quién llaman en vez de a ustedes", "coordinadora contactos emergencia"], ["esedia", "Lo que ven ese día", () => usa("mesas") ? "Su mesa, el programa y el álbum de fotos" : "El programa y el álbum de fotos", "album fotos google mesa programa invitado"]]],
    ["Para entregar", [["banquetera", "Hoja para la banquetera", () => usa("mesas") ? "Cuántos van, dietas y mesas" : "Cuántos van y sus dietas", "comida catering menu"], ["imprimir", "Para imprimir", () => cap(enLista([usa("invita") && "parte", ...(usa("mesas") ? ["tarjetas de puesto", "mesas"] : []), usa("minuto") && !(usa("invita") && usa("mesas")) && "minuto a minuto"].filter(Boolean))), "pdf imprenta tarjetas numeros plano parte"]]]]],
  ["plata", [["", [["costo", "Precios y gastos", () => hayCosto() ? "De dónde sale el total" : "Pon los precios y se calcula solo", "costo precio persona minimo gasto presupuesto"], ["proveedores", "Proveedores y pagos", () => provTxt(), "abono pago contrato rut sii banquetera fotografo saldo"]]]]],
  ["milista", []]
];
const NOMBRES = { panel: "Inicio", invitados: "Invitados", fiesta: "El día", plata: "Plata", milista: "Regalos", pagina: "Lo que ven tus invitados" };
const PADRE = { estilo: "pagina", historiaEd: "pagina", faq: "pagina" }; MENU.forEach(([t, gs]) => gs.forEach(([, l]) => l.forEach(([k]) => PADRE[k] = t)));
const raiz = k => PADRE[k] ? raiz(PADRE[k]) : k;
const filaM = (k, t, s) => `<button type="button" class="row" data-tab="${k}" style="min-height:56px"><span class="grow"><b>${t}</b><span class="muted">${s}</span></span>${GO}</button>`;
const menuHTML = tab => menuDe(tab).map(([t, l]) => `<div class="menu">${t ? `<h3>${t}</h3>` : ""}<div class="rows"${t ? ' style="margin-top:6px"' : ""}>${l.map(([k, n, s]) => filaM(k, n, s())).join("")}</div></div>`).join("");
/* buscar: cualquier pantalla por su nombre o por lo que hace, y cualquier invitado */
const PANT = () => [...MENU.flatMap(([t, gs]) => gs.flatMap(([, l]) => l.map(([k, n, , w]) => [k, n, w, NOMBRES[t]]))), ["estilo", "Color y letra", "diseño pagina tema", NOMBRES.pagina], ["historiaEd", "Su historia", "capitulos fotos como se conocieron", NOMBRES.pagina], ["faq", "Preguntas frecuentes", "estacionamiento niños dudas", NOMBRES.pagina], ["invitados", "Lista de invitados", "agregar pegar excel whatsapp grupo", "Invitados"], ["milista", "Lista de regalos", "aportes agradecer regalo casa", "Regalos"]].map(x => usa(x[0]) || SI[x[0]] && !SI[x[0]]() ? x : ["usar", x[1], x[2], "Está apagada. Se prende acá"]).filter(x => usa(x[0]));
function buscaHTML(q) {
  q = norma(q); if (!q) return ""; const ok = s => q.split(" ").every(p => norma(s).split(" ").some(x => x.startsWith(p)));
  const a = PANT().filter(x => ok(`${x[1]} ${x[2]}`)).slice(0, 6), b = TODOS().filter(g => ok(`${g.nombre} ${g.pareja}`)).slice(0, 6);
  return a.length + b.length ? `<div class="rows inset">${a.map(([k, n, , t]) => filaM(k, n, t)).join("")}${b.map(g => `<button type="button" class="row" data-inv="${g.id}" style="min-height:56px"><span class="grow"><b>${conQuien(g)}</b><span class="muted">${g.espera ? "En lista de espera" : RS[g.respuesta][0]}</span></span>${GO}</button>`).join("")}</div>` : `<p class="muted">No encontramos nada con eso.</p>`
}

/* ---------- el plan ---------- */
const LEGAL = "https://www.chileatiende.gob.cl/fichas/3373/1/pdf";
const tieneProv = c => PL().prov.some(p => p.c === c);
/* clave, días antes, qué, por qué, pantalla, cuándo queda listo solo */
const PASOS = () => [
  ["pres", 365, "Definir cuántos invitan y el presupuesto", "Con eso la app calcula los cupos y cuánto les queda.", "", () => !!(PL().inv && PL().pres)],
  ["lugar", 330, "Reservar el lugar", `Con su dirección sale en ${usa("invita") ? "la invitación" : "su página"} y en el mapa.`, "datos", () => !!(W.lugar && W.direccion)],
  ["lista", 330, "Armar la lista de invitados", "Se sube completa con una planilla de Excel.", "invitados", () => TODOS().length > 0],
  ["banq", 300, "Elegir la banquetera", "Anótenla con sus abonos y la app les recuerda cada pago.", "proveedores", () => tieneProv("comida")],
  ["foto", 270, "Elegir las fotos y el video", "", "proveedores", () => tieneProv("fotos")],
  ["dj", 270, "Elegir la música", "", "proveedores", () => tieneProv("musica")],
  ["reserva", 240, "Avisar que reserven la fecha", "Un mensaje corto, con un botón para el calendario.", "reserva", () => false],
  ["ropa", 210, "Ver el vestido y el traje", "Las pruebas toman tiempo.", "", () => false],
  ["regalos", 180, "Elegir los regalos", "De todos los precios, para que cada uno encuentre el suyo.", "milista", () => G.length > 0],
  ["historia", 150, "Escribir su historia", "Tres capítulos cortos para los invitados.", "historiaEd", () => caps().length > 0],
  ["parte", 120, "Elegir la invitación", "Un diseño y lo que dice.", "invita", () => !!W.diseno],
  ["tope", 120, "Poner la fecha tope", "Hasta cuándo confirman y qué les preguntan.", "confirmar", () => limiteOk()],
  ["horac", 120, "Pedir hora en el Registro Civil", "En su sitio, con ClaveÚnica, o en una oficina.", "", () => false],
  ["horario", 100, "Revisar el horario", "Viene con horas recomendadas. Es lo que ven los invitados.", "datos", () => W.horario.length > 0 && !horaTipo()],
  ["mandada", 75, usa("invita") ? "Mandar las invitaciones" : "Pedir que confirmen", "Por WhatsApp, a cada uno con su propio link.", "invitados", () => false],
  ["manif", 60, "Ir al Registro Civil con dos testigos", "A declarar que se quieren casar. Vale por 90 días.", "", () => false],
  ["menu", 45, "Probar el menú", "Con la banquetera.", "", () => false],
  ["quien", 25, "Cerrar quién va", "Recuérdenles a los que no responden.", "invitados", () => INV().length > 0 && !sinConfirmar().length],
  ["mesas", 20, "Armar las mesas", "La app los reparte por grupo y ustedes ajustan.", "mesas", () => INV().some(g => g.mesa > 0 && g.mesa !== NOV)],
  ["minuto", 15, "Armar el minuto a minuto", "Qué pasa a cada hora y quién responde.", "minuto", () => PL().minuto.length > 0],
  ["enc", 15, "Elegir al encargado del día", "Para que no los llamen a ustedes.", "encargado", () => !!PL().enc.n],
  ["hoja", 10, "Mandar la hoja a la banquetera", usa("mesas") ? "Cuántos van, dietas y mesas." : "Cuántos van y sus dietas.", "banquetera", () => false],
  ["djl", 10, "Mandar la lista al DJ", "Las votadas, las vetadas y los momentos clave.", "musica", () => false],
  ["conf", 14, "Confirmar a los proveedores", "Hay un mensaje listo para cada uno.", "proveedores", () => PL().prov.length > 0 && !sinConf().length],
  ["impr", 7, "Imprimir tarjetas y mesas", "", "imprimir", () => false],
  ...(W.parte.tipo === "Religiosa" ? [["inscr", -15, "Inscribir el matrimonio religioso", "Hay 15 días corridos después de la ceremonia.", "", () => false]] : []),
  ["gracias", -20, "Agradecer los regalos", "La app escribe cada mensaje según el regalo.", "milista", () => (D.aportes || []).length > 0 && D.aportes.every(a => a.agradecido)]
];
const MAS = {
  horac: `<p>Se pide en el sitio del Registro Civil, con ClaveÚnica, o en una de sus oficinas. Sirve para el matrimonio civil y para inscribir el religioso.</p>`,
  manif: `<p>Tienen que ir los dos, con dos testigos mayores de 18 años. Todos llevan su cédula de identidad vigente.</p><p>Desde que declaran los testigos hay 90 días para casarse. Si se pasan, hay que repetirlo.</p>`,
  inscr: `<p>El matrimonio religioso se inscribe en el Registro Civil dentro de los 15 días corridos siguientes. Sin eso no tiene efectos civiles.</p>`
};
/* si falta menos de un año, los plazos se acortan en proporción */
function TAREAS() {
  const p = PL(), k = Math.min(1, Math.max(.05, entre(p.ini, W.fecha) / 365));
  /* sin una función se van sus pasos; elegir a cada proveedor sigue, pero se marca a mano */
  return [...PASOS().filter(x => !p.no[x[0]] && (!x[4] || usa(x[4]) || x[4] === "proveedores")).map(([id, d, t, s, go, auto]) => { if (go && !usa(go)) { s = go = ""; auto = () => false } const a = auto(); return { id, t, s, go, a, ok: a || !!W.guia[id], f: p.f[id] || masDias(W.fecha, -Math.round(d > 0 ? d * k : d)) } }), ...p.tareas.map(x => ({ id: x.id, t: x.t, s: "", go: "", ok: !!x.ok, f: x.f, mia: 1 }))].sort((a, b) => a.f < b.f ? -1 : a.f > b.f ? 1 : 0)
}
const tareaRow = x => `<div class="row todo ${x.ok ? "done" : ""}"><button type="button" class="tick" data-o="listo" data-i="${x.id}" aria-pressed="${x.ok}" aria-label="Marcar ${esc(x.t)}">${CHECK}</button><button type="button" class="grow tarea" data-o="tarea" data-i="${x.id}"><b>${esc(x.t)}</b><span class="muted ${!x.ok && x.f < hoyISO() ? "rojo" : ""}">${x.ok ? "Listo" : cuando(x.f)}</span></button>${x.go && !x.ok ? `<button type="button" class="lnk" data-tab="${x.go}">Hacerlo</button>` : ""}</div>`;
const planForm = () => { const p = PL(); return `<div class="pair"><label class="f">Fecha${campoFecha(`id="pf" required`, W.fecha)}</label><label class="f">Lugar<input type="text" id="pc" value="${esc(W.lugar)}" placeholder="Casona o comuna" maxlength="120" autocomplete="off"></label></div><div class="pair"><label class="f">Invitados a la comida<input type="text" inputmode="numeric" id="pi" value="${p.inv || ""}" placeholder="Por ejemplo, 120" autocomplete="off"></label><label class="f">Adicionales a la fiesta<input type="text" inputmode="numeric" id="pd" value="${p.fiesta || ""}" placeholder="Por ejemplo, 40" autocomplete="off"></label></div><label class="f">Presupuesto, en pesos<input type="text" inputmode="numeric" class="plata" id="pp" value="${miles(p.pres)}" placeholder="Opcional" autocomplete="off"></label>` };
function planHTML() {
  const p = PL(), T = TAREAS(), pend = T.filter(x => !x.ok), hasta = masDias(hoyISO(), 30), ya = pend.filter(x => x.f <= hasta), luego = pend.filter(x => x.f > hasta), ok = T.filter(x => x.ok), no = Object.keys(p.no).length;
  const mes = {}; luego.forEach(x => (mes[x.f.slice(0, 7)] = mes[x.f.slice(0, 7)] || []).push(x)); const nm = m => cap(new Intl.DateTimeFormat("es-CL", { month: "long", year: "numeric", timeZone: "UTC" }).format(new Date(m + "-15T12:00:00Z")));
  return `<div class="col">${head("El plan", "Se marca solo a medida que avanzan. Toca un paso para cambiar su fecha.", 1)}
  ${lados(`<div class="prog"><div class="top"><b><span class="num">${ok.length}</span> de ${T.length} pasos listos</b><span class="muted">${faltan()}</span></div><span class="bar"><i style="width:${ok.length / T.length * 100}%"></i></span></div>
  <div><h3>Ahora</h3>${ya.length ? `<div class="rows" style="margin-top:6px">${ya.map(tareaRow).join("")}</div>` : `<p class="muted" style="margin-top:4px">Van al día. Lo que viene está abajo.</p>`}</div>
  <div>${Object.entries(mes).map(([m, l]) => `<details class="pliega" ${enPC() ? "open" : ""}><summary><b>${nm(m)}</b><span class="muted">${l.length === 1 ? "1 paso" : `${l.length} pasos`}</span></summary><div class="rows">${l.map(tareaRow).join("")}</div></details>`).join("")}
  ${ok.length ? `<details class="pliega"><summary><b>Listos</b><span class="muted">${ok.length}</span></summary><div class="rows">${ok.map(tareaRow).join("")}</div></details>` : ""}</div>`, `<div class="pair"><button type="button" class="btn sec" data-o="tareanueva">Agregar un paso</button><button type="button" class="btn sec" data-o="plandatos">Cambiar los datos</button></div>
  ${no ? `<button type="button" class="btn txt" data-o="tareasno">Mostrar ${no === 1 ? "1 paso que quitaron" : `${no} pasos que quitaron`}</button>` : ""}
  <p class="notice">Los plazos son una referencia y se acortan solos si falta menos de un año. Lo del Registro Civil es lo que informa <a href="${LEGAL}" target="_blank" rel="noopener">ChileAtiende</a>.</p>`, "angosto")}</div>`
}
function tareaSheet(id) {
  const x = TAREAS().find(y => y.id === id); if (!x) return; S.edit = { id };
  openSheet(`<div class="stack"><div><h2>${esc(x.t)}</h2>${x.s ? `<p class="muted">${x.s}</p>` : ""}</div>${MAS[id] ? `<div class="stack">${MAS[id]}<a class="lnk" href="${LEGAL}" target="_blank" rel="noopener">Ver el trámite en ChileAtiende</a></div>` : ""}
    ${x.go && !x.ok ? `<button type="button" class="btn pri" data-tab="${x.go}">Hacerlo ahora</button>` : ""}
    ${x.a ? `<p class="state">${CHECK}Se marcó solo</p>` : `<button type="button" class="btn ${x.go && !x.ok ? "sec" : "pri"}" data-o="listo" data-i="${id}">${x.ok ? "Todavía no está listo" : "Marcar como listo"}</button>`}
    <label class="f">Fecha${campoFecha(`id="tf" required`, x.f)}</label>
    <button type="button" class="btn txt" data-o="tareaquita">${x.mia ? "Borrar este paso" : "Esto no va con nosotros"}</button></div>`)
}

/* ---------- inicio ---------- */
function avisos() {
  const l = [], n = piden().length, hoy = hoyISO(), pg = pagosL().filter(x => !x.ok && x.f && x.f <= masDias(hoy, 7)), s = sugiere();
  /* después del matrimonio ya no hay cambios ni cupos que resolver */
  const ya = yaFue();
  if (n && !ya) l.push(["invitados", n === 1 ? "1 invitado pide un cambio" : `${n} invitados piden un cambio`, n === 1 ? "En lo que confirmó" : "En lo que confirmaron"]);
  pg.slice(0, 3).forEach(x => l.push(["proveedores", `${x.q || "Pago"} a ${x.p.n}`, `${clp(x.m)}. ${x.f < hoy ? `Venció el ${fcorta(x.f)}` : cuando(x.f)}`]));
  const d = entre(hoy, W.fecha), c = sinConf().length; if (c && d >= 0 && d <= 14) l.push(["proveedores", c === 1 ? `${PL().prov.find(p => !provOk(p)).n} no ha confirmado` : `Faltan ${c} proveedores por confirmar`, "El mensaje ya está escrito"]);
  if (s && !ya && usa("cupos")) l.push(["cupos", `Hay cupo para ${s.nombre}${s.mas_uno ? ` ${yo(s.pareja || "")} ${s.pareja || "su pareja"}` : ""}`, "Sigue en la lista de espera"]);
  return l
}
function inicioHTML() {
  const p = PL(), A = avisos(), sig = TAREAS().filter(x => !x.ok && (!yaFue() || x.f >= W.fecha)).slice(0, enPC() ? 6 : 3), n = cnt(), si = n.comida + n.fiesta, plan = usa("plan"), nuevo = plan && !p.inv && !p.pres && !p.lista;
  return `<div class="col"><div><h2>${novios()}</h2><p class="muted" style="margin-top:4px">${cap(fdate())}. ${faltan()}.</p></div>
  ${lados(`<div class="stack busca nopc"><input type="search" class="solo" id="busca" placeholder="Buscar una función o un invitado" aria-label="Buscar una función o un invitado" autocomplete="off"><div id="buscares"></div></div>
  ${nuevo ? `<div class="box stack"><div><h3>Arma tu plan en dos minutos</h3><p class="muted" style="margin-top:2px">Con esto la app ordena qué hacer cada mes. Lo que no sepas, déjalo en blanco.</p></div>${planForm()}<button type="button" class="btn pri" data-o="planarma">Armar mi plan</button></div>` : ""}
  ${A.length ? `<div><h3>Necesita una respuesta</h3><div class="rows" style="margin-top:6px">${A.map(([k, t, s]) => filaM(k, esc(t), esc(s))).join("")}</div></div>` : ""}
  ${nuevo || !plan ? "" : `<div><h3>Lo que sigue</h3><div class="rows" style="margin-top:6px">${sig.map(tareaRow).join("") || `<p class="muted">Todo listo.</p>`}</div></div>`}`, `${si || hayCosto() || total() ? `<div class="stats toca">${[["invitados", si, si === 1 ? "va" : "van"], ["plata", hayCosto() ? millon(cuentas().hoy) : "$0", "costo"], ["milista", millon(total()), "en regalos"]].filter(x => usa(x[0]) && (x[0] !== "plata" || usa("costo"))).map(([k, v, l]) => `<button type="button" class="stat" data-tab="${k}"><b class="num">${v}</b><span>${l}</span></button>`).join("")}</div>` : ""}
  <button type="button" class="solopc vista" data-as="guest" data-to="casa" aria-label="Ver la página como invitado">${muestraHTML()}<span>Ver la página como invitado</span></button>`, "angosto")}
  ${menuHTML("panel")}</div>`
}
const millon = n => n >= 1e6 ? `$${(n / 1e6).toLocaleString("es-CL", { maximumFractionDigits: 1 })} M` : clp(n);
const paginaHTML = () => `<div class="col">${head("Lo que ven tus invitados", "Su página, cuando abren el link.", 1)}${lados(`<div class="rows">${filaM("estilo", "Color y letra", `${COLORES.find(c => c[0] === document.body.dataset.color)[1]}, letra ${LETRAS.find(c => c[0] === document.body.dataset.letra)[1].toLowerCase()}`)}${usa("historiaEd") ? filaM("historiaEd", "Su historia", caps().length ? `${caps().length} de 3 capítulos escritos` : "Todavía sin escribir") : ""}${!usa("faq") ? "" : filaM("faq", "Preguntas frecuentes", (n => n ? n === 1 ? "1 respuesta" : `${n} respuestas` : "Para no contestar lo mismo cien veces")(FAQ().filter(x => x[0] && x[1]).length))}</div><button type="button" class="btn pri" data-as="guest" data-to="casa">Verla como invitado</button>`, muestraHTML("solopc"))}</div>`;
const fiestaHTML = () => `<div class="col">${head("El día", `${cap(fdate())}${W.lugar ? `, en ${esc(W.lugar)}` : ""}.`)}<div class="trio">${menuHTML("fiesta")}</div></div>`;

/* ---------- preguntas frecuentes ---------- */
const FAQ = () => W.faq || (W.faq = []), SUGQ = ["¿Hay estacionamiento?", "¿Puedo ir con niños?", "¿Hasta qué hora es la fiesta?", "¿Cómo se llega sin auto?", "¿Dónde me puedo quedar?", "¿Hay que llevar algo?"];
const faqHTML = () => `<div class="col">${head("Preguntas frecuentes", `Salen en El día, donde el invitado ve la fecha y el lugar. <span id="saved">${S.saved || "Cada cambio se guarda solo."}</span>`, 1)}
  ${FAQ().length ? `<div class="parejo">${FAQ().map(([q, a], i) => `<div class="box stack"><label class="f">Pregunta<input type="text" style="background:#fff" data-fq="${i}" value="${esc(q)}" maxlength="120"></label><label class="f">Respuesta<textarea style="background:#fff" data-fa="${i}" maxlength="500" placeholder="Mientras esté en blanco, no aparece">${esc(a)}</textarea></label><button type="button" class="btn txt" data-o="faqquita" data-i="${i}">Quitar</button></div>`).join("")}</div>` : ""}
  <div class="stack"><h3>Agregar</h3><div class="chips">${SUGQ.filter(q => !FAQ().some(x => x[0] === q)).map(q => `<button type="button" class="chip" data-o="faqsuma" data-i="${esc(q)}">${q}</button>`).join("")}<button type="button" class="chip" data-o="faqsuma" data-i="">Otra pregunta</button></div></div></div>`;
const faqGuest = () => { const l = (W.faq || []).filter(x => x[0] && x[1]); return l.length ? `<div><h3>Preguntas frecuentes</h3>${l.map(([q, a]) => `<details class="pliega"><summary><b>${esc(q)}</b></summary><p>${esc(a)}</p></details>`).join("")}</div>` : "" };

/* ---------- cupos y lista de espera ---------- */
const ESP = () => TODOS().filter(g => g.espera).sort((a, b) => a.espera - b.espera), LADO = () => [["a", `De ${W.a}`], ["b", `De ${W.b}`], ["c", "De los dos"]];
const pesa = g => g.respuesta === "no" ? 0 : g.respuesta === "si" ? 1 + g.acompanantes : 1 + +g.mas_uno, ladoDe = g => { const x = grupos().find(y => y.k === g.grupo); return x && x.l || "c" };
const aFiesta = () => INV().filter(esFiesta).reduce((s, g) => s + pesa(g), 0);
const usados = l => INV().filter(g => !esFiesta(g) && (!l || ladoDe(g) === l)).reduce((s, g) => s + pesa(g), 0);
const topeCupo = () => { const c = PL().cupos, t = (c.a || 0) + (c.b || 0) + (c.c || 0); return t || PL().inv || 0 };
/* a quién le toca: el primero de la lista que cabe */
const sugiere = () => { const t = topeCupo(), q = t - usados(); const f = PL().fiesta; return ESP().find(g => esFiesta(g) && f ? pesa(g) <= f - aFiesta() : t && q > 0 && (esFiesta(g) || pesa(g) <= q)) || null };
const cuposTxt = () => { const t = topeCupo(), q = t - usados(), e = ESP().length; return `${t ? q < 0 ? `Se pasaron por ${-q}` : q === 1 ? "Queda 1 cupo" : `Quedan ${q} cupos` : "Cuántos puede invitar cada lado"}${e ? `. ${e} en espera` : ""}` };
function cuposHTML() {
  const c = PL().cupos, hay = c.a || c.b || c.c, t = topeCupo(), s = sugiere(), E = ESP(), u = usados(), q = t - u;
  const fila = (k, n, x, m, sin) => { const r = m - x; return `<div class="cupo"><div class="plus"><span class="grow"><b>${esc(n)}</b><span class="muted ${m && r < 0 ? "rojo" : ""}">${sin ? `${pers(x)} en la lista` : r < 0 ? `${x} en la lista. Se pasaron por ${-r}` : `${x} en la lista. ${r === 0 ? "Está completo" : r === 1 ? "Queda 1" : `Quedan ${r}`}`}</span></span><label class="mini">Cupo<input type="text" inputmode="numeric" data-cu="${k}" value="${m || ""}" placeholder="0" aria-label="Cupo ${esc(n)}"></label></div>${m ? `<span class="bar"><i class="${r < 0 ? "pasa" : ""}" style="width:${Math.min(100, x / m * 100)}%"></i></span>` : ""}</div>` };
  return `<div class="col">${head("Cupos y lista de espera", "Cuántos puede invitar cada lado a la comida, contando a sus parejas.", 1)}
  ${lados(`<div class="stack">${LADO().map(([k, n]) => fila(k, n, usados(k), c[k] || 0, !hay)).join("")}
    <p class="muted" id="cupotot">${t ? `En total hay ${u} de ${t}. ${q < 0 ? `Se pasaron por ${-q}.` : q === 1 ? "Queda 1." : `Quedan ${q}.`}` : ""} Cada invitado cuenta para el lado de su grupo.</p>
    ${fila("f", "Adicionales a la fiesta", aFiesta(), PL().fiesta || 0, !PL().fiesta)}
    ${!hay ? `<button type="button" class="btn sec" data-o="cuporeparte">${PL().inv ? `Repartir los ${PL().inv} en partes iguales` : "Partir con lo que hay hoy en la lista"}</button>` : `<button type="button" class="lnk" data-tab="grupos">Ver de qué lado es cada grupo</button>`}</div>
  ${s ? `<div class="box stack"><div><h3>Hay cupo para ${esc(s.nombre)}</h3><p class="muted">${(n => n === 1 ? "Queda 1 puesto" : `Quedan ${n} puestos`)(esFiesta(s) && PL().fiesta ? PL().fiesta - aFiesta() : q)}${esFiesta(s) && PL().fiesta ? " para la fiesta" : ""} y ${s.mas_uno ? "ellos son 2" : "es 1 persona"}.</p></div><button type="button" class="btn pri" data-o="invitar" data-i="${s.id}">Pasar a la lista de invitados</button></div>` : ""}`, `<div><h3>Lista de espera</h3><p class="muted" style="margin-top:4px">No reciben nada hasta que los pasen a invitados. Si alguien no va, la app propone al siguiente.</p>${E.length ? `<div class="rows" style="margin-top:6px">${E.map((g, i) => `<div class="row gst"><b class="num muted">${i + 1}</b><button type="button" class="grow tarea" data-inv="${g.id}"><b>${conQuien(g)}${g.mas_uno && seats(g) < 2 ? yPareja(g) : ""}</b><span class="muted">${esc(grp(g)[0])}${aqueCorto(g) ? `. ${aqueCorto(g)}` : ""}</span></button>${i ? `<button type="button" class="lnk" data-o="sube" data-i="${g.id}">Subir</button>` : ""}</div>`).join("")}</div>` : ""}<button type="button" class="btn sec" data-o="nuevo" data-i="espera" style="margin-top:12px">Agregar a la lista de espera</button></div>`)}</div>`
}

/* ---------- proveedores y pagos ---------- */
const PC = { lugar: "Lugar", comida: "Comida", musica: "Música", fotos: "Fotos y video", deco: "Flores y decoración", ropa: "Vestuario", transporte: "Transporte", ceremonia: "Ceremonia", otro: "Otro" };
const REV = [["contrato", "Hay contrato firmado, con la fecha y lo que incluye"], ["rut", "El nombre y el RUT de la cuenta son los del contrato"], ["sii", "Buscamos su RUT en el SII y tiene inicio de actividades"], ["boleta", "Entrega boleta o factura por cada abono"], ["devol", "Está escrito qué pasa si falla o si cambia la fecha"], ["ref", "Hablamos con otra pareja que lo contrató"]];
const pagosL = () => (usa("proveedores") ? PL().prov : []).flatMap(p => (p.pagos || []).map(x => ({ ...x, p }))).sort((a, b) => (a.f || "9") < (b.f || "9") ? -1 : 1);
const sumaP = (l, ok) => l.filter(x => !!x.ok === ok).reduce((s, x) => s + (x.m || 0), 0);
const provTxt = () => { const x = pagosL().find(y => !y.ok && y.f); return x ? `Próximo: ${clp(x.m)} a ${esc(x.p.n)}, ${x.f < hoyISO() ? "vencido" : `el ${fcorta(x.f)}`}` : PL().prov.length ? "Sin pagos pendientes" : "Contratos, abonos y avisos de pago" };
const venceTxt = f => !f ? "Sin fecha" : f < hoyISO() ? `Venció el ${fcorta(f)}` : cuando(f).replace("Es hoy", "Vence hoy").replace("Es mañana", "Vence mañana").replace("En ", "Vence en ").replace("Hasta el", "Vence el");
const pagoRow = x => `<button type="button" class="row" data-o="prov" data-i="${x.p.id}" style="min-height:56px"><span class="grow"><b>${esc(x.p.n)}</b><span class="muted ${!x.ok && x.f && x.f <= masDias(hoyISO(), 7) ? "rojo" : ""}">${esc(x.q || "Pago")}. ${venceTxt(x.f)}</span></span><b class="num">${clp(x.m)}</b></button>`;
function proveedoresHTML() {
  const l = PL().prov, P = pagosL(), pend = P.filter(x => !x.ok);
  return `<div class="col">${head("Proveedores y pagos", "Lo ven solo ustedes.", 1)}
  ${l.length ? `<div class="kpis dos">${[[sumaP(P, false), "Por pagar"], [sumaP(P, true), "Ya pagado"]].map(([v, t]) => `<div><b class="num plata">${clp(v)}</b><span>${t}</span></div>`).join("")}</div>` : ""}
  ${lados(`${pend.length ? `<div><h3>Próximos pagos</h3><div class="rows" style="margin-top:6px">${pend.map(pagoRow).join("")}</div><button type="button" class="btn sec" data-o="pagosics" style="margin-top:12px">Avisarme en mi calendario</button><p class="muted" style="margin-top:8px">Guarda cada pago con un aviso 3 días antes. Si cambian una fecha, guárdenlo de nuevo.</p></div>` : ""}
  ${provConfHTML()}`, `<div>${l.length ? `<h3>Proveedores</h3><div class="rows" style="margin-top:6px">${l.map(p => { const n = (p.rev || []).length, s = sumaP(p.pagos || [], false); return `<button type="button" class="row" data-o="prov" data-i="${p.id}" style="min-height:56px"><span class="grow"><b>${esc(p.n)}</b><span class="muted">${PC[p.c]}. ${s ? `Falta pagar ${clp(s)}` : (p.pagos || []).length ? "Todo pagado" : "Sin pagos anotados"}</span></span><span class="state ${n === REV.length ? "" : "later"}">${n === REV.length ? CHECK + "Revisado" : `${n} de ${REV.length}`}</span></button>` }).join("")}</div>` : `<div class="empty"><p>Todavía no anotan a nadie.</p><p class="muted">Parte por el lugar o la banquetera. La app avisa cada pago y te ayuda a revisar antes de abonar.</p></div>`}</div>
  <button type="button" class="btn ${l.length ? "sec" : "pri"}" data-o="prov" data-i="">Agregar un proveedor</button>`, pend.length ? "" : "gira")}</div>`
}
function provSheet(id) { const p = PL().prov.find(x => x.id === id); S.prov = p ? JSON.parse(JSON.stringify({ rev: [], pagos: [], ...p })) : { id: "", n: "", c: "comida", f: "", rut: "", rev: [], pagos: [{ id: id8(), q: "Primer abono", m: 0, f: "", ok: false }] }; provPinta() }
function provPinta() {
  const p = S.prov, y = $("#sheet").classList.contains("on") ? $("#sheet").scrollTop : 0, n = p.rev.length;
  openSheet(`<div class="stack"><h2>${p.id ? esc(p.n) : "Agregar un proveedor"}</h2>
    <div class="pair"><label class="f">Nombre<input type="text" id="vn" value="${esc(p.n)}" maxlength="60" autocomplete="off"></label><label class="f">De qué<select id="vc">${Object.entries(PC).map(([k, t]) => `<option value="${k}" ${p.c === k ? "selected" : ""}>${t}</option>`).join("")}</select></label></div>
    <div class="pair"><label class="f">Teléfono<input type="text" inputmode="tel" id="vf" value="${p.f ? "+" + esc(p.f) : ""}" placeholder="Opcional" maxlength="20" autocomplete="off"></label><label class="f">RUT<input type="text" id="vr" value="${esc(p.rut)}" placeholder="Opcional" maxlength="14" autocomplete="off"></label></div>
    <div class="stack"><h3>Pagos</h3>${p.pagos.map((x, i) => `<div class="box stack pago"><div class="pair"><label class="f">Qué se paga<input type="text" data-pq="${i}" value="${esc(x.q)}" placeholder="Abono o saldo" maxlength="40"></label><label class="f">Monto<input type="text" inputmode="numeric" class="plata" data-pm="${i}" value="${miles(x.m)}" placeholder="0"></label></div><div class="pair"><label class="f">Vence${campoFecha(`data-pd="${i}"`, x.f)}</label><label class="check pagado"><input type="checkbox" data-pk="${i}" ${x.ok ? "checked" : ""}>Ya lo pagamos</label></div><button type="button" class="lnk" data-o="pagoquita" data-i="${i}">Quitar este pago</button></div>`).join("")}<button type="button" class="btn sec" data-o="pagosuma">Agregar un pago</button></div>
    <details class="pliega" ${S.revAb || p.pagos.some(x => !x.ok) && n < REV.length ? "open" : ""}><summary><b>Antes de abonar</b><span class="muted" id="revn">${n} de ${REV.length}</span></summary><div class="stack">${REV.map(([k, t]) => `<label class="check"><input type="checkbox" data-rv="${k}" ${p.rev.includes(k) ? "checked" : ""}><span>${t}${k === "sii" ? `. <a href="https://www.sii.cl/como_se_hace_para/situacion_trib_terceros.html" target="_blank" rel="noopener">Ver cómo</a>` : ""}</span></label>`).join("")}<p class="notice">Ayuda a decidir, pero no garantiza que el proveedor cumpla.</p></div></details>
    <button type="button" class="btn pri" data-o="provguarda">${p.id ? "Guardar cambios" : "Agregar proveedor"}</button>${p.id ? `<button type="button" class="btn txt" data-o="provquita">Quitar proveedor</button>` : ""}</div>`); $("#sheet").scrollTop = y
}
const provLee = () => { const p = S.prov; Object.assign(p, { n: $("#vn").value.trim(), c: $("#vc").value, rut: $("#vr").value.trim(), fx: $("#vf").value.trim() }); p.f = fonoDe(p.fx); $$("[data-pq]").forEach(e => p.pagos[+e.dataset.pq].q = e.value.trim()); $$("[data-pm]").forEach(e => p.pagos[+e.dataset.pm].m = plata(e.value)); $$("[data-pd]").forEach(e => p.pagos[+e.dataset.pd].f = e.value); $$("[data-pk]").forEach(e => p.pagos[+e.dataset.pk].ok = e.checked); p.rev = [...$$("[data-rv]:checked")].map(e => e.dataset.rv); return p };
function plataHTML() {
  const p = PL(), pend = pagosL().filter(x => !x.ok).slice(0, 3);
  return `<div class="col">${head("Plata", "Cambia con cada confirmación. Lo ven solo ustedes.")}${(usa("costo") ? lados : (a, b) => b)(`<div class="stack ancho">${costoRes(1)}</div>`, `${pend.length ? `<div><h3>Próximos pagos</h3><div class="rows" style="margin-top:6px">${pend.map(pagoRow).join("")}</div></div>` : ""}${menuHTML("plata")}`)}</div>`
}
/* cuánto queda del presupuesto, con lo que ya confirmaron y si van todos */
function presRes() { const p = PL().pres; if (!p || !hayCosto()) return ""; const x = cuentas(), q = p - x.hoy, t = p - x.todos; return `<p class="${q < 0 || t < 0 ? "aviso" : "muted"}">${q < 0 ? `Ya se pasaron del presupuesto de ${clp(p)} por ${clp(-q)}.` : t < 0 ? `Quedan ${clp(q)} del presupuesto, pero si van todos se pasan por ${clp(-t)}.` : `Quedan ${clp(q)} del presupuesto de ${clp(p)}.`}</p>` }

/* ---------- calendario ---------- */
const icsE = s => String(s).replace(/([,;\\])/g, "\\$1").replace(/\n/g, "\\n");
function bajaIcs(evs, nombre) {
  const L = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Lista de novios//ES", ...evs.flatMap(e => ["BEGIN:VEVENT", "UID:" + e.id + "@lista-de-novios", "DTSTAMP:" + new Date().toISOString().replace(/[-:]|\.\d+/g, ""), `DTSTART;VALUE=DATE:${e.f.replace(/-/g, "")}`, `DTEND;VALUE=DATE:${masDias(e.f, 1).replace(/-/g, "")}`, "SUMMARY:" + icsE(e.t), e.d ? "DESCRIPTION:" + icsE(e.d) : "", e.l ? "LOCATION:" + icsE(e.l) : "", ...(e.av ? ["BEGIN:VALARM", "ACTION:DISPLAY", "DESCRIPTION:" + icsE(e.t), `TRIGGER:-P${e.av}D`, "END:VALARM"] : []), "END:VEVENT"]), "END:VCALENDAR"].filter(Boolean);
  const a = document.createElement("a"); a.href = URL.createObjectURL(new Blob([L.join("\r\n")], { type: "text/calendar" })); a.download = nombre; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000)
}

/* ---------- reserva la fecha ---------- */
const linkRes = () => location.origin + location.pathname + "#/r/" + S.slug;
const msjReserva = () => `¡Nos casamos! Es el ${fdate()}${W.lugar ? `, en ${W.lugar}` : ""}. Reserva la fecha: la invitación llega más adelante.\n\nGuárdala en tu calendario acá: ${linkRes()}\n\n${W.a} ${yo(W.b)} ${W.b}`;
const reservaCard = w => { const [sem, num, , mes, , an] = fdate(w).split(" "); return `<p class="sem">${cap(sem)}</p><p class="n">${num}</p><p class="mes">de ${mes}, ${an}</p><p class="nov">${esc(w.a)} ${yo(w.b)} ${esc(w.b)}</p>` };
const reservaHTML = () => `<div class="col">${head("Reserva la fecha", "Un aviso corto, antes de la invitación. El que lo abre guarda la fecha en su calendario.", 1)}${lados(`<div class="muestra resv">${reservaCard(W)}</div>`, `
  <label class="f">Mensaje<textarea id="resmsj" class="alta">${esc(msjReserva())}</textarea></label><div class="stack"><button type="button" class="btn pri" data-o="reswsp">Mandarlo por WhatsApp</button><button type="button" class="btn sec" data-o="resver">Ver lo que reciben</button></div><p class="notice">Sirve el mismo mensaje para todos. No le pregunta a nadie si va: eso viene con la invitación.</p>`)}</div>`;
/* la página que abre el invitado con ese link */
const resVista = () => `<div class="dia"><section class="franja resv">${reservaCard(W)}</section><div class="col"><h3>Reserva la fecha</h3><p>La invitación te llega más adelante. Por ahora, guárdala en tu calendario.</p><button type="button" class="btn pri" data-o="rescal">Guardar en mi calendario</button><button type="button" class="btn sec" data-o="resgoo">Usar Google Calendar</button></div></div>`;

/* ---------- capitanes de mesa ---------- */
const capDe = m => enMesa(m.id).find(g => g.capitan && g.capitan.m === m.id), mesasCon = () => otras().filter(m => enMesa(m.id).some(g => g.respuesta === "si"));
const capTxt = () => { if (!INV().some(g => g.mesa && g.mesa !== NOV)) return "Primero arma las mesas"; const l = mesasCon(), n = l.filter(m => (c => c && c.capitan.e === "si")(capDe(m))).length; return n ? `${n} de ${l.length} aceptaron` : "Alguien que anime cada mesa" };
const ESTC = { pide: ["Falta que acepte", "later"], si: ["Aceptó", ""], no: ["No puede", "no"] };
function capitanesHTML() {
  const l = INV().some(g => g.mesa) ? mesasCon() : [];
  return `<div class="col">${head("Capitanes de mesa", "Uno por mesa, para que la gente se conozca. Acepta desde su invitación y recibe tres juegos.", 1)}
  ${l.length ? `<div class="stack fichas">${l.map(m => { const c = capDe(m); return `<div class="cupo stack"><div class="plus"><span class="grow"><b>${esc(nombreMesa(m))}</b><span class="muted">${pers(ocupa(m))}</span></span>${c ? `<span class="state ${ESTC[c.capitan.e][1]}">${ESTC[c.capitan.e][0]}</span>` : ""}</div><select class="solo" data-cap="${m.id}" aria-label="Capitán de ${esc(nombreMesa(m))}"><option value="">Sin capitán</option>${enMesa(m.id).filter(g => g.respuesta === "si").map(g => `<option value="${g.id}" ${c === g ? "selected" : ""}>${conQuien(g)}</option>`).join("")}</select>${c && c.capitan.e === "pide" ? `<button type="button" class="btn sec" data-o="capwsp" data-i="${c.id}">Pedírselo a ${esc(c.nombre)} por WhatsApp</button>` : ""}</div>` }).join("")}</div>`
      : `<div class="empty"><p>Primero van las mesas.</p><p class="muted">Cuando estén armadas, acá eliges un capitán para cada una.</p><button type="button" class="btn pri" data-tab="mesas" style="margin-top:14px">Armar las mesas</button></div>`}</div>`
}
const JUEGOS = [["Dos verdades y una mentira", "Cada uno cuenta tres cosas de los novios o de sí mismo y la mesa adivina cuál es falsa."], ["Cómo los conociste", "En una frase, cada uno dice de dónde conoce a los novios. Gana la historia más antigua."], ["El brindis de la mesa", "Entre todos arman un brindis de tres frases. El capitán lo dice cuando llegue la torta."]];
function capGuest(y) {
  const c = y && y.capitan; if (!c || c.e === "no") return ""; const con = c.con.length ? `<p class="muted">Van contigo: ${punto(c.con.map(esc).join(", "))}</p>` : "";
  return c.e === "pide" ? `<div class="box stack"><div><h3>¿Serías capitán de tu mesa?</h3><p style="margin-top:4px">${novios()} te eligieron para ${esc(c.n)}. La idea es que nadie quede callado: recibes tres juegos fáciles.</p>${con}</div><div class="pair"><button type="button" class="btn pri" data-o="capacepta" data-i="1">Acepto</button><button type="button" class="btn sec" data-o="capacepta" data-i="">Prefiero no</button></div></div>`
    : `<div class="stack"><div><h3>Eres capitán de ${esc(c.n)}</h3>${con}</div><div>${JUEGOS.map(([t, x]) => `<details class="pliega"><summary><b>${t}</b></summary><p>${x}</p></details>`).join("")}</div></div>`
}

/* ---------- música, para los novios ---------- */
const MOM = { entrada: "Entrada a la ceremonia", salida: "Salida de la ceremonia", fiesta: "Entrada a la fiesta", baile: "Primer baile", torta: "Torta", ramo: "Lanzar el ramo", final: "Última canción" };
const masVotadas = () => D.canciones.slice().sort((a, b) => b.votos - a.votos).filter(c => !PL().veta.some(v => norma(c.titulo) === norma(v)));
const djHTML = () => `<div class="stack"><div><h3>Momentos clave</h3><p class="muted">La canción de cada uno. Los que dejes en blanco no salen en la lista.</p></div>${Object.entries(MOM).map(([k, t]) => `<label class="f">${t}<input type="text" data-mom="${k}" value="${esc(PL().mom[k])}" placeholder="Canción y artista" maxlength="100" autocomplete="off"></label>`).join("")}</div>
  <div class="stack"><div><h3>Las que no</h3><p class="muted">Aunque las pidan. Los invitados no ven esto.</p></div>${PL().veta.length ? `<div class="chips">${PL().veta.map((v, i) => `<button type="button" class="chip" data-o="vetaquita" data-i="${i}" aria-label="Quitar ${esc(v)}">${esc(v)} ×</button>`).join("")}</div>` : ""}<div class="addsong"><label class="f">Canción o estilo<input type="text" id="veta" maxlength="80" autocomplete="off"></label><button type="button" class="btn sec" data-o="vetasuma">Vetar</button></div></div>`;
const djTexto = () => { const m = Object.entries(MOM).filter(([k]) => PL().mom[k]), v = masVotadas().slice(0, 40); return [`*Música del matrimonio de ${W.a} ${yo(W.b)} ${W.b}*`, cap(fdate()), m.length ? "\n*Momentos clave*\n" + m.map(([k, t]) => `${t}: ${PL().mom[k]}`).join("\n") : "", v.length ? "\n*Lo que piden los invitados*\n" + v.map((c, i) => `${i + 1}. ${c.titulo}${c.artista ? `, ${c.artista}` : ""} (${c.votos})`).join("\n") : "", PL().veta.length ? "\n*Estas no, aunque las pidan*\n" + PL().veta.join("\n") : ""].filter(Boolean).join("\n") };

/* ---------- las horas recomendadas ---------- */
/* las habituales en Chile (supuesto: no hay una fuente oficial). Un matrimonio nuevo parte con las de tarde, también en mat_crear */
const HORAS = { tarde: ["De tarde", [["18:00", "Ceremonia"], ["19:30", "Cóctel"], ["21:30", "Comida"], ["23:30", "Fiesta"]]], dia: ["De día", [["12:00", "Ceremonia"], ["13:30", "Cóctel"], ["15:00", "Almuerzo"], ["17:30", "Fiesta"]]] };
const horaTipo = () => Object.keys(HORAS).find(k => JSON.stringify(HORAS[k][1]) === JSON.stringify(W.horario)) || "", horasPorVer = () => !!horaTipo() && !W.guia.horario;
/* mientras no las cambien, se elige entre de tarde y de día. Después no se ofrecen, para no pisar lo que ya escribieron */
const horarioTop = () => { const t = horaTipo(); return t || !W.horario.length ? `<div class="chips">${Object.entries(HORAS).map(([k, [n]]) => `<button type="button" class="chip" data-o="horas" data-i="${k}" aria-pressed="${t === k}">${n}</button>`).join("")}</div>${t ? `<p class="muted">Son horas recomendadas. Cámbienlas por las suyas. ${W.guia.horario ? "" : `<button type="button" class="lnk" data-o="horasok">Así están bien</button>`}</p>` : ""}` : "" };
/* lo que pasa detrás, contado en minutos desde la ceremonia, el cóctel, la comida o la fiesta */
const DETRAS = [["ceremonia", -300, "Peinado y maquillaje", "novios"], ["ceremonia", -240, "Llegan las flores y la decoración", "deco"], ["ceremonia", -180, "Llega la banquetera a montar", "comida"], ["ceremonia", -120, "Fotos de los preparativos", "fotos"], ["ceremonia", -90, "Prueba de sonido", "musica"], ["ceremonia", -30, "Empiezan a llegar los invitados", "otro"],
  ["coctel", 15, "Fotos de los novios con la familia", "fotos"], ["comida", -15, "Pasar a los invitados a sus mesas", "comida"], ["comida", 60, "Brindis y palabras", "novios"], ["fiesta", -15, "Primer baile de los novios", "musica"], ["fiesta", 60, "Torta", "comida"], ["fiesta", 90, "Lanzamiento del ramo", "novios"], ["fiesta", 180, "Algo para comer de madrugada", "comida"], ["fiesta", 270, "Última canción", "musica"]];
const TRAMO = { coctel: /c[oó]ctel|recepci[oó]n/i, comida: /comida|cena|almuerzo/i }; /* la ceremonia y la fiesta usan CEREMONIA y FIESTA de app.js */

/* ---------- minuto a minuto ---------- */
const MC = { ...PC, novios: "Novios" }; delete MC.ropa;
const hOrden = h => { const [a, b] = (h || "99:99").split(":").map(Number); return (a < 6 ? a + 24 : a) * 60 + b }, minL = () => PL().minuto.slice().sort((a, b) => hOrden(a.h) - hOrden(b.h)); /* la madrugada va al final */
const porHora = l => { const o = []; l.forEach(x => { const u = o[o.length - 1]; u && u[0] === x.h ? u[1].push(x) : o.push([x.h, [x]]) }); return o };
const minBody = (l, edita) => `<div class="mins">${porHora(l).map(([h, x]) => `<div class="mh"><b class="num">${esc(h) || "Sin hora"}</b><div>${x.map(m => `<${edita ? `button type="button" data-o="min" data-i="${m.id}"` : "div"} class="mi"><b>${esc(m.t)}</b><span class="muted">${[MC[m.c] || "Otro", esc(m.q)].filter(Boolean).join(". ")}</span>${!edita && m.f ? contactoBt(m.f) : ""}</${edita ? "button" : "div"}>`).join("")}</div></div>`).join("")}</div>`;
const contactoBt = f => `<span class="cbt"><a href="tel:+${esc(f)}">Llamar</a><a href="https://wa.me/${esc(f)}" target="_blank" rel="noopener">WhatsApp</a></span>`;
function minutoHTML() {
  const l = minL(), cs = Object.keys(MC).filter(k => l.some(x => x.c === k)), c = cs.includes(S.mc) ? S.mc : "", v = l.filter(x => !c || x.c === c);
  return `<div class="col">${head("Minuto a minuto", "Qué pasa a cada hora y quién responde. A la misma hora pueden ir varias cosas.", 1)}
  ${l.length ? `<div class="chips">${["", ...cs].map(k => `<button type="button" class="chip" data-o="mincat" data-i="${k}" aria-pressed="${c === k}">${k ? MC[k] : "Todo"}</button>`).join("")}</div>${minBody(v, 1)}
  <div class="stack"><button type="button" class="btn pri" data-o="min" data-i="">Agregar un momento</button><button type="button" class="btn sec" data-o="minwsp">${c ? `Mandar solo lo de ${MC[c].toLowerCase()}` : "Mandarlo completo por WhatsApp"}</button></div>`
      : `<div class="empty"><p>Todavía está en blanco.</p><p class="muted">Partan con uno recomendado: su horario más lo que pasa detrás, como la llegada de las flores, las fotos y la torta. Después lo cambian a su gusto.</p></div><div class="stack">${W.horario.some(h => h[0]) ? `<button type="button" class="btn pri" data-o="minparte">Partir con el recomendado</button>` : ""}<button type="button" class="btn ${W.horario.some(h => h[0]) ? "sec" : "pri"}" data-o="min" data-i="">Agregar un momento</button></div>`}</div>`
}
function minSheet(id) {
  const x = PL().minuto.find(m => m.id === id) || { h: "", t: "", c: S.mc || "comida", q: "", f: "" }, gente = [...new Map([...PL().prov.map(p => [p.n, p.f]), ...PL().minuto.map(m => [m.q, m.f])].filter(p => p[0])).keys()]; S.edit = { id };
  openSheet(`<div class="stack"><h2>${id ? "Editar momento" : "Agregar un momento"}</h2><label class="f">Qué pasa<input type="text" id="mt" value="${esc(x.t)}" placeholder="Por ejemplo, llegan las flores" maxlength="100" autocomplete="off"></label><div class="pair"><label class="f">Hora${campoHora(`id="mh"`, x.h)}</label><label class="f">Categoría<select id="mc">${Object.entries(MC).map(([k, t]) => `<option value="${k}" ${x.c === k ? "selected" : ""}>${t}</option>`).join("")}</select></label></div>
    <label class="f">Quién responde<input type="text" id="mq" list="mgente" value="${esc(x.q)}" placeholder="Una persona o un proveedor" maxlength="60" autocomplete="off"></label><datalist id="mgente">${gente.map(g => `<option value="${esc(g)}">`).join("")}</datalist><label class="f">Su teléfono<input type="text" inputmode="tel" id="mf" value="${x.f ? "+" + esc(x.f) : ""}" placeholder="Opcional" maxlength="20" autocomplete="off"></label>
    <button type="button" class="btn pri" data-o="minguarda">${id ? "Guardar cambios" : "Agregar"}</button>${id ? `<button type="button" class="btn txt" data-o="minquita">Quitar</button>` : ""}</div>`)
}
const minTexto = c => [`*${c ? MC[c] : "Minuto a minuto"}, matrimonio de ${W.a} ${yo(W.b)} ${W.b}*`, `${cap(fdate())}${W.lugar ? `, ${W.lugar}` : ""}`, "", ...minL().filter(x => !c || x.c === c).map(x => `${x.h || "Sin hora"} ${x.t}${x.q ? ` (${x.q}${x.f ? `, +${x.f}` : ""})` : ""}`), PL().enc.n ? `\nAnte cualquier duda, ${PL().enc.n}${PL().enc.f ? `: +${PL().enc.f}` : ""}` : ""].filter((x, i) => x || i === 2).join("\n");

/* ---------- encargado del día ---------- */
const linkEnc = () => `${location.origin}${location.pathname}#/e/${S.slug}/${PL().enc.k}`;
const contactosDe = (prov, min) => { const m = new Map(); prov.forEach(p => m.set(norma(p.n), p)); min.filter(x => x.q && x.f && !m.has(norma(x.q))).forEach(x => m.set(norma(x.q), { n: x.q, c: x.c, f: x.f })); return [...m.values()] };
const contactosHTML = l => `<div class="rows">${l.map(x => `<div class="row" style="min-height:56px"><span class="grow"><b>${esc(x.n)}</b><span class="muted">${MC[x.c] || PC[x.c] || ""}</span></span>${contactoBt(x.f)}</div>`).join("")}</div>`;
function encargadoHTML() {
  const e = PL().enc, m = usa("minuto"), pv = usa("proveedores") ? PL().prov : [], l = contactosDe(pv.filter(p => p.f), m ? PL().minuto : []), sin = pv.filter(p => !p.f).length;
  return `<div class="col">${head("Encargado del día", "Una persona de confianza a la que llaman los proveedores en vez de a ustedes.", 1)}
  ${lados(`<div class="pair"><label class="f">Quién es<input type="text" data-en="n" value="${esc(e.n)}" placeholder="Por ejemplo, una hermana" maxlength="60" autocomplete="off"></label><label class="f">Su teléfono<input type="text" inputmode="tel" data-en="f" value="${e.f ? "+" + esc(e.f) : ""}" placeholder="Opcional" maxlength="20" autocomplete="off"></label></div>
  <div class="stack"><button type="button" class="btn pri" data-o="encwsp">Mandarle su link por WhatsApp</button><button type="button" class="btn sec" data-o="encver">Ver lo que ve</button><p class="muted">Ve ${m ? "el minuto a minuto y " : ""}los contactos. No ve la plata ni la lista de invitados.</p></div>`, `<div><h3>Contactos que recibe</h3>${l.length ? contactosHTML(l) : `<p class="muted" style="margin-top:4px">Aparecen los proveedores y responsables que tengan teléfono.</p>`}${sin ? `<p class="muted" style="margin-top:8px">${sin === 1 ? "1 proveedor no tiene" : `${sin} proveedores no tienen`} teléfono. <button type="button" class="lnk" data-tab="proveedores">Completarlo</button></p>` : ""}</div>`)}</div>`
}
const encVista = () => { const e = S.enc, hoy = W.fecha === hoyISO(); return `<div class="col"><div><h2>${e.nombre ? `Hola, ${esc(e.nombre)}` : "Encargado del día"}</h2><p style="margin-top:4px">${hoy ? "Hoy es" : "Eres la persona a cargo en"} el matrimonio de ${novios()}. ${hoy ? "" : `${cap(fdate())}.`}</p><p class="muted">${esc([W.lugar, W.direccion].filter(Boolean).join(", "))}</p></div>
  ${W.lugar || W.direccion ? `<button type="button" class="btn sec" id="mapa">Cómo llegar</button>` : ""}${!e.minuto ? "" : `<div><h3>Minuto a minuto</h3>${e.minuto.length ? minBody(e.minuto.slice().sort((a, b) => hOrden(a.h) - hOrden(b.h))) : `<p class="muted">Los novios todavía no lo arman.</p>`}</div>`}${(l => l.length ? `<div><h3>Contactos</h3>${contactosHTML(l)}</div>` : "")(contactosDe(e.contactos, e.minuto || []))}</div>` };

/* ---------- regalo grupal ---------- */
const colLibres = () => G.filter(g => g.multi && !isDone(g)), linkCol = id => linkInv() + "/g/" + id;
const colCaja = () => { if (!colLibres().length) return ""; const m = (MIS[S.slug] || {}).col || []; return `<div class="box stack"><div><h3>¿Regalan entre varios?</h3><p class="muted" style="margin-top:2px">Arma un regalo grupal y comparte el link. Cada uno pone su parte y ven cuánto falta.</p></div>${m.length ? `<div class="rows">${m.map(c => `<button type="button" class="row" data-o="colabre" data-i="${c.id}" style="min-height:48px"><span class="grow"><b>${esc(c.nombre)}</b></span>${GO}</button>`).join("")}</div>` : ""}<button type="button" class="btn sec" data-o="colnueva" data-i="">Armar un regalo grupal</button></div>` };
function colSheet(gid) {
  openSheet(`<div class="stack"><div><h2>Armar un regalo grupal</h2><p class="muted">Tú lo creas y el resto entra con el link. Nadie junta la plata: cada uno pone su parte.</p></div><label class="f">Nombre del grupo<input type="text" id="cgn" placeholder="Por ejemplo, los del colegio" maxlength="60" autocomplete="off"></label><label class="f">Tu nombre<input type="text" id="cgq" value="${esc(S.name || (D.yo || {}).nombre)}" maxlength="60" autocomplete="name"></label>
    <label class="f">Qué quieren regalar<select id="cgg">${colLibres().sort((a, b) => (a.price - a.got) - (b.price - b.got)).map(g => `<option value="${g.id}" ${g.id === gid ? "selected" : ""}>${esc(g.name)}, faltan ${clp(g.price - g.got)}</option>`).join("")}</select></label><button type="button" class="btn pri" data-o="colcrea">Armar el grupo</button></div>`)
}
async function colAbre(id) { S.colD = await call("mat_colecta_ver", { p_slug: S.slug, p_id: id }); const me = MIS[S.slug]; me.col = [{ id, nombre: S.colD.nombre }, ...(me.col || []).filter(c => c.id !== id)].slice(0, 8); saveMis(); closeSheet(); S.tab = "grupo"; render() }
function grupoHTML() {
  const c = S.colD, g = byId(c.regalo_id); if (!g) return `<div class="col"><div class="empty"><p>Ese regalo ya no está en la lista.</p><button type="button" class="btn pri" data-tab="lista" style="margin-top:14px">Ver los regalos</button></div></div>`; const falta = g.price - g.got;
  return `<div class="col"><button type="button" class="lnk bk" data-tab="lista">${BACK}Regalos</button><div><h2>${esc(c.nombre)}</h2><p style="margin-top:6px">${c.quien ? `${esc(c.quien)} armó este regalo grupal.` : "Regalo grupal."} Van por: ${esc(g.name)}.</p></div>
  ${g.at ? `<div class="shot" style="${foto(g, 1)}"></div>` : ""}<div><p class="num" style="margin-bottom:8px"><b>${falta > 0 ? `Faltan ${clp(falta)}` : "Ya está completo"}</b> <span class="muted">de ${clp(g.price)}</span></p><span class="bar" style="height:6px"><i style="width:${pct(g) * 100}%"></i></span></div>
  <p>${c.total ? `El grupo lleva ${clp(c.total)}${c.n > 1 ? `, en ${c.n} aportes` : ""}.` : "Todavía nadie del grupo pone su parte."}</p>
  <div class="stack">${falta > 0 ? `<button type="button" class="btn pri" data-o="colpone">Poner mi parte</button>` : ""}<button type="button" class="btn sec" data-o="colmanda">Compartir el link con el grupo</button></div></div>`
}

/* ---------- agradecer según el regalo ---------- */
const GRA = { viaje: "Tu regalo se viene con nosotros a la luna de miel: vamos a brindar por ti allá.", parrilla: "El primer asado va a tu nombre, así que anda guardando la fecha.", sofa: "Ya tenemos dónde echarnos a ver películas, y siempre va a haber un lado para ti.", cama: "Vamos a dormir pensando en lo generoso que fuiste.", comedor: "Tienes un puesto fijo en nuestra mesa.", vajilla: "La estrenamos contigo, con comida rica.", refrigerador: "Siempre va a haber algo frío esperándote.", horno: "El primer queque es para ti.", tetera: "Te esperamos a tomar once.", batidora: "Prometemos un kuchen para la próxima visita.", tocadiscos: "Elige el primer disco: va por ti.", fogon: "Te esperamos para la primera noche alrededor del fuego.", hamaca: "Ya sabemos dónde va a ser la siesta del domingo.", reposeras: "Una de las dos es tuya cuando nos visites.", mesapatio: "El primer almuerzo afuera es contigo.", quitasol: "Sombra asegurada para cuando vengas.", planta: "Prometemos regarla y mandarte fotos.", sofacama: "Ya tienes dónde quedarte cuando quieras.", cama2: "La pieza de invitados te espera.", tele: "Quedas invitado a ver el próximo partido.", escritorio: "Las mejores ideas van a salir de ahí." };
const graTxt = (a, v = 0) => { const g = G.find(x => x.id === a.regalo_id), esp = g && GRA[g.key || g.room], q = a.nombre ? `${a.nombre}, muchas gracias` : "Muchas gracias", f = `${W.a} ${yo(W.b)} ${W.b}`, r = a.regalo.toLowerCase(); const l = [esp && `${q} por tu regalo. ${esp}\n\nUn abrazo,\n${f}`, `${q} por acompañarnos y por el regalo${FUERA[g && g.room] ? "" : " para nuestra casa"} (${r}). Nos emocionó mucho.\n\nUn abrazo,\n${f}`, `¡${q}! ${FUERA[g && g.room] ? `Nos encantó tu regalo: ${r}` : `Con tu regalo la casa ya tiene algo tuyo: ${r}`}. Nos vemos pronto.\n\n${f}`].filter(Boolean); return l[v % l.length] };
const fonoPor = n => { const k = norma(n || ""), g = k && TODOS().find(x => x.fono && norma(x.nombre) === k); return g ? g.fono : "" };
function graSheet(a) { S.edit = { id: a.id, v: 0 }; openSheet(`<div class="stack"><div><p class="muted">${clp(a.monto)} · ${esc(a.regalo)}</p><h2>Agradecer a ${esc(a.nombre) || "quien aportó"}</h2></div><label class="f">Mensaje<textarea id="tmsg" class="alta">${esc(graTxt(a))}</textarea></label><button type="button" class="btn pri" id="wsp">Mandarlo por WhatsApp</button><button type="button" class="btn sec" data-o="graotro">Otro texto</button><p class="notice">${fonoPor(a.nombre) ? "Se abre su chat directo." : "Eliges a quién mandarlo en WhatsApp."} Después queda marcado como agradecido.</p></div>`) }

/* ---------- para imprimir ---------- */
/* arma las hojas fuera de la pantalla, abre la ventana de imprimir (ahí se guarda en PDF) y las saca */
async function imprime(html, page, titulo) {
  let el = $("#papel"); if (el) el.remove(); el = document.createElement("div"); el.id = "papel"; el.innerHTML = `<style>@page{${page}}</style>${html}`; document.body.append(el); await document.fonts.ready;
  await Promise.all([...new Set([...el.querySelectorAll("*")].map(x => { const e = getComputedStyle(x); return (`${e.backgroundImage} ${e.maskImage || e.webkitMaskImage}`.match(/url\("([^"]+)"\)/) || [])[1] }).filter(Boolean))].map(u => { const i = new Image(); i.src = u; return i.decode().catch(() => { }) }));
  ajustaPartes(); const t = document.title; document.title = titulo; document.body.classList.add("imprime"); const fin = () => { document.body.classList.remove("imprime"); document.title = t; el.remove(); removeEventListener("afterprint", fin) }; addEventListener("afterprint", fin); print()
}
const sentados = () => MS().lista.flatMap(m => [...(m.nov ? [[W.a, m], [W.b, m]] : []), ...enMesa(m.id).flatMap(g => [[g.nombre, m], ...(seats(g) > 1 ? [[g.pareja || `Pareja de ${g.nombre}`, m]] : [])])]);
const deA = (l, n) => Array.from({ length: Math.ceil(l.length / n) }, (_, i) => l.slice(i * n, i * n + n));
const IMP = {
  tarjetas: () => imprime(deA(sentados(), 10).map(p => `<section class="h tarj">${p.map(([n, m]) => `<div><b>${esc(n)}</b><span>${esc(nombreMesa(m))}</span></div>`).join("")}</section>`).join(""), "size:A4;margin:0", "Tarjetas de puesto"),
  numeros: () => imprime(deA(MS().lista, 2).map(p => `<section class="h nums">${p.map(m => `<div>${m.nov ? `<b class="nv">Novios</b>` : `<b>${otras().indexOf(m) + 1}</b>${m.n ? `<span>${esc(m.n)}</span>` : ""}`}</div>`).join("")}</section>`).join(""), "size:A4;margin:0", "Números de mesa"),
  entrada: () => { const l = sentados().sort((a, b) => a[0].localeCompare(b[0], "es")); imprime(deA(l, 99).map((p, i) => `<section class="h busq"><h1>${i ? "" : "Busca tu mesa"}</h1><div>${p.map(([n, m]) => `<p><span>${esc(n)}</span><b>${m.nov ? "Novios" : otras().indexOf(m) + 1}</b></p>`).join("")}</div></section>`).join(""), "size:A4;margin:0", "Busca tu mesa") },
  minuto: () => imprime(`<section class="mim"><h1>Minuto a minuto</h1><p>${novios()}. ${cap(fdate())}.${W.lugar ? ` ${esc(W.lugar)}.` : ""}</p><table>${minL().map(x => `<tr><td><b>${esc(x.h)}</b></td><td>${esc(x.t)}</td><td>${MC[x.c] || ""}</td><td>${esc(x.q)}${x.f ? `<br>+${esc(x.f)}` : ""}</td></tr>`).join("")}</table></section>`, "size:A4;margin:16mm", "Minuto a minuto")
};
function imprimirHTML() {
  const m = INV().some(g => g.mesa && g.mesa !== NOV), r = (k, t, s) => `<button type="button" class="row" data-o="imp" data-i="${k}" style="min-height:56px"><span class="grow"><b>${t}</b><span class="muted">${s}</span></span>${GO}</button>`, sin = personas(sinMesa());
  return `<div class="col">${head("Para imprimir", "Todo se abre listo para imprimir o para guardar en PDF y mandarlo a una imprenta.", 1)}
  <div class="trio">${usa("invita") ? `<div><h3>Invitación</h3><div class="rows" style="margin-top:6px">${r("parte", "El parte en papel", `${DES.find(d => d.k === dis(W)).name}, con nombres o en blanco`)}</div></div>` : ""}
  ${usa("mesas") ? `<div><h3>Mesas</h3>${m ? `${sin ? `<p class="aviso" style="margin-top:8px">Todavía hay ${pers(sin)} sin mesa.</p>` : ""}<div class="rows" style="margin-top:6px">${r("tarjetas", "Tarjetas de puesto", "Una por persona, 10 por hoja")}${r("numeros", "Números de mesa", "Dos por hoja")}${r("entrada", "Busca tu mesa", "La lista por nombre, para la entrada")}${r("plano", "Plano del lugar", "Una imagen con cada mesa")}</div>` : `<p class="muted" style="margin:4px 0 12px">Aparecen cuando las mesas estén armadas.</p><button type="button" class="btn sec" data-tab="mesas">Armar las mesas</button>`}</div>` : ""}
  ${PL().minuto.length && usa("minuto") ? `<div><h3>El día</h3><div class="rows" style="margin-top:6px">${r("minuto", "Minuto a minuto", "Con responsables y teléfonos")}</div></div>` : ""}</div></div>`
}
function parteSheet() {
  const d = DES.find(x => x.k === dis(W)), n = INV().length;
  openSheet(`<div class="stack"><div><h2>El parte en papel</h2><p class="muted">Diseño ${d.name}, ${d.dos ? "en dos tarjetas, de 17,5 por 12,25 y 11,4 por 9,5" : `de ${d.h ? "17,5 por 12,25" : "12,5 por 17,5"}`} cm. Letras y líneas salen nítidas a cualquier tamaño.</p></div>
    <label class="f">Para quién<select id="qp"><option value="">En blanco, uno solo</option><option value="*">Con el nombre de cada invitado (${n})</option>${Object.entries(GRP()).map(([k, v]) => [k, v[0], INV().filter(g => (GRP()[g.grupo] ? g.grupo : "") === k).length]).filter(x => x[2]).map(([k, t, c]) => `<option value="g:${k}">Solo ${esc(t)} (${c})</option>`).join("")}</select></label>
    ${d.c === "moderna" ? "" : `<label class="check"><input type="checkbox" id="qf">Imprimir también la textura del papel</label>`}<label class="check"><input type="checkbox" id="qs">Con 3 mm extra por lado para el corte, si va a imprenta</label><label class="check"><input type="checkbox" id="qe">En inglés</label>
    <button type="button" class="btn pri" data-o="parteimp">Abrir para imprimir o guardar en PDF</button><p class="notice">${d.c === "moderna" ? "" : "Sin la textura se ve mejor en un papel que ya la tiene. "}Antes de imprimir muchos, prueben con uno.</p></div>`)
}
function parteImp() {
  const k = dis(W), d = DES.find(x => x.k === k), v = $("#qp").value, s = $("#qs").checked ? 3 : 0, tex = d.c === "moderna" || $("#qf").checked, en = $("#qe").checked, w = d.h ? 175 : 125, h = d.h ? 122.5 : 175;
  const l = !v ? [null] : INV().filter(g => v === "*" || (GRP()[g.grupo] ? g.grupo : "") === v.slice(2)), dos = d.dos, cls = invCls(k) + (tex ? "" : " lisa");
  /* el papel va en una capa de atrás que llega hasta el borde de corte; el texto, encima, a la medida final */
  const pag = (x, W_, H_, c = "") => `<section class="pp1 ${c}" style="width:${W_ + s * 2}mm;height:${H_ + s * 2}mm;--s:${s}mm"><div class="${cls} fondo">${c ? `<span class="${c}"></span>` : ""}</div><div class="${cls} texto" style="--w:${W_}mm;height:${H_}mm">${x}</div></section>`;
  S.en = en; const html = l.map(g => { const x = invHTML(k, W, g && { ...g, en: en || g.en }); return dos ? pag(x, 175, 122.5, "c1") + pag(x, 114, 95, "c2") : pag(x, w, h) }).join(""); S.en = false; closeSheet();
  const page = dos ? `size:${175 + s * 2}mm ${122.5 + s * 2}mm;margin:0}@page chica{size:${114 + s * 2}mm ${95 + s * 2}mm;margin:0` : `size:${w + s * 2}mm ${h + s * 2}mm;margin:0`;
  return imprime(html, page, `Parte de ${W.a} ${yo(W.b)} ${W.b}`)
}

/* ---------- toques ---------- */
const wsp = (t, f = "") => window.open(`https://wa.me/${f}?text=` + encodeURIComponent(t), "_blank", "noopener");
const marca = k => { if (!W.guia[k]) { W.guia[k] = true; saveSoon({ guia: W.guia }) } };
const deId = i => TODOS().find(g => g.id === i), datosInv = (g, x) => call("mat_invitado_guardar", own({ p_datos: { id: g.id, nombre: g.nombre, grupo: g.grupo, respuesta: g.respuesta, acompanantes: g.acompanantes, mas_uno: g.mas_uno, pareja: g.pareja, invitado_a: g.invitado_a, extra: g.extra, ...x } }));
const OA = {
  sinparte() { prende("invita", false); S.tab = "invitados"; render(); toast("Invitación apagada. Se prende de nuevo en Inicio, Qué van a usar.") },
  listo(i) { const p = PL(), m = p.tareas.find(x => x.id === i), x = TAREAS().find(y => y.id === i); closeSheet(); if (m) { m.ok = !m.ok; guardaPlan() } else if (x.a) return toast("Se marca sola con lo que ya hicieron."); else { W.guia[i] = !W.guia[i]; saveSoon({ guia: W.guia }) } keep() },
  tarea(i) { tareaSheet(i) },
  tareanueva() { openSheet(`<div class="stack"><h2>Agregar un paso</h2><label class="f">Qué hay que hacer<input type="text" id="nt" maxlength="100" autocomplete="off"></label><label class="f">Fecha${campoFecha(`id="nf" required`, masDias(hoyISO(), 14))}</label><button type="button" class="btn pri" data-o="tareaok">Agregar al plan</button></div>`) },
  tareaok() { const t = $("#nt").value.trim(); if (!t) { $("#nt").focus(); return toast("Falta decir qué hay que hacer.") } PL().tareas.push({ id: id8(), t, f: $("#nf").value || hoyISO(), ok: false }); guardaPlan(); closeSheet(); keep() },
  tareaquita() { const p = PL(), i = S.edit.id, k = p.tareas.findIndex(x => x.id === i); if (k >= 0) p.tareas.splice(k, 1); else p.no[i] = 1; guardaPlan(); closeSheet(); keep() },
  tareasno() { PL().no = {}; guardaPlan(); keep() },
  plandatos() { openSheet(`<div class="stack"><h2>Los datos del plan</h2>${planForm()}<button type="button" class="btn pri" data-o="planarma">Guardar</button></div>`) },
  planarma() { const p = PL(), f = $("#pf").value, x = { }; if (f) x.fecha = f; x.lugar = $("#pc").value.trim(); p.inv = Math.min(1000, plata($("#pi").value)); p.fiesta = Math.min(1000, plata($("#pd").value)); p.pres = plata($("#pp").value); p.lista = 1; saveSoon({ ...x, plan: p }); closeSheet(); S.tab = "plan"; render(); toast("Plan listo. Se va marcando solo.") },
  faqsuma(q) { FAQ().push([q, ""]); saveSoon({ faq: FAQ() }); keep(); const l = $$(q ? "[data-fa]" : "[data-fq]"); l[l.length - 1].focus() },
  faqquita(i) { FAQ().splice(+i, 1); saveSoon({ faq: FAQ() }); keep() },
  cuporeparte() { const c = PL().cupos, n = PL().inv; if (n) { c.c = Math.min(usados("c"), n); c.a = Math.ceil((n - c.c) / 2); c.b = n - c.c - c.a } else LADO().forEach(([k]) => c[k] = usados(k)); guardaPlan(); keep() },
  invitar(i) { const g = deId(i); return act(async () => { await datosInv(g, { espera: 0 }); toast(`${g.nombre} ya está en la lista de invitados.`) }).then(() => invSheet(deId(i))) },
  sube(i) { const E = ESP(), k = E.findIndex(g => g.id === i); return act(async () => { const a = E[k], b = E[k - 1]; await datosInv(a, { espera: b.espera }); await datosInv(b, { espera: a.espera }) }) },
  aespera() { const g = deId(S.edit.id); closeSheet(); return act(async () => { await datosInv(g, { espera: Math.max(0, ...ESP().map(x => x.espera)) + 1 }); toast(`${g.nombre} pasó a la lista de espera.`) }) },
  nuevo(x) { nuevoSheet(x === "espera") },
  prov(i) { provSheet(i) },
  pagosuma() { provLee(); S.prov.pagos.push({ id: id8(), q: "Saldo", m: 0, f: "", ok: false }); provPinta() },
  pagoquita(i) { provLee(); S.prov.pagos.splice(+i, 1); provPinta() },
  provguarda() { const p = provLee(), l = PL().prov; if (!p.n) { $("#vn").focus(); return toast("Falta el nombre del proveedor.") } if (p.fx && !p.f) { $("#vf").focus(); return toast("Revisa el teléfono: van los 9 números, o con el código del país.") } delete p.fx; p.pagos = p.pagos.filter(x => x.m); if (p.id) l[l.findIndex(x => x.id === p.id)] = p; else { p.id = id8(); l.push(p) } guardaPlan(); closeSheet(); keep(); toast("Proveedor guardado.") },
  provquita() { const l = PL().prov; l.splice(l.findIndex(x => x.id === S.prov.id), 1); guardaPlan(); closeSheet(); keep() },
  pagosics() { const l = pagosL().filter(x => !x.ok && x.f); if (!l.length) return toast("Ponle fecha a algún pago primero."); bajaIcs(l.map(x => ({ id: x.id, f: x.f, t: `Pagar a ${x.p.n}: ${clp(x.m)}`, d: x.q, av: 3 })), "pagos.ics"); toast("Abre el archivo para sumarlos a tu calendario.") },
  reswsp() { wsp($("#resmsj").value); marca("reserva") },
  resver() { return flush().then(() => location.hash = "#/r/" + S.slug) },
  rescal() { bajaIcs([{ id: S.resSlug, f: W.fecha, t: `Matrimonio de ${W.a} ${yo(W.b)} ${W.b}`, l: [W.lugar, W.direccion].filter(Boolean).join(", "), d: "Reserva la fecha. La invitación llega más adelante.", av: 7 }], "reserva-la-fecha.ics") },
  resgoo() { const f = W.fecha.replace(/-/g, ""); window.open("https://calendar.google.com/calendar/render?action=TEMPLATE&text=" + encodeURIComponent(`Matrimonio de ${W.a} ${yo(W.b)} ${W.b}`) + `&dates=${f}/${masDias(W.fecha, 1).replace(/-/g, "")}&location=` + encodeURIComponent([W.lugar, W.direccion].filter(Boolean).join(", ")), "_blank", "noopener") },
  capwsp(i) { const g = deId(i); wsp(`Hola, ${punto(g.nombre)} Queremos pedirte algo para nuestro matrimonio: que seas capitán de ${g.capitan.n}, para que todos se conozcan y nadie quede callado.\n\nAcá ves quiénes van contigo y nos dices si aceptas: ${linkPersonal(g)}\n\nUn abrazo,\n${W.a} ${yo(W.b)} ${W.b}`, g.fono) },
  capacepta(x) { const y = MIS[S.slug].inv; return act(async () => { await call("mat_capitan", { p_slug: S.slug, p_datos: { id: y.id, clave: y.clave, acepta: !!x } }); toast(x ? "Quedaste de capitán. Abajo están los juegos." : "Listo, les avisamos a los novios.") }) },
  vetasuma() { const v = $("#veta").value.trim(); if (!v) return $("#veta").focus(); PL().veta.push(v); guardaPlan(); keep() },
  vetacan(t) { PL().veta.push(t); guardaPlan(); keep(); toast(`${t} no va. Está abajo, en Las que no.`) },
  vetaquita(i) { PL().veta.splice(+i, 1); guardaPlan(); keep() },
  djwsp() { const p = PL().prov.find(x => x.c === "musica"); wsp(djTexto(), p ? p.f : ""); marca("djl") },
  mincat(k) { S.mc = k; keep() },
  min(i) { minSheet(i) },
  horas(k) { W.horario = HORAS[k][1].map(h => h.slice()); saveSoon({ horario: W.horario }); keep() },
  horasok() { marca("horario"); keep() },
  minparte() {
    const re = { ...TRAMO, ceremonia: CEREMONIA, fiesta: FIESTA }, H = W.horario.filter(h => h[0] || h[1]), cat = t => CEREMONIA.test(t) ? "ceremonia" : FIESTA.test(t) ? "musica" : /c[oó]ctel|comida|cena|torta|almuerzo/i.test(t) ? "comida" : "otro", mas = (h, n) => { const [a, b] = h.split(":").map(Number), m = (a * 60 + b + n + 1440) % 1440; return `${String(m / 60 | 0).padStart(2, "0")}:${String(m % 60).padStart(2, "0")}` };
    const l = [...H.map(([h, t]) => [h, t, cat(t)]), ...DETRAS.map(([k, n, t, c]) => { const x = H.find(h => h[0] && re[k].test(h[1])); return x && [mas(x[0], n), t, c] }).filter(Boolean)];
    l.forEach(([h, t, c]) => { const p = PL().prov.filter(x => x.c === c && x.n), u = p.length === 1 && c !== "otro" ? p[0] : {}; PL().minuto.push({ id: id8(), h, t, c, q: u.n || "", f: u.f || "" }) }); guardaPlan(); keep()
  },
  minguarda() { const l = PL().minuto, i = S.edit.id, t = $("#mt").value.trim(), fx = $("#mf").value.trim(), q = $("#mq").value.trim(); if (!t) { $("#mt").focus(); return toast("Falta decir qué pasa.") } if (fx && !fonoDe(fx)) { $("#mf").focus(); return toast("Revisa el teléfono: van los 9 números, o con el código del país.") }
    const p = PL().prov.find(x => norma(x.n) === norma(q)), x = { id: i || id8(), h: $("#mh").value, t, c: $("#mc").value, q, f: fonoDe(fx) || p && p.f || "" }; if (i) l[l.findIndex(m => m.id === i)] = x; else l.push(x); if (S.mc && S.mc !== x.c) S.mc = ""; guardaPlan(); closeSheet(); keep() },
  minquita() { const l = PL().minuto; l.splice(l.findIndex(m => m.id === S.edit.id), 1); guardaPlan(); closeSheet(); keep() },
  minwsp() { const c = $("[data-o=mincat][aria-pressed=true]").dataset.i; wsp(minTexto(c)) },
  encwsp() { const e = PL().enc; if (!e.n) { $("[data-en=n]").focus(); return toast("Falta decir quién es.") } if (!e.k) e.k = crypto.randomUUID(); guardaPlan(); wsp(`Hola, ${punto(e.n)} Gracias por ayudarnos el día del matrimonio. Acá está el minuto a minuto y los contactos de todos: ${linkEnc()}\n\nUn abrazo,\n${W.a} ${yo(W.b)} ${W.b}`, e.f); return flush() },
  encver() { const e = PL().enc; if (!e.k) e.k = crypto.randomUUID(); guardaPlan(); return flush().then(() => location.hash = `#/e/${S.slug}/${e.k}`) },
  colnueva(i) { colSheet(i) },
  async colcrea() { const nombre = $("#cgn").value.trim(), quien = $("#cgq").value.trim(); if (!nombre) { $("#cgn").focus(); return toast("Falta el nombre del grupo.") } if (quien) { S.name = quien; store("mat_nombre", quien) } const id = await call("mat_colecta_crear", { p_slug: S.slug, p_disp: DISP, p_datos: { nombre, quien, regalo_id: $("#cgg").value } }); await colAbre(id); toast("Grupo armado. Comparte el link con los demás.") },
  colabre(i) { return colAbre(i) },
  colpone() { openGift(S.colD.regalo_id, S.colD.id) },
  colmanda() { const g = byId(S.colD.regalo_id); return share(linkCol(S.colD.id), `Regalo grupal para ${W.a} ${yo(W.b)} ${W.b}: ${g.name}. Pon tu parte acá`) },
  graotro() { const a = D.aportes.find(x => x.id === S.edit.id); $("#tmsg").value = graTxt(a, ++S.edit.v) },
  imp(k) { return k === "parte" ? parteSheet() : k === "plano" ? (ordenar(MS().lista.every(x => x.x == null)), planoSheet()) : IMP[k]() },
  parteimp() { return parteImp() }
};
function organizaClic(t) { const f = OA[t.dataset.o]; if (!f) return false; Promise.resolve(f(t.dataset.i || "", t)).catch(() => { }); return true }
document.addEventListener("input", e => {
  const el = e.target, d = el.dataset;
  if (el.id === "busca" || el.id === "lbusca") $(el.id === "busca" ? "#buscares" : "#lres").innerHTML = buscaHTML(el.value);
  else if (el.id === "gbusca") { S.gq = el.value; $("#glist").innerHTML = guestRows() }
  else if (d.fq) { FAQ()[+d.fq][0] = el.value; saveSoon({ faq: FAQ() }) }
  else if (d.fa) { FAQ()[+d.fa][1] = el.value; saveSoon({ faq: FAQ() }) }
  else if (d.mom) { PL().mom[d.mom] = el.value; guardaPlan() }
  else if (d.en) { PL().enc[d.en] = d.en === "f" ? fonoDe(el.value) : el.value; guardaPlan() }
});
document.addEventListener("change", e => {
  const el = e.target, d = el.dataset;
  if (d.cu) { const n = Math.min(1000, plata(el.value)); if (d.cu === "f") PL().fiesta = n; else PL().cupos[d.cu] = n; guardaPlan(); keep() }
  else if (el.id === "tf" && el.value) { const p = PL(), m = p.tareas.find(x => x.id === S.edit.id); if (m) m.f = el.value; else p.f[S.edit.id] = el.value; guardaPlan(); keep() }
  else if (d.rv) $("#revn").textContent = `${$$("[data-rv]:checked").length} de ${REV.length}`;
  else if (d.pk && el.checked && $$("[data-rv]:checked").length < REV.length) toast("Quedan puntos por revisar antes de abonar.");
  else if (el.classList.contains("plata") && el.tagName === "INPUT") el.value = miles(plata(el.value));
  else if (d.cap) { const m = mesaId(d.cap), a = capDe(m), n = el.value && deId(el.value); act(async () => { if (a && a !== n) await datosInv(a, { capitan: null }); if (n) await datosInv(n, { capitan: { m: m.id, n: nombreMesa(m) } }) }) }
});
document.addEventListener("toggle", e => { if (e.target.matches && e.target.matches("#sheet details")) ajustaPartes() }, true);
