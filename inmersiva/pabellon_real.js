// Acto 3 con imagen real: el último fotograma del acto 2 (vista aérea del pabellón) y, encima, un bucle de 5 s
// generado con MiniMax H3 que empieza y acaba en ese mismo fotograma. Cámara fija, así que los botones van en
// coordenadas de la imagen (1280×720). Misma interfaz que pabellon.js: iniciarPabellon(seccion, datos, opciones).

const IMG_W = 1280, IMG_H = 720;
// Punto de cada botón en la imagen (el botón se dibuja encima del punto, con la punta en él)
const PUNTOS = {
  porteria: [302, 236],
  gradas: [760, 176],
  marcador: [863, 168],   // bajo la pantalla del marcador, para no taparla
  banquillo: [300, 412],
  playa: [1262, 400],     // el acceso está fuera de plano, en la pared derecha
};
const FOCO_Y = .25;       // en pantallas muy apaisadas se recorta más abajo que arriba: el marcador queda a la vista

export function iniciarPabellon(seccion, datos, { movimientoReducido }) {
  const ancho = () => seccion.clientWidth, alto = () => seccion.clientHeight;

  // Debajo, la imagen (= último fotograma del acto 2, sin salto en el fundido). Encima, el bucle, que aparece con
  // un fundido cuando empieza a reproducirse: su primer fotograma no es idéntico a la imagen.
  const medio = document.createElement('img');
  medio.className = 'medio3'; medio.alt = ''; medio.src = 'video/pabellon-1920.webp';
  const capas = [medio];
  let video = null;
  if (!movimientoReducido) {
    video = document.createElement('video');
    video.className = 'medio3 bucle3';
    Object.assign(video, { muted: true, loop: true, playsInline: true, preload: 'auto' });
    video.setAttribute('aria-hidden', 'true');
    video.src = 'video/pabellon-bucle.mp4?v=20261203';
    video.addEventListener('playing', () => video.classList.add('visible'), { once: true });
    capas.push(video);
  }
  seccion.prepend(...capas);
  document.getElementById('cargando3')?.remove();

  // ── Encuadre: como object-fit: cover, con el centro horizontal arrastrable cuando la imagen es más ancha que la pantalla
  let focoX = .55;   // el encuadre móvil del acto 2 acaba en 0,55: sin salto al pasar al acto 3
  function geometria() {
    const W = ancho(), H = alto(), k = Math.max(W / IMG_W, H / IMG_H);
    const dw = IMG_W * k, dh = IMG_H * k;
    return { k, x0: (W - dw) * focoX, y0: (H - dh) * FOCO_Y, sobraX: dw - W };
  }
  function encuadrar() {
    for (const c of capas) c.style.objectPosition = `${(focoX * 100).toFixed(2)}% ${FOCO_Y * 100}%`;
    colocar();
  }

  // ── Botones ──
  const capa = document.getElementById('etiquetas');
  const puntos = datos.puntos.filter(p => PUNTOS[p.id]).map(p => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'etiqueta3d'; b.textContent = p.elemento;
    b.addEventListener('click', () => abrir(p));
    capa.append(b);
    return { ...p, boton: b };
  });
  function colocar() {
    const { k, x0, y0 } = geometria(), W = ancho(), H = alto();
    for (const p of puntos) {
      const [ix, iy] = PUNTOS[p.id];
      const x = x0 + ix * k, y = y0 + iy * k;
      // Fuera por arriba o por abajo: se oculta. Fuera por un lado (móvil, imagen recortada): se queda pegado
      // a ese borde con una flecha hacia donde está, y se puede tocar igual.
      const fuera = y < 0 || y > H;
      p.boton.style.display = fuera ? 'none' : '';
      if (fuera) continue;
      const lado = x < 0 ? 'izq' : x > W ? 'der' : '';
      p.boton.textContent = (lado === 'izq' ? '‹ ' : '') + p.elemento + (lado === 'der' ? ' ›' : '');
      const mitad = p.boton.offsetWidth / 2, alto_b = p.boton.offsetHeight;
      p.boton.style.left = `${Math.min(Math.max(x, mitad + 8), W - mitad - 8)}px`;
      p.boton.style.top = `${Math.min(Math.max(y, alto_b + 8), H - 8)}px`;
    }
    // Si dos botones se pisan (pasa al pegarlos a los bordes en el móvil), el de abajo baja lo justo
    const puestos = [];
    for (const p of puntos.filter(q => q.boton.style.display !== 'none')
                          .sort((a, b) => parseFloat(a.boton.style.top) - parseFloat(b.boton.style.top))) {
      const b = p.boton, w = b.offsetWidth, h = b.offsetHeight, x = parseFloat(b.style.left);
      let y = parseFloat(b.style.top);
      for (const o of puestos) {
        if (Math.abs(x - o.x) < (w + o.w) / 2 + 4 && Math.abs(y - o.y) < h + 6) y = o.y + h + 6;
      }
      b.style.top = `${y}px`;
      puestos.push({ x, y, w });
    }
  }

  // ── Arrastre horizontal (solo si la imagen no cabe a lo ancho, p. ej. en el móvil) ──
  let arrastrando = false, xInicio = 0, focoInicio = 0;
  medio.addEventListener('pointerdown', e => { arrastrando = true; xInicio = e.clientX; focoInicio = focoX; });
  for (const ev of ['pointerup', 'pointercancel', 'blur']) addEventListener(ev, () => { arrastrando = false; });
  medio.addEventListener('pointermove', e => {
    if (!arrastrando) return;
    const { sobraX } = geometria();
    if (sobraX <= 1) return;
    focoX = Math.min(1, Math.max(0, focoInicio - (e.clientX - xInicio) / sobraX));
    encuadrar();
  });
  medio.addEventListener('dragstart', e => e.preventDefault());

  // ── Panel ──
  const panel = document.getElementById('panel');
  const accion = document.getElementById('panel-accion');
  let abierto = null;
  function abrir(p) {
    abierto = p;
    document.getElementById('panel-elemento').textContent = p.elemento;
    document.getElementById('panel-titulo').textContent = p.titulo;
    document.getElementById('panel-texto').textContent = p.texto;
    accion.hidden = !p.accion;
    if (p.accion) { accion.textContent = p.accion.texto; accion.href = p.accion.enlace; }
    panel.inert = false;
    panel.classList.add('abierto');
    document.getElementById('panel-cerrar').focus({ preventScroll: true });
    dispatchEvent(new Event('bmv:celebra'));
  }
  function cerrar() {
    const volver = abierto && puntos.find(q => q.id === abierto.id)?.boton;
    abierto = null; panel.classList.remove('abierto'); panel.inert = true;
    if (volver && panel.contains(document.activeElement)) volver.focus({ preventScroll: true });
  }
  document.getElementById('panel-cerrar').addEventListener('click', cerrar);
  addEventListener('keydown', e => { if (e.key === 'Escape' && abierto) cerrar(); });
  medio.addEventListener('click', () => { if (abierto) cerrar(); });

  addEventListener('resize', encuadrar);
  medio.addEventListener('load', colocar);

  // El vídeo solo se reproduce con el acto 3 en pantalla; al entrar del todo, aplauso (como antes en el 3D)
  new IntersectionObserver(e => {
    if (!video) return;
    if (e[0].isIntersecting) video.play().catch(() => {}); else video.pause();
  }).observe(seccion);
  new IntersectionObserver((e, obs) => {
    if (e[0].intersectionRatio < .85) return;
    dispatchEvent(new Event('bmv:celebra')); obs.disconnect();
  }, { threshold: [.85] }).observe(seccion);

  encuadrar();
  requestAnimationFrame(colocar);   // tras pintar los botones ya se conoce su tamaño
}
