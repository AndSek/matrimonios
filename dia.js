/* Lo que pasa entre los novios y los invitados: los avisos a todos, los viajes que comparten los invitados, lo que ve cada uno el día mismo y el álbum de fotos.
   W.avisos (lo ven todos): [{ id, t, f }], el más nuevo primero. A quién ya se le mandó por WhatsApp queda en W.plan.avenv: { aviso: [invitados] }, solo para los novios.
   W.album: link al álbum compartido. D.vans: [{ id, nombre, desde, hora, puestos, fono, mio }], solo para quien entró con su link personal.
   W.preguntas.vans y W.preguntas.mesa están prendidas mientras no digan false. */

/* ---------- avisos a todos ---------- */
const AV = () => W.avisos || (W.avisos = []), avEnv = id => { const e = PL().avenv || (PL().avenv = {}); return e[id] || (e[id] = []) };
const avisosTxt = () => (n => n ? n === 1 ? "1 aviso publicado" : `${n} avisos publicados` : "Si algo cambia, se enteran todos")(AV().length);
const avisosHTML = () => `<div class="col">${head("Avisos a todos", "Lo escriben una vez. Aparece en la invitación de cada uno y, si quieren, también lo mandan por WhatsApp.", 1)}
  ${lados(`<div class="stack"><label class="f">El aviso<textarea id="avt" maxlength="400" placeholder="Por ejemplo: la ceremonia parte media hora antes, a las 16:30.">${esc(S.avt)}</textarea></label><button type="button" class="btn pri" data-o="avpub">Publicar el aviso</button></div>`, `${AV().length ? `<div><h3>Publicados</h3>${AV().map(a => `<div class="cupo stack"><div><p>${esc(a.t)}</p><p class="muted">${cap(fcorta(a.f))}${(n => n ? `. Mandado por WhatsApp a ${n}` : "")(((PL().avenv || {})[a.id] || []).length)}</p></div><div class="pair"><button type="button" class="btn sec" data-o="avwsp" data-i="${a.id}">Mandarlo</button><button type="button" class="btn txt" data-o="avquita" data-i="${a.id}">Quitar</button></div></div>`).join("")}</div>` : `<div class="solopc"><h3>Publicados</h3><p class="muted" style="margin-top:4px">Todavía ninguno.</p></div>`}`)}</div>`;
const AVQ = { van: ["Los que van", g => g.respuesta === "si"], faltan: ["Los que no han confirmado", g => g.respuesta === "" || g.respuesta === "quizas"], todos: ["Todos menos los que no van", g => g.respuesta !== "no"] };
const avTexto = (a, g) => `${g ? `Hola, ${punto(g.nombre + (conPareja(g) && g.pareja && (g.respuesta !== "si" || g.acompanantes) ? ` ${yo(g.pareja)} ${g.pareja}` : ""))} ` : ""}${a.t}\n\nTambién está en ${g ? "tu" : "la"} invitación: ${g ? linkPersonal(g) : linkInv()}\n\n${W.a} ${yo(W.b)} ${W.b}`;
/* quien no usa el teléfono se entera por la persona que responde por él */
function avSheet(id) {
  const a = AV().find(x => x.id === id); if (!a) return; const y = $("#sheet").classList.contains("on") ? $("#sheet").scrollTop : 0, q = S.avq || "van", env = avEnv(id), l = INV().filter(g => !g.por && AVQ[q][1](g)).sort((x, z) => env.includes(x.id) - env.includes(z.id) || x.nombre.localeCompare(z.nombre, "es")); S.edit = { id };
  openSheet(`<div class="stack"><div><h2>Mandar el aviso</h2><p class="muted">“${esc(a.t)}”</p></div>
    <button type="button" class="btn pri" data-o="avgrupo">Mandarlo a un grupo de WhatsApp</button>
    <div><h3>O uno por uno</h3><p class="muted">El mensaje ya va escrito con su nombre y su link.</p></div>
    <label class="f">A quiénes<select id="avq">${Object.entries(AVQ).map(([k, [t, f]]) => `<option value="${k}" ${q === k ? "selected" : ""}>${t} (${INV().filter(g => !g.por && f(g)).length})</option>`).join("")}</select></label>
    ${l.length ? `<div class="rows">${l.map(g => `<div class="row" style="min-height:52px"><span class="grow"><b>${conQuien(g)}</b><span class="muted">${g.fono ? "+" + esc(g.fono) : "Eliges su chat en WhatsApp"}</span></span><button type="button" class="${env.includes(g.id) ? "lnk" : "chip"}" data-o="avuno" data-i="${g.id}" aria-label="Mandar a ${esc(g.nombre)}">${env.includes(g.id) ? "Enviado" : "Mandar"}</button></div>`).join("")}</div>` : `<p class="muted">No hay nadie en este grupo.</p>`}</div>`); $("#sheet").scrollTop = y
}
/* lo que ve el invitado: arriba de El día, y en la casa mientras no lo haya leído */
const avGuest = () => (W.avisos || []).length && usa("avisos") ? `<div class="box stack avisos"><h3>${W.avisos.length === 1 ? "Un aviso de los novios" : "Avisos de los novios"}</h3>${W.avisos.slice(0, 3).map(a => `<div><p>${esc(a.t)}</p><p class="muted">${cap(fcorta(a.f))}</p></div>`).join("")}</div>` : "";
const avCasa = () => { const a = (W.avisos || [])[0]; return mode() === "guest" && a && usa("avisos") && MIS[S.slug].visto !== a.id ? `<button type="button" class="row avn" data-tab="dia" style="min-height:56px"><span class="grow"><b>Un aviso de los novios</b><span class="muted">${esc(a.t.length > 70 ? a.t.slice(0, 68).trim() + "..." : a.t)}</span></span>${GO}</button>` : "" };
const avLeido = () => { const a = (W.avisos || [])[0]; if (mode() === "guest" && a && MIS[S.slug].visto !== a.id) { MIS[S.slug].visto = a.id; saveMis() } };

