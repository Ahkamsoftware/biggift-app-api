/**
 * WebGL compositor: warps the zone artwork onto the product photo and shades
 * it with the photo's own light, so the print reads as part of the object.
 *
 *  - perspective: inverse homography from photo pixels to zone space
 *  - cylinder: arcsine wrap + edge darkening for mugs, bottles, caps
 *  - fabric: artwork follows the folds (luminance-gradient displacement)
 *  - shading: artwork multiplied by the photo's relative luminance, weave
 *    detail added back; finishes for print, embroidery, engrave, emboss
 */
import { Mat3, invert3, toColumnMajor } from './homography';

export type Surface = 'flat' | 'cylinder' | 'fabric';
export type PrintMethod = 'print' | 'embroidery' | 'engrave' | 'emboss';

export interface RenderParams {
  /** Unit square → photo pixels (processing-canvas space) */
  squareToPhoto: Mat3;
  surface: Surface;
  curvature: number;
  method: PrintMethod;
  /** Median linear luminance of the surface under the zone */
  lumRef: number;
}

const VERT = `
attribute vec2 aPos;
varying vec2 vUv;
void main() {
  vUv = vec2(aPos.x * 0.5 + 0.5, 0.5 - aPos.y * 0.5);
  gl_Position = vec4(aPos, 0.0, 1.0);
}`;

const FRAG = `
precision highp float;
varying vec2 vUv;
uniform sampler2D uBase;
uniform sampler2D uArt;
uniform vec2 uImg;
uniform vec2 uArtPx;
uniform mat3 uHinv;
uniform int uSurface;
uniform int uMethod;
uniform float uCurv;
uniform float uLumRef;
uniform float uHasArt;

float lum(vec3 c) { return dot(c, vec3(0.2126, 0.7152, 0.0722)); }
vec3 toLin(vec3 c) { return pow(max(c, 0.0), vec3(2.2)); }
vec3 toSrgb(vec3 c) { return pow(clamp(c, 0.0, 1.0), vec3(1.0 / 2.2)); }
float L(vec2 uv) { return lum(toLin(texture2D(uBase, uv).rgb)); }

void main() {
  vec4 base = texture2D(uBase, vUv);
  if (uHasArt < 0.5) { gl_FragColor = base; return; }
  vec3 baseLin = toLin(base.rgb);
  vec2 px = 1.0 / uImg;

  // Low-frequency luminance gradient (folds, not weave): drives displacement
  vec2 o1 = px * 7.0;
  vec2 o2 = px * 14.0;
  float gx = (L(vUv + vec2(o1.x, 0.0)) - L(vUv - vec2(o1.x, 0.0))) * 0.5
           + (L(vUv + vec2(o2.x, 0.0)) - L(vUv - vec2(o2.x, 0.0))) * 0.5;
  float gy = (L(vUv + vec2(0.0, o1.y)) - L(vUv - vec2(0.0, o1.y))) * 0.5
           + (L(vUv + vec2(0.0, o2.y)) - L(vUv - vec2(0.0, o2.y))) * 0.5;

  vec3 hq = uHinv * vec3(vUv * uImg, 1.0);
  vec2 uv = hq.xy / hq.z;

  float wrapShade = 1.0;
  if (uSurface == 1) {
    float A = max(uCurv, 0.05) * 1.35;
    float x = clamp((uv.x - 0.5) * 2.0, -1.0, 1.0);
    float th = asin(clamp(x * sin(A), -0.999, 0.999));
    uv.x = th / (2.0 * A) + 0.5;
    wrapShade = mix(1.0, 0.55 + 0.45 * cos(th), 0.6);
  }
  float disp = uSurface == 2 ? 0.026 : (uSurface == 1 ? 0.01 : 0.004);
  uv += vec2(gx, gy) * disp / max(uLumRef, 0.08);

  if (uv.x < 0.0 || uv.y < 0.0 || uv.x > 1.0 || uv.y > 1.0) { gl_FragColor = base; return; }
  vec4 art = texture2D(uArt, uv);
  float a = art.a;
  if (a < 0.002) { gl_FragColor = base; return; }

  // Relative light on the surface (1 = average lit surface), from a slightly
  // blurred sample so fabric noise does not speckle the ink
  float lb = (lum(baseLin) * 2.0 + L(vUv + vec2(px.x * 2.0, 0.0)) + L(vUv - vec2(px.x * 2.0, 0.0)) +
              L(vUv + vec2(0.0, px.y * 2.0)) + L(vUv - vec2(0.0, px.y * 2.0))) / 6.0;
  float s = clamp(lb / max(uLumRef, 0.02), 0.15, 2.0);
  s = pow(s, mix(0.45, 1.0, clamp(uLumRef * 2.5, 0.0, 1.0)));
  // Weave / grain: high-frequency luminance detail of the photo
  float blur = (L(vUv + vec2(px.x * 3.0, 0.0)) + L(vUv - vec2(px.x * 3.0, 0.0)) +
                L(vUv + vec2(0.0, px.y * 3.0)) + L(vUv - vec2(0.0, px.y * 3.0))) * 0.25;
  float grain = clamp((lum(baseLin) - blur) / max(uLumRef, 0.05), -0.22, 0.22);

  vec2 d = 1.5 / uArtPx;
  vec2 ga = vec2(texture2D(uArt, uv + vec2(d.x, 0.0)).a - texture2D(uArt, uv - vec2(d.x, 0.0)).a,
                 texture2D(uArt, uv + vec2(0.0, d.y)).a - texture2D(uArt, uv - vec2(0.0, d.y)).a);
  float bevel = dot(ga, normalize(vec2(-0.6, -0.8)));

  vec3 artLin = toLin(art.rgb);
  vec3 col;
  float alpha = a;
  if (uMethod == 1) {
    // Embroidery: diagonal satin threads, raised edges, slight sheen
    float t = sin((uv.x * uArtPx.x * 0.8 + uv.y * uArtPx.y * 0.8));
    float thread = 0.82 + 0.18 * t;
    col = artLin * thread * min(s, 1.15) * (1.0 + bevel * 0.9) + vec3(0.03) * max(t, 0.0);
  } else if (uMethod == 2) {
    // Engrave: laser-marked. Dark/anodised surfaces mark light, light ones mark dark
    vec3 mark = uLumRef < 0.18 ? mix(baseLin, vec3(0.42, 0.42, 0.43), 0.85) : baseLin * 0.42 + vec3(0.015);
    col = mark - vec3(bevel * 0.06);
    // Only the inked (non-white) parts of the artwork are marked
    alpha = smoothstep(0.1, 0.6, a) * clamp(1.15 - lum(artLin) * 1.3, 0.0, 1.0);
  } else if (uMethod == 3) {
    // Emboss / deboss: same material, relief only
    col = baseLin * (0.9 + bevel * 1.6);
    alpha = smoothstep(0.05, 0.5, a) * clamp(1.15 - lum(artLin) * 1.3, 0.0, 1.0);
  } else {
    // Ink print: takes the surface light, lets the weave show through
    col = artLin * min(s, 1.0) + vec3(max(s - 1.0, 0.0) * 0.25);
    col *= 1.0 + grain * (uSurface == 2 ? 0.6 : 0.25);
    alpha = a * (uSurface == 2 ? 0.93 : 0.97);
  }
  col *= wrapShade;
  gl_FragColor = vec4(toSrgb(mix(baseLin, col, alpha)), 1.0);
}`;

