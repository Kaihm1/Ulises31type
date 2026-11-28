import { HEIGHT, WIDTH } from "./constants.js";
import {
  buildBox,
  buildCylinder,
  buildOctahedron,
  buildSphere,
  buildTorus,
  composeTRS,
  mat4Create,
  mat4LookAt,
  mat4Multiply,
  mat4Perspective,
} from "./math3d.js?v=1";
import { drawElios3D, drawEnemy3D, drawMothership3D, drawNono3D } from "./models3d.js?v=1";

const MAX_LIGHTS = 10;
const TILE_W = 80;

const VS_SCENE = `
attribute vec3 aPos;
attribute vec3 aNorm;

uniform mat4 uMVP;
uniform mat4 uModel;
uniform mat3 uNormalMat;

varying vec3 vWorldPos;
varying vec3 vNormal;

void main() {
  vec4 wp = uModel * vec4(aPos, 1.0);
  vWorldPos = wp.xyz;
  vNormal = normalize(uNormalMat * aNorm);
  gl_Position = uMVP * vec4(aPos, 1.0);
}
`;

const FS_SCENE = `
precision mediump float;

varying vec3 vWorldPos;
varying vec3 vNormal;

uniform vec3 uBaseColor;
uniform vec3 uEmissive;
uniform float uMetallic;
uniform float uAlpha;
uniform vec3 uCamPos;
uniform vec3 uAmbient;

uniform vec3 uLightPos[${MAX_LIGHTS}];
uniform vec3 uLightCol[${MAX_LIGHTS}];
uniform float uLightRange[${MAX_LIGHTS}];

void main() {
  vec3 N = normalize(vNormal);
  vec3 V = normalize(uCamPos - vWorldPos);

  // Iluminación Cel-Shaded (Toon) de 3 bandas luminosas estilo anime 1981 (sombras en azul/violeta, nunca negras)
  vec3 Ldir = normalize(vec3(-0.35, 0.72, 0.65));
  float ndl = max(dot(N, Ldir), 0.0);
  float cel = ndl > 0.52 ? 1.12 : (ndl > 0.14 ? 0.86 : 0.62);

  vec3 Hdir = normalize(Ldir + V);
  float spec = pow(max(dot(N, Hdir), 0.0), mix(18.0, 44.0, uMetallic));
  float celSpec = spec > 0.72 ? (0.28 + uMetallic * 0.35) : 0.0;

  vec3 color = uBaseColor * (uAmbient * 0.45 + cel * 0.88) + vec3(celSpec);

  // Contraluz anime duro (rim-light de borde)
  float rim = 1.0 - max(dot(N, V), 0.0);
  if (rim > 0.72) {
    color += uBaseColor * 0.25 + vec3(0.08, 0.18, 0.35);
  }

  // Luces puntuales cuantizadas estilo cel-shading
  for (int i = 0; i < ${MAX_LIGHTS}; i++) {
    float range = uLightRange[i];
    if (range > 0.5) {
      vec3 d = uLightPos[i] - vWorldPos;
      float dist = length(d);
      if (dist < range) {
        vec3 Lp = d / max(dist, 0.001);
        float att = 1.0 - (dist / range);
        att = att > 0.5 ? 0.85 : (att > 0.2 ? 0.4 : 0.15);
        float diff = max(dot(N, Lp), 0.0) > 0.25 ? 0.9 : 0.35;
        color += uBaseColor * diff * uLightCol[i] * att * 0.7;
      }
    }
  }

  color += uEmissive;

  // Tinte espacial profundo muy sutil solo en el fondo lejano
  float fog = clamp((-vWorldPos.z - 180.0) / 520.0, 0.0, 0.45);
  color = mix(color, vec3(0.04, 0.04, 0.18), fog);

  gl_FragColor = vec4(color, uAlpha);
}
`;

const VS_OUTLINE = `
attribute vec3 aPos;
attribute vec3 aNorm;

uniform mat4 uVP;
uniform mat4 uModel;
uniform mat3 uNormalMat;
uniform float uOutline;

void main() {
  vec4 wp = uModel * vec4(aPos, 1.0);
  vec3 wn = normalize(uNormalMat * aNorm);
  wp.xyz += wn * uOutline;
  gl_Position = uVP * wp;
}
`;

const FS_OUTLINE = `
precision mediump float;
uniform vec3 uOutlineColor;
void main() {
  gl_FragColor = vec4(uOutlineColor, 1.0);
}
`;

const VS_QUAD = `
attribute vec2 aQuad;
varying vec2 vUv;
void main() {
  vUv = aQuad * 0.5 + 0.5;
  gl_Position = vec4(aQuad, 0.0, 1.0);
}
`;

// Extrae altas luces (> umbral) + desenfoque gaussiano horizontal o vertical
const FS_BLUR = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uTex;
uniform vec2 uStep;
uniform float uThreshold;

