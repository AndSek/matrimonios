/* Mesas de la comida: cuántas son, quién va en cada una y dónde van en el lugar.
   Se guarda en W.mesas: { lista: [{ id, s, n, f, x, y, g, nov }], grupos: [{ k, n, l, fam, c }], sala: { w, h, fija }, cosas: [{ k, x, y, w, h }] }.
   s: puestos propios (null sigue el número general), f: "r" redonda o "l" larga, x e y: centro en metros, g: girada, l: de quién es el grupo ("a", "b" o "" de los dos).
   En cada invitado, mesa es el id de su mesa, o 0. La de los novios es siempre la 200. */
const NOV = 200, MAXM = 60;
const COLG = ["#b4532a", "#2d5d8a", "#1f5a43", "#6a4c93", "#a8326e", "#8a6a12", "#2b7a78", "#4a4e9e", "#9c3d3d", "#5b7a2a", "#7a4a2b", "#3d6f9c"];
const GRUPOS0 = () => [{ k: "fa", n: `Familia de ${W.a}`, l: "a", fam: 1, c: 0 }, { k: "fb", n: `Familia de ${W.b}`, l: "b", fam: 1, c: 1 }, { k: "aa", n: `Amigos de ${W.a}`, l: "a", fam: 0, c: 4 }, { k: "ab", n: `Amigos de ${W.b}`, l: "b", fam: 0, c: 5 }, { k: "pa", n: `Amigos de los papás de ${W.a}`, l: "a", fam: 1, c: 6 }, { k: "pb", n: `Amigos de los papás de ${W.b}`, l: "b", fam: 1, c: 7 }, { k: "am", n: "Amigos en común", l: "", fam: 0, c: 2 }, { k: "tr", n: "Trabajo", l: "", fam: 0, c: 3 }];
const grupos = () => (W.mesas && W.mesas.grupos) || GRUPOS0();
const personas = l => l.reduce((s, g) => s + seats(g), 0);
const pers = n => `${n} ${n === 1 ? "persona" : "personas"}`;

/* con cuántas mesas se parte, sin contar la de los novios. El costo usa la misma cuenta, para que no cambie solo por abrir Mesas */
const mesasDeInicio = () => { const van = seatable().filter(g => g.mesa !== NOV); return Math.min(MAXM, Math.max(1, Math.ceil((personas(van) + 2) / W.sillas * 1.04) - 1, ...van.map(g => g.mesa))) };
function MS() {
  const m = W.mesas || (W.mesas = {});
  if (!m.grupos) m.grupos = GRUPOS0();
  if (!m.lista) {
    const n = mesasDeInicio();
    m.lista = [{ id: NOV, nov: 1, s: null, n: "", f: "l" }, ...Array.from({ length: n }, (_, i) => ({ id: i + 1, s: null, n: "", f: "r" }))];
  }
  /* por un rato, el 27-12-2026, nació solo para dos: ahora es una mesa más. El que la quiera de a dos, la elige en su hoja (solos) */
  const nv = m.lista.find(x => x.nov); if (nv.s === 2 && !nv.solos) { nv.s = null; m.lista.forEach(x => { delete x.x; delete x.y }) }
  if (!m.sala) m.sala = { w: 21, h: 20, fija: 0 };
  if (!m.cosas) m.cosas = [{ k: "pista", x: 10.5, y: 4.4, w: 6, h: 5 }, { k: "dj", x: 10.5, y: .9, w: 2.6, h: 1 }, { k: "barra", x: 2.7, y: .9, w: 3.6, h: 1 }, { k: "barra", x: 18.3, y: .9, w: 3.6, h: 1 }];
  return m;
}
const mesaId = id => MS().lista.find(m => m.id === +id), otras = () => MS().lista.filter(m => !m.nov);
const cupo = m => m.s || W.sillas, enMesa = id => seatable().filter(g => g.mesa === id);
const ocupa = m => personas(enMesa(m.id)) + (m.nov ? 2 : 0), libres = m => cupo(m) - ocupa(m);
const mesaNum = m => m.nov ? "Mesa de los novios" : `Mesa ${otras().indexOf(m) + 1}`, nombreMesa = m => m.n || mesaNum(m);
const sinMesa = () => { const ids = new Set(MS().lista.map(m => m.id)); return seatable().filter(g => !ids.has(g.mesa)) };
const guardaMesas = () => { saveSoon({ mesas: MS() }); saveMesas() };
/* antes de un cambio grande se guarda cómo estaba, para poder deshacerlo */
const antes = que => { S.antes = { que, slug: S.slug, lista: JSON.stringify(MS().lista), sillas: W.sillas, quien: INV().map(g => [g.id, g.mesa]) } };
function deshacer() {
  const a = S.antes; if (!a || a.slug !== S.slug) return; const q = new Map(a.quien); S.antes = null; MS().lista = JSON.parse(a.lista); W.sillas = a.sillas;
  INV().forEach(g => { if (q.has(g.id)) g.mesa = q.get(g.id) }); saveSoon({ sillas: a.sillas }); guardaMesas(); keep(); toast("Quedó como estaba antes.")
}

/* ---------- reparto automático ----------
   Cada invitado, con su pareja, es una unidad que no se separa. Se parte llenando mesa por mesa en orden de grupos y después se prueban
   miles de cambios (mover a alguien o intercambiarlo), quedándose con los que bajan el costo. Lo que cuesta, de más a menos: dejar a alguien sin puesto,
   mesas muy vacías, una persona sola entre gente de otros grupos, partir un grupo en más mesas de las necesarias y mezclar grupos, más si no se conocen. Mezclar igual pasa: de cada grupo sobran un par y se juntan (Andro). */
