/**
 * EL POSTPROCESO — lo que convierte un render 3D correcto en una imagen de cine.
 *
 * Tubería por fotograma (todo en la tarjeta gráfica, en HDR de media precisión):
 *
 *   N subfotogramas de la escena (MSAA) promediados  → desenfoque de movimiento
 *   → oclusión ambiental (GTAO de three.js)            → contacto y rincones
 *   → profundidad de campo con bokeh + efecto maqueta  → óptica de cámara
 *   → resplandor (UnrealBloom de three.js)             → lo que pasa de 1 irradia
 *   → exposición, tone mapping (ACES/AgX/neutro de three.js), gradación,
 *     aberración cromática, viñeta y grano            → al lienzo
 *
 * La profundidad de campo es la técnica pública del «bokeh en una sola pasada»
 * por espiral de ángulo áureo (Dennis Gustafsson, 2018), escrita aquí con el
 * efecto maqueta (tilt-shift) dentro. Los subfotogramas se ordenan de lejos a
 * cerca de `t` y la escena acaba SIEMPRE pintada en `t` antes de los pases que
 * miran la escena (AO, foco) y antes de la capa 2D.
 */
import * as THREE from "three";
import { FullScreenQuad } from "three/examples/jsm/postprocessing/Pass.js";
import { UnrealBloomPass } from "three/examples/jsm/postprocessing/UnrealBloomPass.js";
import { GTAOPass } from "three/examples/jsm/postprocessing/GTAOPass.js";
import { color, fusionarPost, vec } from "./nucleo";
import type { FocoEntrada, Nucleo, ParcialPost } from "./nucleo";
import { azar } from "./tiempo";

const VS = "varying vec2 vUv; void main(){ vUv = uv; gl_Position = vec4(position.xy, 0., 1.); }";

const quad = (uniforms: Record<string, THREE.IUniform>, fragmentShader: string, extra: THREE.ShaderMaterialParameters = {}) =>
  new FullScreenQuad(new THREE.ShaderMaterial({ uniforms, vertexShader: VS, fragmentShader, depthTest: false, depthWrite: false, ...extra }));

const FS_COPIA = "uniform sampler2D t; uniform float peso; varying vec2 vUv; void main(){ gl_FragColor = vec4(texture2D(t, vUv).rgb * peso, 1.); }";

const FS_DOF = /* glsl */ `
#include <packing>
uniform sampler2D tColor;
uniform sampler2D tDepth;
uniform vec2 res;
uniform float cerca, lejos, foco, apertura, maxBlur, paso, escala, mqFuerza, mqFoco, mqAncho;
varying vec2 vUv;
const float ANGULO_AUREO = 2.39996323;
float profundidad(vec2 uv) { return -perspectiveDepthToViewZ(texture2D(tDepth, uv).x, cerca, lejos); }
// Radio de desenfoque (círculo de confusión) en píxeles: por distancia al foco
// y, si hay efecto maqueta, por distancia a la franja nítida.
float radio(float z, vec2 uv) {
  float r = apertura * 42.0 * escala * abs(1.0 - foco / max(z, 0.001));
  float m = mqFuerza * maxBlur * escala * smoothstep(mqAncho, mqAncho + 0.32, abs(uv.y - mqFoco));
  return min(max(r, m), maxBlur * escala);
}
void main() {
  float zc = profundidad(vUv);
  float rc = radio(zc, vUv);
  vec3 suma = texture2D(tColor, vUv).rgb;
  float n = 1.0;
  float tope = maxBlur * escala;
  if (tope < 0.5) { gl_FragColor = vec4(suma, 1.); return; }
  float r = paso;
  float ang = 0.0;
  for (int i = 0; i < 1200; i++) {
    if (r >= tope) break;
    vec2 uv = vUv + vec2(cos(ang), sin(ang)) * r / res;
    vec3 c = texture2D(tColor, uv).rgb;
    float z = profundidad(uv);
    float rs = radio(z, uv);
    // Lo que está detrás no se derrama sobre lo que está a foco.
    if (z > zc) rs = clamp(rs, 0.0, rc * 2.0);
    float peso = smoothstep(r - 0.5, r + 0.5, rs);
    suma += mix(suma / n, c, peso);
    n += 1.0;
    r += paso / r;
    ang += ANGULO_AUREO;
  }
  gl_FragColor = vec4(suma / n, 1.);
}`;

