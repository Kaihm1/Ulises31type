import { COLORS, HEIGHT, WIDTH } from "./constants.js";
import { sound } from "./audio.js?v=5";
import { sprites } from "./sprites.js?v=3";
import {
  spawnCyclopsBoss,
  spawnGate,
  spawnSiren,
  spawnSphere,
  spawnTrident,
  spawnTurret,
  spawnZotraBoss,
  spawnZotraSentinel,
} from "./enemies.js?v=4";

const TILE_W = 80;
const HUD_BOTTOM = 44;

export class LevelDirector {
  constructor() {
    this.stars = Array.from({ length: 130 }, (_, i) => ({
      x: Math.random() * WIDTH,
      y: Math.random() * HEIGHT,
      layer: i % 3,
      size: (i % 3) + 1,
    }));
    this.stage = 1;
    this.dimensionsMode = true; // true = 2.5D Dimensions HD | false = Retro 2D 16-bit
    this.reset(1);
  }

  reset(stage = 1) {
    this.stage = stage;
    this.elapsed = 0;
    this.scrollX = 0;
    this.scrollSpeed = stage === 2 ? 98 : 90;
    this.nextEventIndex = 0;
    this.bossSpawned = false;
    this.planetX = WIDTH * 0.82;
    this.launchX = 95; // Secuencia de despegue desde la Gran Nave Odiseus
    sound.setStage(stage);
    sound.setBossMode(false);

    if (stage === 1) {
      this.bannerText = "EPISODIO 01: EL CÍCLOPE";
      this.bannerSub = "SHIRKA: DESPEGUE DESDE EL ODISEUS — LA MALDICIÓN DE LOS DIOSES";
    } else {
      this.bannerText = "EPISODIO 02: EL PLANETA PERDIDO";
      this.bannerSub = "SHIRKA: ENTRANDO EN LAS CAVERNAS CRISTALINAS DE ZOTRA";
    }
    this.bannerTimer = 4.2;

    this.terrain = [];
    this.buildTerrainProfile(stage);
    this.timeline = stage === 1 ? this.buildStage1Timeline() : this.buildStage2Timeline();
  }

  buildStage1Timeline() {
    return [
      {
        at: 1.5,
        run: (enemies) => {
          sound.playShirkaVoice();
          // Escuadrón en V de Naves Tridentes (fiel al Ep.01)
          for (let i = 0; i < 5; i++) {
            const offsetV = Math.abs(i - 2) * 34;
            enemies.push(spawnTrident(WIDTH + 40 + offsetV + i * 38, 130 + i * 56, i * 0.5));
          }
        },
      },
      {
        at: 5.5,
        run: (enemies) => {
          enemies.push(spawnSphere(WIDTH + 40, 165, "red")); // Cristal Rojo Helicoidal
          enemies.push(spawnSphere(WIDTH + 105, 340, "speed"));
        },
      },
      {
        at: 10.2,
        run: (enemies) => {
          const floorY = this.getFloorY(WIDTH - 10);
          const ceilY = this.getCeilingY(WIDTH - 10);
          enemies.push(spawnTurret(WIDTH + 50, Math.min(HEIGHT - HUD_BOTTOM - 22, floorY - 12), false, this.scrollSpeed));
          enemies.push(spawnTurret(WIDTH + 200, Math.max(22, ceilY + 12), true, this.scrollSpeed));
          enemies.push(spawnSiren(WIDTH + 145, 250, "blue")); // Cristal Azul Rebote
        },
      },
      {
        at: 15.2,
        run: (enemies) => {
          // Compuerta mecánica del Templo estilo R-Type Dimensions / Gradius
          const ceilY = this.getCeilingY(WIDTH - 5);
          const floorY = this.getFloorY(WIDTH - 5);
          enemies.push(spawnGate(WIDTH + 40, ceilY, floorY, this.scrollSpeed));
          enemies.push(spawnSphere(WIDTH + 150, 155, "missile"));
          enemies.push(spawnSphere(WIDTH + 150, 345));
        },
      },
      {
        at: 21.8,
        run: (enemies) => {
          const floorY = this.getFloorY(WIDTH - 10);
          enemies.push(spawnTurret(WIDTH + 40, Math.min(HEIGHT - HUD_BOTTOM - 22, floorY - 12), false, this.scrollSpeed));
          enemies.push(spawnTurret(WIDTH + 190, Math.min(HEIGHT - HUD_BOTTOM - 22, floorY - 12), false, this.scrollSpeed));
          for (let i = 0; i < 5; i++) {
            enemies.push(spawnTrident(WIDTH + 50 + i * 52, 155, i * 0.5));
          }
          enemies.push(spawnSiren(WIDTH + 260, 275, "yellow")); // Cristal Amarillo Rastrero
        },
      },
      {
        at: 28.5,
        run: (enemies) => {
          const ceilY = this.getCeilingY(WIDTH - 5);
          const floorY = this.getFloorY(WIDTH - 5);
          enemies.push(spawnGate(WIDTH + 30, ceilY, floorY, this.scrollSpeed));
          for (let i = 0; i < 4; i++) {
            enemies.push(spawnTrident(WIDTH + 110 + i * 55, 160, i * 0.7));
            enemies.push(spawnTrident(WIDTH + 110 + i * 55, 340, i * 0.7 + Math.PI));
          }
          enemies.push(spawnSphere(WIDTH + 240, 250, "shield"));
        },
      },
      {
        at: 36.0,
        run: (enemies) => {
          this.bannerText = "¡ALERTA SHIRKA! EL DIOS CÍCLOPE";
          this.bannerSub = "CONCENTRA EL WAVE CANNON EN SU OJO HIPNÓTICO";
          this.bannerTimer = 4.0;
          this.bossSpawned = true;
          sound.setBossMode(true);
          sound.playWarning();
          enemies.push(spawnCyclopsBoss());
        },
      },
    ];
  }

