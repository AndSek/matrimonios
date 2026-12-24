/* Lo propio del computador: el menú al costado, el buscador siempre a mano, arrastrar invitados a su mesa y el "atrás" del navegador.
   El menú sale del mismo MENU de organiza.js. Lo que se ve, en pc.css. Desde 980 px de ancho. */
const ANCHO = matchMedia("screen and (min-width:980px)"), enPC = () => ANCHO.matches;
ANCHO.addEventListener("change", () => { if (S.slug && W) keep(); else ajustar() });

/* ---------- el menú al costado ----------
   Los cinco temas a la vista y abierto solo el que se está usando, con sus pantallas. */
const HIJAS = { pagina: [["estilo", "Color y letra"], ["historiaEd", "Su historia"], ["faq", "Preguntas frecuentes"]] };
const pendientes = { invitados: () => piden().length, plata: () => pagosL().filter(x => !x.ok && x.f && x.f <= masDias(hoyISO(), 7)).length };
function lado() {
  const el = $("#ladonav"); if (!W || mode() !== "couple") { el.innerHTML = ""; return }
  const tema_ = raiz(S.tab), aca = k => S.tab === k ? 'aria-current="page"' : "", hijo = (k, t, c) => `<button type="button" class="${c}" data-tab="${k}" ${aca(k)}>${t}</button>`;
  el.innerHTML = TABS.couple.map(([k, t, i]) => { const n = pendientes[k] ? pendientes[k]() : 0, abre = tema_ === k, l = MENU.find(m => m[0] === k)[1];
    return `<div class="tema ${abre ? "abre" : ""}"><button type="button" class="t1" data-tab="${k}" ${aca(k)}>${svg(i)}<span>${t}</span>${n ? `<i class="num" title="${n === 1 ? "1 pendiente" : `${n} pendientes`}">${n}</i>` : ""}</button>${abre && l.length ? `<div class="subs">${l.map(([g, x]) => `${g ? `<p>${g}</p>` : ""}${x.map(([q, z]) => hijo(q, z, "t2") + (HIJAS[q] && (S.tab === q || PADRE[S.tab] === q) ? HIJAS[q].map(([a, b]) => hijo(a, b, "t3")).join("") : "")).join("")}`).join("")}</div>` : ""}</div>` }).join("")
}
const cierraBusca = () => { $("#lbusca").value = ""; $("#lres").innerHTML = "" };
document.addEventListener("click", e => { if (!e.target.closest("#lado .busca") || e.target.closest("#lres button")) cierraBusca() });
document.addEventListener("keydown", e => {
  if (!enPC()) return; const en = e.target.closest && e.target.closest("input,textarea,select"), b = $("#lbusca");
  if (e.key === "/" && !en && W && mode() === "couple" && !$("#sheet").classList.contains("on")) { e.preventDefault(); b.focus() }
  if (e.target !== b) return; if (e.key === "Escape") { cierraBusca(); b.blur() } if (e.key === "Enter") { const x = $("#lres button"); if (x) { x.click(); b.blur() } }
});

/* ---------- el "atrás" del navegador vuelve a la pantalla anterior ---------- */
history.scrollRestoration = "manual";
const huella = () => ({ s: S.slug, t: S.tab, g: S.asGuest }), pisa = () => { const h = history.state; if (S.slug && !(h && h.s === S.slug && h.t === S.tab && h.g === S.asGuest)) history.pushState(huella(), "") };
async function atras(e) { const h = e.state; if (!h || !W || h.s !== S.slug || location.hash.split("/")[2] !== S.slug) return; await flush(); S.tab = h.t; S.asGuest = h.g; S.room = null; closeSheet(); render() }

/* ---------- arrastrar a una mesa con el mouse ----------
   Se arrastra a alguien sin mesa, a todos los elegidos, o a uno que ya está sentado. Soltarlo en "Sin mesa" lo saca. */
let trae = null;
document.addEventListener("pointerdown", e => {
  if (!enPC() || e.pointerType !== "mouse" || e.button || S.tab !== "mesas") return; const x = e.target.closest && e.target.closest("[data-elige],.seat[data-g]"); if (!x) return;
  const id = x.dataset.elige || x.dataset.g, ids = S.elegidos.has(id) ? [...S.elegidos] : [id]; trae = { l: INV().filter(g => ids.includes(g.id)), x: e.clientX, y: e.clientY, el: null, a: null }
});
document.addEventListener("dragstart", e => { if (trae) e.preventDefault() });
addEventListener("pointermove", e => {
  if (!trae) return; const t = trae; if (!t.el) { if (Math.hypot(e.clientX - t.x, e.clientY - t.y) < 6) return; t.el = document.createElement("div"); t.el.className = "lleva"; t.el.textContent = t.l.length === 1 ? t.l[0].nombre + (seats(t.l[0]) > 1 ? ` ${yo(t.l[0].pareja || "")} ${t.l[0].pareja || "su pareja"}` : "") : pers(personas(t.l)); document.body.append(t.el); document.body.classList.add("trae") }
  t.el.style.transform = `translate(${e.clientX + 12}px,${e.clientY + 10}px)`; const b = document.elementFromPoint(e.clientX, e.clientY), a = b && b.closest(".tbl[data-mesa],#sinmesa");
  if (e.clientY < 110) scrollBy(0, -14); else if (e.clientY > innerHeight - 60) scrollBy(0, 14);
  if (a !== t.a) { if (t.a) t.a.classList.remove("recibe", "nocabe"); t.a = a; if (a) a.classList.add(a.id || t.l.some(g => g.mesa === +a.dataset.mesa || seats(g) <= libres(mesaId(a.dataset.mesa))) ? "recibe" : "nocabe") }
});
addEventListener("pointerup", () => {
  const t = trae; trae = null; if (!t || !t.el) return; t.el.remove(); document.body.classList.remove("trae");
  addEventListener("click", x => { x.stopPropagation(); x.preventDefault() }, { capture: true, once: true }); setTimeout(() => dispatchEvent(new Event("click")), 0); /* soltar no cuenta como toque */
  const a = t.a, previo = S.antes; if (!a) return; antes("el movimiento"); let n = 0;
  if (a.id) t.l.forEach(g => { if (g.mesa) { g.mesa = 0; n++ } }); else { const m = mesaId(a.dataset.mesa); if (t.l.every(g => g.mesa === m.id)) { S.antes = previo; return a.classList.remove("recibe", "nocabe") } n = sienta(t.l, m); if (!n) toast(`En ${nombreMesa(m)} no ${t.l.length === 1 && seats(t.l[0]) === 1 ? "cabe" : "caben"}.`); else if (n < t.l.length) toast("No cupieron todos.") }
  if (!n) { S.antes = previo; a.classList.remove("recibe", "nocabe"); return } t.l.forEach(g => S.elegidos.delete(g.id)); guardaMesas(); keep(); S.recien = null
});
