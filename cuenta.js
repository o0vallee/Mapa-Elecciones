// Careo 27 · Cuenta y anuncio (23 dic 2026)
// Archivo aparte en la raíz del repo: los cierres diarios NO lo tocan (solo reescriben index.html y datos.html).
// El index solo trae <div id="c27Cuenta"></div> y <script type="module" src="/cuenta.js"></script>.
// Para cambiar el anuncio o activar el botón Entrar, edita CONFIG y sube este archivo.

const CONFIG = {
  // Proyecto de Supabase. La llave es la PUBLICABLE (sb_publishable_...). Nunca pongas aquí la sb_secret_.
  supabaseUrl: "https://xcxkwienhojearlntflh.supabase.co",
  publishableKey: "", // vacío = sin botón Entrar (solo anuncio)

  // Anuncio. activo:false lo quita sin tocar el index.
  anuncio: {
    activo: true,
    titulo: "Últimos días gratis",
    texto: "El historial completo de encuestas de las 17 gubernaturas sigue abierto. Aprovéchalo antes de que los meses cerrados pasen a suscripción.",
    enlace: { texto: "Ver datos por estado y mes", href: "/datos.html" },
  },

  // Botón Entrar con enlace mágico (solo si hay publishableKey).
  entrar: {
    mostrar: true,
    sinCuenta: "Ese correo aún no tiene cuenta. Las suscripciones abren pronto.",
  },

  // Librería de Supabase fija por versión y con huella (SRI): si el CDN la cambia, el navegador no la ejecuta.
  sdk: {
    url: "https://cdn.jsdelivr.net/npm/@supabase/supabase-js@2.121.0/dist/umd/supabase.js",
    integrity: "sha384-8iyj9fdzaHyaEbnrpV+/XO7DfQDpyCLUCXjvf8ZUSCdo2V6Tl2aFEkgp+PKsaN+p",
  },
};

const CSS = `
.c27{margin:14px 18px 4px;display:flex;flex-direction:column;gap:8px;align-items:center;}
.c27-banner{width:100%;max-width:760px;padding:10px 14px;border:1px solid var(--line,#2a3540);border-left:3px solid var(--blue,#4b8dff);
  border-radius:10px;background:rgba(22,29,37,.82);color:var(--ink,#eef1f4);font-size:13px;line-height:1.5;text-align:center;}
.c27-banner b{color:var(--blue-chip,#cfe2ff);}
.c27-banner a{color:var(--blue-soft,#8fc2ff);text-decoration:underline;text-underline-offset:2px;white-space:nowrap;}
.c27-acct{display:flex;flex-wrap:wrap;gap:8px;align-items:center;justify-content:center;font-size:12.5px;color:var(--ink-dim,#93a1ad);}
.c27-btn{font:inherit;font-size:12.5px;color:var(--ink,#eef1f4);background:transparent;border:1px solid var(--line,#2a3540);border-radius:999px;
  padding:6px 14px;min-height:32px;cursor:pointer;}
.c27-btn:hover,.c27-btn:focus-visible{border-color:var(--blue,#4b8dff);outline:none;}
.c27-btn.prim{background:var(--blue,#4b8dff);border-color:var(--blue,#4b8dff);color:#fff;}
.c27-btn[disabled]{opacity:.6;cursor:default;}
.c27-form{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center;}
.c27-form input{font:inherit;font-size:16px;color:var(--ink,#eef1f4);background:var(--panel,#161d25);border:1px solid var(--line,#2a3540);
  border-radius:8px;padding:6px 10px;min-height:34px;width:min(260px,70vw);}
.c27-msg{width:100%;text-align:center;}
.c27 .sr{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap;}
`;

const ROOT_ID = "c27Cuenta";
const REF = (CONFIG.supabaseUrl.match(/^https:\/\/([a-z0-9]+)\.supabase\.co/) || [])[1] || "";
const STORAGE_KEY = REF ? `sb-${REF}-auth-token` : "";
const loginOn = () => !!(CONFIG.publishableKey && CONFIG.entrar.mostrar && REF);

let client = null;   // cliente de Supabase (se crea solo si hace falta)
let sdkPromise = null;

function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") n.className = v; else if (k.startsWith("on")) n.addEventListener(k.slice(2), v); else n.setAttribute(k, v);
  }
  for (const k of kids) if (k != null) n.append(k);
  return n;
}

