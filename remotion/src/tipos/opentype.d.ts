/**
 * Lo poco que el motor 3D usa de opentype.js (que no trae tipos propios): leer
 * un OTF/TTF desde bytes y recorrer los contornos de sus glifos.
 */
declare module "opentype.js" {
  export interface ComandoTrazo {
    type: "M" | "L" | "Q" | "C" | "Z";
    x?: number;
    y?: number;
    x1?: number;
    y1?: number;
    x2?: number;
    y2?: number;
  }
  export interface Glifo {
    advanceWidth?: number;
    xMin?: number;
    xMax?: number;
    path: { commands: ComandoTrazo[] };
  }
  export interface FuenteOpentype {
    unitsPerEm: number;
    ascender: number;
    descender: number;
    outlinesFormat: "truetype" | "cff";
    tables: {
      head: { xMin: number; xMax: number; yMin: number; yMax: number };
      post: { underlinePosition: number; underlineThickness: number };
    };
    charToGlyph(c: string): Glifo;
    hasChar(c: string): boolean;
  }
  export function parse(buffer: ArrayBuffer): FuenteOpentype;
}
