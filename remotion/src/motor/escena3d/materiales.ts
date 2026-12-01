/**
 * MATERIALES con nombre de oficio (metal, cerámica, vidrio, cartón…) y dos
 * retoques de shader que separan un 3D «de estudio» de uno «de juguete»:
 *
 *   · `brilloBorde`: los bordes brillan (fresnel). Sin él, el agua, el vidrio y
 *     las burbujas salen NEGROS sobre un fondo oscuro.
 *   · `revelar`: el material aparece barrido por una línea de luz (se imprime,
 *     se escanea, se dibuja).
 *
 * `extra` son propiedades de three.js tal cual (`{ roughness: 0.2, map }`).
 */
import * as THREE from "three";
import { color, hdr, mezclaBlanco } from "./nucleo";
import type { ColorEntrada } from "./nucleo";
import { limitar } from "./tiempo";

type ExtraFisico = THREE.MeshPhysicalMaterialParameters;
type ExtraEstandar = THREE.MeshStandardMaterialParameters;

const fisico = (base: ExtraFisico, extra: ExtraFisico = {}) => new THREE.MeshPhysicalMaterial({ ...base, ...extra });
const estandar = (base: ExtraEstandar, extra: ExtraEstandar = {}) => new THREE.MeshStandardMaterial({ ...base, ...extra });

export const mat = {
  plastico: (c: ColorEntrada = "#e8e8e8", x?: ExtraFisico) =>
    fisico({ color: color(c), roughness: 0.38, clearcoat: 0.35, clearcoatRoughness: 0.4 }, x),
  brillante: (c: ColorEntrada = "#e8e8e8", x?: ExtraFisico) =>
    fisico({ color: color(c), roughness: 0.18, clearcoat: 1, clearcoatRoughness: 0.08 }, x),
  metal: (c: ColorEntrada = "#c9ccd1", x?: ExtraEstandar) => estandar({ color: color(c), metalness: 1, roughness: 0.28 }, x),
  /** metal cepillado: brillo estirado en una dirección (anisotropía) */
  cepillado: (c: ColorEntrada = "#c3c6cc", x?: ExtraFisico) =>
    fisico({ color: color(c), metalness: 1, roughness: 0.42, anisotropy: 0.85 }, x),
  ceramica: (c: ColorEntrada = "#f4f1ea", x?: ExtraFisico) =>
    fisico({ color: color(c), roughness: 0.32, clearcoat: 0.9, clearcoatRoughness: 0.12 }, x),
  /**
   * Vidrio con transmisión real (refracta lo de detrás). NO escribe profundidad:
   * si la escribiera, la profundidad de campo tomaría todo lo que se ve a través
   * de un cristal por el cristal mismo y lo desenfocaría (una barandilla de
   * vidrio delante de la gente emborronaba el plano entero). Para un bloque de
   * vidrio macizo que tenga que tapar lo de detrás: `{ depthWrite: true }`.
   */
  vidrio: (c: ColorEntrada = "#dfefff", x?: ExtraFisico) =>
    fisico({ color: color(c), roughness: 0.03, metalness: 0, transmission: 1, thickness: 0.4, ior: 1.45, envMapIntensity: 1.4, clearcoat: 1, specularIntensity: 1, depthWrite: false }, x),
  hielo: (c: ColorEntrada = "#eaf6ff", x?: ExtraFisico) =>
    fisico({ color: color(c), roughness: 0.12, transmission: 1, thickness: 0.8, ior: 1.31, envMapIntensity: 1.2, clearcoat: 1, clearcoatRoughness: 0.05, attenuationColor: color("#cfe9ff"), attenuationDistance: 2 }, x),
  agua: (c: ColorEntrada = "#ffffff", x?: ExtraFisico) =>
    fisico({ color: color(c), roughness: 0.0, transmission: 1, thickness: 0.15, ior: 1.33, envMapIntensity: 1.8, clearcoat: 1 }, x),
  arcilla: (c: ColorEntrada = "#f2b8a0", x?: ExtraEstandar) => estandar({ color: color(c), roughness: 0.86, metalness: 0 }, x),
  papel: (c: ColorEntrada = "#f7f3ea", x?: ExtraEstandar) => estandar({ color: color(c), roughness: 0.95, metalness: 0, side: THREE.DoubleSide }, x),
  mate: (c: ColorEntrada = "#cccccc", x?: ExtraEstandar) => estandar({ color: color(c), roughness: 0.7, metalness: 0 }, x),
  carton: (c: ColorEntrada = "#c89a63", x?: ExtraEstandar) => estandar({ color: color(c), roughness: 0.92, metalness: 0 }, x),
  goma: (c: ColorEntrada = "#222222", x?: ExtraEstandar) => estandar({ color: color(c), roughness: 0.9, metalness: 0 }, x),
  liquido: (c: ColorEntrada = "#3b1f12", x?: ExtraFisico) => fisico({ color: color(c), roughness: 0.12, clearcoat: 1 }, x),
  /** tela con brillo de borde (sheen) */
  terciopelo: (c: ColorEntrada = "#7d2433", x?: ExtraFisico) =>
    fisico({ color: color(c), roughness: 0.85, sheen: 1, sheenRoughness: 0.5, sheenColor: mezclaBlanco(c, 0.4) }, x),
  /** se ilumina solo: pantallas, ventanas, neones. Intensidad > 1 → brilla con el resplandor */
  emisivo: (c: ColorEntrada = "#ffd27a", intensidad = 2, x?: ExtraEstandar) =>
    estandar({ color: "#000000", emissive: color(c), emissiveIntensity: intensidad }, x),
  /** luz pura en HDR, sin sombreado: lo más barato para bombillas y tubos */
  luz: (c: ColorEntrada = "#ffd27a", intensidad = 4, x?: THREE.MeshBasicMaterialParameters) =>
    new THREE.MeshBasicMaterial({ color: hdr(c, intensidad), ...x }),
  /** color plano sin luz */
  plano: (c: ColorEntrada = "#ffffff", x?: THREE.MeshBasicMaterialParameters) => new THREE.MeshBasicMaterial({ color: color(c), ...x }),
};

