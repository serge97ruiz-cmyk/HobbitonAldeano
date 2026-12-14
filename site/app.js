/* Segundo desayuno en la Comarca · lógica de la página */
(() => {
  "use strict";
  const C = window.FIESTA || {};
  const $ = (s, r = document) => r.querySelector(s);
  const $$ = (s, r = document) => [...r.querySelectorAll(s)];
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
  const MINE_KEY = "compania-rsvp";

  /* ---------------------------------------------------------------
     Fecha: "2027-02-20T11:00" interpretada en la zona de la fiesta
     --------------------------------------------------------------- */
  function zonedDate(iso, timeZone) {
    const [d, t = "00:00"] = iso.split("T");
    const [y, mo, da] = d.split("-").map(Number);
    const [h, mi] = t.split(":").map(Number);
    const guess = Date.UTC(y, mo - 1, da, h, mi);
    // diferencia entre UTC y la zona en ese instante
    const parts = new Intl.DateTimeFormat("en-US", {
      timeZone, hourCycle: "h23", year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit",
    }).formatToParts(new Date(guess));
    const g = Object.fromEntries(parts.map((p) => [p.type, p.value]));
    const asZone = Date.UTC(+g.year, +g.month - 1, +g.day, +g.hour, +g.minute);
    return new Date(guess - (asZone - guess));
  }
  const tz = C.zonaHoraria || "Europe/Madrid";
  const partyDate = zonedDate(C.fecha || "2027-01-01T12:00", tz);

  /* ---------------------------------------------------------------
     Rellenar la página con la configuración
     --------------------------------------------------------------- */
  const lugarCompleto = [C.direccion, C.lugarNombre].filter(Boolean).join(", ");
  const mapUrl = C.mapaUrl || "https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(lugarCompleto);
  const fechaTexto = new Intl.DateTimeFormat("es-ES", { timeZone: tz, weekday: "long", day: "numeric", month: "long", year: "numeric" }).format(partyDate);
  const horaTexto = "a las " + new Intl.DateTimeFormat("es-ES", { timeZone: tz, hour: "2-digit", minute: "2-digit" }).format(partyDate);
  const values = {
    ...C,
    fechaTexto: fechaTexto.charAt(0).toUpperCase() + fechaTexto.slice(1),
    horaTexto,
    aparcamiento: (C.comoLlegar || {}).aparcamiento,
  };
  $$("[data-cfg]").forEach((el) => {
    const v = values[el.dataset.cfg];
    if (v) el.textContent = v;
  });
  $$("[data-cfg-href='mapa']").forEach((a) => (a.href = mapUrl));
  const tips = $("#tips");
  ((C.comoLlegar || {}).consejos || []).forEach((t) => {
    const li = document.createElement("li");
    li.textContent = t;
    tips.appendChild(li);
  });
  const contact = $("#contact-links");
  const lines = [];
  const contactos = C.contactos || (C.telefono ? [{ nombre: "", telefono: C.telefono }] : []);
  contactos.forEach((c) => {
    if (!c.telefono) return;
    const tel = c.telefono.replace(/[^\d+]/g, "");
    const wa = c.telefono.replace(/[^\d]/g, "").replace(/^(?!34)(\d{9})$/, "34$1");
    lines.push((c.nombre ? `<strong>${esc(c.nombre)}</strong>: ` : "") +
      `<a href="tel:${tel}">${esc(c.telefono)}</a> · <a href="https://wa.me/${wa}" target="_blank" rel="noopener">WhatsApp</a>`);
  });
  if (C.email) lines.push(`<a href="mailto:${esc(C.email)}">${esc(C.email)}</a>`);
  contact.innerHTML = lines.join("<br>") || "—";

  // Mapa de Google incrustado (se carga solo al acercarse)
  if (C.mostrarMapaIncrustado && (C.direccion || C.mapaUrl)) {
    const box = $("#map-embed");
    box.hidden = false;
    const load = () => {
      if (box.firstChild) return;
      const f = document.createElement("iframe");
      f.title = "Mapa de Google con la ubicación de la fiesta";
      f.loading = "lazy";
      f.referrerPolicy = "no-referrer-when-downgrade";
      f.src = "https://maps.google.com/maps?q=" + encodeURIComponent(lugarCompleto) + "&z=15&output=embed";
      box.appendChild(f);
    };
    if ("IntersectionObserver" in window) {
      const io = new IntersectionObserver((e) => { if (e[0].isIntersecting) { load(); io.disconnect(); } }, { rootMargin: "300px" });
      io.observe(box);
    } else load();
  }

  /* ---------------------------------------------------------------
     Cuenta atrás
     --------------------------------------------------------------- */
  const cd = { d: $("#cd-d"), h: $("#cd-h"), m: $("#cd-m"), s: $("#cd-s") };
  const pad = (n) => String(n).padStart(2, "0");
  function tick() {
    let diff = Math.max(0, partyDate - Date.now());
    if (diff === 0) {
      $(".cd-units").hidden = true;
      $(".cd-done").hidden = false;
      return;
    }
    const d = Math.floor(diff / 864e5); diff -= d * 864e5;
    const h = Math.floor(diff / 36e5); diff -= h * 36e5;
    const m = Math.floor(diff / 6e4); diff -= m * 6e4;
    const s = Math.floor(diff / 1e3);
    cd.d.textContent = d; cd.h.textContent = pad(h); cd.m.textContent = pad(m); cd.s.textContent = pad(s);
    setTimeout(tick, 1000 - (Date.now() % 1000));
  }
  tick();
  $(".countdown").setAttribute("aria-label", `Cuenta atrás: la fiesta es el ${fechaTexto} ${horaTexto}`);

  /* Añadir al calendario (.ics) */
  $("#add-calendar").addEventListener("click", () => {
    const f = (d) => d.toISOString().replace(/[-:]/g, "").replace(/\.\d{3}/, "");
    const end = new Date(partyDate.getTime() + (C.duracionHoras || 5) * 36e5);
    const ics = [
      "BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//Comarca//Fiesta//ES", "BEGIN:VEVENT",
      "UID:" + partyDate.getTime() + "@comarca", "DTSTAMP:" + f(new Date()),
      "DTSTART:" + f(partyDate), "DTEND:" + f(end),
      "SUMMARY:" + icsText(C.nombre), "LOCATION:" + icsText([C.lugarNombre, C.direccion].filter(Boolean).join(", ")),
      "DESCRIPTION:" + icsText("Fiesta de la Tierra Media. Disfraz opcional, apetito obligatorio. " + location.href.split("#")[0]),
      "END:VEVENT", "END:VCALENDAR",
    ].join("\r\n");
    download(ics, "fiesta-comarca.ics", "text/calendar");
  });
  function icsText(s) { return String(s || "").replace(/[\\;,]/g, (m) => "\\" + m).replace(/\n/g, "\\n"); }

  /* ---------------------------------------------------------------
     Puerta, estrellas, luciérnagas, aparición al hacer scroll
     --------------------------------------------------------------- */
  /* Pantalla inicial con la puerta redonda.
     Se muestra una vez por visita; se salta si se llega con un enlace
     personal (#editar) o al panel (#anfitrion). */
  const portal = $("#portal");
  const site = $("#site");
  const door = $(".door");
  const skipPortal = /^#(editar=|anfitrion)/.test(location.hash) || sessionStorage.getItem("portal-visto");
  if (!skipPortal) {
    portal.hidden = false;
    document.body.classList.add("portal-open");
    site.inert = true;
    setTimeout(() => door.focus({ preventScroll: true }), 50);
  }
  door.addEventListener("click", () => {
    if (portal.classList.contains("entering")) return;
    door.classList.add("open");
    portal.classList.add("entering");
    try { sessionStorage.setItem("portal-visto", "1"); } catch {}
    const enter = () => {
      document.body.classList.remove("portal-open");
      site.inert = false;
      portal.classList.add("leaving");
      window.scrollTo(0, 0);
      $(".hero-title").focus({ preventScroll: true });
      setTimeout(() => { portal.hidden = true; }, 1500);
    };
    setTimeout(enter, reduceMotion ? 0 : 1300);
  });

  const stars = $(".stars");
  for (let i = 0; i < 26; i++) {
    const s = document.createElement("i");
    s.style.left = Math.random() * 100 + "%";
    s.style.top = Math.random() * 100 + "%";
    s.style.animationDelay = (Math.random() * 3.5).toFixed(2) + "s";
    stars.appendChild(s);
  }

  if (!reduceMotion) {
    const ff = $(".fireflies");
    const n = window.innerWidth < 640 ? 8 : 14;
    for (let i = 0; i < n; i++) {
      const s = document.createElement("span");
      s.className = "firefly";
      const r = (a) => (Math.random() * 2 - 1) * a + "px";
      s.style.cssText = `left:${Math.random() * 100}%;top:${Math.random() * 100}%;--dur:${14 + Math.random() * 14}s;--glow:${3 + Math.random() * 4}s;--delay:${-Math.random() * 20}s;--dx1:${r(60)};--dy1:${r(50)};--dx2:${r(80)};--dy2:${r(70)}`;
      ff.appendChild(s);
    }
  }

  if ("IntersectionObserver" in window && !reduceMotion) {
    const io = new IntersectionObserver((entries) => {
      entries.forEach((e) => { if (e.isIntersecting) { e.target.classList.add("visible"); io.unobserve(e.target); } });
    }, { threshold: 0.12, rootMargin: "0px 0px -40px 0px" });
    $$(".reveal").forEach((el) => io.observe(el));
  } else {
    $$(".reveal").forEach((el) => el.classList.add("visible"));
  }

  /* ---------------------------------------------------------------
     Barra superior: menú del móvil y botón flotante "Confirmar"
     --------------------------------------------------------------- */
  const topbar = $("#topbar"), menuBtn = $("#menu-btn");
  const setMenu = (open) => {
    topbar.classList.toggle("open", open);
    menuBtn.setAttribute("aria-expanded", String(open));
    menuBtn.querySelector(".menu-txt").textContent = open ? "Cerrar" : "Menú";
  };
  const onScroll = () => topbar.classList.toggle("scrolled", window.scrollY > 40);
  window.addEventListener("scroll", onScroll, { passive: true });
  onScroll();
  menuBtn.addEventListener("click", () => setMenu(!topbar.classList.contains("open")));
  $$("#menu-list a").forEach((a) => a.addEventListener("click", () => setMenu(false)));
  document.addEventListener("keydown", (e) => { if (e.key === "Escape" && topbar.classList.contains("open")) { setMenu(false); menuBtn.focus(); } });
  document.addEventListener("click", (e) => { if (topbar.classList.contains("open") && !topbar.contains(e.target)) setMenu(false); });

  const cta = $("#mobile-cta");
  if (cta && "IntersectionObserver" in window) {
    // Se muestra cuando ya has pasado la portada y se oculta al llegar al formulario.
    const seen = { hero: true, form: false };
    const upd = () => cta.classList.toggle("show", !seen.hero && !seen.form);
    const obs = new IntersectionObserver((entries) => {
      entries.forEach((e) => { seen[e.target.id === "inicio" ? "hero" : "form"] = e.isIntersecting; });
      upd();
    });
    obs.observe($("#inicio"));
    obs.observe($("#apuntate"));
  }

  /* ---------------------------------------------------------------
     Acceso a datos: Netlify o modo de prueba (navegador)
     --------------------------------------------------------------- */
  // En Netlify las respuestas van a /api (Netlify Blobs). Si la web se abre
  // en otro sitio (por ejemplo, en tu ordenador), funciona en modo de prueba.
  const DEMO = /^(localhost|127\.0\.0\.1|)$/.test(location.hostname) || location.protocol === "file:" || /[?&]demo\b/.test(location.search);

  async function rpc(fn, args = {}) {
    if (DEMO) return demo[fn](args);
    const res = await fetch("/api/rpc/" + fn, { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(args) });
    const txt = await res.text();
    let data = null;
    try { data = txt ? JSON.parse(txt) : null; } catch { data = txt; }
    if (!res.ok) {
      const err = new Error((data && data.message) || "Error del servidor");
      err.code = data && data.message;
      throw err;
    }
    return data;
  }

  const demo = (() => {
    const KEY = "compania-demo-db";
    const load = () => JSON.parse(localStorage.getItem(KEY) || "[]");
    const save = (rows) => localStorage.setItem(KEY, JSON.stringify(rows));
    const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : String(Date.now()) + Math.random().toString(16).slice(2));
    const clean = (a) => ({
      name: String(a.p_name || "").trim().slice(0, 80),
      attending: a.p_attending,
      people: a.p_attending === "no" ? 0 : Math.min(12, Math.max(1, +a.p_people || 1)),
      allergies: (a.p_allergies || "").trim() || null,
      costume: (a.p_character || "").trim() || null,
      message: (a.p_message || "").trim() || null,
    });
    const pub = ({ edit_token, ...r }) => r;
    const delay = (v) => new Promise((ok) => setTimeout(() => ok(v), 250));
    return {
      rsvp_submit(a) {
        const rows = load();
        const row = { id: uuid(), edit_token: uuid(), ...clean(a), created_at: new Date().toISOString(), updated_at: new Date().toISOString() };
        rows.push(row); save(rows);
        return delay([{ rsvp_id: row.id, token: row.edit_token }]);
      },
      rsvp_get(a) {
        const r = load().find((x) => x.id === a.p_id && x.edit_token === a.p_token);
        return delay(r ? [pub(r)] : []);
      },
      rsvp_update(a) {
        const rows = load();
        const i = rows.findIndex((x) => x.id === a.p_id && x.edit_token === a.p_token);
        if (i < 0) return delay(false);
        rows[i] = { ...rows[i], ...clean(a), updated_at: new Date().toISOString() };
        save(rows);
        return delay(true);
      },
      rsvp_cancel(a) {
        const rows = load();
        const next = rows.filter((x) => !(x.id === a.p_id && x.edit_token === a.p_token));
        save(next);
        return delay(next.length !== rows.length);
      },
      company_list() {
        return delay(load().filter((r) => r.attending === "si").map(({ name, people, costume }) => ({ name, people, costume })));
      },
      host_list(a) {
        if (a.p_password !== "demo") return delay(null).then(() => { const e = new Error("Clave incorrecta"); e.code = "clave_incorrecta"; throw e; });
        return delay(load().map(pub));
      },
    };
  })();

  /* ---------------------------------------------------------------
     Formulario de asistencia
     --------------------------------------------------------------- */
  const form = $("#rsvp-form");
  const wrap = $("#sheet-wrap");
  const welcome = $("#welcome");
  const mineBox = $("#mine");
  const errBox = $("#form-error");
  const submitBtn = $("#submit-btn");
  const peopleInput = $("#f-people");
  const nameInput = $("#f-name");
  let mine = readMine();
  let mineData = null;
  let editing = false;

  function readMine() {
    // Enlace personal: #editar=<id>.<token>
    const m = location.hash.match(/^#editar=([0-9a-f-]{20,})\.([0-9a-f-]{20,})$/i);
    if (m) {
      const v = { id: m[1], token: m[2] };
      try { localStorage.setItem(MINE_KEY, JSON.stringify(v)); } catch {}
      history.replaceState(null, "", location.pathname + location.search + "#apuntate");
      return v;
    }
    try { return JSON.parse(localStorage.getItem(MINE_KEY) || "null"); } catch { return null; }
  }
  function storeMine(v) {
    mine = v;
    try { v ? localStorage.setItem(MINE_KEY, JSON.stringify(v)) : localStorage.removeItem(MINE_KEY); } catch {}
  }
  const editUrl = () => location.origin + location.pathname + "#editar=" + mine.id + "." + mine.token;

  function attendingValue() { const r = form.querySelector("input[name=attending]:checked"); return r ? r.value : ""; }
  function syncComing() {
    const no = attendingValue() === "no";
    $(".only-coming").hidden = no;
  }
  form.addEventListener("change", (e) => { if (e.target.name === "attending") { syncComing(); errBox.textContent = ""; } });

  $$(".btn-step").forEach((b) => b.addEventListener("click", () => {
    const v = Math.min(12, Math.max(1, (+peopleInput.value || 1) + +b.dataset.step));
    peopleInput.value = v;
  }));
  peopleInput.addEventListener("blur", () => { peopleInput.value = Math.min(12, Math.max(1, Math.round(+peopleInput.value) || 1)); });

  const charInput = $("#f-character");
  $$(".chip").forEach((c) => c.addEventListener("click", () => {
    charInput.value = c.textContent;
    $$(".chip").forEach((x) => x.setAttribute("aria-pressed", String(x === c)));
  }));
  charInput.addEventListener("input", () => $$(".chip").forEach((x) => x.setAttribute("aria-pressed", String(x.textContent === charInput.value))));

  function fillForm(d) {
    nameInput.value = d.name || "";
    const r = form.querySelector(`input[name=attending][value="${d.attending}"]`);
    if (r) r.checked = true;
    peopleInput.value = d.people || 1;
    form.allergies.value = d.allergies || "";
    charInput.value = d.costume || "";
    form.message.value = d.message || "";
    charInput.dispatchEvent(new Event("input"));
    syncComing();
  }

  form.addEventListener("submit", async (e) => {
    e.preventDefault();
    errBox.textContent = "";
    $$(".field.invalid").forEach((f) => f.classList.remove("invalid"));
    if (form.website.value) return; // robot
    const name = nameInput.value.trim();
    const attending = attendingValue();
    if (!name) {
      nameInput.closest(".field").classList.add("invalid");
      errBox.textContent = "Escribe tu nombre para poder firmar en el libro.";
      nameInput.focus();
      return;
    }
    if (!attending) {
      errBox.textContent = "Dinos si vienes: elige uno de los tres sellos.";
      form.querySelector("input[name=attending]").focus();
      return;
    }
    const args = {
      p_name: name,
      p_attending: attending,
      p_people: attending === "no" ? 0 : Math.min(12, Math.max(1, +peopleInput.value || 1)),
      p_allergies: attending === "no" ? "" : form.allergies.value.trim(),
      p_character: attending === "no" ? "" : charInput.value.trim(),
      p_message: form.message.value.trim(),
    };
    submitBtn.disabled = true;
    submitBtn.textContent = "Lacrando…";
    try {
      if (editing && mine) {
        const ok = await rpc("rsvp_update", { p_id: mine.id, p_token: mine.token, ...args });
        if (!ok) throw new Error("No encontramos tu respuesta anterior");
      } else {
        const res = await rpc("rsvp_submit", args);
        const row = Array.isArray(res) ? res[0] : res;
        storeMine({ id: row.rsvp_id, token: row.token });
      }
      mineData = { name: args.p_name, attending, people: args.p_people, allergies: args.p_allergies, costume: args.p_character, message: args.p_message };
      await rollUpThenWelcome();
      loadCompany(true);
    } catch (err) {
      console.error(err);
      errBox.textContent = "Vaya, un trasgo se ha comido el mensaje. Inténtalo otra vez en un momento.";
    } finally {
      submitBtn.disabled = false;
      submitBtn.textContent = editing ? "Guardar los cambios" : "Firmar en el libro";
    }
  });

  function rollUpThenWelcome() {
    return new Promise((done) => {
      const finish = () => {
        wrap.classList.remove("rolling");
        wrap.hidden = true;
        editing = false;
        showWelcome(true);
        done();
      };
      if (reduceMotion) return finish();
      wrap.style.setProperty("--h", form.offsetHeight - 26 + "px");
      wrap.classList.add("rolling");
      wrap.scrollIntoView({ behavior: "smooth", block: "start" });
      setTimeout(finish, 950);
    });
  }

  const WELCOME = {
    si: ["¡Bienvenido a la Compañía!", (d) => `Tu nombre ya está en el libro, ${d.name}. ${d.people > 1 ? `Os esperamos a los ${d.people}` : "Te esperamos"} con la mesa puesta${d.costume ? ` y con ganas de ver a tu ${d.costume.toLowerCase()}` : ""}.`],
    quizas: ["Te guardamos un sitio en la mesa", (d) => `Apuntado como «aún no lo sé», ${d.name}. Cuando lo tengas claro, vuelve aquí y cambia tu respuesta.`],
    no: ["¡Te echaremos de menos!", (d) => `Gracias por avisar, ${d.name}. Brindaremos a tu salud con una jarra bien llena.`],
  };

  function showWelcome(animate) {
    const d = mineData;
    const [title, text] = WELCOME[d.attending] || WELCOME.si;
    $("#welcome-title").textContent = title;
    $("#welcome-text").textContent = text(d);
    $("#edit-url").value = editUrl();
    mineBox.hidden = true;
    welcome.hidden = false;
    welcome.classList.remove("show");
    if (animate) { void welcome.offsetWidth; welcome.classList.add("show"); welcome.focus({ preventScroll: true }); }
  }

  function showForm(asEdit) {
    editing = asEdit;
    welcome.hidden = true;
    mineBox.hidden = true;
    wrap.hidden = false;
    $("#cancel-edit").hidden = !asEdit;
    submitBtn.textContent = asEdit ? "Guardar los cambios" : "Firmar en el libro";
    if (asEdit && mineData) fillForm(mineData);
  }

  document.addEventListener("click", async (e) => {
    const b = e.target.closest("[data-action]");
    if (!b) return;
    if (b.dataset.action === "edit") {
      showForm(true);
      $("#apuntate").scrollIntoView({ behavior: reduceMotion ? "auto" : "smooth" });
      nameInput.focus({ preventScroll: true });
    }
    if (b.dataset.action === "cancel") {
      if (!confirm("¿Seguro que quieres borrar tu respuesta del libro de la Compañía?")) return;
      try {
        await rpc("rsvp_cancel", { p_id: mine.id, p_token: mine.token });
      } catch (err) { console.error(err); alert("No se ha podido cancelar. Inténtalo de nuevo."); return; }
      storeMine(null);
      mineData = null;
      form.reset();
      syncComing();
      showForm(false);
      loadCompany(true);
    }
  });
  $("#cancel-edit").addEventListener("click", () => { editing = false; wrap.hidden = true; showWelcome(false); });

  $("#copy-edit").addEventListener("click", async () => {
    const inp = $("#edit-url");
    try { await navigator.clipboard.writeText(inp.value); }
    catch { inp.select(); document.execCommand && document.execCommand("copy"); }
    const b = $("#copy-edit");
    b.textContent = "¡Copiado!";
    setTimeout(() => (b.textContent = "Copiar"), 1800);
  });

  async function initMine() {
    if (!mine) return;
    try {
      const res = await rpc("rsvp_get", { p_id: mine.id, p_token: mine.token });
      const row = Array.isArray(res) ? res[0] : res;
      if (!row) { storeMine(null); return; }
      mineData = row;
      wrap.hidden = true;
      showWelcome(false);
    } catch (err) { console.error(err); }
  }

  /* ---------------------------------------------------------------
     La Compañía (lista pública)
     --------------------------------------------------------------- */
  let lastCount = null;
  async function loadCompany(highlight) {
    let rows = [];
    try { rows = (await rpc("company_list")) || []; } catch (err) { console.error(err); return; }
    const list = $("#company-list");
    list.innerHTML = "";
    let total = 0;
    rows.forEach((r, i) => {
      total += r.people || 0;
      const li = document.createElement("li");
      if (highlight && i === rows.length - 1) li.className = "new";
      const meta = [`<b>${r.people}</b> ${r.people === 1 ? "persona" : "personas"}`];
      if (r.costume) meta.push(esc(r.costume));
      li.innerHTML = `<span class="sig">${esc(r.name)}</span><span class="sig-meta">${meta.join(" · ")}</span>`;
      list.appendChild(li);
    });
    $("#company-empty").hidden = rows.length > 0;
    const c = $("#count");
    c.textContent = total;
    if (lastCount !== null && lastCount !== total) { c.classList.remove("bump"); void c.offsetWidth; c.classList.add("bump"); }
    lastCount = total;
  }

  /* ---------------------------------------------------------------
     Panel del anfitrión
     --------------------------------------------------------------- */
  const panel = $("#panel");
  const PASS_KEY = "compania-host";
  let hostRows = [];
  $("#demo-note").hidden = !DEMO;
  if (DEMO) console.info("Modo de prueba: las respuestas se guardan solo en este navegador.");

  function openPanel() {
    if (!panel.open) panel.showModal();
    const saved = sessionStorage.getItem(PASS_KEY);
    if (saved) loadHost(saved); else $("#host-pass").focus();
  }
  function closePanel() {
    if (panel.open) panel.close();
    if (location.hash === "#anfitrion") history.replaceState(null, "", location.pathname + location.search);
  }
  $("#host-link").addEventListener("click", (e) => { e.preventDefault(); openPanel(); });
  $("#panel-close").addEventListener("click", closePanel);
  panel.addEventListener("click", (e) => { if (e.target === panel) closePanel(); });
  window.addEventListener("hashchange", () => { if (location.hash === "#anfitrion") openPanel(); });
  if (location.hash === "#anfitrion") openPanel();

  $("#login-form").addEventListener("submit", (e) => {
    e.preventDefault();
    loadHost($("#host-pass").value);
  });
  $("#refresh-host").addEventListener("click", () => loadHost(sessionStorage.getItem(PASS_KEY)));
  $("#logout").addEventListener("click", () => {
    sessionStorage.removeItem(PASS_KEY);
    hostRows = [];
    $("#host-data").hidden = true;
    $("#login-form").hidden = false;
    $("#host-pass").value = "";
  });

  async function loadHost(pass) {
    const err = $("#login-error");
    err.textContent = "";
    try {
      hostRows = (await rpc("host_list", { p_password: pass })) || [];
    } catch (e) {
      sessionStorage.removeItem(PASS_KEY);
      $("#host-data").hidden = true;
      $("#login-form").hidden = false;
      err.textContent = /clave/i.test(e.code || e.message) ? "Esa no es la clave. Ni hablar, amigo." : "No se ha podido conectar. Inténtalo de nuevo.";
      return;
    }
    sessionStorage.setItem(PASS_KEY, pass);
    $("#login-form").hidden = true;
    $("#host-data").hidden = false;
    renderHost();
  }

  const ATT = { si: "Sí", no: "No", quizas: "Aún no lo sabe" };
  const fmtDate = (s) => new Intl.DateTimeFormat("es-ES", { dateStyle: "short", timeStyle: "short" }).format(new Date(s));

  function renderHost() {
    const sum = (k) => hostRows.filter((r) => r.attending === k).reduce((a, r) => a + (r.people || 0), 0);
    const cnt = (k) => hostRows.filter((r) => r.attending === k).length;
    $("#st-people").textContent = sum("si");
    $("#st-si").textContent = `${cnt("si")} ${cnt("si") === 1 ? "respuesta" : "respuestas"}`;
    $("#st-maybe").textContent = sum("quizas");
    $("#st-q").textContent = `${cnt("quizas")} ${cnt("quizas") === 1 ? "respuesta" : "respuestas"}`;
    $("#st-no").textContent = cnt("no");

    const al = $("#allergy-list");
    const withAllergy = hostRows.filter((r) => r.attending !== "no" && r.allergies);
    al.innerHTML = withAllergy.length
      ? withAllergy.map((r) => `<li><strong>${esc(r.name)}</strong>${r.attending === "quizas" ? " <em>(en duda)</em>" : ""}: ${esc(r.allergies)}</li>`).join("")
      : "<li><em>Nadie ha indicado alergias ni intolerancias.</em></li>";

    const sorted = [...hostRows].sort((a, b) => new Date(b.updated_at || b.created_at) - new Date(a.updated_at || a.created_at));
    $("#host-rows").innerHTML = sorted.length
      ? sorted.map((r) => `<tr>
          <td><strong>${esc(r.name)}</strong></td>
          <td><span class="tag tag-${r.attending}">${ATT[r.attending] || r.attending}</span></td>
          <td>${r.people}</td>
          <td>${esc(r.allergies || "")}</td>
          <td>${esc(r.costume || "")}</td>
          <td>${esc(r.message || "")}</td>
          <td>${fmtDate(r.updated_at || r.created_at)}</td></tr>`).join("")
      : `<tr><td colspan="7"><em>Todavía no hay respuestas.</em></td></tr>`;
  }

  $("#dl-csv").addEventListener("click", () => {
    const head = ["Nombre", "Asistencia", "Personas", "Alergias", "Personaje", "Mensaje", "Fecha de respuesta", "Última modificación"];
    const cell = (v) => {
      let s = String(v == null ? "" : v);
      if (/^[=+\-@]/.test(s)) s = "'" + s; // evita fórmulas al abrir en Excel
      return '"' + s.replace(/"/g, '""') + '"';
    };
    const lines = [head, ...hostRows.map((r) => [r.name, ATT[r.attending], r.people, r.allergies, r.costume, r.message, fmtDate(r.created_at), fmtDate(r.updated_at || r.created_at)])]
      .map((row) => row.map(cell).join(";"));
    download("﻿" + lines.join("\r\n"), "compania-respuestas.csv", "text/csv;charset=utf-8");
  });

  /* ---------------------------------------------------------------
     Utilidades
     --------------------------------------------------------------- */
  function esc(s) {
    return String(s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }
  function download(content, filename, type) {
    const url = URL.createObjectURL(new Blob([content], { type }));
    const a = document.createElement("a");
    a.href = url; a.download = filename;
    document.body.appendChild(a); a.click(); a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 1000);
  }

  syncComing();
  initMine();
  loadCompany(false);
})();