function repartir(uni, mesas, info) {
  let semilla = 7; const azar = () => { semilla = (semilla * 1103515245 + 12345) % 2147483648; return semilla / 2147483648 }, al = n => Math.floor(azar() * n);
  const gs = [...new Set([...uni.map(u => u.g), ...mesas.flatMap(m => m.fijos.map(f => f.g))])], gi = Object.fromEntries(gs.map((g, i) => [g, i])), nG = gs.length, nM = mesas.length; if (!nM || !uni.length) return new Map();
  const U = uni.map(u => ({ ...u, gi: gi[u.g], t: -1 })), cap = mesas.map(m => m.cap), maxCap = Math.max(...cap);
  const p = mesas.map(() => new Array(nG).fill(0)), c = mesas.map(() => new Array(nG).fill(0)), tot = new Array(nM).fill(0), en = mesas.map(() => []), k = new Array(nG).fill(0), tam = new Array(nG).fill(0);
  const suma = (t, g, n, s) => { if (s > 0 && !p[t][g]) k[g]++; p[t][g] += n * s; c[t][g] += s; tot[t] += n * s; if (s < 0 && !p[t][g]) k[g]-- };
  mesas.forEach((m, t) => m.fijos.forEach(f => { suma(t, gi[f.g], f.n, 1); tam[gi[f.g]] += f.n })); U.forEach(u => tam[u.gi] += u.n);
  const meta = Math.min(1, tam.reduce((a, b) => a + b, 0) / cap.reduce((a, b) => a + b, 0)), minimo = tam.map(n => Math.ceil(n / maxCap));
  const par = gs.map(a => gs.map(b => { const A = info[a] || {}, B = info[b] || {}; return (A.l && B.l && A.l !== B.l ? 4 : A.l && A.l === B.l ? 1.5 : 2.5) + (!!A.fam !== !!B.fam ? 2 : 0) }));
  const cMesa = t => {
    const d = tot[t] / cap[t] - meta; let x = 34 * d * d; if (!tot[t]) return x; const van = []; for (let g = 0; g < nG; g++) if (p[t][g]) van.push(g);
    if (van.length > 1) x += 8 * (van.length - 1); if (van.length > 1) for (let i = 0; i < van.length; i++) { const g = van[i]; if (c[t][g] === 1) x += p[t][g] === 1 ? 7 : 3; for (let j = i + 1; j < van.length; j++) x += par[g][van[j]] } return x
  };
  const cGrupo = g => 8 * Math.max(0, k[g] - minimo[g]);
  const pone = (u, t) => { u.t = t; en[t].push(u); suma(t, u.gi, u.n, 1) }, saca = u => { const t = u.t; en[t].splice(en[t].indexOf(u), 1); suma(t, u.gi, u.n, -1); u.t = -1 };
  /* punto de partida: grupos del mismo lado juntos, primero las parejas, para que no queden puestos sueltos */
  const orden = g => { const i = info[g] || {}; return (i.l === "a" ? 0 : i.l === "b" ? 2 : 1) * 2 + (i.l === "a" ? (i.fam ? 0 : 1) : i.fam ? 1 : 0) };
  const fila = [...U].sort((a, b) => orden(a.g) - orden(b.g) || a.gi - b.gi || b.n - a.n); let t0 = 0;
  fila.forEach(u => { for (let i = 0; i < nM; i++) { const t = (t0 + i) % nM; if (tot[t] + u.n <= cap[t]) { pone(u, t); t0 = t; return } } });
  const vueltas = Math.min(320000, 40000 + U.length * 1800); let mejor = null, costo = 0, bajo = 0;
  for (let v = 0; v < vueltas; v++) {
    const T = 8 * Math.pow(.006, v / vueltas), u = U[al(U.length)], a = u.t; let b = al(nM);
    if (azar() < .5) { const w = U[al(U.length)]; if (w.gi === u.gi && w.t >= 0) b = w.t } if (b === a) continue;
    const fuera = []; let hueco = cap[b] - tot[b]; /* si no cabe, alguien de esa mesa se cambia con él */
    if (hueco < u.n) { if (a < 0) continue; const l = en[b]; for (let i = 0; i < 4 && hueco < u.n && l.length; i++) { const w = l[al(l.length)]; if (!fuera.includes(w)) { fuera.push(w); hueco += w.n } } if (hueco < u.n || tot[a] - u.n + fuera.reduce((s, w) => s + w.n, 0) > cap[a]) continue }
    const g = [...new Set([u.gi, ...fuera.map(w => w.gi)])], mide = () => (a < 0 ? 0 : cMesa(a)) + cMesa(b) + g.reduce((s, x) => s + cGrupo(x), 0), va = () => { if (a >= 0) saca(u); fuera.forEach(saca); pone(u, b); fuera.forEach(w => pone(w, a)) };
    const antes_ = mide() + (a < 0 ? 1000 * u.n : 0); va(); const d = mide() - antes_;
    if (d <= 0 || azar() < Math.exp(-d / T)) { costo += d; if (costo < bajo - 1e-9 && v > vueltas * .5) { bajo = costo; mejor = U.map(x => x.t) } }
    else { saca(u); fuera.forEach(saca); if (a >= 0) pone(u, a); fuera.forEach(w => pone(w, b)) }
  }
  const fin = mejor && bajo < costo ? mejor : U.map(x => x.t), r = new Map();
  /* las mesas de un mismo grupo quedan con números seguidos, y así también cerca en el plano */
  const deQue = t => { const n = {}; U.forEach((u, i) => { if (fin[i] === t) n[u.g] = (n[u.g] || 0) + u.n }); const g = Object.keys(n).sort((a, b) => n[b] - n[a]); return g.length ? orden(g[0]) * 1e4 + gi[g[0]] * 100 + (g[1] == null ? 0 : 1 + orden(g[1])) : 1e9 }, va = mesas.map((_, t) => t);
  [...new Set(cap)].forEach(c => { const l = va.filter(t => cap[t] === c && !mesas[t].fijos.length), o = l.map(t => [t, deQue(t)]).sort((a, b) => a[1] - b[1]).map(x => x[0]); l.forEach((t, i) => { va[o[i]] = t }) });
  U.forEach((u, i) => { if (fin[i] >= 0) r.set(u.id, mesas[va[fin[i]]].id) }); return r
}
/* ya repartidos, decide qué mesa del plano le toca a cada grupo: las familias junto a los novios, cada una a su lado; los amigos cerca de la pista;
   los amigos de los papás más atrás, lejos de la música; y las mesas de un mismo grupo, vecinas. Solo cambia entre sí mesas de igual tamaño. */
function ubicar(r, uni, mesas, info) {
  const M = MS(); ordenar(M.lista.every(x => x.x == null)); const nov = mesaId(NOV), cosa = k => M.cosas.find(c => c.k === k), pista = cosa("pista") || nov, dj = cosa("dj") || pista;
  const L = mesas.filter(m => !m.fijos.length).map(m => ({ ...m, p: mesaId(m.id), q: {} })), por = new Map(L.map(m => [m.id, m])), lejos = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
  uni.forEach(u => { const m = por.get(r.get(u.id)); if (m) m.q[u.g] = (m.q[u.g] || 0) + u.n });
  const Q = L.map(m => m.q), clase = g => { const i = info[g] || {}; return esFam(i.n || "") ? 0 : i.fam ? 2 : 1 };
  const solo = (q, p) => Object.entries(q).reduce((s, [g, n]) => { const i = info[g] || {}, c = clase(g), malLado = i.l && (i.l === "a" ? p.x - nov.x : nov.x - p.x);
    return s + n * ((c === 0 ? lejos(p, nov) : c === 1 ? .35 * lejos(p, pista) : -.3 * lejos(p, dj)) + (malLado > 0 ? (c === 0 ? .8 : .3) * malLado : 0)) }, 0);
  const junta = (a, b) => Object.keys(a).reduce((s, g) => s + Math.min(a[g], b[g] || 0), 0), costo = i => solo(Q[i], L[i].p) + Q.reduce((s, q, j) => j === i ? s : s + .35 * junta(Q[i], q) * lejos(L[i].p, L[j].p), 0);
  const de = L.map((_, i) => i); let sigue = L.length > 1;
  for (let v = 0; sigue && v < 40; v++) { sigue = false; for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) { if (L[i].cap !== L[j].cap) continue; const x = costo(i) + costo(j);
    [Q[i], Q[j]] = [Q[j], Q[i]]; if (costo(i) + costo(j) < x - 1e-6) { [de[i], de[j]] = [de[j], de[i]]; sigue = true } else [Q[i], Q[j]] = [Q[j], Q[i]] } }
  const va = new Map(de.map((o, i) => [L[o].id, L[i].id])); return new Map([...r].map(([u, m]) => [u, va.get(m) || m]))
}
/* la mesa de los novios es una mesa más: en sus puestos libres va la familia, mitad de cada lado. Primero los papás que escribieron en el parte y después
   en el orden de la lista. Sin familia, van amigos de cada uno. A quien ya está ahí no se le saca. */
function conNovios(van, info) {
  const m = mesaId(NOV), P = W.parte || {}, pal = s => (s || "").toLowerCase().normalize("NFD").replace(/[\u0300-\u036f]/g, "").split(/[^a-z]+/).filter(Boolean);
  const papa = g => [P.pa1, P.pa2, P.pb1, P.pb2].some(x => { const a = pal(x); return a.length > 1 && [g.nombre, g.pareja].some(n => { const b = pal(n); return b.length > 1 && a[0] === b[0] && a.slice(1).some(y => y.startsWith(b[1])) }) });
  const van_ = van.map((g, i) => ({ g, i, x: info[g.grupo] || {} })).filter(o => o.x.l), hayFam = van_.some(o => esFam(o.x.n || "")), l = van_.filter(o => hayFam ? esFam(o.x.n || "") : !o.x.fam).sort((a, b) => papa(b.g) - papa(a.g) || a.i - b.i);
  const n = { a: 0, b: 0 }; enMesa(NOV).forEach(g => { const x = info[g.grupo]; if (x && x.l) n[x.l] += seats(g) });
  for (;;) { const cabe = k => l.find(o => o.x.l === k && o.g.mesa !== NOV && seats(o.g) <= libres(m)), k = n.a <= n.b ? "a" : "b", o = cabe(k) || cabe(k === "a" ? "b" : "a"); if (!o) break; o.g.mesa = NOV; n[o.x.l] += seats(o.g) }
}
/* todos: rehace las mesas. Si no, respeta a los que ya están sentados. */
function repartirMesas(todos) {
  const m = MS(), info = Object.fromEntries(m.grupos.map(g => [g.k, g])), clave_ = g => info[g.grupo] ? g.grupo : ""; antes("el reparto");
  const libre = todos ? seatable().filter(g => g.mesa !== NOV) : sinMesa(); libre.forEach(g => g.mesa = 0); conNovios(libre, info);
  const van = libre.filter(g => g.mesa !== NOV), id = new Set(van.map(g => g.id));
  const mesas = otras().map(t => { const f = enMesa(t.id).filter(g => !id.has(g.id)); return { id: t.id, cap: Math.max(cupo(t), personas(f)), fijos: f.map(g => ({ n: seats(g), g: clave_(g) })) } });
  const uni = van.map(g => ({ id: g.id, n: seats(g), g: clave_(g) })), r = ubicar(repartir(uni, mesas, info), uni, mesas, info); van.forEach(g => g.mesa = r.get(g.id) || 0);
  sienta(van.filter(g => !g.mesa), mesaId(NOV));
  S.elegidos.clear(); S.recien = new Set(libre.map(g => g.id)); guardaMesas(); keep(); S.recien = null; const f = sinMesa();
  toast(f.length ? `No alcanzaron los puestos: ${pers(personas(f))} sin mesa.` : "Listo: todos tienen mesa. Toca una para cambiar lo que quieras.")
}