type ConShader = THREE.Material & { onBeforeCompile: THREE.Material["onBeforeCompile"] };

/**
 * Bordes que brillan (fresnel). Imprescindible para que el agua, las gotas, las
 * burbujas y el vidrio se lean sobre un fondo oscuro. Devuelve los uniforms.
 */
export const brilloBorde = (m: THREE.Material, op: { color?: ColorEntrada; fuerza?: number; potencia?: number } = {}) => {
  const U = { uBordeC: { value: hdr(op.color ?? "#ffffff", op.fuerza ?? 1.5) }, uBordeP: { value: op.potencia ?? 3 } };
  const previo = (m as ConShader).onBeforeCompile.bind(m);
  const clavePrevia = m.customProgramCacheKey();
  m.onBeforeCompile = (sh, r) => {
    previo(sh, r);
    Object.assign(sh.uniforms, U);
    sh.fragmentShader =
      "uniform vec3 uBordeC; uniform float uBordeP;\n" +
      sh.fragmentShader.replace(
        "#include <emissivemap_fragment>",
        "#include <emissivemap_fragment>\n { float frs = pow(1.0 - abs(dot(normalize(normal), normalize(vViewPosition))), uBordeP); totalEmissiveRadiance += uBordeC * frs; }"
      );
  };
  m.customProgramCacheKey = () => clavePrevia + "|borde";
  m.needsUpdate = true;
  return U;
};

/**
 * El material aparece barrido por una línea de luz a lo largo de su `map`
 * (eje `u` = horizontal, `v` = vertical). Devuelve `.p(0→1)`.
 */
export const revelar = (
  m: THREE.MeshStandardMaterial,
  op: { eje?: "u" | "v"; color?: ColorEntrada; fuerza?: number; ancho?: number; invertir?: boolean } = {}
) => {
  const U = {
    uRev: { value: 0 },
    uBordeColor: { value: hdr(op.color ?? "#ffd59a", 1) },
    uBorde: { value: op.fuerza ?? 6 },
    uAncho: { value: op.ancho ?? 0.012 },
  };
  const eje = (op.eje ?? "u") === "u" ? "x" : "y";
  const coord = op.invertir ? `(1.0 - vMapUv.${eje})` : `vMapUv.${eje}`;
  const previo = m.onBeforeCompile.bind(m);
  m.onBeforeCompile = (sh, r) => {
    previo(sh, r);
    Object.assign(sh.uniforms, U);
    sh.fragmentShader =
      "uniform float uRev; uniform vec3 uBordeColor; uniform float uBorde; uniform float uAncho;\n" +
      sh.fragmentShader
        .replace("#include <clipping_planes_fragment>", `#include <clipping_planes_fragment>\n if (${coord} > uRev + 0.0001) discard;`)
        .replace(
          "#include <emissivemap_fragment>",
          `#include <emissivemap_fragment>\n totalEmissiveRadiance += uBordeColor * uBorde * smoothstep(uRev - uAncho, uRev, ${coord}) * step(uRev, 0.9999);`
        );
  };
  m.customProgramCacheKey = () => "revelar-" + eje + (op.invertir ? "i" : "");
  m.needsUpdate = true;
  return {
    p(x: number) {
      U.uRev.value = limitar(x, 0, 1.001);
    },
    uniforms: U,
  };
};