/* ---------- viajes entre invitados ---------- */
const VANS = () => D.vans || [], puestosTxt = v => v.puestos > 0 ? v.puestos === 1 ? "Queda 1 puesto" : `Quedan ${v.puestos} puestos` : "Completo";
const vansTxt = () => { const l = VANS(), n = l.reduce((s, v) => s + v.puestos, 0); return `${l.length === 1 ? "1 viaje" : `${l.length} viajes`}, ${n === 1 ? "queda 1 puesto" : `quedan ${n} puestos`}` };
const vansOn = y => PR().vans !== false && (y ? y.respuesta === "si" : !!clave());
/* se explica solo: quién lleva a quién, que se escriben por WhatsApp y que la plata la ven entre ellos */
function vansGuest(y) {
  if (y && PR().vans !== false && ["", "quizas"].includes(y.respuesta) && !esHoy()) return `<div class="box stack"><h3>¿Cómo ${y.mas_uno ? "se van" : "te vas"} a ir?</h3><p>Cuando confirmes, vas a poder pedirle un puesto a otro invitado o compartir tu auto.</p></div>`;
  if (!vansOn(y)) return ""; const l = VANS(), mio = l.find(v => v.mio), dos = y && y.acompanantes;
  const pide = v => `https://wa.me/${esc(v.fono)}?text=${encodeURIComponent(`Hola, ${punto(v.nombre)} Vi en la invitación de ${W.a} ${yo(W.b)} ${W.b} que tienes puestos desde ${v.desde}. ¿${dos ? "Nos podemos" : "Me puedo"} ir contigo? Si te parece, vemos cómo dividir los gastos.${y ? ` Soy ${punto(y.nombre)}` : ""}`)}`;
  return `<div class="box stack viajes" id="viajes"><div><h2>Vámonos juntos</h2><p>Hay invitados que van en auto o arriendan una van y les sobran puestos. Acá se encuentran con los que necesitan uno.</p></div>
  ${l.length ? `<div class="rows">${l.map(v => `<div class="row"><span class="grow"><b>Desde ${esc(v.desde)}${v.hora ? `, a las ${esc(v.hora)}` : ""}</b><span class="muted">${v.mio ? "Es tu viaje." : `Lo ofrece ${esc(punto(v.nombre))}`} ${puestosTxt(v)}.</span></span>${v.mio ? `<button type="button" class="btn sec chico" data-o="van">Cambiar</button>` : v.puestos > 0 ? `<a class="btn sec chico" target="_blank" rel="noopener" href="${pide(v)}">Pedir puesto</a>` : ""}</div>`).join("")}</div>` : ""}
  <div class="dospasos"><div><h3>Si necesitas un puesto</h3><p>${l.some(v => !v.mio && v.puestos > 0) ? "Toca Pedir puesto y se abre su WhatsApp." : "Todavía no hay puestos libres. Cuando alguien ofrezca, aparece acá con su WhatsApp."} Ahí se ponen de acuerdo.</p></div>
  <div><h3>Si te sobran puestos</h3><p>Di desde dónde sales y cuántos caben. Los interesados te escriben a tu WhatsApp y tú decides a quién llevas.</p></div></div>
  ${mio ? "" : `<button type="button" class="btn pri" data-o="van">Ofrecer puestos</button>`}
  <p class="muted">La bencina, los peajes o la van los dividen entre ustedes. La app no cobra nada.</p></div>`
}
/* en la portada, para quien ya confirmó */
const vansCasa = () => { const y = YO(); if (mode() !== "guest" || !y || !vansOn(y) || yaFue()) return ""; const l = VANS().filter(v => !v.mio && v.puestos > 0); return VANS().some(v => v.mio) && !l.length ? "" : `<button type="button" class="row avn" data-o="iraviajes" style="min-height:56px"><span class="grow"><b>Vámonos juntos</b><span class="muted">${l.length ? `Otros invitados ofrecen ${l.length === 1 ? "un viaje" : `${l.length} viajes`} con puestos libres` : "Comparte tu auto o pide un puesto"}</span></span>${GO}</button>` };
function vanSheet() {
  if (!YO()) return toast("Esto lo hace cada invitado desde su propio link."); const v = VANS().find(x => x.mio) || { desde: "", hora: "", puestos: 3, fono: "" };
  openSheet(`<div class="stack"><h2>${v.id ? "Cambiar mi viaje" : "Ofrecer puestos"}</h2><p>Los demás invitados ven tu viaje y te escriben por WhatsApp. Ahí ven el punto de encuentro y cómo dividen los gastos. Tú decides a quién llevas.</p><label class="f">Desde dónde sales<input type="text" id="vd" value="${esc(v.desde)}" placeholder="Por ejemplo, metro Tobalaba" maxlength="60" autocomplete="off"></label>
    <div class="pair"><label class="f">A qué hora${campoHora(`id="vh"`, v.hora)}</label><label class="f">Puestos libres<select id="vp">${Array.from({ length: 21 }, (_, i) => `<option value="${i}" ${v.puestos === i ? "selected" : ""}>${i || "Completo"}</option>`).join("")}</select></label></div>
    <label class="f">Tu WhatsApp<input type="text" inputmode="tel" id="vt" value="${v.fono ? "+" + esc(v.fono) : ""}" maxlength="20" autocomplete="tel"></label><p class="muted">Tu número lo ven los novios y los invitados que confirmaron.</p>
    <button type="button" class="btn pri" data-o="vanok">${v.id ? "Guardar cambios" : "Publicar mi viaje"}</button>${v.id ? `<button type="button" class="btn txt" data-o="vanquita">Quitar mi viaje</button>` : ""}</div>`)
}