function pintarAnuncio(root) {
  const a = CONFIG.anuncio;
  if (!a || !a.activo) return;
  const p = el("p", { class: "c27-banner", role: "note" },
    el("b", {}, a.titulo + ". "), a.texto + " ");
  if (a.enlace && a.enlace.href) p.append(el("a", { href: a.enlace.href }, a.enlace.texto));
  root.append(p);
}

// ---------- Supabase ----------
function cargarSdk() {
  if (window.supabase && window.supabase.createClient) return Promise.resolve(window.supabase);
  if (sdkPromise) return sdkPromise;
  sdkPromise = new Promise((ok, mal) => {
    const s = document.createElement("script");
    s.src = CONFIG.sdk.url; s.integrity = CONFIG.sdk.integrity; s.crossOrigin = "anonymous"; s.async = true;
    s.onload = () => (window.supabase && window.supabase.createClient ? ok(window.supabase) : mal(new Error("sdk")));
    s.onerror = () => { sdkPromise = null; mal(new Error("sdk")); };
    document.head.append(s);
  });
  return sdkPromise;
}

async function obtenerCliente() {
  if (client) return client;
  const sb = await cargarSdk();
  client = sb.createClient(CONFIG.supabaseUrl, CONFIG.publishableKey, {
    auth: { persistSession: true, autoRefreshToken: true, detectSessionInUrl: true, flowType: "implicit" },
  });
  return client;
}

