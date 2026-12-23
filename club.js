// La página del complejo. La cancha en 3D es el selector: elegís la hora y quedan encendidas las libres. Demostración: todo vive en este navegador.
const C = JSON.parse(document.getElementById("club").textContent), T = C.tema, LL = "mc-" + C.slug;
const $ = (s, d = document) => d.querySelector(s), $$ = (s, d = document) => [...d.querySelectorAll(s)], H = document.documentElement, calma = matchMedia("(prefers-reduced-motion:reduce)");
const el = (t, p = {}, ...h) => { const e = document.createElement(t); for (const [k, v] of Object.entries(p)) if (v === false || v == null) continue; else if (k === "class") e.className = v; else if (k.startsWith("on")) e.addEventListener(k.slice(2), v); else e.setAttribute(k, v === true ? "" : v); e.append(...h.flat().filter((x) => x != null && x !== false && x !== "")); return e; };
const pesos = (n) => "$" + n.toLocaleString("es-AR"), dos = (n) => String(n).padStart(2, "0"), hhmm = (m) => dos(Math.floor(m / 60) % 24) + ":" + dos(m % 60);
const DIAS = ["domingo", "lunes", "martes", "miércoles", "jueves", "viernes", "sábado"], may = (t) => t[0].toUpperCase() + t.slice(1);
H.classList.add("js");