vec3 bright(vec3 c) {
  float m = max(max(c.r, c.g), c.b);
  if (m < uThreshold) return vec3(0.0);
  return c * ((m - uThreshold) / max(m, 0.001));
}

void main() {
  vec3 sum = vec3(0.0);
  vec3 c0 = texture2D(uTex, vUv).rgb;
  if (uThreshold > 0.0) {
    sum += bright(c0) * 0.227027;
    sum += bright(texture2D(uTex, vUv + uStep * 1.3846).rgb) * 0.316216;
    sum += bright(texture2D(uTex, vUv - uStep * 1.3846).rgb) * 0.316216;
    sum += bright(texture2D(uTex, vUv + uStep * 3.2307).rgb) * 0.070270;
    sum += bright(texture2D(uTex, vUv - uStep * 3.2307).rgb) * 0.070270;
  } else {
    sum += c0 * 0.227027;
    sum += texture2D(uTex, vUv + uStep * 1.3846).rgb * 0.316216;
    sum += texture2D(uTex, vUv - uStep * 1.3846).rgb * 0.316216;
    sum += texture2D(uTex, vUv + uStep * 3.2307).rgb * 0.070270;
    sum += texture2D(uTex, vUv - uStep * 3.2307).rgb * 0.070270;
  }
  gl_FragColor = vec4(sum, 1.0);
}
`;

// Composición final HDR + Bloom Neón + Tonemapping ACES suave
const FS_COMPOSITE = `
precision mediump float;
varying vec2 vUv;
uniform sampler2D uScene;
uniform sampler2D uBloom;
uniform float uHyperFlash;

vec3 aces(vec3 x) {
  return clamp((x * (2.51 * x + 0.03)) / (x * (2.43 * x + 0.59) + 0.14), 0.0, 1.0);
}

