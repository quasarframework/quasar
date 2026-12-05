import { NamedColor } from "../api/color";

export interface colorsRgba {
  r: number;
  g: number;
  b: number;
  a?: number;
}

export interface colorsHsva {
  h: number;
  v: number;
  s: number;
  a?: number;
}

export namespace colors {
  function rgbToHex(rgb: colorsRgba): string;
  function hexToRgb(hex: string): colorsRgba;
  function hsvToRgb(hsv: colorsHsva): colorsRgba;
  function rgbToHsv(rgb: colorsRgba): colorsHsva;
  function textToRgb(color: string): colorsRgba;
  function rgbToText(rgb: colorsRgba): string;
  function lighten(color: string, percent: number): string;
  function luminosity(color: string | colorsRgba): number;
  function brightness(color: string | colorsRgba): number;
  function blend(
    foregroundColor: string,
    backgroundColor: string | colorsRgba
  ): string;
  function blend(
    foregroundColor: colorsRgba,
    backgroundColor: string | colorsRgba
  ): colorsRgba;
  function blend(
    foregroundColor: string | colorsRgba,
    backgroundColor: string | colorsRgba
  ): string | colorsRgba;
  function changeAlpha(color: string, offset: number): string;
  function getPaletteColor(colorName: NamedColor): string;
}