// ---------- hoy, en Argentina ----------
const ahora = () => { const p = Object.fromEntries(new Intl.DateTimeFormat("en-CA", { timeZone: "America/Argentina/Buenos_Aires", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).map((x) => [x.type, x.value])); return { iso: `${p.year}-${p.month}-${p.day}`, min: +p.hour * 60 + +p.minute }; };
const HOY = ahora(), mas = (n) => { const d = new Date(HOY.iso + "T12:00:00Z"); d.setUTCDate(d.getUTCDate() + n); return d.toISOString().slice(0, 10); }, dow = (iso) => new Date(iso + "T12:00:00Z").getUTCDay(), ddmm = (iso) => `${+iso.slice(8)}/${+iso.slice(5, 7)}`;
const cuando = (iso) => (iso === HOY.iso ? "hoy" : iso === mas(1) ? "mañana" : `el ${DIAS[dow(iso)]} ${ddmm(iso)}`), abierto = (iso) => !C.cerrado.includes(dow(iso));
const proximo = (d) => { for (let i = 1; i < 15; i++) if (dow(mas(i)) === d && abierto(mas(i))) return mas(i); return mas(1); }, habil = (n) => { while (!abierto(mas(n))) n++; return mas(n); };

// ---------- lo guardado en este navegador ----------
let G = { turnos: [], equipo: null, avisos: [] }; try { G = { ...G, ...JSON.parse(localStorage.getItem(LL) || "{}") }; } catch {}
const vigente = (t) => t.f > HOY.iso || (t.f === HOY.iso && t.h + 60 > HOY.min); G.turnos = G.turnos.filter(vigente); G.avisos = G.avisos.filter(vigente);
const guardar = () => { try { localStorage.setItem(LL, JSON.stringify(G)); } catch {} };

// ---------- turnos ----------
const azar = (t) => { let h = 2166136261; for (const c of t) h = Math.imul(h ^ c.charCodeAt(0), 16777619); h = Math.imul(h ^ (h >>> 16), 2246822507); h = Math.imul(h ^ (h >>> 13), 3266489909); return ((h ^ (h >>> 16)) >>> 0) / 4294967296; };
const HORAS = []; for (let h = C.abre; h < C.cierra; h += 60) HORAS.push(h);
const mio = (f, h, c) => G.turnos.some((t) => t.f === f && t.h === h && t.c === c);
const libre = (f, h, c) => { if (mio(f, h, c)) return false; const d = dow(f), finde = d === 0 || d === 6, p = h >= 1200 && h < 1380 ? .62 : h >= 1140 ? .5 : h >= 1020 ? .34 : finde ? .3 : .14; return azar(C.slug + f + h + "c" + c) >= p; };
const libres = (f, h) => C.canchas.map((_, i) => i).filter((i) => libre(f, h, i)), vale = (f, h) => f !== HOY.iso || h >= HOY.min + 30;
const precio = (f, h, c) => C.canchas[c].p || C.precio.filter((r) => h >= r.desde && (!r.dias || r.dias.includes(dow(f)))).at(-1).p, sena = (p) => Math.round(p * C.sena / 100);
const dias = Array.from({ length: 14 }, (_, i) => mas(i)), turnosDe = (f) => (abierto(f) ? HORAS.filter((h) => vale(f, h)).reduce((n, h) => n + libres(f, h).length, 0) : 0);
const E = { paso: "hora", f: dias.find((f) => turnosDe(f)) || dias[0], h: null, c: null, rival: "", turno: null, mira: null };

const limite = (f, h) => { const t = new Date(f + "T00:00:00-03:00").getTime() + (h - C.cancela * 60) * 6e4; if (t <= Date.now()) return null; const d = new Date(t - 108e5).toISOString(), iso = d.slice(0, 10); return `${iso === HOY.iso ? "hoy" : iso === mas(1) ? "mañana" : `el ${DIAS[dow(iso)]} ${ddmm(iso)}`} a las ${d.slice(11, 16)}`; };
const plazo = (f, h, todo) => { const l = limite(f, h), fin = todo ? "la seña queda para el complejo y se devuelve el resto." : "la seña queda para el complejo."; return l ? `Tenés tiempo de cancelar hasta ${l} y se devuelve ${todo ? "todo" : "la seña"}. Después, ${fin}` : `Faltan menos de ${C.cancela} h: si cancelás, ${fin}`; };

// ---------- la escena ----------
let M = null, quieto = calma.matches, pausa = false, k = 1, de = "todo", a = "todo", cartel = "";
const TODAS = C.canchas.map((_, i) => i), VISTA = { reservar: "todo", torneos: "tabla", equipos: "bar", premios: "agenda", llegar: "final" }, SEC = $$("main > section");
// Un complejo puede tener varios mundos (fútbol, actividades, estética). Cada uno muestra sus secciones, con su color y su escena.
let Mu = "futbol", secs = SEC;
const Otro = { m: null, cola: [], poner(n, v) { this.m ? this.m.poner(n, v) : this.cola.push([n, v]); }, async montar() { if (this.pide || navigator.connection?.saveData) return; this.pide = true; try { const { mundo: hacer } = await import("./cancha.js"), cv = $("#escena2"); this.m = hacer(cv, { quieto }); this.cola.forEach(([n, v]) => this.m.poner(n, v)); new ResizeObserver(() => this.m?.medir()).observe(cv); cv.addEventListener("webglcontextlost", () => { this.m?.andar(false); this.m = null; H.classList.remove("viva2"); }); H.classList.add("viva2"); this.ver(); recorrer(); } catch { /* sin 3D funciona igual */ } }, ver() { this.m?.mostrar(Mu === "estetica" ? "calma" : "sala"); } };
function mundo(id) {
  if (!C.mundos) return; Mu = id; H.dataset.mundo = id; SEC.forEach((s) => (s.hidden = !!s.dataset.mundo && s.dataset.mundo !== id)); secs = SEC.filter((s) => !s.hidden);
  $$(".mundos a").forEach((x) => (x.dataset.m === id ? x.setAttribute("aria-current", "page") : x.removeAttribute("aria-current"))); $$(".nav a").forEach((x) => (x.hidden = !!x.dataset.m && x.dataset.m !== id));
  const t = C.temas[id], n = t?.noche || C.noche, s = H.style, hex = (x) => [1, 3, 5].map((i) => parseInt(x.slice(i, i + 2), 16)).join(" "); for (const [k, v] of Object.entries({ noche: n, v: hex(n), p: t?.panel || T.panel, acento: t?.acento || T.acento, sobre: t?.sobre || T.sobre, luz: t?.luz || T.luz })) s.setProperty("--" + k, v); $("meta[name=theme-color]").content = n;
  const w = id === "actividades" ? C.gym.whatsapp : C.whatsapp; $("#consulta").href = `https://wa.me/${w}?text=` + encodeURIComponent("Hola, tengo una consulta.");
  if (id !== "futbol") { Otro.montar(); Otro.ver(); } escena(); recorrer();
}
const mundoDe = (id) => SEC.find((s) => s.id === id)?.dataset.mundo;
function irA(id, como = "smooth") { const m = mundoDe(id), cambia = C.mundos && m && m !== Mu; if (cambia) mundo(m); const s = $("#" + id); if (!s) return; s === secs[0] ? scrollTo({ top: 0, behavior: cambia || quieto ? "instant" : como }) : s.scrollIntoView({ behavior: cambia || quieto ? "instant" : como }); }
document.addEventListener("click", (e) => { const l = e.target.closest?.('a[href^="#"]'); if (!l || e.metaKey || e.ctrlKey) return; const id = l.hash.slice(1); if (!SEC.some((s) => s.id === id)) return; e.preventDefault(); if (l.dataset.m && l.closest(".mundos") && l.dataset.m === Mu) id === secs[0].id && scrollTo({ top: 0, behavior: "smooth" }); else irA(id); history.replaceState(null, "", "#" + id); });
addEventListener("hashchange", () => irA(location.hash.slice(1) || secs[0].id, "instant"));
const poner = (t) => { if (M && t !== cartel) { cartel = t; M.escribir(t, T.tinta, T.luz); } };
function escena() {
  if (!M) return; const h = E.mira ?? E.h;
  if (H.dataset.acto === "premios" && gan) { poner(gan >= 3 ? `${C.premio} % menos` : `${gan} de 3`); M.vaciar([]); M.encender(gan >= 3 ? TODAS : TODAS.slice(0, gan)); return; }
  if (E.paso === "listo") { poner(E.turno.quien); M.vaciar([]); M.encender([E.turno.c]); }
  else if (h != null && enTurnos()) { const l = libres(E.f, h); poner(C.cartel); M.vaciar(TODAS); M.encender(E.paso === "datos" ? [E.c] : l); }
  else { poner(C.cartel); M.vaciar([]); M.encender(TODAS); }
  M.enfocar(E.c ?? 0);
}
const quiere = () => (E.paso === "datos" ? "turno" : E.paso === "hora" ? "todo" : "elegir"), enTurnos = () => Mu === "futbol" && secs[0].getBoundingClientRect().bottom > innerHeight * .45;
let antes = "true";
function recorrer() {
  const alto = innerHeight; let i = 0; while (i < secs.length - 1 && secs[i + 1].getBoundingClientRect().top < alto * .98) i++;
  const y = secs[i].getBoundingClientRect().top, q = i ? Math.max(0, Math.min(1, (alto * .98 - y) / (alto * .85))) : 0, act = i && y > alto * .5 ? secs[i - 1] : secs[i];
  if (H.dataset.acto !== act.id) { H.dataset.acto = act.id; $$("[data-ir]").forEach((x) => (x.dataset.ir === act.id ? x.setAttribute("aria-current", "true") : x.removeAttribute("aria-current"))); }
  const en = enTurnos() + (act.id === "premios" ? "p" : ""); if (en !== antes) { antes = en; escena(); }
  if (Otro.m) { Otro.m.poner("sala", { cerca: +(act.id === "planes"), i: act.id === "planes" ? 0 : Otro.i || 0 }); Otro.m.andar(Mu !== "futbol" && !document.hidden && !pausa); }
  if (Mu !== "futbol") return M?.andar(false);
  if (!M) return; const v = (id) => (id === "reservar" ? a : VISTA[id]);
  i ? M.ver(v(secs[i - 1].id), v(secs[i].id), q) : M.ver(de, a, k); M.andar(!document.hidden && !pausa);
}
let pedido = 0; const pedir = () => { if (!pedido) pedido = requestAnimationFrame(() => { pedido = 0; recorrer(); }); };
addEventListener("scroll", pedir, { passive: true }); addEventListener("resize", pedir); document.addEventListener("visibilitychange", recorrer);
// Los nombres sobre cada cancha siguen a la cámara mientras elegís.
const marcas = $("#marcas"); let ultimo = 0;
function seguir(t) {
  requestAnimationFrame(seguir); if (!M || document.hidden) return; const dt = Math.min(.05, (t - ultimo) / 1000); ultimo = t;
  if (k >= 1 && quiere() !== a) { de = a; a = quiere(); k = 0; } if (k < 1) { k = quieto ? 1 : Math.min(1, k + dt * 1.5); recorrer(); }
  const ver = E.paso === "cancha" && scrollY < innerHeight * .35 && a === "elegir" && k > .8; marcas.classList.toggle("ver", ver && Mu === "futbol"); const tope = innerWidth < 761 ? panel.getBoundingClientRect().top - 26 : 1e4; if (ver) $$("button", marcas).forEach((b, i) => { const [x, y0] = M.punto(i), y = Math.min(y0, tope); b.style.transform = `translate(${x.toFixed(1)}px,${y.toFixed(1)}px) translate(-50%,-50%)`; });
}
async function montar() {
  if (navigator.connection?.saveData) return;
  try {
    const { crear } = await import("./cancha.js"), cv = $("#escena"); if (Mu !== "futbol") await new Promise((si) => { const t = setInterval(() => Mu === "futbol" && (clearInterval(t), si()), 200); }); await document.fonts.load("700 40px Sora");
    M = crear(cv, { quieto, pasto: T.pasto, equipos: T.equipos, cielo: T.cielo, techadas: T.techadas || [] }); M.canchas(C.canchas.length); poner(C.cartel); escena(); recorrer(); H.classList.add("viva"); requestAnimationFrame(seguir); window.__mundo = M;
    const mide = new ResizeObserver(() => M?.medir()); mide.observe(cv); $("#pausa").hidden = quieto;
    cv.addEventListener("webglcontextlost", () => { M?.andar(false); M = null; mide.disconnect(); H.classList.remove("viva"); marcas.classList.remove("ver"); $("#pausa").hidden = true; });
  } catch { /* sin 3D la página funciona igual */ }
}
$("#pausa").addEventListener("click", (e) => { pausa = !pausa; const b = e.currentTarget; b.classList.toggle("quieta", pausa); b.setAttribute("aria-label", pausa ? "Reanudar la animación" : "Pausar la animación"); recorrer(); });
calma.addEventListener("change", () => { quieto = calma.matches; M?.calma(quieto); Otro.m?.calma(quieto); $("#pausa").hidden = quieto || !M; recorrer(); });

// ---------- reservar ----------
const panel = $("#turno"), volver = (paso, foco) => el("button", { class: "volver", type: "button", onclick: () => ir(paso, foco) }, "Volver");
function ir(paso, foco) { E.paso = paso; E.mira = null; if (paso === "hora") E.h = E.c = null; if (paso === "cancha") E.c = null; pintar(); escena(); chapa(); if (foco !== false) { const x = $(typeof foco === "string" ? foco : ".tit", panel); x?.focus({ preventScroll: true }); const r = panel.getBoundingClientRect(); if (r.top < 0 || r.bottom > innerHeight + 40) secs[0].scrollIntoView({ block: "start", behavior: "instant" }); } }
const tit = (t, b) => [el("h2", { class: "tit", tabindex: "-1" }, t), b && el("p", { class: "sub" }, b)];
const cual = () => `${may(cuando(E.f).replace(/^el /, ""))}, ${hhmm(E.h)}`;
function pintar() {
  panel.dataset.paso = E.paso; marcas.replaceChildren();
  const alto = $(".dias", panel)?.scrollLeft;
  if (E.paso === "hora") {
    const hs = abierto(E.f) ? HORAS.filter((h) => vale(E.f, h)) : [], n = turnosDe(E.f);
    panel.replaceChildren(...[
      E.rival && el("p", { class: "contra" }, `Contra ${E.rival}`, el("button", { type: "button", onclick: () => { E.rival = ""; ir("hora", ".dia[aria-pressed=true]"); } }, "Quitar")),
      el("div", { class: "dias", role: "group", "aria-label": "Día" }, dias.map((f, i) => el("button", { class: "dia", type: "button", "aria-pressed": String(f === E.f), disabled: !abierto(f), "aria-label": `${may(DIAS[dow(f)])} ${ddmm(f)}${abierto(f) ? "" : ", cerrado"}`, onclick: () => { E.f = f; ir("hora", ".dia[aria-pressed=true]"); } }, el("span", {}, i ? DIAS[dow(f)].slice(0, 3) : "hoy"), el("b", {}, +f.slice(8))))),
      el("p", { class: "sub", role: "status" }, !hs.length ? "Por hoy no quedan horarios. Probá mañana." : n ? "Cada luz es una cancha libre." : "Está completo. Tocá un horario y te avisamos si se libera."),
      el("div", { class: "horas", role: "group", "aria-label": "Hora" }, hs.map((h) => { const l = libres(E.f, h), m = TODAS.some((c) => mio(E.f, h, c)); return el("button", { class: "hora" + (l.length ? "" : " llena") + (m ? " mia" : ""), type: "button", "aria-label": `${hhmm(h)}, ${l.length ? l.length + (l.length > 1 ? " canchas libres" : " cancha libre") : "completo"}${m ? ", tenés un turno" : ""}`, onpointerenter: (e) => { if (e.pointerType === "mouse") { E.mira = h; escena(); } }, onpointerleave: () => { if (E.mira != null) { E.mira = null; escena(); } }, onclick: () => { E.h = h; ir(l.length ? "cancha" : "lleno"); } }, hhmm(h), el("i", { "aria-hidden": "true" }, TODAS.map((c) => el("u", { class: l.includes(c) ? "si" : "" })))); })),
    ].filter(Boolean));
    const d = $(".dias", panel), s = $(".dia[aria-pressed=true]", d); d.scrollLeft = alto ?? 0; if (s.offsetLeft + s.offsetWidth > d.scrollLeft + d.clientWidth || s.offsetLeft < d.scrollLeft) d.scrollLeft = s.offsetLeft - 60;
  } else if (E.paso === "cancha") {
    const l = libres(E.f, E.h), elegir = (c) => { E.c = c; ir("datos", matchMedia("(pointer:coarse)").matches ? ".tit" : "#r-nom"); };
    panel.replaceChildren(volver("hora", ".dia[aria-pressed=true]"), ...tit(cual(), l.length > 1 ? "Las encendidas están libres. Tocá la tuya." : "Queda una sola."),
      el("div", { class: "canchas" }, C.canchas.map((x, c) => el("button", { class: "cancha", type: "button", disabled: !l.includes(c), onpointerenter: (e) => { if (e.pointerType === "mouse" && l.includes(c)) M?.encender([c]); }, onpointerleave: (e) => { if (e.pointerType === "mouse" && E.paso === "cancha") M?.encender(l); }, onclick: () => elegir(c) }, el("b", {}, x.n), el("span", {}, x.t), el("strong", {}, l.includes(c) ? pesos(precio(E.f, E.h, c)) : mio(E.f, E.h, c) ? "Tu turno" : "Ocupada")))));
    marcas.replaceChildren(...C.canchas.map((x, c) => el("button", { type: "button", tabindex: "-1", disabled: !l.includes(c), onclick: () => elegir(c) }, x.n, el("small", {}, l.includes(c) ? "Libre" : "Ocupada"))));
  } else if (E.paso === "desafio") {
    const d = G.desafio, manda = d && d.n === E.rival && d.f === E.f && d.h === E.h, reservar = () => ir("cancha");
    panel.replaceChildren(...[volver("hora", ".dia[aria-pressed=true]"), ...tit(!manda ? `Contra ${E.rival}` : d.ok ? `${E.rival} aceptó.` : "Desafío enviado.", `${cual()}.`),
      el("p", { role: "status" }, !manda ? "Primero tienen que aceptar. No pagás nada hasta que respondan." : d.ok ? "Ya podés reservar la cancha." : `Esperando a ${E.rival}. La cancha todavía no está guardada.`),
      !manda ? el("button", { class: "bt ancho", type: "button", onclick: () => { G.desafio = { n: E.rival, f: E.f, h: E.h, ok: false }; guardar(); ir("desafio"); responder(); } }, "Enviar desafío") : d.ok && el("button", { class: "bt ancho", type: "button", onclick: reservar }, "Reservar la cancha"),
      !(manda && d.ok) && el("div", { class: "ya" }, el("button", { class: "enl", type: "button", onclick: reservar }, "Reservar ya, sin esperar"), el("p", { class: "fina" }, plazo(E.f, E.h))),
      manda && el("p", { class: "fina" }, "En esta demostración, la respuesta es automática.")].filter(Boolean));
  } else if (E.paso === "lleno") {
    const ya = G.avisos.some((t) => t.f === E.f && t.h === E.h), otra = HORAS.filter((h) => vale(E.f, h) && libres(E.f, h).length).sort((a, b) => Math.abs(a - E.h) - Math.abs(b - E.h))[0];
    panel.replaceChildren(volver("hora", ".dia[aria-pressed=true]"), ...tit(cual(), ya ? "Listo, quedaste anotado. Si se libera, te escribimos." : "Están todas ocupadas."),
      el("div", { class: "fila" }, !ya && el("button", { class: "bt", type: "button", onclick: () => { G.avisos.push({ f: E.f, h: E.h }); guardar(); ir("lleno"); } }, "Avisame si se libera"), otra != null && el("button", { class: ya ? "bt" : "bt liso", type: "button", onclick: () => { E.h = otra; ir("cancha"); } }, `Ver ${hhmm(otra)}, hay lugar`)));
  } else if (E.paso === "datos") {
    const lista = precio(E.f, E.h, E.c), p = G.cupon ? Math.round(lista * (100 - C.premio) / 100) : lista, er = el("p", { class: "error", role: "alert" });
    const j = C.canchas[E.c].j, cuota = Math.ceil(p / j / 100) * 100, partes = Math.max(1, Math.ceil(sena(p) / cuota));
    const formas = { sena: { n: "Seña", ya: sena(p), a: `Ahora, seña del ${C.sena} %`, b: "El resto, en la cancha", r: p - sena(p) }, todo: { n: "Completo", ya: p, a: "Ahora, todo el turno", b: "En la cancha", r: 0 }, vaquita: { n: "Vaquita", ya: partes * cuota, a: partes > 1 ? `Ahora, ${partes} partes de ${j}` : "Ahora, tu parte", b: `Los otros ${j - partes}, cada uno con su link`, r: cuota } };
    const cta = el("dl", { class: "cuenta" }), bot = el("button", { class: "bt ancho", type: "submit" }), cobro = () => { const x = formas[E.pago ||= "sena"], fila = (a, b) => el("div", {}, el("dt", {}, a), el("dd", {}, b)); $$("[data-forma]", panel).forEach((q) => q.setAttribute("aria-pressed", String(q.dataset.forma === E.pago))); cta.replaceChildren(...[G.cupon && fila(`Premio por racha, ${C.premio} %`, "−" + pesos(lista - p)), fila(x.a, pesos(x.ya)), fila(x.b, x.r ? pesos(x.r) : "Nada")].filter(Boolean)); bot.textContent = `Pagar ${pesos(x.ya)}`; const pz = $("[data-plazo]", panel); if (pz) pz.textContent = plazo(E.f, E.h, E.pago === "todo"); };
    const nom = el("input", { id: "r-nom", name: "nombre", autocomplete: "name", maxlength: "40", required: true, value: G.quien || "" }), tel = el("input", { id: "r-tel", name: "tel", type: "tel", inputmode: "tel", autocomplete: "tel", maxlength: "20", required: true });
    panel.replaceChildren(volver("cancha"), ...tit(cual(), `${C.canchas[E.c].n}. ${C.canchas[E.c].t}.`),
      el("form", { novalidate: true, onsubmit: (e) => { e.preventDefault(); const q = nom.value.trim().replace(/\s+/g, " "); if (q.length < 2) { er.textContent = "Escribí tu nombre."; return nom.focus(); } if (tel.value.replace(/\D/g, "").length < 8) { er.textContent = "Escribí tu WhatsApp, con característica."; return tel.focus(); }
        G.quien = q; E.turno = { f: E.f, h: E.h, c: E.c, p, quien: q, rival: E.rival, pago: E.pago }; G.desafio = null; G.turnos.push(E.turno); G.cupon = false; G.turnos.sort((a, b) => (a.f + dos(a.h / 60)).localeCompare(b.f + dos(b.h / 60))); guardar(); E.rival = ""; ir("listo"); chapa(); } },
        el("label", { for: "r-nom" }, "Nombre"), nom, el("label", { for: "r-tel" }, "WhatsApp"), tel, er,
        el("div", { class: "formas", role: "group", "aria-label": "Cómo pagás" }, Object.entries(formas).map(([k, x]) => el("button", { type: "button", "data-forma": k, onclick: () => { E.pago = k; cobro(); } }, x.n))), cta, bot, el("p", { class: "fina", "data-plazo": "" }, plazo(E.f, E.h)), el("p", { class: "fina" }, "Demostración: no se cobra nada.")));
    cobro();
  } else {
    const t = E.turno, x = C.canchas[t.c], mapa = "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(C.maps);
    const msg = `Jugamos ${cuando(t.f)} a las ${hhmm(t.h)} en ${C.nombre}, ${x.n.toLowerCase()}${t.rival ? `, contra ${t.rival}` : ""}. Somos ${x.j}: ${pesos(Math.ceil(t.p / x.j / 100) * 100)} cada uno${t.pago === "todo" ? " (ya está todo pagado)" : ""}. ${C.direccion}: ${mapa}`;
    panel.replaceChildren(...tit("Turno confirmado.", `${may(cuando(t.f).replace(/^el /, ""))} a las ${hhmm(t.h)}, ${x.n.toLowerCase()}${t.rival ? `, contra ${t.rival}` : ""}.`),
      el("p", { class: "cada" }, el("b", {}, pesos(Math.ceil(t.p / x.j / 100) * 100)), ` cada uno, si son ${x.j}`), el("p", { class: "fina" }, (t.pago === "todo" ? "Turno pagado completo. " : "") + plazo(t.f, t.h)),
      el("a", { class: "bt ancho", href: "https://wa.me/?text=" + encodeURIComponent(msg), target: "_blank", rel: "noopener" }, "Avisar al equipo por WhatsApp"),
      el("div", { class: "fila chica" }, el("button", { type: "button", onclick: () => ics(t) }, "Agendarlo"), el("button", { type: "button", onclick: () => { G.turnos = G.turnos.filter((q) => q !== t && !(q.f === t.f && q.h === t.h && q.c === t.c)); guardar(); E.turno = null; ir("hora"); chapa(); avisar(limite(t.f, t.h) ? `Turno cancelado. ${t.pago === "todo" ? "Se devuelve todo" : "La seña se devuelve"}.` : `Turno cancelado. La seña queda para el complejo${t.pago === "todo" ? " y se devuelve el resto" : ""}.`); } }, "Cancelar turno"), el("button", { type: "button", onclick: () => ir("hora", ".dia[aria-pressed=true]") }, "Reservar otro")));
  }
}
function ics(t) {
  const d = new Date(t.f + "T00:00:00-03:00").getTime() + t.h * 6e4, z = (x) => new Date(x).toISOString().replace(/[-:]|\.\d+/g, ""), limpio = (x) => x.replace(/([,;\\])/g, "\\$1");
  const a = el("a", { href: URL.createObjectURL(new Blob([["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Mi Canchero//ES", "BEGIN:VEVENT", `UID:${t.f}-${t.h}-${t.c}@${C.slug}`, "DTSTAMP:" + z(Date.now()), "DTSTART:" + z(d), "DTEND:" + z(d + 36e5), "SUMMARY:" + limpio(`Fútbol en ${C.nombre}, ${C.canchas[t.c].n}`), "LOCATION:" + limpio(`${C.direccion}, ${C.ciudad}`), "END:VEVENT", "END:VCALENDAR"].join("\r\n")], { type: "text/calendar" })), download: "turno.ics" }); a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 5000);
}
const mitur = $("#mi-turno"); function chapa() { const t = G.turnos[0]; mitur.hidden = !t || E.paso === "listo"; if (t) mitur.textContent = `Tu turno: ${cuando(t.f).replace(/^el (\S{3})\S* /, "$1 ")} ${hhmm(t.h)}`; }
mitur.addEventListener("click", () => { E.turno = G.turnos[0]; mundo("futbol"); ir("listo", false); scrollTo(0, 0); });
let reloj = 0; const globo = $("#globo"); function avisar(t) { globo.textContent = t; globo.classList.add("ver"); clearTimeout(reloj); reloj = setTimeout(() => globo.classList.remove("ver"), 4200); }

