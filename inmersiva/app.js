// Experiencia inmersiva BMV: acto 1 (vídeo + eslóganes), acto 2 (secuencia por scroll) y carga diferida del acto 3 (pabellón 3D).
const movimientoReducido = matchMedia('(prefers-reduced-motion: reduce)').matches;
if (movimientoReducido) document.documentElement.classList.add('estatico');

const config = await fetch('config.json?v=20261203d').then(r => r.json());

// ───────────── Acto 1 ─────────────
// Reloj de los eslóganes: interno, con la duración de config. El vídeo de portada es un bucle corto (5 s)
// que se repite por debajo; pausar el reloj también pausa el vídeo.
function crearReloj(video, duracion) {
  let pausado = movimientoReducido, base = performance.now(), acumulado = 0;
  const ahora = () => (acumulado + (pausado ? 0 : (performance.now() - base) / 1000)) % duracion;
  return {
    ahora,
    get pausado() { return pausado; },
    pausar() { if (!pausado) { acumulado = ahora(); pausado = true; } video.pause(); },
    reanudar() { if (pausado) { base = performance.now(); pausado = false; } video.play().catch(() => {}); },
    ir(t) { acumulado = t; base = performance.now(); },
  };
}

const video = document.getElementById('video');
const a1 = config.acto1;
const reloj = crearReloj(video, a1.duracion);
const vertical = matchMedia('(max-aspect-ratio: 3/4)').matches;
video.src = vertical ? a1.video_vertical : a1.video_horizontal;
video.addEventListener('loadeddata', () => {
  document.querySelector('#acto1 .poster').hidden = true;
  if (!reloj.pausado) video.play().catch(() => {});
}, { once: true });
video.addEventListener('error', () => { /* sin vídeo todavía: sigue el reloj interno sobre el póster */ }, { once: true });

const cajaEsloganes = document.getElementById('esloganes');
const cajaPuntos = document.getElementById('puntos');
const esloganes = a1.esloganes.map((e, i) => {
  const el = document.createElement('div');
  el.className = 'eslogan';
  el.innerHTML = `${e.texto} <em>${e.destacado}</em>`;
  el.hidden = true;
  cajaEsloganes.append(el);
  const punto = document.createElement('button');
  punto.type = 'button';
  punto.setAttribute('aria-label', `Ir al eslogan ${i + 1}`);
  punto.innerHTML = '<i></i>';
  punto.addEventListener('click', () => reloj.ir(e.inicio + 0.01));
  cajaPuntos.append(punto);
  return { ...e, el, punto, barra: punto.firstChild };
});

let actual = -1;
function pintarActo1() {
  const t = reloj.ahora();
  const i = esloganes.findIndex(e => t >= e.inicio && t < e.fin);
  if (i !== actual) {
    esloganes.forEach((e, k) => {
      const activo = k === i;
      e.punto.setAttribute('aria-current', activo);
      if (activo) { e.el.hidden = false; requestAnimationFrame(() => e.el.classList.add('visible')); }
      else { e.el.classList.remove('visible'); e.el.hidden = true; }
    });
    actual = i;
  }
  if (i >= 0) {
    const e = esloganes[i];
    e.barra.style.transform = `scaleX(${(t - e.inicio) / (e.fin - e.inicio)})`;
  }
}

const botonPausa = document.getElementById('pausa');
const iconoPausa = botonPausa.innerHTML;
const iconoPlay = '<svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M7 4.5v15l12-7.5z"/></svg>';
function actualizarBotonPausa() {
  botonPausa.innerHTML = reloj.pausado ? iconoPlay : iconoPausa;
  botonPausa.setAttribute('aria-label', reloj.pausado ? 'Reproducir' : 'Pausar');
}
botonPausa.addEventListener('click', () => {
  reloj.pausado ? reloj.reanudar() : reloj.pausar();
  actualizarBotonPausa();
});
actualizarBotonPausa();

