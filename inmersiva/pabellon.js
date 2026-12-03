// Acto 3: pabellón 3D inspirado en el Juan Antonio Samaranch (geometría simple, sin modelos externos).
// Pista de balonmano de 40 × 20 m; 1 unidad = 1 metro.
import * as THREE from './vendor/three.module.min.js';

// Colores del pabellón real (fotos de referencias/pabellon-real-*.jpg): parqué de haya, ladrillo, protección azul, asientos turquesa
const C = { azul: 0x1D4ED8, noche: 0x0B1E5B, rosa: 0xEC4899, amarillo: 0xFACC15, blanco: 0xffffff, parque: 0xD2A06A,
  proteccion: 0x1E3F8F, asiento: 0x1AA3B4, hormigon: 0x9CA3AF, techo: 0x3B3F46 };

// Lamas de parqué de haya: tiras estrechas a lo largo de la pista con tono y largo variables
function pintarParque(g, W, H, px) {
  g.fillStyle = '#D2A06A'; g.fillRect(0, 0, W, H);
  const ancho = Math.max(4, Math.round(.14 * px));
  for (let y = 0; y < H; y += ancho) {
    let x = -Math.random() * 2 * px;
    while (x < W) {
      const largo = (1.2 + Math.random() * 1.6) * px;
      const l = 58 + Math.random() * 10, s = 48 + Math.random() * 10;
      g.fillStyle = `hsl(31 ${s}% ${l}%)`;
      g.fillRect(x, y, largo - 1, ancho - 1);
      x += largo;
    }
  }
}

// ── Textura de la pista con las líneas de balonmano (negras, la de 9 m blanca, como en el pabellón real) ──
function texturaPista() {
  const px = 40, W = 44 * px, H = 24 * px; // 2 m de margen alrededor
  const c = document.createElement('canvas'); c.width = W; c.height = H;
  const g = c.getContext('2d');
  pintarParque(g, W, H, px);
  const X = m => (m + 22) * px, Y = m => (m + 12) * px;
  // Área de balonmano: dos cuartos de círculo de radio r centrados en los postes (y = ±1,5 m) unidos por una recta
  const area = (lado, r, color, discont) => {
    const s = lado < 0 ? 1 : -1, x0 = X(lado * 20), R = r * px, Q = Math.PI / 2;
    g.beginPath();
    if (s > 0) {
      g.arc(x0, Y(-1.5), R, -Q, 0, false);
      g.lineTo(x0 + R, Y(1.5));
      g.arc(x0, Y(1.5), R, 0, Q, false);
    } else {
      g.arc(x0, Y(-1.5), R, -Q, -Math.PI, true);
      g.lineTo(x0 - R, Y(1.5));
      g.arc(x0, Y(1.5), R, Math.PI, Q, true);
    }
    g.setLineDash(discont ? [0.3 * px, 0.3 * px] : []);
    g.lineWidth = 0.08 * px; g.strokeStyle = color; g.stroke(); g.setLineDash([]);
  };
  const negro = '#15130F';
  for (const lado of [-1, 1]) {
    area(lado, 6, negro);
    area(lado, 9, '#fff', true);
    // línea de 7 m y limitación del portero (4 m)
    const s = lado < 0 ? 1 : -1;
    g.fillStyle = negro;
    g.fillRect(X(lado * 20) + s * 7 * px - 0.04 * px, Y(-0.5), 0.08 * px, 1 * px);
    g.fillRect(X(lado * 20) + s * 4 * px - 0.04 * px, Y(-0.075), 0.08 * px, 0.15 * px);
  }
  g.lineWidth = 0.08 * px; g.strokeStyle = negro;
  g.strokeRect(X(-20), Y(-10), 40 * px, 20 * px);
  g.beginPath(); g.moveTo(X(0), Y(-10)); g.lineTo(X(0), Y(10)); g.stroke();
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 8;
  // Escudo del club en el círculo central (se pinta cuando carga el SVG)
  const escudo = new Image();
  escudo.onload = () => { const d = 4.2 * px; g.globalAlpha = .92; g.drawImage(escudo, X(0) - d / 2, Y(0) - d / 2, d, d); g.globalAlpha = 1; t.needsUpdate = true; };
  escudo.src = '../escudo.svg';
  return t;
}