/* ---------- pantalla ---------- */
const paso = (k, v, min, max, que) => `<div class="step"><button type="button" data-paso="${k}" data-d="-1" aria-label="Menos ${que}" ${v > min ? "" : "disabled"}>−</button><b class="num">${v}</b><button type="button" data-paso="${k}" data-d="1" aria-label="Más ${que}" ${v < max ? "" : "disabled"}>+</button></div>`;
const linea = (t, s, p) => `<div class="plus"><span class="grow"><b>${t}</b>${s ? `<span class="muted">${s}</span>` : ""}</span>${p}</div>`;
const conQuien = g => esc(g.nombre) + (seats(g) > 1 ? yPareja(g) : "");
/* los puestos de una mesa: quién va en cada uno */
const puestosDe = m => { const l = enMesa(m.id).flatMap(g => Array.from({ length: seats(g) }, (_, i) => ({ g, t: i ? g.pareja ? ini(g.pareja) : "+" : ini(g.nombre) }))); return [...l, ...Array(Math.max(0, cupo(m) - l.length - (m.nov ? 2 : 0))).fill(null)] };
/* dónde se corta la fila cuando la mesa tiene dos lados: nunca entre dos que van juntos. Deja k puestos en el primer lado, o uno menos si solo quedan parejas */
function dosLados(ss, k) {
  const u = []; ss.forEach(s => { const z = u[u.length - 1]; if (s && z && z[0] && z[0].g === s.g) z.push(s); else u.push([s]) });
  const a = [], b = []; u.forEach(x => (a.length + x.length <= k ? a : b).push(...x)); return [a, b]
}
const silla = (s, css = "") => s ? `<i data-g="${s.g.id}" title="${conQuien(s.g)}" class="seat on ${S.recien && S.recien.has(s.g.id) ? "pop" : ""}" style="${css}--c:${grp(s.g)[1]}">${s.t}</i>` : `<i class="seat" style="${css}"></i>`;
function mesaCard(m) {
  const u = ocupa(m), n = cupo(m), pick = S.elegidos.size, cabe = pick && libres(m) > 0, ss = puestosDe(m), q = `${u} de ${n}`, cl = `${cabe ? "can" : ""} ${u > n ? "pasada" : ""}`;
  const aria = `aria-label="${esc(nombreMesa(m))}, ${q}. ${cabe ? "Sentar acá" : "Abrir"}"`;
  if (m.nov) { const [iz, de] = dosLados(ss, Math.floor(ss.length / 2)); return `<button type="button" class="tbl nov ${cl}" data-mesa="${m.id}" ${aria}><span class="fila">${iz.map(s => silla(s)).join("")}<i class="seat on yo">${ini(W.a)}</i><i class="seat on yo">${ini(W.b)}</i>${de.map(s => silla(s)).join("")}</span><span class="top"><b>${esc(nombreMesa(m))}</b><span class="num">${q}</span></span></button>` }
  const N = ss.length, w = Math.min(21, 232 / N), [la, lb] = m.f === "l" ? dosLados(ss, Math.ceil(N / 2)) : [ss, []], a = la.length;
  return `<button type="button" class="tbl ${cl} ${m.f === "l" ? "larga" : ""}" data-mesa="${m.id}" ${aria}><span class="top"><b>${esc(nombreMesa(m))}</b><span class="num">${q}</span></span>${[...la, ...lb].map((s, i) => { let x, y;
    if (m.f === "l") { const f = i < a ? 0 : 1, j = f ? i - a : i, d = f ? N - a : a; x = 8 + (j + .5) / d * 84; y = f ? 82 : 18 } else { const r = i / N * Math.PI * 2 - Math.PI / 2; x = 50 + Math.cos(r) * 41; y = 50 + Math.sin(r) * 41 }
    return silla(s, `left:${x.toFixed(1)}%;top:${y.toFixed(1)}%;width:${(m.f === "l" ? Math.min(18, 160 / N) : w).toFixed(1)}%;`) }).join("")}</button>`
}
function porGrupo(l) { const o = [...MS().grupos.map(g => g.k), ""], de = g => GRP()[g.grupo] ? g.grupo : ""; return o.map(k => [k, l.filter(g => de(g) === k)]).filter(x => x[1].length) }
const chipG = (g, attr) => `<button type="button" class="chip who" ${attr}="${g.id}" ${attr === "data-elige" ? `aria-pressed="${S.elegidos.has(g.id)}"` : ""}><i style="--c:${grp(g)[1]}"></i>${conQuien(g)}</button>`;
function libresHTML(l) {
  return porGrupo(l).map(([k, x]) => { const [n, c] = GRP()[k], todos = x.every(g => S.elegidos.has(g.id));
    return `<details class="grupo" data-grupo="${k}" ${S.abiertos.has(k) ? "open" : ""}><summary><i style="--c:${c}"></i><b>${esc(n)}</b><span class="muted num">${pers(personas(x))}</span></summary><div class="chips"><button type="button" class="chip todos" data-eligeg="${k}">${todos ? "Soltar a todos" : "Elegir a todos"}</button>${x.map(g => chipG(g, "data-elige")).join("")}</div></details>` }).join("")
}
function mesasHTML() {
  if (!seatable().length) return `<div class="col">${head("Mesas", "", 1)}<div class="empty"><p>Todavía no hay a quién sentar.</p><p class="muted">Acá aparecen los invitados que van y los que respondieron tal vez.</p><button type="button" class="btn pri" data-tab="invitados" style="margin-top:14px">Ir a invitados</button></div></div>`;
  const cara = S.cara || "gente"; MS();
  return `<div class="col ${cara === "gente" ? "wide" : ""} mesas">${head("Mesas", cara === "gente" ? "Elige cuántas mesas y cuántas personas por mesa. La app los reparte por grupo y después cambias lo que quieras." : "Arrastra cada mesa a su lugar. Tócala para ver quién va.", 1)}
  <div class="chips" role="group" aria-label="Qué ver">${[["gente", "Quién va en cada una"], ["plano", "Plano del lugar"]].map(([k, l]) => `<button type="button" class="chip" data-cara="${k}" aria-pressed="${cara === k}">${l}</button>`).join("")}</div>
  ${cara === "gente" ? genteHTML() : planoHTML()}</div>`
}
function genteHTML() {
  const f = sinMesa(), nf = personas(f), tot = personas(seatable()) + 2, l = otras(), todas = MS().lista, cab = MS().lista.reduce((s, m) => s + cupo(m), 0), hay = todas.some(m => enMesa(m.id).length);
  const huecos = todas.reduce((s, m) => s + Math.max(0, libres(m)), 0), falta = nf - huecos, mas = Math.ceil(falta / W.sillas), pasadas = MS().lista.filter(m => libres(m) < 0).length, ne = personas(INV().filter(g => S.elegidos.has(g.id)));
  return `${lados(`<div class="box stack">${linea("Mesas", "Contando la de los novios", paso("n", l.length + 1, 2, MAXM + 1, "mesas"))}${linea("Personas por mesa", "Cada mesa se puede cambiar aparte", paso("sillas", W.sillas, 2, 20, "personas por mesa"))}
    <p class="num">${pers(tot)}, contándolos a ustedes, y ${cab} puestos.${falta > 0 ? ` <b class="rojo">Faltan ${falta} puestos.</b>` : ""}${pasadas ? ` <b class="rojo">${pasadas === 1 ? "Una mesa tiene" : `${pasadas} mesas tienen`} más gente que puestos.</b>` : ""}</p>
    ${falta > 0 && l.length + mas <= MAXM ? `<button type="button" class="btn sec" data-masmesas="${mas}">Agregar ${mas} ${mas === 1 ? "mesa" : "mesas"}</button>` : ""}
    ${!hay ? `<button type="button" class="btn pri" data-reparte="1">Repartir a todos</button>` : `${nf ? `<button type="button" class="btn pri" data-reparte="">Sentar ${nf === 1 ? "a la persona que falta" : `a las ${nf} que faltan`}</button>` : ""}<button type="button" class="btn sec" data-reparte="1">Repartir de nuevo</button>`}
    ${S.antes && S.antes.slug === S.slug ? `<button type="button" class="btn txt" id="deshacer">Deshacer ${S.antes.que}</button>` : ""}</div>
  <div class="stack" id="sinmesa">${between("<h3>Sin mesa</h3>", `<span class="muted num">${nf ? pers(nf) : ""}</span>`)}
    ${f.length ? `<p class="muted">${enPC() ? "Arrastra a cada uno a su mesa, o elige a varios y toca la mesa." : "También puedes elegir a mano: toca a una o más personas y después su mesa."}</p><div>${libresHTML(f)}</div>` : `<p class="muted">Todos tienen mesa.${enPC() ? " Para cambiar a alguien, arrástralo a otra mesa." : ""}</p>`}</div>`, `<div class="stack">${between("<h3>Las mesas</h3>", `<button type="button" class="lnk" data-tab="grupos">Editar los grupos</button>`)}
    <div class="legend">${porGrupo(seatable()).map(([k]) => `<span><i style="--c:${GRP()[k][1]}"></i>${esc(GRP()[k][0])}</span>`).join("")}</div>
    ${mesaCard(mesaId(NOV))}<div class="tables">${l.map(mesaCard).join("")}</div></div>
  <div class="pair"><button type="button" class="btn sec" data-masmesas="1">Agregar una mesa</button><button type="button" class="btn sec" id="vaciar" ${hay ? "" : "disabled"}>Vaciar las mesas</button></div>
  <p class="notice">Se sientan los que van a la comida, con su pareja, y los que respondieron tal vez. En la mesa de los novios la app sienta a la familia de los dos. Si quieren a otros ahí, los cambian, y al repartir de nuevo se quedan.</p>`, "mesero")}
  ${ne ? `<div class="elige"><span><b>${pers(ne)}</b> Toca la mesa donde van.</span><button type="button" id="suelta">Soltar</button></div>` : ""}`
}
/* pone en la mesa a los que quepan, en el orden en que vienen */
function sienta(l, m) { let n = 0; l.forEach(g => { if (g.mesa !== m.id && seats(g) <= libres(m)) { g.mesa = m.id; n++; (S.recien = S.recien || new Set()).add(g.id) } }); return n }

