import { useEffect, useRef } from 'react';

interface InteractiveFluidCanvasProps {
  /** 'hero' = full intensity Fluid Cursor neon simulation; 'ambient' = softer section scale */
  variant?: 'hero' | 'ambient';
  /** Accepted for caller compatibility; canvas fills viewport cleanly behind content */
  global?: boolean;
  /** Accepted for caller compatibility; interactive fluid remains smooth */
  reducedMotion?: boolean;
  className?: string;
}

interface FluidPointer {
  id: number;
  texcoordX: number;
  texcoordY: number;
  prevTexcoordX: number;
  prevTexcoordY: number;
  deltaX: number;
  deltaY: number;
  moved: boolean;
  color: [number, number, number];
  hue: number;
}

interface FBO {
  texture: WebGLTexture;
  fbo: WebGLFramebuffer;
  width: number;
  height: number;
  texelSizeX: number;
  texelSizeY: number;
  attach: (id: number) => number;
}

interface DoubleFBO {
  width: number;
  height: number;
  texelSizeX: number;
  texelSizeY: number;
  read: FBO;
  write: FBO;
  swap: () => void;
}

function hsvToRgb(h: number, s: number, v: number): [number, number, number] {
  const i = Math.floor(h * 6);
  const f = h * 6 - i;
  const p = v * (1 - s);
  const q = v * (1 - f * s);
  const t = v * (1 - (1 - f) * s);
  switch (i % 6) {
    case 0:
      return [v, t, p];
    case 1:
      return [q, v, p];
    case 2:
      return [p, v, t];
    case 3:
      return [p, q, v];
    case 4:
      return [t, p, v];
    default:
      return [v, p, q];
  }
}

function generateVividColor(hueOverride?: number): [number, number, number] {
  const h = hueOverride !== undefined ? ((hueOverride % 1) + 1) % 1 : Math.random();
  const [r, g, b] = hsvToRgb(h, 1.0, 1.0);
  // Velvety digitalroar.ae jewel-tone luminance (deep emerald, violet, magenta, gold) over #000000
  return [r * 0.135, g * 0.135, b * 0.135];
}

/**
 * Real-Time GPU WebGL Navier-Stokes Fluid Cursor Engine (WebGL2 RGBA16F + WebGL1 Half-Float):
 * - Incompressible velocity advection + curl vorticity confinement + Jacobi pressure projection
 * - Produces curling neon rainbow tendrils (orange -> gold -> lime -> cyan -> blue -> magenta -> violet)
 *   with glossy 3D rim shading directly following mouse/touch gestures, fading smoothly to pure #000000.
 */