// ---------- torneos ----------
const escudo = (n) => el("i", { class: "esc", "aria-hidden": "true", style: `--t:${Math.floor(azar(n) * 360)}` }, n.split(" ").filter((p) => p.length > 2 || p === "FC").slice(0, 2).map((p) => p[0]).join("").toUpperCase() || n[0].toUpperCase());
function tabla() {
  const t = {}; for (const [a, ga, b, gb] of C.copa.jugados) for (const [x, f, c] of [[a, ga, gb], [b, gb, ga]]) { const q = (t[x] ||= { n: x, j: 0, d: 0, gf: 0, p: 0 }); q.j++; q.d += f - c; q.gf += f; q.p += f > c ? 3 : f === c ? 1 : 0; }
  return Object.values(t).sort((a, b) => b.p - a.p || b.d - a.d || b.gf - a.gf);
}
function torneos() {
  const L = C.llave, an = [...L.anotados, ...(G.equipo ? [G.equipo.n] : [])], f = proximo(L.dia), quedan = 8 - an.length, orden = [0, 7, 3, 4, 1, 6, 2, 5];
  $("#llave").replaceChildren(el("header", {}, el("h3", {}, L.n), el("p", {}, `Empieza ${cuando(f)}. ${quedan === 1 ? "Queda 1 lugar" : `Quedan ${quedan} lugares`}.`)),
    el("ol", { class: "cruces" }, [0, 1, 2, 3].map((i) => el("li", {}, [0, 1].map((k) => { const n = an[orden[i * 2 + k]]; return n ? el("span", { class: G.equipo?.n === n ? "yo" : "" }, escudo(n), n) : el("button", { type: "button", class: "hueco", onclick: () => (G.equipo ? avisar("Tu equipo ya está anotado.") : inscribir()) }, G.equipo ? "Lugar libre" : "Acá va tu equipo"); })))),
    G.equipo ? el("p", { class: "sub" }, `${G.equipo.n} está adentro. `, el("button", { class: "enl", type: "button", onclick: () => { G.equipo = null; guardar(); equipos(); torneos(); avisar("Equipo dado de baja."); } }, "Darlo de baja")) : el("button", { class: "bt", type: "button", onclick: inscribir }, "Anotar mi equipo"));
  $("#copa").replaceChildren(el("header", {}, el("h3", {}, C.copa.n), el("p", {}, "En juego, todos contra todos.")),
    el("table", {}, el("thead", {}, el("tr", {}, ["Equipo", "PJ", "Dif", "Pts"].map((x, i) => el("th", { scope: "col", title: ["", "Partidos jugados", "Diferencia de gol", "Puntos"][i] || null }, x)))), el("tbody", {}, tabla().map((q, i) => el("tr", {}, el("th", { scope: "row" }, el("em", {}, i + 1), escudo(q.n), el("span", {}, q.n, el("small", {}, `${q.j} jugados, ${(q.d > 0 ? "+" : q.d < 0 ? "−" : "") + Math.abs(q.d)} de gol`))), el("td", {}, q.j), el("td", {}, (q.d > 0 ? "+" : q.d < 0 ? "−" : "") + Math.abs(q.d)), el("td", {}, el("b", {}, q.p)))))),
    el("h4", {}, "Lo que viene"), el("ul", { class: "viene" }, C.copa.proximos.map(([a, b, n, h]) => { const f = habil(n); return el("li", {}, el("span", {}, `${a} vs. ${b}`), el("time", {}, `${may(DIAS[dow(f)].slice(0, 3))} ${ddmm(f)}, ${hhmm(h)}`)); })));
}

