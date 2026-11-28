// Utilidades matemáticas 3D ligeras (Float32Array sin dependencias externas) y generadores de mallas

export function mat4Create() {
  const m = new Float32Array(16);
  m[0] = 1;
  m[5] = 1;
  m[10] = 1;
  m[15] = 1;
  return m;
}

export function mat4Identity(out) {
  out.fill(0);
  out[0] = 1;
  out[5] = 1;
  out[10] = 1;
  out[15] = 1;
  return out;
}

export function mat4Multiply(out, a, b) {
  const a00 = a[0], a01 = a[1], a02 = a[2], a03 = a[3];
  const a10 = a[4], a11 = a[5], a12 = a[6], a13 = a[7];
  const a20 = a[8], a21 = a[9], a22 = a[10], a23 = a[11];
  const a30 = a[12], a31 = a[13], a32 = a[14], a33 = a[15];

  let b0 = b[0], b1 = b[1], b2 = b[2], b3 = b[3];
  out[0] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
  out[1] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
  out[2] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
  out[3] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;

  b0 = b[4]; b1 = b[5]; b2 = b[6]; b3 = b[7];
  out[4] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
  out[5] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
  out[6] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
  out[7] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;

  b0 = b[8]; b1 = b[9]; b2 = b[10]; b3 = b[11];
  out[8] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
  out[9] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
  out[10] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
  out[11] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;

  b0 = b[12]; b1 = b[13]; b2 = b[14]; b3 = b[15];
  out[12] = b0 * a00 + b1 * a10 + b2 * a20 + b3 * a30;
  out[13] = b0 * a01 + b1 * a11 + b2 * a21 + b3 * a31;
  out[14] = b0 * a02 + b1 * a12 + b2 * a22 + b3 * a32;
  out[15] = b0 * a03 + b1 * a13 + b2 * a23 + b3 * a33;
  return out;
}

export function mat4Perspective(out, fovy, aspect, near, far) {
  const f = 1.0 / Math.tan(fovy * 0.5);
  out.fill(0);
  out[0] = f / aspect;
  out[5] = f;
  out[10] = (far + near) / (near - far);
  out[11] = -1;
  out[14] = (2 * far * near) / (near - far);
  return out;
}

export function mat4LookAt(out, eye, center, up) {
  let zx = eye[0] - center[0];
  let zy = eye[1] - center[1];
  let zz = eye[2] - center[2];
  let len = Math.hypot(zx, zy, zz) || 1;
  zx /= len; zy /= len; zz /= len;

  let xx = up[1] * zz - up[2] * zy;
  let xy = up[2] * zx - up[0] * zz;
  let xz = up[0] * zy - up[1] * zx;
  len = Math.hypot(xx, xy, xz) || 1;
  xx /= len; xy /= len; xz /= len;

  const yx = zy * xz - zz * xy;
  const yy = zz * xx - zx * xz;
  const yz = zx * xy - zy * xx;

  out[0] = xx; out[1] = yx; out[2] = zx; out[3] = 0;
  out[4] = xy; out[5] = yy; out[6] = zy; out[7] = 0;
  out[8] = xz; out[9] = yz; out[10] = zz; out[11] = 0;
  out[12] = -(xx * eye[0] + xy * eye[1] + xz * eye[2]);
  out[13] = -(yx * eye[0] + yy * eye[1] + yz * eye[2]);
  out[14] = -(zx * eye[0] + zy * eye[1] + zz * eye[2]);
  out[15] = 1;
  return out;
}

// Construye matriz TRS (Traslación + Rotación Z->Y->X + Escala) y matriz normal 3x3 inversa-transpuesta
export function composeTRS(outModel, outNormal3, tx, ty, tz, rx, ry, rz, sx, sy, sz) {
  const cx = Math.cos(rx), srx = Math.sin(rx);
  const cy = Math.cos(ry), sry = Math.sin(ry);
  const cz = Math.cos(rz), srz = Math.sin(rz);

  // R = Rz * Ry * Rx
  const r00 = cz * cy;
  const r01 = cz * sry * srx - srz * cx;
  const r02 = cz * sry * cx + srz * srx;

  const r10 = srz * cy;
  const r11 = srz * sry * srx + cz * cx;
  const r12 = srz * sry * cx - cz * srx;

  const r20 = -sry;
  const r21 = cy * srx;
  const r22 = cy * cx;

  outModel[0] = r00 * sx;
  outModel[1] = r10 * sx;
  outModel[2] = r20 * sx;
  outModel[3] = 0;

  outModel[4] = r01 * sy;
  outModel[5] = r11 * sy;
  outModel[6] = r21 * sy;
  outModel[7] = 0;

  outModel[8] = r02 * sz;
  outModel[9] = r12 * sz;
  outModel[10] = r22 * sz;
  outModel[11] = 0;

  outModel[12] = tx;
  outModel[13] = ty;
  outModel[14] = tz;
  outModel[15] = 1;

  // Para normales con escala no uniforme: R * diag(1/sx, 1/sy, 1/sz)
  const isx = sx !== 0 ? 1 / sx : 1;
  const isy = sy !== 0 ? 1 / sy : 1;
  const isz = sz !== 0 ? 1 / sz : 1;

  outNormal3[0] = r00 * isx;
  outNormal3[1] = r10 * isx;
  outNormal3[2] = r20 * isx;
  outNormal3[3] = r01 * isy;
  outNormal3[4] = r11 * isy;
  outNormal3[5] = r21 * isy;
  outNormal3[6] = r02 * isz;
  outNormal3[7] = r12 * isz;
  outNormal3[8] = r22 * isz;
}

