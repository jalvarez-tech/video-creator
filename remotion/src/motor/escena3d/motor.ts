/**
 * EL MOTOR 3D — monta renderer, escena, cámara, postproceso y capa 2D, le da a
 * la escena su `ctx` y dibuja fotogramas a demanda.
 *
 * Contrato de una escena (`escena3d-NNN.ts`):
 *
 *   export const escena3dNNN: Escena3D = {
 *     nombre: "lata",
 *     momentos: [{ t: 0.4, nombre: "aparece" }, …, { t: 11.5, nombre: "plano final" }],
 *     ajustes: { duracion: 12, post: { bloom: { fuerza: 0.4, umbral: 2 } } },
 *     crear(THREE, ctx) {
 *       …objetos, luces, cámara (`ctx.camaraPorClaves`), rótulos…
 *       return { pintar(t) { …todo depende SOLO de t… } };
 *     },
 *   };
 *
 * Y la PUERTA: al cargar, el motor pinta el mismo instante llegando desde dos
 * sitios distintos y compara la escena entera. Si `pintar(t)` arrastra estado
 * (un `+=` por fotograma, un `Math.random()`, algo que solo se coloca en
 * ciertos tramos), el render se para con el nombre de lo que no cuadra. En
 * Remotion eso no es una manía: cada pestaña dibuja fotogramas sueltos y en
 * desorden, y una escena con memoria sale distinta en cada render.
 */
import * as THREE from "three";
import type { Marca } from "../marca";
import { fuentesListas } from "../fuentes";
import { azar, claves, curva, ease, entre, limitar, mezcla, muelle, numero } from "./tiempo";
import { CALIDADES, POST_BASE, color, fusionarPost, hdr, vec } from "./nucleo";
import type { Calidad3D, Nucleo, ParcialPost } from "./nucleo";
import { fabricaCamara } from "./camara3d";
import { base, caida, entrada } from "./movimiento";
import { brilloBorde, mat, revelar } from "./materiales";
import {
  caja,
  cilindro,
  cilindroBisel,
  cono,
  esfera,
  etiquetaCilindro,
  extruir,
  grupo,
  instancias,
  malla,
  pegatina,
  perfilBisel,
  plano,
  sombras,
  textura2d,
  toro,
  torno,
  tubo,
} from "./piezas";
import { superficie, texturas } from "./texturas";
import { fuente3d, letras3d, neon, neonTexto, texto3d } from "./texto3d";
import { particulas, vapor } from "./particulas";
import { actualizarContactos, fabricaPlato } from "./plato";
import { crearPost, mandoPost } from "./post";
import { fabricaCapa2d } from "./capa2d";

export interface Momento {
  t: number;
  nombre: string;
}

/** Lo que devuelve `crear()`. */
export interface Pintor3D {
  /** coloca todo para el segundo `t`. SOLO puede depender de `t`. */
  pintar(t: number): void;
  /** dibujo 2D propio debajo de rótulos y titulares */
  debajo2d?(g: CanvasRenderingContext2D, t: number): void;
  /** dibujo 2D propio encima de todo */
  dibujar2d?(g: CanvasRenderingContext2D, t: number): void;
}

export interface Ajustes3D {
  /** segundos; la composición dura `round(duracion × fps)` fotogramas */
  duracion: number;
  post?: ParcialPost;
  /** reflejos genéricos de habitación (0 = ninguno); `entornoEstudio()` los sustituye */
  entorno?: number;
}

export interface Escena3D {
  /** nombre corto, para los mensajes */
  nombre: string;
  ajustes: Ajustes3D;
  /**
   * 4-6 instantes clave (el primero en 0-0,5 s; el último, el plano final):
   * los fotogramas de la hoja de revisión (`hoja-3d.mjs --escena`). Son DATOS
   * de la escena, fuera de `crear`, para que un script de node los lea sin
   * montar three.js.
   */
  momentos?: Momento[];
  crear(T: typeof THREE, ctx: Ctx3D): Pintor3D;
}

const construirCtx = (n: Nucleo, capa: ReturnType<typeof fabricaCapa2d>, duracion: number) => ({
  THREE,
  escena: n.escena,
  camara: n.camara,
  renderer: n.renderer,
  ancho: n.ancho,
  alto: n.alto,
  vertical: n.alto > n.ancho,
  fps: n.fps,
  duracion,
  calidad: n.Q.nivel,
  /** escala de la capa 2D (1 a 1080 px de lado corto) */
  u: Math.min(n.ancho, n.alto) / 1080,
  /** la marca que pasa la composición (o null): colores y nombre del canal */
  marca: n.marca,
  ease,
  curva,
  entre,
  mezcla,
  claves,
  limitar,
  azar,
  muelle,
  numero,
  vec,
  color,
  hdr,
  ...fabricaCamara(n),
  base,
  entrada,
  caida,
  mat,
  brilloBorde,
  revelar,
  malla,
  caja,
  cilindro,
  cilindroBisel,
  perfilBisel,
  esfera,
  toro,
  cono,
  plano,
  torno,
  tubo,
  extruir,
  grupo,
  sombras,
  instancias,
  textura2d,
  pegatina,
  etiquetaCilindro,
  texturas,
  superficie,
  texto3d,
  letras3d,
  neon,
  neonTexto,
  fuente3d,
  vapor,
  particulas,
  ...fabricaPlato(n),
  post: mandoPost(n),
  ...capa.api,
});

