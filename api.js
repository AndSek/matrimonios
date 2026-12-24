/* Capa de datos. La app llama siempre a las mismas funciones (las de supabase/001_base.sql).
   Si config.js trae la base, van a Supabase. Si no, las resuelve LOCAL, que guarda en este navegador
   y sigue las mismas reglas que el SQL. Si se cambia una regla, se cambia en los dos lados. */
const LOCAL = (() => {
  const K = "mat_local_db";
  const aque = v => ["cena", "fiesta"].includes(v) ? v : "comida"; /* comida: a todo; cena: sin la ceremonia; fiesta: solo la fiesta */
  const rd = () => { const d = JSON.parse(localStorage.getItem(K) || '{"m":{}}'); for (const s in d.m) d.m[s].invitados.forEach(alDia); return d };
  /* las listas de la primera versión guardaban cuántos iban, sin decir si la invitación era para dos */
  const alDia = i => { if (i.acompanantes > 0 && (!i.mas_uno || i.acompanantes > 1)) { i.mas_uno = true; i.acompanantes = 1 } };
  const wr = d => localStorage.setItem(K, JSON.stringify(d));
  const uid = () => crypto.randomUUID();
  const err = m => { throw new Error(m) };
  const txt = (v, n) => String(v == null ? "" : v).trim().slice(0, n);
  const get = (d, slug) => d.m[slug] || err("No encontramos ese matrimonio.");
  const own = (d, slug, clave) => { const w = get(d, slug); if (w.clave !== clave) err("Este link no permite editar."); return w };
  const slugify = s => s.normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "novios";
  const CAMPOS = ["a", "b", "fecha", "diseno", "color", "letra", "lugar", "direccion", "dress", "nota", "horario", "historia", "parte", "mensaje_gracias", "sillas", "guia", "limite", "preguntas", "faq", "avisos", "album", "mesas", "costos", "plan"];
  const SOLO_NOVIOS = ["mesas", "costos", "plan"];
  const recibido = (w, id) => w.aportes.filter(x => x.regalo_id === id).reduce((s, x) => s + x.monto, 0);
  /* "si" y "no" cierran la respuesta del invitado; "quizas" sigue abierta */
  /* cuántos puestos ocupa en su mesa. A quien respondió tal vez y va con su pareja se le guardan los dos, para que nunca queden separados */
  const puestos = i => 1 + (i.respuesta === "si" ? i.acompanantes : i.respuesta === "quizas" && i.mas_uno ? 1 : 0);
  const cerrada = i => i.respuesta === "si" || i.respuesta === "no";
  /* lo que se pregunta al confirmar. d y p: dietas del invitado y de su pareja; dt y pt: sus alergias; bus y aloja: "si", "no" o "" */
  const DIETAS = ["vegetariana", "vegana", "gluten", "lactosa"];
  const limpia = (x, dos) => { x = x && typeof x === "object" ? x : {}; const l = v => DIETAS.filter(k => Array.isArray(v) && v.includes(k)), sn = v => v === "si" || v === "no" ? v : ""; return { d: l(x.d), dt: txt(x.dt, 120), p: dos ? l(x.p) : [], pt: dos ? txt(x.pt, 120) : "", bus: sn(x.bus), aloja: sn(x.aloja) } };
  /* cada grupo junta su regalo con su propio link: qué regalan, cuánto llevan y entre cuántos, sin nombres */
  const colecta = (w, c) => { const l = w.aportes.filter(x => x.colecta_id === c.id); return { id: c.id, nombre: c.nombre, regalo_id: c.regalo_id, quien: c.quien, total: l.reduce((s, x) => s + x.monto, 0), n: l.length } };
  /* los viajes que ofrecen los invitados: los ven los novios y quien entró con su link y confirmó */
  const vans = (w, yo) => (w.vans || []).map(v => ({ v, i: w.invitados.find(x => x.id === v.inv) })).filter(x => x.i && x.i.respuesta === "si").map(({ v, i }) => ({ id: v.id, nombre: i.nombre, desde: v.desde, hora: v.hora, puestos: v.puestos, fono: v.fono, mio: v.inv === yo }));
  const hoyCl = () => new Intl.DateTimeFormat("en-CA", { timeZone: "America/Santiago" }).format(new Date());
  const mesaDe = (w, id) => { const l = w.mesas && w.mesas.lista || [], m = l.find(x => x.id === id); return m ? m.n || (m.nov ? "Mesa de los novios" : `Mesa ${l.filter(x => !x.nov).indexOf(m) + 1}`) : `Mesa ${id}` };
  const conEl = (w, i, id) => [...(id === 200 ? [`${w.a} y ${w.b}`] : []), ...w.invitados.filter(x => x.mesa === id && x.id !== i.id && x.respuesta === "si").map(x => x.nombre + (x.acompanantes && x.pareja ? " y " + x.pareja : ""))];
  const fono = v => txt(v, 40).replace(/\D/g, "").slice(0, 15);
  function vista(w, disp, priv) {
    const m = {}; ["slug", ...CAMPOS, "modo_prueba", "ejemplo"].forEach(k => { if (!SOLO_NOVIOS.includes(k) || priv) m[k] = w[k] });
    const o = {
      m,
      regalos: w.regalos.map(g => ({ ...g, recibido: recibido(w, g.id), quienes: priv ? w.aportes.filter(x => x.regalo_id === g.id && x.nombre).map(x => x.nombre) : [] })),
      canciones: w.canciones.map(c => ({ id: c.id, titulo: c.titulo, artista: c.artista, votos: c.votos.length, mio: c.votos.includes(disp) })),
      yo_regale: w.aportes.some(x => x.disp === disp)
    };
    if (priv) {
      o.aportes = w.aportes.map(x => ({ id: x.id, regalo_id: x.regalo_id, regalo: (w.regalos.find(g => g.id === x.regalo_id) || {}).nombre || "", nombre: x.nombre, monto: x.monto, saludo: x.saludo, agradecido: x.agradecido, estado: x.estado, creado: x.creado, colecta_id: x.colecta_id || null }));
      o.invitados = w.invitados.map(i => ({ mas_uno: false, invitado_a: "comida", pareja: "", cambio: null, fono: "", extra: {}, espera: 0, por: "", capitan: null, en: false, pareja_inv: false, ...i }));
      o.vans = vans(w, "");
      o.colectas = (w.colectas || []).map(c => ({ id: c.id, nombre: c.nombre, regalo_id: c.regalo_id, quien: c.quien }));
    }
    return o;
  }
  return {
    mat_crear({ p_datos }) {
      const a = txt(p_datos.a, 40), b = txt(p_datos.b, 40);
      if (!a || !b) err("Faltan los nombres de los novios.");
      if (!/^\d{4}-\d{2}-\d{2}$/.test(p_datos.fecha || "")) err("Falta la fecha del matrimonio.");
      const d = rd(), slug = slugify(a + " y " + b) + "-" + uid().slice(0, 4), clave = uid().replace(/-/g, "") + uid().replace(/-/g, "");
      d.m[slug] = { slug, clave, a, b, fecha: p_datos.fecha, diseno: null, color: null, letra: null, lugar: "", direccion: "", dress: "", nota: "", horario: [["18:00", "Ceremonia"], ["19:30", "Cóctel"], ["21:30", "Comida"], ["23:30", "Fiesta"]], historia: {}, parte: {}, mensaje_gracias: "", sillas: 8, mesas: null, guia: {}, limite: "", preguntas: { dieta: true }, faq: [], avisos: [], album: "", costos: {}, plan: {}, colectas: [], vans: [], modo_prueba: true, regalos: [], aportes: [], invitados: [], canciones: [] };
      wr(d); return { slug, clave };
    },
    /* Solo modo local: arma una lista de ejemplo para mostrar la app. Todo es inventado y la app lo dice. */
    mat_ejemplo() {
      const d = rd(), slug = "ejemplo-" + uid().slice(0, 4), clave = uid().replace(/-/g, ""), t = n => new Date(Date.now() - n * 864e5).toISOString();
      const f = new Date(Date.now() + (83 + (13 - new Date(Date.now() + 83 * 864e5).getUTCDay()) % 7) * 864e5).toISOString().slice(0, 10);
      const R = [["sofa", "living", "Sofá", 1200000, 1], ["tele", "living", "Televisor", 650000, 1], ["centro", "living", "Mesa de centro", 120000, 0], ["planta", "living", "Plantas", 35000, 0], ["sillon", "living", "Sillón", 280000, 1],
        ["comedor", "cocina", "Mesa y sillas de comedor", 900000, 1], ["vajilla", "cocina", "Vajilla y copas", 160000, 0], ["horno", "cocina", "Cocina y horno", 700000, 1], ["tetera", "cocina", "Tetera", 30000, 0], ["refrigerador", "cocina", "Refrigerador", 750000, 1], ["batidora", "cocina", "Batidora", 160000, 0], ["tocadiscos", "estar", "Tocadiscos", 140000, 0],
        ["cama", "dorm", "Cama", 900000, 1], ["veladores", "dorm", "Lámparas de velador", 70000, 0], ["alfombra", "dorm", "Alfombra", 250000, 0], ["escritorio", "pieza", "Escritorio", 300000, 0],
        ["toallas", "bano", "Juego de toallas", 60000, 0], ["sofacama", "estar", "Sofá cama", 600000, 1], ["lavadora", "logia", "Lavadora", 550000, 1], ["parrilla", "patio", "Parrilla", 350000, 1], ["viaje", "entrada", "Luna de miel", 2500000, 1],
        ["mesapatio", "patio", "Comedor de exterior", 450000, 1], ["quitasol", "patio", "Quitasol", 90000, 0], ["reposeras", "jardin", "Reposeras", 220000, 1], ["fogon", "jardin", "Fogón", 130000, 0], ["hamaca", "jardin", "Hamaca", 110000, 0], ["cortadora", "jardin", "Cortadora de pasto", 180000, 0], [null, "viaje", "Una noche de hotel", 120000, 1], [null, "viaje", "Una cena para dos", 60000, 0], [null, "gusto", "Clases de cocina", 90000, 1]
      ].map(([clave, pieza, nombre, precio, ev]) => ({ id: uid(), clave, pieza, nombre, precio, entre_varios: !!ev }));
      const COL = uid(), rid = k => R.find(r => r.clave === k).id;
      const A = [["sofa", "Papás de la novia", 500000, "Con todo el cariño."], ["sofa", "Los del trabajo", 400000, ""], ["centro", "Tía Paula", 120000, "Para los cafés de domingo."], ["planta", "Primo chico", 35000, ""], ["comedor", "Primos", 250000, ""],
        ["vajilla", "Amigas del colegio", 160000, "Nos invitan a estrenarla."], ["cama", "Abuelos", 300000, ""], ["veladores", "Tío Jorge", 70000, ""], ["toallas", "Vecinos", 60000, ""], ["viaje", "Abuelos", 1000000, ""], ["viaje", "Tío Jorge", 400000, "Buen viaje."], ["fogon", "Compañeros de la u", 130000, "Para los asados."], ["reposeras", "Vecinos", 90000, ""]
      ].map(([k, nombre, monto, saludo], i) => ({ id: uid(), regalo_id: rid(k), nombre, monto, estado: "prueba", saludo, agradecido: i < 3, disp: "ejemplo", creado: t(12 - i) }));
      /* los primeros son fijos (los papás del parte, un cambio pedido y alguien que no va); el resto se arma con nombres comunes */
      const PERS = [["Andrés R.", "fa", "si", "Carmen S.", 200], ["Pedro S.", "fb", "si", "Elena B.", 200], ["Antonia R.", "fa", "si", "Cristóbal V.", 200], ["Isidora M.", "fa", "quizas"], ["Tía Carmen", "fa", "si"], ["Joaquín S.", "fb", "si", "Daniela P."], ["Marta S.", "fb", "si"], ["Tío Raúl", "fb", "no"], ["Elisa S.", "fb", "", "?"]];
      const NOM = "Sofía Martín Emilia Tomás Josefa Benjamín Catalina Vicente Florencia Matías Fernanda Diego Constanza Ignacio Valentina Felipe Camila Sebastián Trinidad Nicolás Magdalena Agustín Amanda Francisco Paula Gabriel Macarena Rodrigo Javiera Cristián Bárbara Álvaro Carolina Gonzalo Daniela Eduardo Francisca Jorge Pilar Ricardo Andrea Hernán Loreto Claudio Rosario Patricio Teresa Sergio Ximena Luis".split(" "), AP = "RSMVPGCLFTABHNO";
      [["fa", 16], ["fb", 15], ["g1", 14], ["g2", 13], ["g3", 16], ["am", 8], ["tr", 8], ["g4", 7], ["g5", 6], ["g6", 5]].forEach(([g, n], a) => { for (let i = 0; i < n; i++) { const k = a * 31 + i * 7, nom = `${NOM[(a * 11 + i * 3) % NOM.length]} ${AP[k % AP.length]}.`, z = (a * 5 + i * 3) % 14; PERS.push([nom, g, z === 5 ? "no" : z === 9 ? "" : z === 12 ? "quizas" : "si", (a + i * 5) % 9 < 4 ? `${NOM[(a * 17 + i * 13 + 5) % NOM.length]} ${AP[(k + 4) % AP.length]}.` : "", 0, g[0] !== "f" && g !== "g5" && i % 7 === 6]) } });
      const I = PERS.map(([nombre, grupo, respuesta, par, mesa, fiesta]) => ({ id: uid(), clave: uid(), nombre, grupo, respuesta, acompanantes: par && respuesta === "si" ? 1 : 0, mas_uno: !!par, pareja: par && par !== "?" ? par : "", cambio: nombre === "Joaquín S." ? { respuesta: "si", acompanantes: 0, pareja: "", nota: "Daniela va a estar de viaje esa semana.", estado: "pendiente" } : null, invitado_a: fiesta ? "fiesta" : "comida", mesa: mesa || 0, origen: "novios", fono: "", extra: {} }));
      /* a los que van se les inventan respuestas: pocas dietas, la mitad en el bus y algunos con alojamiento */
      I.filter(i => i.respuesta === "si").forEach((i, n) => { i.extra = { d: n % 13 === 4 ? ["vegetariana"] : n % 29 === 7 ? ["gluten"] : n % 31 === 9 ? ["vegana"] : [], dt: n === 11 ? "Alergia al maní" : n === 30 ? "Alergia a los mariscos" : "", p: i.acompanantes && n % 17 === 6 ? ["vegetariana"] : [], pt: "", bus: n % 2 ? "si" : "no", aloja: n % 6 === 1 ? "si" : "no" } });
      const GR = [["fa", "Familia de Cata", "a", 1], ["fb", "Familia de Nico", "b", 1], ["g1", "Colegio de Cata", "a", 0], ["g2", "Colegio de Nico", "b", 0], ["g3", "Universidad", "", 0], ["am", "Amigos en común", "", 0], ["tr", "Trabajo de Cata", "a", 0], ["g4", "Trabajo de Nico", "b", 0], ["g5", "Amigos de los papás de Cata", "a", 1], ["g6", "Amigos de los papás de Nico", "b", 1]].map(([k, n, l, fam], c) => ({ k, n, l, fam, c }));
      [["Andrea", 60000], ["Hernán", 50000], ["Loreto", 40000]].forEach(([nombre, monto], i) => A.push({ id: uid(), regalo_id: rid("refrigerador"), nombre, monto, estado: "prueba", saludo: "", agradecido: false, disp: "ejemplo", creado: t(3 - i), colecta_id: COL }));
      /* la abuela no usa el teléfono: confirma por ella una nieta. Dos parejas esperan un cupo */
      const inv = (nombre, grupo, x) => ({ id: uid(), clave: uid(), nombre, grupo, respuesta: "", acompanantes: 0, mas_uno: false, pareja: "", cambio: null, invitado_a: "comida", mesa: 0, origen: "novios", fono: "", extra: {}, ...x });
      I.push(inv("Abuela Rosa", "fa", { por: I[3].id }), inv("Martina F.", "g3", { espera: 1, mas_uno: true, pareja: "Raúl O." }), inv("Esteban C.", "tr", { espera: 2 }));
      const en = n => new Date(Date.now() + n * 864e5).toISOString().slice(0, 10), pago = (q, m, n, ok) => ({ id: uid().slice(0, 8), q, m, f: en(n), ok: !!ok });
      const PLAN = { ini: en(-240), inv: 150, pres: 14000000, fiesta: 20, cupos: { a: 60, b: 50, c: 40 }, enc: { n: "Isidora", f: "", k: uid() }, veta: ["Una que no queremos"], mom: { baile: "La que bailamos en la primera cita" },
        prov: [["Lugar de ejemplo", "lugar", [pago("Reserva", 1000000, -150, 1), pago("Saldo", 1500000, 40)], ["contrato", "rut", "sii", "boleta", "devol"]], ["Banquetera de ejemplo", "comida", [pago("Primer abono", 2000000, -90, 1), pago("Segundo abono", 2500000, 5), pago("Saldo", 3000000, 70)], ["contrato", "rut", "ref"]], ["Fotógrafo de ejemplo", "fotos", [pago("Abono", 400000, -60, 1), pago("Saldo", 600000, 84)], ["contrato", "rut"]], ["DJ de ejemplo", "musica", [pago("Abono", 300000, 12)], ["contrato"]]].map(([n, c, pagos, rev]) => ({ id: uid().slice(0, 8), n, c, f: "56900000000", rut: "", pagos, rev })),
        minuto: [["16:00", "Sale el bus de los invitados", "transporte", "Conductor de ejemplo"], ["16:30", "Llegan las flores a la ceremonia", "deco", "Florista de ejemplo"], ["17:00", "Ceremonia", "ceremonia", "Oficial de ejemplo"], ["17:00", "Fotos de la ceremonia", "fotos", "Fotógrafo de ejemplo"], ["18:30", "Sale el cóctel", "comida", "Banquetera de ejemplo"], ["18:30", "Fotos con las familias", "fotos", "Fotógrafo de ejemplo"], ["20:30", "Entrada de los novios", "musica", "DJ de ejemplo"], ["20:30", "Comida", "comida", "Banquetera de ejemplo"], ["23:00", "Primer baile y fiesta", "musica", "DJ de ejemplo"], ["03:00", "Vuelve el bus", "transporte", "Conductor de ejemplo"]].map(([h, t, c, q]) => ({ id: uid().slice(0, 8), h, t, c, q, f: "" })) };
      const C = [["Vivir mi vida", "Marc Anthony", 9], ["Dancing Queen", "ABBA", 7], ["La bicicleta", "Carlos Vives y Shakira", 6], ["Mr. Brightside", "The Killers", 5], ["Persiana americana", "Soda Stereo", 3]
      ].map(([titulo, artista, n]) => ({ id: uid(), titulo, artista, disp: "ejemplo", votos: Array.from({ length: n }, (_, i) => "ejemplo" + i) }));
      d.m[slug] = { slug, clave, ejemplo: true, a: "Cata", b: "Nico", fecha: f, diseno: "in1", color: "olivo", letra: "clasica", lugar: "Lugar de ejemplo", direccion: "Dirección de ejemplo 123, Santiago", dress: "Formal", nota: "La ceremonia es al aire libre.",
        horario: [["17:00", "Ceremonia"], ["18:30", "Cóctel"], ["20:30", "Comida"], ["23:00", "Fiesta"]],
        historia: { caps: [{ t: "Cómo nos conocimos", x: "Acá va el texto que escriben los novios: cómo se conocieron, en sus palabras." }, { t: "El primer viaje", x: "Acá va el segundo capítulo. Se abre cuando el invitado responde la pregunta." }, { t: "Un mensaje para ti", x: "Acá va el agradecimiento que los novios dejan para cada invitado." }], trivia: { q: "¿Dónde fue la primera cita?", ops: ["En un asado", "En la playa", "En un matrimonio"], ok: 2 } },
        parte: { na: "Catalina", nb: "Nicolás", aa: "Rojas Soto", ab: "Silva Bravo", pa1: "Andrés Rojas Fuentes", pa2: "Carmen Soto Vidal", pb1: "Pedro Silva Lagos", pb2: "Elena Bravo Ríos", tipo: "Religiosa", rec: "", recdir: "", rsvp: "", pie: "Santiago, " + new Intl.DateTimeFormat("es-CL", { month: "long", year: "numeric" }).format(new Date()) },
        mensaje_gracias: "", sillas: 8, mesas: { grupos: GR }, guia: { mandada: true, reserva: true, ropa: true, horac: true }, colectas: [{ id: COL, nombre: "Compañeros de la oficina", regalo_id: rid("refrigerador"), quien: "Andrea", disp: "ejemplo" }], plan: PLAN,
        avisos: [{ id: "aviso1", t: "Cambió la entrada al estacionamiento: ahora es por la calle de atrás.", f: t(2).slice(0, 10) }], album: "", vans: [["Viña del Mar", "15:00", 3], ["Plaza de Ñuñoa", "16:10", 2]].map(([desde, hora, puestos], k) => ({ id: uid(), inv: I.filter(i => i.respuesta === "si")[12 + k * 9].id, desde, hora, puestos, fono: "56900000000" })),
        faq: [["¿Hay estacionamiento?", "Sí, dentro del lugar y sin costo."], ["¿Hasta qué hora es la fiesta?", "Hasta las 3:00."]], limite: new Date(Date.parse(f) - 25 * 864e5).toISOString().slice(0, 10), preguntas: { dieta: true, bus: true, busn: "Sale a las 16:00 desde el metro y vuelve a las 3:00.", aloja: true, alojan: "Hay cabañas al lado del lugar." },
        costos: { comida: 60000, fiesta: 18000, mesa: 25000, minimo: 0, fijos: [["Arriendo del lugar", 2500000], ["Música", 900000], ["Fotos", 800000]] }, modo_prueba: true, regalos: R, aportes: A, invitados: I, canciones: C };
      wr(d); return { slug, clave };
    },
    mat_ver({ p_slug, p_disp, p_yo }) {
      const w = get(rd(), p_slug), o = vista(w, p_disp, false), i = p_yo && w.invitados.find(x => x.clave === p_yo);
      o.yo = i ? { id: i.id, nombre: i.nombre, mas_uno: !!i.mas_uno, invitado_a: i.invitado_a || "comida", respuesta: i.respuesta, acompanantes: i.acompanantes, pareja: i.pareja || "", cambio: i.cambio || null, extra: i.extra || {}, en: !!i.en } : null;
      if (i) {
        /* por quiénes confirma además de sí mismo, y su mesa si lo eligieron capitán */
        o.yo.cargo = w.invitados.filter(x => x.por === i.id && !x.espera).map(x => ({ id: x.id, clave: x.clave, nombre: x.nombre, mas_uno: !!x.mas_uno, invitado_a: x.invitado_a || "comida", respuesta: x.respuesta, acompanantes: x.acompanantes, pareja: x.pareja || "", extra: x.extra || {}, cambio: x.cambio || null }));
        const c = i.capitan; o.yo.capitan = c && i.respuesta === "si" && i.mesa === c.m ? { e: c.e, n: c.n, con: conEl(w, i, c.m) } : null;
        /* su mesa se muestra recién el día del matrimonio, por si antes la cambian */
        o.yo.mesa = i.respuesta === "si" && i.mesa && hoyCl() >= w.fecha && (w.preguntas || {}).mesa !== false ? { n: mesaDe(w, i.mesa), con: conEl(w, i, i.mesa) } : null;
        if (i.respuesta === "si" && (w.preguntas || {}).vans !== false) o.vans = vans(w, i.id);
      }
      return o;
    },
    mat_panel({ p_slug, p_clave }) { return vista(own(rd(), p_slug, p_clave), "", true) },
    mat_guardar({ p_slug, p_clave, p_datos }) {
      const d = rd(), w = own(d, p_slug, p_clave);
      CAMPOS.forEach(k => { if (k in p_datos) w[k] = typeof p_datos[k] === "string" ? txt(p_datos[k], 4000) : p_datos[k] });
      if (!w.a || !w.b) err("Faltan los nombres de los novios.");
      wr(d); return true;
    },
    mat_regalo_guardar({ p_slug, p_clave, p_datos }) {
      const d = rd(), w = own(d, p_slug, p_clave), nombre = txt(p_datos.nombre, 80), precio = Math.round(+p_datos.precio);
      if (!nombre) err("Falta el nombre del regalo.");
      if (!(precio >= 1000 && precio <= 100000000)) err("El precio tiene que estar entre $1.000 y $100.000.000.");
      let g = p_datos.id && w.regalos.find(x => x.id === p_datos.id);
      if (g) { if (precio < recibido(w, g.id)) err("El precio no puede ser menor que lo que ya se aportó."); Object.assign(g, { nombre, precio, entre_varios: !!p_datos.entre_varios }) }
      else {
        if (w.regalos.length >= 200) err("La lista llegó al máximo de 200 regalos.");
        if (p_datos.clave && w.regalos.some(x => x.clave === p_datos.clave)) err("Ese regalo ya está en la lista.");
        g = { id: uid(), clave: p_datos.clave || null, pieza: txt(p_datos.pieza, 20), nombre, precio, entre_varios: !!p_datos.entre_varios }; w.regalos.push(g);
      }
      wr(d); return g.id;
    },
    mat_regalo_borrar({ p_slug, p_clave, p_id }) {
      const d = rd(), w = own(d, p_slug, p_clave);
      if (w.aportes.some(x => x.regalo_id === p_id)) err("Este regalo ya tiene aportes y no se puede borrar.");
      w.regalos = w.regalos.filter(g => g.id !== p_id); wr(d); return true;
    },
    mat_aportar({ p_slug, p_disp, p_datos }) {
      const d = rd(), w = get(d, p_slug), g = w.regalos.find(x => x.id === p_datos.regalo_id) || err("Ese regalo ya no está en la lista.");
      if (!w.modo_prueba) err("Los pagos todavía no están activos.");
      if (((w.preguntas || {}).off || {}).milista) err("Los novios ya no usan la lista de regalos.");
      const col = p_datos.colecta_id ? (w.colectas || []).find(c => c.id === p_datos.colecta_id && c.regalo_id === g.id) || err("Ese grupo ya no existe.") : null;
      const monto = Math.round(+p_datos.monto), falta = g.precio - recibido(w, g.id);
      if (!(monto >= 1000)) err("El monto mínimo es $1.000.");
      if (monto > falta) err("El monto es mayor que lo que falta para este regalo.");
      if (!g.entre_varios && monto !== g.precio) err("Este regalo se hace completo.");
      if (w.aportes.filter(x => x.disp === p_disp && Date.now() - Date.parse(x.creado) < 864e5).length >= 20) err("Llegaste al máximo de aportes por hoy desde este teléfono.");
      const x = { id: uid(), regalo_id: g.id, nombre: txt(p_datos.nombre, 60), monto, estado: "prueba", saludo: "", agradecido: false, disp: p_disp, creado: new Date().toISOString(), colecta_id: col ? col.id : null };
      w.aportes.push(x); wr(d); return x.id;
    },
    mat_colecta_crear({ p_slug, p_disp, p_datos }) {
      const d = rd(), w = get(d, p_slug), nombre = txt(p_datos.nombre, 60), g = w.regalos.find(x => x.id === p_datos.regalo_id); w.colectas = w.colectas || [];
      if (!nombre) err("Falta el nombre del grupo.");
      if (!g) err("Ese regalo ya no está en la lista.");
      if (!g.entre_varios) err("Este regalo se hace completo.");
      if (recibido(w, g.id) >= g.precio) err("Ese regalo ya está completo. Elige otro.");
      if (w.colectas.filter(c => c.disp === p_disp).length >= 5 || w.colectas.length >= 200) err("Ya armaste muchos grupos para esta lista.");
      const c = { id: uid(), nombre, regalo_id: g.id, quien: txt(p_datos.quien, 60), disp: p_disp }; w.colectas.push(c); wr(d); return c.id;
    },
    mat_colecta_ver({ p_slug, p_id }) { const w = get(rd(), p_slug); return colecta(w, (w.colectas || []).find(c => c.id === p_id) || err("No encontramos ese regalo grupal.")) },
    /* lo que ve el encargado del día con su link: programa y contactos, sin plata ni invitados */
    mat_encargado({ p_slug, p_llave }) {
      const w = get(rd(), p_slug), p = w.plan || {}, e = p.enc || {}, off = (w.preguntas || {}).off || {}; if (!p_llave || e.k !== p_llave || off.encargado) err("Este link ya no sirve. Pídeles uno nuevo a los novios.");
      return { m: Object.fromEntries(["slug", "a", "b", "fecha", "color", "letra", "lugar", "direccion", "ejemplo"].map(k => [k, w[k]])), nombre: e.n || "", minuto: off.minuto ? null : p.minuto || [], contactos: (off.proveedores ? [] : p.prov || []).filter(x => x.f).map(x => ({ n: x.n, c: x.c, f: x.f })) };
    },
    /* un viaje por invitado. Sin "desde", lo quita */
    mat_van_guardar({ p_slug, p_datos }) {
      const d = rd(), w = get(d, p_slug), i = w.invitados.find(x => x.id === p_datos.id && x.clave === p_datos.clave), desde = txt(p_datos.desde, 60), f = fono(p_datos.fono); if (!i) err("No encontramos tu invitación."); w.vans = w.vans || [];
      if (!desde) { w.vans = w.vans.filter(v => v.inv !== i.id); wr(d); return true }
      if ((w.preguntas || {}).vans === false) err("Los novios apagaron los viajes compartidos.");
      if (i.respuesta !== "si") err("Primero confirma que vas.");
      if (f.length < 10) err("Falta tu teléfono.");
      let v = w.vans.find(x => x.inv === i.id); if (!v) w.vans.push(v = { id: uid(), inv: i.id });
      Object.assign(v, { desde, hora: /^\d\d:\d\d$/.test(p_datos.hora || "") ? p_datos.hora : "", puestos: Math.max(0, Math.min(20, Math.round(+p_datos.puestos || 0))), fono: f }); wr(d); return true;
    },
    mat_capitan({ p_slug, p_datos }) {
      const d = rd(), w = get(d, p_slug), i = w.invitados.find(x => x.id === p_datos.id && x.clave === p_datos.clave); if (!i || !i.capitan) err("No encontramos tu invitación.");
      i.capitan.e = p_datos.acepta ? "si" : "no"; wr(d); return true;
    },
    mat_saludar({ p_id, p_disp, p_saludo }) {
      const d = rd(); for (const s in d.m) { const x = d.m[s].aportes.find(y => y.id === p_id && y.disp === p_disp); if (x) { x.saludo = txt(p_saludo, 600); wr(d); return true } }
      err("No encontramos ese aporte.");
    },
    mat_agradecer({ p_slug, p_clave, p_id }) { const d = rd(), w = own(d, p_slug, p_clave), x = w.aportes.find(y => y.id === p_id); if (x) x.agradecido = true; wr(d); return true },
    mat_responder({ p_slug, p_datos }) {
      const d = rd(), w = get(d, p_slug), nombre = txt(p_datos.nombre, 60), r = p_datos.respuesta;
      if (!nombre) err("Escribe tu nombre para responder.");
      if (!["si", "quizas", "no"].includes(r)) err("Elige una respuesta.");
      let i = p_datos.id && w.invitados.find(x => x.id === p_datos.id && x.clave === p_datos.clave);
      if (i && cerrada(i)) err("Tu respuesta ya quedó cerrada. Para cambiarla, pídeles el cambio a los novios.");
      const ac = r === "si" && i && i.mas_uno && +p_datos.acompanantes > 0 ? 1 : 0; /* solo o con su pareja: lo deciden los novios */
      const pareja = i && i.mas_uno ? i.pareja || (ac ? txt(p_datos.pareja, 60) : "") : "";
      if (ac && !pareja) err("Falta el nombre de tu pareja.");
      const extra = r === "si" ? limpia(p_datos.extra, ac) : {};
      if (i) Object.assign(i, { nombre, respuesta: r, acompanantes: ac, pareja_inv: pareja !== (i.pareja || "") || !!i.pareja_inv, pareja, cambio: null, extra });
      else { if (w.invitados.length >= 1000) err("La lista de invitados está llena."); i = { id: uid(), clave: uid(), nombre, grupo: "", mas_uno: false, invitado_a: "comida", respuesta: r, acompanantes: ac, pareja: "", cambio: null, mesa: 0, origen: "invitado", fono: "", extra }; w.invitados.push(i) }
      if (r === "no") i.mesa = 0;
      wr(d); return { id: i.id, clave: i.clave };
    },
    /* la dieta, el bus y el alojamiento se pueden cambiar siempre: no mueven cuántos van */
    mat_extra({ p_slug, p_datos }) {
      const d = rd(), w = get(d, p_slug), i = w.invitados.find(x => x.id === p_datos.id && x.clave === p_datos.clave);
      if (!i) err("No encontramos tu invitación.");
      if (i.respuesta !== "si") err("Primero confirma que vas.");
      /* si los novios anotaron que van los dos y falta el nombre, lo pone el invitado: no cambia cuántos van */
      if ("pareja" in p_datos) { const p = txt(p_datos.pareja, 60); if (!i.acompanantes || i.pareja) err("Para cambiar a tu pareja, pide el cambio."); if (!p) err("Falta el nombre de tu pareja."); i.pareja = p; i.pareja_inv = true; wr(d); return true }
      i.extra = limpia(p_datos.extra, i.acompanantes); wr(d); return true;
    },
    /* con la respuesta cerrada, el invitado pide el cambio y lo aplican los novios. Sin respuesta, anula lo que pidió */
    mat_cambio_pedir({ p_slug, p_datos }) {
      const d = rd(), w = get(d, p_slug), i = w.invitados.find(x => x.id === p_datos.id && x.clave === p_datos.clave), r = p_datos.respuesta || "";
      if (!i) err("No encontramos tu invitación.");
      if (!r) { i.cambio = null; wr(d); return true }
      if (!cerrada(i)) err("Todavía no confirmas: puedes responder directamente.");
      if (!["si", "no"].includes(r)) err("Elige qué quieres cambiar.");
      const ac = r === "si" && i.mas_uno && +p_datos.acompanantes > 0 ? 1 : 0, pareja = ac ? txt(p_datos.pareja, 60) : "";
      if (ac && !pareja) err("Falta el nombre de tu pareja.");
      if (r === i.respuesta && ac === i.acompanantes && (!ac || pareja === i.pareja)) err("Eso es lo que ya confirmaste.");
      i.cambio = { respuesta: r, acompanantes: ac, pareja, nota: txt(p_datos.nota, 300), estado: "pendiente" }; wr(d); return true;
    },
    mat_cambio_resolver({ p_slug, p_clave, p_id, p_aceptar }) {
      const d = rd(), w = own(d, p_slug, p_clave), i = w.invitados.find(x => x.id === p_id), c = i && i.cambio;
      if (!c || c.estado !== "pendiente") err("Esa solicitud ya no está pendiente.");
      if (p_aceptar) {
        const ac = i.mas_uno ? c.acompanantes : 0;
        if (ac && c.pareja !== i.pareja) i.pareja_inv = true;
        if (c.respuesta === "no" || ac > i.acompanantes) i.mesa = 0; /* si ahora son dos, hay que buscarles mesa de nuevo */
        Object.assign(i, { respuesta: c.respuesta, acompanantes: ac, pareja: ac ? c.pareja : i.pareja, cambio: null, extra: c.respuesta === "si" ? limpia(ac && c.pareja === i.pareja ? i.extra : { ...i.extra, p: [], pt: "" }, ac) : {} });
      } else c.estado = "rechazado";
      wr(d); return true;
    },
    mat_invitado_guardar({ p_slug, p_clave, p_datos }) {
      const d = rd(), w = own(d, p_slug, p_clave), nombre = txt(p_datos.nombre, 60);
      if (!nombre) err("Falta el nombre del invitado.");
      const campos = { nombre, grupo: txt(p_datos.grupo, 4), respuesta: ["si", "quizas", "no"].includes(p_datos.respuesta) ? p_datos.respuesta : "", mas_uno: !!p_datos.mas_uno, invitado_a: aque(p_datos.invitado_a) };
      campos.acompanantes = campos.respuesta === "si" && campos.mas_uno && +p_datos.acompanantes > 0 ? 1 : 0; campos.pareja = campos.mas_uno ? txt(p_datos.pareja, 60) : "";
      if ("fono" in p_datos) campos.fono = fono(p_datos.fono);
      if ("en" in p_datos) campos.en = !!p_datos.en;
      if ("espera" in p_datos) campos.espera = Math.max(0, Math.min(9999, Math.round(+p_datos.espera || 0)));
      if ("por" in p_datos) campos.por = p_datos.por && p_datos.por !== p_datos.id && w.invitados.some(x => x.id === p_datos.por) ? p_datos.por : "";
      if ("capitan" in p_datos) campos.capitan = p_datos.capitan ? { e: "pide", m: Math.round(+p_datos.capitan.m) || 0, n: txt(p_datos.capitan.n, 40) } : null;
      let i = p_datos.id && w.invitados.find(x => x.id === p_datos.id);
      if (i && (i.respuesta !== campos.respuesta || i.acompanantes !== campos.acompanantes || (i.pareja || "") !== campos.pareja)) i.cambio = null; /* los novios ya lo resolvieron a mano */
      if (i && puestos(campos) > puestos(i)) i.mesa = 0; /* ahora son dos: hay que buscarles mesa juntos */
      if (i && (i.pareja || "") !== campos.pareja) i.pareja_inv = false;
      if (i) Object.assign(i, campos); else { if (w.invitados.length >= 1000) err("La lista de invitados está llena."); i = { id: uid(), clave: uid(), cambio: null, mesa: 0, origen: "novios", ...campos }; w.invitados.push(i) }
      i.extra = i.respuesta === "si" ? limpia(p_datos.extra || i.extra, i.acompanantes) : {};
      if (i.respuesta === "no" || i.respuesta === "" || i.invitado_a === "fiesta" || i.espera) i.mesa = 0;
      wr(d); return i.id;
    },
    /* agrega la lista completa que pegaron los novios */
    mat_invitados_agregar({ p_slug, p_clave, p_lista }) {
      const d = rd(), w = own(d, p_slug, p_clave), l = (Array.isArray(p_lista) ? p_lista : []).filter(x => txt(x.nombre, 60));
      if (!l.length) err("No hay invitados para agregar.");
      let e = Math.max(0, ...w.invitados.map(x => x.espera || 0));
      if (w.invitados.length + l.length > 1000) err("La lista de invitados llega hasta 1.000.");
      l.forEach(x => w.invitados.push({ id: uid(), clave: uid(), nombre: txt(x.nombre, 60), grupo: txt(x.grupo, 4), respuesta: "", acompanantes: 0, mas_uno: !!x.mas_uno, pareja: x.mas_uno ? txt(x.pareja, 60) : "", invitado_a: aque(x.invitado_a), cambio: null, mesa: 0, origen: "novios", fono: fono(x.fono), extra: {}, espera: x.espera ? ++e : 0 }));
      wr(d); return l.length;
    },
    mat_invitado_borrar({ p_slug, p_clave, p_id }) { const d = rd(), w = own(d, p_slug, p_clave); w.invitados = w.invitados.filter(i => i.id !== p_id); w.invitados.forEach(i => { if (i.por === p_id) i.por = "" }); wr(d); return true },
    mat_mesas({ p_slug, p_clave, p_lista }) { const d = rd(), w = own(d, p_slug, p_clave); p_lista.forEach(({ id, mesa }) => { const i = w.invitados.find(x => x.id === id); if (i) i.mesa = Math.max(0, Math.min(200, Math.round(+mesa || 0))) }); wr(d); return true },
    mat_cancion_proponer({ p_slug, p_disp, p_titulo, p_artista }) {
      const d = rd(), w = get(d, p_slug), titulo = txt(p_titulo, 80);
      if (!titulo) err("Escribe el nombre de la canción.");
      if (w.canciones.filter(c => c.disp === p_disp).length >= 10) err("Ya propusiste 10 canciones, que es el máximo.");
      if (w.canciones.length >= 300) err("La lista de canciones está llena.");
      const c = { id: uid(), titulo, artista: txt(p_artista, 80), disp: p_disp, votos: [p_disp] }; w.canciones.push(c); wr(d); return c.id;
    },
    mat_votar({ p_id, p_disp }) {
      const d = rd(); for (const s in d.m) { const c = d.m[s].canciones.find(y => y.id === p_id); if (c) { const k = c.votos.indexOf(p_disp); k < 0 ? c.votos.push(p_disp) : c.votos.splice(k, 1); wr(d); return true } }
      err("No encontramos esa canción.");
    }
  };
})();

const API = (() => {
  const C = window.MAT_CONFIG || {}, remoto = !!(C.supabaseUrl && C.supabaseKey);
  async function rpc(fn, args) {
    if (!remoto) return LOCAL[fn](args);
    let r;
    try { r = await fetch(C.supabaseUrl + "/rest/v1/rpc/" + fn, { method: "POST", headers: { apikey: C.supabaseKey, Authorization: "Bearer " + C.supabaseKey, "Content-Type": "application/json" }, body: JSON.stringify(args) }) }
    catch (e) { throw new Error("No hay conexión. Revisa tu internet y prueba de nuevo.") }
    const j = await r.json().catch(() => null);
    if (!r.ok) throw new Error(j && j.message && r.status === 400 ? j.message : "Algo falló al guardar. Prueba de nuevo.");
    return j;
  }
  return { rpc, remoto };
})();