  buildStage2Timeline() {
    return [
      {
        at: 1.2,
        run: (enemies) => {
          sound.playShirkaVoice();
          enemies.push(spawnZotraSentinel(WIDTH + 40, 170, "blue"));
          enemies.push(spawnZotraSentinel(WIDTH + 110, 320));
        },
      },
      {
        at: 5.8,
        run: (enemies) => {
          for (let i = 0; i < 4; i++) {
            enemies.push(spawnTrident(WIDTH + 40 + i * 52, 240, i * 0.7));
          }
          enemies.push(spawnSiren(WIDTH + 180, 165, "speed"));
        },
      },
      {
        at: 11.2,
        run: (enemies) => {
          const floorY = this.getFloorY(WIDTH - 10);
          const ceilY = this.getCeilingY(WIDTH - 10);
          enemies.push(spawnTurret(WIDTH + 50, Math.min(HEIGHT - HUD_BOTTOM - 22, floorY - 12), false, this.scrollSpeed));
          enemies.push(spawnTurret(WIDTH + 180, Math.max(22, ceilY + 12), true, this.scrollSpeed));
          enemies.push(spawnZotraSentinel(WIDTH + 140, 255, "yellow"));
        },
      },
      {
        at: 17.0,
        run: (enemies) => {
          const ceilY = this.getCeilingY(WIDTH - 5);
          const floorY = this.getFloorY(WIDTH - 5);
          enemies.push(spawnGate(WIDTH + 40, ceilY, floorY, this.scrollSpeed, true));
          enemies.push(spawnSiren(WIDTH + 130, 155));
          enemies.push(spawnSiren(WIDTH + 130, 345, "missile"));
          enemies.push(spawnZotraSentinel(WIDTH + 210, 250, "red"));
        },
      },
      {
        at: 24.0,
        run: (enemies) => {
          const floorY = this.getFloorY(WIDTH - 10);
          const ceilY = this.getCeilingY(WIDTH - 10);
          enemies.push(spawnTurret(WIDTH + 40, Math.min(HEIGHT - HUD_BOTTOM - 22, floorY - 12), false, this.scrollSpeed));
          enemies.push(spawnTurret(WIDTH + 170, Math.max(22, ceilY + 12), true, this.scrollSpeed));
          for (let i = 0; i < 4; i++) {
            enemies.push(spawnTrident(WIDTH + 60 + i * 54, 170 + (i % 2) * 140, i * 0.6));
          }
        },
      },
      {
        at: 30.2,
        run: (enemies) => {
          enemies.push(spawnZotraSentinel(WIDTH + 40, 165));
          enemies.push(spawnZotraSentinel(WIDTH + 40, 335));
          enemies.push(spawnSphere(WIDTH + 155, 250, "shield"));
        },
      },
      {
        at: 37.0,
        run: (enemies) => {
          this.bannerText = "¡ALERTA SHIRKA! HECHICERA DE ZOTRA";
          this.bannerSub = "ATRAVIESA SUS PRISMAS ORBITALES CON EL HYPER BEAM";
          this.bannerTimer = 4.0;
          this.bossSpawned = true;
          sound.setBossMode(true);
          sound.playWarning();
          enemies.push(spawnZotraBoss());
        },
      },
    ];
  }