// Generadores de primitivas centradas en el origen (formato entrelazado: px, py, pz, nx, ny, nz)
function pushTri(arr, ax, ay, az, bx, by, bz, cx, cy, cz, nx, ny, nz) {
  arr.push(ax, ay, az, nx, ny, nz, bx, by, bz, nx, ny, nz, cx, cy, cz, nx, ny, nz);
}

export function buildBox() {
  const v = [];
  const faces = [
    { n: [0, 0, 1], p: [[-0.5, -0.5, 0.5], [0.5, -0.5, 0.5], [0.5, 0.5, 0.5], [-0.5, 0.5, 0.5]] },
    { n: [0, 0, -1], p: [[0.5, -0.5, -0.5], [-0.5, -0.5, -0.5], [-0.5, 0.5, -0.5], [0.5, 0.5, -0.5]] },
    { n: [0, 1, 0], p: [[-0.5, 0.5, 0.5], [0.5, 0.5, 0.5], [0.5, 0.5, -0.5], [-0.5, 0.5, -0.5]] },
    { n: [0, -1, 0], p: [[-0.5, -0.5, -0.5], [0.5, -0.5, -0.5], [0.5, -0.5, 0.5], [-0.5, -0.5, 0.5]] },
    { n: [1, 0, 0], p: [[0.5, -0.5, 0.5], [0.5, -0.5, -0.5], [0.5, 0.5, -0.5], [0.5, 0.5, 0.5]] },
    { n: [-1, 0, 0], p: [[-0.5, -0.5, -0.5], [-0.5, -0.5, 0.5], [-0.5, 0.5, 0.5], [-0.5, 0.5, -0.5]] },
  ];
  for (const f of faces) {
    const [a, b, c, d] = f.p;
    const [nx, ny, nz] = f.n;
    pushTri(v, a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], nx, ny, nz);
    pushTri(v, a[0], a[1], a[2], c[0], c[1], c[2], d[0], d[1], d[2], nx, ny, nz);
  }
  return new Float32Array(v);
}

export function buildSphere(latBands = 14, lonBands = 20) {
  const v = [];
  for (let lat = 0; lat < latBands; lat++) {
    const t1 = (lat * Math.PI) / latBands;
    const t2 = ((lat + 1) * Math.PI) / latBands;
    const st1 = Math.sin(t1), ct1 = Math.cos(t1);
    const st2 = Math.sin(t2), ct2 = Math.cos(t2);

    for (let lon = 0; lon < lonBands; lon++) {
      const p1 = (lon * 2 * Math.PI) / lonBands;
      const p2 = ((lon + 1) * 2 * Math.PI) / lonBands;
      const sp1 = Math.sin(p1), cp1 = Math.cos(p1);
      const sp2 = Math.sin(p2), cp2 = Math.cos(p2);

      const n1 = [cp1 * st1, ct1, sp1 * st1];
      const n2 = [cp1 * st2, ct2, sp1 * st2];
      const n3 = [cp2 * st2, ct2, sp2 * st2];
      const n4 = [cp2 * st1, ct1, sp2 * st1];

      v.push(
        n1[0] * 0.5, n1[1] * 0.5, n1[2] * 0.5, n1[0], n1[1], n1[2],
        n2[0] * 0.5, n2[1] * 0.5, n2[2] * 0.5, n2[0], n2[1], n2[2],
        n3[0] * 0.5, n3[1] * 0.5, n3[2] * 0.5, n3[0], n3[1], n3[2],

        n1[0] * 0.5, n1[1] * 0.5, n1[2] * 0.5, n1[0], n1[1], n1[2],
        n3[0] * 0.5, n3[1] * 0.5, n3[2] * 0.5, n3[0], n3[1], n3[2],
        n4[0] * 0.5, n4[1] * 0.5, n4[2] * 0.5, n4[0], n4[1], n4[2]
      );
    }
  }
  return new Float32Array(v);
}