/* ---------- la hoja de una mesa ---------- */
function mesaSheet(id) {
  const m = mesaId(id); if (!m) return closeSheet(); const l = enMesa(m.id), u = ocupa(m), n = cupo(m), f = sinMesa(), y = S.mesa === m.id && $("#sheet").classList.contains("on") ? $("#sheet").scrollTop : 0; S.mesa = m.id;
  const op = MS().lista.filter(x => x !== m).map(x => `<option value="${x.id}">${esc(nombreMesa(x))} (${libres(x) > 0 ? libres(x) === 1 ? "1 libre" : `${libres(x)} libres` : "llena"})</option>`).join("");
  const deOtras = MS().lista.filter(x => x !== m && enMesa(x.id).length).map(x => `<optgroup label="${esc(nombreMesa(x))}">${enMesa(x.id).map(g => `<option value="${g.id}">${conQuien(g)}</option>`).join("")}</optgroup>`).join("");
  openSheet(`<div class="stack mesah"><div><h2>${esc(nombreMesa(m))}</h2><p class="muted num">${u} de ${n} puestos${u > n ? `. <b class="rojo">Sobran ${pers(u - n)}</b>` : ""}</p></div>
    ${m.nov ? `<p class="muted">Es larga y mira a las demás. Si la quieren solo para ustedes dos, déjenla en 2 puestos.</p>` : ""}
    ${linea("Puestos", m.nov ? "Contándolos a ustedes" : m.s ? "Distinta a las demás" : "Igual que las demás", paso("s", n, Math.max(2, u), 30, "puestos"))}
    <div><h3>Quién va</h3><div class="rows">${m.nov ? `<div class="row gst"><span class="gav" style="--c:var(--pri)">${ini(W.a)}</span><span class="grow"><b>${novios()}</b><span class="muted">Los novios</span></span></div>` : ""}${l.map(g => `<div class="row gst"><span class="gav" style="--c:${grp(g)[1]}">${ini(g.nombre)}</span><span class="grow"><b>${conQuien(g)}</b><span class="muted">${esc(grp(g)[0])}${g.respuesta === "quizas" ? ". Tal vez" : ""}</span></span><select class="mover" data-mover="${g.id}" aria-label="Cambiar de mesa a ${esc(g.nombre)}"><option value="" selected>Mover</option>${op}</select><button type="button" class="menos" data-saca="${g.id}" aria-label="Sacar a ${esc(g.nombre)}">−</button></div>`).join("") || (m.nov ? "" : `<p class="muted" style="padding:10px 0">Todavía no hay nadie.</p>`)}</div></div>
    <div class="stack"><h3>Agregar gente</h3>${n - u <= 0 ? `<p class="muted">La mesa está llena. Súmale puestos o saca a alguien.</p>` : `
      ${f.length ? porGrupo(f).map(([k, x]) => `<div><p class="muted" style="margin-bottom:8px">${esc(GRP()[k][0])}</p><div class="chips">${x.map(g => chipG(g, "data-suma")).join("")}</div></div>`).join("") : ""}
      ${deOtras ? `<label class="f">Traer a alguien de otra mesa<select id="traer"><option value="">Elegir</option>${deOtras}</select></label>` : ""}`}</div>
    <label class="f">Nombre de la mesa<input type="text" id="mnom" value="${esc(m.n)}" placeholder="${mesaNum(m)}" maxlength="24" autocomplete="off"></label>
    ${m.nov ? "" : `<div class="stack"><span class="f">Forma</span><div class="chips">${[["r", "Redonda"], ["l", "Larga"]].map(([k, t]) => `<button type="button" class="chip" data-forma="${k}" aria-pressed="${m.f === k}">${t}</button>`).join("")}</div></div><button type="button" class="btn txt" id="quitamesa">Quitar esta mesa</button>`}</div>`);
  $("#sheet").scrollTop = y
}
const refresca = () => { guardaMesas(); keep(); mesaSheet(S.mesa); S.recien = null };

/* ---------- los grupos ----------
   Pantalla propia en Invitados: los grupos según de quién son y, al tocar uno, su nombre, su lado y su gente. */
const LADOS = () => [["a", `De ${W.a}`], ["b", `De ${W.b}`], ["", "De los dos"]], esFam = n => +/famil|\bt[ií][oa]s|\bprim[oa]s|abuel|herman/i.test(n);
const enGrupo = k => INV().filter(g => (GRP()[g.grupo] ? g.grupo : "") === k), cuantosSon = l => pers(l.reduce((s, g) => s + 1 + +!!g.mas_uno, 0)), conSuPareja = g => esc(g.nombre) + yPareja(g);
const gruposHTML = () => { const sin = enGrupo("");
  return `<div class="col">${head("Grupos", usa("mesas") ? "La app sienta junta a la gente de un mismo grupo. Toca uno para ver y cambiar quiénes son." : "Toca uno para ver y cambiar quiénes son.", 1)}
  ${sin.length ? `<button type="button" class="row caja" data-gru=""><span class="grow"><b>${cuantosSon(sin)} sin grupo</b><span class="muted">Elige dónde va cada uno</span></span>${GO}</button>` : ""}
  <div class="trio">${LADOS().map(([l, t]) => [t, grupos().filter(g => (g.l || "") === l)]).filter(x => x[1].length).map(([t, l]) => `<div><h3>${esc(t)}</h3><div class="rows" style="margin-top:6px">${l.map(g => `<div class="row gfila"><button type="button" class="grow" data-gru="${g.k}"><i class="pinta" style="--c:${COLG[g.c % COLG.length]}"></i><span class="grow"><b>${esc(g.n)}</b><span class="muted">${(m => m.length ? cuantosSon(m) : "Todavía sin gente")(enGrupo(g.k))}</span></span></button><button type="button" class="xr" data-gq="${g.k}" aria-label="Quitar ${esc(g.n)}">×</button></div>`).join("")}</div></div>`).join("")}</div>
  ${grupos().length < 20 ? `<button type="button" class="btn sec" id="gmas">Agregar un grupo</button>` : ""}</div>` };