  buildTerrainProfile(stage) {
    this.terrain = [];
    for (let i = 0; i < 92; i++) {
      let topH = 0;
      let botH = 0;

      if (stage === 1) {
        if (i < 13) {
          topH = 0;
          botH = 0;
        } else if (i < 25) {
          topH = i % 3 === 0 ? 50 : 28;
          botH = i % 2 === 0 ? 54 : 32;
        } else if (i < 39) {
          topH = i % 4 === 0 ? 74 : 36;
          botH = i % 4 === 2 ? 78 : 38;
        } else if (i < 50) {
          topH = 40;
          botH = 44;
        } else {
          topH = 24;
          botH = 26;
        }
      } else {
        if (i < 10) {
          topH = 18;
          botH = 18;
        } else if (i < 26) {
          topH = 34 + Math.round(Math.sin(i * 0.8) * 24 + 20);
          botH = 34 + Math.round(Math.cos(i * 0.8) * 24 + 20);
        } else if (i < 42) {
          topH = i % 3 === 0 ? 82 : 40;
          botH = i % 3 === 1 ? 82 : 40;
        } else if (i < 52) {
          topH = 44;
          botH = 44;
        } else {
          topH = 24;
          botH = 24;
        }
      }

      this.terrain.push({
        topH,
        botH,
        hasColumn: i >= 10 && i % 2 === 0,
        hasEyeRelief: i >= 14 && i % 5 === 0,
      });
    }
  }

  getPlayableBottom() {
    return HEIGHT - HUD_BOTTOM;
  }

  getSegmentAtScreenX(screenX) {
    const worldX = this.scrollX + screenX;
    const idx = Math.floor(worldX / TILE_W);
    if (idx < 0) return { topH: 0, botH: 0 };
    if (idx >= this.terrain.length) return this.terrain[this.terrain.length - 1];
    return this.terrain[idx];
  }

  getCeilingY(screenX) {
    return this.getSegmentAtScreenX(screenX).topH;
  }

  getFloorY(screenX) {
    return this.getPlayableBottom() - this.getSegmentAtScreenX(screenX).botH;
  }

  isPointInTerrain(x, y, margin = 0) {
    const ceil = this.getCeilingY(x);
    const floor = this.getFloorY(x);
    return y - margin < ceil || y + margin > floor;
  }

  get progress() {
    const dur = this.stage === 2 ? 37.0 : 36.0;
    return Math.min(1, this.elapsed / dur);
  }

  update(dt, enemies) {
    this.elapsed += dt;
    const currentSpeed = this.bossSpawned ? this.scrollSpeed * 0.22 : this.scrollSpeed;
    this.scrollX += currentSpeed * dt;
    this.planetX -= 4.2 * dt;
    if (this.launchX > -320) {
      this.launchX -= 68 * dt;
    }
    if (this.planetX < -160) this.planetX = WIDTH + 180;
    if (this.bannerTimer > 0) this.bannerTimer = Math.max(0, this.bannerTimer - dt);

    const speeds = [24, 62, 135];
    for (const s of this.stars) {
      s.x -= speeds[s.layer] * dt;
      if (s.x < -6) {
        s.x = WIDTH + 6;
        s.y = Math.random() * this.getPlayableBottom();
      }
    }

    while (
      this.nextEventIndex < this.timeline.length &&
      this.elapsed >= this.timeline[this.nextEventIndex].at
    ) {
      this.timeline[this.nextEventIndex].run(enemies);
      this.nextEventIndex++;
    }
  }

