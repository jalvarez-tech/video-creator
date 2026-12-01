/**
 * ESCENA 3D DE DEMOSTRACIÓN — «Casa modelo», una maqueta de arquitectura a la
 * hora azul. Es la plantilla de la que copiar una `escena3d-NNN.ts`: enseña el
 * motor entero en 12 s sin un solo archivo de fuera (ni modelos ni texturas).
 *
 * GUION (momentos)
 *   0,0-1,4  se enciende: la cámara arranca a ras de la piscina y las luces de
 *            la casa, del jardín y del agua prenden escalonadas; los árboles
 *            brotan uno a uno (la maqueta se «monta» delante de la cámara)
 *   1,4-3,0  grúa a vista de pájaro con efecto maqueta · rótulo 1: la piscina
 *   3,0-7,0  vista explotada: el techo y la planta alta suben, la cámara mira
 *            dentro · rótulos 2 (cocina) y 3 (suite) · la casa vuelve a cerrarse
 *            con un bote
 *   7,4-8,6  macro de la terraza (vidrio y madera), con cambio de foco
 *   8,8-12   plano de anuncio: la casa en el tercio derecho, el titular en el
 *            izquierdo, la cámara empujando despacio
 *
 * DIRECCIÓN DE ARTE
 *   receta: maqueta / lugar de noche · paleta cerrada (abajo) · luz: luna fría
 *   de recorte con sombra + luces PRÁCTICAS cálidas dentro y en el jardín + el
 *   agua cian (cálido contra frío) · suelo espejo oscuro bajo el zócalo · óptica:
 *   apertura 0,8-1,2 y tilt-shift en las vistas altas · detalle: árboles, setos,
 *   gente de maqueta, coche, losas, muebles · animación secundaria: luciérnagas,
 *   brillo del agua, árboles que se mecen, bokeh de ciudad al fondo.
 */
import type { Escena3D } from "../escena3d";

// Paleta cerrada de la pieza: cálido contra frío, el agua, el blanco de maqueta y el acento.
const CALIDO = "#ffb766";
const FRIO = "#8fb3ff";
const AGUA = "#3fd2e0";
const MAQUETA = "#ece7de";
const ACENTO = "#ffc46b";