/* ---------- el día mismo ---------- */
const ahoraMin = () => { const d = new Date(); return hOrden(`${d.getHours()}:${String(d.getMinutes()).padStart(2, "0")}`) };
/* la fiesta sigue de madrugada: hasta las 6:00 todavía es "hoy" */
const esHoy = (w = W) => { const h = hoyISO(); return h === w.fecha || h === masDias(w.fecha, 1) && new Date().getHours() < 6 }, yaFue = (w = W) => hoyISO() > w.fecha && !esHoy(w);
const progHoy = (l, m) => { let k = -1; l.forEach(([h], i) => { if (h && hOrden(h) <= m) k = i }); return `<div class="sched prog-hoy">${l.map(([h, t], i) => `<b class="${i < k ? "ya" : ""}">${esc(h)}</b><span class="${i < k ? "ya" : ""}">${esc(t)}${i === k ? ` <span class="state">Ahora</span>` : i === k + 1 ? ` <span class="state later">Sigue</span>` : ""}</span>`).join("")}</div>` };
const albumOk = () => /^https:\/\/\S+\.\S+/.test(W.album || ""), albumBt = c => albumOk() ? `<a class="btn ${c}" href="${esc(W.album)}" target="_blank" rel="noopener">Subir mis fotos</a>` : "";
/* mesa: { n, con } ; m: la hora, en minutos */
const diaBloque = (y, mesa, l, m, av = "") => `<div class="hoy stack"><div><h2>${y ? `Hola, ${esc(y.nombre)}` : "Es hoy"}</h2><p>Hoy es el matrimonio de ${novios()}.</p></div>
  ${mesa ? `<div class="box mimesa"><span class="muted">Tu mesa</span><b>${esc(mesa.n)}</b>${mesa.con.length ? `<p class="muted">Con ${punto(enLista(mesa.con.map(esc)))}</p>` : ""}</div>` : ""}
  ${av}${l.length ? `<div><h3>El programa</h3>${progHoy(l, m)}</div>` : ""}
  ${(([a, b]) => a || b ? `<p><b>${esc(a)}</b>${b ? `<br><span class="muted">${esc(b)}</span>` : ""}</p><button type="button" class="btn pri" id="mapa">Cómo llegar</button>` : "")(sitioDe(y))}${albumBt("sec")}</div>`;
