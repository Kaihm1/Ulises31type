// Modelos 3D multi-pieza inspirados en Ulises 31 y R-Type Dimensions III
// r.drawPart(mesh, tx, ty, tz, rx, ry, rz, sx, sy, sz, baseCol, emissiveCol, metallic, alpha)

const C = {
  crimson: [0.9, 0.16, 0.22],
  crimsonDark: [0.58, 0.08, 0.14],
  white: [0.95, 0.97, 1.0],
  silver: [0.74, 0.8, 0.93],
  steelBlue: [0.22, 0.34, 0.66],
  darkSteel: [0.11, 0.17, 0.36],
  cobalt: [0.18, 0.44, 0.95],
  skyBlue: [0.2, 0.68, 1.0],
  cyan: [0.0, 0.9, 1.0],
  gold: [0.96, 0.77, 0.26],
  goldDark: [0.68, 0.5, 0.1],
  magenta: [1.0, 0.18, 0.58],
  orange: [1.0, 0.45, 0.14],
  nonoGreen: [0.26, 0.76, 0.3],
  purple: [0.38, 0.16, 0.68],
  purpleDark: [0.2, 0.08, 0.38],
  teal: [0.18, 0.95, 0.84],
  black: [0.04, 0.05, 0.11],
  none: [0, 0, 0],
};