// Cilindro / Cono orientado en el eje Y (-0.5..+0.5). topRatio = 0 crea un cono apuntando a +Y.
export function buildCylinder(segs = 16, topRatio = 1.0) {
  const v = [];
  const rBot = 0.5;
  const rTop = 0.5 * topRatio;
  const slopeY = (rBot - rTop);
  const nLen = Math.hypot(1, slopeY);

  for (let i = 0; i < segs; i++) {
    const a1 = (i * 2 * Math.PI) / segs;
    const a2 = ((i + 1) * 2 * Math.PI) / segs;
    const c1 = Math.cos(a1), s1 = Math.sin(a1);
    const c2 = Math.cos(a2), s2 = Math.sin(a2);

    const nx1 = c1 / nLen, ny = slopeY / nLen, nz1 = s1 / nLen;
    const nx2 = c2 / nLen, nz2 = s2 / nLen;

    v.push(
      c1 * rBot, -0.5, s1 * rBot, nx1, ny, nz1,
      c2 * rBot, -0.5, s2 * rBot, nx2, ny, nz2,
      c2 * rTop, 0.5, s2 * rTop, nx2, ny, nz2,

      c1 * rBot, -0.5, s1 * rBot, nx1, ny, nz1,
      c2 * rTop, 0.5, s2 * rTop, nx2, ny, nz2,
      c1 * rTop, 0.5, s1 * rTop, nx1, ny, nz1
    );

    // Tapas
    if (rTop > 0.001) {
      pushTri(v, 0, 0.5, 0, c2 * rTop, 0.5, s2 * rTop, c1 * rTop, 0.5, s1 * rTop, 0, 1, 0);
    }
    pushTri(v, 0, -0.5, 0, c1 * rBot, -0.5, s1 * rBot, c2 * rBot, -0.5, s2 * rBot, 0, -1, 0);
  }
  return new Float32Array(v);
}

// Toroide en el plano XY (ideal para el gran anillo del Odiseus y cúpulas)
export function buildTorus(majorR = 0.5, tubeR = 0.12, majorSegs = 28, tubeSegs = 14) {
  const v = [];
  for (let i = 0; i < majorSegs; i++) {
    const u1 = (i * 2 * Math.PI) / majorSegs;
    const u2 = ((i + 1) * 2 * Math.PI) / majorSegs;
    const cu1 = Math.cos(u1), su1 = Math.sin(u1);
    const cu2 = Math.cos(u2), su2 = Math.sin(u2);

    for (let j = 0; j < tubeSegs; j++) {
      const w1 = (j * 2 * Math.PI) / tubeSegs;
      const w2 = ((j + 1) * 2 * Math.PI) / tubeSegs;
      const cw1 = Math.cos(w1), sw1 = Math.sin(w1);
      const cw2 = Math.cos(w2), sw2 = Math.sin(w2);

      const pt = (cu, su, cw, sw) => ({
        x: (majorR + tubeR * cw) * cu,
        y: (majorR + tubeR * cw) * su,
        z: tubeR * sw,
        nx: cw * cu,
        ny: cw * su,
        nz: sw,
      });

      const p1 = pt(cu1, su1, cw1, sw1);
      const p2 = pt(cu2, su2, cw1, sw1);
      const p3 = pt(cu2, su2, cw2, sw2);
      const p4 = pt(cu1, su1, cw2, sw2);

      v.push(
        p1.x, p1.y, p1.z, p1.nx, p1.ny, p1.nz,
        p2.x, p2.y, p2.z, p2.nx, p2.ny, p2.nz,
        p3.x, p3.y, p3.z, p3.nx, p3.ny, p3.nz,

        p1.x, p1.y, p1.z, p1.nx, p1.ny, p1.nz,
        p3.x, p3.y, p3.z, p3.nx, p3.ny, p3.nz,
        p4.x, p4.y, p4.z, p4.nx, p4.ny, p4.nz
      );
    }
  }
  return new Float32Array(v);
}

// Octaedro facetado (cristales de Zotra, prismas orbitales y núcleos)
export function buildOctahedron() {
  const v = [];
  const top = [0, 0.5, 0];
  const bot = [0, -0.5, 0];
  const ring = [
    [0.5, 0, 0],
    [0, 0, 0.5],
    [-0.5, 0, 0],
    [0, 0, -0.5],
  ];
  const faceTri = (a, b, c) => {
    const ux = b[0] - a[0], uy = b[1] - a[1], uz = b[2] - a[2];
    const vx = c[0] - a[0], vy = c[1] - a[1], vz = c[2] - a[2];
    let nx = uy * vz - uz * vy;
    let ny = uz * vx - ux * vz;
    let nz = ux * vy - uy * vx;
    const l = Math.hypot(nx, ny, nz) || 1;
    pushTri(v, a[0], a[1], a[2], b[0], b[1], b[2], c[0], c[1], c[2], nx / l, ny / l, nz / l);
  };
  for (let i = 0; i < 4; i++) {
    const r1 = ring[i];
    const r2 = ring[(i + 1) % 4];
    faceTri(top, r2, r1);
    faceTri(bot, r1, r2);
  }
  return new Float32Array(v);
}