// ---------- equipos ----------
let abiertoEq = null;
function equipos() {
  const L = [...C.equipos, ...(G.equipo ? [{ ...G.equipo, forma: "", pts: 900, yo: true }] : [])], NOM = { G: "ganó", E: "empató", P: "perdió" };
  $("#ranking").replaceChildren(...L.map((e, i) => { const b = e.busca && proximo(e.busca[0]), ab = abiertoEq === e.n, c = (l) => [...e.forma].filter((x) => x === l).length;
    return el("li", { class: (ab ? "abierto" : "") + (e.yo ? " yo" : "") }, el("button", { class: "eq", type: "button", "aria-expanded": String(ab), onclick: () => { abiertoEq = ab ? null : e.n; equipos(); $$("#ranking .eq")[i].focus({ preventScroll: true }); } }, el("em", {}, i + 1), escudo(e.n), el("span", { class: "nom" }, e.n), el("span", { class: "abajo" }, b && el("small", {}, "Busca rival"), el("span", { class: "forma", role: "img", "aria-label": e.forma ? "Últimos partidos: " + [...e.forma].map((x) => NOM[x]).join(", ") : "Sin partidos" }, [...e.forma].map((x) => el("u", { class: x })))), el("b", {}, e.yo ? "—" : e.pts)),
      ab && el("div", { class: "det" }, el("p", {}, e.yo ? "Recién anotado. Suma puntos desde el primer partido." : `Capitán: ${e.cap}. ${e.forma.length} partidos: ganó ${c("G")}, empató ${c("E")}, perdió ${c("P")}.`), b && el("button", { class: "bt", type: "button", onclick: () => desafiar(e.n, b, e.busca[1]) }, `Desafiar, ${cuando(b).replace(/^el (\S{3})\S* /, "$1 ")}, ${hhmm(e.busca[1])}`))); }));
  $("#anotar").hidden = !!G.equipo;
}
function desafiar(n, f, h) { E.rival = n; E.f = f; E.h = libres(f, h).length ? h : HORAS.filter((x) => libres(f, x).length).sort((a, b) => Math.abs(a - h) - Math.abs(b - h))[0]; ir("desafio", false); scrollTo({ top: 0, behavior: quieto ? "auto" : "smooth" }); setTimeout(() => $(".tit", panel)?.focus({ preventScroll: true }), 700); }
function responder() { const d = G.desafio; setTimeout(() => { if (G.desafio !== d || !d) return; d.ok = true; guardar(); if (E.paso === "desafio" && E.rival === d.n) { pintar(); $(".tit", panel)?.focus({ preventScroll: true }); } else avisar(`${d.n} aceptó el desafío.`); }, 5000); }
const dlg = $("#equipo"), inscribir = () => { $("#e-error").textContent = ""; dlg.showModal(); };
$("#anotar").addEventListener("click", inscribir); $("#e-cerrar").addEventListener("click", () => dlg.close()); dlg.addEventListener("click", (e) => { if (e.target === dlg) dlg.close(); });
$("#e-form").addEventListener("submit", (e) => {
  e.preventDefault(); const [n, cap, tel] = ["#e-nom", "#e-cap", "#e-tel"].map((s) => $(s)), v = n.value.trim().replace(/\s+/g, " "), mal = (x, t) => { $("#e-error").textContent = t; x.focus(); };
  if (v.length < 2) return mal(n, "Escribí el nombre del equipo."); if (C.equipos.some((q) => q.n.toLowerCase() === v.toLowerCase())) return mal(n, "Ya hay un equipo con ese nombre."); if (cap.value.trim().length < 2) return mal(cap, "Escribí quién es el capitán."); if (tel.value.replace(/\D/g, "").length < 8) return mal(tel, "Escribí un WhatsApp, con característica.");
  G.equipo = { n: v, cap: cap.value.trim() }; guardar(); dlg.close(); abiertoEq = null; torneos(); equipos(); avisar(`${v} ya está en el ranking. Con 3 victorias seguidas, ${C.premio} % menos.`); });