// 1. EL CAZA DE ULISES (ELIOS) EN 3D — Proa roja/blanca, cabina azul, cúpula central con aro blanco y alas delta
export function drawElios3D(r, wx, wy, wz, player, time) {
  if (!player.alive) return;
  if (player.invuln > 0 && Math.floor(time * 16) % 2 === 0) return;

  // Alabeo 3D (roll en eje X) e inclinación (pitch en eje Z) al maniobrar
  const roll = -player.vy * 0.0018;
  const pitch = -player.tilt;
  const s = player.splitBlend > 0.5 ? 0.88 : 1.0;

  // Fuselaje central rojo carmesí
  r.drawPart("box", wx - 2 * s, wy, wz, roll, 0, pitch, 34 * s, 9 * s, 14 * s, C.crimson, C.none, 0.55);
  // Placas laterales blancas (línea del póster)
  r.drawPart("box", wx + 2 * s, wy, wz, roll, 0, pitch, 28 * s, 3.5 * s, 16 * s, C.white, C.none, 0.4);

  // Morro cónico largo apuntando a +X (rotZ = -PI/2 lleva +Y a +X)
  r.drawPart("cone", wx + 23 * s, wy, wz, roll, 0, pitch - Math.PI * 0.5, 11 * s, 26 * s, 13 * s, C.crimson, C.none, 0.6);
  r.drawPart("cone", wx + 31 * s, wy, wz, roll, 0, pitch - Math.PI * 0.5, 4.5 * s, 10 * s, 5.5 * s, C.white, [0.1, 0.12, 0.18], 0.7);

  // Cabina alargada azul cobalto brillante
  r.drawPart("sphere", wx + 13 * s, wy + 3.6 * s, wz, roll, 0, pitch, 19 * s, 6.5 * s, 8.5 * s, C.cobalt, [0.05, 0.22, 0.5], 0.85);

  // Cúpula azul central con collar blanco (sello de identidad del Elios)
  r.drawPart("torus", wx - 3 * s, wy + 4.8 * s, wz, Math.PI * 0.5 + roll, 0, pitch, 13 * s, 13 * s, 9 * s, C.white, C.none, 0.5);
  r.drawPart("sphere", wx - 3 * s, wy + 5.6 * s, wz, roll, 0, pitch, 10.5 * s, 7.5 * s, 10.5 * s, C.cobalt, [0.06, 0.26, 0.65], 0.85);

  // Alas delta barridas en 3D (extendiéndose en Z) y estabilizadores verticales
  const wingZ = 18 * s;
  r.drawPart("box", wx - 9 * s, wy - 1 * s, wz, roll, 0, pitch, 20 * s, 2.5 * s, wingZ * 2, C.crimson, C.none, 0.55);
  r.drawPart("box", wx - 7 * s, wy - 0.5 * s, wz, roll, 0, pitch, 10 * s, 2.8 * s, wingZ * 1.7, C.white, C.none, 0.4);
  // Derivas traseras inclinadas
  r.drawPart("box", wx - 16 * s, wy + 7.5 * s, wz + 7 * s, roll + 0.35, 0, pitch + 0.3, 13 * s, 11 * s, 2.4 * s, C.crimson, C.none, 0.5);
  r.drawPart("box", wx - 16 * s, wy + 7.5 * s, wz - 7 * s, roll - 0.35, 0, pitch + 0.3, 13 * s, 11 * s, 2.4 * s, C.crimson, C.none, 0.5);
  r.drawPart("box", wx - 16 * s, wy - 7.0 * s, wz, roll, 0, pitch - 0.3, 12 * s, 9 * s, 2.4 * s, C.crimsonDark, C.none, 0.5);

  // Toberas gemelas azules + llamas de plasma 3D (emiten bloom intenso)
  const flameLen = (16 + Math.sin(time * 45) * 5) * s;
  for (const dz of [-4.5 * s, 4.5 * s]) {
    r.drawPart("cylinder", wx - 20 * s, wy, wz + dz, 0, 0, Math.PI * 0.5, 6 * s, 7 * s, 6 * s, C.cobalt, [0.05, 0.15, 0.4], 0.8);
    r.drawPart(
      "cone",
      wx - 22 * s - flameLen * 0.45,
      wy,
      wz + dz,
      0,
      0,
      Math.PI * 0.5,
      5.5 * s,
      flameLen,
      5.5 * s,
      C.white,
      [0.2, 1.35, 1.8],
      0.0,
      0.9
    );
  }

  // Orbe de carga Wave / Hyper Cannon en la proa
  const cr = player.chargeRatio;
  const hr = player.hyperRatio;
  if (cr > 0.05) {
    const pulse = 1 + Math.sin(time * (hr > 0 ? 46 : 30)) * 0.18;
    const rad = (9 + cr * 16 + hr * 14) * pulse;
    const em = hr >= 0.95 ? [2.2, 0.35, 1.5] : hr > 0 ? [2.0, 1.5, 0.3] : [0.3, 1.5, 1.9];
    r.drawPart("sphere", wx + 35 * s, wy, wz, 0, time * 5, 0, rad, rad, rad, C.white, em, 0.0, 0.85);
  }

  // Escudo de Atenea 3D translúcido
  if (player.hasShield) {
    const sp = 54 + Math.sin(time * 8) * 3;
    r.drawPart("octa", wx, wy, wz, time * 1.4, time * 2.1, 0, sp, sp, sp, C.cyan, [0.0, 0.65, 0.9], 0.2, 0.26);
  }

  // Módulos laterales desplegados (Dardo y Viracocha — Formación 3 Naves de Ulises 31)
  if (player.splitBlend > 0.08) {
    for (const m of player.getWingModules()) {
      const mx = m.x - 480;
      const my = 270 - m.y;
      const mz = m.role === "top" ? -12 * player.splitBlend : 12 * player.splitBlend;
      r.drawPart("box", mx - 2, my, mz, roll, 0, 0, 18, 5, 10, C.crimson, C.none, 0.5);
      r.drawPart("cone", mx + 12, my, mz, 0, 0, -Math.PI * 0.5, 6, 12, 7, C.white, C.none, 0.5);
      r.drawPart("sphere", mx + 2, my + 2.5, mz, 0, 0, 0, 8, 4, 5, C.cobalt, [0.1, 0.5, 1.1], 0.8);
      r.drawPart("cone", mx - 14, my, mz, 0, 0, Math.PI * 0.5, 4, 10, 4, C.cyan, [0.1, 1.1, 1.5], 0, 0.85);
    }
  }
}