export const escena3dDemo: Escena3D = {
  nombre: "Casa modelo",
  momentos: [
    { t: 0.45, nombre: "se enciende" },
    { t: 2.6, nombre: "vista de pájaro · piscina" },
    { t: 5.2, nombre: "despiece · interiores" },
    { t: 8.1, nombre: "macro terraza" },
    { t: 11.4, nombre: "plano de anuncio" },
  ],
  ajustes: {
    duracion: 12,
    post: {
      exposicion: 1.08,
      bloom: { fuerza: 0.42, radio: 0.6, umbral: 1.25 },
      grano: 0.035,
      vineta: 0.38,
      grado: { sombras: "#1b3c74", luces: "#ffcf96", mezcla: 0.14, contraste: 1.05, saturacion: 1.02 },
    },
  },
  crear(THREE, ctx) {
    const { vertical } = ctx;
    const rnd = ctx.azar(42);

    // ── Plató: cielo de hora azul con un halo cálido detrás de la casa ──
    ctx.fondo({ tipo: "radial", centro: "#2a3f66", medio: "#152340", borde: "#03050b", y: 0.42, radio: 0.8 });
    ctx.entornoEstudio({
      fondo: "#1c2944",
      suelo: "#04060b",
      intensidad: 0.9,
      paneles: [
        { pos: [-6, 3, 4], tam: [1.2, 7], color: "#ffd2a0", fuerza: 2.6 },
        { pos: [6, 3, 2], tam: [1.2, 7], color: "#b9ccff", fuerza: 2.2 },
        { pos: [0, 8, 0], tam: [8, 5], color: "#6f86c4", fuerza: 1.2 },
        { pos: [0, 2, -8], tam: [10, 2.5], color: "#ff9d5c", fuerza: 0.8 },
      ],
    });
    ctx.luces.noche({ cielo: "#4b5f9e", tierra: "#0a0b12", ambiente: 0.5, luna: 1.1, colorLuna: "#a9bcff", direccion: [-5, 9, -6], area: 6 });
    // Relleno frontal frío y grande: da forma a la fachada sin aplanar la noche.
    ctx.luzArea(FRIO, 1.6, 6, 3, [1, 5, 8], [0, 0.6, 0]);
    ctx.sueloEspejo({ color: "#06080d", reflejo: 0.32, rugosidad: 0.5 });
    ctx.sombraContacto([0, 0, 0], { radio: 4.6, opacidad: 0.55, alargar: 0.75 });

    // ── El zócalo de la maqueta (nogal) y la parcela ──
    const Y0 = 0.37; // altura del césped
    const zocalo = ctx.caja(7.4, 0.33, 5.4, ctx.superficie("madera", { color: "#7b5434", oscuro: "#3a2414", vetas: 7, repetir: [2, 1] }), 0.04);
    zocalo.position.y = 0.165;
    ctx.escena.add(zocalo);
    const cesped = ctx.caja(7.1, 0.04, 5.1, ctx.superficie("tela", { color: "#2d4a2c", hilos: 160, relieve: 1.4 }), 0.01);
    cesped.position.y = Y0 - 0.02;
    ctx.escena.add(cesped);

    // Camino de losas hasta la puerta y entrada de coches
    const losa = new THREE.BoxGeometry(0.34, 0.018, 0.22);
    ctx.escena.add(ctx.instancias(losa, ctx.mat.mate("#c9c2b6", { roughness: 0.9 }), 6, (i, o) => {
      o.pos = [0.45 + (i % 2) * 0.03, Y0 + 0.009, 2.35 - i * 0.27];
      o.rot = [0, (rnd() - 0.5) * 0.12, 0];
    }));
    const entradaCoches = ctx.caja(1.15, 0.02, 2.3, ctx.superficie("asfalto", { mojado: 0.2, repetir: [1, 2] }), 0.005);
    entradaCoches.position.set(2.65, Y0 + 0.01, 1.35);
    ctx.escena.add(entradaCoches);

    // ── La casa: planta baja (con interior), planta alta en voladizo y techo ──
    const yeso = ctx.superficie("ruido", { color: MAQUETA, fuerza: 0.04, rugosidad: 0.85, escala: 6 });
    const oscuro = ctx.mat.mate("#23262d", { roughness: 0.55 });
    const listones = ctx.superficie("listones", { color: "#a8703f", oscuro: "#24160c", tablas: 10, repetir: [2.5, 1], relieveMat: 1.4 });
    const vidrio = ctx.mat.vidrio("#e4eeff", { roughness: 0.04, thickness: 0.05 });
    const suelo = ctx.superficie("madera", { color: "#c7a27a", oscuro: "#9c7550", vetas: 30, repetir: [2, 2] });
    const H1 = 0.95; // alto de la planta baja

    const planta1 = new THREE.Group();
    planta1.position.y = Y0;
    ctx.escena.add(planta1);
    const losa1 = ctx.caja(3.4, 0.08, 2.2, yeso, 0.02);
    losa1.position.y = 0.04;
    const tarima1 = ctx.caja(3.26, 0.012, 2.06, suelo, 0.004);
    tarima1.position.y = 0.086;
    const fondo1 = ctx.caja(3.4, H1, 0.07, yeso, 0.015);
    fondo1.position.set(0, 0.08 + H1 / 2, -1.065);
    const izq1 = ctx.caja(0.07, H1, 2.2, yeso, 0.015);
    izq1.position.set(-1.665, 0.08 + H1 / 2, 0);
    const der1 = ctx.caja(0.07, H1, 2.2, yeso, 0.015);
    der1.position.set(1.665, 0.08 + H1 / 2, 0);
    planta1.add(losa1, tarima1, fondo1, izq1, der1);
    // Fachada de vidrio con montantes oscuros
    for (let i = 0; i < 4; i++) {
      const m = ctx.caja(0.04, H1, 0.05, oscuro, 0.01);
      m.position.set(-1.62 + i * 1.08, 0.08 + H1 / 2, 1.075);
      planta1.add(m);
    }
    const cristal1 = ctx.plano(3.3, H1 - 0.04, vidrio);
    cristal1.position.set(0, 0.08 + H1 / 2, 1.08);
    planta1.add(cristal1);
    // Ventana corrida en el lateral izquierdo (se lee encendida desde fuera)
    const rasgaduraM = ctx.mat.emisivo(CALIDO, 0);
    const rasgadura = ctx.plano(1.4, 0.18, rasgaduraM);
    rasgadura.rotation.y = -Math.PI / 2;
    rasgadura.position.set(-1.705, 0.72, -0.1);
    planta1.add(rasgadura);

    // Interior de la planta baja: sala, comedor y cocina abierta
    const tela = ctx.mat.terciopelo("#8d8a86");
    const sofa = ctx.grupo(ctx.caja(0.86, 0.12, 0.34, tela, 0.04), ctx.caja(0.86, 0.2, 0.08, tela, 0.035));
    sofa.children[0].position.y = 0.06;
    sofa.children[1].position.set(0, 0.14, -0.13);
    sofa.position.set(-0.95, 0.092, 0.15);
    const mesita = ctx.cilindroBisel(0.17, 0.06, ctx.superficie("madera", { color: "#6d4527", oscuro: "#3d2412", vetas: 12 }));
    mesita.position.set(-0.95, 0.122, 0.62);
    const isla = ctx.grupo(ctx.caja(0.82, 0.26, 0.3, ctx.mat.mate("#f2efe9", { roughness: 0.6 }), 0.02), ctx.caja(0.88, 0.025, 0.34, ctx.mat.brillante("#2b2b30"), 0.008));
    isla.children[0].position.y = 0.13;
    isla.children[1].position.y = 0.272;
    isla.position.set(0.9, 0.092, -0.2);
    const comedor = ctx.cilindroBisel(0.22, 0.03, ctx.mat.brillante("#e9e3d8"));
    comedor.position.set(0.25, 0.3, 0.55);
    const pata = ctx.cilindro(0.02, 0.03, 0.2, oscuro, 12);
    pata.position.set(0.25, 0.19, 0.55);
    const planta = ctx.grupo(ctx.cono(0.07, 0.12, ctx.mat.arcilla("#c46a42"), 16), ctx.esfera(0.12, ctx.mat.mate("#3f6b3a", { roughness: 0.8 }), 10));
    planta.children[0].position.y = 0.06;
    planta.children[0].rotation.x = Math.PI;
    planta.children[1].position.y = 0.2;
    planta.position.set(-1.45, 0.092, -0.8);
    planta1.add(sofa, mesita, isla, comedor, pata, planta);
    const sillaM = ctx.mat.mate("#3b3f47", { roughness: 0.5 });
    [0, 1, 2, 3].forEach((i) => {
      const a = (i / 4) * Math.PI * 2 + 0.4;
      const s = ctx.caja(0.09, 0.12, 0.09, sillaM, 0.015);
      s.position.set(0.25 + Math.cos(a) * 0.32, 0.152, 0.55 + Math.sin(a) * 0.32);
      planta1.add(s);
    });
    // Lámparas colgantes: luz práctica que se ve y que alumbra la sala
    const colgantes = [
      ctx.practica([0.9, Y0 + 0.82, -0.2], { color: CALIDO, intensidad: 0, distancia: 2.4, radio: 0.028, brillo: 0 }),
      ctx.practica([0.25, Y0 + 0.82, 0.55], { color: CALIDO, intensidad: 0, distancia: 2.4, radio: 0.028, brillo: 0 }),
      ctx.practica([-0.95, Y0 + 0.86, 0.2], { color: CALIDO, intensidad: 0, distancia: 2.4, radio: 0.022, brillo: 0 }),
    ];

    // Planta alta (en voladizo a la derecha) con su interior: la suite
    const H2 = 0.86;
    const planta2 = new THREE.Group();
    planta2.position.set(0.42, Y0 + 0.08 + H1, -0.05);
    ctx.escena.add(planta2);
    const losa2 = ctx.caja(2.66, 0.08, 2.0, yeso, 0.02);
    losa2.position.y = 0.04;
    const tarima2 = ctx.caja(2.52, 0.012, 1.86, suelo, 0.004);
    tarima2.position.y = 0.086;
    const fondo2 = ctx.caja(2.66, H2, 0.07, listones, 0.012);
    fondo2.position.set(0, 0.08 + H2 / 2, -0.965);
    const izq2 = ctx.caja(0.07, H2, 2.0, listones, 0.012);
    izq2.position.set(-1.295, 0.08 + H2 / 2, 0);
    const der2 = ctx.caja(0.07, H2, 2.0, listones, 0.012);
    der2.position.set(1.295, 0.08 + H2 / 2, 0);
    // Frente: antepecho de listones y ventana corrida de vidrio
    const antepecho = ctx.caja(2.66, 0.28, 0.07, listones, 0.012);
    antepecho.position.set(0, 0.08 + 0.14, 0.965);
    const cristal2 = ctx.plano(2.56, H2 - 0.3, vidrio);
    cristal2.position.set(0, 0.08 + 0.28 + (H2 - 0.3) / 2, 0.97);
    // Línea de luz bajo el voladizo (se ve desde la calle)
    const linea = ctx.caja(2.5, 0.012, 0.03, ctx.mat.luz(CALIDO, 0), 0);
    linea.position.set(0, -0.006, 0.98);
    planta2.add(losa2, tarima2, fondo2, izq2, der2, antepecho, cristal2, linea);
    const cama = ctx.grupo(
      ctx.caja(0.62, 0.1, 0.78, ctx.mat.mate("#f4f1ec", { roughness: 0.9 }), 0.03),
      ctx.caja(0.62, 0.05, 0.32, ctx.mat.terciopelo("#b98d64"), 0.02),
      ctx.caja(0.64, 0.24, 0.05, ctx.superficie("madera", { color: "#6d4527", oscuro: "#3d2412", vetas: 12 }), 0.012)
    );
    cama.children[0].position.y = 0.05;
    cama.children[1].position.set(0, 0.12, 0.2);
    cama.children[2].position.set(0, 0.12, -0.4);
    cama.position.set(0.45, 0.092, -0.4);
    const armario = ctx.caja(0.9, 0.62, 0.22, ctx.mat.mate("#d9d2c6", { roughness: 0.7 }), 0.02);
    armario.position.set(-0.6, 0.092 + 0.31, -0.82);
    planta2.add(cama, armario);
    const lamparaSuite = ctx.practica([0.42 + 0.95, Y0 + 0.08 + H1 + 0.36, -0.05 - 0.55], { color: CALIDO, intensidad: 0, distancia: 2, radio: 0.024, brillo: 0 });
    // La lámpara es de la suite: se cuelga de su planta para subir con ella en el despiece.
    planta2.attach(lamparaSuite.luz);
    if (lamparaSuite.bombilla) planta2.attach(lamparaSuite.bombilla);

    // Terraza sobre la planta baja: barandilla de vidrio y dos tumbonas
    const terraza = new THREE.Group();
    terraza.position.set(-1.3, Y0 + 0.08 + H1, 0);
    ctx.escena.add(terraza);
    const tarimaT = ctx.caja(0.74, 0.02, 2.04, listones, 0.005);
    tarimaT.position.y = 0.01;
    const vidrioBaranda = ctx.mat.vidrio("#dff0ff", { roughness: 0.02, thickness: 0.02 });
    ctx.brilloBorde(vidrioBaranda, { color: "#cfe0ff", fuerza: 0.5, potencia: 2.2 });
    const baranda = ctx.plano(0.78, 0.26, vidrioBaranda);
    baranda.position.set(0, 0.15, 1.06);
    const barandaL = ctx.plano(2.1, 0.26, vidrioBaranda);
    barandaL.rotation.y = Math.PI / 2;
    barandaL.position.set(-0.38, 0.15, 0);
    const acero = ctx.mat.metal("#d3d6db", { roughness: 0.22 });
    const pasamanos = ctx.caja(0.8, 0.016, 0.016, acero, 0.005);
    pasamanos.position.set(0, 0.285, 1.06);
    const pasamanosL = ctx.caja(0.016, 0.016, 2.12, acero, 0.005);
    pasamanosL.position.set(-0.38, 0.285, 0);
    const tumbonaM = ctx.mat.mate("#f1ece3", { roughness: 0.8 });
    const tumbona1 = ctx.caja(0.18, 0.05, 0.46, tumbonaM, 0.015);
    tumbona1.position.set(-0.12, 0.045, 0.35);
    tumbona1.rotation.x = -0.12;
    const tumbona2 = tumbona1.clone();
    tumbona2.position.x = 0.14;
    terraza.add(tarimaT, baranda, barandaL, pasamanos, pasamanosL, tumbona1, tumbona2);

    // Techo con alero
    const techo = new THREE.Group();
    techo.position.set(0.42, Y0 + 0.08 + H1 + 0.08 + H2, -0.05);
    ctx.escena.add(techo);
    const cubierta = ctx.caja(2.9, 0.07, 2.2, ctx.mat.mate("#30333a", { roughness: 0.7 }), 0.015);
    cubierta.position.y = 0.035;
    const lucernario = ctx.caja(0.5, 0.03, 0.5, ctx.mat.luz(CALIDO, 0), 0.01);
    lucernario.position.set(0.5, 0.075, -0.3);
    techo.add(cubierta, lucernario);

    // ── Piscina: borde de piedra y agua que brilla desde dentro ──
    const piscina = new THREE.Group();
    piscina.position.set(-1.55, Y0, 1.9);
    ctx.escena.add(piscina);
    const piedra = ctx.mat.mate("#d9d3c7", { roughness: 0.85 });
    const bordes: [number, number, number, number][] = [
      [0, -0.55, 2.3, 0.1],
      [0, 0.55, 2.3, 0.1],
      [-1.1, 0, 0.1, 1.2],
      [1.1, 0, 0.1, 1.2],
    ];
    bordes.forEach(([x, z, w, d]) => {
      const b = ctx.caja(w, 0.06, d, piedra, 0.012);
      b.position.set(x, 0.03, z);
      piscina.add(b);
    });
    // El agua: fondo verde azulado oscuro y una red de cáusticas que emite luz y
    // se desplaza (su offset sale de t). Así brilla sin quemarse en blanco.
    const rndAgua = ctx.azar(77);
    const causticas = ctx.textura2d(512, 256, (g, w, h) => {
      g.fillStyle = "#4a4a4a";
      g.fillRect(0, 0, w, h);
      g.strokeStyle = "rgba(255,255,255,0.75)";
      g.lineWidth = 2.2;
      for (let i = 0; i < 110; i++) {
        const cx = rndAgua() * w;
        const cy = rndAgua() * h;
        const r = 10 + rndAgua() * 22;
        g.beginPath();
        for (let k = 0; k <= 9; k++) {
          const a = (k / 9) * Math.PI * 2;
          const rr = r * (0.7 + 0.5 * rndAgua());
          const px = cx + Math.cos(a) * rr * 1.3;
          const py = cy + Math.sin(a) * rr;
          if (k === 0) g.moveTo(px, py);
          else g.lineTo(px, py);
        }
        g.closePath();
        g.stroke();
      }
    });
    causticas.wrapS = causticas.wrapT = THREE.RepeatWrapping;
    causticas.repeat.set(2, 1);
    const aguaM = ctx.mat.brillante("#0c5864", { emissive: new THREE.Color(AGUA), emissiveMap: causticas, emissiveIntensity: 0, roughness: 0.1, clearcoatRoughness: 0.12 });
    ctx.brilloBorde(aguaM, { color: "#d6fbff", fuerza: 0.45, potencia: 3 });
    const agua = ctx.plano(2.1, 1.0, aguaM);
    agua.rotation.x = -Math.PI / 2;
    agua.position.y = 0.045;
    piscina.add(agua);
    // Justo POR DEBAJO de la lámina: tiñe de cian el borde y el césped, pero no
    // puede reflejarse en el agua (encima dejaba un punto quemado con el resplandor).
    const luzAgua = ctx.practica([-1.55, Y0 + 0.03, 1.9], { color: AGUA, intensidad: 0, distancia: 2.4, bombilla: false });

    // ── Jardín: árboles que brotan, setos, faroles, gente y coche ──
    const copaMats = ["#2f5d3a", "#3b6b45", "#27503a", "#456f3c"].map((c) => ctx.mat.mate(c, { roughness: 0.85, flatShading: true }));
    const tronco = ctx.mat.mate("#4a3424", { roughness: 0.9 });
    const sitiosArbol: [number, number, number][] = [
      [-3.1, -1.9, 0.5], [-2.3, -2.2, 0.42], [3.05, -1.85, 0.48], [2.2, -2.25, 0.38],
      [-3.2, 0.6, 0.36], [3.2, 0.4, 0.34], [-0.4, -2.3, 0.4], [1.0, -2.35, 0.36],
    ];
    const arboles = sitiosArbol.map(([x, z, r], i) => {
      const copa = ctx.malla(new THREE.IcosahedronGeometry(r, 1), copaMats[i % copaMats.length]);
      copa.position.y = 0.32 + r * 0.8;
      const pie = ctx.cilindro(0.025, 0.035, 0.36, tronco, 10);
      pie.position.y = 0.18;
      const a = ctx.grupo(pie, copa);
      a.position.set(x, Y0, z);
      a.rotation.y = rnd() * 6;
      ctx.escena.add(a);
      ctx.sombraContacto(a, { radio: r * 0.9, opacidad: 0.5, base: Y0 });
      return { a, copa, fase: rnd() * 6 };
    });
    const seto = ctx.mat.mate("#2a4a2c", { roughness: 0.9 });
    const setos = [
      ctx.caja(0.22, 0.2, 4.6, seto, 0.06),
      ctx.caja(6.6, 0.2, 0.22, seto, 0.06),
    ];
    setos[0].position.set(-3.38, Y0 + 0.1, 0);
    setos[1].position.set(0, Y0 + 0.1, -2.38);
    setos.forEach((s) => ctx.escena.add(s));

    const sitiosFarol: [number, number][] = [[0.15, 2.4], [0.8, 1.6], [0.12, 1.4], [-2.95, 1.25], [-0.2, 2.45]];
    const faroles = sitiosFarol.map(([x, z]) => {
      const poste = ctx.cilindro(0.012, 0.016, 0.16, oscuro, 10);
      poste.position.set(x, Y0 + 0.08, z);
      ctx.escena.add(poste);
      return ctx.practica([x, Y0 + 0.17, z], { color: CALIDO, intensidad: 0, distancia: 1.1, radio: 0.016, brillo: 0 });
    });
    const apliques = [
      ctx.practica([-1.1, Y0 + 0.72, 1.18], { color: CALIDO, intensidad: 0, distancia: 1.2, radio: 0.014, brillo: 0 }),
      ctx.practica([1.1, Y0 + 0.72, 1.18], { color: CALIDO, intensidad: 0, distancia: 1.2, radio: 0.014, brillo: 0 }),
    ];

    // Gente de maqueta (blanca, sin cara: escala, no personajes)
    const genteM = ctx.mat.mate("#f3f0ea", { roughness: 0.7 });
    const persona = (x: number, z: number, h: number, conSombra = true) => {
      const cuerpo = ctx.malla(new THREE.CapsuleGeometry(0.035, h * 0.55, 4, 10), genteM);
      cuerpo.position.y = h * 0.45;
      const cabeza = ctx.esfera(0.03, genteM, 12);
      cabeza.position.y = h * 0.92;
      const p = ctx.grupo(cuerpo, cabeza);
      p.position.set(x, Y0, z);
      ctx.escena.add(p);
      if (conSombra) ctx.sombraContacto(p, { radio: 0.07, opacidad: 0.6, base: Y0 });
      return p;
    };
    const gente = [persona(-0.2, 1.75, 0.2), persona(-0.32, 1.82, 0.18), persona(-2.75, 2.25, 0.19)];
    const personaTerraza = persona(0, 0, 0.19, false);
    personaTerraza.position.set(-1.38, Y0 + 0.08 + H1 + 0.02, 0.6);

    // Coche en la entrada, con los faros encendidos
    const pintura = ctx.mat.brillante("#cfd3da", { roughness: 0.22, clearcoat: 1 });
    const carroceria = ctx.caja(0.42, 0.12, 0.88, pintura, 0.05);
    carroceria.position.y = 0.1;
    const cabina = ctx.caja(0.36, 0.11, 0.46, ctx.mat.brillante("#15181e", { roughness: 0.08 }), 0.045);
    cabina.position.set(0, 0.2, -0.04);
    const ruedaM = ctx.mat.goma("#151515");
    const coche = ctx.grupo(carroceria, cabina);
    [[-0.2, -0.28], [0.2, -0.28], [-0.2, 0.28], [0.2, 0.28]].forEach(([x, z]) => {
      const r = ctx.cilindroBisel(0.06, 0.05, ruedaM, { seg: 24 });
      r.rotation.z = Math.PI / 2;
      r.position.set(x, 0.06, z);
      coche.add(r);
    });
    const faroM = ctx.mat.luz("#fff2d6", 0);
    [-0.13, 0.13].forEach((x) => {
      const f = ctx.caja(0.07, 0.025, 0.01, faroM, 0.004);
      f.position.set(x, 0.12, 0.445);
      coche.add(f);
    });
    coche.position.set(2.65, Y0 + 0.02, 1.25);
    coche.rotation.y = 0.05;
    ctx.escena.add(coche);
    ctx.sombraContacto(coche, { radio: 0.42, opacidad: 0.7, alargar: 1.6, base: Y0 });

    // ── Animación secundaria: luciérnagas en el jardín y ciudad desenfocada al fondo ──
    // Las luciérnagas, solo en el jardín: tres enjambres que rodean la casa sin entrar en ella.
    const enjambre = (centro: [number, number, number], zona: [number, number, number], cantidad: number, semilla: number) =>
      ctx.particulas({ tipo: "motas", cantidad, centro, zona, colores: [CALIDO, "#ffe0a8"], tam: 0.012, intensidad: 4, semilla, velocidad: 0.8 });
    const luciernagas = [
      enjambre([-0.4, Y0 + 0.45, 1.95], [6.2, 0.6, 1.0], 16, 5),
      enjambre([0, Y0 + 0.55, -1.8], [6.2, 0.7, 0.7], 12, 6),
      enjambre([-2.65, Y0 + 0.5, -0.2], [1.1, 0.7, 2.6], 9, 7),
    ];
    const ciudad = ctx.particulas({ tipo: "motas", cantidad: 70, centro: [0, 2.2, -11], zona: [26, 3.5, 3], colores: [CALIDO, FRIO, "#ff8a5c", "#ffe0a8"], tam: 0.06, intensidad: 2.5, semilla: 11, velocidad: 0.3 });
    ctx.escena.add(...luciernagas, ciudad);

    // ── Cámara: ras de la piscina → vista de pájaro → dentro → terraza → anuncio ──
    // En vertical el plano de anuncio sube la casa al tercio de arriba (el titular va abajo).
    const anuncio = vertical
      ? { pos0: [-2.9, 2.6, 9.2] as [number, number, number], pos1: [-2.3, 2.3, 8.2] as [number, number, number], mira: [-0.45, 0.3, 0.6] as [number, number, number] }
      : { pos0: [-5.8, 2.7, 8.2] as [number, number, number], pos1: [-5.0, 2.4, 7.2] as [number, number, number], mira: [-2.3, 1.15, 0.5] as [number, number, number] };
    // En vertical el arranque mira un poco más arriba: la casa baja al centro y no sobra suelo.
    const vy = vertical ? 0.45 : 0;
    const cam = ctx.camaraPorClaves(
      [
        { t: 0, pos: [-3.7, 0.72, 4.7], mira: [-1.0, 0.62 + vy, 1.4], fov: 30, apertura: 0.8, foco: [-0.6, 0.85, 1.1] },
        { t: 2.9, pos: [-6.4, 4.6, 7.2], mira: [-0.2, 0.7, 0.3], fov: 28, apertura: 1.15, ease: "suave" },
        { t: 4.6, pos: [1.2, 7.4, 5.4], mira: [0.2, 1.1, -0.1], fov: 30, apertura: 0.9, foco: [0.4, Y0 + 1.1, -0.2] },
        { t: 6.8, pos: [5.0, 4.4, 5.6], mira: [0.4, 1.2, -0.1], fov: 30, apertura: 0.85, ease: "suave" },
        { t: 8.2, pos: [-1.05, 1.9, 2.45], mira: [-1.35, 1.5, 0.35], fov: 26, apertura: 1.0, foco: [-1.38, 1.52, 0.6], ease: "suaveFuerte" },
        { t: 9.3, pos: anuncio.pos0, mira: anuncio.mira, fov: 28, apertura: 0.75, foco: [0, 1.0, 0.6], ease: "suaveFuerte" },
        { t: 12, pos: anuncio.pos1, mira: anuncio.mira, fov: 27, apertura: 0.75, foco: [0, 1.0, 0.6] },
      ],
      { deriva: 0.04 }
    );

    // ── Capa 2D: tres rótulos numerados y el titular final ──
    const r1 = ctx.rotulo({ texto: "Piscina", sub: "climatizada · 9 × 4 m", num: 1, en: agua, desplaza: [0.5, 0.02, 0], lado: "derecha", dist: 130, tema: "oscuro", acento: ACENTO });
    const r2 = ctx.rotulo({ texto: "Cocina abierta", sub: "isla de 2,4 m", num: 2, en: isla, desplaza: [0, 0.28, 0], lado: vertical ? "izquierda" : "derecha", dist: 160, tema: "oscuro", acento: ACENTO });
    const r3 = ctx.rotulo({ texto: "Suite principal", sub: "con terraza de 18 m²", num: 3, en: cama, desplaza: [0, 0.2, 0], lado: "izquierda", dist: vertical ? 120 : 170, tema: "oscuro", acento: ACENTO });
    const T = ctx.titulo({
      texto: "Vivir\nen la luz",
      etiqueta: "Casa modelo",
      sub: "3 habitaciones · 240 m² · piscina",
      pos: vertical ? "abajo-izquierda" : "arriba-izquierda",
      x: vertical ? undefined : 0.07,
      y: vertical ? undefined : 0.3,
      tam: vertical ? 132 : 118,
      color: "#fff4e3",
      colorSub: "rgba(255,244,227,0.74)",
      colorEtiqueta: ACENTO,
      sombra: true,
    });

    // Lo que sube en la vista explotada (desde su sitio): techo más que la planta alta.
    const yPlanta2 = planta2.position.y;
    const yTerraza = terraza.position.y;
    const yTecho = techo.position.y;

    return {
      pintar(t) {
        cam(t);

        // Encendido escalonado: dentro primero, luego jardín y agua.
        const on = (a: number) => ctx.entre(t, a, a + 0.35, "salida");
        colgantes.forEach((c, i) => {
          const k = on(0.12 + i * 0.12);
          c.luz.intensity = 1.5 * k;
          if (c.bombilla) c.bombilla.material.color.copy(ctx.hdr(CALIDO, 7 * k));
        });
        lamparaSuite.luz.intensity = 1.3 * on(0.5);
        if (lamparaSuite.bombilla) lamparaSuite.bombilla.material.color.copy(ctx.hdr(CALIDO, 7 * on(0.5)));
        rasgaduraM.emissiveIntensity = 2.6 * on(0.3);
        linea.material.color.copy(ctx.hdr(CALIDO, 5 * on(0.62)));
        lucernario.material.color.copy(ctx.hdr(CALIDO, 2.2 * on(0.7)));
        faroles.forEach((f, i) => {
          const k = on(0.7 + i * 0.1);
          f.luz.intensity = 0.55 * k;
          if (f.bombilla) f.bombilla.material.color.copy(ctx.hdr(CALIDO, 8 * k));
        });
        apliques.forEach((f, i) => {
          const k = on(0.55 + i * 0.08);
          f.luz.intensity = 0.5 * k;
          if (f.bombilla) f.bombilla.material.color.copy(ctx.hdr(CALIDO, 6 * k));
        });
        // El agua ondula: la intensidad respira con dos senos que no se sincronizan.
        const kAgua = on(0.35);
        aguaM.emissiveIntensity = kAgua * (0.95 + 0.12 * Math.sin(t * 2.3) + 0.08 * Math.sin(t * 3.7 + 1));
        causticas.offset.set(t * 0.035, 0.03 * Math.sin(t * 0.7));
        luzAgua.luz.intensity = 1.6 * kAgua;
        faroM.color.copy(ctx.hdr("#fff2d6", 6 * on(1.0)));

        // Los árboles brotan escalonados y luego se mecen.
        arboles.forEach(({ a, copa, fase }, i) => {
          ctx.entrada(a, t, 0.2 + i * 0.09, { desde: "escala", dur: 0.55 });
          copa.rotation.z = 0.035 * Math.sin(t * 1.1 + fase);
          copa.rotation.x = 0.025 * Math.sin(t * 0.9 + fase * 1.7);
        });
        gente.forEach((p, i) => ctx.entrada(p, t, 0.9 + i * 0.12, { desde: "escala", dur: 0.4 }));

        // Vista explotada: sube con anticipación y vuelve a cerrarse con un bote.
        const sube = ctx.entre(t, 3.0, 3.9, "anticipaRebote") - ctx.entre(t, 6.7, 7.5, "botar");
        const subeTecho = ctx.entre(t, 3.15, 4.05, "anticipaRebote") - ctx.entre(t, 6.6, 7.45, "botar");
        planta2.position.y = yPlanta2 + 0.95 * sube;
        terraza.position.y = yTerraza + 0.95 * sube;
        techo.position.y = yTecho + 2.0 * subeTecho;
        // La persona de la terraza se aparta antes del despiece y vuelve cuando la casa se cierra.
        if (t < 5) ctx.entrada(personaTerraza, t, 1.2, { desde: "escala", dur: 0.4, fin: 2.9, durSalida: 0.25 });
        else ctx.entrada(personaTerraza, t, 7.55, { desde: "escala", dur: 0.4 });

        // Efecto maqueta en las vistas altas; fuera en el macro y en el anuncio.
        const mq = ctx.entre(t, 1.2, 2.6, "suave") * (1 - ctx.entre(t, 7.0, 8.0, "suave"));
        ctx.post.ajustar({ maqueta: { fuerza: 0.85 * mq, foco: 0.52, ancho: 0.16 } });

        luciernagas.forEach((l) => l.pintar(t, on(1.0)));
        ciudad.pintar(t);

        r1.mostrar(ctx.entre(t, 1.7, 2.7) - ctx.entre(t, 3.6, 3.95));
        r2.mostrar(ctx.entre(t, 4.4, 5.4) - ctx.entre(t, 6.4, 6.75));
        r3.mostrar(ctx.entre(t, 4.9, 5.9) - ctx.entre(t, 6.45, 6.8));
        T.mostrar(ctx.entre(t, 9.3, 10.6));
      },
    };
  },
};