// ---------- premios: tocás «Ganamos» y se va desbloqueando lo mismo que da el sistema ----------
const LOGROS = [["Primer triunfo", "Tu primera victoria confirmada.", 1, "1"], ["Racha de 3", "Tres victorias seguidas contra rivales distintos.", 3, "3"], ["Racha de 5", "Cinco victorias seguidas contra rivales distintos.", 5, "5"], ["Invicto", "Cinco partidos seguidos sin perder.", 5, "∞"], ["Racha de 10", "Diez victorias seguidas contra rivales distintos.", 10, "10"], ["Veterano", "Diez partidos jugados.", 10, "X"], ["Mata\u00adgigantes", "Ganarle a un rival con 150 puntos más.", 0, "+"], ["Histórico", "Veinticinco partidos jugados.", 0, "25"]];
let gan = 0, cualLogro = null;
function premios(foco) {
  const abre = (n) => LOGROS.filter((l) => l[2] === n).map((l) => l[0]), nuevos = abre(gan), sig = LOGROS.find((l) => l[2] > gan), faltan = sig && sig[2] - gan;
  const dice = cualLogro != null ? `${LOGROS[cualLogro][0]}: ${LOGROS[cualLogro][1]}` : !gan ? "Probalo: tocá «Ganamos» y mirá qué se desbloquea." : gan === 3 ? `Cupón del ${C.premio} % desbloqueado, y la insignia Racha de 3.` : nuevos.length ? `Desbloqueaste ${nuevos.join(" y ")}.` : sig ? `${gan} seguidas. ${faltan === 1 ? "Falta 1" : `Faltan ${faltan}`} para ${sig[0]}.` : "";
  $("#logros").replaceChildren(...[
    el("div", { class: "racha" + (gan >= 3 ? " lista" : "") }, el("div", { class: "bolas", role: "img", "aria-label": `${Math.min(3, gan)} de 3 victorias seguidas` }, [1, 2, 3].map((n) => el("i", { class: gan >= n ? "si" : "" }, n))), el("p", {}, el("b", {}, `${C.premio} % menos`), el("span", {}, gan >= 3 ? "En tu próxima reserva" : "Con 3 victorias seguidas"))),
    el("p", { class: "dice", role: "status" }, dice),
    el("ul", { class: "insignias" }, LOGROS.map(([n, , pide, s], i) => el("li", {}, el("button", { type: "button", class: (pide && gan >= pide ? "si" : "") + (cualLogro === i ? " ve" : ""), "aria-label": `${n}: ${LOGROS[i][1]} ${pide && gan >= pide ? "Desbloqueada" : "Bloqueada"}`, onclick: () => { cualLogro = cualLogro === i ? null : i; premios(`.insignias li:nth-child(${i + 1}) button`); } }, el("i", { "aria-hidden": "true" }, s), n)))),
    C.beneficios && el("ul", { class: "bene" }, C.beneficios.map(([a, b]) => el("li", {}, el("b", {}, a), el("span", {}, b)))),
    el("p", { class: "copas" }, el("i", { "aria-hidden": "true" }), el("span", {}, el("b", {}, "Trofeos de torneo. "), "El campeón y el subcampeón los suman a la vitrina del equipo.")),
    el("button", { class: "bt ancho ganar", type: "button", onclick: () => { cualLogro = null; gan = gan >= 10 ? 0 : gan + 1; if (gan === 3) { G.cupon = true; guardar(); pintar(); } premios(".ganar"); escena(); } }, gan >= 10 ? "Empezar de nuevo" : "Ganamos"),
    gan >= 3 ? el("button", { class: "enl usar", type: "button", onclick: () => { ir("hora", false); irA("reservar"); } }, G.cupon ? "Reservar con el descuento" : "Reservar") : el("p", { class: "fina" }, "Es una prueba. En el sistema, el rival o el complejo confirma cada resultado.")].filter(Boolean));
  if (foco) $(foco, $("#logros"))?.focus({ preventScroll: true });
}