// 2. NONO-POD EN 3D — Cuerpo rojo, cara verde, ojos blancos, orejas naranjas, antena y campo hexagonal
export function drawNono3D(r, wx, wy, wz, pod, time) {
  const dir = pod.state === "attached_back" ? -1 : 1;
  const bob = Math.sin(time * 7) * 1.5;

  // Cabeza y torso esféricos rojos
  r.drawPart("sphere", wx, wy + 3 + bob, wz, 0, 0, 0, 21, 20, 20, C.crimson, [0.12, 0.02, 0.02], 0.45);
  r.drawPart("sphere", wx - dir * 3, wy - 9 + bob, wz, 0, 0, 0, 14, 12, 13, C.crimsonDark, C.none, 0.45);

  // Placa facial verde característica de Nono
  r.drawPart("sphere", wx + dir * 5.5, wy + 3 + bob, wz, 0, 0, 0, 13, 13, 15, C.nonoGreen, [0.06, 0.25, 0.08], 0.25);

  // Ojos blancos expresivos + pupilas
  for (const dz of [-3.2, 3.2]) {
    r.drawPart("sphere", wx + dir * 10.5, wy + 4 + bob, wz + dz, 0, 0, 0, 4.2, 5.2, 4.2, C.white, [0.3, 0.3, 0.35], 0.1);
    r.drawPart("sphere", wx + dir * 12.2, wy + 4 + bob, wz + dz, 0, 0, 0, 2.0, 2.4, 2.0, C.black, C.none, 0.1);
  }

  // Orejas circulares naranja-dorado
  for (const dz of [-10.2, 10.2]) {
    r.drawPart("cylinder", wx, wy + 3 + bob, wz + dz, Math.PI * 0.5, 0, 0, 7.5, 3.2, 7.5, C.gold, [0.25, 0.15, 0.0], 0.6);
  }

  // Antena superior con punta luminosa
  r.drawPart("cylinder", wx - dir * 2, wy + 15 + bob, wz, 0, 0, dir * 0.2, 2.2, 8, 2.2, C.crimson, C.none, 0.5);
  r.drawPart("sphere", wx - dir * 3, wy + 19.5 + bob, wz, 0, 0, 0, 4.8, 4.8, 4.8, C.cyan, [0.2, 1.3, 1.6], 0.2);

  // Escudo Force energético al absorber disparos
  const shieldAlpha = pod.shieldFlash > 0 ? 0.42 : 0.14;
  const shieldEm = pod.shieldFlash > 0 ? [0.2, 1.6, 2.0] : [0.0, 0.45, 0.7];
  r.drawPart("octa", wx, wy + bob, wz, time * 2.2, time * 3.1, 0, 34, 34, 34, C.cyan, shieldEm, 0.1, shieldAlpha);
}

// 3. GRAN NAVE NODRIZA ODISEUS EN 3D (Anillo metálico azul + Iris central verde esmeralda)
export function drawMothership3D(r, wx, wy, wz, scale, time, tiltY = 0.38) {
  const rx = -0.16;
  const ry = tiltY + Math.sin(time * 0.35) * 0.08;
  const rz = -0.12;

  // Gran anillo exterior azul-acero
  r.drawPart("torus", wx, wy, wz, rx, ry, rz, 220 * scale, 240 * scale, 180 * scale, C.steelBlue, [0.03, 0.06, 0.14], 0.75);
  // Segundo aro interior de detalle dorado/plateado
  r.drawPart("torus", wx, wy, wz, rx, ry, rz, 178 * scale, 194 * scale, 110 * scale, C.silver, C.none, 0.8);

  // Aletas estabilizadoras superior e inferior + mástil central
  r.drawPart("box", wx, wy + 132 * scale, wz, rx, ry, rz, 26 * scale, 48 * scale, 16 * scale, C.darkSteel, C.none, 0.7);
  r.drawPart("box", wx, wy - 132 * scale, wz, rx, ry, rz, 26 * scale, 48 * scale, 16 * scale, C.darkSteel, C.none, 0.7);
  r.drawPart("cylinder", wx, wy, wz, rx, ry, rz, 12 * scale, 210 * scale, 12 * scale, C.steelBlue, C.none, 0.7);
  r.drawPart("cylinder", wx, wy, wz, rx, ry, rz + Math.PI * 0.5, 9 * scale, 195 * scale, 9 * scale, C.steelBlue, C.none, 0.7);

  // Cúpula central + OJO VERDE ESMERALDA LUMINOSO DEL ODISEUS (emite bloom verde icónico)
  r.drawPart("sphere", wx, wy, wz + 4 * scale, 0, 0, 0, 74 * scale, 74 * scale, 64 * scale, C.darkSteel, C.none, 0.8);
  r.drawPart("sphere", wx + 6 * scale, wy, wz + 14 * scale, 0, 0, 0, 52 * scale, 52 * scale, 42 * scale, [0.35, 1.0, 0.4], [0.45, 1.65, 0.45], 0.1);
}

