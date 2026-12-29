(() => {
  'use strict';

  const WORLD_W = 2400; // 1.5x larger map for epic up-to-5-player battles!
  const WORLD_H = 1230;
  const GRAVITY = 520;
  const WIND_ACCEL = 32;
  const MAX_WIND = 10;
  const MAX_POWER_SPEED = 1180;
  const MIN_POWER_SPEED = 140;
  const MAX_CLIMB = 10;
  const MOVE_SPEED = 115;
  const TURN_TIME_LIMIT = 20;

  const { engine: audio, BGM_TRACKS, SFX_CATALOG } = window.PotrisAudio;

  // Tank archetypes with distinct visual silhouettes & weapons
  const TANK_TYPES = {
    cannon: {
      id: 'cannon',
      name: 'キャノン',
      hp: 1000,
      fuel: 120,
      color: '#ff6b35',
      colorAlt: '#2ec4b6',
      trim: '#ffd166',
      weapons: [
        { name: '通常弾', shape: 'shell', damage: 290, radius: 44, splash: 64, speedMult: 1.0, windMult: 1.0, count: 1, split: false, color: '#ffd166', trail: '#fff3b0', knockback: 185, sfxShot: 'shot_cannon', sfxExp: 'exp_medium' },
        { name: '重榴弾', shape: 'mortar', damage: 390, radius: 62, splash: 86, speedMult: 0.92, windMult: 0.72, count: 1, split: false, color: '#ff4d6d', trail: '#ff8fab', knockback: 280, sfxShot: 'shot_heavy', sfxExp: 'exp_big' }
      ]
    },
    multi: {
      id: 'multi',
      name: 'マルチ',
      hp: 900,
      fuel: 144,
      color: '#ff9f1c',
      colorAlt: '#4cc9f0',
      trim: '#cbf3f0',
      weapons: [
        { name: '2連射', shape: 'missile', damage: 175, radius: 34, splash: 48, speedMult: 1.02, windMult: 0.92, count: 2, split: false, color: '#72efdd', trail: '#c7f9cc', knockback: 125, sfxShot: 'shot_multi', sfxExp: 'exp_small' },
        { name: 'マルチ9発', shape: 'hq9', mode: 'salvo9', damage: 64, radius: 32, splash: 56, speedMult: 1.0, windMult: 0.72, count: 9, split: false, color: '#e2e8f0', trail: '#ffffff', knockback: 90, sfxShot: 'shot_multi', sfxExp: 'exp_small' }
      ]
    },
    digger: {
      id: 'digger',
      name: 'ディガー',
      hp: 950,
      fuel: 130,
      color: '#e76f51',
      colorAlt: '#00b4d8',
      trim: '#a8dadc',
      weapons: [
        { name: '穿孔弾', shape: 'drill', damage: 235, radius: 74, splash: 72, speedMult: 0.98, windMult: 0.85, count: 1, split: false, color: '#f4a261', trail: '#ffe5d9', knockback: 215, sfxShot: 'shot_drill', sfxExp: 'exp_drill' },
        { name: '衝撃波弾', shape: 'orb', damage: 265, radius: 92, splash: 98, speedMult: 0.9, windMult: 0.75, count: 1, split: false, color: '#90e0ef', trail: '#caf0f8', knockback: 380, sfxShot: 'shot_sonic', sfxExp: 'exp_shockwave' }
      ]
    }
  };

  // 5 Mario-Kart-style parachute items (practical + gag!)
  const ITEM_DEFS = {
    rocket: {
      id: 'rocket',
      name: 'ロケット砲',
      short: 'ロケット',
      icon: '🚀',
      color: '#ff4d6d',
      instant: false,
      weapon: {
        name: 'ロケット砲', shape: 'rocket', damage: 460, radius: 78, splash: 108,
        speedMult: 1.15, windMult: 0.45, count: 1, split: false,
        color: '#ff4d6d', trail: '#ffffff', knockback: 390,
        sfxShot: 'shot_rocket', sfxExp: 'exp_mega'
      }
    },
    giant: {
      id: 'giant',
      name: 'デカデカ弾',
      short: '巨大化弾',
      icon: '🎈',
      color: '#f72585',
      instant: false,
      weapon: {
        name: 'デカデカ弾', shape: 'giant', damage: 150, radius: 52, splash: 96,
        speedMult: 1.0, windMult: 0.85, count: 1, split: false,
        color: '#f72585', trail: '#ffbe0b', knockback: 180, effect: 'giant',
        sfxShot: 'shot_giant', sfxExp: 'item_giant'
      }
    },
    shuffle: {
      id: 'shuffle',
      name: 'シャッフル弾',
      short: '全員入替',
      icon: '🔀',
      color: '#38bdf8',
      instant: false,
      weapon: {
        name: 'シャッフル弾', shape: 'shuffle', damage: 80, radius: 42, splash: 80,
        speedMult: 1.0, windMult: 0.78, count: 1, split: false, effect: 'shuffle',
        color: '#38bdf8', trail: '#f472b6', knockback: 90,
        sfxShot: 'fx_ufo', sfxExp: 'fx_ufo'
      }
    },
    meteor: {
      id: 'meteor',
      name: 'メテオ召喚',
      short: 'メテオ',
      icon: '☄️',
      color: '#ff9f1c',
      instant: false,
      weapon: {
        name: 'メテオ召喚', shape: 'meteor', damage: 210, radius: 50, splash: 78,
        speedMult: 1.0, windMult: 0.7, count: 1, split: false, effect: 'meteor',
        color: '#ff9f1c', trail: '#ff5400', knockback: 240,
        sfxShot: 'shot_meteor', sfxExp: 'exp_big'
      }
    },
    multi9: {
      id: 'multi9',
      name: 'マルチミサイル9発',
      short: 'マルチ9発',
      icon: '💥',
      color: '#a855f7',
      instant: false,
      weapon: {
        name: 'マルチミサイル9発', shape: 'hq9', mode: 'salvo9', damage: 72, radius: 34, splash: 60,
        speedMult: 1.0, windMult: 0.72, count: 9, split: false,
        color: '#e2e8f0', trail: '#ffffff', knockback: 100,
        sfxShot: 'shot_multi', sfxExp: 'exp_small'
      }
    },
    heal: {
      id: 'heal',
      name: 'ミラクル回復',
      short: '回復',
      icon: '💊',
      color: '#06d6a0',
      instant: true,
      healAmount: 280
    },
    umbrella: {
      id: 'umbrella',
      name: '和傘ガード',
      short: '和傘',
      icon: '☂️',
      color: '#e11d48',
      instant: true,
      effect: 'umbrella'
    },
    double: {
      id: 'double',
      name: '2個パック',
      short: '×2',
      icon: '🎁',
      color: '#eab308',
      instant: true,
      effect: 'double'
    },
    allpack: {
      id: 'allpack',
      name: '全部入り',
      short: 'ALL',
      icon: '🌈',
      color: '#ec4899',
      instant: true,
      effect: 'allpack'
    }
  };
  const NORMAL_ITEM_KEYS = ['rocket', 'giant', 'shuffle', 'meteor', 'multi9', 'heal', 'umbrella'];
  const WEAPON_ITEM_KEYS = ['rocket', 'giant', 'shuffle', 'meteor', 'multi9'];

  const STAGES = [
    {
      name: '草原の丘',
      skyTop: '#163554',
      skyBottom: '#4f91b8',
      sunColor: '#ffe8a3',
      topColor: '#52b788',
      midColor: '#6c4f3d',
      deepColor: '#3d2c2e',
      edgeColor: '#1f1618',
      debrisColors: ['#52b788', '#6c4f3d', '#3d2c2e', '#8f725f'],
      waterColor: 'rgba(29, 118, 173, 0.72)',
      particleType: 'cloud'
    },
    {
      name: '砂漠の峡谷',
      skyTop: '#3e1f47',
      skyBottom: '#e07a5f',
      sunColor: '#ffd166',
      topColor: '#e9c46a',
      midColor: '#c97b3e',
      deepColor: '#7f3f26',
      edgeColor: '#3c1e12',
      debrisColors: ['#e9c46a', '#c97b3e', '#9b522a', '#f4d35e'],
      waterColor: 'rgba(42, 157, 143, 0.65)',
      particleType: 'dust'
    },
    {
      name: '雪山の砦',
      skyTop: '#0b132b',
      skyBottom: '#3a506b',
      sunColor: '#e0fbfc',
      topColor: '#edf2f4',
      midColor: '#8d99ae',
      deepColor: '#415a77',
      edgeColor: '#1b263b',
      debrisColors: ['#edf2f4', '#cbd5e1', '#8d99ae', '#415a77'],
      waterColor: 'rgba(72, 149, 239, 0.58)',
      particleType: 'snow'
    },
    {
      name: 'ヒマラヤ山脈',
      skyTop: '#1b4978',
      skyBottom: '#7ea9d4',
      sunColor: '#f8fafc',
      topColor: '#f1f5f9',
      midColor: '#52657a',
      deepColor: '#253142',
      edgeColor: '#111827',
      debrisColors: ['#f8fafc', '#cbd5e1', '#64748b', '#334155', '#1e293b', '#94a3b8'],
      waterColor: 'rgba(30, 58, 95, 0.72)',
      particleType: 'snow',
      alpine: true
    }
  ];

  // DOM refs
  const canvas = document.getElementById('game-canvas');
  const ctx = canvas.getContext('2d');
  const hudEl = document.getElementById('hud');
  const controlsEl = document.getElementById('controls');
  const menuOverlay = document.getElementById('menu-overlay');
  const resultOverlay = document.getElementById('result-overlay');
  const soundOverlay = document.getElementById('sound-overlay');
  const toastEl = document.getElementById('toast');
  const countdownEl = document.getElementById('countdown-big');

  const hudPlayersEl = document.getElementById('hud-players');
  const PLAYER_COLORS = ['#ff6b35', '#2ec4b6', '#ffd166', '#f72585', '#06d6a0'];
  const windFill = document.getElementById('wind-fill');
  const windValue = document.getElementById('wind-value');
  const turnPill = document.getElementById('turn-pill');
  const fuelFill = document.getElementById('fuel-fill');
  const angleVal = document.getElementById('angle-val');
  const powerVal = document.getElementById('power-val');
  const powerFill = document.getElementById('power-fill');
  const prevPowerMarker = document.getElementById('prev-power-marker');
  const w1Btn = document.getElementById('btn-w1');
  const w2Btn = document.getElementById('btn-w2');
  const w3Btn = document.getElementById('btn-w3');
  const w1Name = document.getElementById('w1-name');
  const w2Name = document.getElementById('w2-name');
  const w3Name = document.getElementById('w3-name');
  const fireBtn = document.getElementById('btn-fire');
  const camBtn = document.getElementById('btn-cam');
  const muteBtn = document.getElementById('btn-mute');
  const menuBgmSelect = document.getElementById('menu-bgm-select');

  // Offscreen destructible terrain
  const terrainCanvas = document.createElement('canvas');
  terrainCanvas.width = WORLD_W;
  terrainCanvas.height = WORLD_H;
  const tCtx = terrainCanvas.getContext('2d', { willReadFrequently: true });
  let terrainAlpha = new Uint8Array(WORLD_W * WORLD_H);

  // Settings & state (load saved CPU difficulty)
  const savedDiff = (() => {
    try { return localStorage.getItem('potris_diff'); } catch (_) { return null; }
  })();
  const settings = {
    mode: 'cpu',
    teamMode: 'ffa', // 'ffa' | 'team'
    friendlyFire: false,
    playerCount: 2,
    diff: ['very_easy', 'easy', 'normal', 'hard'].includes(savedDiff) ? savedDiff : 'easy',
    tank: 'cannon',
    stage: 3, // default: ヒマラヤ
    windMode: 'none' // default: 風なし
  };

  const state = {
    phase: 'menu', // menu | aim | ai_wait | projectile | impact_hold | settling | gameover
    stageIndex: 0,
    turnCount: 0,
    tanks: [],
    turn: 0,
    wind: 0,
    projectiles: [],
    crates: [],
    particles: [],
    smoke: [],
    debris: [],
    roNumbers: [],
    ambient: [],
    pendingShots: [],
    pendingMeteors: [],
    lockOn: { active: false, x: 0, y: 0, timer: 0 },
    screenKO: null,
    kaishinFlash: 0,
    turnTimer: TURN_TIME_LIMIT,
    lastCountSec: 10,
    phaseWatchdog: 0,
    matchTime: 0,
    nextAllPackAt: 180, // every 3 minutes drop a rainbow ALL PACK!
    shotCooldown: 0,
    impactHold: { active: false, timer: 0, x: WORLD_W / 2, y: WORLD_H / 2, radius: 50 },
    screenFlash: 0,
    hitStop: 0,
    settleTimer: 0,
    aiTimer: 0,
    aiPlan: null,
    shake: 0,
    camMode: 'overview',
    userCamPref: 'overview',
    cam: { x: WORLD_W / 2, y: WORLD_H / 2, zoom: 1 },
    camTarget: { x: WORLD_W / 2, y: WORLD_H / 2, zoom: 1 },
    input: { left: false, right: false, angUp: false, angDown: false },
    treadTick: 0,
    treadAlt: false,
    charging: false,
    chargeStart: 0,
    chargeDir: 1,
    chargeValue: 55,
    drag: { active: false, id: null },
    toastTimer: 0,
    lastTime: 0,
    viewW: 800,
    viewH: 450,
    dpr: 1,
    time: 0
  };

  function resizeCanvas() {
    const rect = canvas.parentElement.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    state.viewW = Math.max(1, rect.width);
    state.viewH = Math.max(1, rect.height);
    state.dpr = dpr;
    canvas.width = Math.round(state.viewW * dpr);
    canvas.height = Math.round(state.viewH * dpr);
  }
  window.addEventListener('resize', resizeCanvas);
  resizeCanvas();

  // Terrain helpers
  function isSolid(x, y) {
    const ix = Math.floor(x);
    const iy = Math.floor(y);
    if (ix < 0 || ix >= WORLD_W || iy < 0 || iy >= WORLD_H) return false;
    return terrainAlpha[iy * WORLD_W + ix] > 40;
  }

  function syncTerrainAlphaRegion(x0, y0, x1, y1) {
    const sx = Math.max(0, Math.floor(x0));
    const sy = Math.max(0, Math.floor(y0));
    const ex = Math.min(WORLD_W, Math.ceil(x1));
    const ey = Math.min(WORLD_H, Math.ceil(y1));
    const w = ex - sx;
    const h = ey - sy;
    if (w <= 0 || h <= 0) return;
    const img = tCtx.getImageData(sx, sy, w, h).data;
    for (let row = 0; row < h; row++) {
      const dstRow = (sy + row) * WORLD_W + sx;
      const srcRow = row * w * 4;
      for (let col = 0; col < w; col++) {
        terrainAlpha[dstRow + col] = img[srcRow + col * 4 + 3];
      }
    }
  }

  function buildTerrain(stageIdx) {
    const st = STAGES[stageIdx];
    tCtx.clearRect(0, 0, WORLD_W, WORLD_H);

    const heights = new Float32Array(WORLD_W);
    const p1 = Math.random() * Math.PI * 2;
    const p2 = Math.random() * Math.PI * 2;
    const p3 = Math.random() * Math.PI * 2;

    for (let x = 0; x < WORLD_W; x++) {
      const nx = x / WORLD_W;
      let h = 470;
      if (stageIdx === 0) {
        h = 475
          - Math.sin(nx * Math.PI * 2.2 + p1) * 75
          - Math.sin(nx * Math.PI * 5.1 + p2) * 38
          - Math.cos(nx * Math.PI * 10.5 + p3) * 14;
        h += Math.exp(-Math.pow((nx - 0.5) / 0.13, 2)) * 135;
      } else if (stageIdx === 1) {
        h = 440
          - Math.sin(nx * Math.PI * 3.0 + p1) * 85
          + Math.sin(nx * Math.PI * 8.0 + p2) * 20;
        h += Math.exp(-Math.pow((nx - 0.5) / 0.11, 2)) * 240;
      } else if (stageIdx === 2) {
        const peakL = Math.exp(-Math.pow((nx - 0.24) / 0.18, 2)) * 150;
        const peakR = Math.exp(-Math.pow((nx - 0.76) / 0.18, 2)) * 150;
        const midPeak = Math.exp(-Math.pow((nx - 0.5) / 0.08, 2)) * 185;
        h = 560 - peakL - peakR - midPeak - Math.sin(nx * Math.PI * 7 + p2) * 22;
      } else {
        // Sharp ridged Himalayan alpine mountain range!
        const r1 = 1 - Math.abs(Math.sin(nx * Math.PI * 3.1 + p1));
        const r2 = 1 - Math.abs(Math.sin(nx * Math.PI * 6.8 + p2));
        const r3 = 1 - Math.abs(Math.sin(nx * Math.PI * 14.5 + p3));
        const r4 = 1 - Math.abs(Math.sin(nx * Math.PI * 29.0 + p1 * 2));
        const envelope = 0.65 + 0.55 * Math.exp(-Math.pow((nx - 0.48) / 0.34, 2));
        h = 575 - (Math.pow(r1, 1.35) * 180 + Math.pow(r2, 1.5) * 95 + r3 * 36 + r4 * 12) * envelope;
      }
      heights[x] = Math.max(195, Math.min(690, h)) * 1.5;
    }

    const bottomHeights = new Float32Array(WORLD_W);
    for (let x = 0; x < WORLD_W; x++) {
      const nx = x / WORLD_W;
      const edgeFade = Math.min(1, nx / 0.08, (1 - nx) / 0.08);
      bottomHeights[x] = (685 + Math.sin(nx * Math.PI * 6 + p3) * 18 + (1 - edgeFade) * -120) * 1.5;
    }

    tCtx.save();
    tCtx.beginPath();
    tCtx.moveTo(0, heights[0]);
    for (let x = 2; x < WORLD_W; x += 2) tCtx.lineTo(x, heights[x]);
    tCtx.lineTo(WORLD_W, heights[WORLD_W - 1]);
    for (let x = WORLD_W - 1; x >= 0; x -= 4) tCtx.lineTo(x, bottomHeights[x]);
    tCtx.closePath();
    tCtx.clip();

    const grad = tCtx.createLinearGradient(0, 320, 0, 1110);
    grad.addColorStop(0, st.midColor);
    grad.addColorStop(0.55, st.deepColor);
    grad.addColorStop(1, st.edgeColor);
    tCtx.fillStyle = grad;
    tCtx.fillRect(0, 0, WORLD_W, WORLD_H);

    // Geological strata
    tCtx.fillStyle = 'rgba(255,255,255,0.06)';
    for (let i = 0; i < 7; i++) {
      tCtx.beginPath();
      const base = 540 + i * 76;
      tCtx.moveTo(0, base);
      for (let x = 0; x <= WORLD_W; x += 48) {
        tCtx.lineTo(x, base + Math.sin(x * 0.009 + i + p1) * 22);
      }
      tCtx.lineTo(WORLD_W, base + 28);
      tCtx.lineTo(0, base + 28);
      tCtx.closePath();
      tCtx.fill();
    }

    // Pebbles & texture
    tCtx.fillStyle = 'rgba(0,0,0,0.16)';
    for (let i = 0; i < 420; i++) {
      tCtx.beginPath();
      tCtx.arc(Math.random() * WORLD_W, 380 + Math.random() * 680, 2 + Math.random() * 6, 0, Math.PI * 2);
      tCtx.fill();
    }

    // Realistic sunlit snow / dark slate facets for Himalayan alpine stage!
    if (st.alpine) {
      for (let x = 0; x < WORLD_W - 6; x += 6) {
        const y0 = heights[x];
        const y1 = heights[x + 6];
        const slope = (y1 - y0) / 6; // positive = facing right (sunlit), negative = facing left (shadow)
        const shade = slope > 0
          ? `rgba(248, 250, 252, ${Math.min(0.88, 0.28 + slope * 0.48)})`
          : `rgba(17, 24, 39, ${Math.min(0.68, 0.24 + Math.abs(slope) * 0.45)})`;
        tCtx.fillStyle = shade;
        tCtx.beginPath();
        tCtx.moveTo(x, y0 - 2);
        tCtx.lineTo(x + 6, y1 - 2);
        tCtx.lineTo(x + 14 + slope * 18, Math.min(WORLD_H, y1 + 175));
        tCtx.lineTo(x - 14 + slope * 18, Math.min(WORLD_H, y0 + 175));
        tCtx.closePath();
        tCtx.fill();
      }
      // Fine granite rock speckles & snow patches
      for (let i = 0; i < 650; i++) {
        const rx = Math.random() * WORLD_W;
        const ry = heights[Math.floor(rx)] + Math.random() * 240;
        tCtx.fillStyle = Math.random() < 0.35 ? 'rgba(241,245,249,0.28)' : 'rgba(15,23,42,0.26)';
        tCtx.fillRect(rx, ry, 2 + Math.random() * 4, 1.5 + Math.random() * 3);
      }
    }

    // Top turf/sand/snow
    tCtx.beginPath();
    tCtx.moveTo(0, heights[0] - 4);
    for (let x = 2; x < WORLD_W; x += 2) tCtx.lineTo(x, heights[x]);
    for (let x = WORLD_W - 1; x >= 0; x -= 4) {
      tCtx.lineTo(x, heights[x] + 19 + Math.sin(x * 0.08) * 5);
    }
    tCtx.closePath();
    tCtx.fillStyle = st.topColor;
    tCtx.fill();

    tCtx.strokeStyle = 'rgba(255,255,255,0.36)';
    tCtx.lineWidth = 3;
    tCtx.beginPath();
    tCtx.moveTo(0, heights[0] + 1);
    for (let x = 4; x < WORLD_W; x += 4) tCtx.lineTo(x, heights[x] + 1);
    tCtx.stroke();

    tCtx.restore();

    if (stageIdx === 1) {
      carveCrater(WORLD_W * 0.5, 650, 95, false);
    }

    const img = tCtx.getImageData(0, 0, WORLD_W, WORLD_H).data;
    for (let i = 0; i < WORLD_W * WORLD_H; i++) {
      terrainAlpha[i] = img[i * 4 + 3];
    }
  }

  function carveCrater(x, y, radius, scorch = true) {
    tCtx.save();
    tCtx.globalCompositeOperation = 'destination-out';
    const g = tCtx.createRadialGradient(x, y, radius * 0.78, x, y, radius);
    g.addColorStop(0, 'rgba(0,0,0,1)');
    g.addColorStop(1, 'rgba(0,0,0,0.92)');
    tCtx.fillStyle = g;
    tCtx.beginPath();
    tCtx.arc(x, y, radius, 0, Math.PI * 2);
    tCtx.fill();
    tCtx.restore();

    if (scorch) {
      tCtx.save();
      tCtx.globalCompositeOperation = 'source-atop';
      tCtx.strokeStyle = 'rgba(18, 10, 6, 0.8)';
      tCtx.lineWidth = 12;
      tCtx.beginPath();
      tCtx.arc(x, y, radius + 3, 0, Math.PI * 2);
      tCtx.stroke();
      tCtx.strokeStyle = 'rgba(255, 110, 40, 0.25)';
      tCtx.lineWidth = 4;
      tCtx.beginPath();
      tCtx.arc(x, y, radius + 1, 0, Math.PI * 2);
      tCtx.stroke();
      tCtx.restore();
    }

    syncTerrainAlphaRegion(x - radius - 16, y - radius - 16, x + radius + 16, y + radius + 16);
  }

  function findSurfaceY(x) {
    const ix = Math.max(0, Math.min(WORLD_W - 1, Math.floor(x)));
    for (let y = 0; y < WORLD_H; y++) {
      if (terrainAlpha[y * WORLD_W + ix] > 40) return y;
    }
    return 400;
  }

  function getTerrainSlope(x, y) {
    const sample = (sx) => {
      const ix = Math.max(0, Math.min(WORLD_W - 1, Math.floor(sx)));
      for (let dy = -22; dy <= 28; dy++) {
        const iy = Math.floor(y + dy);
        if (iy >= 0 && iy < WORLD_H && terrainAlpha[iy * WORLD_W + ix] > 40) return iy;
      }
      return y;
    };
    return Math.max(-0.62, Math.min(0.62, Math.atan2(sample(x + 12) - sample(x - 12), 24)));
  }

  function initAmbient(stageIdx) {
    const st = STAGES[stageIdx];
    state.ambient = [];
    const count = st.particleType === 'cloud' ? 12 : 44;
    for (let i = 0; i < count; i++) {
      state.ambient.push({
        x: Math.random() * WORLD_W,
        y: st.particleType === 'cloud' ? 45 + Math.random() * 230 : Math.random() * WORLD_H,
        s: st.particleType === 'cloud' ? 0.65 + Math.random() * 0.9 : 1.5 + Math.random() * 2.5,
        a: st.particleType === 'cloud' ? 0.22 + Math.random() * 0.22 : 0.35 + Math.random() * 0.45
      });
    }
  }

  function createTank(id, x, facing, typeKey, isAI, name, team = null) {
    const def = TANK_TYPES[typeKey];
    const teamColor = team === 'A' ? (id === 0 ? '#38bdf8' : '#0284c7') : team === 'B' ? (id % 2 === 0 ? '#fb7185' : '#e11d48') : PLAYER_COLORS[id % PLAYER_COLORS.length];
    return {
      id,
      name,
      team, // null (FFA) | 'A' | 'B'
      isAI,
      type: def,
      color: teamColor,
      x,
      y: findSurfaceY(x) - 2,
      vx: 0,
      vy: 0,
      facing,
      angle: 45,
      power: 55,
      prevPower: null,
      hp: def.hp,
      maxHp: def.hp,
      fuel: def.fuel,
      maxFuel: def.fuel,
      weapon: 0,
      item: null, // held ITEM_DEFS entry
      giantTurns: 0,
      scale: 1,
      wheelPhase: 0,
      exhaustTimer: 0,
      slope: 0,
      hurtTimer: 0,
      umbrella: false,
      alive: true,
      onGround: true,
      recoil: 0
    };
  }

  // Ragnarok Online style cascading damage waterfall popup!
  function spawnRONumber(x, y, text, kind = 'normal') {
    // Push any nearby active numbers upward so multi-hits cascade cleanly like a waterfall!
    let nearby = 0;
    for (const n of state.roNumbers) {
      if (Math.abs(n.x - x) < 88) {
        n.y -= 36;
        nearby++;
      }
    }
    const spread = (Math.random() - 0.5) * 26;
    const baseVy = kind === 'crit' ? -245 : kind === 'heal' ? -170 : -205;
    state.roNumbers.push({
      x: x + spread,
      y: y - Math.min(180, nearby * 6),
      vx: spread * 0.9,
      vy: baseVy - Math.min(90, nearby * 12),
      text: String(text),
      kind, // normal | crit | heal | giant | label
      age: 0,
      maxAge: kind === 'crit' ? 1.55 : 1.38
    });
  }

  function showToast(msg, dur = 1.8) {
    toastEl.textContent = msg;
    toastEl.classList.remove('hidden');
    state.toastTimer = dur;
  }

  function rollWind(isStart = false) {
    if (settings.windMode === 'none') {
      state.wind = 0;
      return;
    }
    if (isStart) {
      // Start calmly between -3.5 and +3.5 (avoiding dead 0 so direction is clear)
      const dir = Math.random() < 0.5 ? -1 : 1;
      const mag = 1.0 + Math.random() * 2.5;
      state.wind = Math.round(dir * mag * 10) / 10;
      return;
    }
    // Gentle progression: keep direction, gradually shift / strengthen (no sudden flips!)
    const prev = state.wind;
    const dir = prev === 0 ? (Math.random() < 0.5 ? -1 : 1) : Math.sign(prev);
    let delta = (Math.random() * 1.4 - 0.35); // slightly biased to gradually strengthen
    if (Math.abs(prev) < 0.9) {
      // Only allow a gentle direction change when wind is already very weak
      delta = (Math.random() * 1.6 - 0.8);
      state.wind = Math.round(Math.max(-MAX_WIND, Math.min(MAX_WIND, prev + delta)) * 10) / 10;
    } else {
      const nextMag = Math.max(0.5, Math.min(MAX_WIND, Math.abs(prev) + delta));
      state.wind = Math.round(dir * nextMag * 10) / 10;
    }
  }

  // Spawn Mario-Kart-style parachute item crate (up to 6 on field + occasional ×2 double packs!)
  function spawnItemCrate(preferredX = null, forceKey = null) {
    if (!forceKey && state.crates.length >= 6) return;
    const x = preferredX !== null
      ? preferredX
      : 220 + Math.random() * (WORLD_W - 440);
    let key = forceKey;
    if (!key) {
      // ~24% chance to drop a golden ×2 Double Pack!
      key = Math.random() < 0.24
        ? 'double'
        : NORMAL_ITEM_KEYS[Math.floor(Math.random() * NORMAL_ITEM_KEYS.length)];
    }
    state.crates.push({
      x,
      y: -40,
      vy: key === 'allpack' ? 54 : 66,
      swayPhase: Math.random() * Math.PI * 2,
      hasChute: true,
      onGround: false,
      itemKey: key,
      bob: Math.random() * Math.PI * 2
    });
    audio.play(key === 'allpack' ? 'item_lucky' : 'item_spawn');
    audio.play('item_chute');
    if (key === 'allpack') {
      showToast('🌈 3分経過！全部入りアイテム投下！！', 3.0);
    } else if (key === 'double') {
      showToast('🎁 2個パック投下！！', 2.0);
    }
  }

  function grantItemToTank(tank, itemKey, silent = false) {
    const def = ITEM_DEFS[itemKey];
    if (!def) return;
    if (def.effect === 'double') {
      audio.play('item_lucky');
      spawnRONumber(tank.x, tank.y - 68 * tank.scale, '🎁 2個パック!', 'giant');
      showToast(`${tank.name}: 🎁 2個パックGET！`, 2.2);
      const pick1 = WEAPON_ITEM_KEYS[Math.floor(Math.random() * WEAPON_ITEM_KEYS.length)];
      const pick2 = Math.random() < 0.5 ? 'umbrella' : 'heal';
      grantItemToTank(tank, pick1, true);
      grantItemToTank(tank, pick2, true);
    } else if (def.effect === 'allpack') {
      audio.play('fx_win');
      spawnRONumber(tank.x, tank.y - 84 * tank.scale, '🌈 全部入り!!', 'giant');
      showToast(`${tank.name}: 🌈 全部入りGET！（回復＋和傘＋強武器）`, 2.8);
      tank.hp = Math.min(tank.maxHp, tank.hp + 280);
      tank.umbrella = true;
      const wp = WEAPON_ITEM_KEYS[Math.floor(Math.random() * WEAPON_ITEM_KEYS.length)];
      tank.item = ITEM_DEFS[wp];
      if (!tank.isAI) tank.weapon = 2;
    } else if (def.effect === 'umbrella') {
      tank.umbrella = true;
      audio.play('item_shield');
      spawnRONumber(tank.x, tank.y - 62 * tank.scale, '☂️ 和傘!', 'giant');
      if (!silent) showToast(`${tank.name}: ☂️ 和傘で1回完全防御！`, 2.1);
    } else if (def.instant && def.healAmount) {
      const before = tank.hp;
      tank.hp = Math.min(tank.maxHp, tank.hp + def.healAmount);
      const healed = Math.round(tank.hp - before);
      audio.play('item_heal');
      spawnRONumber(tank.x, tank.y - 46 * tank.scale, `+${healed || def.healAmount}`, 'heal');
      spawnRONumber(tank.x, tank.y - 76 * tank.scale, 'HEAL!', 'label');
      if (!silent) showToast(`${tank.name}: ${def.icon}${def.name}で回復！`, 2.0);
    } else {
      tank.item = def;
      if (!tank.isAI) tank.weapon = 2;
      if (itemKey === 'rocket') audio.play('item_rocket');
      else if (itemKey === 'meteor') audio.play('item_meteor');
      else audio.play('item_get');
      spawnRONumber(tank.x, tank.y - 54 * tank.scale, `${def.icon}GET!`, 'giant');
      if (!silent) showToast(`${tank.name}: ${def.icon}${def.name}をGET！`, 2.1);
    }
    updateHUD();
  }

  function startMatch() {
    audio.unlock();
    audio.play('ui_start');
    audio.startBgm();
    state.stageIndex = settings.stage;
    state.turnCount = 1;
    state.matchTime = 0;
    state.nextAllPackAt = 180;
    buildTerrain(state.stageIndex);
    initAmbient(state.stageIndex);

    const count = Math.max(2, Math.min(5, settings.playerCount || 2));
    const typeKeys = Object.keys(TANK_TYPES);
    const margin = 150;
    const span = WORLD_W - margin * 2;
    state.tanks = [];

    const teamACount = Math.ceil(count / 2);
    for (let i = 0; i < count; i++) {
      const baseX = count === 1 ? WORLD_W / 2 : margin + (span * i) / (count - 1);
      const x = Math.max(110, Math.min(WORLD_W - 110, baseX + (Math.random() - 0.5) * 60));
      const facing = x < WORLD_W / 2 ? 1 : -1;
      const isAI = settings.mode === 'cpu' && i > 0;
      const tKey = i === 0 ? settings.tank : typeKeys[(i + Math.floor(Math.random() * typeKeys.length)) % typeKeys.length];
      const name = isAI ? `CPU${i}` : `P${i + 1}`;
      const team = settings.teamMode === 'team' ? (i < teamACount ? 'A' : 'B') : null;
      state.tanks.push(createTank(i, x, facing, tKey, isAI, name, team));
    }

    state.turn = 0;
    state.projectiles = [];
    state.crates = [];
    state.particles = [];
    state.smoke = [];
    state.debris = [];
    state.roNumbers = [];
    state.pendingShots = [];
    state.pendingMeteors = [];
    state.impactHold.active = false;
    state.charging = false;
    state.settleTimer = 0;
    state.aiTimer = 0;
    state.aiPlan = null;
    state.shake = 0;
    state.screenFlash = 0;
    state.hitStop = 0;
    state.camMode = 'overview';
    camBtn.textContent = 'ズーム';
    rollWind(true);

    // Drop 3 initial crates right away on turn 1!
    spawnItemCrate(WORLD_W * 0.28 + (Math.random() - 0.5) * 180);
    spawnItemCrate(WORLD_W * 0.50 + (Math.random() - 0.5) * 180);
    spawnItemCrate(WORLD_W * 0.72 + (Math.random() - 0.5) * 180);

    // Build dynamic HUD player cards for 2/3/4 players
    hudPlayersEl.innerHTML = '';
    state.tanks.forEach((t) => {
      const card = document.createElement('div');
      card.className = 'hud-pcard';
      card.id = `hud-pcard-${t.id}`;
      const teamBadge = t.team ? `<span class="team-tag ${t.team === 'A' ? 'team-a' : 'team-b'}">${t.team}</span>` : '';
      card.innerHTML = `
        <div class="player-badge">
          ${teamBadge}
          <span class="dot" style="background:${t.color};box-shadow:0 0 8px ${t.color}"></span>
          <span>${t.name}</span>
          <span id="p-hp-text-${t.id}" class="hp-text">${t.hp}</span>
          <span id="p-status-${t.id}" class="status-tag hidden"></span>
        </div>
        <div class="hp-bar"><div id="p-hp-fill-${t.id}" class="hp-fill" style="background:${t.color}"></div></div>
      `;
      hudPlayersEl.appendChild(card);
    });

    menuOverlay.classList.add('hidden');
    resultOverlay.classList.add('hidden');
    soundOverlay.classList.add('hidden');
    hudEl.classList.remove('hidden');
    controlsEl.classList.remove('hidden');
    resizeCanvas();

    state.phase = 'aim';
    state.camMode = state.userCamPref;
    camBtn.textContent = state.camMode === 'overview' ? 'ズーム' : '全体';
    state.turnTimer = TURN_TIME_LIMIT;
    state.lastCountSec = TURN_TIME_LIMIT;
    state.phaseWatchdog = 0;
    updateHUD();
    showToast(`${STAGES[state.stageIndex].name} — P1のターン`, 2.0);
  }

  function isTeammate(a, b) {
    return settings.teamMode === 'team' && a && b && a.id !== b.id && a.team && a.team === b.team;
  }

  function endTurn() {
    const alive = state.tanks.filter((t) => t.alive);
    if (settings.teamMode === 'team') {
      const aliveTeams = new Set(alive.map((t) => t.team));
      if (aliveTeams.size <= 1) {
        finishMatch();
        return;
      }
    } else if (alive.length <= 1) {
      finishMatch();
      return;
    }

    // Advance turn skipping defeated players
    for (let step = 0; step < state.tanks.length; step++) {
      state.turn = (state.turn + 1) % state.tanks.length;
      if (state.tanks[state.turn].alive) break;
    }
    state.turnCount++;
    const active = state.tanks[state.turn];
    active.fuel = active.maxFuel;

    // Decrement giant debuff duration
    if (active.giantTurns > 0) {
      active.giantTurns--;
      if (active.giantTurns === 0) {
        audio.play('item_shrink');
        spawnRONumber(active.x, active.y - 60, '元サイズ', 'label');
      }
    }

    rollWind(false);
    if (settings.windMode !== 'none') audio.play('fx_wind_change');

    // Drop crates generously every turn (up to 6 on field!)
    if (state.crates.length < 6) {
      spawnItemCrate();
      if (state.crates.length < 5) spawnItemCrate();
    }

    state.charging = false;
    fireBtn.classList.remove('charging');
    state.turnTimer = TURN_TIME_LIMIT;
    state.lastCountSec = TURN_TIME_LIMIT;
    state.phaseWatchdog = 0;
    state.projectiles = [];
    state.pendingShots = [];
    state.pendingMeteors = [];
    state.impactHold.active = false;
    state.lockOn.active = false;
    state.hitStop = 0;

    if (active.isAI) {
      state.phase = 'ai_wait';
      state.aiTimer = 0.85;
      const targets = state.tanks.filter((t) => t.alive && t.id !== active.id && !isTeammate(active, t));
      const target = targets[Math.floor(Math.random() * targets.length)] || state.tanks.find((t) => t.alive && t.id !== active.id) || state.tanks[0];
      state.aiPlan = planAIShot(active, target);
      audio.play('fx_turn_p2');
      showToast(`${active.name}が狙いを定めている…`, 1.4);
    } else {
      state.phase = 'aim';
      state.camMode = state.userCamPref;
      camBtn.textContent = state.camMode === 'overview' ? 'ズーム' : '全体';
      audio.play(active.id === 0 ? 'fx_turn_p1' : 'fx_turn_p2');
      showToast(`${active.name}のターン`, 1.4);
    }
    updateHUD();
  }

  function finishMatch() {
    state.phase = 'gameover';
    state.charging = false;
    fireBtn.classList.remove('charging');
    state.turnTimer = TURN_TIME_LIMIT;
    state.lastCountSec = TURN_TIME_LIMIT;
    state.phaseWatchdog = 0;
    state.projectiles = [];
    state.pendingShots = [];
    state.pendingMeteors = [];
    state.impactHold.active = false;
    state.lockOn.active = false;
    state.hitStop = 0;
    const alive = state.tanks.filter((t) => t.alive);
    const title = document.getElementById('result-title');
    const kicker = document.getElementById('result-kicker');
    const desc = document.getElementById('result-desc');

    if (alive.length === 0) {
      kicker.textContent = 'DRAW';
      title.textContent = '引き分け！';
      desc.textContent = '全機戦闘不能になった';
      audio.play('fx_draw');
    } else if (settings.teamMode === 'team') {
      const winTeam = alive[0].team;
      const teamMembers = alive.map((t) => t.name).join('・');
      kicker.textContent = `TEAM ${winTeam} VICTORY`;
      title.textContent = `チーム ${winTeam} の勝利！`;
      desc.textContent = `生き残り: ${teamMembers}`;
      audio.play('fx_win');
    } else {
      const winner = alive[0];
      const playerWon = !winner.isAI && winner.id === 0;
      kicker.textContent = (settings.mode === 'cpu' && winner.isAI) ? 'DEFEAT' : 'VICTORY';
      title.textContent = `${winner.name} の勝利！`;
      desc.textContent = `${winner.type.name} / 残りHP ${Math.ceil(winner.hp)}`;
      audio.play(playerWon || settings.mode !== 'cpu' ? 'fx_win' : 'fx_lose');
    }
    resultOverlay.classList.remove('hidden');
  }

  function getSelectedWeapon(tank) {
    if (tank.weapon === 2 && tank.item && !tank.item.instant) {
      return tank.item.weapon;
    }
    return tank.type.weapons[Math.min(1, tank.weapon)];
  }

  function getBarrelTip(tank) {
    const s = tank.scale;
    const rad = (tank.angle * Math.PI) / 180;
    const dirX = Math.cos(rad) * tank.facing;
    const dirY = -Math.sin(rad);
    const pivotX = tank.x;
    const pivotY = tank.y - 19 * s;
    const len = 30 * s;
    return { pivotX, pivotY, x: pivotX + dirX * len, y: pivotY + dirY * len, dirX, dirY };
  }

  function fireTankWeapon(tank) {
    if (!tank.alive) return;
    const isItem = tank.weapon === 2 && tank.item && !tank.item.instant;
    const w = getSelectedWeapon(tank);
    tank.prevPower = tank.power;

    const tip = getBarrelTip(tank);
    const speed = (MIN_POWER_SPEED + (tank.power / 100) * (MAX_POWER_SPEED - MIN_POWER_SPEED)) * w.speedMult;

    if (w.mode === 'salvo9') {
      // Aim normally -> fire 9 HQ-9 missiles spreading naturally along THAT exact trajectory!
      audio.play('multi9_launch');
      showToast(`${tank.name}: マルチミサイル9発 発射！`, 1.4);
      const expPool = ['exp_small', 'exp_medium', 'exp_big', 'exp_shockwave', 'exp_medium', 'exp_big', 'exp_small', 'exp_big', 'exp_mega'];
      for (let i = 0; i < 9; i++) {
        const slot = i - 4;
        const isLast = i === 8;
        const spreadDeg = slot * 1.6 + (Math.random() - 0.5) * 1.4;
        const spdVar = 0.93 + (i / 8) * 0.14 + (Math.random() - 0.5) * 0.04;
        state.pendingShots.push({
          delay: i * 0.075,
          ownerId: tank.id,
          weapon: {
            ...w,
            radius: isLast ? 48 : w.radius,
            splash: isLast ? 76 : w.splash,
            sfxExp: expPool[i],
            sfxRate: isLast ? 0.94 : (0.86 + Math.random() * 0.30),
            sfxGain: isLast ? 1.15 : (0.82 + i * 0.03)
          },
          speed: speed * spdVar,
          offsetRad: (spreadDeg * Math.PI) / 180
        });
      }
      // Always zoom-follow the projectile when fired!
      state.camMode = 'follow';
      camBtn.textContent = '全体';
    } else {
      const gap = w.shotGap || 0.22;
      const mid = (w.count - 1) / 2;
      for (let i = 0; i < w.count; i++) {
        const offsetDeg = w.spreadDeg ? (i - mid) * w.spreadDeg : 0;
        const spdVar = w.count >= 5 ? (0.94 + (i / Math.max(1, w.count - 1)) * 0.12) : 1.0;
        state.pendingShots.push({
          delay: i * gap,
          ownerId: tank.id,
          weapon: w,
          speed: speed * spdVar,
          offsetRad: (offsetDeg * Math.PI) / 180
        });
      }
      // Always zoom-follow the projectile when fired!
      state.camMode = 'follow';
      camBtn.textContent = '全体';
    }

    if (isItem) {
      tank.item = null;
      tank.weapon = 0;
    }

    state.shotCooldown = 0;
    state.phase = 'projectile';
    updateHUD();
  }

  function spawnProjectile(ownerId, w, speed, offsetRad = 0, homing = null) {
    const tank = state.tanks[ownerId];
    if (!tank || !tank.alive) return;
    const tip = getBarrelTip(tank);
    tank.recoil = 1.0;

    if (homing) {
      // Launch upward from tank rack and keep the SAME projectile alive as it curves into the target!
      const lx = tank.x - tank.facing * 6 + homing.slot * 5;
      const ly = tank.y - 26 * tank.scale;
      const launchAng = -Math.PI / 2 + homing.slot * 0.095 + tank.facing * 0.12;
      audio.play('shot_multi', { rate: 0.92 + Math.random() * 0.2, gain: 0.45 });
      state.projectiles.push({
        ownerId,
        weapon: w,
        x: lx,
        y: ly,
        vx: Math.cos(launchAng) * speed,
        vy: Math.sin(launchAng) * speed,
        age: 0,
        bouncesLeft: 0,
        hasSplit: true,
        homing,
        trail: [],
        spin: 0
      });
      // Launch smoke puff at the rack
      for (let i = 0; i < 4; i++) {
        state.smoke.push({
          x: lx + (Math.random() - 0.5) * 8,
          y: ly + i * 3,
          vx: (Math.random() - 0.5) * 26,
          vy: 18 + Math.random() * 32,
          size: 6 + Math.random() * 5,
          life: 0.6 + Math.random() * 0.3,
          maxLife: 0.9,
          color: 'rgba(240,245,255,0.68)'
        });
      }
      return;
    }

    audio.play(w.sfxShot || 'shot_cannon');
    const baseAng = Math.atan2(tip.dirY, tip.dirX) + offsetRad;
    state.projectiles.push({
      ownerId,
      weapon: w,
      x: tip.x,
      y: tip.y,
      vx: Math.cos(baseAng) * speed,
      vy: Math.sin(baseAng) * speed,
      age: 0,
      bouncesLeft: w.bounces || 0,
      hasSplit: false,
      trail: [],
      spin: 0
    });

    // Dramatic muzzle blast + smoke ring
    for (let i = 0; i < 16; i++) {
      const a = Math.atan2(tip.dirY, tip.dirX) + (Math.random() - 0.5) * 0.85;
      const spd = 80 + Math.random() * 200;
      state.particles.push({
        x: tip.x, y: tip.y,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
        life: 0.22 + Math.random() * 0.18, maxLife: 0.4,
        size: 3 + Math.random() * 5,
        color: i < 7 ? '#fff8d6' : i < 12 ? '#ff9f1c' : '#ff4d4d'
      });
    }
    for (let i = 0; i < 6; i++) {
      state.smoke.push({
        x: tip.x + tip.dirX * (i * 4),
        y: tip.y + tip.dirY * (i * 4),
        vx: tip.dirX * (25 + Math.random() * 35) + (Math.random() - 0.5) * 20,
        vy: tip.dirY * (25 + Math.random() * 35) - 20,
        size: 7 + Math.random() * 7,
        life: 0.65 + Math.random() * 0.35,
        maxLife: 1.0,
        color: 'rgba(220,220,225,0.65)'
      });
    }
  }

  function explodeAt(x, y, w, ownerId = 0) {
    // Sample real pixel colors right from the terrain before carving the crater!
    const sampledColors = [];
    try {
      const sx = Math.max(0, Math.floor(x - 24));
      const sy = Math.max(0, Math.floor(y - 24));
      const sw = Math.min(WORLD_W - sx, 48);
      const sh = Math.min(WORLD_H - sy, 48);
      if (sw > 0 && sh > 0) {
        const data = tCtx.getImageData(sx, sy, sw, sh).data;
        for (let k = 0; k < 28; k++) {
          const px = Math.floor(Math.random() * sw);
          const py = Math.floor(Math.random() * sh);
          const idx = (py * sw + px) * 4;
          if (data[idx + 3] > 180) {
            sampledColors.push(`rgb(${data[idx]},${data[idx + 1]},${data[idx + 2]})`);
          }
        }
      }
    } catch (_) {}

    carveCrater(x, y, w.radius, true);
    const isBig = w.radius >= 55;
    const isMega = w.radius >= 75;
    audio.play(w.sfxExp || (isBig ? 'exp_big' : 'exp_medium'), w.sfxRate ? { rate: w.sfxRate, gain: w.sfxGain } : null);
    state.shake = Math.min(44, Math.max(state.shake, isMega ? 40 : isBig ? 28 : 19));
    state.screenFlash = isMega ? 0.62 : isBig ? 0.40 : 0.24;
    // Don't repeatedly stall with hitStop during rapid multi-missile impacts
    const moreShotsFlying = state.projectiles.length > 1 || state.pendingShots.length > 0;
    if (!moreShotsFlying && state.hitStop <= 0) {
      state.hitStop = isMega ? 0.065 : isBig ? 0.04 : 0.02;
    }

    // Lock impact camera ONLY on the final projectile (never freeze camera on rock hit #1 of 9!)
    const nearTankHit = state.tanks.some((t) => t.alive && Math.hypot(t.x - x, (t.y - 14 * t.scale) - y) <= w.splash + 45 * t.scale);
    if (!moreShotsFlying) {
      state.impactHold = {
        active: true,
        timer: isMega ? 1.45 : nearTankHit ? 1.32 : 0.95,
        x,
        y,
        radius: w.radius,
        hitTank: nearTankHit
      };
    }

    // 1. Additive fireball core
    state.particles.push({
      flash: true, x, y, vx: 0, vy: 0,
      life: 0.24, maxLife: 0.24,
      size: w.radius * 1.65,
      color: '#fff4c2'
    });

    // 2. Double expanding shockwave rings
    state.particles.push({
      ring: true, x, y, vx: 0, vy: 0,
      life: 0.36, maxLife: 0.36,
      size: w.radius * 1.55,
      color: '#ffffff'
    });
    state.particles.push({
      ring: true, x, y, vx: 0, vy: 0,
      life: 0.52, maxLife: 0.52,
      size: w.radius * 2.1,
      color: w.color
    });

    // 3. Fiery sparks & glowing embers
    const sparkCount = isMega ? 62 : isBig ? 44 : 28;
    for (let i = 0; i < sparkCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 80 + Math.random() * (isMega ? 420 : isBig ? 320 : 230);
      state.particles.push({
        x, y,
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - (50 + Math.random() * 80),
        life: 0.35 + Math.random() * 0.55,
        maxLife: 0.9,
        size: 3 + Math.random() * (isBig ? 6 : 4),
        color: i % 4 === 0 ? '#ffffff' : i % 4 === 1 ? '#ffe066' : i % 4 === 2 ? '#ff6b35' : w.color
      });
    }

    // 4. Billowing smoke plumes
    const smokeCount = isMega ? 18 : isBig ? 12 : 8;
    for (let i = 0; i < smokeCount; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 25 + Math.random() * 85;
      state.smoke.push({
        x: x + Math.cos(a) * (w.radius * 0.25),
        y: y + Math.sin(a) * (w.radius * 0.25),
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - (38 + Math.random() * 48),
        size: 16 + Math.random() * (isBig ? 22 : 14),
        life: 1.0 + Math.random() * 0.9,
        maxLife: 1.9,
        color: i % 2 === 0 ? 'rgba(42,38,44,0.78)' : 'rgba(92,82,88,0.68)'
      });
    }

    // 5. Flying realistic jagged terrain debris chunks (extra dense + pixel-sampled colors + fine gravel dust!)
    const st = STAGES[state.stageIndex];
    const palette = sampledColors.length >= 4 ? sampledColors : st.debrisColors;
    const debrisCount = isMega ? 96 : isBig ? 64 : 40;
    for (let i = 0; i < debrisCount; i++) {
      const a = -Math.PI * (0.03 + Math.random() * 0.94);
      const isLarge = i < debrisCount * 0.22;
      const isFine = i > debrisCount * 0.62;
      const isEmber = !isLarge && Math.random() < 0.14;
      const spd = isLarge ? (120 + Math.random() * 280) : isFine ? (180 + Math.random() * 520) : (160 + Math.random() * 400);
      const rad = isLarge ? (6 + Math.random() * 9) : isFine ? (1.4 + Math.random() * 2.4) : (2.6 + Math.random() * 4.2);
      const sides = isFine ? 4 : (5 + Math.floor(Math.random() * 3));
      const pts = [];
      for (let v = 0; v < sides; v++) {
        const va = (v / sides) * Math.PI * 2;
        const vr = rad * (0.58 + Math.random() * 0.58);
        pts.push({ x: Math.cos(va) * vr, y: Math.sin(va) * vr });
      }
      state.debris.push({
        x: x + (Math.random() - 0.5) * (w.radius * 0.55),
        y: y + (Math.random() - 0.5) * (w.radius * 0.30),
        vx: Math.cos(a) * spd,
        vy: Math.sin(a) * spd - (45 + Math.random() * 110),
        rot: Math.random() * Math.PI * 2,
        vrot: (Math.random() - 0.5) * (isFine ? 26 : 18),
        pts,
        isLarge,
        isEmber,
        bounces: isLarge ? 2 : 1,
        color: isEmber ? (Math.random() < 0.5 ? '#ff9f1c' : '#ff4d4d') : palette[i % palette.length],
        life: isLarge ? (2.0 + Math.random() * 0.9) : isFine ? (0.9 + Math.random() * 0.65) : (1.2 + Math.random() * 0.7),
        maxLife: 2.8
      });
    }

    // Meteor item spawns 1 COLOSSAL blazing fireball that slowly drifts, locks on, then dives supersonically!
    if (w.effect === 'meteor') {
      audio.play('item_meteor');
      const enemies = state.tanks.filter((t) => t.alive && t.id !== ownerId && !isTeammate(state.tanks[ownerId], t));
      let target = enemies[0] || state.tanks[ownerId];
      let bestD = Infinity;
      for (const e of enemies) {
        const d = Math.abs(e.x - x);
        if (d < bestD) { bestD = d; target = e; }
      }
      const tx = target ? target.x : x;
      const ty = target ? (target.y - 16 * target.scale) : y;
      state.lockOn = { active: true, x: tx, y: ty, timer: 2.0 };
      state.pendingMeteors.push({
        delay: 0.22,
        ownerId,
        targetX: tx,
        targetY: ty,
        superMeteor: true
      });
    }

    // Check if explosion hits any crate -> grab it!
    for (let i = state.crates.length - 1; i >= 0; i--) {
      const c = state.crates[i];
      if (Math.hypot(c.x - x, c.y - y) < w.splash + 26) {
        const owner = state.tanks[ownerId];
        state.crates.splice(i, 1);
        if (owner && owner.alive) {
          audio.play('item_box_break');
          grantItemToTank(owner, c.itemKey);
        }
      }
    }

    // Damage & knockback tanks (respecting team friendly-fire setting!)
    const ownerTank = state.tanks[ownerId];
    let hitOtherTank = false;
    for (const tank of state.tanks) {
      if (!tank.alive) continue;
      if (!settings.friendlyFire && isTeammate(ownerTank, tank)) continue;
      const hitCenterY = tank.y - 14 * tank.scale;
      const dx = tank.x - x;
      const dy = hitCenterY - y;
      const dist = Math.hypot(dx, dy);
      const effectiveSplash = w.splash + 20 * tank.scale;
      if (dist <= effectiveSplash) {
        // Traditional Japanese Wagasa Umbrella blocks 100% of one enemy hit!
        if (tank.umbrella && tank.id !== ownerId) {
          tank.umbrella = false;
          audio.play('item_shield');
          audio.play('exp_metal');
          spawnRONumber(tank.x, tank.y - 54 * tank.scale, '☂️ 防御!!', 'heal');
          showToast(`${tank.name}の和傘が完全防御！`, 1.8);
          // Burst of crimson wagasa sakura/paper petals
          for (let k = 0; k < 18; k++) {
            const a = Math.random() * Math.PI * 2;
            const spd = 70 + Math.random() * 170;
            state.particles.push({
              x: tank.x, y: tank.y - 28 * tank.scale,
              vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 60,
              life: 0.65, maxLife: 0.65, size: 4 + Math.random() * 4,
              color: k % 2 === 0 ? '#e11d48' : '#fef2f2'
            });
          }
          continue;
        }
        if (tank.id !== ownerId) hitOtherTank = true;
        const factor = Math.max(0.2, 1 - dist / (effectiveSplash + 12));
        const giantMult = tank.giantTurns > 0 ? 1.25 : 1.0;
        const isCrit = factor > 0.84;
        const dmg = Math.round(w.damage * factor * giantMult);
        tank.hp = Math.max(0, tank.hp - dmg);
        tank.hurtTimer = isCrit ? 1.45 : 1.05;

        const ang = Math.atan2(dy - 14, dx);
        tank.vx += Math.cos(ang) * w.knockback * factor;
        tank.vy += Math.sin(ang) * w.knockback * factor - 80 * factor;
        tank.onGround = false;

        audio.play(isCrit ? 'fx_ro_crit' : 'fx_ro_hit');
        spawnRONumber(tank.x, tank.y - 42 * tank.scale, dmg, isCrit ? 'crit' : 'normal');
        if (isCrit) {
          spawnRONumber(tank.x, tank.y - 78 * tank.scale, 'CRITICAL!!', 'label');
        }
        // Pinpoint direct hit -> Smash-Bros Screen KO glass-crack slam! (never on self-hit)
        if (tank.id !== ownerId && factor > 0.89 && dmg >= 45) {
          triggerScreenKO(tank, dmg);
        }

        // Giant gag effect! (MASSIVE 4.5x target for 3 turns!)
        if (w.effect === 'giant') {
          tank.giantTurns = 3;
          audio.play('item_giant');
          spawnRONumber(tank.x, tank.y - 120, 'SUPER GIANT!!', 'giant');
          showToast(`${tank.name}が超巨大化した！`, 2.2);
        }

        if (tank.hp <= 0) {
          tank.alive = false;
          spawnDeathBoom(tank.x, tank.y - 12);
        }
      }
    }

    // Trigger Shuffle ONLY when the shot actually hits someone other than the shooter!
    if (w.effect === 'shuffle') {
      if (hitOtherTank) {
        const aliveTanks = state.tanks.filter((t) => t.alive);
        if (aliveTanks.length >= 2) {
          const spots = aliveTanks.map((t) => ({ x: t.x, y: t.y, facing: t.facing }));
          for (let tries = 0; tries < 8; tries++) {
            for (let i = spots.length - 1; i > 0; i--) {
              const j = Math.floor(Math.random() * (i + 1));
              const tmp = spots[i]; spots[i] = spots[j]; spots[j] = tmp;
            }
            if (aliveTanks.every((t, idx) => Math.abs(spots[idx].x - t.x) > 40)) break;
          }
          aliveTanks.forEach((t, idx) => {
            for (let k = 0; k < 14; k++) {
              const a = Math.random() * Math.PI * 2;
              const spd = 60 + Math.random() * 140;
              state.particles.push({
                x: t.x, y: t.y - 16, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
                life: 0.45, maxLife: 0.45, size: 4 + Math.random() * 4, color: k % 2 === 0 ? '#38bdf8' : '#f472b6'
              });
            }
            t.x = spots[idx].x;
            t.y = spots[idx].y - 6;
            t.facing = spots[idx].facing;
            t.vx = 0;
            t.vy = 0;
            t.onGround = false;
            for (let k = 0; k < 14; k++) {
              const a = Math.random() * Math.PI * 2;
              const spd = 60 + Math.random() * 140;
              state.particles.push({
                x: t.x, y: t.y - 16, vx: Math.cos(a) * spd, vy: Math.sin(a) * spd,
                life: 0.45, maxLife: 0.45, size: 4 + Math.random() * 4, color: k % 2 === 0 ? '#ffd166' : '#38bdf8'
              });
            }
            spawnRONumber(t.x, t.y - 52, 'WARP!', 'giant');
          });
          audio.play('fx_ufo');
          showToast('🔀 全員の場所が入れ替わった！！', 2.4);
        }
      } else {
        showToast('シャッフル失敗…（相手に当てると発動！）', 1.6);
      }
    }
    updateHUD();
  }

  // Smash-Bros style Screen KO + JRPG "会心の一撃!" flash overlay on pinpoint direct hits!
  function triggerScreenKO(tank, dmg) {
    if (state.screenKO && state.screenKO.t < 0.8) return;
    audio.play('fx_kaishin');
    state.screenFlash = 0.92;
    state.kaishinFlash = 0.62;
    const cracks = [];
    const spokes = 11;
    for (let i = 0; i < spokes; i++) {
      const ang = (i / spokes) * Math.PI * 2 + (Math.random() - 0.5) * 0.25;
      const segs = [];
      let r = 0;
      let a = ang;
      for (let s = 0; s < 5; s++) {
        r += 38 + Math.random() * 58;
        a += (Math.random() - 0.5) * 0.34;
        segs.push({ x: Math.cos(a) * r, y: Math.sin(a) * r });
      }
      cracks.push(segs);
    }
    state.screenKO = {
      t: 0,
      dur: 1.65,
      color: tank.color,
      name: tank.name,
      dmg,
      cracked: false,
      cracks
    };
    state.impactHold = {
      active: true,
      timer: Math.max(state.impactHold.timer, 1.85),
      x: tank.x,
      y: tank.y,
      radius: 65
    };
  }

  function spawnDeathBoom(x, y) {
    audio.play('exp_mega');
    state.shake = 46;
    state.screenFlash = 0.68;
    for (let i = 0; i < 65; i++) {
      const a = Math.random() * Math.PI * 2;
      const spd = 80 + Math.random() * 340;
      state.particles.push({
        x, y,
        vx: Math.cos(a) * spd, vy: Math.sin(a) * spd - 90,
        life: 0.6 + Math.random() * 0.7, maxLife: 1.3,
        size: 4 + Math.random() * 8,
        color: i % 2 === 0 ? '#ff6b35' : '#ffd166'
      });
    }
  }

  // Numerical AI Trajectory Planner
  function simulateShotDistance(shooter, target, angleDeg, powerPct, weapon) {
    const rad = (angleDeg * Math.PI) / 180;
    const facing = target.x >= shooter.x ? 1 : -1;
    let x = shooter.x + Math.cos(rad) * facing * 30;
    let y = shooter.y - 19 - Math.sin(rad) * 30;
    const speed = (MIN_POWER_SPEED + (powerPct / 100) * (MAX_POWER_SPEED - MIN_POWER_SPEED)) * weapon.speedMult;
    let vx = Math.cos(rad) * facing * speed;
    let vy = -Math.sin(rad) * speed;
    const dt = 0.032;
    let bestDist = Infinity;

    for (let i = 0; i < 160; i++) {
      vx += state.wind * WIND_ACCEL * weapon.windMult * dt;
      vy += GRAVITY * dt;
      x += vx * dt;
      y += vy * dt;
      const d = Math.hypot(x - target.x, y - (target.y - 14 * target.scale));
      if (d < bestDist) bestDist = d;
      if (x < -80 || x > WORLD_W + 80 || y > WORLD_H + 60) break;
      if (i > 2 && isSolid(x, y)) break;
    }
    return bestDist;
  }

  function planAIShot(shooter, target) {
    const facing = target.x >= shooter.x ? 1 : -1;
    const weaponIdx = shooter.item && !shooter.item.instant ? 2 : (Math.random() < 0.35 ? 1 : 0);
    const prevW = shooter.weapon;
    shooter.weapon = weaponIdx;
    const w = getSelectedWeapon(shooter);
    shooter.weapon = prevW;

    let bestAngle = 48;
    let bestPower = 60;
    let bestErr = Infinity;

    for (let ang = 28; ang <= 76; ang += 6) {
      for (let pwr = 25; pwr <= 96; pwr += 6) {
        const err = simulateShotDistance(shooter, target, ang, pwr, w);
        if (err < bestErr) { bestErr = err; bestAngle = ang; bestPower = pwr; }
      }
    }
    // Fine-tune search only for normal/hard (keeps Easy & Very Easy genuinely forgiving!)
    if (settings.diff === 'normal' || settings.diff === 'hard') {
      for (let ang = bestAngle - 5; ang <= bestAngle + 5; ang += 2) {
        for (let pwr = Math.max(15, bestPower - 6); pwr <= Math.min(100, bestPower + 6); pwr += 2) {
          const err = simulateShotDistance(shooter, target, ang, pwr, w);
          if (err < bestErr) { bestErr = err; bestAngle = ang; bestPower = pwr; }
        }
      }
    }

    const spread = settings.diff === 'very_easy'
      ? { a: 22, p: 36 }
      : settings.diff === 'easy'
        ? { a: 16, p: 28 }
        : settings.diff === 'normal'
          ? { a: 8.5, p: 14 }
          : { a: 3.0, p: 5.0 };

    // On Very Easy / Easy, push aim deliberately off-center so CPU doesn't snipe the player!
    const jitter = (range) => {
      const r = Math.random() * 2 - 1;
      if (settings.diff === 'very_easy') {
        const sign = r < 0 ? -1 : 1;
        return sign * (0.55 + Math.abs(r) * 0.45) * range;
      }
      if (settings.diff === 'easy') {
        const sign = r < 0 ? -1 : 1;
        return sign * (0.38 + Math.abs(r) * 0.62) * range;
      }
      return r * range;
    };

    return {
      facing,
      weapon: weaponIdx,
      angle: Math.max(10, Math.min(85, Math.round(bestAngle + jitter(spread.a)))),
      power: Math.max(18, Math.min(100, Math.round(bestPower + jitter(spread.p))))
    };
  }

  function moveTankHorizontal(tank, dir, dt) {
    if (!tank.alive || tank.fuel <= 0) return;
    tank.facing = dir;
    const step = dir * MOVE_SPEED * dt;
    const nx = Math.max(24, Math.min(WORLD_W - 24, tank.x + step));

    let foundY = null;
    for (let dy = -MAX_CLIMB; dy <= 4; dy++) {
      if (!isSolid(nx, tank.y + dy - 1) && isSolid(nx, tank.y + dy + 1)) {
        foundY = tank.y + dy;
        break;
      }
    }
    if (foundY !== null) {
      tank.x = nx;
      tank.y = foundY;
      tank.fuel = Math.max(0, tank.fuel - Math.abs(step) * 0.65);
      tank.wheelPhase += dir * dt * 11;
      state.treadTick -= dt;
      if (state.treadTick <= 0) {
        state.treadAlt = !state.treadAlt;
        audio.play(state.treadAlt ? 'move_tread1' : 'move_tread2');
        state.treadTick = 0.11;
      }
    } else if (!isSolid(nx, tank.y + 4)) {
      tank.x = nx;
      tank.onGround = false;
      tank.fuel = Math.max(0, tank.fuel - Math.abs(step) * 0.65);
    }
  }

  function updateTankPhysics(tank, dt) {
    if (!tank.alive) return;
    tank.recoil = Math.max(0, tank.recoil - dt * 4.8);
    tank.hurtTimer = Math.max(0, (tank.hurtTimer || 0) - dt);
    const targetScale = tank.giantTurns > 0 ? 4.5 : 1.0;
    tank.scale += (targetScale - tank.scale) * Math.min(1, dt * 6);

    // Gentle idle exhaust puff
    tank.exhaustTimer -= dt;
    if (tank.exhaustTimer <= 0) {
      tank.exhaustTimer = 0.45 + Math.random() * 0.25;
      state.smoke.push({
        x: tank.x - tank.facing * 20 * tank.scale,
        y: tank.y - 16 * tank.scale,
        vx: -tank.facing * 12 + state.wind * 1.5,
        vy: -22 - Math.random() * 14,
        size: (4 + Math.random() * 3) * tank.scale,
        life: 0.6, maxLife: 0.6,
        color: 'rgba(210,220,235,0.34)'
      });
    }

    if (tank.onGround && !isSolid(tank.x, tank.y + 2)) tank.onGround = false;
    if (!tank.onGround) {
      tank.vy += GRAVITY * dt;
      tank.x += tank.vx * dt;
      tank.y += tank.vy * dt;
      tank.vx *= 0.985;
      if (tank.vy >= 0 && isSolid(tank.x, tank.y)) {
        let lift = 0;
        while (lift < 28 && isSolid(tank.x, tank.y - 1)) { tank.y -= 1; lift++; }
        if (tank.vy > 180) audio.play('move_land');
        tank.vy = 0; tank.vx = 0; tank.onGround = true;
      }
    }

    if (tank.x < 16) { tank.x = 16; tank.vx = 0; }
    if (tank.x > WORLD_W - 16) { tank.x = WORLD_W - 16; tank.vx = 0; }

    // Drop kill check
    if (tank.y > WORLD_H + 30) {
      tank.hp = 0;
      tank.alive = false;
      audio.play('fx_drop_fall');
      audio.play('fx_splash');
      spawnRONumber(Math.max(80, Math.min(WORLD_W - 80, tank.x)), WORLD_H - 70, 'DROP!!', 'crit');
      updateHUD();
    }

    tank.slope = getTerrainSlope(tank.x, tank.y);

    // Pick up nearby item crates
    for (let i = state.crates.length - 1; i >= 0; i--) {
      const c = state.crates[i];
      if (Math.hypot(tank.x - c.x, (tank.y - 14 * tank.scale) - c.y) < 32 * tank.scale + 16) {
        state.crates.splice(i, 1);
        grantItemToTank(tank, c.itemKey);
      }
    }
  }

  function updateCrates(dt) {
    for (let i = state.crates.length - 1; i >= 0; i--) {
      const c = state.crates[i];
      c.bob += dt * 3;
      if (!c.onGround) {
        if (c.hasChute) {
          c.swayPhase += dt * 2.2;
          c.x += (state.wind * 5.2 + Math.sin(c.swayPhase) * 14) * dt;
          c.y += c.vy * dt;
        } else {
          c.vy += GRAVITY * dt;
          c.y += c.vy * dt;
        }
        c.x = Math.max(80, Math.min(WORLD_W - 80, c.x));
        if (isSolid(c.x, c.y + 15)) {
          while (isSolid(c.x, c.y + 14) && c.y > 0) c.y -= 1;
          c.hasChute = false;
          c.onGround = true;
          c.vy = 0;
          audio.play('item_land');
        }
        if (c.y > WORLD_H + 60) {
          state.crates.splice(i, 1);
        }
      } else if (!isSolid(c.x, c.y + 18)) {
        c.onGround = false;
      }
    }
  }

  function updateCamera(dt) {
    const coverZoom = Math.min(state.viewW / WORLD_W, state.viewH / WORLD_H);
    const active = state.tanks[state.turn];
    let camSpeed = 4.6;

    // Prioritize following remaining flying projectiles over impactHold
    // so if missile #1 of 9 hits a rock nearby, the camera chases the rest of the salvo!
    if (state.projectiles.length > 0 && state.camMode === 'follow') {
      const shooter = state.tanks[state.turn];
      let p = state.projectiles[0];
      if (state.projectiles.length > 1 && shooter) {
        let bestDist = -1;
        for (const cand of state.projectiles) {
          const d = Math.hypot(cand.x - shooter.x, cand.y - shooter.y);
          if (d > bestDist) { bestDist = d; p = cand; }
        }
      }
      // Phase 1 & 2 (Psychology: Looming Effect / Anticipation before impact!):
      // Check if a descending projectile is closing in on any tank (or terrain ahead)
      let loom = 0;
      let focusX = p.x + p.vx * 0.14;
      let focusY = p.y + p.vy * 0.10;
      for (const t of state.tanks) {
        if (!t.alive || (p.age < 0.35 && t.id === p.ownerId)) continue;
        const d = Math.hypot(p.x - t.x, p.y - (t.y - 14 * t.scale));
        if (d < 340) {
          // Ease-in anticipation zoom as the shell closes in BEFORE it hits!
          const tNear = 1 - Math.max(0, Math.min(1, (d - 45) / 295));
          const eased = tNear * tNear * (3 - 2 * tNear);
          if (eased > loom) {
            loom = eased;
            // Lead gaze gently toward the midpoint between shell and target tank
            focusX = p.x + (t.x - p.x) * (0.35 + eased * 0.35);
            focusY = p.y + ((t.y - 14 * t.scale) - p.y) * (0.35 + eased * 0.35);
          }
        }
      }
      const baseFollowZoom = Math.max(coverZoom * 1.32, Math.min(0.95, coverZoom * 1.52));
      const peakLoomZoom = Math.max(coverZoom * 2.38, Math.min(1.36, coverZoom * 2.68));
      state.camTarget.x = Math.max(200, Math.min(WORLD_W - 200, focusX));
      state.camTarget.y = Math.max(150, Math.min(WORLD_H - 150, focusY));
      state.camTarget.zoom = baseFollowZoom + (peakLoomZoom - baseFollowZoom) * loom;
      camSpeed = 5.2 + loom * 3.8;
    } else if (state.impactHold.active) {
      // Phase 3 (Impact & Release):
      // Near/direct tank hit holds a crisp close-up; empty ground hit stays calm so real hits feel startling!
      const holdZoom = state.impactHold.hitTank
        ? Math.max(coverZoom * 2.15, Math.min(1.26, coverZoom * 2.42))
        : Math.max(coverZoom * 1.45, Math.min(0.95, coverZoom * 1.62));
      state.camTarget.x = Math.max(190, Math.min(WORLD_W - 190, state.impactHold.x));
      state.camTarget.y = Math.max(150, Math.min(WORLD_H - 150, state.impactHold.y - 18));
      state.camTarget.zoom = holdZoom;
      camSpeed = state.impactHold.hitTank ? 6.2 : 4.2;
    } else if (state.camMode === 'follow' && active && active.alive) {
      state.camTarget.x = Math.max(240, Math.min(WORLD_W - 240, active.x));
      state.camTarget.y = Math.max(180, Math.min(WORLD_H - 180, active.y - 40));
      state.camTarget.zoom = Math.max(coverZoom * 1.4, Math.min(1.08, coverZoom * 1.72));
    } else {
      state.camTarget.x = WORLD_W / 2;
      state.camTarget.y = WORLD_H / 2;
      state.camTarget.zoom = coverZoom * 0.98;
      camSpeed = 3.6; // smooth unhurried glide back out to overview
    }

    const lerp = 1 - Math.exp(-dt * camSpeed);
    state.cam.x += (state.camTarget.x - state.cam.x) * lerp;
    state.cam.y += (state.camTarget.y - state.cam.y) * lerp;
    state.cam.zoom += (state.camTarget.zoom - state.cam.zoom) * lerp;
    state.shake = Math.max(0, state.shake - dt * 26);
    state.screenFlash = Math.max(0, state.screenFlash - dt * 2.4);
    state.kaishinFlash = Math.max(0, state.kaishinFlash - dt * 1.85);
  }

  function screenToWorld(clientX, clientY) {
    const rect = canvas.getBoundingClientRect();
    return {
      x: (clientX - rect.left - state.viewW / 2) / state.cam.zoom + state.cam.x,
      y: (clientY - rect.top - state.viewH / 2) / state.cam.zoom + state.cam.y
    };
  }

  function update(dt) {
    state.time += dt;
    if (state.phase !== 'menu' && state.phase !== 'gameover') {
      state.matchTime += dt;
      if (state.matchTime >= state.nextAllPackAt) {
        state.nextAllPackAt += 180; // every 3 minutes!
        spawnItemCrate(WORLD_W * 0.5 + (Math.random() - 0.5) * 320, 'allpack');
      }
    }

    if (state.hitStop > 0) {
      state.hitStop -= dt;
      return;
    }

    if (state.toastTimer > 0) {
      state.toastTimer -= dt;
      if (state.toastTimer <= 0) toastEl.classList.add('hidden');
    }

    const st = STAGES[state.stageIndex];
    for (const a of state.ambient) {
      const wp = (state.wind === 0 ? 1.2 : state.wind) * (st.particleType === 'cloud' ? 4.2 : 12);
      a.x += wp * dt;
      if (st.particleType === 'snow') a.y += 28 * dt;
      if (st.particleType === 'dust') a.y += Math.sin(state.time + a.x * 0.02) * 8 * dt;
      if (a.x > WORLD_W + 80) a.x = -80;
      if (a.x < -80) a.x = WORLD_W + 80;
      if (a.y > WORLD_H) a.y = -10;
    }

    // Impact hold timer
    if (state.impactHold.active) {
      state.impactHold.timer -= dt;
      if (state.impactHold.timer <= 0 && state.projectiles.length === 0 && state.pendingMeteors.length === 0) {
        state.impactHold.active = false;
      }
    }

    // Lock-on reticle countdown
    if (state.lockOn.active) {
      state.lockOn.timer -= dt;
      if (state.lockOn.timer <= 0) state.lockOn.active = false;
    }

    // Screen KO (pinpoint slam into glass!) animation
    if (state.screenKO) {
      const ko = state.screenKO;
      ko.t += dt;
      if (!ko.cracked && ko.t >= 0.38) {
        ko.cracked = true;
        audio.play('exp_ice');
        audio.play('exp_metal');
        state.shake = Math.max(state.shake, 36);
        state.screenFlash = Math.max(state.screenFlash, 0.52);
      }
      if (ko.t >= ko.dur) {
        state.screenKO = null;
      }
    }

    // Pending meteor / HQ-9 vertical missile rain-down barrage
    for (let i = state.pendingMeteors.length - 1; i >= 0; i--) {
      const m = state.pendingMeteors[i];
      m.delay -= dt;
      if (m.delay <= 0) {
        state.pendingMeteors.splice(i, 1);
        if (m.superMeteor) {
          // Spawn huge fireball high in the sky — starts drifting slowly, then locks on & accelerates wildly!
          const startX = Math.max(120, Math.min(WORLD_W - 120, m.targetX - 240));
          state.projectiles.push({
            ownerId: m.ownerId,
            weapon: {
              name: '超巨大メテオ', shape: 'meteor', damage: 420, radius: 96, splash: 140,
              color: '#ff6b35', trail: '#ffbe0b', windMult: 0, knockback: 420,
              sfxExp: 'exp_mega', sfxRate: 0.86, sfxGain: 1.2
            },
            x: startX,
            y: 95,
            vx: 95,
            vy: 38,
            age: 0.2,
            bouncesLeft: 0,
            hasSplit: true,
            superMeteor: { tx: m.targetX, ty: m.targetY, lockTime: 0.72, locked: false },
            trail: [],
            spin: 0
          });
        } else if (m.isMissile) {
          state.projectiles.push({
            ownerId: m.ownerId,
            weapon: m.weapon,
            x: m.targetX + (Math.random() - 0.5) * 40,
            y: -55,
            vx: (Math.random() - 0.5) * 35,
            vy: 690 + Math.random() * 90,
            age: 0.25,
            bouncesLeft: 0,
            hasSplit: true,
            trail: [],
            spin: 0
          });
        } else {
          state.projectiles.push({
            ownerId: m.ownerId,
            weapon: { name: '隕石', shape: 'meteor', damage: 170, radius: 46, splash: 68, color: '#ff7b00', trail: '#ffbe0b', windMult: 0, knockback: 210, sfxExp: 'exp_big' },
            x: m.targetX - 180,
            y: -60,
            vx: 260,
            vy: 640,
            age: 0.2,
            bouncesLeft: 0,
            hasSplit: true,
            trail: [],
            spin: 0
          });
        }
      }
    }

    const active = state.tanks[state.turn];

    if (state.phase === 'aim' && active && active.alive && !active.isAI) {
      state.turnTimer -= dt;
      if (state.turnTimer <= 0) {
        state.turnTimer = 0;
        state.charging = false;
        fireBtn.classList.remove('charging');
        audio.play('ui_error');
        showToast('時間切れ！', 1.2);
        endTurn();
        return;
      }

      if (state.input.left) moveTankHorizontal(active, -1, dt);
      if (state.input.right) moveTankHorizontal(active, 1, dt);
      if (state.input.angUp) active.angle = Math.min(89, active.angle + 58 * dt);
      if (state.input.angDown) active.angle = Math.max(2, active.angle - 58 * dt);

      if (state.charging) {
        if (performance.now() - state.chargeStart > 220) {
          if (!state.chargeResetDone) {
            // Every hold-charge starts cleanly from the left (18%) so you can always nail MAX on the first rise!
            state.chargeValue = 18;
            state.chargeDir = 1;
            state.chargeResetDone = true;
          }
          // Crisp, controllable sweep speed (56%/s) so releasing FIRE stops dead-on!
          state.chargeValue += state.chargeDir * 56 * dt;
          if (state.chargeValue >= 100) {
            state.chargeValue = 100;
            state.chargeDir = -1;
            audio.play('ui_charge_max');
          } else if (state.chargeValue <= 12) {
            state.chargeValue = 12;
            state.chargeDir = 1;
          }
          const snapped = Math.round(state.chargeValue);
          active.power = snapped;
          powerVal.textContent = `${snapped}%`;
          powerFill.style.width = `${snapped}%`;
        }
      }
      updateHUD();
    } else if (state.phase === 'ai_wait') {
      state.turnTimer -= dt;
      state.aiTimer -= dt;
      if (!active || !active.alive) {
        endTurn();
        return;
      }
      if (!state.aiPlan) {
        state.aiPlan = planAIShot(active, state.tanks[0]);
      }
      if (state.aiPlan) {
        active.facing = state.aiPlan.facing;
        active.weapon = state.aiPlan.weapon;
        active.angle += (state.aiPlan.angle - active.angle) * Math.min(1, dt * 6);
        active.power += (state.aiPlan.power - active.power) * Math.min(1, dt * 6);
      }
      if (state.aiTimer <= 0 || state.turnTimer <= 0) {
        if (state.aiPlan) {
          active.angle = state.aiPlan.angle;
          active.power = state.aiPlan.power;
        }
        fireTankWeapon(active);
      }
      updateHUD();
    } else if (state.phase === 'projectile') {
      state.phaseWatchdog += dt;
      if (state.phaseWatchdog > 10.0) {
        // Hard 10-second anti-freeze watchdog: never let a stray projectile stall the turn!
        state.projectiles = [];
        state.pendingShots = [];
        state.pendingMeteors = [];
        state.impactHold.active = false;
        endTurn();
        return;
      }
      if (state.pendingShots.length > 0) {
        state.shotCooldown += dt;
        const next = state.pendingShots[0];
        if (state.shotCooldown >= next.delay) {
          state.pendingShots.shift();
          spawnProjectile(next.ownerId, next.weapon, next.speed, next.offsetRad || 0, next.homing || null);
        }
      }

      const subSteps = 3;
      const sdt = dt / subSteps;
      for (let i = state.projectiles.length - 1; i >= 0; i--) {
        const p = state.projectiles[i];
        let hit = false;
        p.spin += dt * 16;

        for (let s = 0; s < subSteps; s++) {
          p.age += sdt;
          if (p.superMeteor) {
            // Phase 1: slow ominous drift in the sky; Phase 2: LOCK ON & supersonic dive!
            if (p.age < p.superMeteor.lockTime) {
              p.vx *= 0.992;
              p.vy += 28 * sdt;
            } else {
              if (!p.superMeteor.locked) {
                p.superMeteor.locked = true;
                audio.play('ui_lockon');
                audio.play('shot_rocket');
              }
              const dx = p.superMeteor.tx - p.x;
              const dy = p.superMeteor.ty - p.y;
              const targetAng = Math.atan2(dy, dx);
              const curAng = Math.atan2(p.vy, p.vx);
              let diff = targetAng - curAng;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              const nextAng = curAng + Math.max(-9.5 * sdt, Math.min(9.5 * sdt, diff));
              const curSpd = Math.hypot(p.vx, p.vy);
              const nextSpd = Math.min(1280, curSpd + 1650 * sdt);
              p.vx = Math.cos(nextAng) * nextSpd;
              p.vy = Math.sin(nextAng) * nextSpd;
            }
          } else if (p.homing) {
            if (p.age < p.homing.turnDelay) {
              // Phase 1: crisp upward boost fanning slightly outward
              p.vy -= 140 * sdt;
            } else {
              // Phase 2: smooth natural homing arc straight into the locked-on point!
              const dx = p.homing.tx - p.x;
              const dy = p.homing.ty - p.y;
              const curAng = Math.atan2(p.vy, p.vx);
              const targetAng = Math.atan2(dy, dx);
              let diff = targetAng - curAng;
              while (diff > Math.PI) diff -= Math.PI * 2;
              while (diff < -Math.PI) diff += Math.PI * 2;
              const maxTurn = 4.6 * sdt;
              const nextAng = curAng + Math.max(-maxTurn, Math.min(maxTurn, diff));
              const spd = Math.min(p.homing.cruiseSpeed, Math.hypot(p.vx, p.vy) + 360 * sdt);
              p.vx = Math.cos(nextAng) * spd;
              p.vy = Math.sin(nextAng) * spd;
            }
          } else {
            p.vx += state.wind * WIND_ACCEL * p.weapon.windMult * sdt;
            p.vy += GRAVITY * sdt;
          }
          p.x += p.vx * sdt;
          p.y += p.vy * sdt;

          if (p.weapon.split && !p.hasSplit && p.vy > 10 && p.age > 0.25) {
            p.hasSplit = true;
            audio.play('exp_split');
            for (const spread of [-1, 1]) {
              state.projectiles.push({
                ownerId: p.ownerId,
                weapon: { ...p.weapon, split: false },
                x: p.x, y: p.y,
                vx: p.vx + spread * 95, vy: p.vy - 25,
                age: p.age, bouncesLeft: 0, hasSplit: true, trail: [], spin: 0
              });
            }
          }

          // Tank hit (scaled for giant; passes through teammates when friendly fire is OFF!)
          const pOwner = state.tanks[p.ownerId];
          for (const t of state.tanks) {
            if (!t.alive) continue;
            if (p.age < 0.14 && t.id === p.ownerId) continue;
            if (!settings.friendlyFire && isTeammate(pOwner, t)) continue;
            if (Math.hypot(p.x - t.x, p.y - (t.y - 14 * t.scale)) < 22 * t.scale) {
              explodeAt(p.x, p.y, p.weapon, p.ownerId);
              hit = true;
              break;
            }
          }
          if (hit) break;

          // Terrain hit / duck bounce!
          if (p.age > 0.06 && isSolid(p.x, p.y)) {
            if (p.bouncesLeft > 0) {
              p.bouncesLeft--;
              p.vy = -Math.abs(p.vy) * 0.62 - 90;
              p.vx *= 0.8;
              p.y -= 6;
              audio.play('item_duck_bounce');
              spawnRONumber(p.x, p.y - 24, 'グァ!', 'label');
              break;
            } else {
              explodeAt(p.x, p.y, p.weapon, p.ownerId);
              hit = true;
              break;
            }
          }

          // Max lifetime safety so homing/stray missiles never orbit forever
          if (p.homing && p.age > 3.8) {
            explodeAt(p.x, p.y, p.weapon, p.ownerId);
            hit = true;
            break;
          }
          if (p.age > 6.5 || p.x < -140 || p.x > WORLD_W + 140 || p.y > WORLD_H + 80) {
            hit = true;
            break;
          }
        }

        if (hit) {
          state.projectiles.splice(i, 1);
        } else {
          p.trail.push({ x: p.x, y: p.y });
          if (p.trail.length > 30) p.trail.shift();
          // Extra thick white bumpy contrail smoke for rockets & HQ-9 missiles
          if ((p.weapon.shape === 'rocket' || p.weapon.shape === 'hq9' || p.weapon.shape === 'meteor') && Math.random() < (p.weapon.shape === 'hq9' ? 0.95 : 0.65)) {
            state.smoke.push({
              x: p.x + (Math.random() - 0.5) * 3,
              y: p.y + (Math.random() - 0.5) * 3,
              vx: (Math.random() - 0.5) * 14,
              vy: (Math.random() - 0.5) * 14,
              size: p.weapon.shape === 'hq9' ? (6.5 + Math.random() * 4) : p.weapon.shape === 'rocket' ? 10 : 8,
              life: p.weapon.shape === 'hq9' ? 0.72 : 0.55,
              maxLife: p.weapon.shape === 'hq9' ? 0.72 : 0.55,
              color: p.weapon.shape === 'meteor' ? 'rgba(255,140,40,0.45)' : 'rgba(245,248,255,0.78)'
            });
          }
        }
      }

      if (state.projectiles.length === 0 && state.pendingShots.length === 0 && state.pendingMeteors.length === 0) {
        state.phase = 'settling';
        state.settleTimer = 0.55;
      }
    } else if (state.phase === 'settling') {
      state.settleTimer -= dt;
      const moving = state.tanks.some((t) => t.alive && !t.onGround);
      if ((state.settleTimer <= 0 && !moving && !state.impactHold.active) || state.settleTimer < -2.2) {
        state.impactHold.active = false;
        endTurn();
      }
    }

    updateCrates(dt);
    for (const t of state.tanks) updateTankPhysics(t, dt);

    // Particles
    for (let i = state.particles.length - 1; i >= 0; i--) {
      const pt = state.particles[i];
      pt.life -= dt;
      if (pt.life <= 0) { state.particles.splice(i, 1); continue; }
      if (!pt.ring && !pt.flash) {
        pt.vy += 320 * dt;
        pt.x += pt.vx * dt;
        pt.y += pt.vy * dt;
      }
    }

    // Smoke plumes
    for (let i = state.smoke.length - 1; i >= 0; i--) {
      const s = state.smoke[i];
      s.life -= dt;
      if (s.life <= 0) { state.smoke.splice(i, 1); continue; }
      s.vx += state.wind * 1.4 * dt;
      s.x += s.vx * dt;
      s.y += s.vy * dt;
      s.size += dt * 14;
    }

    // Realistic terrain debris chunks with terrain bounce & smoke trail
    for (let i = state.debris.length - 1; i >= 0; i--) {
      const d = state.debris[i];
      d.life -= dt;
      if (d.life <= 0) { state.debris.splice(i, 1); continue; }
      d.vy += GRAVITY * (d.isLarge ? 0.95 : 0.82) * dt;
      d.vx += state.wind * 2.2 * dt;
      d.x += d.vx * dt;
      d.y += d.vy * dt;
      d.rot += d.vrot * dt;

      // Subtle trailing dust/smoke behind large flying chunks
      if (d.isLarge && Math.random() < 0.25) {
        state.smoke.push({
          x: d.x, y: d.y,
          vx: (Math.random() - 0.5) * 10, vy: -8,
          size: 3.5 + Math.random() * 3,
          life: 0.35, maxLife: 0.35,
          color: 'rgba(130,120,115,0.42)'
        });
      }

      // Bounce off solid terrain instead of passing right through!
      if (d.bounces > 0 && d.vy > 40 && isSolid(d.x, d.y + 3)) {
        d.bounces--;
        d.y -= 4;
        d.vy = -d.vy * (0.34 + Math.random() * 0.16);
        d.vx *= 0.62;
        d.vrot *= 0.65;
        state.smoke.push({
          x: d.x, y: d.y,
          vx: (Math.random() - 0.5) * 24, vy: -18,
          size: d.isLarge ? 7 : 4,
          life: 0.3, maxLife: 0.3,
          color: 'rgba(180,170,155,0.45)'
        });
      }
    }

    // RO-style damage popups
    for (let i = state.roNumbers.length - 1; i >= 0; i--) {
      const n = state.roNumbers[i];
      n.age += dt;
      if (n.age >= n.maxAge) { state.roNumbers.splice(i, 1); continue; }
      n.x += n.vx * dt;
      n.y += n.vy * dt;
      n.vy += 290 * dt;
      n.vx *= 0.96;
    }

    updateCamera(dt);
  }

  // Rendering helpers
  function roundRect(c, x, y, w, h, r) {
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }

  function drawBackground(st) {
    const vw = state.viewW;
    const vh = state.viewH;
    const sky = ctx.createLinearGradient(0, 0, 0, vh);
    sky.addColorStop(0, st.skyTop);
    sky.addColorStop(1, st.skyBottom);
    ctx.fillStyle = sky;
    ctx.fillRect(0, 0, vw, vh);

    // Anchor the sun in real world sky space with far parallax so it moves naturally
    // and slides off-screen when panning/zooming instead of sticking to the camera!
    const coverZoom = Math.min(vw / WORLD_W, vh / WORLD_H);
    const camOffsetX = state.cam.x - WORLD_W / 2;
    const camOffsetY = state.cam.y - WORLD_H / 2;
    const sunParallax = 0.52;
    const sx = vw * 0.78 - camOffsetX * coverZoom * sunParallax * 2.2;
    const sy = vh * 0.22 - camOffsetY * coverZoom * sunParallax * 1.4;
    const sunR = Math.max(70, Math.min(130, 102 * (state.cam.zoom / Math.max(0.15, coverZoom))));

    // Wide atmospheric directional sunlight wash from the sun's real direction
    const wash = ctx.createRadialGradient(sx, sy, 20, sx, sy, Math.max(vw, vh) * 0.95);
    wash.addColorStop(0, 'rgba(255, 244, 206, 0.26)');
    wash.addColorStop(0.45, 'rgba(255, 232, 180, 0.08)');
    wash.addColorStop(1, 'rgba(255, 232, 180, 0)');
    ctx.fillStyle = wash;
    ctx.fillRect(0, 0, vw, vh);

    // Sun disc + corona (only drawn when near/inside viewport)
    if (sx > -sunR && sx < vw + sunR && sy > -sunR && sy < vh + sunR) {
      const glow = ctx.createRadialGradient(sx, sy, 8, sx, sy, sunR);
      glow.addColorStop(0, st.sunColor);
      glow.addColorStop(0.28, 'rgba(255, 240, 190, 0.36)');
      glow.addColorStop(1, 'rgba(255, 240, 190, 0)');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(sx, sy, sunR, 0, Math.PI * 2);
      ctx.fill();
    }

    // Distant hazy mountain range silhouette on the Himalayan alpine stage (with parallax!)
    if (st.alpine) {
      const baseLine = vh * 0.78;
      const drawRidge = (peaks, fill, highlightFill, pxFactor) => {
        const shiftX = -camOffsetX * coverZoom * pxFactor;
        const shiftY = -camOffsetY * coverZoom * pxFactor * 0.5;
        ctx.save();
        ctx.translate(shiftX, shiftY);
        ctx.beginPath();
        ctx.moveTo(-vw * 0.4, vh * 1.4);
        for (const [px, py] of peaks) ctx.lineTo(px * vw, py * vh);
        ctx.lineTo(vw * 1.4, vh * 1.4);
        ctx.closePath();
        ctx.fillStyle = fill;
        ctx.fill();
        // Sunlit right-facing snow facets
        ctx.fillStyle = highlightFill;
        for (let i = 0; i < peaks.length - 1; i++) {
          const [x0, y0] = peaks[i];
          const [x1, y1] = peaks[i + 1];
          if (y1 > y0) {
            ctx.beginPath();
            ctx.moveTo(x0 * vw, y0 * vh);
            ctx.lineTo(x1 * vw, y1 * vh);
            ctx.lineTo((x0 + (x1 - x0) * 0.35) * vw, baseLine);
            ctx.closePath();
            ctx.fill();
          }
        }
        ctx.restore();
      };
      // Far hazy range
      drawRidge(
        [[-0.3,0.65],[0,0.62],[0.12,0.52],[0.21,0.56],[0.33,0.40],[0.42,0.49],[0.50,0.36],[0.60,0.48],[0.71,0.43],[0.81,0.54],[0.91,0.46],[1,0.58],[1.3,0.64]],
        'rgba(55, 86, 122, 0.72)',
        'rgba(230, 240, 250, 0.38)',
        0.22
      );
      // Mid darker alpine ridge
      drawRidge(
        [[-0.3,0.70],[0,0.68],[0.10,0.58],[0.20,0.63],[0.30,0.49],[0.40,0.60],[0.54,0.46],[0.64,0.61],[0.77,0.52],[0.88,0.62],[1,0.66],[1.3,0.70]],
        'rgba(32, 48, 70, 0.85)',
        'rgba(220, 232, 244, 0.25)',
        0.38
      );
    }
  }

  // Detailed multi-part tank renderer!
  function drawTank(tank, isActive) {
    if (!tank.alive) return;
    const s = tank.scale;
    const f = tank.facing;

    ctx.save();
    // Tank body shudder/wobble when damaged!
    const hurtAmt = Math.min(1, tank.hurtTimer || 0);
    const hurtX = hurtAmt > 0 ? Math.sin(state.time * 68) * 5.2 * hurtAmt * s : 0;
    const hurtY = hurtAmt > 0 ? Math.cos(state.time * 54) * 3.0 * hurtAmt * s : 0;
    const hurtRot = hurtAmt > 0 ? Math.sin(state.time * 42) * 0.16 * hurtAmt : 0;
    ctx.translate(tank.x + hurtX, tank.y + hurtY);

    // Active turn ring glow
    if (isActive && state.phase === 'aim') {
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 6);
      ctx.strokeStyle = `rgba(255, 209, 102, ${0.42 + pulse * 0.45})`;
      ctx.lineWidth = 2.8;
      ctx.beginPath();
      ctx.arc(0, -14 * s, (31 + pulse * 4) * s, 0, Math.PI * 2);
      ctx.stroke();
    }

    // Giant aura
    if (tank.giantTurns > 0) {
      ctx.fillStyle = 'rgba(247, 37, 133, 0.16)';
      ctx.beginPath();
      ctx.arc(0, -16 * s, 32 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.rotate(tank.slope + hurtRot);
    ctx.scale(s, s);

    // Ground contact shadow
    ctx.fillStyle = 'rgba(0,0,0,0.42)';
    ctx.beginPath();
    ctx.ellipse(0, 2, 24, 6, 0, 0, Math.PI * 2);
    ctx.fill();

    // Treads outer casing
    const treadGrad = ctx.createLinearGradient(0, -11, 0, 2);
    treadGrad.addColorStop(0, '#3a424d');
    treadGrad.addColorStop(1, '#15191f');
    ctx.fillStyle = treadGrad;
    ctx.strokeStyle = '#6c7a89';
    ctx.lineWidth = 1.6;
    roundRect(ctx, -23, -10, 46, 12, 6);
    ctx.fill();
    ctx.stroke();

    // Animated tread links
    ctx.fillStyle = '#52606d';
    const linkOffset = ((tank.wheelPhase % 6) + 6) % 6;
    for (let lx = -19 + linkOffset; lx <= 19; lx += 6) {
      ctx.fillRect(lx, -10.5, 3, 2);
      ctx.fillRect(lx, 0.5, 3, 2);
    }

    // Road wheels
    for (let i = -15; i <= 15; i += 7.5) {
      ctx.fillStyle = '#2c3540';
      ctx.beginPath();
      ctx.arc(i, -4, 3.6, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#cbd5e1';
      ctx.beginPath();
      ctx.arc(i + Math.cos(tank.wheelPhase) * 1.1, -4 + Math.sin(tank.wheelPhase) * 1.1, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Exhaust pipe
    ctx.fillStyle = '#334155';
    roundRect(ctx, -f * 20 - 2.5, -18, 5, 9, 2);
    ctx.fill();

    // Lower armored skirt with metallic gradient
    const hullGrad = ctx.createLinearGradient(0, -24, 0, -8);
    hullGrad.addColorStop(0, lighten(tank.color, 26));
    hullGrad.addColorStop(0.55, tank.color);
    hullGrad.addColorStop(1, darken(tank.color, 28));
    ctx.fillStyle = hullGrad;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;

    ctx.beginPath();
    ctx.moveTo(-22, -9);
    ctx.lineTo(-17, -18);
    ctx.lineTo(17, -18);
    ctx.lineTo(22, -9);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Armored stripe & trim
    ctx.fillStyle = tank.type.trim;
    ctx.fillRect(-13, -13, 26, 2.5);

    // Front headlight glow
    ctx.fillStyle = '#fef08a';
    ctx.beginPath();
    ctx.arc(f * 18, -13.5, 2.5, 0, Math.PI * 2);
    ctx.fill();

    // Distinct Turret by tank archetype!
    ctx.fillStyle = hullGrad;
    if (tank.type.id === 'cannon') {
      ctx.beginPath();
      ctx.moveTo(-13, -18);
      ctx.lineTo(-9, -27);
      ctx.lineTo(9, -27);
      ctx.lineTo(13, -18);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Hatch
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(-4, -29, 8, 3);
    } else if (tank.type.id === 'multi') {
      ctx.beginPath();
      ctx.arc(0, -18, 11.5, Math.PI, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      // Twin side missile pods
      ctx.fillStyle = '#334155';
      roundRect(ctx, -15, -24, 6, 8, 2); ctx.fill(); ctx.stroke();
      roundRect(ctx, 9, -24, 6, 8, 2); ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(0, -22, 3, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Digger heavy industrial cupola
      roundRect(ctx, -13, -27, 26, 10, 4);
      ctx.fill();
      ctx.stroke();
      // Hazard stripes
      ctx.fillStyle = '#ffd166';
      ctx.fillRect(-8, -24, 4, 4);
      ctx.fillRect(-1, -24, 4, 4);
      ctx.fillRect(6, -24, 4, 4);
    }

    // Swaying radio antenna
    const sway = state.wind * 0.9 + Math.sin(state.time * 4 + tank.id) * 2;
    ctx.strokeStyle = '#cbd5e1';
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(-f * 7, -26);
    ctx.quadraticCurveTo(-f * 7 + sway * 0.5, -35, -f * 7 + sway, -43);
    ctx.stroke();
    ctx.fillStyle = tank.id === 0 ? '#ff4d4d' : '#2ec4b6';
    ctx.beginPath();
    ctx.arc(-f * 7 + sway, -43, 2, 0, Math.PI * 2);
    ctx.fill();

    // Expressive damaged face (> < wince eyes + wavy mouth + sweat drop!) when hurt!
    if (hurtAmt > 0) {
      // Soft hit flash glow
      if (hurtAmt > 0.72) {
        ctx.fillStyle = `rgba(255, 255, 255, ${(hurtAmt - 0.72) * 2.2})`;
        roundRect(ctx, -20, -28, 40, 24, 8);
        ctx.fill();
      }
      // Squeezed "> <" eyes
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2.0;
      ctx.beginPath();
      // Left eye ">"
      ctx.moveTo(-7, -25); ctx.lineTo(-3, -22.5); ctx.lineTo(-7, -20);
      // Right eye "<"
      ctx.moveTo(7, -25); ctx.lineTo(3, -22.5); ctx.lineTo(7, -20);
      ctx.stroke();
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.0;
      ctx.beginPath();
      ctx.moveTo(-7, -25); ctx.lineTo(-3, -22.5); ctx.lineTo(-7, -20);
      ctx.moveTo(7, -25); ctx.lineTo(3, -22.5); ctx.lineTo(7, -20);
      ctx.stroke();

      // Grimacing open mouth
      ctx.fillStyle = '#450a0a';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.3;
      ctx.beginPath();
      ctx.ellipse(0, -14.5, 6.2, 3.2 + Math.sin(state.time * 40) * 0.9, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();

      // Flying blue sweat drop!
      const dropOff = (1 - hurtAmt) * 14;
      ctx.fillStyle = '#38bdf8';
      ctx.beginPath();
      ctx.arc(f * (13 + dropOff * 0.5), -27 - Math.sin(hurtAmt * Math.PI) * 5, 2.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (tank.giantTurns > 0) {
      // Giant funny dizzy eyes!
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(f * 3, -21, 3.2, 0, Math.PI * 2);
      ctx.arc(f * 8, -21, 3.2, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(f * 3.8, -21, 1.4, 0, Math.PI * 2);
      ctx.arc(f * 8.8, -21, 1.4, 0, Math.PI * 2);
      ctx.fill();
    }

    // Traditional Japanese Wagasa Umbrella Shield (blocks 1 enemy hit!)
    if (tank.umbrella) {
      const sway = Math.sin(state.time * 3.5 + tank.id) * 0.06;
      ctx.save();
      ctx.translate(0, -34);
      ctx.rotate(sway);
      // Bamboo handle
      ctx.strokeStyle = '#92400e';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(0, 14);
      ctx.lineTo(0, -18);
      ctx.stroke();
      // Wagasa crimson paper canopy
      ctx.beginPath();
      ctx.arc(0, -4, 24, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = '#e11d48';
      ctx.fill();
      ctx.strokeStyle = '#fef2f2';
      ctx.lineWidth = 1.8;
      ctx.stroke();
      // White decorative inner ring
      ctx.beginPath();
      ctx.arc(0, -4, 15, Math.PI, 0);
      ctx.strokeStyle = 'rgba(255, 255, 255, 0.8)';
      ctx.lineWidth = 2.2;
      ctx.stroke();
      // Bamboo radial ribs
      ctx.strokeStyle = 'rgba(254, 240, 138, 0.65)';
      ctx.lineWidth = 1.0;
      for (let ri = -3; ri <= 3; ri++) {
        const a = -Math.PI / 2 + ri * 0.42;
        ctx.beginPath();
        ctx.moveTo(0, -4);
        ctx.lineTo(Math.cos(a) * 24, -4 + Math.sin(a) * 24);
        ctx.stroke();
      }
      // Golden top tip (rokuro)
      ctx.fillStyle = '#fde047';
      ctx.beginPath();
      ctx.arc(0, -28, 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();

    // Barrel with muzzle brake (drawn in world aim orientation)
    const tip = getBarrelTip(tank);
    const rad = Math.atan2(tip.dirY, tip.dirX);
    ctx.save();
    ctx.translate(tip.pivotX, tip.pivotY);
    ctx.rotate(rad);
    ctx.scale(s, s);
    const rec = tank.recoil * 7;

    const bGrad = ctx.createLinearGradient(0, -4, 0, 4);
    bGrad.addColorStop(0, '#fff3b0');
    bGrad.addColorStop(0.5, '#f4a261');
    bGrad.addColorStop(1, '#7c2d12');
    ctx.fillStyle = bGrad;
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.6;
    roundRect(ctx, 2 - rec, -3.8, 26, 7.6, 2.2);
    ctx.fill();
    ctx.stroke();

    // Muzzle brake
    ctx.fillStyle = '#334155';
    roundRect(ctx, 25 - rec, -5.4, 6.5, 10.8, 2);
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // Overhead mini HP bar (capped offset when super-giant so it stays on screen)
    const bw = 46 * Math.min(1.6, s);
    const bh = 6;
    const bx = tank.x - bw / 2;
    const by = Math.max(24, tank.y - Math.min(175, 46 * s));
    ctx.fillStyle = 'rgba(0,0,0,0.68)';
    roundRect(ctx, bx - 1.5, by - 1.5, bw + 3, bh + 3, 3);
    ctx.fill();
    const ratio = Math.max(0, tank.hp / tank.maxHp);
    ctx.fillStyle = tank.id === 0 ? '#ff6b35' : '#2ec4b6';
    roundRect(ctx, bx, by, bw * ratio, bh, 2);
    ctx.fill();
  }

  function lighten(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.min(255, (n >> 16) + amt);
    const g = Math.min(255, ((n >> 8) & 255) + amt);
    const b = Math.min(255, (n & 255) + amt);
    return `rgb(${r},${g},${b})`;
  }
  function darken(hex, amt) {
    const n = parseInt(hex.slice(1), 16);
    const r = Math.max(0, (n >> 16) - amt);
    const g = Math.max(0, ((n >> 8) & 255) - amt);
    const b = Math.max(0, (n & 255) - amt);
    return `rgb(${r},${g},${b})`;
  }

  // Mario-Kart-style parachute item crate
  function drawCrate(c) {
    const item = ITEM_DEFS[c.itemKey];
    const bobY = c.onGround ? Math.sin(c.bob) * 2.5 : 0;
    ctx.save();
    ctx.translate(c.x, c.y + bobY);

    if (c.hasChute) {
      const sway = Math.sin(c.swayPhase) * 0.14;
      ctx.rotate(sway);
      // Ropes
      ctx.strokeStyle = 'rgba(255,255,255,0.75)';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(-12, -14); ctx.lineTo(-28, -42);
      ctx.moveTo(12, -14); ctx.lineTo(28, -42);
      ctx.moveTo(0, -14); ctx.lineTo(0, -44);
      ctx.stroke();

      // Item-color-coded parachute canopy
      ctx.beginPath();
      ctx.arc(0, -40, 32, Math.PI, 0);
      ctx.closePath();
      ctx.fillStyle = item.color;
      ctx.fill();
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2.2;
      ctx.stroke();

      ctx.beginPath();
      ctx.arc(0, -40, 32, Math.PI + 0.65, -0.65);
      ctx.lineTo(0, -40);
      ctx.closePath();
      ctx.fillStyle = lighten(item.color, 46);
      ctx.fill();
    }

    // Glowing item-colored aura
    const g = ctx.createRadialGradient(0, 0, 4, 0, 0, 32);
    g.addColorStop(0, `${item.color}cc`);
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(0, 0, 32, 0, Math.PI * 2);
    ctx.fill();

    // Crate box (rainbow shimmer for ALL PACK!)
    const isAllPack = c.itemKey === 'allpack';
    const boxColor = isAllPack
      ? `hsl(${(state.time * 180) % 360}, 92%, 58%)`
      : item.color;
    const boxGrad = ctx.createLinearGradient(-16, -16, 16, 16);
    boxGrad.addColorStop(0, isAllPack ? '#ffffff' : lighten(item.color, 42));
    boxGrad.addColorStop(0.55, boxColor);
    boxGrad.addColorStop(1, isAllPack ? '#ec4899' : darken(item.color, 48));
    ctx.fillStyle = boxGrad;
    ctx.strokeStyle = '#fff';
    ctx.lineWidth = isAllPack ? 3.2 : 2.4;
    roundRect(ctx, -16, -16, 32, 32, 7);
    ctx.fill();
    ctx.stroke();

    // Item icon always visible even while parachuting!
    ctx.fillStyle = '#fff';
    ctx.font = '900 18px -apple-system, sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(item.icon, 0, 1);

    ctx.restore();
  }

  // Custom distinct projectile shapes!
  function drawProjectile(p) {
    // Glowing trail ribbon (thick bumpy white contrail for HQ-9)
    if (p.trail.length > 1) {
      ctx.save();
      if (p.weapon.shape === 'hq9') {
        for (let ti = 0; ti < p.trail.length; ti++) {
          const pt = p.trail[ti];
          const frac = ti / p.trail.length;
          ctx.globalAlpha = frac * 0.72;
          ctx.fillStyle = '#f8fafc';
          ctx.beginPath();
          ctx.arc(pt.x, pt.y, 2.2 + frac * 4.5 + Math.sin(ti * 1.9) * 1.1, 0, Math.PI * 2);
          ctx.fill();
        }
      } else {
        ctx.strokeStyle = p.weapon.trail;
        ctx.lineWidth = p.weapon.shape === 'rocket' ? 5 : 3.5;
        ctx.globalAlpha = 0.58;
        ctx.beginPath();
        ctx.moveTo(p.trail[0].x, p.trail[0].y);
        for (const pt of p.trail) ctx.lineTo(pt.x, pt.y);
        ctx.stroke();
      }
      ctx.restore();
    }

    const ang = Math.atan2(p.vy, p.vx);
    ctx.save();
    ctx.translate(p.x, p.y);
    ctx.rotate(ang);

    const shape = p.weapon.shape || 'shell';
    if (shape === 'shell') {
      // Pointed brass artillery shell
      ctx.fillStyle = '#ffd166';
      ctx.strokeStyle = '#1f2933';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.moveTo(11, 0);
      ctx.quadraticCurveTo(4, -5.5, -9, -4.5);
      ctx.lineTo(-9, 4.5);
      ctx.quadraticCurveTo(4, 5.5, 11, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.fillStyle = '#e76f51';
      ctx.fillRect(-5, -4, 3.5, 8);
    } else if (shape === 'mortar') {
      // Heavy finned warhead
      ctx.fillStyle = '#334155';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(1, 0, 10, 7, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ef476f';
      ctx.beginPath();
      ctx.arc(7, 0, 4.5, -Math.PI / 2, Math.PI / 2);
      ctx.fill();
      ctx.fillStyle = '#94a3b8';
      ctx.beginPath();
      ctx.moveTo(-7, 0); ctx.lineTo(-14, -7); ctx.lineTo(-11, 0); ctx.lineTo(-14, 7);
      ctx.closePath();
      ctx.fill();
    } else if (shape === 'hq9') {
      // Sleek metallic dark-gray tactical missile with forward canards, swept rear delta fins & twin nozzle
      ctx.scale(1.18, 1.18);
      // Thruster flame jet
      ctx.fillStyle = Math.random() > 0.4 ? '#fff8d6' : '#ffd166';
      ctx.beginPath();
      ctx.moveTo(-22, -2.5);
      ctx.lineTo(-34 - Math.random() * 10, 0);
      ctx.lineTo(-22, 2.5);
      ctx.closePath();
      ctx.fill();
      // Exhaust nozzle
      ctx.fillStyle = '#475569';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1;
      ctx.fillRect(-23, -2.8, 4, 5.6);
      ctx.strokeRect(-23, -2.8, 4, 5.6);
      // Rear swept delta fins
      ctx.fillStyle = '#4b5563';
      ctx.beginPath();
      ctx.moveTo(-12, -3); ctx.lineTo(-19, -9.5); ctx.lineTo(-21, -9.5); ctx.lineTo(-20, -3);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(-12, 3); ctx.lineTo(-19, 9.5); ctx.lineTo(-21, 9.5); ctx.lineTo(-20, 3);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // Long metallic fuselage gradient
      const mg = ctx.createLinearGradient(0, -3.5, 0, 3.5);
      mg.addColorStop(0, '#9ca3af');
      mg.addColorStop(0.45, '#64748b');
      mg.addColorStop(1, '#334155');
      ctx.fillStyle = mg;
      ctx.fillRect(-19, -3.2, 30, 6.4);
      ctx.strokeRect(-19, -3.2, 30, 6.4);
      // Panel seam rings
      ctx.fillStyle = '#1f2937';
      ctx.fillRect(-10, -3.2, 1.5, 6.4);
      ctx.fillRect(0, -3.2, 1.5, 6.4);
      // Forward small canard fins
      ctx.fillStyle = '#4b5563';
      ctx.beginPath();
      ctx.moveTo(10, -3); ctx.lineTo(7, -6.8); ctx.lineTo(5.5, -3);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.moveTo(10, 3); ctx.lineTo(7, 6.8); ctx.lineTo(5.5, 3);
      ctx.closePath(); ctx.fill(); ctx.stroke();
      // Sharp tapered nosecone
      ctx.fillStyle = mg;
      ctx.beginPath();
      ctx.moveTo(22, 0);
      ctx.quadraticCurveTo(16, -3.2, 11, -3.2);
      ctx.lineTo(11, 3.2);
      ctx.quadraticCurveTo(16, 3.2, 22, 0);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (shape === 'missile' || shape === 'rocket') {
      const sc = shape === 'rocket' ? 1.5 : 1.0;
      ctx.scale(sc, sc);
      // Thruster flame
      ctx.fillStyle = Math.random() > 0.4 ? '#ffe066' : '#ff5400';
      ctx.beginPath();
      ctx.moveTo(-9, -3);
      ctx.lineTo(-19 - Math.random() * 8, 0);
      ctx.lineTo(-9, 3);
      ctx.closePath();
      ctx.fill();
      // Body
      ctx.fillStyle = shape === 'rocket' ? '#f8fafc' : '#72efdd';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.2;
      ctx.fillRect(-9, -4, 15, 8);
      ctx.strokeRect(-9, -4, 15, 8);
      // Red nosecone
      ctx.fillStyle = '#ef476f';
      ctx.beginPath();
      ctx.moveTo(13, 0); ctx.lineTo(6, -4.5); ctx.lineTo(6, 4.5);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      // Fins
      ctx.beginPath();
      ctx.moveTo(-6, -4); ctx.lineTo(-12, -9); ctx.lineTo(-10, -4);
      ctx.moveTo(-6, 4); ctx.lineTo(-12, 9); ctx.lineTo(-10, 4);
      ctx.fill();
    } else if (shape === 'cluster') {
      ctx.rotate(p.spin);
      ctx.fillStyle = '#f72585';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      for (let i = 0; i < 6; i++) {
        const a = (i * Math.PI) / 3;
        const r = i % 2 === 0 ? 10 : 6;
        if (i === 0) ctx.moveTo(Math.cos(a) * r, Math.sin(a) * r);
        else ctx.lineTo(Math.cos(a) * r, Math.sin(a) * r);
      }
      ctx.closePath();
      ctx.fill(); ctx.stroke();
    } else if (shape === 'drill') {
      // Spiral steel drill auger!
      ctx.fillStyle = '#cbd5e1';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      ctx.beginPath();
      ctx.moveTo(15, 0);
      ctx.lineTo(-9, -7);
      ctx.lineTo(-9, 7);
      ctx.closePath();
      ctx.fill(); ctx.stroke();
      ctx.strokeStyle = '#f4a261';
      ctx.lineWidth = 2;
      const off = (p.spin * 2) % 8;
      for (let x = -7 + off; x < 10; x += 6) {
        const hh = ((14 - x) / 24) * 7;
        ctx.beginPath();
        ctx.moveTo(x - 2, -hh);
        ctx.lineTo(x + 2, hh);
        ctx.stroke();
      }
    } else if (shape === 'orb') {
      // Sonic energy pulse orb
      ctx.rotate(p.spin);
      ctx.strokeStyle = '#90e0ef';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(0, 0, 9, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#fff';
      ctx.beginPath();
      ctx.ellipse(0, 0, 12, 5, Math.PI / 4, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#48cae4';
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (shape === 'shuffle') {
      // Spinning neon warp-portal orb for 全員入替弾!
      ctx.rotate(p.spin * 1.4);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.stroke();
      ctx.strokeStyle = '#f472b6';
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.ellipse(0, 0, 14, 5, 0, 0, Math.PI * 2);
      ctx.stroke();
      ctx.fillStyle = '#fff';
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
    } else if (shape === 'duck') {
      // Cute yellow rubber ducky!
      ctx.rotate(-ang + Math.sin(p.spin * 0.6) * 0.35);
      ctx.fillStyle = '#ffd166';
      ctx.strokeStyle = '#78350f';
      ctx.lineWidth = 1.6;
      ctx.beginPath();
      ctx.ellipse(0, 3, 10, 7, 0, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.beginPath();
      ctx.arc(6, -5, 6, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // Beak
      ctx.fillStyle = '#ff6b35';
      ctx.beginPath();
      ctx.moveTo(11, -6); ctx.lineTo(17, -4); ctx.lineTo(11, -2);
      ctx.closePath(); ctx.fill();
      // Eye
      ctx.fillStyle = '#111';
      ctx.beginPath();
      ctx.arc(8, -6.5, 1.5, 0, Math.PI * 2);
      ctx.fill();
    } else if (shape === 'giant') {
      // Comical giant-grow balloon bomb
      ctx.fillStyle = '#f72585';
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 2;
      ctx.beginPath();
      ctx.arc(0, 0, 11, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      ctx.fillStyle = '#ffd166';
      ctx.font = '900 12px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('BIG', 0, 0.5);
    } else if (shape === 'meteor') {
      // COLOSSAL blazing fireball meteor!
      const pulse = 1 + Math.sin(state.time * 24) * 0.08;
      ctx.scale(2.55 * pulse, 2.55 * pulse);
      // Outer crimson flame wake
      const tg = ctx.createLinearGradient(6, 0, -34, 0);
      tg.addColorStop(0, 'rgba(255, 190, 11, 0.95)');
      tg.addColorStop(0.45, 'rgba(255, 84, 0, 0.78)');
      tg.addColorStop(1, 'rgba(208, 0, 0, 0)');
      ctx.fillStyle = tg;
      ctx.beginPath();
      ctx.moveTo(4, -12);
      ctx.lineTo(-34 - Math.random() * 10, 0);
      ctx.lineTo(4, 12);
      ctx.closePath();
      ctx.fill();
      // Glowing corona halo
      const hg = ctx.createRadialGradient(0, 0, 4, 0, 0, 18);
      hg.addColorStop(0, 'rgba(255, 255, 220, 0.95)');
      hg.addColorStop(0.45, 'rgba(255, 120, 0, 0.72)');
      hg.addColorStop(1, 'rgba(220, 38, 38, 0)');
      ctx.fillStyle = hg;
      ctx.beginPath();
      ctx.arc(0, 0, 18, 0, Math.PI * 2);
      ctx.fill();
      // Molten volcanic rock core
      ctx.fillStyle = '#3b1d12';
      ctx.strokeStyle = '#ffbe0b';
      ctx.lineWidth = 2.2;
      ctx.beginPath();
      ctx.arc(0, 0, 10.5, 0, Math.PI * 2);
      ctx.fill(); ctx.stroke();
      // White-hot leading rim
      ctx.fillStyle = '#fff8d6';
      ctx.beginPath();
      ctx.arc(4, -2, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  function drawAimPreview(tank) {
    if (!tank || !tank.alive || tank.isAI || state.phase !== 'aim') return;
    const tip = getBarrelTip(tank);
    const w = getSelectedWeapon(tank);
    // Exact real physics curve at MAX power (100% honest gravity & wind, no fake straightening!)
    const speed = MAX_POWER_SPEED * w.speedMult;

    let x = tip.x;
    let y = tip.y;
    let vx = tip.dirX * speed;
    let vy = tip.dirY * speed;
    const dt = 0.036;
    const isPinch = tank.hp < tank.maxHp / 3;
    const maxSteps = isPinch ? 58 : 36; // 4 dots shorter than before; extended when HP < 1/3!
    // Compensate dot size for zoomed-out overview camera so it stays thick & crisp on iPhone!
    const zoomBoost = Math.max(1.0, Math.min(3.4, 0.78 / Math.max(0.14, state.cam.zoom)));

    ctx.save();
    for (let i = 0; i < maxSteps; i++) {
      vx += state.wind * WIND_ACCEL * w.windMult * dt;
      vy += GRAVITY * dt;
      x += vx * dt;
      y += vy * dt;

      if (x < -40 || x > WORLD_W + 40 || y > WORLD_H + 20) break;
      if (i > 2 && isSolid(x, y)) break;

      if (i % 2 === 0) {
        const progress = i / maxSteps;
        const alpha = (1 - progress * 0.65) * (isPinch ? 0.96 : 0.92);
        const r = Math.max(3.6, (isPinch ? 5.6 : 5.0) - progress * 1.6) * zoomBoost;
        ctx.globalAlpha = alpha;
        ctx.fillStyle = isPinch ? '#450a0a' : '#0f172a';
        ctx.beginPath();
        ctx.arc(x, y, r + 1.5 * zoomBoost, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = isPinch ? '#ff6b6b' : '#ffe66d';
        ctx.beginPath();
        ctx.arc(x, y, r, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();
  }

  // Ragnarok Online style popup numbers!
  function drawRONumbers() {
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    for (const n of state.roNumbers) {
      const p = n.age / n.maxAge;
      // Elastic pop-in scale: starts huge (1.75), bounces to 1.0, gently shrinks at end
      let scale = 1.0;
      if (p < 0.14) {
        scale = 1.75 - (p / 0.14) * 0.65;
      } else if (p < 0.24) {
        scale = 1.1 - ((p - 0.14) / 0.1) * 0.1;
      } else if (p > 0.72) {
        scale = 1.0 - ((p - 0.72) / 0.28) * 0.25;
      }
      const alpha = p > 0.68 ? Math.max(0, 1 - (p - 0.68) / 0.32) : 1;

      ctx.save();
      ctx.translate(n.x, n.y);
      ctx.scale(scale, scale);
      ctx.globalAlpha = alpha;

      const fontSize = n.kind === 'crit' ? 40 : n.kind === 'giant' ? 32 : n.kind === 'label' ? 22 : 34;
      ctx.font = `900 ${fontSize}px -apple-system, "Hiragino Sans", sans-serif`;

      // Thick dark drop shadow + crisp RO outline
      ctx.lineWidth = n.kind === 'crit' ? 7 : 6;
      ctx.strokeStyle = n.kind === 'heal' ? '#053b2b' : n.kind === 'crit' ? '#4a0404' : '#0f172a';
      ctx.strokeText(n.text, 0, 2);

      const grad = ctx.createLinearGradient(0, -fontSize / 2, 0, fontSize / 2);
      if (n.kind === 'crit') {
        grad.addColorStop(0, '#fff59d');
        grad.addColorStop(0.55, '#ff6b35');
        grad.addColorStop(1, '#d90429');
      } else if (n.kind === 'heal') {
        grad.addColorStop(0, '#ecfdf5');
        grad.addColorStop(1, '#10b981');
      } else if (n.kind === 'giant') {
        grad.addColorStop(0, '#fff0f6');
        grad.addColorStop(1, '#f72585');
      } else {
        grad.addColorStop(0, '#ffffff');
        grad.addColorStop(0.65, '#ffe66d');
        grad.addColorStop(1, '#f59e0b');
      }
      ctx.fillStyle = grad;
      ctx.fillText(n.text, 0, 0);
      ctx.restore();
    }
  }

  function render() {
    const st = STAGES[state.stageIndex];
    ctx.save();
    ctx.scale(state.dpr, state.dpr);

    drawBackground(st);

    const sx = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 1.16 : 0;
    const sy = state.shake > 0 ? (Math.random() - 0.5) * state.shake * 1.16 : 0;
    const srot = state.shake > 8 ? (Math.random() - 0.5) * (state.shake * 0.00112) : 0;
    ctx.save();
    ctx.translate(state.viewW / 2 + sx, state.viewH / 2 + sy);
    ctx.rotate(srot);
    ctx.scale(state.cam.zoom, state.cam.zoom);
    ctx.translate(-state.cam.x, -state.cam.y);

    // Ambient
    for (const a of state.ambient) {
      ctx.fillStyle = st.particleType === 'cloud'
        ? `rgba(255,255,255,${a.a})`
        : st.particleType === 'snow'
          ? `rgba(240,248,255,${a.a})`
          : `rgba(255,214,153,${a.a})`;
      if (st.particleType === 'cloud') {
        ctx.beginPath();
        ctx.ellipse(a.x, a.y, 46 * a.s, 18 * a.s, 0, 0, Math.PI * 2);
        ctx.ellipse(a.x + 28 * a.s, a.y - 6 * a.s, 28 * a.s, 15 * a.s, 0, 0, Math.PI * 2);
        ctx.fill();
      } else {
        ctx.beginPath();
        ctx.arc(a.x, a.y, a.s, 0, Math.PI * 2);
        ctx.fill();
      }
    }

    // Terrain
    ctx.drawImage(terrainCanvas, 0, 0);

    // Water
    const waterY = WORLD_H - 36;
    ctx.fillStyle = st.waterColor;
    ctx.beginPath();
    ctx.moveTo(-400, WORLD_H + 300);
    for (let x = -400; x <= WORLD_W + 400; x += 40) {
      ctx.lineTo(x, waterY + Math.sin(x * 0.02 + state.time * 2.5) * 6);
    }
    ctx.lineTo(WORLD_W + 400, WORLD_H + 300);
    ctx.closePath();
    ctx.fill();

    // Splatoon-style spinning Lock-on reticle for マルチミサイル9発!
    if (state.lockOn.active) {
      const lx = state.lockOn.x;
      const ly = state.lockOn.y;
      ctx.save();
      ctx.translate(lx, ly);
      const pulse = 1 + Math.sin(state.time * 18) * 0.08;
      ctx.scale(pulse, pulse);
      ctx.strokeStyle = '#ffd166';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.arc(0, 0, 56, 0, Math.PI * 2);
      ctx.stroke();
      ctx.rotate(state.time * 4.5);
      ctx.strokeStyle = '#f72585';
      ctx.lineWidth = 3;
      ctx.setLineDash([14, 10]);
      ctx.beginPath();
      ctx.arc(0, 0, 72, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
      // Crosshair ticks
      for (let k = 0; k < 4; k++) {
        ctx.rotate(Math.PI / 2);
        ctx.beginPath();
        ctx.moveTo(46, 0); ctx.lineTo(82, 0);
        ctx.stroke();
      }
      ctx.restore();
      ctx.save();
      ctx.font = '900 18px -apple-system, sans-serif';
      ctx.textAlign = 'center';
      ctx.fillStyle = '#ffd166';
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 4;
      ctx.strokeText('LOCK ON ×9!!', lx, ly - 86);
      ctx.fillText('LOCK ON ×9!!', lx, ly - 86);
      ctx.restore();
    }

    // Impact crater pulsing highlight during impact hold
    if (state.impactHold.active) {
      const pulse = 0.5 + 0.5 * Math.sin(state.time * 12);
      ctx.strokeStyle = `rgba(255, 209, 102, ${0.45 + pulse * 0.45})`;
      ctx.lineWidth = 3;
      ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.arc(state.impactHold.x, state.impactHold.y, state.impactHold.radius + 8, 0, Math.PI * 2);
      ctx.stroke();
      ctx.setLineDash([]);
    }

    // Aim trajectory dots
    drawAimPreview(state.tanks[state.turn]);

    // Item crates
    for (const c of state.crates) drawCrate(c);

    // Tanks
    for (const t of state.tanks) drawTank(t, t.id === state.turn);

    // Projectiles
    for (const p of state.projectiles) drawProjectile(p);

    // Smoke plumes
    for (const s of state.smoke) {
      ctx.globalAlpha = Math.max(0, s.life / s.maxLife) * 0.85;
      ctx.fillStyle = s.color;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Realistic jagged polygonal debris chunks
    for (const d of state.debris) {
      const a = Math.max(0, Math.min(1, d.life / 0.45));
      ctx.save();
      ctx.globalAlpha = a;
      ctx.translate(d.x, d.y);
      ctx.rotate(d.rot);
      ctx.fillStyle = d.color;
      ctx.beginPath();
      ctx.moveTo(d.pts[0].x, d.pts[0].y);
      for (let k = 1; k < d.pts.length; k++) {
        ctx.lineTo(d.pts[k].x, d.pts[k].y);
      }
      ctx.closePath();
      ctx.fill();
      if (!d.isEmber) {
        ctx.strokeStyle = 'rgba(0,0,0,0.55)';
        ctx.lineWidth = d.isLarge ? 1.5 : 0.9;
        ctx.stroke();
        // Top bevel highlight for 3D rock feel
        ctx.strokeStyle = 'rgba(255,255,255,0.28)';
        ctx.lineWidth = 1.0;
        ctx.beginPath();
        ctx.moveTo(d.pts[0].x, d.pts[0].y);
        ctx.lineTo(d.pts[1].x, d.pts[1].y);
        ctx.stroke();
      }
      ctx.restore();
    }
    ctx.globalAlpha = 1;

    // Additive explosion particles & shockwaves
    ctx.save();
    for (const pt of state.particles) {
      const a = Math.max(0, pt.life / pt.maxLife);
      ctx.globalAlpha = a;
      if (pt.flash) {
        ctx.globalCompositeOperation = 'lighter';
        const fg = ctx.createRadialGradient(pt.x, pt.y, 4, pt.x, pt.y, pt.size);
        fg.addColorStop(0, '#ffffff');
        fg.addColorStop(0.45, '#ffd166');
        fg.addColorStop(1, 'rgba(255, 80, 0, 0)');
        ctx.fillStyle = fg;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (1.2 - a * 0.35), 0, Math.PI * 2);
        ctx.fill();
        ctx.globalCompositeOperation = 'source-over';
      } else if (pt.ring) {
        ctx.strokeStyle = pt.color;
        ctx.lineWidth = 6 * a;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (1.15 - a * 0.9), 0, Math.PI * 2);
        ctx.stroke();
      } else {
        ctx.fillStyle = pt.color;
        ctx.beginPath();
        ctx.arc(pt.x, pt.y, pt.size * (0.5 + a * 0.6), 0, Math.PI * 2);
        ctx.fill();
      }
    }
    ctx.restore();

    // Ragnarok Online style damage numbers!
    drawRONumbers();

    ctx.restore();

    // Screen flash on big explosions
    if (state.screenFlash > 0) {
      ctx.fillStyle = `rgba(255, 248, 220, ${state.screenFlash * 0.68})`;
      ctx.fillRect(0, 0, state.viewW, state.viewH);
    }

    // Dazzling JRPG "会心の一撃!" starburst flash rays!
    if (state.kaishinFlash > 0) {
      const kf = state.kaishinFlash / 0.62;
      const cx = state.viewW / 2;
      const cy = state.viewH / 2;
      const maxR = Math.hypot(cx, cy) * 1.2;
      ctx.save();
      ctx.globalCompositeOperation = 'lighter';
      ctx.globalAlpha = Math.min(1, kf * 1.2);
      ctx.translate(cx, cy);
      ctx.rotate((1 - kf) * 0.45);
      const rays = 12;
      for (let i = 0; i < rays; i++) {
        ctx.rotate((Math.PI * 2) / rays);
        const w = i % 2 === 0 ? 28 : 13;
        const rg = ctx.createLinearGradient(0, 0, maxR, 0);
        rg.addColorStop(0, 'rgba(255, 255, 255, 0.95)');
        rg.addColorStop(0.35, 'rgba(255, 224, 102, 0.65)');
        rg.addColorStop(1, 'rgba(255, 160, 0, 0)');
        ctx.fillStyle = rg;
        ctx.beginPath();
        ctx.moveTo(0, -w);
        ctx.lineTo(maxR, 0);
        ctx.lineTo(0, w);
        ctx.closePath();
        ctx.fill();
      }
      ctx.restore();
    }

    // Smash-Bros style Screen KO close-up & cracked glass overlay!
    if (state.screenKO) {
      const ko = state.screenKO;
      const cx = state.viewW / 2;
      const cy = state.viewH / 2;
      let sc = 1;
      let rot = 0;
      let squashX = 1;
      let squashY = 1;
      let alpha = 1;

      if (ko.t < 0.38) {
        // Phase 1: zoom straight toward the viewer!
        const p = ko.t / 0.38;
        sc = 0.8 + Math.pow(p, 1.8) * 5.4;
        rot = p * Math.PI * 2.2;
      } else if (ko.t < 1.05) {
        // Phase 2: slammed flat against the screen glass!
        const p = (ko.t - 0.38) / 0.67;
        sc = 6.2 - p * 0.35;
        rot = Math.PI * 2.2 + Math.sin(p * 26) * 0.06;
        squashX = 1.12 - p * 0.08;
        squashY = 0.88 + p * 0.08;
      } else {
        // Phase 3: bounce back toward the battlefield!
        const p = (ko.t - 1.05) / 0.60;
        sc = 5.85 * Math.pow(1 - p, 1.35) + 0.3;
        rot = Math.PI * 2.2 - p * Math.PI * 2.8;
        alpha = Math.max(0, 1 - p * 1.15);
      }

      // Draw close-up spinning/squashed tank hitting the glass
      ctx.save();
      ctx.globalAlpha = alpha;
      ctx.translate(cx, cy);
      ctx.rotate(rot);
      ctx.scale(sc * squashX, sc * squashY);

      // Treads
      ctx.fillStyle = '#1f2933';
      ctx.strokeStyle = '#64748b';
      ctx.lineWidth = 1.2;
      roundRect(ctx, -22, -8, 44, 11, 5);
      ctx.fill(); ctx.stroke();

      // Armored hull
      ctx.fillStyle = ko.color;
      ctx.strokeStyle = '#0f172a';
      ctx.lineWidth = 1.4;
      roundRect(ctx, -18, -17, 36, 11, 4);
      ctx.fill(); ctx.stroke();

      // Turret dome
      ctx.beginPath();
      ctx.arc(0, -16, 10, Math.PI, 0);
      ctx.closePath();
      ctx.fill(); ctx.stroke();

      // Comical X_X dizzy eyes!
      ctx.strokeStyle = '#fff';
      ctx.lineWidth = 1.8;
      ctx.beginPath();
      ctx.moveTo(-6, -15); ctx.lineTo(-2, -11); ctx.moveTo(-2, -15); ctx.lineTo(-6, -11);
      ctx.moveTo(2, -15); ctx.lineTo(6, -11); ctx.moveTo(6, -15); ctx.lineTo(2, -11);
      ctx.stroke();

      ctx.restore();

      // Cracked glass spiderweb lines on impact!
      if (ko.cracked) {
        const crackAlpha = ko.t < 1.1 ? 0.92 : Math.max(0, 1 - (ko.t - 1.1) / 0.55);
        ctx.save();
        ctx.translate(cx, cy);
        ctx.globalAlpha = crackAlpha;

        // Subtle white glass sheen flash around crack center
        const gg = ctx.createRadialGradient(0, 0, 8, 0, 0, 220);
        gg.addColorStop(0, 'rgba(255,255,255,0.45)');
        gg.addColorStop(1, 'rgba(255,255,255,0)');
        ctx.fillStyle = gg;
        ctx.beginPath();
        ctx.arc(0, 0, 220, 0, Math.PI * 2);
        ctx.fill();

        // Shadow under crack
        ctx.strokeStyle = 'rgba(15, 23, 42, 0.55)';
        ctx.lineWidth = 4.5;
        for (const segs of ko.cracks) {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          for (const pt of segs) ctx.lineTo(pt.x, pt.y);
          ctx.stroke();
        }
        // Bright crisp white crack lines
        ctx.strokeStyle = 'rgba(248, 250, 252, 0.95)';
        ctx.lineWidth = 2.0;
        for (const segs of ko.cracks) {
          ctx.beginPath();
          ctx.moveTo(0, 0);
          for (const pt of segs) ctx.lineTo(pt.x, pt.y);
          ctx.stroke();
        }

        // Giant JRPG-style critical callout right on the cracked glass!
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.font = '900 34px -apple-system, "Hiragino Sans", sans-serif';
        ctx.strokeStyle = '#450a0a';
        ctx.lineWidth = 8;
        ctx.strokeText('会心の一撃！', 0, -92);
        ctx.fillStyle = '#ffe066';
        ctx.fillText('会心の一撃！', 0, -92);

        ctx.font = '900 54px -apple-system, sans-serif';
        ctx.strokeStyle = '#450a0a';
        ctx.lineWidth = 9;
        ctx.strokeText(`-${ko.dmg}`, 0, 88);
        ctx.fillStyle = '#ff4d6d';
        ctx.fillText(`-${ko.dmg}`, 0, 88);

        ctx.restore();
      }
    }

    ctx.restore();
  }

  function updateHUD() {
    if (state.tanks.length < 2) return;
    for (const t of state.tanks) {
      const hpText = document.getElementById(`p-hp-text-${t.id}`);
      const hpFill = document.getElementById(`p-hp-fill-${t.id}`);
      const statusEl = document.getElementById(`p-status-${t.id}`);
      const cardEl = document.getElementById(`hud-pcard-${t.id}`);
      if (hpText) hpText.textContent = Math.ceil(t.hp);
      if (hpFill) hpFill.style.width = `${(t.hp / t.maxHp) * 100}%`;
      if (statusEl) {
        statusEl.classList.toggle('hidden', t.giantTurns <= 0);
        if (t.giantTurns > 0) statusEl.textContent = `巨大${t.giantTurns}`;
      }
      if (cardEl) {
        cardEl.classList.toggle('active', t.id === state.turn && t.alive);
        cardEl.classList.toggle('dead', !t.alive);
      }
    }

    const pct = (state.wind / MAX_WIND) * 50;
    if (pct >= 0) { windFill.style.left = '50%'; windFill.style.width = `${pct}%`; }
    else { windFill.style.left = `${50 + pct}%`; windFill.style.width = `${-pct}%`; }
    const arrow = state.wind > 0.2 ? '→' : state.wind < -0.2 ? '←' : '•';
    windValue.textContent = settings.windMode === 'none'
      ? '無風'
      : `${arrow}${Math.abs(state.wind).toFixed(1)}`;

    const active = state.tanks[state.turn];
    const ceilSec = Math.max(0, Math.ceil(state.turnTimer));
    const showSec = (state.phase === 'aim' || state.phase === 'ai_wait')
      ? ` ${ceilSec}s`
      : '';
    turnPill.textContent = `${active.name}のターン${showSec}`;
    turnPill.classList.toggle('p2', active.id === 1);
    turnPill.classList.toggle('urgent', state.phase === 'aim' && ceilSec <= 5);

    // Big arcade countdown overlay on screen when 5 seconds or fewer remain!
    if (state.phase === 'aim' && !active.isAI && ceilSec <= 5 && ceilSec >= 1) {
      countdownEl.classList.remove('hidden');
      countdownEl.classList.toggle('danger', ceilSec <= 3);
      if (state.lastCountSec !== ceilSec) {
        state.lastCountSec = ceilSec;
        countdownEl.textContent = String(ceilSec);
        countdownEl.style.animation = 'none';
        void countdownEl.offsetWidth; // trigger pop animation every second
        countdownEl.style.animation = '';
        audio.play(ceilSec <= 3 ? 'ui_charge_max' : 'ui_charge_tick');
      }
    } else {
      countdownEl.classList.add('hidden');
      if (ceilSec > 5) state.lastCountSec = ceilSec;
    }

    fuelFill.style.width = `${(active.fuel / active.maxFuel) * 100}%`;
    angleVal.textContent = `${Math.round(active.angle)}°`;
    powerVal.textContent = `${Math.round(active.power)}%`;
    powerFill.style.width = `${active.power}%`;

    if (active.prevPower !== null) {
      prevPowerMarker.classList.remove('hidden');
      prevPowerMarker.style.left = `${active.prevPower}%`;
    } else {
      prevPowerMarker.classList.add('hidden');
    }

    w1Name.textContent = active.type.weapons[0].name;
    w2Name.textContent = active.type.weapons[1].name;
    w1Btn.classList.toggle('active', active.weapon === 0);
    w2Btn.classList.toggle('active', active.weapon === 1);

    if (active.item && !active.item.instant) {
      w3Btn.classList.remove('hidden');
      w3Name.textContent = `${active.item.icon}${active.item.short}`;
      w3Btn.classList.toggle('active', active.weapon === 2);
    } else {
      w3Btn.classList.add('hidden');
    }

    fireBtn.disabled = !(state.phase === 'aim' && !active.isAI);
  }

  function loop(ts) {
    if (!state.lastTime) state.lastTime = ts;
    const dt = Math.min(0.05, (ts - state.lastTime) / 1000);
    state.lastTime = ts;

    if (state.phase !== 'menu') {
      update(dt);
      render();
    } else {
      ctx.save();
      ctx.scale(state.dpr, state.dpr);
      drawBackground(STAGES[settings.stage]);
      ctx.restore();
    }
    requestAnimationFrame(loop);
  }
  requestAnimationFrame(loop);

  // Sound Gallery UI (8 BGMs + 100 SEs!)
  function initSoundGallery() {
    menuBgmSelect.innerHTML = '';
    const bgmGrid = document.getElementById('bgm-grid');
    bgmGrid.innerHTML = '';

    BGM_TRACKS.forEach((tr) => {
      const opt = document.createElement('option');
      opt.value = tr.id;
      opt.textContent = tr.name;
      menuBgmSelect.appendChild(opt);

      const chip = document.createElement('button');
      chip.className = `bgm-chip${tr.id === audio.bgmIndex ? ' active' : ''}`;
      chip.textContent = `♪ ${tr.name}`;
      chip.addEventListener('click', () => {
        audio.selectBgm(tr.id);
        audio.startBgm();
        menuBgmSelect.value = tr.id;
        audio.play('ui_bgm_next');
        bgmGrid.querySelectorAll('.bgm-chip').forEach((b, i) => b.classList.toggle('active', i === tr.id));
      });
      bgmGrid.appendChild(chip);
    });

    menuBgmSelect.addEventListener('change', () => {
      const idx = Number(menuBgmSelect.value);
      audio.selectBgm(idx);
      audio.play('ui_bgm_next');
      bgmGrid.querySelectorAll('.bgm-chip').forEach((b, i) => b.classList.toggle('active', i === idx));
    });

    const cats = ['すべて', ...new Set(SFX_CATALOG.map((s) => s.cat))];
    const catRow = document.getElementById('se-cat-row');
    const seGrid = document.getElementById('se-grid');

    function renderSeList(cat) {
      seGrid.innerHTML = '';
      SFX_CATALOG.filter((s) => cat === 'すべて' || s.cat === cat).forEach((s) => {
        const btn = document.createElement('button');
        btn.className = 'se-chip';
        btn.textContent = s.name;
        btn.addEventListener('click', () => audio.play(s.id));
        seGrid.appendChild(btn);
      });
    }

    cats.forEach((cat, idx) => {
      const cbtn = document.createElement('button');
      cbtn.className = `cat-btn${idx === 0 ? ' active' : ''}`;
      cbtn.textContent = cat;
      cbtn.addEventListener('click', () => {
        catRow.querySelectorAll('.cat-btn').forEach((b) => b.classList.remove('active'));
        cbtn.classList.add('active');
        renderSeList(cat);
      });
      catRow.appendChild(cbtn);
    });
    renderSeList('すべて');

    document.getElementById('btn-bgm-toggle').addEventListener('click', () => {
      audio.setBgmMuted(!audio.bgmMuted);
      audio.play('ui_click');
    });

    // BGM & SE volume sliders (persisted via localStorage & synced between menu and sound modal)
    const bgmSlider = document.getElementById('bgm-vol-slider');
    const bgmText = document.getElementById('bgm-vol-text');
    const menuBgmSlider = document.getElementById('menu-bgm-vol-slider');
    const menuBgmText = document.getElementById('menu-bgm-vol-text');
    const sfxSlider = document.getElementById('sfx-vol-slider');
    const sfxText = document.getElementById('sfx-vol-text');
    const menuSfxSlider = document.getElementById('menu-sfx-vol-slider');
    const menuSfxText = document.getElementById('menu-sfx-vol-text');

    const syncBgmVolUI = (pct) => {
      if (bgmSlider) bgmSlider.value = pct;
      if (bgmText) bgmText.textContent = `${pct}%`;
      if (menuBgmSlider) menuBgmSlider.value = pct;
      if (menuBgmText) menuBgmText.textContent = `${pct}%`;
    };
    const syncSfxVolUI = (pct) => {
      if (sfxSlider) sfxSlider.value = pct;
      if (sfxText) sfxText.textContent = `${pct}%`;
      if (menuSfxSlider) menuSfxSlider.value = pct;
      if (menuSfxText) menuSfxText.textContent = `${pct}%`;
    };
    syncBgmVolUI(Math.round(audio.bgmVolume * 100));
    syncSfxVolUI(Math.round(audio.sfxVolume * 100));

    const onBgmInput = (el) => () => {
      const pct = Number(el.value);
      syncBgmVolUI(pct);
      audio.setBgmVolume(pct / 100);
    };
    const onSfxInput = (el) => () => {
      const pct = Number(el.value);
      syncSfxVolUI(pct);
      audio.setSfxVolume(pct / 100);
    };
    bgmSlider.addEventListener('input', onBgmInput(bgmSlider));
    if (menuBgmSlider) menuBgmSlider.addEventListener('input', onBgmInput(menuBgmSlider));
    sfxSlider.addEventListener('input', onSfxInput(sfxSlider));
    if (menuSfxSlider) menuSfxSlider.addEventListener('input', onSfxInput(menuSfxSlider));
  }
  initSoundGallery();

  const openSound = () => { audio.play('ui_menu_open'); soundOverlay.classList.remove('hidden'); };
  document.getElementById('btn-open-sound').addEventListener('click', openSound);
  document.getElementById('btn-sound-panel').addEventListener('click', openSound);
  document.getElementById('btn-close-sound').addEventListener('click', () => {
    audio.play('ui_menu_close');
    soundOverlay.classList.add('hidden');
  });

  // Controls binding
  function bindHold(el, key) {
    const start = (e) => {
      e.preventDefault();
      audio.unlock();
      state.input[key] = true;
      el.classList.add('pressed');
      if (key === 'angUp' || key === 'angDown') audio.play('ui_angle');
    };
    const end = (e) => {
      e.preventDefault();
      state.input[key] = false;
      el.classList.remove('pressed');
    };
    el.addEventListener('pointerdown', start);
    el.addEventListener('pointerup', end);
    el.addEventListener('pointercancel', end);
    el.addEventListener('pointerleave', end);
  }
  bindHold(document.getElementById('btn-left'), 'left');
  bindHold(document.getElementById('btn-right'), 'right');
  bindHold(document.getElementById('btn-ang-up'), 'angUp');
  bindHold(document.getElementById('btn-ang-down'), 'angDown');

  [w1Btn, w2Btn, w3Btn].forEach((btn, idx) => {
    btn.addEventListener('click', () => {
      const active = state.tanks[state.turn];
      if (!active || active.isAI || state.phase !== 'aim') return;
      if (idx === 2 && !active.item) return;
      active.weapon = idx;
      audio.play(idx === 0 ? 'ui_weapon1' : idx === 1 ? 'ui_weapon2' : 'item_get');
      updateHUD();
    });
  });

  fireBtn.addEventListener('pointerdown', (e) => {
    e.preventDefault();
    audio.unlock();
    const active = state.tanks[state.turn];
    if (!active || active.isAI || state.phase !== 'aim') return;
    state.charging = true;
    state.chargeResetDone = false;
    state.chargeStart = performance.now();
    state.chargeValue = active.power;
    state.chargeDir = 1;
    fireBtn.classList.add('charging');
  });

  const releaseFire = (e) => {
    if (!state.charging) return;
    e.preventDefault();
    state.charging = false;
    fireBtn.classList.remove('charging');
    const active = state.tanks[state.turn];
    if (active && !active.isAI && state.phase === 'aim') {
      // Lock exact displayed integer power instantly on release (zero overshoot/inertia!)
      const locked = Math.max(12, Math.min(100, Math.round(state.chargeValue)));
      active.power = locked;
      powerVal.textContent = `${locked}%`;
      powerFill.style.width = `${locked}%`;
      fireTankWeapon(active);
    }
  };
  fireBtn.addEventListener('pointerup', releaseFire);
  fireBtn.addEventListener('pointercancel', releaseFire);

  canvas.addEventListener('pointerdown', (e) => {
    audio.unlock();
    const active = state.tanks[state.turn];
    if (!active || active.isAI || state.phase !== 'aim') return;
    state.drag.active = true;
    state.drag.id = e.pointerId;
    canvas.setPointerCapture(e.pointerId);
    applyCanvasAim(e.clientX, e.clientY, active);
  });
  canvas.addEventListener('pointermove', (e) => {
    if (!state.drag.active || e.pointerId !== state.drag.id) return;
    const active = state.tanks[state.turn];
    if (!active || active.isAI || state.phase !== 'aim') return;
    applyCanvasAim(e.clientX, e.clientY, active);
  });
  const endDrag = (e) => {
    if (e.pointerId === state.drag.id) { state.drag.active = false; state.drag.id = null; }
  };
  canvas.addEventListener('pointerup', endDrag);
  canvas.addEventListener('pointercancel', endDrag);

  function applyCanvasAim(clientX, clientY, tank) {
    const world = screenToWorld(clientX, clientY);
    const dx = world.x - tank.x;
    const dy = (tank.y - 19 * tank.scale) - world.y;
    const dist = Math.hypot(dx, dy);
    if (dist < 14) return;
    tank.facing = dx >= 0 ? 1 : -1;
    tank.angle = Math.max(2, Math.min(89, Math.atan2(dy, Math.abs(dx)) * (180 / Math.PI)));
    tank.power = Math.max(15, Math.min(100, Math.round((dist / 260) * 100)));
    updateHUD();
  }

  camBtn.addEventListener('click', () => {
    audio.play('ui_cam');
    state.userCamPref = state.camMode === 'overview' ? 'follow' : 'overview';
    state.camMode = state.userCamPref;
    camBtn.textContent = state.camMode === 'overview' ? 'ズーム' : '全体';
  });

  muteBtn.addEventListener('click', () => {
    audio.setMuted(!audio.muted);
    muteBtn.textContent = audio.muted ? '🔇' : '🔊';
  });

  document.getElementById('btn-menu').addEventListener('click', () => {
    audio.play('ui_menu_close');
    audio.stopBgm();
    state.phase = 'menu';
    hudEl.classList.add('hidden');
    controlsEl.classList.add('hidden');
    resultOverlay.classList.add('hidden');
    menuOverlay.classList.remove('hidden');
  });

  // Cache clear & force reload (handy for iPhone Safari / Home Screen app)
  async function clearCacheAndReload() {
    try {
      audio.play('ui_click');
      if ('caches' in window) {
        const keys = await caches.keys();
        await Promise.all(keys.map((k) => caches.delete(k)));
      }
      if ('serviceWorker' in navigator) {
        const regs = await navigator.serviceWorker.getRegistrations();
        await Promise.all(regs.map((r) => r.unregister()));
      }
    } catch (_) {}
    const url = new URL(window.location.href);
    url.searchParams.set('v', String(Date.now()));
    window.location.replace(url.toString());
  }
  document.getElementById('btn-clear-cache').addEventListener('click', clearCacheAndReload);
  document.getElementById('btn-refresh-hud').addEventListener('click', clearCacheAndReload);

  window.addEventListener('keydown', (e) => {
    const isSpace = e.code === 'Space' || e.key === ' ';
    const isUp = e.code === 'ArrowUp' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W';
    const isDown = e.code === 'ArrowDown' || e.key === 'ArrowDown' || e.key === 's' || e.key === 'S';
    const isLeft = e.code === 'ArrowLeft' || e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A';
    const isRight = e.code === 'ArrowRight' || e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D';
    if (isSpace || isUp || isDown || isLeft || isRight) e.preventDefault();
    if (state.phase !== 'aim') return;
    const active = state.tanks[state.turn];
    if (!active || active.isAI) return;
    if (isLeft) state.input.left = true;
    if (isRight) state.input.right = true;
    if (isUp) {
      if (!state.input.angUp) audio.play('ui_angle');
      state.input.angUp = true;
    }
    if (isDown) {
      if (!state.input.angDown) audio.play('ui_angle');
      state.input.angDown = true;
    }
    if (e.key === '1') { active.weapon = 0; audio.play('ui_weapon1'); updateHUD(); }
    if (e.key === '2') { active.weapon = 1; audio.play('ui_weapon2'); updateHUD(); }
    if (e.key === '3' && active.item) { active.weapon = 2; audio.play('item_get'); updateHUD(); }
    if (isSpace && !e.repeat && !state.charging) {
      audio.unlock();
      state.charging = true;
      state.chargeResetDone = true;
      state.chargeStart = performance.now() - 260;
      state.chargeValue = 18;
      state.chargeDir = 1;
      fireBtn.classList.add('charging');
    }
  });
  window.addEventListener('keyup', (e) => {
    const isSpace = e.code === 'Space' || e.key === ' ';
    const isUp = e.code === 'ArrowUp' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W';
    const isDown = e.code === 'ArrowDown' || e.key === 'ArrowDown' || e.key === 's' || e.key === 'S';
    const isLeft = e.code === 'ArrowLeft' || e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A';
    const isRight = e.code === 'ArrowRight' || e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D';
    if (isSpace || isUp || isDown || isLeft || isRight) e.preventDefault();
    if (isLeft) state.input.left = false;
    if (isRight) state.input.right = false;
    if (isUp) state.input.angUp = false;
    if (isDown) state.input.angDown = false;
    if (isSpace && state.charging) {
      state.charging = false;
      fireBtn.classList.remove('charging');
      const active = state.tanks[state.turn];
      if (active && !active.isAI && state.phase === 'aim') {
        const locked = Math.max(12, Math.min(100, Math.round(state.chargeValue)));
        active.power = locked;
        powerVal.textContent = `${locked}%`;
        powerFill.style.width = `${locked}%`;
        fireTankWeapon(active);
      }
    }
  });

  function bindSeg(groupId, dataKey, onChange) {
    const group = document.getElementById(groupId);
    group.querySelectorAll('.seg-btn').forEach((btn) => {
      btn.addEventListener('click', () => {
        audio.play('ui_click');
        group.querySelectorAll('.seg-btn').forEach((b) => b.classList.remove('active'));
        btn.classList.add('active');
        if (onChange) onChange(btn.dataset[dataKey]);
      });
    });
  }
  bindSeg('mode-select', 'mode', (v) => {
    settings.mode = v;
    document.getElementById('diff-block').classList.toggle('hidden', v !== 'cpu');
  });
  bindSeg('team-select', 'team', (v) => {
    settings.teamMode = v;
    document.getElementById('ff-block').classList.toggle('hidden', v !== 'team');
  });
  bindSeg('ff-select', 'ff', (v) => { settings.friendlyFire = v === 'on'; });
  bindSeg('count-select', 'count', (v) => { settings.playerCount = Number(v); });
  bindSeg('diff-select', 'diff', (v) => {
    settings.diff = v;
    try { localStorage.setItem('potris_diff', v); } catch (_) {}
  });
  // Sync initial active button highlight for saved CPU difficulty
  document.querySelectorAll('#diff-select .seg-btn').forEach((b) => {
    b.classList.toggle('active', b.dataset.diff === settings.diff);
  });
  bindSeg('tank-select', 'tank', (v) => { settings.tank = v; });
  bindSeg('stage-select', 'stage', (v) => { settings.stage = Number(v); });
  bindSeg('wind-select', 'wind', (v) => { settings.windMode = v; });

  document.getElementById('btn-start').addEventListener('click', startMatch);
  document.getElementById('btn-rematch').addEventListener('click', startMatch);
  document.getElementById('btn-back-menu').addEventListener('click', () => {
    audio.play('ui_menu_close');
    audio.stopBgm();
    resultOverlay.classList.add('hidden');
    hudEl.classList.add('hidden');
    controlsEl.classList.add('hidden');
    menuOverlay.classList.remove('hidden');
    state.phase = 'menu';
  });

  document.addEventListener('touchmove', (e) => {
    // Only prevent bounce-scroll on the game stage itself (never break sliders/overlays)
    if (e.target.closest('#stage')) e.preventDefault();
  }, { passive: false });

  // Global safety net: clear stuck hold/drag/charge states on rapid multi-touch
  const resetStuckInputs = () => {
    state.input.left = false;
    state.input.right = false;
    state.input.angUp = false;
    state.input.angDown = false;
    state.drag.active = false;
    state.drag.id = null;
    document.querySelectorAll('.ctrl-btn.pressed').forEach((b) => b.classList.remove('pressed'));
  };
  window.addEventListener('pointercancel', resetStuckInputs);
  window.addEventListener('blur', resetStuckInputs);

  // Prevent iOS pinch-zoom & dblclick zoom WITHOUT blocking touchend/click events!
  document.addEventListener('dblclick', (e) => {
    if (!e.target.closest('.overlay')) e.preventDefault();
  }, { passive: false });
  document.addEventListener('gesturestart', (e) => e.preventDefault(), { passive: false });
  document.addEventListener('gesturechange', (e) => e.preventDefault(), { passive: false });
})();