function initNavierStokesFluid(
  canvas: HTMLCanvasElement,
  variant: 'hero' | 'ambient',
  onFallback: () => void,
): (() => void) | null {
  const params: WebGLContextAttributes = {
    alpha: false,
    depth: false,
    stencil: false,
    antialias: false,
    preserveDrawingBuffer: false,
    powerPreference: 'high-performance',
  };

  let gl = canvas.getContext('webgl2', params) as WebGL2RenderingContext | WebGLRenderingContext | null;
  const isWebGL2 = Boolean(gl && typeof WebGL2RenderingContext !== 'undefined' && gl instanceof WebGL2RenderingContext);
  if (!gl) {
    gl = (canvas.getContext('webgl', params) ||
      canvas.getContext('experimental-webgl', params)) as WebGLRenderingContext | null;
  }
  if (!gl) return null;

  const glCtx = gl;

  let halfFloatTexType: number;
  let supportLinearFiltering = false;

  if (isWebGL2) {
    const gl2 = glCtx as WebGL2RenderingContext;
    gl2.getExtension('EXT_color_buffer_float');
    gl2.getExtension('EXT_color_buffer_half_float');
    supportLinearFiltering = Boolean(
      gl2.getExtension('OES_texture_float_linear') || gl2.getExtension('OES_texture_half_float_linear'),
    );
    halfFloatTexType = gl2.HALF_FLOAT;
  } else {
    const halfFloatExt = glCtx.getExtension('OES_texture_half_float');
    glCtx.getExtension('EXT_color_buffer_half_float');
    supportLinearFiltering = Boolean(glCtx.getExtension('OES_texture_half_float_linear'));
    if (!halfFloatExt) return null;
    halfFloatTexType = halfFloatExt.HALF_FLOAT_OES;
  }

  const getSupportedFormat = (
    internalFormat: number,
    format: number,
    type: number,
  ): { internalFormat: number; format: number } | null => {
    const tex = glCtx.createTexture();
    if (!tex) return null;
    glCtx.bindTexture(glCtx.TEXTURE_2D, tex);
    glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_MIN_FILTER, glCtx.NEAREST);
    glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_MAG_FILTER, glCtx.NEAREST);
    glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_WRAP_S, glCtx.CLAMP_TO_EDGE);
    glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_WRAP_T, glCtx.CLAMP_TO_EDGE);
    glCtx.texImage2D(glCtx.TEXTURE_2D, 0, internalFormat, 4, 4, 0, format, type, null);

    const fbo = glCtx.createFramebuffer();
    if (!fbo) {
      glCtx.deleteTexture(tex);
      return null;
    }
    glCtx.bindFramebuffer(glCtx.FRAMEBUFFER, fbo);
    glCtx.framebufferTexture2D(glCtx.FRAMEBUFFER, glCtx.COLOR_ATTACHMENT0, glCtx.TEXTURE_2D, tex, 0);
    const status = glCtx.checkFramebufferStatus(glCtx.FRAMEBUFFER);
    glCtx.bindFramebuffer(glCtx.FRAMEBUFFER, null);
    glCtx.deleteFramebuffer(fbo);
    glCtx.deleteTexture(tex);

    if (status === glCtx.FRAMEBUFFER_COMPLETE) {
      return { internalFormat, format };
    }
    return null;
  };

  let formatRGBA: { internalFormat: number; format: number } | null = null;
  let formatRG: { internalFormat: number; format: number } | null = null;
  let formatR: { internalFormat: number; format: number } | null = null;

  if (isWebGL2) {
    const gl2 = glCtx as WebGL2RenderingContext;
    formatRGBA =
      getSupportedFormat(gl2.RGBA16F, gl2.RGBA, halfFloatTexType) ||
      getSupportedFormat(gl2.RGBA32F, gl2.RGBA, gl2.FLOAT);
    formatRG =
      getSupportedFormat(gl2.RG16F, gl2.RG, halfFloatTexType) ||
      getSupportedFormat(gl2.RG32F, gl2.RG, gl2.FLOAT) ||
      formatRGBA;
    formatR =
      getSupportedFormat(gl2.R16F, gl2.RED, halfFloatTexType) ||
      getSupportedFormat(gl2.R32F, gl2.RED, gl2.FLOAT) ||
      formatRG;
  } else {
    formatRGBA = getSupportedFormat(glCtx.RGBA, glCtx.RGBA, halfFloatTexType);
    formatRG = formatRGBA;
    formatR = formatRGBA;
  }

  if (!formatRGBA || !formatRG || !formatR) return null;

  // Use FLOAT type if RGBA16F failed and fell back to RGBA32F
  let texType = halfFloatTexType;
  if (isWebGL2) {
    const gl2 = glCtx as WebGL2RenderingContext;
    if (formatRGBA.internalFormat === gl2.RGBA32F) {
      texType = gl2.FLOAT;
    }
  }

  const compileShader = (type: number, source: string, keywords?: string[]): WebGLShader | null => {
    const prefix = keywords && keywords.length ? keywords.map((k) => `#define ${k}\n`).join('') : '';
    const sh = glCtx.createShader(type);
    if (!sh) return null;
    glCtx.shaderSource(sh, prefix + source);
    glCtx.compileShader(sh);
    if (!glCtx.getShaderParameter(sh, glCtx.COMPILE_STATUS)) {
      glCtx.deleteShader(sh);
      return null;
    }
    return sh;
  };

  interface ShaderProg {
    program: WebGLProgram;
    uniforms: Record<string, WebGLUniformLocation | null>;
    bind: () => void;
  }

  const allPrograms: WebGLProgram[] = [];
  const allShaders: WebGLShader[] = [];

  const createProgram = (vertexSrc: string, fragmentSrc: string, keywords?: string[]): ShaderProg | null => {
    const vs = compileShader(glCtx.VERTEX_SHADER, vertexSrc);
    const fs = compileShader(glCtx.FRAGMENT_SHADER, fragmentSrc, keywords);
    if (!vs || !fs) {
      if (vs) glCtx.deleteShader(vs);
      if (fs) glCtx.deleteShader(fs);
      return null;
    }
    allShaders.push(vs, fs);
    const prog = glCtx.createProgram();
    if (!prog) return null;
    glCtx.attachShader(prog, vs);
    glCtx.attachShader(prog, fs);
    glCtx.bindAttribLocation(prog, 0, 'aPosition');
    glCtx.linkProgram(prog);
    if (!glCtx.getProgramParameter(prog, glCtx.LINK_STATUS)) {
      glCtx.deleteProgram(prog);
      return null;
    }
    allPrograms.push(prog);

    const uniforms: Record<string, WebGLUniformLocation | null> = {};
    const uniformCount = glCtx.getProgramParameter(prog, glCtx.ACTIVE_UNIFORMS) as number;
    for (let i = 0; i < uniformCount; i++) {
      const info = glCtx.getActiveUniform(prog, i);
      if (info) {
        uniforms[info.name] = glCtx.getUniformLocation(prog, info.name);
      }
    }
    return {
      program: prog,
      uniforms,
      bind: () => glCtx.useProgram(prog),
    };
  };

  const baseVertexShader = `
    precision highp float;
    attribute vec2 aPosition;
    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform vec2 texelSize;
    void main () {
      vUv = aPosition * 0.5 + 0.5;
      vL = vUv - vec2(texelSize.x, 0.0);
      vR = vUv + vec2(texelSize.x, 0.0);
      vT = vUv + vec2(0.0, texelSize.y);
      vB = vUv - vec2(0.0, texelSize.y);
      gl_Position = vec4(aPosition, 0.0, 1.0);
    }
  `;

  const clearShaderSrc = `
    precision mediump float;
    precision mediump sampler2D;
    varying highp vec2 vUv;
    uniform sampler2D uTexture;
    uniform float value;
    void main () {
      gl_FragColor = value * texture2D(uTexture, vUv);
    }
  `;

  const displayShaderSrc = `
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform sampler2D uTexture;
    uniform vec2 texelSize;

    void main () {
      vec3 C = texture2D(uTexture, vUv).rgb;
      #ifdef SHADING
        vec3 L = texture2D(uTexture, vL).rgb;
        vec3 R = texture2D(uTexture, vR).rgb;
        vec3 T = texture2D(uTexture, vT).rgb;
        vec3 B = texture2D(uTexture, vB).rgb;
        float dx = length(R) - length(L);
        float dy = length(T) - length(B);

        vec3 n = normalize(vec3(dx, dy, length(texelSize)));
        vec3 l = vec3(0.0, 0.0, 1.0);
        float diffuse = clamp(dot(n, l) + 0.7, 0.7, 1.0);
        C.rgb *= diffuse;
      #endif
      // Preserve rich velvety color saturation on pure #000000 without white washout
      vec3 mapped = C / (vec3(1.0) + max(vec3(0.0), C - 0.52) * 0.9);
      gl_FragColor = vec4(clamp(mapped, 0.0, 0.92), 1.0);
    }
  `;

  const splatShaderSrc = `
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    uniform sampler2D uTarget;
    uniform float aspectRatio;
    uniform vec3 color;
    uniform vec2 point;
    uniform float radius;
    uniform float uIsDye;
    void main () {
      vec2 p = vUv - point.xy;
      p.x *= aspectRatio;
      vec3 splat = exp(-dot(p, p) / max(radius, 0.00001)) * color;
      vec3 base = texture2D(uTarget, vUv).xyz;
      if (uIsDye > 0.5) {
        float baseMax = max(base.r, max(base.g, base.b));
        vec3 ink = base + splat * max(vec3(0.08), vec3(0.76) - base * 0.94);
        vec3 hueBlend = mix(base, splat * 1.12 + base * 0.56, clamp(length(splat) * 2.0, 0.0, 0.88));
        vec3 outCol = mix(ink, hueBlend, smoothstep(0.28, 0.72, baseMax));
        gl_FragColor = vec4(clamp(outCol, 0.0, 0.88), 1.0);
      } else {
        gl_FragColor = vec4(base + splat, 1.0);
      }
    }
  `;

  const advectionShaderSrc = `
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    uniform sampler2D uVelocity;
    uniform sampler2D uSource;
    uniform vec2 texelSize;
    uniform vec2 dyeTexelSize;
    uniform float dt;
    uniform float dissipation;

    vec4 bilerp (sampler2D sam, vec2 uv, vec2 tsize) {
      vec2 st = uv / tsize - 0.5;
      vec2 iuv = floor(st);
      vec2 fuv = fract(st);
      vec4 a = texture2D(sam, (iuv + vec2(0.5, 0.5)) * tsize);
      vec4 b = texture2D(sam, (iuv + vec2(1.5, 0.5)) * tsize);
      vec4 c = texture2D(sam, (iuv + vec2(0.5, 1.5)) * tsize);
      vec4 d = texture2D(sam, (iuv + vec2(1.5, 1.5)) * tsize);
      return mix(mix(a, b, fuv.x), mix(c, d, fuv.x), fuv.y);
    }

    void main () {
      #ifdef MANUAL_FILTERING
        vec2 coord = vUv - dt * bilerp(uVelocity, vUv, texelSize).xy * texelSize;
        vec4 result = bilerp(uSource, coord, dyeTexelSize);
      #else
        vec2 coord = vUv - dt * texture2D(uVelocity, vUv).xy * texelSize;
        vec4 result = texture2D(uSource, coord);
      #endif
      float decay = 1.0 + dissipation * dt;
      gl_FragColor = result / decay;
    }
  `;

  const divergenceShaderSrc = `
    precision mediump float;
    precision mediump sampler2D;
    varying highp vec2 vUv;
    varying highp vec2 vL;
    varying highp vec2 vR;
    varying highp vec2 vT;
    varying highp vec2 vB;
    uniform sampler2D uVelocity;
    void main () {
      float L = texture2D(uVelocity, vL).x;
      float R = texture2D(uVelocity, vR).x;
      float T = texture2D(uVelocity, vT).y;
      float B = texture2D(uVelocity, vB).y;
      vec2 C = texture2D(uVelocity, vUv).xy;
      if (vL.x < 0.0) { L = -C.x; }
      if (vR.x > 1.0) { R = -C.x; }
      if (vT.y > 1.0) { T = -C.y; }
      if (vB.y < 0.0) { B = -C.y; }
      float div = 0.5 * (R - L + T - B);
      gl_FragColor = vec4(div, 0.0, 0.0, 1.0);
    }
  `;

  const curlShaderSrc = `
    precision mediump float;
    precision mediump sampler2D;
    varying highp vec2 vUv;
    varying highp vec2 vL;
    varying highp vec2 vR;
    varying highp vec2 vT;
    varying highp vec2 vB;
    uniform sampler2D uVelocity;
    void main () {
      float L = texture2D(uVelocity, vL).y;
      float R = texture2D(uVelocity, vR).y;
      float T = texture2D(uVelocity, vT).x;
      float B = texture2D(uVelocity, vB).x;
      float vorticity = R - L - T + B;
      gl_FragColor = vec4(0.5 * vorticity, 0.0, 0.0, 1.0);
    }
  `;

  const vorticityShaderSrc = `
    precision highp float;
    precision highp sampler2D;
    varying vec2 vUv;
    varying vec2 vL;
    varying vec2 vR;
    varying vec2 vT;
    varying vec2 vB;
    uniform sampler2D uVelocity;
    uniform sampler2D uCurl;
    uniform float curl;
    uniform float dt;
    void main () {
      float L = texture2D(uCurl, vL).x;
      float R = texture2D(uCurl, vR).x;
      float T = texture2D(uCurl, vT).x;
      float B = texture2D(uCurl, vB).x;
      float C = texture2D(uCurl, vUv).x;
      vec2 force = 0.5 * vec2(abs(T) - abs(B), abs(R) - abs(L));
      force /= length(force) + 0.0001;
      force *= curl * C;
      force.y *= -1.0;
      vec2 velocity = texture2D(uVelocity, vUv).xy;
      velocity += force * dt;
      velocity = min(max(velocity, -1000.0), 1000.0);
      gl_FragColor = vec4(velocity, 0.0, 1.0);
    }
  `;

  const pressureShaderSrc = `
    precision mediump float;
    precision mediump sampler2D;
    varying highp vec2 vUv;
    varying highp vec2 vL;
    varying highp vec2 vR;
    varying highp vec2 vT;
    varying highp vec2 vB;
    uniform sampler2D uPressure;
    uniform sampler2D uDivergence;
    void main () {
      float L = texture2D(uPressure, vL).x;
      float R = texture2D(uPressure, vR).x;
      float T = texture2D(uPressure, vT).x;
      float B = texture2D(uPressure, vB).x;
      float divergence = texture2D(uDivergence, vUv).x;
      float pressure = (L + R + B + T - divergence) * 0.25;
      gl_FragColor = vec4(pressure, 0.0, 0.0, 1.0);
    }
  `;

  const gradientSubtractShaderSrc = `
    precision mediump float;
    precision mediump sampler2D;
    varying highp vec2 vUv;
    varying highp vec2 vL;
    varying highp vec2 vR;
    varying highp vec2 vT;
    varying highp vec2 vB;
    uniform sampler2D uPressure;
    uniform sampler2D uVelocity;
    void main () {
      float L = texture2D(uPressure, vL).x;
      float R = texture2D(uPressure, vR).x;
      float T = texture2D(uPressure, vT).x;
      float B = texture2D(uPressure, vB).x;
      vec2 velocity = texture2D(uVelocity, vUv).xy;
      velocity.xy -= vec2(R - L, T - B);
      gl_FragColor = vec4(velocity, 0.0, 1.0);
    }
  `;

  const clearProg = createProgram(baseVertexShader, clearShaderSrc);
  const displayProg = createProgram(baseVertexShader, displayShaderSrc, ['SHADING']);
  const splatProg = createProgram(baseVertexShader, splatShaderSrc);
  const advectionProg = createProgram(
    baseVertexShader,
    advectionShaderSrc,
    supportLinearFiltering ? undefined : ['MANUAL_FILTERING'],
  );
  const divergenceProg = createProgram(baseVertexShader, divergenceShaderSrc);
  const curlProg = createProgram(baseVertexShader, curlShaderSrc);
  const vorticityProg = createProgram(baseVertexShader, vorticityShaderSrc);
  const pressureProg = createProgram(baseVertexShader, pressureShaderSrc);
  const gradientSubtractProg = createProgram(baseVertexShader, gradientSubtractShaderSrc);

  if (
    !clearProg ||
    !displayProg ||
    !splatProg ||
    !advectionProg ||
    !divergenceProg ||
    !curlProg ||
    !vorticityProg ||
    !pressureProg ||
    !gradientSubtractProg
  ) {
    allPrograms.forEach((p) => glCtx.deleteProgram(p));
    allShaders.forEach((s) => glCtx.deleteShader(s));
    return null;
  }

  const vbo = glCtx.createBuffer();
  const ebo = glCtx.createBuffer();
  glCtx.bindBuffer(glCtx.ARRAY_BUFFER, vbo);
  glCtx.bufferData(glCtx.ARRAY_BUFFER, new Float32Array([-1, -1, -1, 1, 1, 1, 1, -1]), glCtx.STATIC_DRAW);
  glCtx.bindBuffer(glCtx.ELEMENT_ARRAY_BUFFER, ebo);
  glCtx.bufferData(glCtx.ELEMENT_ARRAY_BUFFER, new Uint16Array([0, 1, 2, 0, 2, 3]), glCtx.STATIC_DRAW);
  glCtx.vertexAttribPointer(0, 2, glCtx.FLOAT, false, 0, 0);
  glCtx.enableVertexAttribArray(0);

  const createdTextures: WebGLTexture[] = [];
  const createdFBOs: WebGLFramebuffer[] = [];

  const blit = (target: FBO | null) => {
    if (target == null) {
      glCtx.viewport(0, 0, glCtx.drawingBufferWidth, glCtx.drawingBufferHeight);
      glCtx.bindFramebuffer(glCtx.FRAMEBUFFER, null);
    } else {
      glCtx.viewport(0, 0, target.width, target.height);
      glCtx.bindFramebuffer(glCtx.FRAMEBUFFER, target.fbo);
    }
    glCtx.drawElements(glCtx.TRIANGLES, 6, glCtx.UNSIGNED_SHORT, 0);
  };

  const createFBO = (
    w: number,
    h: number,
    internalFormat: number,
    format: number,
    type: number,
    param: number,
  ): FBO => {
    glCtx.activeTexture(glCtx.TEXTURE0);
    const texture = glCtx.createTexture()!;
    createdTextures.push(texture);
    glCtx.bindTexture(glCtx.TEXTURE_2D, texture);
    glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_MIN_FILTER, param);
    glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_MAG_FILTER, param);
    glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_WRAP_S, glCtx.CLAMP_TO_EDGE);
    glCtx.texParameteri(glCtx.TEXTURE_2D, glCtx.TEXTURE_WRAP_T, glCtx.CLAMP_TO_EDGE);
    glCtx.texImage2D(glCtx.TEXTURE_2D, 0, internalFormat, w, h, 0, format, type, null);

    const fbo = glCtx.createFramebuffer()!;
    createdFBOs.push(fbo);
    glCtx.bindFramebuffer(glCtx.FRAMEBUFFER, fbo);
    glCtx.framebufferTexture2D(glCtx.FRAMEBUFFER, glCtx.COLOR_ATTACHMENT0, glCtx.TEXTURE_2D, texture, 0);
    glCtx.viewport(0, 0, w, h);
    glCtx.clear(glCtx.COLOR_BUFFER_BIT);

    return {
      texture,
      fbo,
      width: w,
      height: h,
      texelSizeX: 1.0 / w,
      texelSizeY: 1.0 / h,
      attach: (id: number) => {
        glCtx.activeTexture(glCtx.TEXTURE0 + id);
        glCtx.bindTexture(glCtx.TEXTURE_2D, texture);
        return id;
      },
    };
  };

  const createDoubleFBO = (
    w: number,
    h: number,
    internalFormat: number,
    format: number,
    type: number,
    param: number,
  ): DoubleFBO => {
    let fbo1 = createFBO(w, h, internalFormat, format, type, param);
    let fbo2 = createFBO(w, h, internalFormat, format, type, param);
    return {
      width: w,
      height: h,
      texelSizeX: fbo1.texelSizeX,
      texelSizeY: fbo1.texelSizeY,
      get read() {
        return fbo1;
      },
      set read(v: FBO) {
        fbo1 = v;
      },
      get write() {
        return fbo2;
      },
      set write(v: FBO) {
        fbo2 = v;
      },
      swap() {
        const temp = fbo1;
        fbo1 = fbo2;
        fbo2 = temp;
      },
    };
  };

  const getResolution = (resolution: number) => {
    let aspectRatio = glCtx.drawingBufferWidth / Math.max(1, glCtx.drawingBufferHeight);
    if (aspectRatio < 1) aspectRatio = 1.0 / aspectRatio;
    const min = Math.round(resolution);
    const max = Math.round(resolution * aspectRatio);
    return glCtx.drawingBufferWidth > glCtx.drawingBufferHeight
      ? { width: max, height: min }
      : { width: min, height: max };
  };

  const isCompact = window.innerWidth < 768;
  const simResTarget = isCompact ? 96 : 128;
  const dyeResTarget = isCompact ? 512 : 768;
  const filtering = supportLinearFiltering ? glCtx.LINEAR : glCtx.NEAREST;

  const resizeCanvas = () => {
    const rect = canvas.getBoundingClientRect();
    const cssW = Math.max(1, Math.floor(rect.width || window.innerWidth));
    const cssH = Math.max(1, Math.floor(rect.height || window.innerHeight));
    const dpr = Math.min(window.devicePixelRatio || 1, isCompact ? 1.25 : 1.5);
    const w = Math.floor(cssW * dpr);
    const h = Math.floor(cssH * dpr);
    if (canvas.width !== w || canvas.height !== h) {
      canvas.width = w;
      canvas.height = h;
      return true;
    }
    return false;
  };
  resizeCanvas();

  let simRes = getResolution(simResTarget);
  let dyeRes = getResolution(dyeResTarget);

  let dye = createDoubleFBO(
    dyeRes.width,
    dyeRes.height,
    formatRGBA.internalFormat,
    formatRGBA.format,
    texType,
    filtering,
  );
  let velocity = createDoubleFBO(
    simRes.width,
    simRes.height,
    formatRG.internalFormat,
    formatRG.format,
    texType,
    filtering,
  );
  let divergence = createFBO(
    simRes.width,
    simRes.height,
    formatR.internalFormat,
    formatR.format,
    texType,
    glCtx.NEAREST,
  );
  let curl = createFBO(
    simRes.width,
    simRes.height,
    formatR.internalFormat,
    formatR.format,
    texType,
    glCtx.NEAREST,
  );
  let pressure = createDoubleFBO(
    simRes.width,
    simRes.height,
    formatR.internalFormat,
    formatR.format,
    texType,
    glCtx.NEAREST,
  );

  // Physics constants matched directly to digitalroar.ae cursor-effect.js
  const CURL = 5;
  const PRESSURE_VALUE = 0.8;
  const PRESSURE_ITERATIONS = 10;
  const VELOCITY_DISSIPATION = 0.68;
  const DENSITY_DISSIPATION = 0.94;
  const SPLAT_RADIUS = variant === 'ambient' ? 0.36 : 0.6;
  const SPLAT_FORCE = 4800;

  const correctRadius = (radius: number) => {
    const ar = canvas.width / Math.max(1, canvas.height);
    return ar > 1 ? radius * ar : radius;
  };

  const splat = (x: number, y: number, dx: number, dy: number, color: [number, number, number]) => {
    splatProg.bind();
    glCtx.uniform1f(splatProg.uniforms.uIsDye, 0.0);
    glCtx.uniform1i(splatProg.uniforms.uTarget, velocity.read.attach(0));
    glCtx.uniform1f(splatProg.uniforms.aspectRatio, canvas.width / Math.max(1, canvas.height));
    glCtx.uniform2f(splatProg.uniforms.point, x, y);
    glCtx.uniform3f(splatProg.uniforms.color, dx, dy, 0.0);
    glCtx.uniform1f(splatProg.uniforms.radius, correctRadius(SPLAT_RADIUS / 100.0));
    blit(velocity.write);
    velocity.swap();

    glCtx.uniform1f(splatProg.uniforms.uIsDye, 1.0);
    glCtx.uniform1i(splatProg.uniforms.uTarget, dye.read.attach(0));
    glCtx.uniform3f(splatProg.uniforms.color, color[0], color[1], color[2]);
    blit(dye.write);
    dye.swap();
  };

  const burstAt = (nx: number, ny: number, count: number, baseHue: number) => {
    const plumeCount = Math.min(4, Math.max(2, count));
    for (let i = 0; i < plumeCount; i++) {
      const angle = (i / plumeCount) * Math.PI * 2 + Math.random() * 0.5;
      const spd = 220 + Math.random() * 140;
      const col = generateVividColor(baseHue + i * 0.18);
      splat(
        Math.max(0.05, Math.min(0.95, nx + Math.cos(angle) * 0.02)),
        Math.max(0.05, Math.min(0.95, ny + Math.sin(angle) * 0.02)),
        Math.cos(angle) * spd,
        Math.sin(angle) * spd,
        [col[0] * 1.1, col[1] * 1.1, col[2] * 1.1],
      );
    }
  };

  const pointer: FluidPointer = {
    id: -1,
    texcoordX: 0.5,
    texcoordY: 0.5,
    prevTexcoordX: 0.5,
    prevTexcoordY: 0.5,
    deltaX: 0,
    deltaY: 0,
    moved: false,
    color: generateVividColor(0.06),
    hue: 0.06,
  };
  let hasPrevPointer = false;
  let colorCycleTs = performance.now();
  let activeEnergy = 0;

  const stepPhysics = (dt: number) => {
    glCtx.disable(glCtx.BLEND);

    curlProg.bind();
    glCtx.uniform2f(curlProg.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    glCtx.uniform1i(curlProg.uniforms.uVelocity, velocity.read.attach(0));
    blit(curl);

    vorticityProg.bind();
    glCtx.uniform2f(vorticityProg.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    glCtx.uniform1i(vorticityProg.uniforms.uVelocity, velocity.read.attach(0));
    glCtx.uniform1i(vorticityProg.uniforms.uCurl, curl.attach(1));
    glCtx.uniform1f(vorticityProg.uniforms.curl, CURL);
    glCtx.uniform1f(vorticityProg.uniforms.dt, dt);
    blit(velocity.write);
    velocity.swap();

    divergenceProg.bind();
    glCtx.uniform2f(divergenceProg.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    glCtx.uniform1i(divergenceProg.uniforms.uVelocity, velocity.read.attach(0));
    blit(divergence);

    clearProg.bind();
    glCtx.uniform1i(clearProg.uniforms.uTexture, pressure.read.attach(0));
    glCtx.uniform1f(clearProg.uniforms.value, PRESSURE_VALUE);
    blit(pressure.write);
    pressure.swap();

    pressureProg.bind();
    glCtx.uniform2f(pressureProg.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    glCtx.uniform1i(pressureProg.uniforms.uDivergence, divergence.attach(0));
    for (let i = 0; i < PRESSURE_ITERATIONS; i++) {
      glCtx.uniform1i(pressureProg.uniforms.uPressure, pressure.read.attach(1));
      blit(pressure.write);
      pressure.swap();
    }

    gradientSubtractProg.bind();
    glCtx.uniform2f(gradientSubtractProg.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    glCtx.uniform1i(gradientSubtractProg.uniforms.uPressure, pressure.read.attach(0));
    glCtx.uniform1i(gradientSubtractProg.uniforms.uVelocity, velocity.read.attach(1));
    blit(velocity.write);
    velocity.swap();

    advectionProg.bind();
    glCtx.uniform2f(advectionProg.uniforms.texelSize, velocity.texelSizeX, velocity.texelSizeY);
    if (!supportLinearFiltering) {
      glCtx.uniform2f(advectionProg.uniforms.dyeTexelSize, velocity.texelSizeX, velocity.texelSizeY);
    }
    const velocityId = velocity.read.attach(0);
    glCtx.uniform1i(advectionProg.uniforms.uVelocity, velocityId);
    glCtx.uniform1i(advectionProg.uniforms.uSource, velocityId);
    glCtx.uniform1f(advectionProg.uniforms.dt, dt);
    glCtx.uniform1f(advectionProg.uniforms.dissipation, VELOCITY_DISSIPATION);
    blit(velocity.write);
    velocity.swap();

    if (!supportLinearFiltering) {
      glCtx.uniform2f(advectionProg.uniforms.dyeTexelSize, dye.texelSizeX, dye.texelSizeY);
    }
    glCtx.uniform1i(advectionProg.uniforms.uVelocity, velocity.read.attach(0));
    glCtx.uniform1i(advectionProg.uniforms.uSource, dye.read.attach(1));
    glCtx.uniform1f(advectionProg.uniforms.dissipation, DENSITY_DISSIPATION);
    blit(dye.write);
    dye.swap();
  };

  const renderDisplay = () => {
    glCtx.disable(glCtx.BLEND);
    displayProg.bind();
    glCtx.uniform2f(displayProg.uniforms.texelSize, 1.0 / canvas.width, 1.0 / canvas.height);
    glCtx.uniform1i(displayProg.uniforms.uTexture, dye.read.attach(0));
    blit(null);
  };

  // Pure black initial clear, plus a soft initial rainbow ribbon swirl matching digitalroar.ae
  glCtx.clearColor(0.0, 0.0, 0.0, 1.0);
  glCtx.clear(glCtx.COLOR_BUFFER_BIT);

  let disposed = false;
  let rafId = 0;
  let lastTime = performance.now();
  let lastPtrTs = 0;

  const startupTimer = window.setTimeout(() => {
    if (disposed || hasPrevPointer) return;
    splat(0.36, 0.48, 195, 115, generateVividColor(0.95));
    splat(0.68, 0.54, -180, 95, generateVividColor(0.45));
    splat(0.54, 0.36, 105, -135, generateVividColor(0.76));
    activeEnergy = 0.9;
    if (!rafId) {
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(updateFrame);
    }
  }, 140);

  const moveQueue: Array<{ x0: number; y0: number; x1: number; y1: number; dx: number; dy: number; col: [number, number, number] }> = [];

  const updateFrame = () => {
    if (disposed) return;
    const now = performance.now();
    const dt = Math.min((now - lastTime) * 0.001, 0.016666);
    lastTime = now;

    if (resizeCanvas()) {
      simRes = getResolution(simResTarget);
      dyeRes = getResolution(dyeResTarget);
    }

    if (moveQueue.length > 0) {
      const batch = moveQueue.splice(0, 24);
      for (let m = 0; m < batch.length; m++) {
        const seg = batch[m];
        const steps = Math.min(6, Math.max(1, Math.ceil(Math.hypot(seg.dx, seg.dy) * 42)));
        const dx = seg.dx * SPLAT_FORCE;
        const dy = seg.dy * SPLAT_FORCE;
        const colScale = 1 / Math.pow(steps, 0.65);
        for (let s = 1; s <= steps; s++) {
          const f = s / steps;
          splat(
            seg.x0 + (seg.x1 - seg.x0) * f,
            seg.y0 + (seg.y1 - seg.y0) * f,
            dx * colScale,
            dy * colScale,
            [seg.col[0] * colScale, seg.col[1] * colScale, seg.col[2] * colScale],
          );
        }
      }
      activeEnergy = 1.0;
    }

    if (activeEnergy > 0.001) {
      stepPhysics(dt);
      renderDisplay();
      activeEnergy = Math.max(0, activeEnergy - dt * 0.14);
      rafId = window.requestAnimationFrame(updateFrame);
    } else {
      glCtx.clearColor(0.0, 0.0, 0.0, 1.0);
      glCtx.clear(glCtx.COLOR_BUFFER_BIT);
      rafId = 0;
    }
  };

  const ensureLoop = () => {
    if (disposed) return;
    activeEnergy = 1.0;
    if (!rafId) {
      lastTime = performance.now();
      rafId = window.requestAnimationFrame(updateFrame);
    }
  };

  const clientToUV = (clientX: number, clientY: number): [number, number] => {
    const rect = canvas.getBoundingClientRect();
    const cssW = rect.width > 0 ? rect.width : window.innerWidth;
    const cssH = rect.height > 0 ? rect.height : window.innerHeight;
    const left = rect.width > 0 ? rect.left : 0;
    const top = rect.height > 0 ? rect.top : 0;
    return [
      Math.max(0, Math.min(1, (clientX - left) / Math.max(1, cssW))),
      Math.max(0, Math.min(1, 1.0 - (clientY - top) / Math.max(1, cssH))),
    ];
  };

  const correctDelta = (dx: number, dy: number): [number, number] => {
    const ar = canvas.width / Math.max(1, canvas.height);
    return [ar < 1 ? dx * ar : dx, ar > 1 ? dy / ar : dy];
  };

  const handleMove = (clientX: number, clientY: number) => {
    const [tx, ty] = clientToUV(clientX, clientY);
    if (!hasPrevPointer) {
      pointer.prevTexcoordX = tx;
      pointer.prevTexcoordY = ty;
      pointer.texcoordX = tx;
      pointer.texcoordY = ty;
      hasPrevPointer = true;
      pointer.hue = (pointer.hue + 0.14) % 1;
      pointer.color = generateVividColor(pointer.hue);
      burstAt(tx, ty, 2, pointer.hue);
      ensureLoop();
      return;
    }
    const prevX = pointer.texcoordX;
    const prevY = pointer.texcoordY;
    pointer.prevTexcoordX = prevX;
    pointer.prevTexcoordY = prevY;
    pointer.texcoordX = tx;
    pointer.texcoordY = ty;
    const [cdx, cdy] = correctDelta(tx - prevX, ty - prevY);
    const mag = Math.hypot(cdx, cdy);
    if (mag > 0.0002) {
      const now = performance.now();
      // Continuous smooth rainbow spectrum rotation across cursor sweeps like digitalroar.ae
      pointer.hue = (pointer.hue + Math.min(0.18, mag * 1.15)) % 1;
      if (now - colorCycleTs > 95) {
        colorCycleTs = now;
        pointer.hue = (pointer.hue + 0.11) % 1;
      }
      pointer.color = generateVividColor(pointer.hue);
      moveQueue.push({
        x0: prevX,
        y0: prevY,
        x1: tx,
        y1: ty,
        dx: cdx,
        dy: cdy,
        col: [pointer.color[0], pointer.color[1], pointer.color[2]],
      });
      if (moveQueue.length > 40) moveQueue.shift();
      ensureLoop();
    }
  };

  const onPointerMove = (e: PointerEvent) => {
    lastPtrTs = performance.now();
    handleMove(e.clientX, e.clientY);
  };
  const onMouseMove = (e: MouseEvent) => {
    if (performance.now() - lastPtrTs < 8) return;
    handleMove(e.clientX, e.clientY);
  };
  const onPointerDown = (e: PointerEvent) => {
    lastPtrTs = performance.now();
    const [tx, ty] = clientToUV(e.clientX, e.clientY);
    pointer.prevTexcoordX = tx;
    pointer.prevTexcoordY = ty;
    pointer.texcoordX = tx;
    pointer.texcoordY = ty;
    hasPrevPointer = true;
    pointer.hue = (pointer.hue + 0.18) % 1;
    pointer.color = generateVividColor(pointer.hue);
    burstAt(tx, ty, 3, pointer.hue);
    ensureLoop();
  };
  const onMouseDown = (e: MouseEvent) => {
    if (performance.now() - lastPtrTs < 8) return;
    const [tx, ty] = clientToUV(e.clientX, e.clientY);
    pointer.prevTexcoordX = tx;
    pointer.prevTexcoordY = ty;
    pointer.texcoordX = tx;
    pointer.texcoordY = ty;
    hasPrevPointer = true;
    pointer.hue = (pointer.hue + 0.18) % 1;
    pointer.color = generateVividColor(pointer.hue);
    burstAt(tx, ty, 3, pointer.hue);
    ensureLoop();
  };
  const onTouchStart = (e: TouchEvent) => {
    const t = e.changedTouches[0] || e.touches[0];
    if (!t) return;
    const [tx, ty] = clientToUV(t.clientX, t.clientY);
    pointer.prevTexcoordX = tx;
    pointer.prevTexcoordY = ty;
    pointer.texcoordX = tx;
    pointer.texcoordY = ty;
    hasPrevPointer = true;
    pointer.hue = (pointer.hue + 0.18) % 1;
    pointer.color = generateVividColor(pointer.hue);
    burstAt(tx, ty, 3, pointer.hue);
    ensureLoop();
  };
  const onTouchMove = (e: TouchEvent) => {
    const t = e.touches[0];
    if (t) handleMove(t.clientX, t.clientY);
  };
  let lastScrollImpulseTs = 0;
  const triggerScrollRipple = () => {
    const now = performance.now();
    if (now - lastScrollImpulseTs < 550) return;
    lastScrollImpulseTs = now;
    const tx = hasPrevPointer ? pointer.texcoordX : 0.38 + Math.random() * 0.4;
    const ty = hasPrevPointer ? pointer.texcoordY : 0.35 + Math.random() * 0.35;
    pointer.hue = (pointer.hue + 0.16) % 1;
    const col = generateVividColor(pointer.hue);
    const angle = Math.random() * Math.PI * 2;
    splat(
      Math.max(0.08, Math.min(0.92, tx)),
      Math.max(0.08, Math.min(0.92, ty)),
      Math.cos(angle) * 180,
      Math.sin(angle) * 180,
      [col[0] * 0.65, col[1] * 0.65, col[2] * 0.65],
    );
    ensureLoop();
  };
  const onWheel = (e: WheelEvent) => {
    if (Math.abs(e.deltaY) < 8) return;
    triggerScrollRipple();
  };
  const onContextLost = (e: Event) => {
    e.preventDefault();
    if (!disposed) {
      disposed = true;
      onFallback();
    }
  };

  const onScroll = () => {
    triggerScrollRipple();
  };

  canvas.addEventListener('webglcontextlost', onContextLost, false);
  window.addEventListener('pointermove', onPointerMove, { passive: true, capture: true });
  window.addEventListener('mousemove', onMouseMove, { passive: true, capture: true });
  window.addEventListener('pointerdown', onPointerDown, { passive: true, capture: true });
  window.addEventListener('mousedown', onMouseDown, { passive: true, capture: true });
  window.addEventListener('touchstart', onTouchStart, { passive: true, capture: true });
  window.addEventListener('touchmove', onTouchMove, { passive: true, capture: true });
  window.addEventListener('wheel', onWheel, { passive: true, capture: true });
  document.addEventListener('scroll', onScroll, { passive: true, capture: true });

  return () => {
    disposed = true;
    window.clearTimeout(startupTimer);
    if (rafId) window.cancelAnimationFrame(rafId);
    canvas.removeEventListener('webglcontextlost', onContextLost);
    window.removeEventListener('pointermove', onPointerMove, { capture: true });
    window.removeEventListener('mousemove', onMouseMove, { capture: true });
    window.removeEventListener('pointerdown', onPointerDown, { capture: true });
    window.removeEventListener('mousedown', onMouseDown, { capture: true });
    window.removeEventListener('touchstart', onTouchStart, { capture: true });
    window.removeEventListener('touchmove', onTouchMove, { capture: true });
    window.removeEventListener('wheel', onWheel, { capture: true });
    document.removeEventListener('scroll', onScroll, { capture: true });
    createdFBOs.forEach((f) => glCtx.deleteFramebuffer(f));
    createdTextures.forEach((t) => glCtx.deleteTexture(t));
    if (vbo) glCtx.deleteBuffer(vbo);
    if (ebo) glCtx.deleteBuffer(ebo);
    allPrograms.forEach((p) => glCtx.deleteProgram(p));
    allShaders.forEach((s) => glCtx.deleteShader(s));
  };
}

/**
 * Smooth Canvas2D Neon Fluid Cursor Fallback (used only if hardware/browser disables float FBOs).
 */
function init2DFluidCursorFallback(canvas: HTMLCanvasElement): () => void {
  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return () => undefined;

  let width = 1;
  let height = 1;
  let disposed = false;
  let rafId = 0;

  const resize = () => {
    const rect = canvas.getBoundingClientRect();
    width = Math.max(1, Math.floor(rect.width || window.innerWidth));
    height = Math.max(1, Math.floor(rect.height || window.innerHeight));
    const dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    canvas.width = Math.floor(width * dpr);
    canvas.height = Math.floor(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);
  };
  resize();

  interface TrailNode {
    x: number;
    y: number;
    vx: number;
    vy: number;
    hue: number;
    born: number;
    life: number;
    size: number;
    isCandle?: boolean;
  }

  const nodes: TrailNode[] = [];
  let hue = 0.05;
  let lastX = 0;
  let lastY = 0;
  let hasLast = false;

  const pushNode = (x: number, y: number, vx: number, vy: number, size: number) => {
    hue = (hue + 0.055) % 1;
    nodes.push({
      x,
      y,
      vx,
      vy,
      hue,
      born: performance.now(),
      life: 1650,
      size,
    });
    while (nodes.length > 220) nodes.shift();
    if (!rafId && !disposed) {
      rafId = window.requestAnimationFrame(draw);
    }
  };

  const draw = (now: number) => {
    ctx.globalCompositeOperation = 'source-over';
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, width, height);

    ctx.globalCompositeOperation = 'lighter';
    for (let i = nodes.length - 1; i >= 0; i--) {
      const n = nodes[i];
      const age = now - n.born;
      if (age >= n.life) {
        nodes.splice(i, 1);
        continue;
      }
      const t = age / n.life;
      const alpha = (1 - t) * (1 - t);
      n.x += n.vx * 0.016;
      n.y += n.vy * 0.016;
      n.vx *= 0.96;
      n.vy *= 0.96;
      const r = n.size * (0.9 + t * 1.15);
      const [cr, cg, cb] = hsvToRgb(n.hue, 1, 1);
      const rgbStr = `${Math.round(cr * 255)}, ${Math.round(cg * 255)}, ${Math.round(cb * 255)}`;
      const g = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, r);
      g.addColorStop(0, `rgba(${rgbStr}, ${(alpha * 0.38).toFixed(3)})`);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(n.x, n.y, r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalCompositeOperation = 'source-over';

    if (nodes.length > 0 && !disposed) {
      rafId = window.requestAnimationFrame(draw);
    } else {
      rafId = 0;
    }
  };

  const onMove = (x: number, y: number) => {
    if (!hasLast) {
      lastX = x;
      lastY = y;
      hasLast = true;
      pushNode(x, y, 0, 0, 68);
      return;
    }
    const vx = (x - lastX) * 4.8;
    const vy = (y - lastY) * 4.8;
    lastX = x;
    lastY = y;
    pushNode(x, y, vx, vy, 74);
  };

  const onPtrMove = (e: PointerEvent) => onMove(e.clientX, e.clientY);
  const onPtrDown = (e: PointerEvent) => {
    for (let k = 0; k < 3; k++) {
      const ox = (k - 1) * 18;
      pushNode(e.clientX + ox, e.clientY + (k % 2 === 0 ? -12 : 12), ox * 1.8, (k % 2 === 0 ? -48 : 48), 76);
    }
  };

  window.addEventListener('pointermove', onPtrMove, { passive: true, capture: true });
  window.addEventListener('pointerdown', onPtrDown, { passive: true, capture: true });
  window.addEventListener('resize', resize, { passive: true });

  return () => {
    disposed = true;
    if (rafId) window.cancelAnimationFrame(rafId);
    window.removeEventListener('pointermove', onPtrMove, { capture: true });
    window.removeEventListener('pointerdown', onPtrDown, { capture: true });
    window.removeEventListener('resize', resize);
  };
}

export function InteractiveFluidCanvas({
  variant = 'hero',
  className = '',
}: InteractiveFluidCanvasProps) {
  const containerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;

    let activeCleanup: (() => void) | null = null;
    let activeCanvas: HTMLCanvasElement | null = null;
    let unmounted = false;

    const mountCanvas = () => {
      const el = document.createElement('canvas');
      el.setAttribute('aria-hidden', 'true');
      el.className = className;
      el.style.position = 'absolute';
      el.style.inset = '0';
      el.style.width = '100%';
      el.style.height = '100%';
      el.style.display = 'block';
      el.style.pointerEvents = 'none';
      container.innerHTML = '';
      container.appendChild(el);
      activeCanvas = el;
      return el;
    };

    const start2DFallback = () => {
      if (unmounted) return;
      if (activeCleanup) {
        activeCleanup();
        activeCleanup = null;
      }
      const fallbackCanvas = mountCanvas();
      activeCleanup = init2DFluidCursorFallback(fallbackCanvas);
    };

    const glCanvas = mountCanvas();
    try {
      activeCleanup = initNavierStokesFluid(glCanvas, variant, start2DFallback);
    } catch {
      activeCleanup = null;
    }

    if (!activeCleanup) {
      start2DFallback();
    }

    return () => {
      unmounted = true;
      if (activeCleanup) {
        activeCleanup();
        activeCleanup = null;
      }
      if (activeCanvas && container.contains(activeCanvas)) {
        container.removeChild(activeCanvas);
      }
    };
  }, [variant, className]);

  return (
    <div
      ref={containerRef}
      aria-hidden="true"
      style={{
        position: 'relative',
        width: '100%',
        height: '100%',
        pointerEvents: 'none',
      }}
    />
  );
}