const FS_FINAL = /* glsl */ `
// three.js ya antepone las funciones de espacio de color (sRGBTransferOETF);
// las curvas de tone mapping se traen de su biblioteca de shaders.
#include <tonemapping_pars_fragment>
uniform sampler2D t;
uniform vec2 res;
uniform float exposicion, grano, semilla, vineta, aberracion, contraste, saturacion, temperatura;
uniform int modo;
uniform vec3 tSombras, tLuces;
varying vec2 vUv;
float ruido(vec2 p) { p = fract(p * vec2(443.897, 441.423)); p += dot(p, p.yx + 19.19); return fract((p.x + p.y) * p.x); }
void main() {
  vec2 d = vUv - 0.5;
  vec2 da = d * vec2(res.x / res.y, 1.0);
  float r2 = dot(da, da);
  // Aberración cromática: crece hacia las esquinas, ~1 px en el borde a 1080.
  vec2 off = d * aberracion * r2 * 2.2 / res * (min(res.x, res.y) / 1080.0);
  vec3 c = vec3(texture2D(t, vUv - off).r, texture2D(t, vUv).g, texture2D(t, vUv + off).b);
  c *= exposicion;
  c *= vec3(1.0 + temperatura * 0.08, 1.0, 1.0 - temperatura * 0.08);
  if (modo == 1) c = ACESFilmicToneMapping(c);
  else if (modo == 2) c = AgXToneMapping(c);
  else if (modo == 3) c = NeutralToneMapping(c);
  c = sRGBTransferOETF(vec4(clamp(c, 0.0, 1.0), 1.0)).rgb;
  float l = dot(c, vec3(0.2126, 0.7152, 0.0722));
  c = mix(vec3(l), c, saturacion);
  c = (c - 0.5) * contraste + 0.5;
  // Gradación: tinte frío en las sombras y cálido en las luces (o lo que pida la escena).
  c += tSombras * (1.0 - smoothstep(0.0, 0.6, l)) + tLuces * smoothstep(0.4, 1.0, l);
  float rn = length(da) / length(vec2(res.x / res.y, 1.0) * 0.5);
  c *= 1.0 - vineta * smoothstep(0.3, 1.05, rn);
  float g = ruido(gl_FragCoord.xy + semilla * 17.13) + ruido(gl_FragCoord.xy * 1.37 + semilla * 3.1) - 1.0;
  c += g * grano * (0.6 + 0.4 * (1.0 - abs(l - 0.5) * 2.0));
  gl_FragColor = vec4(clamp(c, 0.0, 1.0), 1.0);
}`;

const MODOS = { ninguno: 0, aces: 1, agx: 2, neutro: 3 } as const;

type GtaoInterno = GTAOPass & { _visibilityCache: THREE.Object3D[]; _overrideVisibility(): void };

/** ¿Este objeto debe quedar fuera de la oclusión ambiental? (lo transparente no ocluye) */
const fueraDelAO = (o: THREE.Object3D): boolean => {
  if ((o as THREE.Sprite).isSprite || (o as THREE.Points).isPoints || (o as THREE.Line).isLine) return true;
  if (!(o as THREE.Mesh).isMesh) return false;
  if (o.userData.sinAO) return true;
  if (o.userData.conAO) return false;
  const mm = (o as THREE.Mesh).material;
  const m = (Array.isArray(mm) ? mm[0] : mm) as THREE.MeshPhysicalMaterial;
  return !!m && (m.transparent || (m.transmission ?? 0) > 0 || (m as unknown as THREE.ShadowMaterial).isShadowMaterial === true);
};