// ───────────── Sonido (desactivado por defecto; el navegador solo deja sonar tras un toque) ─────────────
const botonSonido = document.getElementById('sonido');
const iconoMudo = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="m16 9 5 6m0-6-5 6"/></svg>';
const iconoSonido = '<svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" aria-hidden="true"><path d="M11 5 6 9H3v6h3l5 4z" fill="currentColor"/><path d="M15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
const sonido = { activo: false, pistas: null, enPortada: true };
function pistas() {
  if (sonido.pistas) return sonido.pistas;
  const crear = (src, vol, bucle = false) => { const a = new Audio(src); a.preload = 'auto'; a.volume = vol; a.loop = bucle; return a; };
  return (sonido.pistas = { portada: crear('audio/portada.mp3', 1, true), gol: crear('audio/gol.mp3', .9), aplauso: crear('audio/aplauso.mp3', .6) });
}
function tocar(nombre) {
  if (!sonido.activo) return;
  const a = pistas()[nombre];
  a.currentTime = 0; a.play().catch(() => {});
}
// La pista de la portada dura lo mismo que el vídeo (5 s): se sincroniza con él y solo suena mientras se ve la portada
function sincronizarPortada() {
  if (!sonido.activo) return;
  const a = pistas().portada;
  const debeSonar = sonido.enPortada && !reloj.pausado;
  if (!debeSonar) { if (!a.paused) a.pause(); return; }
  if (a.paused) a.play().catch(() => {});
  if (video.readyState >= 2 && Math.abs(a.currentTime - video.currentTime) > .15) a.currentTime = video.currentTime;
}
function ponerSonido(activo) {
  sonido.activo = activo;
  botonSonido.setAttribute('aria-pressed', activo);
  botonSonido.setAttribute('aria-label', activo ? 'Silenciar' : 'Activar sonido');
  botonSonido.innerHTML = activo ? iconoSonido : iconoMudo;
  if (!activo && sonido.pistas) Object.values(sonido.pistas).forEach(a => a.pause());
  try { localStorage.setItem('bmv-sonido', activo ? '1' : '0'); } catch {}
}
botonSonido.addEventListener('click', () => ponerSonido(!sonido.activo));
ponerSonido(false);
// Si el visitante lo activó en otra visita, se reactiva en su primer toque (antes el navegador no lo permite)
let recordado = false;
try { recordado = localStorage.getItem('bmv-sonido') === '1'; } catch {}
if (recordado) addEventListener('pointerdown', e => { if (!sonido.activo && e.target !== botonSonido) ponerSonido(true); }, { once: true });
new IntersectionObserver(e => { sonido.enPortada = e[0].isIntersecting; }).observe(document.getElementById('acto1'));
// El pabellón 3D avisa cuando el público celebra
addEventListener('bmv:celebra', () => tocar('aplauso'));

// ───────────── Acto 2 ─────────────
const a2 = config.acto2;
const seccion2 = document.getElementById('acto2');
const fijo2 = seccion2.querySelector('.fijo');
const lienzo = document.getElementById('lienzo2');
const ctx = lienzo.getContext('2d');
const texto2 = document.getElementById('texto2');
const barra2 = document.getElementById('barra2');
const insignia2 = document.getElementById('insignia2');
const destello2 = document.getElementById('destello2');
const cine2 = document.getElementById('cine2');
const fotogramas = new Array(a2.fotogramas);
let ultimoPintado = -1;

seccion2.style.height = `${a2.alto_scroll_vh}vh`;
document.getElementById('dorsal2').textContent = a2.insignia.dorsal;
document.getElementById('nombre2').textContent = a2.insignia.texto;

// Escritorio: 1280×738 (~20 MB). Pantallas estrechas o con ahorro de datos: 832×480 (~10 MB).
const ahorroDatos = navigator.connection?.saveData === true;
const carpeta2 = (innerWidth < a2.ancho_movil || ahorroDatos) ? a2.carpetas.movil : a2.carpetas.escritorio;