const ladoChips = l => `<div class="stack"><span class="f">De quién es</span><div class="chips">${LADOS().map(([k, t]) => `<button type="button" class="chip" data-gl="${k}" aria-pressed="${(l || "") === k}">${esc(t)}</button>`).join("")}</div></div>`;
function grupoSheet(k) {
  const y = $("#sheet").classList.contains("on") && S.edit && S.edit.gru === k ? $("#sheet").scrollTop : 0, g = grupos().find(x => x.k === k), l = enGrupo(k); S.edit = { gru: k };
  if (!g) openSheet(`<div class="stack"><div><h2>Sin grupo</h2><p class="muted">Elige el grupo de cada uno.</p></div>${l.length ? `<div class="rows">${l.map(x => `<div class="row" style="min-height:60px"><span class="grow"><b>${conSuPareja(x)}</b></span><select class="mover" data-gpara="${x.id}" aria-label="Grupo de ${esc(x.nombre)}"><option value="">Elegir</option>${grupos().map(z => `<option value="${z.k}">${esc(z.n)}</option>`).join("")}</select></div>`).join("")}</div>` : `<p>Todos tienen grupo.</p>`}</div>`);
  else openSheet(`<div class="stack"><h2 id="gtit">${esc(g.n)}</h2><label class="f">Nombre del grupo<input type="text" id="gnom" value="${esc(g.n)}" maxlength="40" autocomplete="off"></label>${ladoChips(g.l)}
    <div class="stack"><div class="entre"><h3>Quiénes son</h3><span class="muted">${l.length ? cuantosSon(l) : ""}</span></div><input type="search" class="solo" id="gadd" placeholder="Buscar a alguien para agregarlo" aria-label="Buscar a alguien para agregarlo" autocomplete="off"><div id="gaddl">${gAgrega("")}</div>
    ${l.length ? `<div class="rows">${l.map(x => `<div class="row" style="min-height:48px"><span class="grow"><b>${conSuPareja(x)}</b></span><button type="button" class="lnk" data-gpone="${x.id}" data-k="" aria-label="Sacar a ${esc(x.nombre)}">Sacar</button></div>`).join("")}</div>` : ""}</div>
    <div><button type="button" class="btn txt" id="gquita">Quitar este grupo</button>${l.length ? `<p class="muted" style="text-align:center">Su gente sigue invitada, sin grupo.</p>` : ""}</div></div>`);
  $("#sheet").scrollTop = y
}
function quitaGrupo() { const l = MS().grupos, i = l.findIndex(g => g.k === S.edit.gru); if (i < 0) return; const [g] = l.splice(i, 1); saveSoon({ mesas: MS() }); closeSheet(); keep(); toast(`Quitaste ${g.n}.`) }
/* a quién agregar: lo que se busca o, si no se busca nada, los que no tienen grupo */
function gAgrega(q) {
  const k = S.edit.gru, n = norma(q), l = (n ? INV().filter(g => g.grupo !== k && n.split(" ").every(p => norma(`${g.nombre} ${g.pareja}`).includes(p))) : enGrupo("")).slice(0, 6);
  return l.length ? `<div class="rows inset">${l.map(g => `<div class="row" style="min-height:52px"><span class="grow"><b>${conSuPareja(g)}</b><span class="muted">${esc(grp(g)[0])}</span></span><button type="button" class="lnk" data-gpone="${g.id}" data-k="${k}" aria-label="Agregar a ${esc(g.nombre)}">Agregar</button></div>`).join("")}</div>` : n ? `<p class="muted">No hay nadie más con ese nombre.</p>` : ""
}
async function gMueve(id, k) { const de = S.edit.gru; await flush(); await act(() => datosInv(deId(id), { grupo: k })); if ($("#sheet").classList.contains("on")) grupoSheet(de) }
function grupoNuevo() { S.edit = { nuevo: 1, l: "" }; openSheet(`<div class="stack"><h2>Agregar un grupo</h2><label class="f">Nombre del grupo<input type="text" id="gnuevo" placeholder="Por ejemplo, Primos de ${esc(W.a)}" maxlength="40" autocomplete="off"></label>${ladoChips("")}<button type="button" class="btn pri" id="gcrea">Crear y elegir a su gente</button></div>`); $("#gnuevo").focus() }