// Ladrillo caravista naranja con junta clara; repetición en metros (ladrillo de 0,25 × 0,07 m aprox.)
function texturaLadrillo(anchoM, altoM) {
  const c = document.createElement('canvas'); c.width = 256; c.height = 128;
  const g = c.getContext('2d');
  g.fillStyle = '#D9B79A'; g.fillRect(0, 0, 256, 128); // junta
  const fh = 16, bw = 64;
  for (let f = 0; f < 128 / fh; f++) {
    for (let x = (f % 2 ? -bw / 2 : 0); x < 256; x += bw) {
      const l = 52 + Math.random() * 8, s = 52 + Math.random() * 10;
      g.fillStyle = `hsl(${17 + Math.random() * 6} ${s}% ${l}%)`;
      g.fillRect(x + 1.5, f * fh + 1.5, bw - 3, fh - 3);
    }
  }
  const t = new THREE.CanvasTexture(c);
  t.colorSpace = THREE.SRGBColorSpace; t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8;
  t.repeat.set(anchoM / 1, altoM / .56); // 4 ladrillos por metro, 8 hiladas cada 0,56 m
  return t;
}

function texturaTexto(lineas, { ancho = 1024, alto = 512, fondo = '#071340', colores = ['#fff'], tam = [120] } = {}) {
  const c = document.createElement('canvas'); c.width = ancho; c.height = alto;
  const g = c.getContext('2d');
  if (fondo) { g.fillStyle = fondo; g.fillRect(0, 0, ancho, alto); } // sin fondo: texto sobre transparente
  g.textAlign = 'center'; g.textBaseline = 'middle';
  const paso = alto / (lineas.length + 1);
  lineas.forEach((l, i) => {
    g.font = `700 ${tam[i] || tam[0]}px Oswald, Impact, sans-serif`;
    g.fillStyle = colores[i] || colores[0];
    g.fillText(l, ancho / 2, paso * (i + 1));
  });
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace;
  return t;
}

// ── Portería de balonmano (3 × 2 m) con postes a franjas rojas y blancas ──
function porteria(lado) {
  const grupo = new THREE.Group();
  const c = document.createElement('canvas'); c.width = 16; c.height = 128;
  const g = c.getContext('2d');
  for (let i = 0; i < 8; i++) { g.fillStyle = i % 2 ? '#fff' : '#D62828'; g.fillRect(0, i * 16, 16, 16); }
  const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace;
  const mat = new THREE.MeshStandardMaterial({ map: tex, roughness: .4 });
  const poste = (alto) => new THREE.Mesh(new THREE.BoxGeometry(.08, alto, .08), mat);
  const izq = poste(2); izq.position.set(0, 1, -1.5);
  const der = poste(2); der.position.set(0, 1, 1.5);
  const larguero = poste(3.08); larguero.rotation.x = Math.PI / 2; larguero.position.set(0, 2, 0);
  grupo.add(izq, der, larguero);
  const red = new THREE.Mesh(
    new THREE.BoxGeometry(1, 2, 3, 6, 10, 15),
    new THREE.MeshBasicMaterial({ color: 0xffffff, wireframe: true, transparent: true, opacity: .35 })
  );
  red.position.set(-lado * .5, 1, 0);
  grupo.add(red);
  grupo.position.set(lado * 20, 0, 0);
  return grupo;
}