export const crearPost = (n: Nucleo) => {
  const { renderer, escena, camara } = n;
  const W = n.ancho;
  const H = n.alto;
  const escalaPx = Math.min(W, H) / 1080;
  const opRT = { type: THREE.HalfFloatType, depthBuffer: false };
  const rtEscena = new THREE.WebGLRenderTarget(W, H, {
    type: THREE.HalfFloatType,
    samples: n.Q.msaa,
    depthTexture: new THREE.DepthTexture(W, H, THREE.UnsignedIntType),
  });
  const rtAcum = new THREE.WebGLRenderTarget(W, H, opRT);
  const rtA = new THREE.WebGLRenderTarget(W, H, opRT);
  const rtB = new THREE.WebGLRenderTarget(W, H, opRT);

  const copia = quad({ t: { value: null }, peso: { value: 1 } }, FS_COPIA);
  const acum = quad({ t: { value: null }, peso: { value: 1 } }, FS_COPIA, {
    transparent: true,
    blending: THREE.CustomBlending,
    blendEquation: THREE.AddEquation,
    blendSrc: THREE.OneFactor,
    blendDst: THREE.OneFactor,
  });
  const dof = quad(
    {
      tColor: { value: null },
      tDepth: { value: null },
      res: { value: new THREE.Vector2(W, H) },
      cerca: { value: 0.05 },
      lejos: { value: 600 },
      foco: { value: 5 },
      apertura: { value: 0.25 },
      maxBlur: { value: 18 },
      paso: { value: 0.5 },
      escala: { value: escalaPx },
      mqFuerza: { value: 0 },
      mqFoco: { value: 0.5 },
      mqAncho: { value: 0.18 },
    },
    FS_DOF
  );
  const final = quad(
    {
      t: { value: null },
      res: { value: new THREE.Vector2(W, H) },
      exposicion: { value: 1 },
      modo: { value: 1 },
      grano: { value: 0.035 },
      semilla: { value: 0 },
      vineta: { value: 0.28 },
      aberracion: { value: 0.8 },
      contraste: { value: 1.04 },
      saturacion: { value: 1.04 },
      temperatura: { value: 0 },
      tSombras: { value: new THREE.Vector3() },
      tLuces: { value: new THREE.Vector3() },
    },
    FS_FINAL
  );

  // El GTAO siembra su textura de ruido con Math.random al construirse: con la
  // semilla fija, todas las pestañas del render pintan el mismo grano de AO.
  let gtao: GtaoInterno | null = null;
  if (n.Q.ao) {
    const original = Math.random;
    Math.random = azar(1234);
    try {
      gtao = new GTAOPass(escena, camara, W, H) as GtaoInterno;
    } finally {
      Math.random = original;
    }
    const g = gtao;
    g._overrideVisibility = () => {
      escena.traverse((o) => {
        if (o.visible && fueraDelAO(o)) {
          o.visible = false;
          g._visibilityCache.push(o);
        }
      });
    };
  }
  const bloom = new UnrealBloomPass(new THREE.Vector2(W, H), 0.35, 0.55, 1.0);

  const pase = (q: FullScreenQuad, destino: THREE.WebGLRenderTarget | null) => {
    renderer.setRenderTarget(destino);
    q.render(renderer);
  };
  const uni = (q: FullScreenQuad) => (q.material as THREE.ShaderMaterial).uniforms;

  const enVista = (v: THREE.Vector3) => -v.clone().applyMatrix4(camara.matrixWorldInverse).z;
  const distanciaFoco = (): number => {
    const f: FocoEntrada | THREE.Vector3 | null = n.P.dof.foco ?? n.cam.foco;
    if (f === null || f === undefined) return n.cam.mira ? enVista(n.cam.mira) : 6;
    if (typeof f === "number") return f;
    if (f instanceof THREE.Object3D) return enVista(f.getWorldPosition(new THREE.Vector3()));
    return enVista(vec(f));
  };

  const tinte = (c: string | null, k: number): THREE.Vector3 => {
    if (!c) return new THREE.Vector3();
    const k2 = color(c);
    const l = 0.2126 * k2.r + 0.7152 * k2.g + 0.0722 * k2.b;
    return new THREE.Vector3((k2.r - l) * k, (k2.g - l) * k, (k2.b - l) * k);
  };

  /**
   * Dibuja el fotograma `t`. `pintarEn(t)` deja la escena (objetos, cámara,
   * ajustes de post y capa 2D) en el instante que se le pide.
   */
  const dibujar = (t: number, pintarEn: (t: number) => void) => {
    const N = n.Q.subfotogramas ? Math.max(1, Math.round(n.P.movimiento.muestras)) : 1;
    const obt = n.P.movimiento.obturador;
    const offs: number[] = [];
    for (let i = 0; i < N; i++) offs.push(N === 1 ? 0 : (((i + 0.5) / N - 0.5) * obt) / n.fps);
    offs.sort((a, b) => Math.abs(b) - Math.abs(a));
    renderer.autoClear = true;
    for (let i = 0; i < N; i++) {
      pintarEn(t + offs[i]);
      renderer.shadowMap.needsUpdate = true;
      renderer.setRenderTarget(rtEscena);
      renderer.clear();
      renderer.render(escena, camara);
      if (N > 1) {
        if (i === 0) {
          uni(copia).t.value = rtEscena.texture;
          uni(copia).peso.value = 1 / N;
          pase(copia, rtAcum);
        } else {
          uni(acum).t.value = rtEscena.texture;
          uni(acum).peso.value = 1 / N;
          renderer.setRenderTarget(rtAcum);
          renderer.autoClear = false;
          acum.render(renderer);
          renderer.autoClear = true;
        }
      }
    }
    // Con subfotogramas ninguno cae justo en t: la escena se deja en t para el
    // AO, el foco y la capa 2D (rótulos que siguen a piezas).
    if (N > 1) pintarEn(t);
    const P = n.P;
    let src = N > 1 ? rtAcum : rtEscena;
    const libre = () => (src === rtA ? rtB : rtA);

    if (gtao && P.ao.fuerza > 0) {
      gtao.updateGtaoMaterial({ radius: P.ao.radio, thickness: P.ao.grosor, distanceExponent: 1, scale: 1 });
      gtao.blendIntensity = P.ao.fuerza;
      const dst = libre();
      // Con overrideMaterial, three pintaría el fondo-textura en el búfer del AO
      // como un plano negro: se quita solo durante este pase.
      const fondo = escena.background;
      escena.background = null;
      gtao.render(renderer, dst, src, 0, false);
      escena.background = fondo;
      src = dst;
    }

    const ap = n.cam.apertura ?? P.dof.apertura;
    const mq = P.maqueta.fuerza;
    if ((ap > 0 || mq > 0) && P.dof.max > 0) {
      const u = uni(dof);
      u.tColor.value = src.texture;
      u.tDepth.value = rtEscena.depthTexture;
      u.cerca.value = camara.near;
      u.lejos.value = camara.far;
      u.foco.value = distanciaFoco();
      u.apertura.value = ap;
      u.maxBlur.value = P.dof.max;
      u.paso.value = n.Q.pasoDof;
      u.mqFuerza.value = mq;
      u.mqFoco.value = P.maqueta.foco;
      u.mqAncho.value = P.maqueta.ancho;
      const dst = libre();
      pase(dof, dst);
      src = dst;
    }

    if (P.bloom.fuerza > 0) {
      // El resplandor se suma ENCIMA de su entrada: no puede ser el destino con MSAA.
      if (src === rtEscena) {
        uni(copia).t.value = src.texture;
        uni(copia).peso.value = 1;
        pase(copia, rtA);
        src = rtA;
      }
      bloom.strength = P.bloom.fuerza;
      bloom.radius = P.bloom.radio;
      bloom.threshold = P.bloom.umbral;
      bloom.render(renderer, rtB, src, 0, false);
    }

    const f = uni(final);
    const G = P.grado;
    f.t.value = src.texture;
    f.exposicion.value = P.exposicion;
    f.modo.value = MODOS[P.tonemap] ?? 1;
    f.grano.value = P.grano;
    f.semilla.value = Math.round(t * n.fps) % 997;
    f.vineta.value = P.vineta;
    f.aberracion.value = P.aberracion;
    f.contraste.value = G.contraste;
    f.saturacion.value = G.saturacion;
    f.temperatura.value = G.temperatura;
    f.tSombras.value = tinte(G.sombras, G.mezcla);
    f.tLuces.value = tinte(G.luces, G.mezcla);
    pase(final, null);
  };

  const liberar = () => {
    [rtEscena, rtAcum, rtA, rtB].forEach((r) => r.dispose());
    [copia, acum, dof, final].forEach((q) => {
      (q.material as THREE.Material).dispose();
      q.dispose();
    });
    gtao?.dispose();
    bloom.dispose();
  };

  return { dibujar, liberar };
};

/** El mando del postproceso que recibe la escena (`ctx.post`). Cambia los ajustes SOLO de este fotograma. */
export const mandoPost = (n: Nucleo) => {
  const mando = {
    /** p. ej. `ctx.post.ajustar({ maqueta: { fuerza: 0.8 }, bloom: { fuerza: 0.6 } })` dentro de `pintar` */
    ajustar(op: ParcialPost) {
      n.P = fusionarPost(n.P, op);
      return mando;
    },
    get valores() {
      return n.P;
    },
    /** foco a mano: un objeto, un punto o una distancia; `null` = lo que mira la cámara */
    foco(f: FocoEntrada | null) {
      n.P.dof.foco = f;
      return mando;
    },
    apertura(a: number) {
      n.P.dof.apertura = a;
      n.cam.apertura = a;
      return mando;
    },
  };
  return mando;
};