/* ---------- plano del lugar, en metros ---------- */
const COSAS = { pista: ["Pista de baile", 6, 5], dj: ["DJ", 2.6, 1], barra: ["Barra", 3.6, 1], postres: ["Postres", 3, 1], torta: ["Torta", 1.2, 1.2], entrada: ["Entrada", 2.4, .6], fotos: ["Fotos", 2.4, 2], otro: ["Otro", 2, 2] };
/* medidas de referencia: 60 cm de borde por persona y 50 cm para cada silla */
function medida(m) {
  const n = cupo(m); if (m.nov) { const w = Math.max(2, n * .6), h = 1.35; return m.g ? { w: h, h: w } : { w, h } }
  if (m.f === "l") { const w = Math.max(1.2, Math.ceil(n / 2) * .6), h = 1.8; return m.g ? { w: h, h: w } : { w, h } }
  return { r: Math.max(.6, n * .6 / Math.PI / 2) + .5 }
}
const cuerpo = p => p.id ? { x: p.x, y: p.y, ...medida(p) } : p, radio = a => a.r || Math.hypot(a.w, a.h) / 2;
function choca(a, b, aire = 0) {
  if (a.r && b.r) return Math.hypot(a.x - b.x, a.y - b.y) < a.r + b.r + aire - .02;
  if (a.r || b.r) { const c = a.r ? a : b, q = a.r ? b : a, dx = Math.max(0, Math.abs(c.x - q.x) - q.w / 2), dy = Math.max(0, Math.abs(c.y - q.y) - q.h / 2); return Math.hypot(dx, dy) < c.r + aire - .02 }
  return Math.abs(a.x - b.x) < (a.w + b.w) / 2 + aire - .02 && Math.abs(a.y - b.y) < (a.h + b.h) / 2 + aire - .02
}
const media = a => a.r ? [a.r, a.r] : [a.w / 2, a.h / 2];
const adentro = p => { const { w, h } = MS().sala, [a, b] = media(cuerpo(p)), t = (v, m, d) => Math.max(Math.min(m, d / 2), Math.min(d - Math.min(m, d / 2), v)); p.x = t(p.x, a, w); p.y = t(p.y, b, h) };
/* la de los novios va al medio del lugar, frente a la pista. Las demás, en filas alrededor, con pasillo entre ellas y contra las paredes. Lo demás se queda donde lo pusieron. */
function ordenar(todas) {
  const M = MS(), s = M.sala, nov = mesaId(NOV); if (nov.x == null) { const p = M.cosas.find(c => c.k === "pista"); nov.x = p ? p.x : s.w / 2; nov.y = p ? p.y + p.h / 2 + 1.5 : s.h / 2; adentro(nov) }
  const mueve = otras().filter(m => todas || m.x == null); if (!mueve.length) return; const quietas = [...M.cosas, nov, ...otras().filter(m => !mueve.includes(m))].map(cuerpo);
  const R = Math.max(...mueve.map(m => radio(cuerpo({ ...m, x: 0, y: 0 })))), pista = M.cosas.find(c => c.k === "pista") || { x: s.w / 2, y: s.h / 2 };
  const sitios = (aire, pared) => { const d = R * 2 + aire, w = s.w - pared * 2, nc = Math.max(1, Math.floor((w + aire) / d)), nf = Math.max(1, Math.floor((s.h - pared * 2 + aire) / d)), dx = nc > 1 ? Math.min(d * 1.25, (w - R * 2) / (nc - 1)) : 0, o = [];
    for (let f = 0; f < nf; f++) for (let c = 0; c < nc; c++) { const q = { x: s.w / 2 + (c - (nc - 1) / 2) * dx, y: s.h - pared - R - (nf - 1 - f) * d, r: R }; if (!quietas.some(z => choca(q, z, .3))) o.push(q) } return o };
  let l = []; for (const [aire, pared] of [[1, .9], [.7, .6], [.4, .3], [.1, .2]]) { l = sitios(aire, pared); while (l.length < mueve.length && !s.fija && s.h < 80) { s.h++; l = sitios(aire, pared) } if (l.length >= mueve.length) break }
  l.sort((a, b) => Math.hypot(a.x - pista.x, a.y - pista.y) - Math.hypot(b.x - pista.x, b.y - pista.y)); l = l.slice(0, mueve.length).sort((a, b) => Math.abs(a.y - b.y) > .1 ? a.y - b.y : a.x - b.x);
  mueve.forEach((m, i) => { const q = l[i] || { x: s.w / 2, y: s.h - R }; m.x = +q.x.toFixed(2); m.y = +q.y.toFixed(2); adentro(m) }); if (todas) S.mal = l.length < mueve.length
}
const piezas = () => [...MS().cosas.map((c, i) => ["c" + i, c]), ...MS().lista.map(m => ["m" + m.id, m])], pieza = k => (piezas().find(x => x[0] === k) || [])[1];
function chocan() { const l = piezas().map(([k, p]) => [k, cuerpo(p)]), r = new Set(); l.forEach(([k, a], i) => l.slice(i + 1).forEach(([j, b]) => { if (choca(a, b)) { r.add(k); r.add(j) } })); return r }
function dibujo(p, col) {
  if (!p.id) { const s = Math.min(.62, p.w / (COSAS[p.k][0].length * .56), p.h * .6), g = p.h > p.w * 1.6 ? Math.min(.62, p.h / (COSAS[p.k][0].length * .56), p.w * .6) : 0; return `<rect x="${-p.w / 2}" y="${-p.h / 2}" width="${p.w}" height="${p.h}" rx=".15" fill="${col.cosa}" stroke="${col.linea}" stroke-width=".04"/><text ${g ? 'transform="rotate(-90)"' : ""} font-size="${(g || s).toFixed(2)}" y="${((g || s) * .35).toFixed(2)}" fill="${col.tinta}">${COSAS[p.k][0]}</text>` }
  const c = medida(p), ss = puestosDe(p), q = (x, y, s) => `<circle cx="${x.toFixed(2)}" cy="${y.toFixed(2)}" r=".2" fill="${s === "yo" ? col.pri : s ? grp(s.g)[1] : "#fff"}" stroke="${s ? "none" : col.linea}" stroke-width=".05"/>`, n = otras().indexOf(p) + 1;
  if (c.r) { const r = c.r - .5; return `${ss.map((s, i) => { const a = i / ss.length * Math.PI * 2 - Math.PI / 2; return q(Math.cos(a) * (r + .27), Math.sin(a) * (r + .27), s) }).join("")}<circle r="${r.toFixed(2)}" fill="#fff" stroke="${col.pri}" stroke-width=".07"/><text font-size=".78" font-weight="700" y=".27" fill="${col.pri}">${n}</text>` }
  const w = p.g ? c.h : c.w, giro = p.g ? ' transform="rotate(90)"' : "";
  if (p.nov) { const [iz, de] = dosLados(ss, Math.floor(ss.length / 2)), f = [...iz, "yo", "yo", ...de]; /* se sientan mirando a las mesas, con la pista a la espalda */ return `<g${giro}>${f.map((s, i) => q((i + .5) / f.length * w - w / 2, -.42, s)).join("")}<rect x="${-w / 2}" y="-.17" width="${w}" height=".8" rx=".12" fill="${col.pri}"/><text font-size=".5" font-weight="700" y=".41" fill="#fff">Novios</text></g>` }
  const [la, lb] = dosLados(ss, Math.ceil(ss.length / 2)), a = la.length; return `<g${giro}>${[...la, ...lb].map((s, i) => { const f = i < a ? 0 : 1, j = f ? i - a : i, d = f ? ss.length - a : a; return q((j + .5) / d * w - w / 2, f ? .65 : -.65, s) }).join("")}<rect x="${-w / 2}" y="-.4" width="${w}" height=".8" rx=".1" fill="#fff" stroke="${col.pri}" stroke-width=".07"/></g><text font-size=".7" font-weight="700" y=".25" fill="${col.pri}">${n}</text>`
}
const colores = () => { const c = getComputedStyle(document.body), v = k => c.getPropertyValue(k).trim(); return { pri: v("--pri") || "#1f5a43", cosa: "#e9e6df", linea: "#b9b4a8", tinta: "#55524b" } };
const NOMBRE = p => p.id ? `${nombreMesa(p)}, ${ocupa(p)} de ${cupo(p)}` : COSAS[p.k][0];
function salaSVG(vivo) { const { w, h } = MS().sala, col = colores(), mal = vivo ? chocan() : new Set(); let r = ""; for (let i = 1; i < w; i++) r += `M${i} 0V${h}`; for (let i = 1; i < h; i++) r += `M0 ${i}H${w}`;
  return `<rect width="${w}" height="${h}" fill="#fbfaf7"/><path d="${r}" stroke="#ece9e1" stroke-width=".03"/>${piezas().map(([k, p]) => `<g ${vivo ? `class="pz ${S.pz === k ? "sel" : ""} ${mal.has(k) ? "mal" : ""}" data-pz="${k}" tabindex="0" role="button" aria-label="${esc(NOMBRE(p))}"` : ""} transform="translate(${p.x} ${p.y})">${vivo ? (c => c.r ? `<circle class="aro" r="${c.r}"/>` : `<rect class="aro" x="${-c.w / 2 - .1}" y="${-c.h / 2 - .1}" width="${c.w + .2}" height="${c.h + .2}" rx=".2"/>`)(cuerpo(p)) : ""}${dibujo(p, col)}</g>`).join("")}<rect width="${w}" height="${h}" fill="none" stroke="#8d887c" stroke-width=".12"/>` }
