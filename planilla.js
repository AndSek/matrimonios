/* La lista completa entra solo con la planilla de la app: se baja, se llena en Excel o Google Sheets y se sube, o se pegan sus celdas con los títulos.
   Si una fila no calza no entra ninguna: se dice cuál es y qué corregir. */
const COLP = ["Nombre", "Pareja", "Grupo", "Invitado a", "Teléfono"], AQUEP = { todo: "comida", "sin ceremonia": "cena", "solo fiesta": "fiesta" };
const aqueP = () => ["Todo", ...(usa("ceremonia") ? ["Sin ceremonia"] : []), "Solo fiesta"];
const ENP = "En Pareja va su nombre, o +1 si todavía no lo sabes. Si va sin pareja, queda en blanco.", UNAP = "Va una sola persona por fila, sin comas. Su pareja se escribe en la columna Pareja.";

/* ---------- escribir y leer un Excel: es un zip con textos adentro ---------- */
const u8 = t => new TextEncoder().encode(t), xmlDe = t => new DOMParser().parseFromString(t, "application/xml"), porTag = (n, t) => [...n.getElementsByTagNameNS("*", t)];
const CRC = Array.from({ length: 256 }, (_, n) => { for (let k = 0; k < 8; k++) n = n & 1 ? 0xEDB88320 ^ n >>> 1 : n >>> 1; return n >>> 0 }), crc = b => { let c = ~0; for (const x of b) c = CRC[(c ^ x) & 255] ^ c >>> 8; return ~c >>> 0 };
function zipDe(archivos) { /* sin comprimir: pesa unos pocos KB */
  const partes = [], indice = []; let pos = 0;
  const cab = (firma, campos) => { const v = new DataView(new ArrayBuffer(campos.reduce((s, c) => s + c[0], 4))); let i = 4; v.setUint32(0, firma, true); campos.forEach(([n, x]) => { n === 4 ? v.setUint32(i, x, true) : v.setUint16(i, x, true); i += n }); return new Uint8Array(v.buffer) };
  for (const [nombre, texto] of archivos) {
    const n = u8(nombre), d = u8(texto), comun = [[2, 20], [2, 0x800], [2, 0], [2, 0], [2, 0x21], [4, crc(d)], [4, d.length], [4, d.length], [2, n.length], [2, 0]];
    partes.push(cab(0x04034b50, comun), n, d); indice.push(cab(0x02014b50, [[2, 20], ...comun, [2, 0], [2, 0], [2, 0], [4, 0], [4, pos]]), n); pos += 30 + n.length + d.length
  }
  const largo = indice.reduce((s, x) => s + x.length, 0); return new Blob([...partes, ...indice, cab(0x06054b50, [[2, 0], [2, 0], [2, archivos.length], [2, archivos.length], [4, largo], [4, pos], [2, 0]])], { type: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet" })
}
async function unzip(buf) {
  const v = new DataView(buf), b = new Uint8Array(buf), out = {}; let f = b.length - 22; while (f >= 0 && v.getUint32(f, true) !== 0x06054b50) f--; if (f < 0) throw 0;
  for (let i = v.getUint32(f + 16, true), n = v.getUint16(f + 10, true); n--;) {
    const modo = v.getUint16(i + 10, true), pesa = v.getUint32(i + 20, true), ln = v.getUint16(i + 28, true), p = v.getUint32(i + 42, true), ini = p + 30 + v.getUint16(p + 26, true) + v.getUint16(p + 28, true), d = b.subarray(ini, ini + pesa);
    out[new TextDecoder().decode(b.subarray(i + 46, i + 46 + ln))] = async () => new TextDecoder().decode(modo ? await new Response(new Blob([d]).stream().pipeThrough(new DecompressionStream("deflate-raw"))).arrayBuffer() : d);
    i += 46 + ln + v.getUint16(i + 30, true) + v.getUint16(i + 32, true)
  }
  return out
}
/* cada hoja queda como [[número de fila, [celdas]]] */
async function leeExcel(buf) {
  const z = await unzip(buf), lee = async r => z[r] ? xmlDe(await z[r]()) : null, libro = await lee("xl/workbook.xml"), rels = await lee("xl/_rels/workbook.xml.rels"), ss = await lee("xl/sharedStrings.xml"), hojas = {};
  const texto = n => porTag(n, "t").filter(t => t.parentNode.localName !== "rPh").map(t => t.textContent).join(""), comunes = ss ? porTag(ss, "si").map(texto) : [];
  for (const h of porTag(libro, "sheet")) {
    const id = [...h.attributes].find(a => a.localName === "id" && a.name !== "id").value, ruta = porTag(rels, "Relationship").find(r => r.getAttribute("Id") === id).getAttribute("Target"), x = await lee(ruta[0] === "/" ? ruta.slice(1) : "xl/" + ruta); let n = 0;
    hojas[h.getAttribute("name")] = !x ? [] : porTag(x, "row").map(r => { n = +r.getAttribute("r") || n + 1; const c = []; porTag(r, "c").forEach(e => { const l = (e.getAttribute("r") || "").replace(/\d/g, ""), i = l ? [...l].reduce((s, k) => s * 26 + k.charCodeAt(0) - 64, 0) - 1 : c.length, t = e.getAttribute("t"), vv = porTag(e, "v")[0], v = vv ? vv.textContent : ""; if (i < 60) c[i] = t === "s" ? comunes[+v] || "" : t === "inlineStr" ? texto(e) : !t && /e/i.test(v) ? String(+v) : v }); return [n, Array.from(c, y => y || "")] })
  }
  return hojas
}
/* lo mismo desde celdas pegadas o un CSV */
function leeCeldas(t) {
  t = t.replace(/^\ufeff/, ""); const l1 = t.split(/\r?\n/).find(l => l.trim()) || "", sep = ["\t", ";", ","].find(s => l1.includes(s)) || "\t", filas = [[]]; let c = "", q = false;
  for (let i = 0; i < t.length; i++) { const x = t[i]; if (q) { if (x === '"' && t[i + 1] === '"') { c += x; i++ } else if (x === '"') q = false; else c += x } else if (x === '"' && !c) q = true; else if (x === sep) { filas[filas.length - 1].push(c); c = "" } else if (x === "\n") { filas[filas.length - 1].push(c); c = ""; filas.push([]) } else if (x !== "\r") c += x }
  filas[filas.length - 1].push(c); return filas.map((f, i) => [i + 1, f])
}

/* ---------- la planilla que se baja ---------- */
function planillaBlob() {
  const x = t => esc(t).replace(/[\u0000-\u0008\u000b\u000c\u000e-\u001f]/g, ""), L = i => "ABCDEFGH"[i], celda = (t, c, f, s) => t === "" ? "" : `<c r="${L(c)}${f}" s="${s}" t="inlineStr"><is><t xml:space="preserve">${x(t)}</t></is></c>`;
  const hoja = (filas, anchos, mas = "", fijo) => `<?xml version="1.0" encoding="UTF-8" standalone="yes"?><worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetViews><sheetView workbookViewId="0"${fijo ? ` tabSelected="1"><pane ySplit="1" topLeftCell="A2" activePane="bottomLeft" state="frozen"/><selection pane="bottomLeft" activeCell="A2" sqref="A2"/></sheetView>` : "/>"}</sheetViews><sheetFormatPr defaultRowHeight="18"/><cols>${anchos.map((a, i) => `<col min="${i + 1}" max="${i + 1}" width="${a}" style="1" customWidth="1"/>`).join("")}</cols><sheetData>${filas.map((r, i) => `<row r="${i + 1}">${r.map((t, c) => celda(t, c, i + 1, r.t ? 2 : 1)).join("")}</row>`).join("")}</sheetData>${mas}</worksheet>`;
  const T = (...r) => Object.assign(r, { t: 1 }), G = grupos().map(g => g.n), A = aqueP(), tope = 1001;
  const vale = (col, lista, titulo, ayuda) => `<dataValidation type="${lista ? "list" : "none"}" allowBlank="1" showInputMessage="1" ${lista ? `showErrorMessage="1" errorTitle="Elige de la lista" error="${x(ayuda)}" ` : ""}promptTitle="${x(titulo)}" prompt="${x(ayuda)}" sqref="${col}2:${col}${tope}">${lista ? `<formula1>${lista}</formula1>` : ""}</dataValidation>`;
  const reglas = `<dataValidations count="5">${vale("A", "", "Nombre", "Una sola persona por fila, con su apellido.")}${vale("B", "", "Pareja", "Su nombre, o +1 si todavía no lo sabes. En blanco si va sin pareja.")}${vale("C", "Grupos!$A$2:$A$100", "Grupo", "Elige uno de la lista. Para uno nuevo, agrégalo primero en la hoja Grupos.")}${vale("D", `Grupos!$C$2:$C$${A.length + 1}`, "Invitado a", `${A.slice(0, -1).join(", ")} o ${A[A.length - 1]}. En blanco es Todo.`)}${vale("E", "", "Teléfono", "Opcional. 9 1234 5678, o con el código si es de otro país.")}</dataValidations>`;
  const como = [["Cómo llenar la hoja Invitados"], ["Una fila por invitación: una persona, sola o con su pareja."], ["No cambies los títulos ni agregues columnas."], ["Pareja: su nombre, o +1 si todavía no lo sabes. En blanco si va sin pareja."], ["Grupo: se elige de la lista. Para uno nuevo, agrégalo primero en la hoja Grupos."], [`Invitado a: ${A.slice(0, -1).join(", ")} o ${A[A.length - 1]}. En blanco es Todo.`], ["Teléfono: opcional. Sirve para mandarle su invitación por WhatsApp."], [""], ["Ejemplo, con nombres inventados"], T(...COLP), ["Ana Pérez", "Pedro Soto", G[0] || "", "Todo", "9 1234 5678"], ["Ignacio Vera", "+1", G[1] || "", "Solo fiesta", ""], ["Carmen Díaz", "", G[0] || "", "", "+34 612 345 678"]];
  const N = "http://schemas.openxmlformats.org/", R = `${N}officeDocument/2006/relationships`, P = '<?xml version="1.0" encoding="UTF-8" standalone="yes"?>', H = ["Invitados", "Cómo llenarla", "Grupos"];
  return zipDe([
    ["[Content_Types].xml", `${P}<Types xmlns="${N}package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/styles.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.styles+xml"/>${H.map((_, i) => `<Override PartName="/xl/worksheets/sheet${i + 1}.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/>`).join("")}</Types>`],
    ["_rels/.rels", `${P}<Relationships xmlns="${N}package/2006/relationships"><Relationship Id="rId1" Type="${R}/officeDocument" Target="xl/workbook.xml"/></Relationships>`],
    ["xl/workbook.xml", `${P}<workbook xmlns="${N}spreadsheetml/2006/main" xmlns:r="${R}"><sheets>${H.map((n, i) => `<sheet name="${n}" sheetId="${i + 1}" r:id="rId${i + 1}"/>`).join("")}</sheets></workbook>`],
    ["xl/_rels/workbook.xml.rels", `${P}<Relationships xmlns="${N}package/2006/relationships">${H.map((_, i) => `<Relationship Id="rId${i + 1}" Type="${R}/worksheet" Target="worksheets/sheet${i + 1}.xml"/>`).join("")}<Relationship Id="rId9" Type="${R}/styles" Target="styles.xml"/></Relationships>`],
    /* estilo 1: texto, para que Excel no cambie "+1" ni los teléfonos. Estilo 2: los títulos */
    ["xl/styles.xml", `${P}<styleSheet xmlns="${N}spreadsheetml/2006/main"><fonts count="2"><font><sz val="12"/><name val="Calibri"/></font><font><b/><sz val="12"/><color rgb="FFFFFFFF"/><name val="Calibri"/></font></fonts><fills count="3"><fill><patternFill patternType="none"/></fill><fill><patternFill patternType="gray125"/></fill><fill><patternFill patternType="solid"><fgColor rgb="FF33452F"/></patternFill></fill></fills><borders count="1"><border/></borders><cellStyleXfs count="1"><xf/></cellStyleXfs><cellXfs count="3"><xf xfId="0"/><xf numFmtId="49" xfId="0" applyNumberFormat="1"/><xf numFmtId="49" fontId="1" fillId="2" xfId="0" applyNumberFormat="1" applyFont="1" applyFill="1"/></cellXfs><cellStyles count="1"><cellStyle name="Normal" xfId="0" builtinId="0"/></cellStyles></styleSheet>`],
    ["xl/worksheets/sheet1.xml", hoja([T(...COLP)], [30, 30, 28, 18, 20], reglas, 1)],
    ["xl/worksheets/sheet2.xml", hoja(como, [30, 30, 28, 18, 20])],
    ["xl/worksheets/sheet3.xml", hoja([T("Grupo", "", "Invitado a"), ...Array.from({ length: Math.max(G.length, A.length) }, (_, i) => [G[i] || "", "", A[i] || ""])], [34, 4, 20])],
  ])
}

/* ---------- la revisión ---------- */
const lejos = (a, b) => { let p = Array.from({ length: b.length + 1 }, (_, i) => i); for (let i = 1; i <= a.length; i++) { const n = [i]; for (let j = 1; j <= b.length; j++) n[j] = Math.min(p[j] + 1, n[j - 1] + 1, p[j - 1] + (a[i - 1] !== b[j - 1])); p = n } return p[b.length] };
/* devuelve { l: invitaciones, mal: [[fila, nombre, qué corregir]], ya: cuántos estaban, nuevos: grupos por crear } */
function revisaFilas(filas, extra = []) {
  const limpia = v => String(v == null ? "" : v).replace(/[\u200b-\u200f\u202a-\u202e\u2060\ufeff]/g, "").replace(/\s+/g, " ").trim(), F = filas.map(([n, c]) => [n, c.map(limpia)]).filter(([, c]) => c.some(Boolean)), mal = [], l = [], nuevos = [], no = (t, q = "Las columnas no calzan") => ({ l: [], mal: [[0, q, t]], ya: 0, nuevos: [] });
  if (!F.length) return no("Se llena desde la fila 2 de la hoja Invitados.", "La planilla está vacía");
  const [n1, tit] = F[0], C = COLP.map(k => tit.findIndex(t => norma(t) === norma(k))), faltan = COLP.filter((k, i) => C[i] < 0), otras = tit.filter(t => t && !COLP.some(k => norma(k) === norma(t)));
  if (faltan.length === COLP.length) return no(`Los títulos no están en la primera fila. Tienen que ser ${enLista(COLP)}.`, "Esa no es la planilla de la app");
  if (faltan.length) return no(`${faltan.length === 1 ? `Falta la columna ${faltan[0]}` : `Faltan las columnas ${enLista(faltan)}`}. Los títulos tienen que quedar como venían.`);
  if (otras.length) return no(`${otras.length === 1 ? `La columna ${otras[0]} no es` : `Las columnas ${enLista(otras)} no son`} de la planilla. Bórrala${otras.length === 1 ? "" : "s"} y súbela de nuevo.`);
  if (tit.filter(Boolean).length > COLP.length) return no("Hay una columna repetida.");
  if (F.length < 2) return no("Se llena desde la fila 2 de la hoja Invitados.", "La planilla está vacía");
  const lista = new Map(), vistos = new Map(); TODOS().forEach(i => { lista.set(norma(i.nombre), ""); if (i.pareja && !lista.has(norma(i.pareja))) lista.set(norma(i.pareja), i.nombre) }); let ya = 0;
  F.slice(1).forEach(([n, c]) => {
    const [nombre, pareja, grupo, aque, tel] = C.map(i => c[i] || ""), malo = t => mal.push([n, nombre, t]), antes = mal.length, g = { nombre: prolijo(nombre), pareja: "", mas_uno: false, grupo: "", invitado_a: "comida", fono: "", fila: n };
    if (c.some((v, i) => v && !C.includes(i))) malo("Hay algo escrito fuera de las columnas.");
    if (!nombre) malo("Falta el nombre."); else if (/[\d@]/.test(nombre) && !JUNTOS.test(nombre) || !/\p{L}/u.test(nombre)) malo("El nombre trae números o símbolos."); else if (nombre.includes(",") || JUNTOS.test(nombre) || VARIOS.test(nombre)) malo(UNAP); else if (nombre.length > 60) malo("El nombre es muy largo: van hasta 60 letras.");
    if (/^\+?\s*1$/.test(pareja)) g.mas_uno = true; else if (pareja) { if (!/\p{L}{2}/u.test(pareja) || /\d/.test(pareja) || /^(si|no|con|sin|con pareja|sin pareja|pareja|acompanante|con acompanante)$/.test(norma(pareja))) malo(ENP); else if (pareja.includes(",") || JUNTOS.test(pareja) || VARIOS.test(pareja)) malo("En Pareja va una sola persona."); else if (pareja.length > 60) malo("El nombre de la pareja es muy largo: van hasta 60 letras."); else if (norma(pareja) === norma(nombre)) malo("La pareja tiene el mismo nombre que el invitado."); else { g.mas_uno = true; g.pareja = prolijo(pareja) } }
    if (grupo) { const s = [...grupos().map(x => x.n), ...extra], k = s.find(x => normaG(x) === normaG(grupo)); if (k && k.length > 40) malo("El nombre del grupo es muy largo: van hasta 40 letras."); else if (k) g.grupo = k; else { const [d, p] = s.map(x => [lejos(normaG(x), normaG(grupo)), x]).sort((a, b) => a[0] - b[0])[0] || [99]; malo(`El grupo "${grupo}" no existe. ${d < 4 ? `¿Es "${p}"?` : "Elige uno de la lista, o agrégalo en la hoja Grupos."}`) } }
    if (aque) { const a = AQUEP[norma(aque)]; if (a) g.invitado_a = a; else malo(`En Invitado a va ${aqueP().slice(0, -1).join(", ")} o ${aqueP().slice(-1)}. Dice "${aque}".`) }
    if (tel) { const f = /[^\d\s+().-]/.test(tel) ? "" : fonoDe(tel); if (!f || f.startsWith("56") && f.length !== 11) malo(`El teléfono "${tel}" no está bien. Van los 9 números, o con el código si es de otro país.`); else g.fono = f }
    if (nombre) for (const [p, t] of [[nombre, "nombre"], [g.pareja, "pareja"]].filter(x => x[0])) { const k = norma(p), v = vistos.get(k); if (v) malo(`${p} ya está en la fila ${v}.`); else vistos.set(k, n); const q = lista.get(k); if (q && norma(q) !== norma(nombre) || t === "pareja" && q === "" && !lista.has(norma(nombre))) malo(q ? `${p} ya está en tu lista, como pareja de ${q}.` : `${p} ya está en tu lista como invitado.`) }
    if (mal.length > antes) return; if (lista.get(norma(nombre)) === "") return ya++; if (g.grupo && !gruposDe(g.grupo) && !nuevos.some(x => normaG(x) === normaG(g.grupo))) nuevos.push(g.grupo); l.push(g)
  });
  if (!mal.length && TODOS().length + l.length > 1000) return no(`La lista llega hasta 1.000 invitaciones. Ya hay ${TODOS().length} y la planilla trae ${l.length}.`, "No caben todos");
  if (!mal.length && grupos().length + nuevos.length > 20) return no(`Caben hasta 20 grupos. Ya hay ${grupos().length} y la planilla trae ${nuevos.length} nuevos.`, "Son muchos grupos");
  return { l, mal, ya, nuevos }
}

/* ---------- las hojas ---------- */
const contactos = () => "contacts" in navigator && "ContactsManager" in window;
function planillaSheet() {
  openSheet(`<div class="stack"><div><h2>Subir la lista completa</h2><p class="muted">Va con la planilla de la app, para que nada quede mal puesto.</p></div>
    <div class="box stack"><div><h3>1. Baja la planilla</h3><p class="muted">Trae las columnas listas, ejemplos y los grupos para elegir. Se abre en Excel o Google Sheets.</p></div><button type="button" class="btn sec" id="plbaja">Bajar la planilla</button></div>
    <div class="box stack"><div><h3>2. Súbela llena</h3><p class="muted">Una invitación por fila. Antes de agregar, la app la revisa y muestra lo que encontró.</p></div><button type="button" class="btn pri" id="plsube">Subir la planilla</button></div>
    <input type="file" id="plarch" accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" hidden>
    <details class="pliega"><summary><b>Pegar las celdas en vez del archivo</b></summary><div class="stack" style="margin-top:10px"><label class="f">Copia las celdas de la planilla, con sus títulos<textarea id="pltxt" class="alta" autocomplete="off" spellcheck="false"></textarea></label><button type="button" class="btn sec" id="plpega">Revisar lo pegado</button></div></details>
    ${contactos() ? `<button type="button" class="btn txt" id="plcont">Elegir desde mis contactos</button>` : ""}</div>`)
}
function planillaVe(r) {
  const P = S.pl = r, m = P.mal, n = P.l.length;
  if (m.length) {
    const uno = !m[0][0], por = new Map(); m.forEach(([f, q, t]) => por.set(f, [q, ...(por.get(f) || []).slice(1), t])); const F = [...por], fs = F.length;
    return openSheet(`<div class="stack"><div><h2>${uno ? esc(m[0][1]) : `Hay ${fs} ${fs === 1 ? "fila" : "filas"} por corregir`}</h2><p class="muted">No se agregó a nadie. ${uno ? "" : `Corrígela${fs === 1 ? "" : "s"} en la planilla y súbela de nuevo.`}</p></div>
    ${uno ? `<p class="aviso">${esc(m[0][2])}</p>` : `<div class="rows">${F.slice(0, 60).map(([f, [q, ...t]]) => `<div class="row"><span class="grow"><b>Fila ${f}${q ? `, ${esc(q)}` : ""}</b>${t.map(x => `<span class="muted">${esc(x)}</span>`).join("")}</span></div>`).join("")}</div>${fs > 60 ? `<p class="muted">Y ${fs - 60} filas más.</p>` : ""}`}
    <div class="pie"><button type="button" class="btn pri" id="plsube">Subir la planilla corregida</button>${uno ? `<button type="button" class="btn sec" id="plbaja">Bajar la planilla de la app</button>` : ""}<button type="button" class="btn txt" id="plvuelve">Volver</button><input type="file" id="plarch" accept=".xlsx,.csv,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet,text/csv" hidden></div></div>`)
  }
  const ya = P.ya ? `${P.ya === 1 ? "1 ya estaba en tu lista y no se repite" : `${P.ya} ya estaban en tu lista y no se repiten`}.` : "";
  if (!n) return openSheet(`<div class="stack"><div><h2>No hay a quién agregar</h2><p class="muted">${ya || "La planilla no tiene invitados."}</p></div><button type="button" class="btn sec" id="plvuelve">Volver</button></div>`);
  const pe = f => P.l.filter(f).reduce((s, g) => s + 1 + +g.mas_uno, 0), dato = (t, x) => x ? `<div class="row"><span class="grow">${t}</span><b class="num">${x}</b></div>` : "";
  openSheet(`<div class="stack"><div><h2>Todo en orden</h2><p class="muted">${n === 1 ? "1 invitación" : `${n} invitaciones`}, ${pers(pe(() => 1))}. ${ya}</p></div>
    <div class="rows">${dato("Invitados a todo", pe(g => g.invitado_a === "comida"))}${dato("Sin ceremonia", pe(g => g.invitado_a === "cena"))}${dato("Solo a la fiesta", pe(g => esFiesta(g)))}${dato("Invitaciones sin grupo", P.l.filter(g => !g.grupo).length)}${dato("Invitaciones sin teléfono", P.l.filter(g => !g.fono).length)}</div>
    ${P.nuevos.length ? `<p class="aviso">${P.nuevos.length === 1 ? "Se crea un grupo nuevo" : `Se crean ${P.nuevos.length} grupos nuevos`}: ${esc(enLista(P.nuevos))}.</p>` : ""}
    <details class="pliega"><summary><b>Ver la lista</b></summary><div class="rows">${P.l.map(g => `<div class="row"><span class="grow"><b>${esc(g.nombre)}${g.pareja ? ` y ${esc(g.pareja)}` : g.mas_uno ? " y su pareja" : ""}</b><span class="muted">${[esc(g.grupo) || "Sin grupo", aqueCorto(g), g.fono && `+${g.fono}`].filter(Boolean).join(". ")}</span></span></div>`).join("")}</div></details>
    <label class="check"><input type="checkbox" id="plesp">Van a la lista de espera</label>
    <div class="pie"><button type="button" class="btn pri" id="plagrega">Agregar ${n === 1 ? "1 invitación" : `${n} invitaciones`}</button><button type="button" class="btn txt" id="plvuelve">Volver</button></div></div>`)
}
async function planillaArchivo(f) {
  const no = t => planillaVe({ l: [], mal: [[0, "Ese archivo no se puede leer", t]] });
  try {
    if (f.size > 5e6) return no("El archivo es muy grande."); const buf = await f.arrayBuffer(), b = new Uint8Array(buf);
    if (b[0] === 0x50 && b[1] === 0x4b) {
      if (!window.DecompressionStream) return no("Este navegador no puede leer Excel. Copia las celdas de la planilla, con sus títulos, y pégalas.");
      const h = await leeExcel(buf), k = Object.keys(h), inv = k.find(x => norma(x) === "invitados") || k[0], gr = k.find(x => norma(x) === "grupos" && x !== inv); return planillaVe(revisaFilas(h[inv], gr ? h[gr].slice(1).map(r => (r[1][0] || "").trim()).filter(Boolean) : []))
    }
    if (!/\.(csv|tsv|txt)$/i.test(f.name) || b.includes(0)) return no("Tiene que ser la planilla de la app, guardada como Excel (.xlsx).");
    let t; try { t = new TextDecoder("utf-8", { fatal: true }).decode(buf) } catch (e) { t = new TextDecoder("windows-1252").decode(buf) } planillaVe(revisaFilas(leeCeldas(t)))
  } catch (e) { no("Ábrelo, guárdalo como Excel (.xlsx) y súbelo de nuevo.") }
}
async function planillaAgrega() {
  const P = S.pl, esp = $("#plesp").checked, antes = grupos().length, p_lista = P.l.map(({ fila, ...g }) => ({ ...g, grupo: g.grupo ? grupoClave(g.grupo) : "", espera: esp }));
  if (grupos().length > antes) { saveSoon({ mesas: MS() }); await flush() }
  await call("mat_invitados_agregar", own({ p_lista })); S.pl = null; S.gf = "all"; closeSheet(); S.tab = esp ? "cupos" : "invitados"; await load(); keep(); toast(P.l.length === 1 ? "1 invitación agregada." : `${P.l.length} invitaciones agregadas.`)
}
document.addEventListener("change", e => { if (e.target.id === "plarch" && e.target.files[0]) { planillaArchivo(e.target.files[0]); e.target.value = "" } });
const PLCLIC = {
  subelista: planillaSheet, plvuelve: planillaSheet, plagrega: t => { t.disabled = true; planillaAgrega().catch(() => t.disabled = false) }, plsube: () => $("#plarch").click(),
  plbaja() { const a = document.createElement("a"); a.href = URL.createObjectURL(planillaBlob()); a.download = "Planilla de invitados.xlsx"; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000); toast("Planilla descargada.") },
  plpega() { const t = $("#pltxt").value; if (!t.trim()) { $("#pltxt").focus(); return toast("Pega las celdas primero.") } planillaVe(revisaFilas(leeCeldas(t))) },
  plcont() { navigator.contacts.select(["name", "tel"], { multiple: true }).then(c => { if (!c.length) return; const hay = new Set(TODOS().map(i => norma(i.nombre))), l = c.map(x => ({ nombre: prolijo((x.name || [])[0] || ""), pareja: "", mas_uno: false, grupo: "", invitado_a: "comida", fono: fonoDe((x.tel || [])[0] || "") })).filter(g => g.nombre), nuevos = l.filter(g => !hay.has(norma(g.nombre)) && hay.add(norma(g.nombre))); planillaVe({ l: nuevos, mal: [], ya: l.length - nuevos.length, nuevos: [] }) }).catch(() => { }) }
};