export type Ctx3D = ReturnType<typeof construirCtx>;

export interface Motor3D {
  /** el lienzo WebGL (el componente lo cuelga en el DOM) */
  lienzo: HTMLCanvasElement;
  momentos: Momento[];
  /** dibuja el segundo `t`: el 3D en `lienzo` y la capa 2D en `g` */
  fotograma(t: number, g: CanvasRenderingContext2D): void;
  liberar(): void;
}

export interface OpcionesMotor {
  escena: Escena3D;
  ancho: number;
  alto: number;
  fps: number;
  calidad?: Calidad3D;
  marca?: Marca | null;
}

const crearRenderer = (lienzo: HTMLCanvasElement): THREE.WebGLRenderer => {
  try {
    return new THREE.WebGLRenderer({ canvas: lienzo, antialias: false, preserveDrawingBuffer: true, powerPreference: "high-performance" });
  } catch (e) {
    throw new Error(
      "[escena3d] No hay WebGL2 en este navegador, y la escena 3D lo necesita. " +
        "Renderiza con la tarjeta gráfica: añade --gl=angle a `npx remotion still|render` " +
        "(o --gl=swangle si la máquina no tiene GPU, mucho más lento). No lo pongas en remotion.config.ts: " +
        `movería las piezas ya publicadas. Detalle: ${String(e)}`
    );
  }
};

/** Una huella de todo lo que `pintar` puede mover, para comparar dos llegadas al mismo `t`. */
const huella = (n: Nucleo, capa: ReturnType<typeof fabricaCapa2d>): Map<string, string> => {
  const h = new Map<string, string>();
  const r = (x: number) => (Math.abs(x) < 1e-7 ? "0" : x.toPrecision(7));
  let i = 0;
  n.escena.traverse((o) => {
    const clave = `${o.type}#${i++}${o.name ? ` «${o.name}»` : ""}`;
    let s = o.visible ? "v" : "o";
    s += o.matrixWorld.elements.map(r).join(",");
    const mm = (o as THREE.Mesh).material;
    if (mm) {
      for (const m of Array.isArray(mm) ? mm : [mm]) {
        const mx = m as THREE.MeshStandardMaterial;
        s += `|${r(m.opacity)}`;
        if (mx.color) s += mx.color.getHexString();
        if (mx.emissive) s += mx.emissive.getHexString() + r(mx.emissiveIntensity);
      }
    }
    const im = o as THREE.InstancedMesh;
    if (im.isInstancedMesh) {
      let suma = 0;
      const a = im.instanceMatrix.array;
      for (let j = 0; j < a.length; j++) suma += a[j] * ((j % 97) + 1);
      s += `|inst${r(suma)}`;
    }
    const geo = (o as THREE.Points).geometry as THREE.BufferGeometry | undefined;
    if ((o as THREE.Points).isPoints && geo) {
      let suma = 0;
      const a = geo.attributes.position.array;
      for (let j = 0; j < a.length; j++) suma += a[j] * ((j % 89) + 1);
      s += `|pts${r(suma)}`;
    }
    h.set(clave, s);
  });
  h.set("cámara", n.camara.matrixWorld.elements.map(r).join(",") + "|" + r(n.camara.fov));
  h.set("post", JSON.stringify(n.P, (k, v) => (v instanceof THREE.Object3D ? `obj:${v.id}` : typeof v === "number" ? r(v) : v)));
  h.set("capa2d", JSON.stringify(capa.estado(), (_k, v) => (typeof v === "number" ? r(v) : v)));
  return h;
};