export class MockupGL {
  private gl: WebGLRenderingContext;
  private prog: WebGLProgram;
  private baseTex: WebGLTexture;
  private artTex: WebGLTexture;
  private u: Record<string, WebGLUniformLocation | null> = {};
  private imgW = 1;
  private imgH = 1;
  private artW = 1;
  private artH = 1;

  static create(canvas: HTMLCanvasElement): MockupGL | null {
    try {
      const gl = canvas.getContext('webgl', { preserveDrawingBuffer: true, premultipliedAlpha: false, antialias: true });
      return gl ? new MockupGL(gl) : null;
    } catch {
      return null;
    }
  }

  private constructor(gl: WebGLRenderingContext) {
    this.gl = gl;
    const sh = (type: number, src: string) => {
      const s = gl.createShader(type)!;
      gl.shaderSource(s, src);
      gl.compileShader(s);
      if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) throw new Error(gl.getShaderInfoLog(s) || 'shader');
      return s;
    };
    const prog = gl.createProgram()!;
    gl.attachShader(prog, sh(gl.VERTEX_SHADER, VERT));
    gl.attachShader(prog, sh(gl.FRAGMENT_SHADER, FRAG));
    gl.linkProgram(prog);
    if (!gl.getProgramParameter(prog, gl.LINK_STATUS)) throw new Error(gl.getProgramInfoLog(prog) || 'link');
    this.prog = prog;
    gl.useProgram(prog);

    const buf = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, buf);
    gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]), gl.STATIC_DRAW);
    const loc = gl.getAttribLocation(prog, 'aPos');
    gl.enableVertexAttribArray(loc);
    gl.vertexAttribPointer(loc, 2, gl.FLOAT, false, 0, 0);

    for (const n of ['uBase', 'uArt', 'uImg', 'uArtPx', 'uHinv', 'uSurface', 'uMethod', 'uCurv', 'uLumRef', 'uHasArt']) {
      this.u[n] = gl.getUniformLocation(prog, n);
    }
    this.baseTex = this.makeTex();
    this.artTex = this.makeTex();
    gl.uniform1i(this.u.uBase, 0);
    gl.uniform1i(this.u.uArt, 1);
  }

  private makeTex() {
    const gl = this.gl;
    const t = gl.createTexture()!;
    gl.bindTexture(gl.TEXTURE_2D, t);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);
    return t;
  }

  setBase(src: HTMLCanvasElement) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.baseTex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    this.imgW = src.width;
    this.imgH = src.height;
    const c = gl.canvas as HTMLCanvasElement;
    if (c.width !== src.width || c.height !== src.height) {
      c.width = src.width;
      c.height = src.height;
    }
  }

  setArt(src: HTMLCanvasElement) {
    const gl = this.gl;
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.artTex);
    gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, src);
    this.artW = src.width;
    this.artH = src.height;
  }

  render(p: RenderParams | null) {
    const gl = this.gl;
    gl.viewport(0, 0, gl.drawingBufferWidth, gl.drawingBufferHeight);
    gl.useProgram(this.prog);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.baseTex);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.artTex);
    gl.uniform2f(this.u.uImg, this.imgW, this.imgH);
    gl.uniform2f(this.u.uArtPx, this.artW, this.artH);
    gl.uniform1f(this.u.uHasArt, p ? 1 : 0);
    if (p) {
      gl.uniformMatrix3fv(this.u.uHinv, false, toColumnMajor(invert3(p.squareToPhoto)));
      gl.uniform1i(this.u.uSurface, p.surface === 'cylinder' ? 1 : p.surface === 'fabric' ? 2 : 0);
      gl.uniform1i(this.u.uMethod, { print: 0, embroidery: 1, engrave: 2, emboss: 3 }[p.method] ?? 0);
      gl.uniform1f(this.u.uCurv, p.curvature);
      gl.uniform1f(this.u.uLumRef, p.lumRef);
    }
    gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
  }
}