function planoHTML() {
  const m = MS(); ordenar(m.lista.every(x => x.x == null)); const { w, h } = m.sala, mal = chocan().size;
  return `${lados(`<div class="plano" id="plano" style="--w:${w};--h:${h}"><svg viewBox="0 0 ${w} ${h}" text-anchor="middle" font-family="Inter,system-ui,sans-serif">${salaSVG(1)}</svg></div>
  <div id="pzinfo">${pzInfo(mal)}</div>`, `
  <div class="box stack">${linea("Ancho del lugar", "En metros", paso("w", w, 6, 60, "ancho"))}${linea("Largo del lugar", "En metros", paso("h", h, 6, 80, "largo"))}
    <div><p class="muted" style="margin-bottom:8px">Agregar al plano</p><div class="chips">${Object.entries(COSAS).filter(([k]) => k === "otro" || k === "barra" || !m.cosas.some(c => c.k === k)).map(([k, v]) => `<button type="button" class="chip" data-cosa="${k}">${v[0]}</button>`).join("")}</div></div>
    <button type="button" class="btn sec" id="ordena">Ordenar las mesas solas</button></div>
  <button type="button" class="btn pri" id="mandaplano">Mandar el plano a la banquetera</button>
  <p class="notice">Es una propuesta con medidas de referencia. Pídanle al lugar o a la banquetera el tamaño real del salón y de sus mesas, y que ellos confirmen cómo quedan.</p>`, "planito")}`
}
function pzInfo(mal = chocan().size) {
  const p = S.pz && pieza(S.pz), av = mal ? `<p class="rojo">${S.mal ? "No caben todas con este tamaño. Agranda el lugar o usa menos mesas." : "Lo marcado en rojo está muy junto. Sepáralo para que se pueda pasar."}</p>` : "";
  if (!p) return av || `<p class="muted">Cada cuadro es un metro.</p>`;
  return `<div class="box stack">${av}<div class="plus"><span class="grow"><b>${esc(p.id ? nombreMesa(p) : COSAS[p.k][0])}</b><span class="muted num">${p.id ? `${ocupa(p)} de ${cupo(p)} puestos` : `${p.w} por ${p.h} metros`}</span></span>${p.id ? `<button type="button" class="btn sec chico" data-abre="${p.id}">Ver quién va</button>` : ""}</div>
  ${p.id ? "" : linea("Ancho", "", paso("cw", p.w, .6, 30, "ancho")) + linea("Largo", "", paso("ch", p.h, .6, 30, "largo"))}
  ${p.id && !(p.nov || p.f === "l") ? "" : `<div class="pair"><button type="button" class="btn sec" id="gira">Girar</button>${p.id ? "" : `<button type="button" class="btn sec" id="quitacosa">Quitar</button>`}</div>`}</div>`
}
function pintaPlano() { const s = $("#plano svg"); if (s) { s.innerHTML = salaSVG(1); $("#pzinfo").innerHTML = pzInfo() } }
/* arrastrar: se mueve de a 25 cm. Sin moverse, es un toque y la elige */
let lleva = null;
document.addEventListener("pointerdown", e => {
  const g = e.target.closest && e.target.closest("[data-pz]"); if (!g || e.button) return; const p = pieza(g.dataset.pz), r = $("#plano svg").getBoundingClientRect(); if (!p) return;
  lleva = { k: g.dataset.pz, p, e: MS().sala.w / r.width, x: e.clientX, y: e.clientY, px: p.x, py: p.y, id: e.pointerId, m: false }
});
addEventListener("pointermove", e => {
  if (!lleva || e.pointerId !== lleva.id) return; const l = lleva, dx = e.clientX - l.x, dy = e.clientY - l.y; if (!l.m && Math.hypot(dx, dy) < 5) return; l.m = true;
  const c = v => Math.round(v * 4) / 4; l.p.x = c(l.px + dx * l.e); l.p.y = c(l.py + dy * l.e); adentro(l.p); const g = $(`[data-pz="${l.k}"]`); if (!g) return; g.setAttribute("transform", `translate(${l.p.x} ${l.p.y})`); g.classList.add("sel");
  const mal = chocan(); $$("[data-pz]").forEach(x => x.classList.toggle("mal", mal.has(x.dataset.pz)))
});
const suelta = e => { if (!lleva || e.pointerId !== lleva.id) return; const l = lleva; lleva = null; if (e.type === "pointercancel" && !l.m) return; S.pz = !l.m && S.pz === l.k ? null : l.k; if (l.m) { S.mal = false; guardaMesas() } pintaPlano() };
addEventListener("pointerup", suelta); addEventListener("pointercancel", suelta);
document.addEventListener("touchstart", e => { if (e.target.closest && e.target.closest("[data-pz]")) e.preventDefault() }, { passive: false }); /* el dedo sobre una mesa la mueve; fuera de ellas, baja la página */
document.addEventListener("keydown", e => {
  const g = e.target.closest && e.target.closest("[data-pz]"); if (!g) return; const k = g.dataset.pz, p = pieza(k), d = { ArrowLeft: [-.25, 0], ArrowRight: [.25, 0], ArrowUp: [0, -.25], ArrowDown: [0, .25] }[e.key];
  if (!d && e.key !== "Enter" && e.key !== " ") return; e.preventDefault(); S.pz = k; if (d) { p.x += d[0]; p.y += d[1]; adentro(p); guardaMesas() } pintaPlano(); const n = $(`[data-pz="${k}"]`); if (n) n.focus()
});
/* la imagen para la banquetera: el plano y, debajo, cada mesa con su gente */
function laminaSVG(nombres_) {
  const M = MS(), A = 1600, mg = 70, k = Math.min((A - mg * 2) / M.sala.w, 1500 / M.sala.h), pw = M.sala.w * k, ph = M.sala.h * k, col = colores(), f = 'font-family="Helvetica,Arial,sans-serif"', y0 = 190 + ph + 70; let s = "", alto = y0;
  const cols = 4, cw = (A - mg * 2) / cols, y = Array(cols).fill(y0), corta = (t, n) => t.length > n ? t.slice(0, n - 1) + "…" : t;
  M.lista.forEach((m, i) => { if (i && !(i % cols)) y.fill(Math.max(...y)); const l = !nombres_ ? [] : [...(m.nov ? [W.a, W.b] : []), ...enMesa(m.id).flatMap(g => seats(g) > 1 ? [g.nombre, g.pareja || `Pareja de ${g.nombre}`] : [g.nombre])], c = i % cols, x = mg + c * cw; let t = y[c];
    s += `<text x="${x}" y="${t}" font-size="24" font-weight="700" fill="${col.pri}">${esc(corta(m.n && !m.nov ? `${mesaNum(m)}, ${m.n}` : nombreMesa(m), 26))}</text><text x="${x}" y="${t + 26}" font-size="19" fill="#77736c">${pers(ocupa(m))}, ${cupo(m)} puestos</text>`; t += 54; l.forEach(n => { s += `<text x="${x}" y="${t}" font-size="21" fill="#161514">${esc(corta(n, 30))}</text>`; t += 28 }); y[c] = t + 30 });
  alto = Math.max(...y) + 30;
  return { A, alto: Math.ceil(alto), svg: `<svg xmlns="http://www.w3.org/2000/svg" width="${A}" height="${Math.ceil(alto)}" viewBox="0 0 ${A} ${Math.ceil(alto)}" ${f}><rect width="100%" height="100%" fill="#fff"/><text x="${mg}" y="92" font-size="46" font-weight="700" fill="${col.pri}">Mesas de ${novios()}</text><text x="${mg}" y="138" font-size="25" fill="#55524b">${esc(fdate().replace(/^./, c => c.toUpperCase()))}. ${pers(personas(seatable()) + 2)}, ${M.lista.length} mesas con la de los novios. Lugar de ${M.sala.w} por ${M.sala.h} metros, medidas de referencia.</text><g transform="translate(${(A - pw) / 2} 180) scale(${k})" text-anchor="middle">${salaSVG(0)}</g>${s}</svg>` }
}
async function lamina(n) { const L = laminaSVG(n), i = new Image(); i.src = "data:image/svg+xml;charset=utf-8," + encodeURIComponent(L.svg); await i.decode(); const c = document.createElement("canvas"); c.width = L.A; c.height = L.alto; c.getContext("2d").drawImage(i, 0, 0); return new Promise((ok, no) => c.toBlob(b => b ? ok(b) : no(new Error("sin imagen")), "image/png")) }
async function planoSheet(con = true) {
  openSheet(`<div class="stack"><div><h2>Plano para la banquetera</h2><p class="muted">Una imagen con el plano y cada mesa. La mandas tú, por WhatsApp o correo.</p></div><div class="lamina" id="lamina"></div><label class="check"><input type="checkbox" id="connom" ${con ? "checked" : ""}>Incluir el nombre de cada invitado</label><button type="button" class="btn pri" id="planofoto" disabled>Compartir o descargar</button></div>`);
  try { const b = await lamina(con); if (!$("#lamina")) return; S.lamina = new File([b], "plano-de-mesas.png", { type: "image/png" }); const u = URL.createObjectURL(b); $("#lamina").innerHTML = `<img src="${u}" alt="Plano de las mesas">`; $("#planofoto").disabled = false } catch (e) { toast("No se pudo armar la imagen. Prueba de nuevo.") }
}
async function mandaPlano() {
  const f = S.lamina; if (!f) return; if (navigator.canShare && navigator.canShare({ files: [f] }) && matchMedia("(pointer:coarse)").matches) { try { await navigator.share({ files: [f] }); return } catch (e) { if (e.name === "AbortError") return } }
  const a = document.createElement("a"); a.href = URL.createObjectURL(f); a.download = f.name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 4000); toast("Imagen descargada.")
}