function rutaFotograma(i) {
  return `${carpeta2}${a2.prefijo}${String(i).padStart(4, '0')}${a2.extension}`;
}
function cargarFotograma(i) {
  if (fotogramas[i]) return fotogramas[i];
  const img = new Image();
  img.decoding = 'async';
  img.src = rutaFotograma(i);
  img.onload = () => { if (Math.abs(i - indiceObjetivo) <= 1) pintarMezcla(indiceObjetivo, true); };
  return (fotogramas[i] = img);
}
// Carga progresiva: primero los fotogramas iniciales en orden (lo primero que se ve al hacer scroll),
// después cada 8.º de todo el plano (vista previa rápida) y luego el resto, de grueso a fino
function precargar() {
  const orden = [];
  const vistos = new Set();
  const poner = i => { if (!vistos.has(i)) { vistos.add(i); orden.push(i); } };
  for (let i = 0; i < Math.min(a2.precarga_inicial, a2.fotogramas); i++) poner(i);
  for (const paso of [8, 4, 2, 1]) for (let i = 0; i < a2.fotogramas; i += paso) poner(i);
  let k = 0;
  const siguiente = () => { for (let n = 0; n < 6 && k < orden.length; n++) cargarFotograma(orden[k++]); if (k < orden.length) setTimeout(siguiente, 60); };
  siguiente();
}

function ajustarLienzo() {
  const dpr = Math.min(devicePixelRatio || 1, 2);
  lienzo.width = Math.round(lienzo.clientWidth * dpr);
  lienzo.height = Math.round(lienzo.clientHeight * dpr);
  ultimoPintado = -1;
}

const lista = i => { const f = fotogramas[i]; return f && f.complete && f.naturalWidth ? f : null; };
// En pantallas más estrechas que el vídeo, el recorte sigue al 11 (config.acto2.foco_vertical), interpolando entre puntos
function foco(fi) {
  const pts = a2.foco_vertical?.puntos;
  if (!pts) return .5;
  if (fi <= pts[0][0]) return pts[0][1];
  for (let k = 1; k < pts.length; k++) {
    const [f1, x1] = pts[k], [f0, x0] = pts[k - 1];
    if (fi <= f1) return x0 + (x1 - x0) * (fi - f0) / Math.max(1e-6, f1 - f0);
  }
  return pts[pts.length - 1][1];
}
// Dibuja con "object-fit: cover" y la opacidad indicada; fx = punto del vídeo que debe quedar centrado
function dibujar(img, alfa, fx = .5) {
  const { width: W, height: H } = lienzo;
  const s = Math.max(W / img.naturalWidth, H / img.naturalHeight);
  const w = img.naturalWidth * s, h = img.naturalHeight * s;
  const x = Math.min(0, Math.max(W - w, W / 2 - fx * w));
  ctx.globalAlpha = alfa;
  ctx.drawImage(img, x, (H - h) / 2, w, h);
  ctx.globalAlpha = 1;
}
// Índice fraccionario: pinta el fotograma i y funde encima el i+1 según la fracción (movimiento continuo al hacer scroll).
// Si el fotograma aún no ha cargado, usa el cargado más cercano.
function pintarMezcla(fi, forzar = false) {
  if (!forzar && Math.abs(fi - ultimoPintado) < .004) return;
  const i = Math.floor(fi), f = fi - i;
  let img = lista(i), exacto = !!img;
  for (let d = 1; !img && d < a2.fotogramas; d++) img = lista(i - d) || lista(i + d);
  if (!img) return;
  const fx = foco(fi);
  dibujar(img, 1, fx);
  const sig = f > .02 && exacto ? lista(i + 1) : null;
  if (sig) dibujar(sig, f, fx);
  ultimoPintado = exacto && (f <= .02 || sig) ? fi : -1;
}