  drawBackground(ctx, lightSources = []) {
    const playH = this.getPlayableBottom();
    const isZotra = this.stage === 2;

    // 1. Cielo profundo estilo animación cel-shading de 1981 (azul cobalto / púrpura / nebulosa cálida)
    const bg = ctx.createLinearGradient(0, 0, 0, playH);
    if (isZotra) {
      bg.addColorStop(0, this.bossSpawned ? "#210530" : "#0d0626");
      bg.addColorStop(0.55, this.bossSpawned ? "#320e4d" : "#1a0e42");
      bg.addColorStop(1, "#071629");
    } else {
      bg.addColorStop(0, this.bossSpawned ? "#1c0519" : "#04081c");
      bg.addColorStop(0.5, this.bossSpawned ? "#2b0c29" : "#0b153b");
      bg.addColorStop(1, "#120926");
    }
    ctx.fillStyle = bg;
    ctx.fillRect(0, 0, WIDTH, HEIGHT);

    // 2. Banda de nebulosa pintada estilo fondos de Ulises 31 (dorado/magenta/azul)
    const neb = ctx.createRadialGradient(WIDTH * 0.68, playH * 0.42, 20, WIDTH * 0.68, playH * 0.42, 420);
    if (isZotra) {
      neb.addColorStop(0, "rgba(46, 242, 213, 0.2)");
      neb.addColorStop(0.45, "rgba(180, 60, 255, 0.14)");
      neb.addColorStop(1, "rgba(14, 6, 36, 0)");
    } else {
      neb.addColorStop(0, this.bossSpawned ? "rgba(255, 56, 92, 0.26)" : "rgba(245, 166, 35, 0.16)");
      neb.addColorStop(0.45, "rgba(255, 46, 147, 0.11)");
      neb.addColorStop(1, "rgba(4, 7, 22, 0)");
    }
    ctx.fillStyle = neb;
    ctx.fillRect(0, 0, WIDTH, playH);

    // 3. Planeta anillado lejano
    ctx.save();
    ctx.translate(this.planetX, playH * 0.28);
    const pGrad = ctx.createRadialGradient(-24, -22, 8, 0, 0, 74);
    if (isZotra) {
      pGrad.addColorStop(0, "#b967ff");
      pGrad.addColorStop(0.55, "#4c1d95");
      pGrad.addColorStop(1, "#14082e");
    } else {
      pGrad.addColorStop(0, "#486ee0");
      pGrad.addColorStop(0.6, "#17255c");
      pGrad.addColorStop(1, "#070b21");
    }
    ctx.fillStyle = pGrad;
    ctx.globalAlpha = 0.62;
    ctx.beginPath();
    ctx.arc(0, 0, 72, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = isZotra ? "#2ef2d5" : COLORS.gold;
    ctx.lineWidth = 3;
    ctx.globalAlpha = 0.36;
    ctx.beginPath();
    ctx.ellipse(0, 0, 124, 21, -0.22, 0, Math.PI * 2);
    ctx.stroke();
    ctx.restore();

    // 4. Gran Nave Nodriza Odiseus: primero en horizonte lejano, y gigante al despegar en Ep.01
    ctx.save();
    const shipX = this.planetX * 0.45 + 125;
    const shipY = playH * 0.38;
    ctx.translate(shipX, shipY);
    ctx.rotate(-0.14);
    ctx.globalAlpha = isZotra ? 0.35 : 0.5;
    sprites.drawCentered(ctx, "mothership", 225);
    ctx.restore();

    if (this.stage === 1 && this.launchX > -280) {
      ctx.save();
      ctx.translate(this.launchX, playH * 0.5);
      ctx.globalAlpha = 0.92;
      sprites.drawCentered(ctx, "mothership", 390);
      // Haz de catapulta verde esmeralda del Iris del Odiseus
      const catGrad = ctx.createLinearGradient(0, -18, 320, 18);
      catGrad.addColorStop(0, "rgba(122, 255, 110, 0.42)");
      catGrad.addColorStop(1, "rgba(0, 229, 255, 0)");
      ctx.fillStyle = catGrad;
      ctx.fillRect(0, -22, 320, 44);
      ctx.restore();
    }

    // 5. Estrellas con brillo
    for (const s of this.stars) {
      ctx.fillStyle = isZotra && s.layer === 1 ? "#7ffce6" : s.layer === 2 ? COLORS.white : s.layer === 1 ? "#8aa4e8" : "#44578f";
      const streak = this.dimensionsMode ? (s.layer === 2 ? 8 : s.layer === 1 ? 3 : 1.5) : 2;
      ctx.fillRect(s.x, s.y, streak, s.size === 3 ? 2 : 1.5);
    }

    // 6. Arquitectura interior en segundo plano (Bajorrelieves de los Dioses del Olimpo / Cristales)
    ctx.save();
    const parallaxX = (this.scrollX * 0.45) % 260;
    for (let px = -parallaxX; px < WIDTH + 260; px += 260) {
      if (isZotra) {
        ctx.globalAlpha = 0.18;
        ctx.fillStyle = "#2ef2d5";
        ctx.beginPath();
        ctx.moveTo(px + 20, playH);
        ctx.lineTo(px + 55, playH - 210);
        ctx.lineTo(px + 90, playH);
        ctx.closePath();
        ctx.fill();
      } else {
        // Columnas dóricas monumentales + Ojo del Olimpo tallado
        ctx.globalAlpha = 0.2;
        ctx.fillStyle = "#7b93d9";
        ctx.fillRect(px + 24, 0, 28, playH);
        ctx.fillStyle = COLORS.gold;
        ctx.fillRect(px + 18, 34, 40, 8);
        ctx.fillRect(px + 18, playH - 42, 40, 8);

        // Medallón con Ojo de los Dioses (estética Ulises 31)
        ctx.globalAlpha = 0.14;
        ctx.strokeStyle = COLORS.gold;
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.ellipse(px + 148, playH * 0.5, 38, 20, 0, 0, Math.PI * 2);
        ctx.stroke();
        ctx.fillStyle = COLORS.crimson;
        ctx.beginPath();
        ctx.arc(px + 148, playH * 0.5, 9, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // 7. Terreno físico con extrusión volumétrica 2.5D estilo R-Type Dimensions III
    this.drawTerrain(ctx, playH, lightSources);
  }

  drawTerrain(ctx, playH, lightSources = []) {
    const startIdx = Math.max(0, Math.floor(this.scrollX / TILE_W) - 1);
    const endIdx = Math.min(this.terrain.length - 1, startIdx + Math.ceil(WIDTH / TILE_W) + 3);
    const isZotra = this.stage === 2;
    const depth = this.dimensionsMode ? 18 : 0; // Profundidad 2.5D extruida

    // Paso 1: Caras 3D extruidas (perspectiva R-Type Dimensions)
    if (depth > 0) {
      for (let i = startIdx; i <= endIdx; i++) {
        const seg = this.terrain[i];
        const sx = Math.floor(i * TILE_W - this.scrollX);

        if (seg.topH > 0) {
          // Cara inferior 3D del techo
          ctx.fillStyle = isZotra ? "#25104a" : "#15204a";
          ctx.beginPath();
          ctx.moveTo(sx, seg.topH);
          ctx.lineTo(sx + TILE_W + 1, seg.topH);
          ctx.lineTo(sx + TILE_W + 1 - 10, seg.topH + depth);
          ctx.lineTo(sx - 10, seg.topH + depth);
          ctx.closePath();
          ctx.fill();

          // Conducto luminoso biomecánico en el bisel 3D
          ctx.fillStyle = isZotra ? "rgba(46, 242, 213, 0.35)" : "rgba(0, 229, 255, 0.28)";
          ctx.fillRect(sx - 4, seg.topH + depth * 0.45, TILE_W - 4, 2);
        }

        if (seg.botH > 0) {
          const yTop = playH - seg.botH;
          // Cara superior 3D del suelo
          ctx.fillStyle = isZotra ? "#331766" : "#1d2c63";
          ctx.beginPath();
          ctx.moveTo(sx, yTop);
          ctx.lineTo(sx + TILE_W + 1, yTop);
          ctx.lineTo(sx + TILE_W + 1 - 10, yTop - depth);
          ctx.lineTo(sx - 10, yTop - depth);
          ctx.closePath();
          ctx.fill();

          ctx.fillStyle = isZotra ? "rgba(46, 242, 213, 0.35)" : "rgba(245, 197, 66, 0.3)";
          ctx.fillRect(sx - 4, yTop - depth * 0.55, TILE_W - 4, 2);
        }
      }
    }

    // Paso 2: Caras frontales arquitectónicas detalladas
    for (let i = startIdx; i <= endIdx; i++) {
      const seg = this.terrain[i];
      const sx = Math.floor(i * TILE_W - this.scrollX);

      // Techo
      if (seg.topH > 0) {
        const gTop = ctx.createLinearGradient(sx, 0, sx, seg.topH);
        gTop.addColorStop(0, isZotra ? "#1a0a36" : "#0e1533");
        gTop.addColorStop(1, isZotra ? "#4e248c" : "#2f4487");
        ctx.fillStyle = gTop;
        ctx.fillRect(sx, 0, TILE_W + 1, seg.topH);

        if (isZotra) {
          ctx.fillStyle = "rgba(46, 242, 213, 0.42)";
          ctx.beginPath();
          ctx.moveTo(sx + 10, seg.topH);
          ctx.lineTo(sx + 24, seg.topH - 18);
          ctx.lineTo(sx + 38, seg.topH);
          ctx.moveTo(sx + 48, seg.topH);
          ctx.lineTo(sx + 62, seg.topH - 14);
          ctx.lineTo(sx + 74, seg.topH);
          ctx.fill();
          ctx.fillStyle = "#2ef2d5";
          ctx.fillRect(sx, seg.topH - 3, TILE_W + 1, 3);
        } else {
          if (seg.hasColumn) {
            ctx.fillStyle = "rgba(215, 225, 250, 0.2)";
            ctx.fillRect(sx + 12, 0, 14, seg.topH - 7);
            ctx.fillRect(sx + 52, 0, 14, seg.topH - 7);
          }
          if (seg.hasEyeRelief && seg.topH >= 40) {
            ctx.fillStyle = COLORS.crimson;
            ctx.beginPath();
            ctx.arc(sx + 40, seg.topH * 0.5, 5, 0, Math.PI * 2);
            ctx.fill();
          }
          // Greca dorada olímpica
          ctx.fillStyle = COLORS.goldDark;
          ctx.fillRect(sx, seg.topH - 7, TILE_W + 1, 5);
          ctx.fillStyle = COLORS.gold;
          ctx.fillRect(sx, seg.topH - 2, TILE_W + 1, 2);
        }
      }

      // Suelo
      if (seg.botH > 0) {
        const yTop = playH - seg.botH;
        const gBot = ctx.createLinearGradient(sx, yTop, sx, playH);
        gBot.addColorStop(0, isZotra ? "#4e248c" : "#2f4487");
        gBot.addColorStop(1, isZotra ? "#1a0a36" : "#0e1533");
        ctx.fillStyle = gBot;
        ctx.fillRect(sx, yTop, TILE_W + 1, seg.botH);

        if (isZotra) {
          ctx.fillStyle = "rgba(46, 242, 213, 0.42)";
          ctx.beginPath();
          ctx.moveTo(sx + 10, yTop);
          ctx.lineTo(sx + 24, yTop + 18);
          ctx.lineTo(sx + 38, yTop);
          ctx.moveTo(sx + 48, yTop);
          ctx.lineTo(sx + 62, yTop + 14);
          ctx.lineTo(sx + 74, yTop);
          ctx.fill();
          ctx.fillStyle = "#2ef2d5";
          ctx.fillRect(sx, yTop, TILE_W + 1, 3);
        } else {
          if (seg.hasColumn) {
            ctx.fillStyle = "rgba(215, 225, 250, 0.2)";
            ctx.fillRect(sx + 12, yTop + 7, 14, seg.botH - 7);
            ctx.fillRect(sx + 52, yTop + 7, 14, seg.botH - 7);
          }
          ctx.fillStyle = COLORS.gold;
          ctx.fillRect(sx, yTop, TILE_W + 1, 2);
          ctx.fillStyle = COLORS.goldDark;
          ctx.fillRect(sx, yTop + 2, TILE_W + 1, 5);
        }
      }
    }

    // Paso 3: Iluminación dinámica sobre paredes/suelo (estilo R-Type Dimensions III)
    if (this.dimensionsMode && lightSources.length > 0) {
      ctx.save();
      ctx.globalCompositeOperation = "lighter";
      for (const ls of lightSources) {
        const ceilY = this.getCeilingY(ls.x);
        const floorY = this.getFloorY(ls.x);
        if (ceilY > 0 && ls.y - ceilY < ls.r) {
          const g = ctx.createRadialGradient(ls.x, ceilY, 2, ls.x, ceilY, ls.r);
          g.addColorStop(0, ls.color);
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.globalAlpha = 0.26;
          ctx.fillStyle = g;
          ctx.fillRect(ls.x - ls.r, 0, ls.r * 2, ceilY + 18);
        }
        if (floorY < playH && floorY - ls.y < ls.r) {
          const g = ctx.createRadialGradient(ls.x, floorY, 2, ls.x, floorY, ls.r);
          g.addColorStop(0, ls.color);
          g.addColorStop(1, "rgba(0,0,0,0)");
          ctx.globalAlpha = 0.26;
          ctx.fillStyle = g;
          ctx.fillRect(ls.x - ls.r, floorY - 18, ls.r * 2, playH - floorY + 18);
        }
      }
      ctx.restore();
    }
  }
}