// Grada como la del vídeo del acto 2: escalones de hormigón y 4 bloques de asientos sueltos con respaldo,
// separados por 3 pasillos. Devuelve el grupo y la lista de asientos (para sentar al público).
const PASILLOS = [-8.6, 0, 8.6];
function gradas() {
  const grupo = new THREE.Group();
  const turquesa = new THREE.MeshStandardMaterial({ color: C.asiento, roughness: .45 });
  const hormigon = new THREE.MeshStandardMaterial({ color: C.hormigon, roughness: .9 });
  const asientos = [];
  for (let f = 0; f < 6; f++) {
    const escalon = new THREE.Mesh(new THREE.BoxGeometry(34, .45, .9), hormigon);
    escalon.position.set(0, .225 + f * .45, -13.2 - f * .9);
    grupo.add(escalon);
    for (let x = -16.2; x <= 16.2; x += .55) {
      if (PASILLOS.some(p => Math.abs(x - p) < .62)) continue;
      asientos.push({ x, y: .45 + f * .45, z: -13.3 - f * .9 });
    }
  }
  const banco = new THREE.InstancedMesh(new THREE.BoxGeometry(.46, .07, .38), turquesa, asientos.length);
  const respaldo = new THREE.InstancedMesh(new THREE.BoxGeometry(.46, .34, .05), turquesa, asientos.length);
  const m = new THREE.Object3D();
  asientos.forEach((a, i) => {
    m.position.set(a.x, a.y + .14, a.z); m.updateMatrix(); banco.setMatrixAt(i, m.matrix);
    m.position.set(a.x, a.y + .3, a.z - .2); m.rotation.x = -.12; m.updateMatrix(); respaldo.setMatrixAt(i, m.matrix);
    m.rotation.x = 0;
  });
  grupo.add(banco, respaldo);
  // peldaños de los pasillos: medio escalón más, como en las gradas reales
  PASILLOS.forEach(p => { for (let f = 0; f < 6; f++) {
    const peldano = new THREE.Mesh(new THREE.BoxGeometry(1.1, .225, .45), hormigon);
    peldano.position.set(p, .45 + f * .45 + .11, -12.98 - f * .9); grupo.add(peldano);
  } });
  return { grupo, asientos };
}

// Un espectador sentado visto de frente, pintado en un canvas (128×192 = 0,6×0,9 m): sombreado de luz cenital,
// brazos, cuello, pelo variado. A la distancia de la cámara se lee como público real y no como bloques.
function pintarEspectador(g, r) {
  const ropa = ['#F2F2F2', '#1E3A8A', '#8FC1EA', '#D62828', '#2B2B2B', '#7A5230', '#E9C46A', '#3C6E47', '#9CA3AF', '#5B7DB1', '#C2410C', '#4B5563', '#0F2A6B', '#B91C1C'];
  const piel = ['#F1C9A5', '#E0AC86', '#C68863', '#8D5A3B', '#F5D6BC', '#A86B47'];
  const pelo = ['#1C1410', '#3B2A1E', '#5A3E2B', '#8A6A45', '#C9A46A', '#2B2B2B', '#6B6B6B', '#D9D2C5'];
  const elegir = a => a[Math.floor(r() * a.length)];
  const tela = elegir(ropa), tez = elegir(piel), cabello = elegir(pelo);
  const club = r() < .22, capucha = !club && r() < .18, gorra = r() < .14, largo = !gorra && r() < .38, calvo = !gorra && !largo && r() < .08;
  const sombra = (c, k) => { const v = parseInt(c.slice(1), 16), f = n => Math.round(((v >> n) & 255) * k); return `rgb(${f(16)},${f(8)},${f(0)})`; };
  const ancho = 96 + r() * 16, cx = 64 + (r() - .5) * 4, hombros = 86 + r() * 6, cabezaY = 48 + r() * 6;
  g.filter = 'blur(.6px)';
  // torso y brazos (la fila de delante tapa la parte de abajo)
  const torso = g.createLinearGradient(0, hombros - 6, 0, 192);
  const base = club ? '#F4F5F7' : tela;
  torso.addColorStop(0, sombra(base, 1.08)); torso.addColorStop(.35, base); torso.addColorStop(1, sombra(base, .55));
  g.fillStyle = torso;
  g.beginPath();
  g.moveTo(cx - ancho / 2 - 4, 192);
  g.quadraticCurveTo(cx - ancho / 2 - 2, hombros + 4, cx - ancho / 2 + 14, hombros - 4);
  g.lineTo(cx + ancho / 2 - 14, hombros - 4);
  g.quadraticCurveTo(cx + ancho / 2 + 2, hombros + 4, cx + ancho / 2 + 4, 192);
  g.closePath(); g.fill();
  if (club) { g.fillStyle = '#1E3A8A'; g.fillRect(cx - ancho / 2 + 6, hombros + 6, ancho - 12, 10); g.fillRect(cx - 9, hombros + 30, 18, 18); }
  if (capucha) { g.fillStyle = sombra(tela, .8); g.beginPath(); g.ellipse(cx, hombros - 2, 26, 9, 0, 0, Math.PI * 2); g.fill(); }
  g.fillStyle = 'rgba(0,0,0,.22)';   // pliegue de los brazos
  g.fillRect(cx - ancho / 2 + 10, hombros + 10, 3, 192 - hombros); g.fillRect(cx + ancho / 2 - 13, hombros + 10, 3, 192 - hombros);
  // cuello y cabeza
  g.fillStyle = sombra(tez, .8); g.fillRect(cx - 8, cabezaY + 16, 16, hombros - cabezaY - 14);
  const cara = g.createRadialGradient(cx - 4, cabezaY - 7, 4, cx, cabezaY, 29);
  cara.addColorStop(0, sombra(tez, 1.07)); cara.addColorStop(1, sombra(tez, .78));
  g.fillStyle = cara; g.beginPath(); g.ellipse(cx, cabezaY, 19, 24, 0, 0, Math.PI * 2); g.fill();
  g.fillStyle = 'rgba(40,25,15,.35)';   // cuencas de los ojos: solo una insinuación
  g.fillRect(cx - 10, cabezaY - 4, 7, 3); g.fillRect(cx + 3, cabezaY - 4, 7, 3);
  // pelo / gorra
  g.fillStyle = cabello;
  if (gorra) {
    g.fillStyle = r() < .5 ? '#1E3A8A' : elegir(ropa);
    g.beginPath(); g.ellipse(cx, cabezaY - 13, 21, 14, 0, Math.PI, 0); g.fill();
    g.fillRect(cx - 21, cabezaY - 14, 42, 6);
  } else if (!calvo) {
    g.beginPath(); g.ellipse(cx, cabezaY - 10, 21, 17, 0, Math.PI * 1.02, -.02); g.fill();
    if (largo) { g.beginPath(); g.moveTo(cx - 19, cabezaY - 8); g.quadraticCurveTo(cx - 24, cabezaY + 22, cx - 16, hombros + 8); g.lineTo(cx - 12, cabezaY + 4); g.fill();
                 g.beginPath(); g.moveTo(cx + 19, cabezaY - 8); g.quadraticCurveTo(cx + 24, cabezaY + 22, cx + 16, hombros + 8); g.lineTo(cx + 12, cabezaY + 4); g.fill(); }
  }
  // oclusión del asiento de delante, para que se asiente en la grada
  const pie = g.createLinearGradient(0, 160, 0, 192);
  pie.addColorStop(0, 'rgba(0,0,0,0)'); pie.addColorStop(1, 'rgba(0,0,0,.45)');
  g.filter = 'none'; g.globalCompositeOperation = 'source-atop'; g.fillStyle = pie; g.fillRect(0, 150, 128, 42);
  g.globalCompositeOperation = 'source-over';
}