const hoyGuest = y => diaBloque(y, y && usa("mesas") && y.mesa, horasDe(W, y), ahoraMin(), avGuest());
const despuesGuest = () => `<div class="stack"><div><h2>Gracias por acompañarnos</h2><p>${novios()}</p></div>${albumBt("pri")}</div>`;
/* los novios ven una muestra con un invitado de verdad que ya tenga mesa */
function esediaHTML() {
  const P = PR(), g = INV().find(x => x.respuesta === "si" && x.mesa > 0 && x.mesa !== NOV && mesaId(x.mesa)), l = horasDe(W, null), m = g && P.mesa !== false && usa("mesas") ? { n: nombreMesa(mesaId(g.mesa)), con: enMesa(g.mesa).filter(x => x !== g && x.respuesta === "si").slice(0, 7).map(x => x.nombre + (x.acompanantes && x.pareja ? ` ${yo(x.pareja)} ${x.pareja}` : "")) } : null, h = l.find(x => x[0]);
  return `<div class="col">${head("Lo que ven ese día", `El día del matrimonio, cada invitado abre su link y lo primero que ve es ${usa("mesas") ? "su mesa y " : ""}el programa.`, 1)}
  ${lados(`${usa("mesas") ? `<label class="sw"><span class="grow"><b>Mostrar su mesa a cada uno</b><span class="muted">${g || P.mesa === false ? "Recién el día mismo, por si cambian algo antes" : "Primero hay que armar las mesas"}</span></span><input type="checkbox" data-preg="mesa" ${P.mesa === false ? "" : "checked"}></label>` : ""}
  <div class="stack"><label class="f">Link del álbum de fotos<input type="url" data-w="album" value="${esc(W.album)}" placeholder="https://photos.app.goo.gl/..." maxlength="300" autocomplete="off"></label>
    <p class="muted">Creen un álbum compartido en Google Fotos, dejen que otros agreguen fotos y peguen el link. Para subir, cada invitado entra con su cuenta de Google.</p></div>`, `<div class="stack"><h3>Así lo ven</h3><div class="muestra hoyv">${diaBloque(g || null, m, l, h ? hOrden(h[0]) + 5 : 0).replace(' id="mapa"', "")}</div></div>`)}</div>`
}

/* ---------- confirmar a los proveedores ---------- */
const provOk = p => p.conf === W.fecha, sinConf = () => usa("proveedores") ? PL().prov.filter(p => !provOk(p)) : []; /* si cambia la fecha, hay que confirmar de nuevo */
const confMsj = p => { const l = usa("minuto") ? minL().filter(x => norma(x.q) === norma(p.n)) : []; return `Hola. Somos ${W.a} ${yo(W.b)} ${W.b}. Le escribimos para confirmar su participación en nuestro matrimonio, el ${fdate()}${W.lugar || W.direccion ? `, en ${[W.lugar, W.direccion].filter(Boolean).join(", ")}` : ""}.${l.length ? `\n\nEn nuestro programa quedó así:\n${l.map(x => `${x.h || "Sin hora"} ${x.t}`).join("\n")}` : ""}\n\n¿Nos confirma que está todo en orden y a qué hora llega?${usa("encargado") && PL().enc.n ? `\n\nEse día, cualquier cosa con ${PL().enc.n}${PL().enc.f ? `, al +${PL().enc.f}` : ""}.` : ""}\n\nMuchas gracias.` };
function provConfHTML() {
  const l = PL().prov, n = l.length - sinConf().length, d = entre(hoyISO(), W.fecha); if (!l.length || d < 0) return "";
  return `<details class="pliega" id="provconf" ${d <= 30 || S.confAb ? "open" : ""}><summary><b>Confirmar que vienen</b><span class="muted">${n} de ${l.length}</span></summary><div class="stack"><p class="muted">Dos semanas antes, la app les recuerda escribirles. El mensaje ya va con la fecha, el lugar y su horario.</p><div class="rows">${l.map(p => `<div class="row todo ${provOk(p) ? "done" : ""}"><button type="button" class="tick" data-o="conftick" data-i="${p.id}" aria-pressed="${provOk(p)}" aria-label="${esc(p.n)} confirmó">${CHECK}</button><span class="grow"><b>${esc(p.n)}</b><span class="muted">${provOk(p) ? "Confirmado" : p.confm === W.fecha ? "Le escribieron. Falta que confirme" : PC[p.c]}</span></span>${provOk(p) ? "" : `<button type="button" class="lnk" data-o="confwsp" data-i="${p.id}">Escribirle</button>`}</div>`).join("")}</div></div></details>`
}

