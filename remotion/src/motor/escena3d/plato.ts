/**
 * EL PLATÓ: luz, fondo, suelo, sombras de contacto y reflejos.
 *
 * Aquí está casi todo lo que hace que una escena parezca de estudio. Las
 * recetas de luz (`producto`, `estudio`, `exterior`, `noche`) ya traen lo que
 * se olvida: una luz de RECORTE que separa al protagonista del fondo, un
 * relleno de otro color (cálido contra frío) y una sombra suave al suelo. Las
 * luces PRÁCTICAS (bombillas, farolas, faros) se ven y además iluminan.
 */
import * as THREE from "three";
import { RectAreaLightUniformsLib } from "three/examples/jsm/lights/RectAreaLightUniformsLib.js";
import { Reflector } from "three/examples/jsm/objects/Reflector.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";
import { color, hdr, mezclaBlanco, vec } from "./nucleo";
import type { ColorEntrada, Nucleo, Vec3 } from "./nucleo";
import { mat } from "./materiales";
import { esfera, textura2d } from "./piezas";
import { limitar } from "./tiempo";

let areaIniciada = false;

export const fabricaPlato = (n: Nucleo) => {
  const { escena } = n;

  const luzConSombra = (intensidad: number, c: ColorEntrada, dir: Vec3, area: number, mapa: number) => {
    const l = new THREE.DirectionalLight(color(c), intensidad);
    l.position.copy(vec(dir));
    l.castShadow = true;
    const lado = Math.max(mapa, 2048);
    l.shadow.mapSize.set(lado, lado);
    const s = l.shadow.camera;
    s.left = -area;
    s.right = area;
    s.top = area;
    s.bottom = -area;
    s.near = 0.1;
    s.far = 120;
    l.shadow.bias = -0.0004;
    l.shadow.normalBias = 0.025;
    l.shadow.radius = 4;
    escena.add(l);
    escena.add(l.target);
    return l;
  };

  /** Caja de luz rectangular: los reflejos de softbox en metal y plástico. */
  const luzArea = (c: ColorEntrada, intensidad: number, ancho: number, alto: number, pos: Vec3, mira: Vec3 | THREE.Vector3 = [0, 1, 0]) => {
    if (!areaIniciada) {
      RectAreaLightUniformsLib.init();
      areaIniciada = true;
    }
    const l = new THREE.RectAreaLight(color(c), intensidad, ancho, alto);
    l.position.copy(vec(pos));
    l.lookAt(vec(mira));
    escena.add(l);
    return l;
  };

  const luces = {
    /** plató claro: principal con sombra + relleno frío + contraluz */
    estudio(op: { intensidad?: number; cielo?: ColorEntrada; tierra?: ColorEntrada; ambiente?: number; color?: ColorEntrada; direccion?: Vec3; area?: number; mapa?: number; colorRelleno?: ColorEntrada; relleno?: number; colorContra?: ColorEntrada; contra?: number } = {}) {
      const i = op.intensidad ?? 1;
      const hemi = new THREE.HemisphereLight(color(op.cielo ?? "#ffffff"), color(op.tierra ?? "#b9b3a8"), (op.ambiente ?? 0.9) * i);
      escena.add(hemi);
      const clave = luzConSombra(2.6 * i, op.color ?? "#fff6ea", op.direccion ?? [5, 9, 6], op.area ?? 6, op.mapa ?? 2048);
      const relleno = new THREE.DirectionalLight(color(op.colorRelleno ?? "#dfe9ff"), (op.relleno ?? 0.7) * i);
      relleno.position.set(-7, 4, 3);
      escena.add(relleno);
      const contra = new THREE.DirectionalLight(color(op.colorContra ?? "#ffffff"), (op.contra ?? 1.1) * i);
      contra.position.set(-2, 6, -9);
      escena.add(contra);
      return { hemi, clave, relleno, contra };
    },
    /** sol con sombra + cielo */
    exterior(op: { intensidad?: number; cielo?: ColorEntrada; tierra?: ColorEntrada; ambiente?: number; color?: ColorEntrada; direccion?: Vec3; area?: number; mapa?: number } = {}) {
      const i = op.intensidad ?? 1;
      const hemi = new THREE.HemisphereLight(color(op.cielo ?? "#cfe6ff"), color(op.tierra ?? "#8a7a5c"), (op.ambiente ?? 1.1) * i);
      escena.add(hemi);
      const sol = luzConSombra(3.0 * i, op.color ?? "#ffe7c4", op.direccion ?? [12, 18, 8], op.area ?? 14, op.mapa ?? 2048);
      return { hemi, sol };
    },
    /**
     * Plató de anuncio para un protagonista de 1-3 m en `centro`: caja de luz
     * grande y suave, dos RECORTES de color detrás (cálido y frío), luz cenital y
     * una direccional solo para la sombra.
     */
    producto(op: { intensidad?: number; centro?: Vec3; cielo?: ColorEntrada; tierra?: ColorEntrada; ambiente?: number; direccion?: Vec3; color?: ColorEntrada; fuerzaClave?: number; anchoClave?: number; altoClave?: number; fuerzaSombra?: number; area?: number; mapa?: number; recortes?: [ColorEntrada, ColorEntrada]; fuerzaRecorte?: number; colorTope?: ColorEntrada; fuerzaTope?: number } = {}) {
      const i = op.intensidad ?? 1;
      const c = vec(op.centro ?? [0, 1, 0]);
      const hemi = new THREE.HemisphereLight(color(op.cielo ?? "#ffffff"), color(op.tierra ?? "#202020"), (op.ambiente ?? 0.25) * i);
      escena.add(hemi);
      const d = op.direccion ?? [-3, 6, 4];
      const clave = luzArea(op.color ?? "#fff4e8", (op.fuerzaClave ?? 6) * i, op.anchoClave ?? 3, op.altoClave ?? 3, [c.x + d[0], c.y + d[1] * 0.6, c.z + d[2]], c);
      const sombra = luzConSombra((op.fuerzaSombra ?? 1.2) * i, op.color ?? "#fff4e8", [d[0] * 2, d[1] * 2.2, d[2] * 2], op.area ?? 4, op.mapa ?? 2048);
      sombra.target.position.copy(c);
      const [ci, cd] = op.recortes ?? ["#ff8a5c", "#5cc8ff"];
      const fr = (op.fuerzaRecorte ?? 14) * i;
      const recorteIzq = luzArea(ci, fr, 0.6, 4, [c.x - 3.2, c.y + 0.6, c.z - 2.6], c);
      const recorteDer = luzArea(cd, fr, 0.6, 4, [c.x + 3.2, c.y + 0.6, c.z - 2.6], c);
      const tope = luzArea(op.colorTope ?? "#ffffff", (op.fuerzaTope ?? 3) * i, 2.5, 2.5, [c.x, c.y + 4, c.z + 0.5], c);
      return { hemi, clave, sombra, recorteIzq, recorteDer, tope };
    },
    /** noche: luna fría con sombra + cielo azul tenue. Las luces de verdad son `practica()` y neones. */
    noche(op: { intensidad?: number; cielo?: ColorEntrada; tierra?: ColorEntrada; ambiente?: number; luna?: number; colorLuna?: ColorEntrada; direccion?: Vec3; area?: number; mapa?: number } = {}) {
      const i = op.intensidad ?? 1;
      const hemi = new THREE.HemisphereLight(color(op.cielo ?? "#3a4a8c"), color(op.tierra ?? "#120e18"), (op.ambiente ?? 0.6) * i);
      escena.add(hemi);
      const luna = luzConSombra((op.luna ?? 0.6) * i, op.colorLuna ?? "#9fb4ff", op.direccion ?? [-6, 12, -8], op.area ?? 12, op.mapa ?? 2048);
      return { hemi, luna };
    },
  };

  /** Luz PRÁCTICA: una bombilla que se ve y que ilumina (farola, lámpara, ventana, faro). */
  const practica = (pos: Vec3, op: { color?: ColorEntrada; intensidad?: number; distancia?: number; caida?: number; sombra?: boolean; bombilla?: boolean; radio?: number; brillo?: number } = {}) => {
    const c = op.color ?? "#ffc27a";
    const luz = new THREE.PointLight(color(c), op.intensidad ?? 3, op.distancia ?? 4, op.caida ?? 2);
    luz.position.copy(vec(pos));
    if (op.sombra) {
      luz.castShadow = true;
      luz.shadow.mapSize.set(512, 512);
      luz.shadow.radius = 3;
      luz.shadow.bias = -0.002;
    }
    escena.add(luz);
    let bombilla: THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial> | null = null;
    if (op.bombilla !== false) {
      bombilla = esfera(op.radio ?? 0.04, mat.luz(mezclaBlanco(c, 0.4), op.brillo ?? 8), 16) as THREE.Mesh<THREE.SphereGeometry, THREE.MeshBasicMaterial>;
      bombilla.castShadow = false;
      bombilla.receiveShadow = false;
      bombilla.position.copy(luz.position);
      escena.add(bombilla);
    }
    return { luz, bombilla };
  };

  /** Suelo que recibe sombras. `tipo: 'sombra'` = solo la sombra, sobre el fondo. */
  const suelo = (op: { tam?: number; tipo?: "sombra"; opacidad?: number; colorSombra?: ColorEntrada; color?: ColorEntrada; rugosidad?: number; y?: number; material?: THREE.Material } = {}) => {
    const tam = op.tam ?? 200;
    const m: THREE.Material =
      op.tipo === "sombra"
        ? new THREE.ShadowMaterial({ opacity: op.opacidad ?? 0.25, color: color(op.colorSombra ?? "#000000") })
        : op.material ?? new THREE.MeshStandardMaterial({ color: color(op.color ?? "#eeeeee"), roughness: op.rugosidad ?? 0.95, metalness: 0 });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(tam, tam), m);
    s.rotation.x = -Math.PI / 2;
    s.position.y = op.y ?? 0;
    s.receiveShadow = true;
    escena.add(s);
    return s;
  };

  /**
   * Suelo brillante que refleja la escena: producto sobre negro, asfalto mojado.
   * `reflejo` = cuánto espejo deja ver la capa de encima; `mascara` = charcos.
   */
  const sueloEspejo = (op: { tam?: number; y?: number; resolucion?: number; color?: ColorEntrada; rugosidad?: number; reflejo?: number; mascara?: THREE.Texture; material?: THREE.Material } = {}) => {
    const tam = op.tam ?? 60;
    const y = op.y ?? 0;
    const res = op.resolucion ?? n.Q.reflejo;
    const reflector = new Reflector(new THREE.PlaneGeometry(tam, tam), {
      clipBias: 0.003,
      textureWidth: Math.round(n.ancho * res),
      textureHeight: Math.round(n.alto * res),
      color: 0x7f7f7f,
      multisample: 4,
    });
    reflector.rotation.x = -Math.PI / 2;
    reflector.position.y = y;
    reflector.userData.sinAO = true;
    escena.add(reflector);
    n.desechables.push({ dispose: () => reflector.dispose() });
    const capaM =
      op.material ??
      new THREE.MeshStandardMaterial({
        color: color(op.color ?? "#101012"),
        roughness: op.rugosidad ?? 0.35,
        metalness: 0,
        transparent: true,
        opacity: op.mascara ? 1 : 1 - (op.reflejo ?? 0.35),
        ...(op.mascara ? { alphaMap: op.mascara } : {}),
      });
    const capa = new THREE.Mesh(new THREE.PlaneGeometry(tam, tam), capaM);
    capa.rotation.x = -Math.PI / 2;
    capa.position.y = y + 0.002;
    capa.receiveShadow = true;
    capa.userData.conAO = true;
    escena.add(capa);
    return { reflector, capa };
  };

  let texContacto: THREE.CanvasTexture | null = null;
  /**
   * Sombra oscura y suave justo donde el objeto toca el suelo. Con un objeto la
   * sigue sola y se aclara cuando sube; con un punto se queda ahí.
   */
  const sombraContacto = (obj: THREE.Object3D | Vec3, op: { radio?: number; opacidad?: number; color?: ColorEntrada; y?: number; alto?: number; alargar?: number; base?: number } = {}) => {
    texContacto =
      texContacto ??
      textura2d(256, 256, (g, w) => {
        const r = g.createRadialGradient(w / 2, w / 2, 0, w / 2, w / 2, w / 2);
        r.addColorStop(0, "rgba(0,0,0,1)");
        r.addColorStop(0.35, "rgba(0,0,0,0.6)");
        r.addColorStop(0.7, "rgba(0,0,0,0.15)");
        r.addColorStop(1, "rgba(0,0,0,0)");
        g.fillStyle = r;
        g.fillRect(0, 0, w, w);
      });
    const opacidad = op.opacidad ?? 0.65;
    const m = new THREE.MeshBasicMaterial({ map: texContacto, transparent: true, depthWrite: false, opacity: opacidad, color: color(op.color ?? "#000000"), polygonOffset: true, polygonOffsetFactor: -4 });
    const s = new THREE.Mesh(new THREE.PlaneGeometry(1, 1), m);
    s.rotation.x = -Math.PI / 2;
    s.renderOrder = 1;
    const y0 = op.y ?? 0.003;
    const radio = op.radio ?? 0.8;
    s.position.set(0, y0, 0);
    s.scale.set(radio * 2, radio * 2 * (op.alargar ?? 1), 1);
    escena.add(s);
    if (obj instanceof THREE.Object3D) n.contactos.push({ sombra: s, obj, y0, radio, alto: op.alto ?? 1.5, opacidad, base: op.base ?? 0 });
    else s.position.set(obj[0], y0, obj[2]);
    return s;
  };

  /** Fondo liso, degradado vertical (`[arriba, …, abajo]`) o radial (foco de luz detrás del protagonista). */
  const fondo = (c: ColorEntrada | ColorEntrada[] | { tipo: "radial"; centro: string; medio?: string; borde: string; x?: number; y?: number; radio?: number }) => {
    if (Array.isArray(c)) {
      escena.background = textura2d(16, 512, (g, w, h) => {
        const gr = g.createLinearGradient(0, 0, 0, h);
        c.forEach((cc, i) => gr.addColorStop(i / Math.max(1, c.length - 1), "#" + color(cc).getHexString()));
        g.fillStyle = gr;
        g.fillRect(0, 0, w, h);
      });
    } else if (typeof c === "object" && c !== null && "tipo" in c) {
      escena.background = textura2d(512, 512, (g, w, h) => {
        const cx = w * (c.x ?? 0.5);
        const cy = h * (c.y ?? 0.45);
        const r = g.createRadialGradient(cx, cy, 0, cx, cy, w * (c.radio ?? 0.75));
        r.addColorStop(0, c.centro);
        if (c.medio) r.addColorStop(0.45, c.medio);
        r.addColorStop(1, c.borde);
        g.fillStyle = r;
        g.fillRect(0, 0, w, h);
      });
    } else {
      escena.background = color(c as ColorEntrada);
    }
  };

  /** Funde lo lejano con el fondo (usa el color de la parte baja del fondo). */
  const niebla = (c: ColorEntrada, cerca = 20, lejos = 80) => {
    escena.fog = new THREE.Fog(color(c), cerca, lejos);
  };

  const pmrem = () => {
    if (!n.pmrem) n.pmrem = new THREE.PMREMGenerator(n.renderer);
    return n.pmrem;
  };

  let texHabitacion: THREE.Texture | null = null;
  /** Reflejos genéricos de una habitación: el mínimo para que nada metálico salga negro. */
  const entorno = (intensidad = 0.5) => {
    if (!intensidad) {
      escena.environment = null;
      return;
    }
    if (!texHabitacion) {
      const sala = new RoomEnvironment();
      texHabitacion = pmrem().fromScene(sala, 0.04).texture;
      sala.dispose();
      n.desechables.push(texHabitacion);
    }
    escena.environment = texHabitacion;
    escena.environmentIntensity = intensidad;
  };

  /**
   * Reflejos de plató: cajas de luz y tiras que se ven reflejadas en metal,
   * vidrio y barniz. Tiras verticales = las líneas de brillo de una lata.
   */
  const entornoEstudio = (op: { fondo?: ColorEntrada; suelo?: ColorEntrada; intensidad?: number; suavidad?: number; paneles?: { pos: Vec3; tam: [number, number]; color?: ColorEntrada; fuerza?: number }[] } = {}) => {
    const e = new THREE.Scene();
    const cielo = new THREE.Mesh(
      new THREE.SphereGeometry(20, 32, 16),
      new THREE.ShaderMaterial({
        side: THREE.BackSide,
        depthWrite: false,
        uniforms: { arriba: { value: color(op.fondo ?? "#1a1c22") }, abajo: { value: color(op.suelo ?? "#060608") } },
        vertexShader: "varying vec3 vP; void main(){ vP = normalize(position); gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.); }",
        fragmentShader: "uniform vec3 arriba; uniform vec3 abajo; varying vec3 vP; void main(){ gl_FragColor = vec4(mix(abajo, arriba, smoothstep(-0.25, 0.6, vP.y)), 1.); }",
      })
    );
    e.add(cielo);
    const paneles = op.paneles ?? [
      { pos: [0, 8, 2] as Vec3, tam: [8, 6] as [number, number], color: "#ffffff", fuerza: 3.2 },
      { pos: [-7, 2.5, 3] as Vec3, tam: [1.4, 9] as [number, number], color: "#fff3e6", fuerza: 5 },
      { pos: [7, 2.5, 1] as Vec3, tam: [1.4, 9] as [number, number], color: "#eaf4ff", fuerza: 5 },
      { pos: [0, 2, -9] as Vec3, tam: [10, 3] as [number, number], color: "#ffffff", fuerza: 1.2 },
      { pos: [4, 1, 7] as Vec3, tam: [3, 3] as [number, number], color: "#ffffff", fuerza: 1.5 },
    ];
    for (const p of paneles) {
      const m = new THREE.Mesh(new THREE.PlaneGeometry(p.tam[0], p.tam[1]), new THREE.MeshBasicMaterial({ color: hdr(p.color ?? "#ffffff", p.fuerza ?? 3), side: THREE.DoubleSide }));
      m.position.copy(vec(p.pos));
      m.lookAt(0, 1, 0);
      e.add(m);
    }
    const tx = pmrem().fromScene(e, op.suavidad ?? 0.02).texture;
    e.traverse((o) => {
      const m = o as THREE.Mesh;
      if (m.isMesh) {
        m.geometry.dispose();
        (m.material as THREE.Material).dispose();
      }
    });
    n.desechables.push(tx);
    escena.environment = tx;
    escena.environmentIntensity = op.intensidad ?? 1;
    return tx;
  };

  return { luces, luzArea, practica, suelo, sueloEspejo, sombraContacto, fondo, niebla, entorno, entornoEstudio };
};

/** Coloca cada sombra de contacto bajo su objeto y la aclara cuando sube. */
export const actualizarContactos = (n: Nucleo) => {
  const p = new THREE.Vector3();
  for (const c of n.contactos) {
    c.obj.getWorldPosition(p);
    let visible = true;
    c.obj.traverseAncestors((a) => {
      if (!a.visible) visible = false;
    });
    const h = Math.max(0, p.y - c.base - c.y0);
    const k = limitar(h / c.alto);
    c.sombra.visible = c.obj.visible && visible;
    c.sombra.position.set(p.x, c.y0, p.z);
    const esc = c.radio * 2 * (1 + k * 0.8);
    c.sombra.scale.set(esc, esc, 1);
    c.sombra.material.opacity = c.opacidad * (1 - k) * (1 - k);
  }
};