// Público en ~60 % de los asientos: 24 personas distintas repartidas en 24 InstancedMesh (una textura cada una).
// Cada silueta mira siempre a la cámara (si no, vista desde arriba se aplasta).
// Devuelve el grupo y animar(t, animo, camara): con animo > 0 saltan y celebran; en reposo apenas se mueven.
function publico(asientos) {
  let semilla = 11;
  const r = () => (semilla = (semilla * 16807) % 2147483647) / 2147483647;
  const VARIANTES = 24;
  const sitios = asientos.filter(() => r() < .6).map(a => ({
    x: a.x + (r() - .5) * .06, y: a.y + .17, z: a.z, fase: r() * Math.PI * 2,
    escala: .92 + r() * .16, giro: (r() - .5) * .08, v: Math.floor(r() * VARIANTES) }));
  const geo = new THREE.PlaneGeometry(.6, .9); geo.translate(0, .45, 0);
  const grupo = new THREE.Group();
  const capas = [];
  for (let v = 0; v < VARIANTES; v++) {
    const mios = sitios.filter(s => s.v === v);
    if (!mios.length) continue;
    const c = document.createElement('canvas'); c.width = 128; c.height = 192;
    pintarEspectador(c.getContext('2d'), r);
    const tex = new THREE.CanvasTexture(c); tex.colorSpace = THREE.SRGBColorSpace; tex.anisotropy = 4;
    const mat = new THREE.MeshStandardMaterial({ map: tex, alphaTest: .5, roughness: .9, side: THREE.DoubleSide });
    const malla = new THREE.InstancedMesh(geo, mat, mios.length);
    malla.castShadow = true;
    malla.customDepthMaterial = new THREE.MeshDepthMaterial({ depthPacking: THREE.RGBADepthPacking, map: tex, alphaTest: .5 });
    grupo.add(malla);
    capas.push({ malla, mios });
  }
  const m = new THREE.Object3D(), balanceo = new THREE.Quaternion(), eje = new THREE.Vector3(0, 0, 1);
  function animar(t, animo, camara) {
    for (const { malla, mios } of capas) {
      mios.forEach((s, i) => {
        const salto = animo * Math.max(0, Math.sin(t * 7 + s.fase * 3)) * .22 + Math.sin(t * 1.3 + s.fase) * .006;
        m.position.set(s.x, s.y - .05 + salto, s.z + .02);
        if (camara) m.quaternion.copy(camara.quaternion); else m.quaternion.identity();
        m.quaternion.multiply(balanceo.setFromAxisAngle(eje, s.giro + animo * Math.sin(t * 5 + s.fase) * .05));
        m.scale.setScalar(s.escala); m.updateMatrix();
        malla.setMatrixAt(i, m.matrix);
      });
      malla.instanceMatrix.needsUpdate = true;
    }
  }
  animar(0, 0);
  return { grupo, animar };
}