// 4. ENEMIGOS Y JEFES EN 3D
export function drawEnemy3D(r, e, time) {
  const wx = e.x - 480;
  const wy = 270 - e.y;
  const flashEm = e.flash > 0 ? [1.6, 1.6, 1.6] : null;

  if (e.kind === "trident") {
    const bank = Math.cos(e.t * 4.2 + e.phase) * 0.45;
    // Fuselaje celeste + travesaño de tridente + 3 puntas láser rojas mirando a -X
    r.drawPart("box", wx + 4, wy, 0, bank, 0, 0, 34, 7, 12, C.skyBlue, flashEm || C.none, 0.65);
    r.drawPart("box", wx - 4, wy, 0, bank, 0, 0, 7, 30, 9, C.skyBlue, flashEm || C.none, 0.65);
    for (const dy of [-13, 0, 13]) {
      const py = dy * Math.cos(bank);
      const pz = dy * Math.sin(bank);
      r.drawPart("box", wx - 14, wy + py, pz, bank, 0, 0, 18, 4, 4.5, C.silver, flashEm || C.none, 0.7);
      r.drawPart("cone", wx - 27, wy + py, pz, 0, 0, Math.PI * 0.5, 4.5, 11, 4.5, C.crimson, flashEm || [1.6, 0.35, 0.1], 0.2);
    }
    // Llama trasera magenta/naranja
    const fl = 14 + Math.sin(time * 38 + e.phase) * 4;
    r.drawPart("cone", wx + 26, wy, 0, 0, 0, -Math.PI * 0.5, 6, fl, 6, C.magenta, [1.6, 0.3, 0.9], 0, 0.88);
    return;
  }

  if (e.kind === "sphere") {
    r.drawPart("sphere", wx, wy, 0, 0, e.t * 2, 0, 36, 36, 36, C.steelBlue, flashEm || C.none, 0.75);
    r.drawPart("torus", wx, wy, 0, Math.PI * 0.42, e.t * 2.4, 0.2, 42, 42, 14, C.cyan, [0.1, 1.2, 1.5], 0.3);
    r.drawPart("sphere", wx - 15, wy, 4, 0, 0, 0, 12, 12, 10, C.orange, [1.6, 0.55, 0.1], 0.1);
    if (e.drop) {
      r.drawPart("torus", wx, wy, 0, 0, time * 3, 0, 50, 50, 8, C.gold, [1.1, 0.85, 0.2], 0.4);
    }
    return;
  }

  if (e.kind === "siren") {
    r.drawPart("cone", wx - 6, wy, 0, 0, 0, Math.PI * 0.5, 14, 38, 14, C.white, flashEm || C.none, 0.6);
    r.drawPart("sphere", wx - 2, wy, 6, 0, 0, 0, 13, 13, 10, C.magenta, [1.5, 0.2, 0.9], 0.2);
    // Alas de cristal cian luminosas
    const flap = Math.sin(e.t * 6) * 0.25;
    r.drawPart("octa", wx + 8, wy + 16, 0, flap, 0.2, -0.45, 28, 34, 8, C.cyan, [0.15, 1.2, 1.6], 0.3, 0.85);
    r.drawPart("octa", wx + 8, wy - 16, 0, -flap, -0.2, 0.45, 28, 34, 8, C.cyan, [0.15, 1.2, 1.6], 0.3, 0.85);
    return;
  }

  if (e.kind === "zotra_sentinel") {
    r.drawPart("octa", wx, wy, 0, e.t * 1.2, 0, Math.PI * 0.5, 42, 48, 30, C.purple, flashEm || [0.15, 0.05, 0.3], 0.65);
    for (const dy of [-16, 16]) {
      r.drawPart("octa", wx + 6, wy + dy, 0, 0, e.t * 2, 0.4, 14, 24, 14, C.teal, [0.2, 1.4, 1.2], 0.2);
    }
    r.drawPart("cone", wx - 24, wy, 0, 0, 0, Math.PI * 0.5, 9, 18, 9, C.magenta, [1.4, 0.3, 1.5], 0.2);
    return;
  }

  if (e.kind === "turret") {
    const dirY = e.onCeiling ? -1 : 1;
    r.drawPart("box", wx, wy + dirY * 10, 0, 0, 0, 0, 38, 12, 34, C.white, flashEm || C.none, 0.35);
    r.drawPart("sphere", wx, wy, 0, 0, 0, 0, 24, 24, 24, C.steelBlue, flashEm || C.none, 0.7);
    const ca = -e.aimAngle;
    r.drawPart("cylinder", wx + Math.cos(e.aimAngle) * 12, wy - Math.sin(e.aimAngle) * 12, 0, 0, 0, ca - Math.PI * 0.5, 6, 22, 6, C.gold, [0.4, 0.3, 0.05], 0.8);
    return;
  }

  if (e.kind === "gate") {
    const topY = 270 - e.ceilY;
    const botY = 270 - e.floorY;
    const span = Math.max(20, topY - botY);
    const midY = (topY + botY) * 0.5;
    const col = e.isCrystal ? C.teal : C.crimson;
    const em = e.isCrystal ? [0.2, 1.5, 1.3] : [1.7, 0.2, 0.4];

    // Pilares blindados 3D arriba y abajo
    r.drawPart("box", wx, topY - 17, 0, 0, 0, 0, 34, 34, 48, e.isCrystal ? C.purple : C.steelBlue, C.none, 0.7);
    r.drawPart("box", wx, botY + 17, 0, 0, 0, 0, 34, 34, 48, e.isCrystal ? C.purple : C.steelBlue, C.none, 0.7);
    // Barrera láser vertical + cerradura central 3D
    r.drawPart("cylinder", wx, midY, 0, 0, 0, 0, 9, span, 9, col, em, 0.0, 0.65);
    r.drawPart("torus", wx, wy, 0, 0, time * 2.5, 0, 36, 36, 16, C.gold, C.none, 0.8);
    r.drawPart("octa", wx, wy, 0, time * 3, time * 2, 0, 24, 24, 24, col, flashEm || em, 0.2);
    return;
  }

  if (e.kind === "cyclops") {
    // COLOSO 3D DEL CÍCLOPE MECÁNICO (Casco griego de acero/oro + Ojo único ardiente + Conductos)
    const helmCol = e.phase2 ? C.purpleDark : C.darkSteel;
    r.drawPart("sphere", wx + 10, wy, 0, 0, 0, 0, 118, 128, 112, helmCol, flashEm || C.none, 0.78);
    // Cresta espartana/olímpica dorada superior
    r.drawPart("box", wx + 18, wy + 68, 0, 0, 0, -0.18, 76, 32, 18, C.gold, [0.35, 0.25, 0.04], 0.85);
    // Carrilleras acorazadas y peto inferior
    r.drawPart("box", wx - 6, wy - 36, 36, 0.15, 0.2, 0, 62, 48, 22, C.steelBlue, flashEm || C.none, 0.75);
    r.drawPart("box", wx - 6, wy - 36, -36, -0.15, -0.2, 0, 62, 48, 22, C.steelBlue, flashEm || C.none, 0.75);
    r.drawPart("torus", wx - 24, wy + 10, 0, 0, Math.PI * 0.45, 0, 56, 56, 18, C.gold, [0.3, 0.2, 0.02], 0.85);

    // OJO ÚNICO HIPNÓTICO EN 3D
    const eyeEm = e.phase2 || e.state === "charging" || e.state === "beam" ? [2.5, 0.25, 0.5] : [2.1, 0.65, 0.1];
    r.drawPart("sphere", wx - 32, wy + 10, 0, 0, 0, 0, 36, 36, 34, C.crimson, flashEm || eyeEm, 0.1);

    // Conductos traseros hacia el muro del templo
    for (const dy of [-40, 0, 40]) {
      r.drawPart("cylinder", wx + 95, wy + dy, -18, 0, 0, Math.PI * 0.5, 14, 130, 14, C.steelBlue, C.none, 0.7);
    }

    // Rayo del Cíclope volumétrico 3D
    if (e.state === "charging") {
      r.drawPart("cylinder", wx - 480, wy, 0, 0, 0, Math.PI * 0.5, 5, 920, 5, C.crimson, [1.8, 0.2, 0.4], 0, 0.5);
    } else if (e.state === "beam") {
      const bh = e.phase2 ? 56 : 44;
      r.drawPart("cylinder", wx - 480, wy, 0, 0, 0, Math.PI * 0.5, bh, 920, bh, C.crimson, [2.4, 0.3, 0.9], 0, 0.78);
      r.drawPart("cylinder", wx - 480, wy, 0, 0, 0, Math.PI * 0.5, bh * 0.42, 920, bh * 0.42, C.white, [2.2, 2.0, 2.2], 0, 0.95);
    }
    return;
  }

  if (e.kind === "zotra_boss") {
    // FORTALEZA-HECHICERA DE CRISTAL DE ZOTRA EN 3D
    r.drawPart("octa", wx + 8, wy, 0, 0, time * 0.4, Math.PI * 0.5, 125, 145, 110, C.purple, flashEm || [0.15, 0.04, 0.28], 0.7);
    // Corona dorada y agujas de cristal turquesa
    r.drawPart("torus", wx + 4, wy + 52, 0, Math.PI * 0.5, 0, 0.15, 68, 68, 16, C.gold, [0.45, 0.35, 0.05], 0.85);
    for (const [ox, oy, oz, rz] of [[15, 65, 0, -0.2], [35, 48, 28, -0.5], [35, 48, -28, -0.5], [18, -58, 0, 0.35]]) {
      r.drawPart("octa", wx + ox, wy + oy, oz, 0, time * 0.8, rz, 26, 68, 26, C.teal, [0.2, 1.5, 1.35], 0.25, 0.9);
    }
    // Núcleo central magenta luminoso
    const coreEm = e.phase2 ? [2.5, 0.3, 1.8] : [1.9, 0.25, 1.4];
    r.drawPart("sphere", wx - 22, wy, 12, 0, 0, 0, 44, 44, 44, C.magenta, flashEm || coreEm, 0.1);

    // 3 Prismas orbitales girando en 3D real (incluyendo profundidad Z)
    for (let k = 0; k < 3; k++) {
      const ang = e.orbitAngle + (Math.PI * 2 * k) / 3;
      const px = wx + Math.cos(ang) * 86;
      const py = wy - Math.sin(ang) * 76;
      const pz = Math.cos(ang * 2) * 28;
      r.drawPart("octa", px, py, pz, time * 3 + k, time * 2, 0, 22, 32, 22, C.teal, [0.3, 1.8, 1.6], 0.2);
    }
  }
}