/* ---------- toques ---------- */
function quitaMesa(m) { INV().forEach(g => { if (g.mesa === m.id) g.mesa = 0 }); MS().lista = MS().lista.filter(x => x !== m); S.pz = null }
function sumaMesas(n) { const l = MS().lista; for (; n > 0 && otras().length < MAXM; n--) { let id = 1; while (l.some(m => m.id === id)) id++; l.push({ id, s: null, n: "", f: "r" }) } }
function mesasClic(t) {
  const d = t.dataset, por = id => INV().find(g => g.id === id);
  if (d.cara) { S.cara = d.cara; S.pz = null; keep(); scrollTo(0, 0); return true }
  if (d.paso) {
    const s = +d.d, M = MS(), p = S.pz && pieza(S.pz);
    if (d.paso === "n") { if (s > 0) sumaMesas(1); else { const l = otras(), m = [...l].reverse().find(x => !enMesa(x.id).length) || l[l.length - 1]; if (enMesa(m.id).length) antes("el cambio de mesas"); quitaMesa(m) } }
    else if (d.paso === "sillas") saveSoon({ sillas: Math.max(2, Math.min(20, W.sillas + s)) });
    else if (d.paso === "s") { const m = mesaId(S.mesa), n = Math.max(2, cupo(m) + s); m.s = n === W.sillas ? null : n; if (m.nov) m.solos = n === 2 ? 1 : 0; refresca(); return true }
    else if (d.paso === "w" || d.paso === "h") { const k = d.paso; M.sala[k] = Math.max(6, M.sala[k] + s); M.sala.fija = 1; [...M.lista, ...M.cosas].forEach(adentro) }
    else if (p) { const k = d.paso === "cw" ? "w" : "h"; p[k] = Math.max(.6, Math.round((p[k] + s * (p[k] + s * .1 > 2 ? .5 : .2)) * 10) / 10); adentro(p); guardaMesas(); pintaPlano(); return true }
    guardaMesas(); keep(); return true
  }
  if (d.masmesas) { sumaMesas(+d.masmesas); guardaMesas(); keep(); return true }
  if (d.reparte != null) { repartirMesas(!!d.reparte); return true }
  if (t.id === "deshacer") { deshacer(); return true }
  if (t.id === "vaciar") { antes("el vaciado"); INV().forEach(g => { g.mesa = 0 }); S.elegidos.clear(); guardaMesas(); keep(); toast("Mesas vacías."); return true }
  if (d.elige) { S.elegidos.has(d.elige) ? S.elegidos.delete(d.elige) : S.elegidos.add(d.elige); keep(); return true }
  if (d.eligeg != null) { const l = (porGrupo(sinMesa()).find(x => x[0] === d.eligeg) || [0, []])[1], ya = l.every(g => S.elegidos.has(g.id)); l.forEach(g => ya ? S.elegidos.delete(g.id) : S.elegidos.add(g.id)); keep(); return true }
  if (t.id === "suelta") { S.elegidos.clear(); keep(); return true }
  if (d.mesa) {
    const m = mesaId(d.mesa); if (!S.elegidos.size) { mesaSheet(m.id); return true } const l = sinMesa().filter(g => S.elegidos.has(g.id)), n = sienta(l, m); if (!n) { toast(`En ${nombreMesa(m)} no caben.`); return true }
    l.forEach(g => { if (g.mesa === m.id) S.elegidos.delete(g.id) }); guardaMesas(); keep(); S.recien = null; if (S.elegidos.size) toast(`No cupieron todos: ${S.elegidos.size === 1 ? "queda" : "quedan"} ${pers(personas(sinMesa().filter(g => S.elegidos.has(g.id))))} por sentar.`); return true
  }
  if (d.suma) { const g = por(d.suma), m = mesaId(S.mesa); if (!sienta([g], m)) toast(`${g.nombre} va con su pareja y queda un solo puesto.`); refresca(); return true }
  if (d.saca) { const g = por(d.saca); g.mesa = 0; refresca(); toast(`${g.nombre} quedó sin mesa.`); return true }
  if (d.forma) { mesaId(S.mesa).f = d.forma; refresca(); return true }
  if (t.id === "quitamesa") { const m = mesaId(S.mesa); antes("la mesa que quitaste"); quitaMesa(m); closeSheet(); guardaMesas(); keep(); return true }
  if (d.gru != null) { grupoSheet(d.gru); return true }
  if (d.gq) { const l = enGrupo(d.gq), g = grupos().find(x => x.k === d.gq); S.edit = { gru: d.gq }; if (l.length) openSheet(`<div class="stack"><div><h2>Quitar ${esc(g.n)}</h2><p class="muted">Tiene ${cuantosSon(l)}. Siguen en la lista, pero sin grupo.</p></div><button type="button" class="btn pri" id="gquita">Quitar el grupo</button><button type="button" class="btn txt" data-gru="${g.k}">Ver quiénes son</button></div>`); else quitaGrupo(); return true }
  if (t.id === "gmas") { grupoNuevo(); return true }
  if (t.id === "gcrea") { const n = $("#gnuevo").value.trim(); if (!n) { $("#gnuevo").focus(); toast("Falta el nombre del grupo."); return true } const ya = gruposDe(n), k = grupoClave(n); if (!ya) grupos().find(g => g.k === k).l = S.edit.l; saveSoon({ mesas: MS() }); keep(); grupoSheet(k); return true }
  if (d.gl != null) { if (!S.edit.nuevo) { MS(); grupos().find(g => g.k === S.edit.gru).l = d.gl; saveSoon({ mesas: MS() }); keep() } S.edit.l = d.gl; $$("[data-gl]").forEach(x => x.setAttribute("aria-pressed", x === t)); return true }
  if (d.gpone) { t.disabled = true; gMueve(d.gpone, d.k); return true }
  if (t.id === "gquita") { quitaGrupo(); return true }
  if (d.abre) { mesaSheet(+d.abre); return true }
  if (d.cosa) { const [, w, h] = COSAS[d.cosa], M = MS(), p = { k: d.cosa, x: M.sala.w / 2, y: M.sala.h / 2, w, h }; const l = piezas().map(x => cuerpo(x[1])); fuera: for (let y = h / 2 + .3; y < M.sala.h - h / 2; y += .5) for (let x = w / 2 + .3; x < M.sala.w - w / 2; x += .5) if (!l.some(q => choca({ x, y, w, h }, q, .1))) { p.x = x; p.y = y; break fuera } M.cosas.push(p); S.pz = "c" + (M.cosas.length - 1); guardaMesas(); keep(); return true }
  if (t.id === "ordena") { ordenar(true); S.pz = null; guardaMesas(); keep(); return true }
  if (t.id === "gira") { const p = pieza(S.pz); if (p.id) p.g = p.g ? 0 : 1; else [p.w, p.h] = [p.h, p.w]; adentro(p); guardaMesas(); pintaPlano(); return true }
  if (t.id === "quitacosa") { MS().cosas.splice(+S.pz.slice(1), 1); S.pz = null; guardaMesas(); keep(); return true }
  if (t.id === "mandaplano") { planoSheet(); return true }
  if (t.id === "planofoto") { mandaPlano(); return true }
  return false
}
document.addEventListener("toggle", e => { const k = e.target.dataset && e.target.dataset.grupo; if (k != null) S.abiertos[e.target.open ? "add" : "delete"](k) }, true);
document.addEventListener("change", e => {
  const el = e.target, d = el.dataset;
  if (d.mover && el.value) { const g = INV().find(x => x.id === d.mover), m = mesaId(el.value); if (!sienta([g], m)) toast(`En ${nombreMesa(m)} no ${seats(g) > 1 ? "caben los dos" : "cabe"}.`); else toast(`${g.nombre} pasó a ${nombreMesa(m)}.`); return refresca() }
  if (el.id === "traer" && el.value) { const g = INV().find(x => x.id === el.value); if (!sienta([g], mesaId(S.mesa))) toast(`${g.nombre} va con su pareja y queda un solo puesto.`); return refresca() }
  if (el.id === "mnom") { keep(); return }
  if (d.gpara) return el.value && gMueve(d.gpara, el.value);
  if (el.id === "gnom") return keep();
  if (el.id === "connom") planoSheet(el.checked)
});
document.addEventListener("input", e => { const el = e.target, d = el.dataset; if (el.id === "mnom") { mesaId(S.mesa).n = el.value.trim(); saveSoon({ mesas: MS() }) } if (el.id === "gnom") { const g = MS().grupos.find(x => x.k === S.edit.gru); g.n = el.value.trim() || "Grupo sin nombre"; g.fam = esFam(g.n); $("#gtit").textContent = g.n; saveSoon({ mesas: MS() }) } if (el.id === "gadd") $("#gaddl").innerHTML = gAgrega(el.value) });