function banquillo(x) {
  const grupo = new THREE.Group();
  const mat = new THREE.MeshStandardMaterial({ color: C.noche, roughness: .5 });
  const asiento = new THREE.Mesh(new THREE.BoxGeometry(5, .45, .6), mat); asiento.position.y = .45;
  const respaldo = new THREE.Mesh(new THREE.BoxGeometry(5, .7, .1), mat); respaldo.position.set(0, .9, .3);
  const techo = new THREE.Mesh(new THREE.BoxGeometry(5.3, .06, 1.1), new THREE.MeshStandardMaterial({ color: 0xffffff, transparent: true, opacity: .35, roughness: .1 }));
  techo.position.set(0, 1.6, 0);
  grupo.add(asiento, respaldo, techo);
  grupo.position.set(x, 0, 11.5);
  return grupo;
}

export function iniciarPabellon(seccion, datos, { movimientoReducido }) {
  const ancho = () => seccion.clientWidth, alto = () => seccion.clientHeight;
  const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' });
  renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
  renderer.setSize(ancho(), alto());
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.1;
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  seccion.prepend(renderer.domElement);
  document.getElementById('cargando3').remove();

  const escena = new THREE.Scene();
  escena.background = new THREE.Color(0x2A2420);
  escena.fog = new THREE.Fog(0x8A6A55, 80, 160);

  // Luces de pabellón: ambiente cálido + focos cenitales
  escena.add(new THREE.HemisphereLight(0xFFF1DE, 0x7A5A44, 1));
  const sol = new THREE.DirectionalLight(0xFFF4E6, 1.35);
  sol.position.set(8, 25, 10); sol.castShadow = true;
  sol.shadow.mapSize.set(2048, 2048);
  sol.shadow.bias = -.0005;
  sol.shadow.normalBias = .04;
  Object.assign(sol.shadow.camera, { left: -28, right: 28, top: 20, bottom: -20, far: 60 });
  escena.add(sol);

  // Suelo y pista
  const pista = new THREE.Mesh(new THREE.PlaneGeometry(44, 24), new THREE.MeshStandardMaterial({ map: texturaPista(), roughness: .35, metalness: .05 }));
  pista.rotation.x = -Math.PI / 2; pista.receiveShadow = true;
  escena.add(pista);
  // Fuera de la pista sigue el parqué, como en el pabellón real
  const cExt = document.createElement('canvas'); cExt.width = 1024; cExt.height = 1024;
  pintarParque(cExt.getContext('2d'), 1024, 1024, 40);
  const texExt = new THREE.CanvasTexture(cExt);
  texExt.colorSpace = THREE.SRGBColorSpace; texExt.wrapS = texExt.wrapT = THREE.RepeatWrapping; texExt.repeat.set(120 / 25.6, 80 / 25.6); texExt.anisotropy = 8;
  const exterior = new THREE.Mesh(new THREE.PlaneGeometry(120, 80), new THREE.MeshStandardMaterial({ map: texExt, roughness: .4 }));
  exterior.rotation.x = -Math.PI / 2; exterior.position.y = -.08; // separado de la pista para evitar parpadeo (z-fighting)
  escena.add(exterior);

  // Paredes de ladrillo (caras de la caja: +x, -x, techo, suelo, +z, -z)
  const ladrillo = (a, h) => new THREE.MeshStandardMaterial({ map: texturaLadrillo(a, h), roughness: .95, side: THREE.BackSide });
  const matTecho = new THREE.MeshStandardMaterial({ color: C.techo, roughness: .8, side: THREE.BackSide });
  const sala = new THREE.Mesh(new THREE.BoxGeometry(60, 14.5, 44),
    [ladrillo(44, 14.5), ladrillo(44, 14.5), matTecho, matTecho, ladrillo(60, 14.5), ladrillo(60, 14.5)]);
  sala.position.set(0, 7, -2); // su suelo queda en y = -0,25, por debajo de la pista
  escena.add(sala);
  // Protección acolchada azul en los 2 m de abajo de las cuatro paredes, con juntas entre colchonetas
  const cPro = document.createElement('canvas'); cPro.width = 128; cPro.height = 64;
  const gPro = cPro.getContext('2d');
  gPro.fillStyle = '#1E3F8F'; gPro.fillRect(0, 0, 128, 64);
  gPro.fillStyle = 'rgba(0,0,0,.35)'; gPro.fillRect(0, 0, 3, 64);
  gPro.fillStyle = 'rgba(255,255,255,.08)'; gPro.fillRect(3, 0, 10, 64);
  const proteccion = (largo, x, z, giro) => {
    const tex = new THREE.CanvasTexture(cPro); tex.colorSpace = THREE.SRGBColorSpace; tex.wrapS = THREE.RepeatWrapping; tex.repeat.set(largo / 1.5, 1);
    const p = new THREE.Mesh(new THREE.PlaneGeometry(largo, 2), new THREE.MeshStandardMaterial({ map: tex, roughness: .55 }));
    p.position.set(x, 1, z); p.rotation.y = giro; escena.add(p);
  };
  proteccion(60, 0, -23.92, 0); proteccion(60, 0, 19.92, Math.PI);
  proteccion(44, -29.92, -2, Math.PI / 2); proteccion(44, 29.92, -2, -Math.PI / 2);
  // Rótulo del pabellón (letras azul marino sobre el ladrillo)
  const rotulo = new THREE.Mesh(new THREE.PlaneGeometry(16, 2.4), new THREE.MeshBasicMaterial({ map: texturaTexto(['PABELLÓN JUAN ANTONIO SAMARANCH'], { ancho: 2048, alto: 300, fondo: null, colores: ['#0B1E5B'], tam: [150] }), transparent: true }));
  rotulo.position.set(0, 12.2, -23.85); escena.add(rotulo); // por encima del marcador (arriba llega a 9,5 m)

  const porterias = [porteria(-1), porteria(1)];
  porterias.forEach(p => { p.traverse(o => o.castShadow = true); escena.add(p); });
  const { grupo: grada, asientos } = gradas(); grada.traverse(o => { o.castShadow = true; o.receiveShadow = true; }); escena.add(grada);
  const aficion = publico(asientos); grada.add(aficion.grupo); // dentro de la grada: al tocar el público también se abre «Gradas»
  let animo = 0; // 1 = el público celebra; decae solo
  const banquilloLocal = banquillo(-4), banquilloVisitante = banquillo(4);
  escena.add(banquilloLocal, banquilloVisitante);

  // Marcador sobre las gradas
  const marcador = new THREE.Mesh(new THREE.BoxGeometry(7, 2.6, .4), new THREE.MeshStandardMaterial({ color: 0x050D2E }));
  const pantalla = new THREE.Mesh(new THREE.PlaneGeometry(6.6, 2.2), new THREE.MeshBasicMaterial({ map: texturaTexto(['BMV · 9 EQUIPOS', '5 FEMENINOS · PISTA + PLAYA'], { colores: ['#FACC15', '#ffffff'], tam: [130, 80] }) }));
  pantalla.position.z = .21; marcador.add(pantalla);
  marcador.position.set(0, 8.2, -20.5);
  escena.add(marcador);

  // Acceso a la arena (balonmano playa) en la pared del fondo derecha
  const puerta = new THREE.Group();
  const marco = new THREE.Mesh(new THREE.BoxGeometry(.3, 4, 5), new THREE.MeshStandardMaterial({ color: C.noche }));
  const arena = new THREE.Mesh(new THREE.PlaneGeometry(4, 4.4), new THREE.MeshStandardMaterial({ color: 0xF2D59B, roughness: 1 }));
  arena.rotation.x = -Math.PI / 2; arena.position.set(-2.1, .03, 0);
  const cartel = new THREE.Mesh(new THREE.PlaneGeometry(4.4, 1), new THREE.MeshBasicMaterial({ map: texturaTexto(['PLAYA'], { ancho: 512, alto: 128, fondo: '#0B1E5B', colores: ['#FACC15'], tam: [90] }) }));
  cartel.rotation.y = -Math.PI / 2; cartel.position.set(-.2, 4.6, 0);
  puerta.add(marco, arena, cartel);
  puerta.position.set(29.7, 2, 6);
  arena.position.y = -1.96;
  escena.add(puerta);

  // Balón en el punto de 7 m
  const balon = new THREE.Mesh(new THREE.SphereGeometry(.3, 32, 16), new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: .5 }));
  balon.position.set(-13, .3, 0); balon.castShadow = true; escena.add(balon);

  // ── Puntos interactivos ──
  const anclas = {
    banquillo: new THREE.Vector3(-4, 2.2, 11.5),
    gradas: new THREE.Vector3(-8, 4.2, -15.5),
    marcador: new THREE.Vector3(0, 5.9, -20.5), // la etiqueta queda bajo el marcador (abajo llega a 6,9 m), no sobre el rótulo
    porteria: new THREE.Vector3(-20, 2.6, 0),
    playa: new THREE.Vector3(28.5, 6.2, 6),
  };
  const objetivoPunto = {
    banquillo: banquilloLocal, gradas: grada, marcador, porteria: porterias[0], playa: puerta,
  };
  const capaEtiquetas = document.getElementById('etiquetas');
  const puntos = datos.puntos.filter(p => anclas[p.id]).map(p => {
    const b = document.createElement('button');
    b.type = 'button'; b.className = 'etiqueta3d'; b.textContent = p.elemento;
    b.addEventListener('click', () => abrir(p));
    capaEtiquetas.append(b);
    objetivoPunto[p.id].traverse(o => { if (o.isMesh) o.userData.punto = p; });
    return { ...p, ancla: anclas[p.id], boton: b };
  });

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
    document.getElementById('panel-cerrar').focus({ preventScroll: true }); // el teclado entra en el panel
    animo = Math.max(animo, .7); dispatchEvent(new Event('bmv:celebra'));
    objetivoCamara.copy(anclas[p.id]).multiplyScalar(.45);
    objetivoCamara.y = Math.max(1.5, objetivoCamara.y);
  }
  function cerrar() {
    const volver = abierto && puntos.find(q => q.id === abierto.id)?.boton; // el foco vuelve a su etiqueta
    abierto = null; panel.classList.remove('abierto'); panel.inert = true; objetivoCamara.copy(centro);
    if (volver && panel.contains(document.activeElement)) volver.focus({ preventScroll: true });
  }
  document.getElementById('panel-cerrar').addEventListener('click', cerrar);
  addEventListener('keydown', e => { if (e.key === 'Escape' && abierto) cerrar(); });

  // ── Cámara: vista elevada desde una esquina, se arrastra en horizontal ──
  const camara = new THREE.PerspectiveCamera(48, ancho() / alto(), 1, 160);
  const centro = new THREE.Vector3(0, 1, 0);
  const objetivoCamara = centro.clone(), mirada = centro.clone();
  let angulo = .55, anguloObjetivo = .55;
  // En pantallas verticales la cámara se aleja y sube para que quepa la pista entera
  const vertical = () => ancho() / alto() < .8;
  const radio = () => (vertical() ? 52 : ancho() < 900 ? 38 : 30), altura = () => (vertical() ? 30 : ancho() < 900 ? 18 : 14);
  let arrastrando = false, xInicio = 0, anguloInicio = 0, movido = false;
  const lienzo = renderer.domElement;
  lienzo.addEventListener('pointerdown', e => { arrastrando = true; movido = false; xInicio = e.clientX; anguloInicio = anguloObjetivo; });
  // Fin del arrastre también si el navegador cancela el gesto (scroll táctil) o se pierde la captura
  for (const ev of ['pointerup', 'pointercancel', 'blur']) addEventListener(ev, () => { arrastrando = false; });
  lienzo.addEventListener('lostpointercapture', () => { arrastrando = false; });
  lienzo.addEventListener('pointermove', e => {
    if (!arrastrando) return;
    const dx = e.clientX - xInicio;
    if (Math.abs(dx) > 4) movido = true;
    anguloObjetivo = THREE.MathUtils.clamp(anguloInicio - dx * .005, -.9, 1.3);
  });
  // Clic sobre un objeto 3D abre su punto
  const rayo = new THREE.Raycaster(), puntero = new THREE.Vector2();
  lienzo.addEventListener('click', e => {
    if (movido) return;
    const r = lienzo.getBoundingClientRect();
    puntero.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    rayo.setFromCamera(puntero, camara);
    const tocado = rayo.intersectObjects(escena.children, true).find(i => i.object.userData.punto);
    if (tocado) abrir(tocado.object.userData.punto); else if (abierto) cerrar();
  });

  function redimensionar() {
    camara.aspect = ancho() / alto(); camara.updateProjectionMatrix();
    renderer.setSize(ancho(), alto());
  }
  addEventListener('resize', redimensionar);

  // Solo se dibuja mientras el acto 3 está en pantalla
  let visible = true;
  new IntersectionObserver(e => { visible = e[0].isIntersecting; }).observe(seccion);
  // Entrada: cuando el pabellón ocupa casi toda la pantalla (fundido terminado), la cámara se acerca despacio
  // desde la vista CAM_FINAL y el público celebra el gol
  let inicioEntrada = null;
  new IntersectionObserver((e, obs) => {
    if (e[0].intersectionRatio < .85) return;
    inicioEntrada = performance.now(); animo = 1; dispatchEvent(new Event('bmv:celebra')); obs.disconnect();
  }, { threshold: [.85] }).observe(seccion);

  const v = new THREE.Vector3(), reloj = new THREE.Clock();
  renderer.setAnimationLoop(() => {
    if (!visible) return;
    const t = reloj.getElapsedTime();
    if (!movimientoReducido && !arrastrando && !abierto) anguloObjetivo += Math.sin(t * .25) * .0006; // vaivén suave
    angulo += (anguloObjetivo - angulo) * .08;
    const k = movimientoReducido || inicioEntrada === null ? 0 : Math.min(1, (performance.now() - inicioEntrada) / 4500);
    const acerca = k * k * (3 - 2 * k); // suavizado
    const r = radio() * (1 - .12 * acerca), h = altura() * (1 - .2 * acerca);
    camara.position.set(Math.sin(angulo) * r, h, Math.cos(angulo) * r * .9);
    mirada.lerp(objetivoCamara, .06);
    camara.lookAt(mirada);
    if (!movimientoReducido) {
      balon.position.y = .3 + Math.abs(Math.sin(t * 2.2)) * .5;
      aficion.animar(t, animo, camara);
      animo *= .992;
    } else {
      aficion.animar(0, 0, camara); // quietos, pero mirando a la cámara
    }
    renderer.render(escena, camara);
    // Etiquetas HTML sobre los puntos 3D
    for (const p of puntos) {
      v.copy(p.ancla).project(camara);
      const fuera = v.z > 1 || Math.abs(v.x) > 1.05 || Math.abs(v.y) > 1.05;
      p.boton.style.display = fuera ? 'none' : '';
      if (fuera) continue;
      // Centrada sobre el punto, pero el botón entero siempre dentro de la pantalla (8 px de margen):
      // en pantallas verticales los puntos de los lados caen en el borde
      const medio = p.boton.offsetWidth / 2, alto_b = p.boton.offsetHeight;
      const x = THREE.MathUtils.clamp((v.x * .5 + .5) * ancho(), medio + 8, ancho() - medio - 8);
      const y = THREE.MathUtils.clamp((-v.y * .5 + .5) * alto(), alto_b + 8, alto() - 8);
      p.boton.style.left = `${x}px`;
      p.boton.style.top = `${y}px`;
    }
  });
}