let indiceObjetivo = 0, pSuave = null, golSonado = false, ultimoT2 = null;
function pintarActo2() {
  const r = seccion2.getBoundingClientRect();
  const recorrido = r.height - innerHeight;
  const p = Math.min(1, Math.max(0, -r.top / recorrido));
  // Inercia: la imagen sigue al scroll con suavidad en lugar de saltar de fotograma en fotograma
  // Inercia dependiente del tiempo (no de los fotogramas pintados): alcanza el scroll en ~0,3 s aunque el navegador vaya lento
  const ahora2 = performance.now(), dt = Math.min(.25, (ahora2 - (ultimoT2 ?? ahora2)) / 1000); ultimoT2 = ahora2;
  const quieto = pSuave === null || Math.abs(p - pSuave) < .0005;
  pSuave = quieto ? p : pSuave + (p - pSuave) * (1 - Math.exp(-dt / .09));
  indiceObjetivo = pSuave * (a2.fotogramas - 1);
  // El fundido entre fotogramas solo mientras hay movimiento; quieto, el fotograma exacto (sin imagen fantasma)
  pintarMezcla(quieto ? Math.round(indiceObjetivo) : indiceObjetivo);
  // Destello con el escudo que tapa el corte de la celebración a la vista aérea
  const ds = a2.destello;
  const fuerzaD = ds ? Math.max(0, 1 - Math.abs(pSuave - ds.centro) / ds.ancho) : 0;
  destello2.style.opacity = (fuerzaD ** .7).toFixed(3);
  // Sonido del gol: al cruzar hacia delante el momento del lanzamiento (un poco antes del destello); se rearma al volver atrás
  if (ds) {
    const disparo = ds.centro - ds.ancho * 2.4;
    if (!golSonado && pSuave >= disparo && pSuave < ds.centro + ds.ancho) { golSonado = true; tocar('gol'); }
    else if (pSuave < disparo - .05) golSonado = false;
  }
  if (fuerzaD > 0) destello2.firstElementChild.style.transform = `scale(${(.85 + .3 * (1 - fuerzaD)).toFixed(3)})`;
  barra2.style.height = `${p * 100}%`;
  const t = a2.textos.find(x => p >= x.desde && p <= x.hasta);
  if (t) texto2.textContent = t.texto;
  texto2.style.opacity = t ? 1 : 0;

  insignia2.classList.toggle('visible', p >= a2.insignia.desde && p <= a2.insignia.hasta);

  // Fundido del último fotograma al pabellón 3D, que está justo debajo (misma vista inicial que CAM_FINAL)
  // Franjas de cine: cerradas durante la jugada, se abren entre franjas.abren y el inicio del fundido al 3D
  const fr = a2.franjas;
  if (fr) {
    const k = Math.min(1, Math.max(0, (pSuave - fr.abren) / Math.max(1e-6, a2.fundido_3d.desde - fr.abren)));
    cine2.style.setProperty('--franja', (1 - k * k * (3 - 2 * k)).toFixed(3));
  }
  const d = a2.fundido_3d.desde;
  const opacidad = p <= d ? 1 : Math.max(0, 1 - (p - d) / (1 - d));
  fijo2.style.opacity = opacidad.toFixed(3);
  fijo2.style.pointerEvents = opacidad < .05 ? 'none' : '';
}

// Recorrido del fundido al 3D en píxeles: el acto 3 sube esa distancia (CSS --fundido) para estar quieto durante el fundido
function ajustarFundido() {
  const recorrido = seccion2.offsetHeight - innerHeight;
  document.documentElement.style.setProperty('--fundido', `${Math.round((1 - a2.fundido_3d.desde) * recorrido)}px`);
}

if (!movimientoReducido) {
  ajustarLienzo();
  ajustarFundido();
  addEventListener('resize', () => { ajustarLienzo(); ajustarFundido(); pintarActo2(); });
  // Empieza a precargar cuando el usuario se acerca al acto 2
  new IntersectionObserver((ent, obs) => {
    if (ent[0].isIntersecting) { precargar(); obs.disconnect(); }
  }, { rootMargin: '100% 0px' }).observe(seccion2);
}

// ───────────── Bucle de pintado ─────────────
function bucle() {
  pintarActo1();
  sincronizarPortada();
  if (!movimientoReducido) pintarActo2();
  requestAnimationFrame(bucle);
}
bucle();

// ───────────── Acto 3 (carga diferida) ─────────────
const seccion3 = document.getElementById('acto3');
document.getElementById('bienvenida3').textContent = config.acto3.bienvenida;
document.getElementById('indicacion3').textContent = config.acto3.indicacion;
new IntersectionObserver(async (ent, obs) => {
  if (!ent[0].isIntersecting) return;
  obs.disconnect();
  try {
    const { iniciarPabellon } = await import('./pabellon_real.js?v=20261203i');  // imagen real + bucle H3 (el 3D sigue en pabellon.js)
    iniciarPabellon(document.getElementById('escena3'), config.acto3, { movimientoReducido });
  } catch (err) {
    console.error(err);
    document.getElementById('cargando3').textContent = 'No se pudo cargar el pabellón en este dispositivo.';
  }
}, { rootMargin: '150% 0px' }).observe(seccion3);  // pronto: debe estar listo antes del fundido del acto 2
