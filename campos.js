/* Fechas y horas como se escriben en Chile: 20/03/2027 y 17:30. El campo del navegador las muestra en el idioma del equipo.
   Lo que se ve es un texto; el campo del navegador queda al lado con el valor de siempre (2027-03-20), y en el teléfono abre su calendario. */
const dmy = f => f ? f.split("-").reverse().join("/") : "";
const fechaDe = v => { const m = v.trim().match(/^(\d{1,2})\D(\d{1,2})\D(\d{4}|\d{2})$/); if (!m) return ""; const f = `${m[3].padStart(4, "20")}-${m[2].padStart(2, "0")}-${m[1].padStart(2, "0")}`, d = new Date(f + "T12:00:00Z"); return !isNaN(d) && d.toISOString().slice(0, 10) === f ? f : "" };
const horaDeTxt = v => { const m = v.trim().match(/^(\d{1,2})(?:\D?(\d{2}))?$/); return m && +m[1] < 24 && +(m[2] || 0) < 60 ? `${m[1].padStart(2, "0")}:${m[2] || "00"}` : "" };
const campo = (t, atr, v, ver, ph, abre) => `<span class="ff"><input type="text" inputmode="numeric" class="ffv" value="${ver}" placeholder="${ph}" maxlength="${ph.length}" autocomplete="off"${t === "time" ? ` aria-label="Hora"` : ""}><input type="${t}" ${atr} value="${v}" tabindex="-1" aria-label="${abre}"></span>`;
const campoFecha = (atr, v) => campo("date", atr, esc(v), dmy(esc(v)), "dd/mm/aaaa", "Abrir el calendario");
const campoHora = (atr, v) => campo("time", atr, esc(v), esc(v), "hh:mm", "Elegir la hora");

const ffNativo = el => el.classList && el.classList.contains("ffv") ? el.nextElementSibling : null, ffLee = (x, v) => x.type === "date" ? fechaDe(v) : horaDeTxt(v), ffVe = x => x.type === "date" ? dmy(x.value) : x.value;
document.addEventListener("input", e => {
  const el = e.target, x = ffNativo(el);
  if (!x) { if (el.parentNode && el.parentNode.className === "ff") el.previousElementSibling.value = ffVe(el); return }
  const f = x.type === "date", s = f ? "/" : ":";
  if (!/^delete/.test(e.inputType || "") && el.selectionStart === el.value.length) { /* pone las barras o los dos puntos solo */
    const p = el.value.split(/\D+/), d = p.map((n, i) => i < p.length - 1 && n.length === 1 ? "0" + n : n).join("").slice(0, f ? 8 : 4);
    el.value = f ? [d.slice(0, 2), d.slice(2, 4), d.slice(4)].filter((n, i) => n || d.length === i * 2 && i).join(s) : d.length > 1 ? d.slice(0, 2) + s + d.slice(2) : d
  }
  const v = el.value.length === el.maxLength ? ffLee(x, el.value) : ""; if (v && v !== x.value && !(x.max && v > x.max)) { x.value = v; x.dispatchEvent(new Event("input", { bubbles: true })) }
});
/* al salir del campo se completa lo que falta o vuelve a lo que había */
document.addEventListener("change", e => {
  const el = e.target, x = ffNativo(el); if (!x) return; const v = ffLee(x, el.value), vacio = !el.value.trim();
  if (vacio ? x.required : !v || x.max && v > x.max) { el.value = ffVe(x); return toast(vacio ? "Falta la fecha." : v ? `Puede ser hasta el ${dmy(x.max)}.` : x.type === "date" ? "Esa fecha no existe. Va con día, mes y año: 20/03/2027." : "Esa hora no existe. Va así: 17:30.") }
  if (x.value !== v) { x.value = v; x.dispatchEvent(new Event("input", { bubbles: true })) } el.value = ffVe(x); x.dispatchEvent(new Event("change", { bubbles: true }))
});