// ---------- actividades y estética ----------
const tiraDias = (fs, S, ver) => el("div", { class: "dias", role: "group", "aria-label": "Día" }, fs.map((f) => el("button", { class: "dia", type: "button", "aria-pressed": String(f === S.f), "aria-label": `${may(DIAS[dow(f)])} ${ddmm(f)}`, onclick: () => { S.f = f; S.h = null; ver(".dia[aria-pressed=true]"); } }, el("span", {}, f === HOY.iso ? "hoy" : DIAS[dow(f)].slice(0, 3)), el("b", {}, +f.slice(8)))));
const reponer = (caja, foco, nodos) => { const x = $(".dias", caja)?.scrollLeft; caja.replaceChildren(...nodos.filter(Boolean)); const d = $(".dias", caja); if (d) d.scrollLeft = x ?? 0; if (foco) $(foco, caja)?.focus({ preventScroll: true }); };
if (C.gym) {
  const g = C.gym, S = { a: g.actividades[0], f: null, h: null }, fs = dias.filter((f) => dow(f)).slice(0, 10), caja = $("#clase"), hs = (f) => (g.agenda[S.a][dow(f)] || []).filter((h) => vale(f, h)); G.clases = (G.clases || []).filter(vigente);
  const elegir = (a) => { S.a = a; S.h = null; S.f = null; Otro.i = g.actividades.indexOf(a); Otro.poner("sala", { i: Otro.i }); ver(`.op:nth-child(${g.actividades.indexOf(a) + 1})`); };
  const ver = (foco) => {
    const con = fs.filter((f) => hs(f).length); S.f ||= con[0]; const mia = G.clases[0], es = (t) => `${t.a}, ${cuando(t.f)} a las ${hhmm(t.h)}`; caja.dataset.paso = S.ok || S.h != null ? "ok" : "hora";
    reponer(caja, foco, S.ok ? [...tit("Tenés tu lugar.", may(es(S.ok)) + "."), el("p", { class: "fina" }, "Demostración: queda guardado en tu navegador, no le llega al gimnasio."), el("button", { class: "bt ancho", type: "button", onclick: () => { S.ok = S.h = null; ver(".op[aria-pressed=true]"); } }, "Ver más clases")]
      : S.h != null ? [el("button", { class: "volver", type: "button", onclick: () => { S.h = null; ver(".op[aria-pressed=true]"); } }, "Volver"), ...tit(S.a, `${may(cuando(S.f).replace(/^el /, ""))}, ${hhmm(S.h)}.`), el("button", { class: "bt ancho", type: "button", onclick: () => { S.ok = { a: S.a, f: S.f, h: S.h }; G.clases.push(S.ok); G.clases.sort((a, b) => (a.f + dos(a.h / 60)).localeCompare(b.f + dos(b.h / 60))); guardar(); ver(".tit"); } }, "Reservar mi lugar")]
      : [mia && el("p", { class: "contra" }, es(mia), el("button", { type: "button", onclick: () => { G.clases.shift(); guardar(); ver(".op[aria-pressed=true]"); avisar("Clase cancelada."); } }, "Cancelar")),
        el("div", { class: "ops", role: "group", "aria-label": "Actividad" }, g.actividades.map((a) => el("button", { class: "op", type: "button", "aria-pressed": String(a === S.a), onclick: () => elegir(a) }, a))), tiraDias(con, S, ver),
        el("div", { class: "horas", role: "group", "aria-label": "Hora" }, hs(S.f).map((h) => el("button", { class: "hora", type: "button", onclick: () => { S.h = h; ver(".tit"); } }, hhmm(h))))]); };
  ver();
  const P = { i: 1 }, cp = $("#plan"), plan = (foco) => { const [n, p] = g.planes[P.i]; Otro.poner("sala", { n: P.i + 1 }); reponer(cp, foco, [
    el("div", { class: "pesos", role: "group", "aria-label": "Plan" }, g.planes.map(([a], i) => el("button", { type: "button", "aria-pressed": String(i === P.i), onclick: () => { P.i = i; plan("[aria-pressed=true]"); } }, el("b", {}, a.split(" ")[0]), el("span", {}, "clases")))),
    el("p", { class: "cada" }, el("b", {}, pesos(p)), ` ${pesos(Math.round(p / parseInt(n)))} cada clase`), el("a", { class: "bt ancho", target: "_blank", rel: "noopener", href: `https://wa.me/${g.whatsapp}?text=` + encodeURIComponent(`Hola ${g.n}, quiero consultar por el plan de ${n}.`) }, `Consultar por ${n}`), el("p", { class: "fina" }, "Valores de diciembre de 2026.")]); };
  plan();
  const s = C.salud, Z = { f: null, h: null, m: 0 }, cs = $("#salud"), sf = dias.filter((f) => dow(f)).slice(0, 10); Z.f = sf[HOY.min < 1080 && sf[0] === HOY.iso ? 0 : +(sf[0] === HOY.iso)]; Z.m = +(Z.f === HOY.iso && HOY.min > 660);
  const salud = (foco) => { const q = $("#s-que")?.value || "", men = () => `Hola ${s.n}, quiero coordinar un turno de estética ${cuando(Z.f)} a la ${Z.m ? "tarde" : "mañana"}.` + ($("#s-que").value.trim() ? ` Me interesa: ${$("#s-que").value.trim()}.` : ""), ir_ = () => { $("#s-ir").href = `https://wa.me/${s.whatsapp}?text=` + encodeURIComponent(men()); }; Otro.poner("calma", { m: Z.m });
    reponer(cs, foco, [tiraDias(sf, Z, salud), el("div", { class: "ops dos", role: "group", "aria-label": "Momento del día" }, ["Mañana", "Tarde"].map((t, i) => el("button", { class: "op", type: "button", "aria-pressed": String(i === Z.m), disabled: Z.f === HOY.iso && !i && HOY.min > 660, onclick: () => { Z.m = i; salud(".op[aria-pressed=true]"); } }, t))),
      el("label", { for: "s-que", class: "sr" }, "Qué te gustaría hacerte (opcional)"), el("input", { id: "s-que", maxlength: "80", autocomplete: "off", placeholder: "Qué te gustaría hacerte (opcional)", value: q, oninput: ir_ }), el("a", { class: "bt ancho", id: "s-ir", target: "_blank", rel: "noopener" }, "Pedir turno por WhatsApp"), el("p", { class: "fina" }, `${s.n} te confirma el horario y el valor.`)]); ir_(); };
  salud();
}

// ---------- abierto ahora ----------
{ const hoyAbre = abierto(HOY.iso) && HOY.min >= C.abre && HOY.min < C.cierra, cola = C.cierra > 1440 && HOY.min < C.cierra - 1440 && abierto(mas(-1)), fin = hhmm(C.cierra % 1440); $("#ahora").textContent = hoyAbre || cola ? `Abierto ahora, hasta las ${fin}` : abierto(HOY.iso) && HOY.min < C.abre ? `Abre hoy a las ${hhmm(C.abre)}` : `Cerrado ahora. Abre ${cuando(habil(1))} a las ${hhmm(C.abre)}`; }
pintar(); torneos(); equipos(); premios(); chapa(); if (C.mundos) { const id = location.hash.slice(1); mundo(mundoDe(id) || "futbol"); if (id && id !== secs[0].id) $("#" + id)?.scrollIntoView({ behavior: "instant" }); else if (id) scrollTo(0, 0); } recorrer(); requestAnimationFrame(() => H.classList.add("lista"));
if (document.readyState === "complete") montar(); else addEventListener("load", () => setTimeout(montar, 60));
