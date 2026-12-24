/* Lo que los novios deciden no usar. Se guarda en W.preguntas.off = { pantalla: 1 }, que también ven los invitados; los viajes, en W.preguntas.vans.
   Lo apagado sale del menú, del buscador, del plan, de los avisos y de lo que ve el invitado. No se borra nada: al prenderlo vuelve igual.
   La clave es la de su pantalla. Lo que no está acá no se apaga: inicio, lista de invitados, confirmaciones, lugar y horario. */
const FUNC = [
  ["Invitados", [["invita", "Invitación", "Apáguenla si hacen los partes por otro lado. Igual confirman en la app, con su link."], ["reserva", "Reserva la fecha", "El aviso corto, antes de la invitación"], ["cupos", "Cupos y lista de espera", "Cuántos puede invitar cada lado"], ["avisos", "Avisos a todos", "Un cambio de hora o de lugar, a todos de una vez"], ["vans", "Compartir viajes", "El que va ofrece puestos en su auto o van"]]],
  ["El día", [["ceremonia", "Ceremonia", "Apáguenla si es aparte o privada: a nadie le sale en su invitación"], ["mesas", "Mesas", "Dónde se sienta cada uno, el plano y las tarjetas"], ["capitanes", "Capitanes de mesa", "Uno por mesa, para que la gente se conozca"], ["musica", "Música", "Los invitados proponen canciones y votan"], ["minuto", "Minuto a minuto", "Qué pasa a cada hora y quién responde"], ["encargado", "Encargado del día", "A quién llaman en vez de a ustedes"], ["banquetera", "Hoja para la banquetera", "Cuántos van y sus dietas"]]],
  ["Plata", [["costo", "Precios y gastos", "Cuánto cuesta, según quién va confirmando"], ["proveedores", "Proveedores y pagos", "Contratos, abonos y avisos de pago"]]],
  ["Regalos y página", [["milista", "Lista de regalos", "Sin ella, los invitados no ven la casa ni los regalos"], ["historiaEd", "Su historia", "Tres capítulos cortos para los invitados"], ["faq", "Preguntas frecuentes", "Estacionamiento, niños, hasta qué hora"]]],
  ["Organización", [["plan", "El plan", "Los pasos del matrimonio, con su fecha"]]]
];
/* las que dependen de otra */
const SI = { capitanes: () => usa("mesas"), imprimir: () => ["invita", "mesas", "minuto"].some(usa), plata: () => ["costo", "proveedores"].some(usa) };
const apagadas = () => (W && W.preguntas || {}).off || {};
const usa = k => k === "vans" ? (W.preguntas || {}).vans !== false : !apagadas()[k] && (!SI[k] || SI[k]());
const nApagadas = () => FUNC.flatMap(([, l]) => l).filter(([k]) => !usa(k) && (!SI[k] || SI[k]())).length;
/* el menú, sin lo apagado */
const menuDe = tab => MENU.find(m => m[0] === tab)[1].map(([t, l]) => [t, l.filter(x => usa(x[0]))]).filter(x => x[1].length);
const hijasDe = k => (HIJAS[k] || []).filter(x => usa(x[0]));
/* en la vista del invitado, qué función hay detrás de cada pestaña */
const DEINV = { casa: "milista", lista: "milista", grupo: "milista", historia: "historiaEd", musica: "musica" };
/* si alguien llega a una pantalla apagada, queda en la de más arriba */
function acomoda() {
  const m = mode(); if (m === "guest") { if (DEINV[S.tab] && !usa(DEINV[S.tab])) S.tab = "dia"; if (S.tab === "lista") { S.tab = "casa"; S.baja = 1 } /* la lista va debajo de la casa, en la misma página */ }
  else if (m === "couple") while (!usa(S.tab) && S.tab !== "panel") S.tab = PADRE[S.tab] || "panel"
}
const usarTxt = () => (n => n ? n === 1 ? "1 función apagada" : `${n} funciones apagadas` : "Apaguen lo que no necesiten")(nApagadas());
const usarHTML = () => `<div class="col">${head("Qué van a usar", "Lo que apaguen sale del menú y de lo que ven los invitados. No se borra nada: si lo prenden, vuelve igual.", 1)}
  <div class="usar">${FUNC.map(([t, l]) => `<div><h3>${t}</h3><div class="rows" style="margin-top:6px">${l.filter(([k]) => !SI[k] || SI[k]()).map(([k, n, s]) => `<label class="sw"><span class="grow"><b>${n}</b><span class="muted">${s}</span></span><input type="checkbox" data-usa="${k}" ${usa(k) ? "checked" : ""}></label>`).join("")}</div></div>`).join("")}</div>
  <p class="notice">La lista de invitados, las confirmaciones, el lugar y el horario van siempre.</p></div>`;
function prende(k, si) {
  const P = PR(); if (k === "vans") P.vans = si; else { P.off = { ...P.off }; if (si) delete P.off[k]; else P.off[k] = 1 }
  saveSoon({ preguntas: P }); ingest(D)
}
document.addEventListener("change", e => { const k = e.target.dataset && e.target.dataset.usa; if (k) { prende(k, e.target.checked); keep(); const x = $(`[data-usa="${k}"]`); if (x) x.focus({ preventScroll: true }) } });