export const crearMotor = async (op: OpcionesMotor): Promise<Motor3D> => {
  const { escena: def, ancho, alto, fps } = op;
  const lienzo = document.createElement("canvas");
  lienzo.width = ancho;
  lienzo.height = alto;
  lienzo.style.position = "absolute";
  lienzo.style.inset = "0";
  lienzo.style.width = "100%";
  lienzo.style.height = "100%";
  const renderer = crearRenderer(lienzo);
  renderer.setPixelRatio(1);
  renderer.setSize(ancho, alto, false);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFShadowMap;
  // Las sombras se rehacen a mano una vez por subfotograma: así no se repiten
  // en los pases que también dibujan la escena (AO, transmisión, espejo).
  renderer.shadowMap.autoUpdate = false;
  renderer.toneMapping = THREE.NoToneMapping; // el tone mapping lo hace el pase final
  renderer.toneMappingExposure = 1;
  renderer.outputColorSpace = THREE.SRGBColorSpace;

  const escena = new THREE.Scene();
  escena.background = new THREE.Color("#f2efe9");
  const camara = new THREE.PerspectiveCamera(35, ancho / alto, 0.05, 600);
  camara.position.set(0, 3, 12);
  camara.lookAt(0, 0, 0);

  const postEscena = fusionarPost(POST_BASE, def.ajustes.post);
  const n: Nucleo = {
    renderer,
    escena,
    camara,
    ancho,
    alto,
    fps,
    Q: CALIDADES[op.calidad ?? "final"],
    P: fusionarPost(postEscena),
    cam: { mira: null, foco: null, apertura: null },
    contactos: [],
    marca: op.marca ?? null,
    desechables: [],
    pmrem: null,
  };

  // Los rótulos se miden y se pintan con Inter: tiene que estar cargada.
  await fuentesListas;

  const capa = fabricaCapa2d(n);
  const ctx = construirCtx(n, capa, def.ajustes.duracion);
  camara.fov = ctx.fov(35);
  camara.updateProjectionMatrix();
  ctx.entorno(def.ajustes.entorno ?? 0.5);

  const pintor = def.crear(THREE, ctx);
  // La base de cada objeto es la de recién creado, no la del primer fotograma
  // que le toque dibujar a esta pestaña.
  escena.traverse((o) => base(o));

  const pintarEn = (t: number) => {
    n.P = fusionarPost(postEscena);
    n.cam.mira = null;
    n.cam.foco = null;
    n.cam.apertura = null;
    capa.reiniciar();
    pintor.pintar(t);
    actualizarContactos(n);
    escena.updateMatrixWorld(true);
  };

  // LA PUERTA DEL DETERMINISMO: el mismo instante, llegando desde el principio y desde el final.
  const D = def.ajustes.duracion;
  for (const tp of [D * 0.37, D * 0.71]) {
    pintarEn(0);
    pintarEn(tp);
    const a = huella(n, capa);
    pintarEn(D);
    pintarEn(D * 0.13);
    pintarEn(tp);
    const b = huella(n, capa);
    const distintos: string[] = [];
    a.forEach((v, k) => {
      if (b.get(k) !== v) distintos.push(k);
    });
    if (distintos.length) {
      throw new Error(
        `[escena3d] La escena «${def.nombre}» no es determinista: pintar(${tp.toFixed(2)}) deja la escena distinta según el fotograma anterior. ` +
          `No cuadran: ${distintos.slice(0, 8).join(", ")}${distintos.length > 8 ? "…" : ""}. ` +
          "Todo lo que se mueve tiene que calcularse desde t en cada llamada (nada de +=, Math.random ni colocar algo solo en un tramo)."
      );
    }
  }

  const post = crearPost(n);
  pintarEn(0);
  try {
    renderer.compile(escena, camara);
  } catch {
    // Compilar antes solo adelanta trabajo: si falla, se compila al dibujar.
  }

  const momentos = def.momentos ?? [];

  return {
    lienzo,
    momentos,
    fotograma(t, g) {
      post.dibujar(t, pintarEn);
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.globalAlpha = 1;
      g.filter = "none";
      g.clearRect(0, 0, ancho, alto);
      if (pintor.debajo2d) {
        g.save();
        pintor.debajo2d(g, t);
        g.restore();
      }
      capa.pintar(g);
      if (pintor.dibujar2d) {
        g.save();
        pintor.dibujar2d(g, t);
        g.restore();
      }
    },
    liberar() {
      post.liberar();
      const texturasVistas = new Set<THREE.Texture>();
      escena.traverse((o) => {
        const m = o as THREE.Mesh;
        if (m.geometry) m.geometry.dispose();
        const mm = m.material;
        if (mm) {
          for (const x of Array.isArray(mm) ? mm : [mm]) {
            for (const v of Object.keys(x).map((k2) => (x as unknown as Record<string, unknown>)[k2])) {
              if (v instanceof THREE.Texture) texturasVistas.add(v);
            }
            x.dispose();
          }
        }
      });
      if (escena.background instanceof THREE.Texture) texturasVistas.add(escena.background);
      texturasVistas.forEach((tx) => tx.dispose());
      n.desechables.forEach((d) => d.dispose());
      n.pmrem?.dispose();
      renderer.dispose();
      renderer.forceContextLoss();
    },
  };
};