// ¿Hay algo que hacer con Supabase al abrir la página? Solo si hay sesión guardada o se vuelve de un enlace mágico.
function haySesionOEnlace() {
  try { if (STORAGE_KEY && localStorage.getItem(STORAGE_KEY)) return true; } catch (e) { /* modo privado */ }
  return /(^|[#&])(access_token|error_description)=/.test(location.hash);
}

async function leerCuenta(c, user) {
  const info = { email: user.email || "", rol: null, vigenteHasta: null, lectorCompleto: false, mesesCerrados: [] };
  const { data: perfil, error: e1 } = await c.from("perfiles").select("rol,vigente_hasta").maybeSingle();
  if (e1) throw e1;
  if (perfil) {
    info.rol = perfil.rol; info.vigenteHasta = perfil.vigente_hasta;
    info.lectorCompleto = perfil.rol === "admin" ||
      (perfil.rol === "suscriptor" && (!perfil.vigente_hasta || new Date(perfil.vigente_hasta) > new Date()));
  }
  if (info.lectorCompleto) {
    // Meses cerrados de cada estado (las reglas de la base solo los entregan a admin o suscriptor vigente).
    const { data, error } = await c.from("careo_mensual").select("estado_id,mes,estado_mes,n_encuestas")
      .eq("estado_mes", "cerrado").order("estado_id").order("mes");
    if (error) throw error;
    info.mesesCerrados = data || [];
  }
  return info;
}

// ---------- Interfaz de la cuenta ----------
function pintarCuenta(box, estado) {
  box.replaceChildren();
  const msg = el("div", { class: "c27-msg", role: "status", "aria-live": "polite" });
  if (estado.tipo === "fuera") {
    box.append(el("button", { type: "button", class: "c27-btn", onclick: () => pintarCuenta(box, { tipo: "form" }) }, "Entrar"));
  } else if (estado.tipo === "form") {
    const input = el("input", { type: "email", id: "c27Email", name: "email", autocomplete: "email", required: "", placeholder: "tu@correo.com" });
    const enviar = el("button", { type: "submit", class: "c27-btn prim" }, "Enviarme el enlace");
    const form = el("form", { class: "c27-form", novalidate: "" },
      el("label", { for: "c27Email", class: "sr" }, "Correo"), input, enviar,
      el("button", { type: "button", class: "c27-btn", onclick: () => pintarCuenta(box, { tipo: "fuera" }) }, "Cancelar"));
    form.addEventListener("submit", async (ev) => {
      ev.preventDefault();
      const email = input.value.trim();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) { msg.textContent = "Escribe un correo válido."; return; }
      enviar.disabled = true; msg.textContent = "Enviando…";
      try {
        const c = await obtenerCliente();
        const { error } = await c.auth.signInWithOtp({
          email, options: { shouldCreateUser: false, emailRedirectTo: location.origin + location.pathname },
        });
        if (error) throw error;
        msg.textContent = "Listo. Revisa tu correo y abre el enlace en este mismo navegador.";
        form.remove();
      } catch (e) {
        enviar.disabled = false;
        const t = String((e && (e.message || e.code)) || "");
        if (e && e.status === 429 || /rate limit/i.test(t)) msg.textContent = "Se enviaron muchos enlaces seguidos. Intenta más tarde.";
        else if (/sign ?ups? not allowed|signups|user not found|otp_disabled/i.test(t)) msg.textContent = CONFIG.entrar.sinCuenta;
        else msg.textContent = "No se pudo conectar ahora. El mapa sigue funcionando igual.";
      }
    });
    box.append(form);
    setTimeout(() => input.focus(), 0);
  } else if (estado.tipo === "cargando") {
    msg.textContent = "Revisando tu sesión…";
  } else if (estado.tipo === "dentro") {
    const i = estado.info;
    let txt = i.email;
    if (i.rol === "admin") txt += " · admin";
    else if (i.lectorCompleto) txt += " · suscripción vigente";
    else if (i.rol === "suscriptor") txt += " · suscripción vencida";
    else txt += " · sin suscripción";
    if (i.lectorCompleto) {
      const estados = new Set(i.mesesCerrados.map((r) => r.estado_id)).size;
      txt += ` · historial: ${i.mesesCerrados.length} meses cerrados de ${estados} estados`;
    }
    box.append(el("span", {}, txt), el("button", { type: "button", class: "c27-btn", onclick: salir }, "Salir"));
  } else if (estado.tipo === "error") {
    msg.textContent = estado.texto;
    box.append(el("button", { type: "button", class: "c27-btn", onclick: () => pintarCuenta(box, { tipo: "form" }) }, "Entrar"));
  }
  box.append(msg);

  async function salir() {
    try { const c = await obtenerCliente(); await c.auth.signOut(); } catch (e) { /* sin red: igual limpiamos */ }
    try { if (STORAGE_KEY) localStorage.removeItem(STORAGE_KEY); } catch (e) { /* nada */ }
    publicar(null);
    pintarCuenta(box, { tipo: "fuera" });
  }
}

function publicar(info) {
  window.careo27Cuenta = info;
  try { window.dispatchEvent(new CustomEvent("careo27:cuenta", { detail: info })); } catch (e) { /* nada */ }
}

// Si Supabase no responde, no dejamos "Revisando…" colgado.
function conLimite(promesa, ms) {
  return Promise.race([promesa, new Promise((_, mal) => setTimeout(() => mal(new Error("tiempo")), ms))]);
}

function limpiarUrl() {
  // Al volver del enlace mágico queda un "#" vacío en la dirección; lo quitamos sin recargar.
  try { if (location.href.endsWith("#") && history.replaceState) history.replaceState(history.state, "", location.pathname + location.search); } catch (e) { /* nada */ }
}

async function revisarSesion(box) {
  pintarCuenta(box, { tipo: "cargando" });
  try {
    const intento = revisarSesionSinLimite(box);
    intento.catch(() => {}); // si llega tarde y falla, no deja errores sueltos
    await conLimite(intento, 10000);
  } catch (e) {
    pintarCuenta(box, { tipo: "error", texto: "No se pudo revisar tu sesión ahora. El mapa sigue funcionando igual." });
  }
}

async function revisarSesionSinLimite(box) {
  const c = await obtenerCliente();
  const { data, error } = await c.auth.getSession();
  if (error) throw error;
  const user = data && data.session && data.session.user;
  if (!user) { limpiarUrl(); pintarCuenta(box, { tipo: "fuera" }); return; }
  limpiarUrl();
  const info = await leerCuenta(c, user);
  publicar(info);
  pintarCuenta(box, { tipo: "dentro", info });
}

function iniciar() {
  const root = document.getElementById(ROOT_ID);
  if (!root || root.dataset.listo) return;
  root.dataset.listo = "1";
  const st = document.createElement("style"); st.textContent = CSS; document.head.append(st);
  root.classList.add("c27");
  pintarAnuncio(root);
  if (!loginOn()) return;
  const box = el("div", { class: "c27-acct" });
  root.append(box);
  if (haySesionOEnlace()) revisarSesion(box); else pintarCuenta(box, { tipo: "fuera" });
}

try { iniciar(); } catch (e) { /* nunca rompe el mapa */ }