/* ---------- regalos que no son un objeto de la casa ---------- */
const FUERA = { viaje: "Luna de miel", gusto: "A su gusto" };
const IDEAS = { viaje: ["Un tramo de los pasajes", "Una noche de hotel", "Una cena para dos", "Un paseo en barco", "Un masaje para dos", "Entradas a un museo"], gusto: ["Clases de cocina", "Dos bicicletas", "Entradas a un concierto", "Una cafetera", "La despensa del primer mes", "Una noche afuera"] };
const ideasHTML = k => IDEAS[k].filter(n => !G.some(g => norma(g.name) === norma(n))).map(n => `<button type="button" class="chip" data-o="idea" data-i="${k}:${n}">${n}</button>`).join("");

Object.assign(OA, {
  avpub() { const t = $("#avt").value.trim(); if (!t) { $("#avt").focus(); return toast("Falta escribir el aviso.") } const a = { id: id8(), t, f: hoyISO() }; W.avisos = [a, ...AV()].slice(0, 20); S.avt = ""; saveSoon({ avisos: W.avisos }); keep(); return flush().then(() => { avSheet(a.id); toast("Publicado. Ya aparece en la invitación de todos.") }) },
  avquita(i) { W.avisos = AV().filter(a => a.id !== i); delete (PL().avenv || {})[i]; saveSoon({ avisos: W.avisos, plan: PL() }); keep() },
  avwsp(i) { avSheet(i) },
  avgrupo() { wsp(avTexto(AV().find(a => a.id === S.edit.id))) },
  avuno(i) { const g = deId(i), id = S.edit.id, e = avEnv(id); wsp(avTexto(AV().find(a => a.id === id), g), g.fono); if (!e.includes(i)) { e.push(i); guardaPlan() } avSheet(id); keep() },
  van() { vanSheet() },
  iraviajes() { S.tab = "dia"; render(); const v = $("#viajes"); if (v) v.scrollIntoView({ block: "start" }) },
  vanok() {
    const desde = $("#vd").value.trim(), fono = fonoDe($("#vt").value), y = MIS[S.slug].inv; if (!desde) { $("#vd").focus(); return toast("Falta decir desde dónde sales.") } if (!fono) { $("#vt").focus(); return toast("Revisa tu WhatsApp: van los 9 números, o con el código del país.") }
    return act(async () => { await call("mat_van_guardar", { p_slug: S.slug, p_datos: { id: y.id, clave: y.clave, desde, hora: $("#vh").value, puestos: +$("#vp").value, fono } }); closeSheet(); toast("Tu viaje ya lo ven los demás invitados.") })
  },
  vanquita() { const y = MIS[S.slug].inv; return act(async () => { await call("mat_van_guardar", { p_slug: S.slug, p_datos: { id: y.id, clave: y.clave, desde: "" } }); closeSheet(); toast("Quitaste tu viaje.") }) },
  conftick(i) { const p = PL().prov.find(x => x.id === i); p.conf = provOk(p) ? "" : W.fecha; S.confAb = 1; guardaPlan(); keep() },
  confwsp(i) { const p = PL().prov.find(x => x.id === i); wsp(confMsj(p), p.f); p.confm = W.fecha; S.confAb = 1; guardaPlan(); keep() },
  idea(x) { const [k, n] = x.split(":"); regaloSheet(null, { key: null, room: k, name: n, multi: true }) }
});
document.addEventListener("input", e => { if (e.target.id === "avt") S.avt = e.target.value });
document.addEventListener("change", e => { const el = e.target; if (el.id === "avq") { S.avq = el.value; avSheet(S.edit.id) } else if (el.dataset.w === "album") { el.value = el.value.trim(); saveSoon({ album: el.value }); if (el.value && !albumOk()) toast("El link tiene que partir con https://"); keep() } });