void main() {
  vec3 scene = texture2D(uScene, vUv).rgb;
  vec3 bloom = texture2D(uBloom, vUv).rgb;
  vec3 col = scene + bloom * 1.25 + vec3(1.0, 0.2, 0.65) * (uHyperFlash * 0.28);
  col = aces(col);
  col = pow(col, vec3(0.92));

  // Viñeta espacial sutil
  vec2 d = vUv - 0.5;
  col *= 1.0 - dot(d, d) * 0.28;

  gl_FragColor = vec4(col, 1.0);
}
`;

function compileShader(gl, type, src) {
  const s = gl.createShader(type);
  gl.shaderSource(s, src);
  gl.compileShader(s);
  if (!gl.getShaderParameter(s, gl.COMPILE_STATUS)) {
    console.error("WebGL shader error:", gl.getShaderInfoLog(s));
    gl.deleteShader(s);
    return null;
  }
  return s;
}

function createProgram(gl, vsSrc, fsSrc) {
  const vs = compileShader(gl, gl.VERTEX_SHADER, vsSrc);
  const fs = compileShader(gl, gl.FRAGMENT_SHADER, fsSrc);
  if (!vs || !fs) return null;
  const p = gl.createProgram();
  gl.attachShader(p, vs);
  gl.attachShader(p, fs);
  gl.linkProgram(p);
  if (!gl.getProgramParameter(p, gl.LINK_STATUS)) {
    console.error("WebGL link error:", gl.getProgramInfoLog(p));
    return null;
  }
  return p;
}

function createFBO(gl, w, h, withDepth = false) {
  const tex = gl.createTexture();
  gl.bindTexture(gl.TEXTURE_2D, tex);
  gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, w, h, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE);
  gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE);

  const fbo = gl.createFramebuffer();
  gl.bindFramebuffer(gl.FRAMEBUFFER, fbo);
  gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tex, 0);

  if (withDepth) {
    const rb = gl.createRenderbuffer();
    gl.bindRenderbuffer(gl.RENDERBUFFER, rb);
    gl.renderbufferStorage(gl.RENDERBUFFER, gl.DEPTH_COMPONENT16, w, h);
    gl.framebufferRenderbuffer(gl.FRAMEBUFFER, gl.DEPTH_ATTACHMENT, gl.RENDERBUFFER, rb);
  }

  gl.bindFramebuffer(gl.FRAMEBUFFER, null);
  return { fbo, tex, w, h };
}

function hexToRgb(hex) {
  if (!hex || hex[0] !== "#") return [0.2, 0.85, 1.0];
  const n = parseInt(hex.slice(1), 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export class Renderer3D {
  constructor(canvas) {
    this.canvas = canvas;
    this.gl =
      canvas?.getContext("webgl2", { antialias: true, alpha: false }) ||
      canvas?.getContext("webgl", { antialias: true, alpha: false });
    this.available = Boolean(this.gl);
    if (!this.available) return;

    this.angledBlend = 0; // 0 = Lateral 3D | 1 = Cámara Inmersiva Angular ("Crazy 3D")
    this.projMat = mat4Create();
    this.viewMat = mat4Create();
    this.vpMat = mat4Create();
    this.modelMat = mat4Create();
    this.mvpMat = mat4Create();
    this.normalMat = new Float32Array(9);

    this.camEye = [0, 0, 703.37];
    this.camCenter = [0, 0, 0];

    this.lightPosFlat = new Float32Array(MAX_LIGHTS * 3);
    this.lightColFlat = new Float32Array(MAX_LIGHTS * 3);
    this.lightRangeFlat = new Float32Array(MAX_LIGHTS);

    this.stars3D = Array.from({ length: 160 }, () => ({
      x: (Math.random() - 0.5) * 1500,
      y: (Math.random() - 0.5) * 760,
      z: -60 - Math.random() * 440,
      speed: 45 + Math.random() * 140,
      size: 1.6 + Math.random() * 2.5,
      tint: Math.random() < 0.25 ? [1.0, 0.82, 0.4] : [0.75, 0.88, 1.0],
    }));

    this.transparentQueue = [];
    this.opaqueQueue = [];
    this.initGL();
  }

  initGL() {
    const gl = this.gl;
    this.progScene = createProgram(gl, VS_SCENE, FS_SCENE);
    this.progOutline = createProgram(gl, VS_OUTLINE, FS_OUTLINE);
    this.progBlur = createProgram(gl, VS_QUAD, FS_BLUR);
    this.progComp = createProgram(gl, VS_QUAD, FS_COMPOSITE);

    if (!this.progScene || !this.progOutline || !this.progBlur || !this.progComp) {
      this.available = false;
      return;
    }

    this.uOutline = {
      aPos: gl.getAttribLocation(this.progOutline, "aPos"),
      aNorm: gl.getAttribLocation(this.progOutline, "aNorm"),
      uVP: gl.getUniformLocation(this.progOutline, "uVP"),
      uModel: gl.getUniformLocation(this.progOutline, "uModel"),
      uNormalMat: gl.getUniformLocation(this.progOutline, "uNormalMat"),
      uOutline: gl.getUniformLocation(this.progOutline, "uOutline"),
      uOutlineColor: gl.getUniformLocation(this.progOutline, "uOutlineColor"),
    };

    // Ubicaciones de escena
    this.uScene = {
      aPos: gl.getAttribLocation(this.progScene, "aPos"),
      aNorm: gl.getAttribLocation(this.progScene, "aNorm"),
      uMVP: gl.getUniformLocation(this.progScene, "uMVP"),
      uModel: gl.getUniformLocation(this.progScene, "uModel"),
      uNormalMat: gl.getUniformLocation(this.progScene, "uNormalMat"),
      uBaseColor: gl.getUniformLocation(this.progScene, "uBaseColor"),
      uEmissive: gl.getUniformLocation(this.progScene, "uEmissive"),
      uMetallic: gl.getUniformLocation(this.progScene, "uMetallic"),
      uAlpha: gl.getUniformLocation(this.progScene, "uAlpha"),
      uCamPos: gl.getUniformLocation(this.progScene, "uCamPos"),
      uAmbient: gl.getUniformLocation(this.progScene, "uAmbient"),
      uLightPos: gl.getUniformLocation(this.progScene, "uLightPos[0]"),
      uLightCol: gl.getUniformLocation(this.progScene, "uLightCol[0]"),
      uLightRange: gl.getUniformLocation(this.progScene, "uLightRange[0]"),
    };

    this.uBlur = {
      aQuad: gl.getAttribLocation(this.progBlur, "aQuad"),
      uTex: gl.getUniformLocation(this.progBlur, "uTex"),
      uStep: gl.getUniformLocation(this.progBlur, "uStep"),
      uThreshold: gl.getUniformLocation(this.progBlur, "uThreshold"),
    };

    this.uComp = {
      aQuad: gl.getAttribLocation(this.progComp, "aQuad"),
      uScene: gl.getUniformLocation(this.progComp, "uScene"),
      uBloom: gl.getUniformLocation(this.progComp, "uBloom"),
      uHyperFlash: gl.getUniformLocation(this.progComp, "uHyperFlash"),
    };

    // Empaquetar todas las mallas primitivas en un único VBO entrelazado
    const rawMeshes = {
      box: buildBox(),
      sphere: buildSphere(13, 18),
      cylinder: buildCylinder(16, 1.0),
      cone: buildCylinder(16, 0.0),
      torus: buildTorus(0.38, 0.12, 26, 12),
      octa: buildOctahedron(),
    };

    let totalFloats = 0;
    for (const arr of Object.values(rawMeshes)) totalFloats += arr.length;
    const combined = new Float32Array(totalFloats);
    this.meshes = {};
    let offsetFloats = 0;
    for (const [name, arr] of Object.entries(rawMeshes)) {
      combined.set(arr, offsetFloats);
      this.meshes[name] = {
        first: offsetFloats / 6,
        count: arr.length / 6,
      };
      offsetFloats += arr.length;
    }

    this.vbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.bufferData(gl.ARRAY_BUFFER, combined, gl.STATIC_DRAW);

    // Quad de pantalla completa para Bloom
    this.quadVbo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVbo);
    gl.bufferData(
      gl.ARRAY_BUFFER,
      new Float32Array([-1, -1, 1, -1, -1, 1, -1, 1, 1, -1, 1, 1]),
      gl.STATIC_DRAW
    );

    // Framebuffers para HDR + Bloom
    this.sceneFBO = createFBO(gl, WIDTH, HEIGHT, true);
    this.pingFBO = createFBO(gl, WIDTH >> 1, HEIGHT >> 1, false);
    this.pongFBO = createFBO(gl, WIDTH >> 1, HEIGHT >> 1, false);
  }

  update(dt, angledMode) {
    if (!this.available) return;
    const target = angledMode ? 1 : 0;
    this.angledBlend += (target - this.angledBlend) * Math.min(1, dt * 4.5);

    for (const s of this.stars3D) {
      s.x -= s.speed * dt;
      if (s.x < -760) {
        s.x = 760;
        s.y = (Math.random() - 0.5) * 760;
      }
    }
  }

  drawPart(meshName, tx, ty, tz, rx, ry, rz, sx, sy, sz, baseCol, emissiveCol, metallic = 0.5, alpha = 1.0) {
    if (alpha < 0.99) {
      this.transparentQueue.push({ meshName, tx, ty, tz, rx, ry, rz, sx, sy, sz, baseCol, emissiveCol, metallic, alpha });
      return;
    }
    this.opaqueQueue.push({ meshName, tx, ty, tz, rx, ry, rz, sx, sy, sz, baseCol, emissiveCol, metallic, alpha: 1.0 });
  }

  drawPartImmediate(meshName, tx, ty, tz, rx, ry, rz, sx, sy, sz, baseCol, emissiveCol, metallic, alpha) {
    const gl = this.gl;
    const mesh = this.meshes[meshName];
    if (!mesh) return;

    composeTRS(this.modelMat, this.normalMat, tx, ty, tz, rx, ry, rz, sx, sy, sz);
    mat4Multiply(this.mvpMat, this.vpMat, this.modelMat);

    gl.uniformMatrix4fv(this.uScene.uMVP, false, this.mvpMat);
    gl.uniformMatrix4fv(this.uScene.uModel, false, this.modelMat);
    gl.uniformMatrix3fv(this.uScene.uNormalMat, false, this.normalMat);
    gl.uniform3fv(this.uScene.uBaseColor, baseCol);
    gl.uniform3fv(this.uScene.uEmissive, emissiveCol);
    gl.uniform1f(this.uScene.uMetallic, metallic);
    gl.uniform1f(this.uScene.uAlpha, alpha);

    gl.drawArrays(gl.TRIANGLES, mesh.first, mesh.count);
  }

  setupLights(game) {
    this.lightPosFlat.fill(0);
    this.lightColFlat.fill(0);
    this.lightRangeFlat.fill(0);

    let idx = 0;
    const addLight = (gx, gy, gz, col, range) => {
      if (idx >= MAX_LIGHTS) return;
      this.lightPosFlat[idx * 3] = gx - 480;
      this.lightPosFlat[idx * 3 + 1] = 270 - gy;
      this.lightPosFlat[idx * 3 + 2] = gz;
      this.lightColFlat[idx * 3] = col[0];
      this.lightColFlat[idx * 3 + 1] = col[1];
      this.lightColFlat[idx * 3 + 2] = col[2];
      this.lightRangeFlat[idx] = range;
      idx++;
    };

    // 1. Propulsores / carga del Elios
    if (game.player.alive) {
      const hr = game.player.hyperRatio;
      const cr = game.player.chargeRatio;
      const pCol = hr > 0 ? [1.8, 0.5, 1.4] : cr > 0.2 ? [0.4, 1.4, 1.8] : [0.2, 0.95, 1.4];
      addLight(game.player.x, game.player.y, 18, pCol, 190 + cr * 120);
    }

    // 2. Aura de Nono-Pod
    addLight(game.pod.x, game.pod.y, 16, [1.1, 0.85, 0.25], 145);

    // 3. Ojo del jefe o catapulta del Odiseus
    for (const e of game.enemies) {
      if (e.kind === "cyclops") {
        addLight(e.x - 28, e.y, 24, [2.2, 0.3, 0.5], e.state === "beam" ? 420 : 260);
      } else if (e.kind === "zotra_boss") {
        addLight(e.x - 20, e.y, 24, [1.8, 0.3, 1.6], 300);
      } else if (e.kind === "gate") {
        addLight(e.x, e.y, 12, e.isCrystal ? [0.2, 1.4, 1.2] : [1.5, 0.25, 0.4], 160);
      }
    }

    // 4. Proyectiles más potentes (Wave / Hyper / Helix / Rebound / Ground)
    for (let i = game.playerBullets.length - 1; i >= 0 && idx < MAX_LIGHTS; i--) {
      const b = game.playerBullets[i];
      if (b.type === "wave" || b.type === "helix" || b.type === "rebound" || b.type === "ground") {
        const rgb = hexToRgb(b.color);
        const boost = b.isHyper ? 2.4 : 1.3;
        addLight(b.x, b.y, 14, [rgb[0] * boost, rgb[1] * boost, rgb[2] * boost], b.isHyper ? 340 : 155);
      }
    }

    const gl = this.gl;
    gl.uniform3fv(this.uScene.uLightPos, this.lightPosFlat);
    gl.uniform3fv(this.uScene.uLightCol, this.lightColFlat);
    gl.uniform1fv(this.uScene.uLightRange, this.lightRangeFlat);
  }

  renderTerrain3D(level) {
    const playH = level.getPlayableBottom();
    const isZotra = level.stage === 2;
    const startIdx = Math.max(0, Math.floor(level.scrollX / TILE_W) - 2);
    const endIdx = Math.min(level.terrain.length - 1, startIdx + Math.ceil(WIDTH / TILE_W) + 5);

    const wallBase = isZotra ? [0.24, 0.11, 0.48] : [0.16, 0.24, 0.52];
    const trimBase = isZotra ? [0.18, 0.92, 0.82] : [0.95, 0.76, 0.25];
    const trimEm = isZotra ? [0.08, 0.55, 0.5] : [0.22, 0.16, 0.02];
    const marbleCol = [0.76, 0.82, 0.95];

    // Columnas monumentales en el fondo lejano (Z = -135)
    const paraOffset = (level.scrollX * 0.45) % 260;
    for (let px = -paraOffset - 120; px < WIDTH + 260; px += 260) {
      const wx = px - 480;
      if (isZotra) {
        this.drawPart("octa", wx, -40, -135, 0, 0.4, 0.15, 52, 360, 52, [0.18, 0.52, 0.65], [0.06, 0.38, 0.38], 0.5);
      } else {
        this.drawPart("cylinder", wx, 22, -135, 0, 0, 0, 28, 480, 28, [0.46, 0.56, 0.86], [0.04, 0.06, 0.14], 0.35);
      }
    }

    // Bloques volumétricos 3D reales del techo y suelo (abarcan de Z = -85 a Z = +45)
    for (let i = startIdx; i <= endIdx; i++) {
      const seg = level.terrain[i];
      const cx = i * TILE_W - level.scrollX + TILE_W * 0.5 - 480;

      if (seg.topH > 0) {
        const topWorldBottom = 270 - seg.topH;
        const h = seg.topH + 40;
        this.drawPart("box", cx, topWorldBottom + h * 0.5, -20, 0, 0, 0, TILE_W + 1, h, 130, wallBase, [0, 0, 0], 0.55);
        // Arquitrabe dorado / borde cristalino 3D
        this.drawPart("box", cx, topWorldBottom + 3.5, -18, 0, 0, 0, TILE_W + 1.5, 7, 136, trimBase, trimEm, 0.8);

        if (isZotra) {
          this.drawPart("octa", cx - 14, topWorldBottom - 6, 8, 0.2, i, 0.25, 18, 32, 18, trimBase, [0.1, 0.8, 0.7], 0.3);
          this.drawPart("octa", cx + 18, topWorldBottom - 4, -22, -0.2, i * 2, -0.2, 15, 26, 15, [0.65, 0.25, 1.0], [0.4, 0.1, 0.8], 0.3);
        } else if (seg.hasColumn && seg.topH >= 26) {
          this.drawPart("cylinder", cx - 18, topWorldBottom + seg.topH * 0.5, 36, 0, 0, 0, 13, seg.topH, 13, marbleCol, [0, 0, 0], 0.35);
          this.drawPart("cylinder", cx + 18, topWorldBottom + seg.topH * 0.5, -62, 0, 0, 0, 13, seg.topH, 13, marbleCol, [0, 0, 0], 0.35);
        }
      }

      if (seg.botH > 0) {
        const floorScreenY = playH - seg.botH;
        const botWorldTop = 270 - floorScreenY;
        const h = seg.botH + 45;
        this.drawPart("box", cx, botWorldTop - h * 0.5, -20, 0, 0, 0, TILE_W + 1, h, 130, wallBase, [0, 0, 0], 0.55);
        this.drawPart("box", cx, botWorldTop - 3.5, -18, 0, 0, 0, TILE_W + 1.5, 7, 136, trimBase, trimEm, 0.8);

        if (isZotra) {
          this.drawPart("octa", cx + 12, botWorldTop + 6, 10, -0.2, i, -0.25, 18, 32, 18, trimBase, [0.1, 0.8, 0.7], 0.3);
          this.drawPart("octa", cx - 20, botWorldTop + 4, -24, 0.2, i * 2, 0.2, 15, 26, 15, [0.65, 0.25, 1.0], [0.4, 0.1, 0.8], 0.3);
        } else if (seg.hasColumn && seg.botH >= 26) {
          this.drawPart("cylinder", cx - 18, botWorldTop - seg.botH * 0.5, 36, 0, 0, 0, 13, seg.botH, 13, marbleCol, [0, 0, 0], 0.35);
          this.drawPart("cylinder", cx + 18, botWorldTop - seg.botH * 0.5, -62, 0, 0, 0, 13, seg.botH, 13, marbleCol, [0, 0, 0], 0.35);
        }
      }
    }
  }

  render(game) {
    if (!this.available) return;
    const gl = this.gl;
    const level = game.level;
    const isZotra = level.stage === 2;
    this.transparentQueue.length = 0;
    this.opaqueQueue.length = 0;

    // 1. Configurar Cámara 3D (interpolación suave entre 3D Lateral y 3D Angular "Dimensions")
    const shakeX = game.shake > 0.2 ? (Math.random() - 0.5) * game.shake : 0;
    const shakeY = game.shake > 0.2 ? (Math.random() - 0.5) * game.shake : 0;
    const pWy = 270 - game.player.y;
    const b = this.angledBlend;

    this.camEye[0] = -135 * b + shakeX;
    this.camEye[1] = (42 + pWy * 0.22) * b + shakeY;
    this.camEye[2] = 703.37 * (1 - b) + 745 * b;

    this.camCenter[0] = 15 * b + shakeX;
    this.camCenter[1] = pWy * 0.08 * b + shakeY;
    this.camCenter[2] = -18 * b;

    const fovY = (42 * Math.PI) / 180;
    mat4Perspective(this.projMat, fovY, WIDTH / HEIGHT, 15, 2200);
    mat4LookAt(this.viewMat, this.camEye, this.camCenter, [0, 1, 0]);
    mat4Multiply(this.vpMat, this.projMat, this.viewMat);

    // 2. Renderizar escena 3D al Framebuffer principal
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.sceneFBO.fbo);
    gl.viewport(0, 0, WIDTH, HEIGHT);
    if (isZotra) {
      gl.clearColor(0.05, 0.02, 0.13, 1.0);
    } else {
      gl.clearColor(0.02, 0.03, 0.1, 1.0);
    }
    gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
    gl.enable(gl.DEPTH_TEST);
    gl.disable(gl.BLEND);

    gl.useProgram(this.progScene);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.vbo);
    gl.enableVertexAttribArray(this.uScene.aPos);
    gl.enableVertexAttribArray(this.uScene.aNorm);
    gl.vertexAttribPointer(this.uScene.aPos, 3, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(this.uScene.aNorm, 3, gl.FLOAT, false, 24, 12);

    gl.uniform3fv(this.uScene.uCamPos, this.camEye);
    gl.uniform3fv(
      this.uScene.uAmbient,
      isZotra ? [0.42, 0.3, 0.58] : level.bossSpawned ? [0.48, 0.26, 0.38] : [0.36, 0.42, 0.62]
    );
    this.setupLights(game);

    // Estrellas volumétricas 3D
    for (const s of this.stars3D) {
      this.drawPart("box", s.x, s.y, s.z, 0, 0, 0, s.size * 3.2, s.size, s.size, s.tint, s.tint, 0);
    }

    // Planeta anillado 3D en el fondo lejano
    const planWx = (level.planetX - 480) * 1.25;
    const planCol = isZotra ? [0.48, 0.2, 0.85] : [0.2, 0.36, 0.82];
    const ringCol = isZotra ? [0.18, 0.92, 0.82] : [0.95, 0.76, 0.25];
    this.drawPart("sphere", planWx, 110, -390, 0, game.time * 0.12, 0, 165, 165, 165, planCol, [0.04, 0.03, 0.1], 0.3);
    this.drawPart("torus", planWx, 110, -390, 1.22, -0.22, 0, 290, 290, 38, ringCol, [0.15, 0.12, 0.04], 0.6);

    // Gran Nave Nodriza Odiseus en el horizonte 3D + secuencia gigante de despegue en Ep.01
    drawMothership3D(this, planWx * 0.45 - 120, 70, -290, 0.95, game.time, 0.42);
    if (level.stage === 1 && level.launchX > -320) {
      drawMothership3D(this, level.launchX - 480, 15, -78, 1.35, game.time, 0.55);
    }

    // Terreno volumétrico 3D
    this.renderTerrain3D(level);

    // Power-ups (Cristales octaédricos giratorios 3D)
    const puColors = {
      red: [1.0, 0.2, 0.32],
      blue: [0.0, 0.9, 1.0],
      yellow: [1.0, 0.88, 0.32],
      weapon: [0.0, 0.9, 1.0],
      speed: [0.18, 0.95, 0.64],
      shield: [1.0, 0.88, 0.4],
      missile: [1.0, 0.2, 0.65],
    };
    for (const pu of game.powerUps) {
      const c = puColors[pu.type] || puColors.weapon;
      this.drawPart(
        "octa",
        pu.x - 480,
        270 - pu.y,
        0,
        game.time * 2.5,
        game.time * 3.2,
        0,
        24,
        28,
        24,
        c,
        [c[0] * 1.4, c[1] * 1.4, c[2] * 1.4],
        0.3
      );
    }

    // Enemigos y Jefes 3D
    for (const e of game.enemies) {
      drawEnemy3D(this, e, game.time);
    }

    // Caza Elios 3D y Nono-Pod 3D
    drawElios3D(this, game.player.x - 480, 270 - game.player.y, 0, game.player, game.time);
    drawNono3D(this, game.pod.x - 480, 270 - game.pod.y, 0, game.pod, game.time);

    // Guía láser sutil en modo cámara angular para apuntar con precisión milimétrica
    if (this.angledBlend > 0.2 && game.player.alive && game.state === "playing") {
      this.drawPart(
        "box",
        game.player.x - 480 + 260,
        270 - game.player.y,
        0,
        0,
        0,
        0,
        460,
        1.4,
        1.4,
        [0.0, 0.9, 1.0],
        [0.0, 0.9, 1.2],
        0,
        0.22 * this.angledBlend
      );
    }

    // Proyectiles del jugador en 3D con alto brillo para el Bloom
    for (const blt of game.playerBullets) {
      const rgb = hexToRgb(blt.color);
      const em = [rgb[0] * 1.85, rgb[1] * 1.85, rgb[2] * 1.85];
      const wx = blt.x - 480;
      const wy = 270 - blt.y;
      if (blt.type === "wave") {
        this.drawPart("cylinder", wx, wy, 0, 0, 0, Math.PI * 0.5, blt.h, blt.w, blt.h, [1, 1, 1], em, 0, 0.88);
        this.drawPart("cylinder", wx, wy, 0, 0, 0, Math.PI * 0.5, blt.h * 0.45, blt.w * 0.95, blt.h * 0.45, [1, 1, 1], [2.2, 2.2, 2.2], 0);
      } else if (blt.type === "rebound") {
        const ang = -Math.atan2(blt.vy, blt.vx);
        this.drawPart("cylinder", wx, wy, 0, 0, 0, ang - Math.PI * 0.5, 5.5, blt.w, 5.5, rgb, em, 0);
      } else if (blt.type === "missile") {
        const ang = -Math.atan2(blt.vy, blt.vx);
        this.drawPart("cone", wx, wy, 0, 0, 0, ang - Math.PI * 0.5, 7, 16, 7, [1, 1, 1], em, 0.3);
      } else {
        this.drawPart("cylinder", wx, wy, 0, 0, 0, Math.PI * 0.5, blt.h * 1.15, blt.w, blt.h * 1.15, rgb, em, 0);
      }
    }

    // Proyectiles enemigos esféricos brillantes en 3D
    for (const eb of game.enemyBullets) {
      const rgb = hexToRgb(eb.color);
      const d = eb.radius * 2.2;
      this.drawPart("sphere", eb.x - 480, 270 - eb.y, 0, 0, 0, 0, d, d, d, [1, 1, 1], [rgb[0] * 1.9, rgb[1] * 1.9, rgb[2] * 1.9], 0);
    }

    // Partículas y ondas de choque 3D
    for (const p of game.particles.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      const rgb = hexToRgb(p.color);
      const sz = p.size * 1.35 * alpha + 0.8;
      this.drawPart("sphere", p.x - 480, 270 - p.y, 2, 0, 0, 0, sz, sz, sz, rgb, [rgb[0] * 1.6, rgb[1] * 1.6, rgb[2] * 1.6], 0);
    }
    for (const rng of game.particles.rings) {
      const alpha = Math.max(0, rng.life / rng.maxLife);
      const rgb = hexToRgb(rng.color);
      const d = rng.radius * 2;
      this.drawPart("torus", rng.x - 480, 270 - rng.y, 0, 0, 0, 0, d, d, 10, rgb, [rgb[0] * 1.7, rgb[1] * 1.7, rgb[2] * 1.7], 0, alpha * 0.75);
    }

    // 2A. Dibujar objetos opacos con shader Cel-Shading
    gl.enable(gl.CULL_FACE);
    gl.cullFace(gl.BACK);
    for (const item of this.opaqueQueue) {
      this.drawPartImmediate(
        item.meshName,
        item.tx,
        item.ty,
        item.tz,
        item.rx,
        item.ry,
        item.rz,
        item.sx,
        item.sy,
        item.sz,
        item.baseCol,
        item.emissiveCol,
        item.metallic,
        1.0
      );
    }

    // 2B. Pass de Contornos de Tinta Negra estilo Dibujo Animado (Backface Hull Outline)
    gl.useProgram(this.progOutline);
    gl.enableVertexAttribArray(this.uOutline.aPos);
    gl.enableVertexAttribArray(this.uOutline.aNorm);
    gl.vertexAttribPointer(this.uOutline.aPos, 3, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(this.uOutline.aNorm, 3, gl.FLOAT, false, 24, 12);
    gl.uniformMatrix4fv(this.uOutline.uVP, false, this.vpMat);
    gl.uniform3f(this.uOutline.uOutlineColor, 0.03, 0.04, 0.1);
    gl.cullFace(gl.FRONT);
    for (const item of this.opaqueQueue) {
      // No dibujar contorno en estrellas, haces de luz ni objetos lejanos del horizonte
      if ((item.sx < 4.0 && item.sy < 4.0) || item.tz < -95) continue;
      const mesh = this.meshes[item.meshName];
      if (!mesh) continue;
      composeTRS(this.modelMat, this.normalMat, item.tx, item.ty, item.tz, item.rx, item.ry, item.rz, item.sx, item.sy, item.sz);
      gl.uniformMatrix4fv(this.uOutline.uModel, false, this.modelMat);
      gl.uniformMatrix3fv(this.uOutline.uNormalMat, false, this.normalMat);
      gl.uniform1f(this.uOutline.uOutline, 0.95);
      gl.drawArrays(gl.TRIANGLES, mesh.first, mesh.count);
    }
    gl.disable(gl.CULL_FACE);
    gl.useProgram(this.progScene);
    gl.enableVertexAttribArray(this.uScene.aPos);
    gl.enableVertexAttribArray(this.uScene.aNorm);
    gl.vertexAttribPointer(this.uScene.aPos, 3, gl.FLOAT, false, 24, 0);
    gl.vertexAttribPointer(this.uScene.aNorm, 3, gl.FLOAT, false, 24, 12);

    // Dibujar cola de objetos translúcidos / aditivos (llamas, escudos, haces, ondas)
    if (this.transparentQueue.length > 0) {
      gl.enable(gl.BLEND);
      gl.blendFunc(gl.SRC_ALPHA, gl.ONE);
      gl.depthMask(false);
      for (const item of this.transparentQueue) {
        this.drawPartImmediate(
          item.meshName,
          item.tx,
          item.ty,
          item.tz,
          item.rx,
          item.ry,
          item.rz,
          item.sx,
          item.sy,
          item.sz,
          item.baseCol,
          item.emissiveCol,
          item.metallic,
          item.alpha
        );
      }
      gl.depthMask(true);
      gl.disable(gl.BLEND);
    }

    // 3. Post-procesado: Bright-Pass + Blur Horizontal -> Blur Vertical -> Composite con Bloom Neón
    gl.disable(gl.DEPTH_TEST);
    gl.bindBuffer(gl.ARRAY_BUFFER, this.quadVbo);

    // Paso 3A: Bright-pass + Blur H
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.pingFBO.fbo);
    gl.viewport(0, 0, this.pingFBO.w, this.pingFBO.h);
    gl.useProgram(this.progBlur);
    gl.enableVertexAttribArray(this.uBlur.aQuad);
    gl.vertexAttribPointer(this.uBlur.aQuad, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.sceneFBO.tex);
    gl.uniform1i(this.uBlur.uTex, 0);
    gl.uniform2f(this.uBlur.uStep, 1.0 / this.pingFBO.w, 0.0);
    gl.uniform1f(this.uBlur.uThreshold, 0.72);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // Paso 3B: Blur V
    gl.bindFramebuffer(gl.FRAMEBUFFER, this.pongFBO.fbo);
    gl.bindTexture(gl.TEXTURE_2D, this.pingFBO.tex);
    gl.uniform2f(this.uBlur.uStep, 0.0, 1.0 / this.pongFBO.h);
    gl.uniform1f(this.uBlur.uThreshold, 0.0);
    gl.drawArrays(gl.TRIANGLES, 0, 6);

    // Paso 3C: Composición final a pantalla (#gl-canvas)
    gl.bindFramebuffer(gl.FRAMEBUFFER, null);
    gl.viewport(0, 0, WIDTH, HEIGHT);
    gl.useProgram(this.progComp);
    gl.enableVertexAttribArray(this.uComp.aQuad);
    gl.vertexAttribPointer(this.uComp.aQuad, 2, gl.FLOAT, false, 0, 0);
    gl.activeTexture(gl.TEXTURE0);
    gl.bindTexture(gl.TEXTURE_2D, this.sceneFBO.tex);
    gl.uniform1i(this.uComp.uScene, 0);
    gl.activeTexture(gl.TEXTURE1);
    gl.bindTexture(gl.TEXTURE_2D, this.pongFBO.tex);
    gl.uniform1i(this.uComp.uBloom, 1);
    gl.uniform1f(this.uComp.uHyperFlash, game.hyperFlash);
    gl.drawArrays(gl.TRIANGLES, 0, 6);
  }
}
