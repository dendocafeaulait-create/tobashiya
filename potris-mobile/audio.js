/* POTRIS Mobile Audio Engine
 * - 8 procedural chiptune/arcade BGM tracks
 * - 100 unique named synthesized Sound Effects (SE)
 */
(() => {
  'use strict';

  const MIDI_TO_HZ = (n) => 440 * Math.pow(2, (n - 69) / 12);

  // 8 Distinct BGM Tracks
  const BGM_TRACKS = [
    {
      id: 0,
      name: '1. 草原のマーチ',
      bpm: 132,
      leadType: 'square',
      bassType: 'triangle',
      melody: [72,72,74,76, 79,76,74,72, 69,72,74,76, 74,0,72,0, 76,76,79,81, 79,76,74,72, 74,76,79,74, 72,0,0,0],
      bass:   [48,0,48,55, 48,0,48,55, 45,0,45,52, 50,0,55,0, 48,0,52,55, 45,0,48,52, 50,0,55,53, 48,0,48,0],
      drums:  [1,0,2,0, 1,0,2,2, 1,0,2,0, 1,1,2,0, 1,0,2,0, 1,0,2,2, 1,2,1,0, 1,0,2,2]
    },
    {
      id: 1,
      name: '2. 砂漠のカーニバル',
      bpm: 126,
      leadType: 'sawtooth',
      bassType: 'square',
      melody: [64,65,68,69, 68,65,64,0, 69,71,72,71, 69,68,65,64, 72,74,76,72, 71,69,68,0, 65,68,69,68, 64,0,0,0],
      bass:   [40,0,40,47, 40,0,44,47, 45,0,45,52, 40,0,47,44, 48,0,48,55, 47,0,45,40, 41,0,44,47, 40,0,40,0],
      drums:  [1,2,0,2, 1,0,2,1, 1,2,0,2, 1,1,2,2, 1,0,2,2, 1,2,1,0, 1,2,0,2, 1,0,2,0]
    },
    {
      id: 2,
      name: '3. 雪山の決戦',
      bpm: 146,
      leadType: 'triangle',
      bassType: 'sawtooth',
      melody: [74,0,77,81, 79,77,74,72, 70,74,77,79, 81,0,79,0, 86,84,81,79, 77,79,81,74, 76,74,72,70, 74,0,0,0],
      bass:   [50,50,0,50, 48,48,0,48, 46,46,0,46, 45,0,45,48, 50,50,53,50, 46,46,50,46, 48,48,45,45, 50,0,50,0],
      drums:  [1,2,1,2, 1,2,2,2, 1,2,1,2, 1,1,2,2, 1,2,1,2, 1,2,1,2, 1,1,1,2, 1,0,2,2]
    },
    {
      id: 3,
      name: '4. レトロ8BIT行進曲',
      bpm: 152,
      leadType: 'square',
      bassType: 'square',
      melody: [76,76,0,76, 0,72,76,0, 79,0,0,0, 67,0,0,0, 72,0,0,67, 0,0,64,0, 69,0,71,0, 70,69,0,0],
      bass:   [48,0,55,0, 48,0,55,0, 43,0,50,0, 43,0,50,0, 45,0,52,0, 41,0,48,0, 43,0,50,0, 48,0,43,0],
      drums:  [1,0,2,0, 1,0,2,0, 1,0,1,2, 1,0,2,2, 1,0,2,0, 1,0,2,0, 1,2,1,2, 1,0,2,0]
    },
    {
      id: 4,
      name: '5. キャノン・ロック',
      bpm: 158,
      leadType: 'sawtooth',
      bassType: 'sawtooth',
      melody: [64,64,67,64, 71,69,67,64, 62,62,64,67, 69,67,64,62, 64,67,71,76, 74,71,69,67, 69,71,74,71, 76,0,0,0],
      bass:   [40,40,40,40, 40,40,43,40, 38,38,38,38, 43,43,45,47, 40,40,40,40, 45,45,43,43, 47,47,45,45, 40,0,40,40],
      drums:  [1,2,1,2, 1,2,1,2, 1,2,1,2, 1,1,2,2, 1,2,1,2, 1,2,1,2, 1,2,1,1, 1,2,1,2]
    },
    {
      id: 5,
      name: '6. 夕暮れのワルツ',
      bpm: 108,
      leadType: 'sine',
      bassType: 'triangle',
      melody: [72,0,76, 79,0,76, 77,0,74, 72,0,0, 74,0,77, 81,0,77, 76,0,74, 72,0,0],
      bass:   [48,55,55, 48,55,55, 45,52,52, 43,50,50, 41,48,48, 41,48,48, 43,50,50, 48,0,0],
      drums:  [1,2,2, 1,2,2, 1,2,2, 1,2,0, 1,2,2, 1,2,2, 1,2,2, 1,0,0]
    },
    {
      id: 6,
      name: '7. ギャグ・サーカス',
      bpm: 162,
      leadType: 'square',
      bassType: 'triangle',
      melody: [72,73,74,75, 76,0,79,0, 74,0,77,0, 72,0,67,0, 72,76,79,84, 83,81,79,77, 76,74,72,71, 72,0,72,0],
      bass:   [48,0,55,0, 48,0,55,0, 50,0,55,0, 48,0,55,0, 45,0,52,0, 41,0,48,0, 43,0,55,0, 48,0,43,0],
      drums:  [1,2,1,2, 1,2,2,0, 1,2,1,2, 1,0,2,2, 1,2,1,2, 1,2,1,2, 2,2,1,2, 1,0,2,0]
    },
    {
      id: 7,
      name: '8. 宇宙要塞サイバー',
      bpm: 138,
      leadType: 'sawtooth',
      bassType: 'square',
      melody: [69,0,72,76, 74,72,69,67, 65,0,69,72, 71,69,65,64, 69,76,79,76, 74,72,71,69, 67,71,74,76, 79,0,76,0],
      bass:   [45,45,0,45, 43,43,0,43, 41,41,0,41, 40,40,43,40, 45,45,48,45, 43,43,47,43, 41,41,45,41, 40,0,40,40],
      drums:  [1,0,2,2, 1,0,2,0, 1,0,2,2, 1,2,1,2, 1,0,2,2, 1,0,2,1, 1,2,2,0, 1,1,2,2]
    }
  ];

  // 100 Unique Named Sound Effects
  const SFX_CATALOG = [
    // 01-15: 発射音
    { id: 'shot_cannon', name: '01 通常砲発射', cat: '発射', type: 'cannon', p1: 220, p2: 58, d: 0.24, g: 0.22 },
    { id: 'shot_heavy', name: '02 重榴弾ドカン', cat: '発射', type: 'cannon', p1: 150, p2: 34, d: 0.36, g: 0.28 },
    { id: 'shot_multi', name: '03 2連射ポンッ', cat: '発射', type: 'sweep', p1: 380, p2: 140, d: 0.12, g: 0.15, wave: 'sawtooth' },
    { id: 'shot_cluster', name: '04 拡散キャノン', cat: '発射', type: 'cannon', p1: 320, p2: 110, d: 0.18, g: 0.18 },
    { id: 'shot_drill', name: '05 穿孔ドリル発射', cat: '発射', type: 'vibrato', p1: 260, p2: 190, d: 0.25, g: 0.16, wave: 'sawtooth' },
    { id: 'shot_sonic', name: '06 衝撃波パルス', cat: '発射', type: 'sweep', p1: 720, p2: 140, d: 0.26, g: 0.18, wave: 'sine' },
    { id: 'shot_rocket', name: '07 ロケット噴射', cat: '発射', type: 'rocket', p1: 180, p2: 460, d: 0.42, g: 0.22 },
    { id: 'shot_giant', name: '08 デカ弾ボヨヨン', cat: '発射', type: 'boing', p1: 240, p2: 520, d: 0.3, g: 0.2 },
    { id: 'shot_duck', name: '09 アヒル発射グァ', cat: '発射', type: 'quack', p1: 520, p2: 310, d: 0.22, g: 0.22 },
    { id: 'shot_meteor', name: '10 メテオ召喚', cat: '発射', type: 'sweep', p1: 980, p2: 120, d: 0.42, g: 0.2, wave: 'sawtooth' },
    { id: 'shot_laser', name: '11 レーザービーム', cat: '発射', type: 'sweep', p1: 1200, p2: 180, d: 0.18, g: 0.14, wave: 'square' },
    { id: 'shot_plasma', name: '12 プラズマ弾', cat: '発射', type: 'vibrato', p1: 420, p2: 160, d: 0.22, g: 0.16, wave: 'square' },
    { id: 'shot_slingshot', name: '13 パチンコ弾', cat: '発射', type: 'sweep', p1: 280, p2: 640, d: 0.1, g: 0.15, wave: 'triangle' },
    { id: 'shot_firework', name: '14 花火打ち上げ', cat: '発射', type: 'rocket', p1: 260, p2: 880, d: 0.34, g: 0.16 },
    { id: 'shot_railgun', name: '15 レールガン', cat: '発射', type: 'cannon', p1: 680, p2: 45, d: 0.32, g: 0.24 },

    // 16-32: 着弾・爆発音
    { id: 'exp_small', name: '16 小爆発', cat: '着弾', type: 'boom', p1: 140, p2: 36, d: 0.3, g: 0.22, nf: 700 },
    { id: 'exp_medium', name: '17 中爆発', cat: '着弾', type: 'boom', p1: 120, p2: 28, d: 0.48, g: 0.28, nf: 520 },
    { id: 'exp_big', name: '18 大爆発ドッカーン', cat: '着弾', type: 'boom', p1: 95, p2: 22, d: 0.72, g: 0.34, nf: 420 },
    { id: 'exp_mega', name: '19 超爆発ズガーン', cat: '着弾', type: 'boom', p1: 72, p2: 18, d: 0.95, g: 0.36, nf: 360 },
    { id: 'exp_earth', name: '20 地面崩壊ゴゴゴ', cat: '着弾', type: 'noise', p1: 260, p2: 60, d: 0.6, g: 0.28 },
    { id: 'exp_metal', name: '21 金属命中キィン', cat: '着弾', type: 'clang', p1: 920, p2: 440, d: 0.26, g: 0.18 },
    { id: 'exp_armor', name: '22 装甲貫通ガキィン', cat: '着弾', type: 'clang', p1: 1260, p2: 280, d: 0.22, g: 0.2 },
    { id: 'exp_electric', name: '23 感電バリバリ', cat: '着弾', type: 'vibrato', p1: 680, p2: 120, d: 0.34, g: 0.18, wave: 'sawtooth' },
    { id: 'exp_ice', name: '24 氷砕けパリン', cat: '着弾', type: 'sparkle', p1: 1600, p2: 2400, d: 0.25, g: 0.16 },
    { id: 'exp_rock', name: '25 岩砕けボロッ', cat: '着弾', type: 'noise', p1: 420, p2: 95, d: 0.34, g: 0.24 },
    { id: 'exp_fire', name: '26 火炎ボォッ', cat: '着弾', type: 'noise', p1: 640, p2: 140, d: 0.48, g: 0.22 },
    { id: 'exp_shockwave', name: '27 衝撃波ブゥン', cat: '着弾', type: 'sweep', p1: 180, p2: 32, d: 0.55, g: 0.28, wave: 'sine' },
    { id: 'exp_crit', name: '28 クリティカル快音', cat: '着弾', type: 'chord', p1: 880, p2: 1320, d: 0.28, g: 0.2 },
    { id: 'exp_split', name: '29 空中分裂パチッ', cat: '着弾', type: 'sweep', p1: 640, p2: 240, d: 0.1, g: 0.15, wave: 'square' },
    { id: 'exp_drill', name: '30 ドリル貫通', cat: '着弾', type: 'boom', p1: 160, p2: 40, d: 0.42, g: 0.24, nf: 880 },
    { id: 'exp_duck', name: '31 アヒル爆散', cat: '着弾', type: 'quack', p1: 620, p2: 220, d: 0.28, g: 0.24 },
    { id: 'exp_cluster', name: '32 連爆パパパン', cat: '着弾', type: 'boom', p1: 210, p2: 50, d: 0.22, g: 0.2, nf: 920 },

    // 33-46: 移動・駆動音
    { id: 'move_tread1', name: '33 キャタピラA', cat: '移動', type: 'noise', p1: 320, p2: 180, d: 0.06, g: 0.07 },
    { id: 'move_tread2', name: '34 キャタピラB', cat: '移動', type: 'noise', p1: 240, p2: 140, d: 0.06, g: 0.07 },
    { id: 'move_engine', name: '35 エンジン始動', cat: '移動', type: 'vibrato', p1: 90, p2: 140, d: 0.26, g: 0.14, wave: 'sawtooth' },
    { id: 'move_rev', name: '36 アクセル吹かし', cat: '移動', type: 'sweep', p1: 110, p2: 230, d: 0.22, g: 0.14, wave: 'sawtooth' },
    { id: 'move_brake', name: '37 ブレーキキィ', cat: '移動', type: 'sweep', p1: 1800, p2: 1350, d: 0.16, g: 0.08, wave: 'sine' },
    { id: 'move_climb', name: '38 登坂ギギギ', cat: '移動', type: 'sweep', p1: 130, p2: 180, d: 0.1, g: 0.09, wave: 'triangle' },
    { id: 'move_slip', name: '39 坂滑りズザッ', cat: '移動', type: 'noise', p1: 800, p2: 260, d: 0.18, g: 0.1 },
    { id: 'move_land', name: '40 着地ドスン', cat: '移動', type: 'boom', p1: 110, p2: 38, d: 0.18, g: 0.18, nf: 300 },
    { id: 'move_bounce', name: '41 バウンドポン', cat: '移動', type: 'boing', p1: 180, p2: 360, d: 0.16, g: 0.16 },
    { id: 'move_gear', name: '42 ギアチェンジ', cat: '移動', type: 'sweep', p1: 280, p2: 190, d: 0.08, g: 0.1, wave: 'square' },
    { id: 'move_turret', name: '43 砲塔旋回ウィーン', cat: '移動', type: 'sweep', p1: 420, p2: 460, d: 0.06, g: 0.05, wave: 'sine' },
    { id: 'move_fuel_low', name: '44 燃料切れ警告', cat: '移動', type: 'sweep', p1: 520, p2: 360, d: 0.14, g: 0.11, wave: 'square' },
    { id: 'move_skid', name: '45 砂けむりザッ', cat: '移動', type: 'noise', p1: 1100, p2: 420, d: 0.12, g: 0.09 },
    { id: 'move_bump', name: '46 衝突ゴツン', cat: '移動', type: 'boom', p1: 160, p2: 52, d: 0.14, g: 0.16, nf: 420 },

    // 47-62: UI・照準・チャージ音
    { id: 'ui_click', name: '47 ボタン決定', cat: 'UI', type: 'sweep', p1: 580, p2: 760, d: 0.05, g: 0.09, wave: 'triangle' },
    { id: 'ui_cancel', name: '48 キャンセル', cat: 'UI', type: 'sweep', p1: 420, p2: 280, d: 0.07, g: 0.09, wave: 'triangle' },
    { id: 'ui_hover', name: '49 カーソルピッ', cat: 'UI', type: 'sweep', p1: 880, p2: 960, d: 0.03, g: 0.06, wave: 'sine' },
    { id: 'ui_weapon1', name: '50 武器1切替', cat: 'UI', type: 'sweep', p1: 520, p2: 680, d: 0.07, g: 0.1, wave: 'square' },
    { id: 'ui_weapon2', name: '51 武器2切替', cat: 'UI', type: 'sweep', p1: 680, p2: 920, d: 0.07, g: 0.1, wave: 'square' },
    { id: 'ui_angle', name: '52 角度カチッ', cat: 'UI', type: 'sweep', p1: 740, p2: 680, d: 0.025, g: 0.04, wave: 'sine' },
    { id: 'ui_charge_tick', name: '53 チャージ刻み', cat: 'UI', type: 'sweep', p1: 360, p2: 420, d: 0.04, g: 0.05, wave: 'triangle' },
    { id: 'ui_charge_max', name: '54 パワーMAX!', cat: 'UI', type: 'chord', p1: 784, p2: 1046, d: 0.14, g: 0.12 },
    { id: 'ui_prev_ping', name: '55 前回位置ピン', cat: 'UI', type: 'sweep', p1: 1180, p2: 1180, d: 0.08, g: 0.07, wave: 'sine' },
    { id: 'ui_lockon', name: '56 ロックオン', cat: 'UI', type: 'chord', p1: 660, p2: 990, d: 0.12, g: 0.11 },
    { id: 'ui_menu_open', name: '57 メニュー開く', cat: 'UI', type: 'sweep', p1: 320, p2: 620, d: 0.11, g: 0.09, wave: 'sine' },
    { id: 'ui_menu_close', name: '58 メニュー閉じる', cat: 'UI', type: 'sweep', p1: 620, p2: 320, d: 0.11, g: 0.09, wave: 'sine' },
    { id: 'ui_cam', name: '59 カメラ切替', cat: 'UI', type: 'sweep', p1: 480, p2: 720, d: 0.08, g: 0.08, wave: 'triangle' },
    { id: 'ui_bgm_next', name: '60 BGM切替', cat: 'UI', type: 'sparkle', p1: 660, p2: 1320, d: 0.14, g: 0.1 },
    { id: 'ui_start', name: '61 バトル開始!', cat: 'UI', type: 'fanfare', p1: 440, p2: 880, d: 0.4, g: 0.18 },
    { id: 'ui_error', name: '62 無効ブブー', cat: 'UI', type: 'sweep', p1: 180, p2: 140, d: 0.16, g: 0.12, wave: 'sawtooth' },

    // 63-78: アイテム・パラシュート音
    { id: 'item_spawn', name: '63 アイテム出現', cat: 'アイテム', type: 'sparkle', p1: 587, p2: 1174, d: 0.28, g: 0.14 },
    { id: 'item_chute', name: '64 パラシュート開傘', cat: 'アイテム', type: 'noise', p1: 1400, p2: 520, d: 0.2, g: 0.12 },
    { id: 'item_land', name: '65 木箱着地コツン', cat: 'アイテム', type: 'boom', p1: 240, p2: 90, d: 0.1, g: 0.12, nf: 520 },
    { id: 'item_get', name: '66 アイテム取得!', cat: 'アイテム', type: 'fanfare', p1: 523, p2: 1046, d: 0.32, g: 0.18 },
    { id: 'item_rocket', name: '67 ロケット装填', cat: 'アイテム', type: 'sweep', p1: 220, p2: 780, d: 0.24, g: 0.16, wave: 'sawtooth' },
    { id: 'item_giant', name: '68 巨大化ボヨヨーン', cat: 'アイテム', type: 'boing', p1: 160, p2: 480, d: 0.45, g: 0.24 },
    { id: 'item_shrink', name: '69 元に戻るシュル', cat: 'アイテム', type: 'sweep', p1: 680, p2: 240, d: 0.28, g: 0.15, wave: 'sine' },
    { id: 'item_heal', name: '70 回復キラリーン', cat: 'アイテム', type: 'sparkle', p1: 784, p2: 1568, d: 0.38, g: 0.16 },
    { id: 'item_meteor', name: '71 メテオ警報', cat: 'アイテム', type: 'vibrato', p1: 520, p2: 280, d: 0.4, g: 0.16, wave: 'square' },
    { id: 'item_duck_get', name: '72 アヒル装備グァ', cat: 'アイテム', type: 'quack', p1: 580, p2: 340, d: 0.2, g: 0.2 },
    { id: 'item_duck_bounce', name: '73 アヒル跳ねピヨ', cat: 'アイテム', type: 'boing', p1: 420, p2: 760, d: 0.16, g: 0.18 },
    { id: 'item_box_break', name: '74 木箱破壊バキッ', cat: 'アイテム', type: 'noise', p1: 920, p2: 210, d: 0.18, g: 0.18 },
    { id: 'item_lucky', name: '75 ラッキーファンファ', cat: 'アイテム', type: 'fanfare', p1: 659, p2: 1318, d: 0.34, g: 0.16 },
    { id: 'item_shield', name: '76 バリア展開', cat: 'アイテム', type: 'chord', p1: 440, p2: 880, d: 0.28, g: 0.14 },
    { id: 'item_speed', name: '77 スピードUP', cat: 'アイテム', type: 'sweep', p1: 440, p2: 1320, d: 0.2, g: 0.13, wave: 'triangle' },
    { id: 'item_curse', name: '78 いたずら発動', cat: 'アイテム', type: 'vibrato', p1: 300, p2: 150, d: 0.32, g: 0.16, wave: 'square' },

    // 79-100: 演出・状態・ギャグ音
    { id: 'fx_ro_hit', name: '79 RO風ヒット音', cat: '演出', type: 'sweep', p1: 920, p2: 240, d: 0.08, g: 0.18, wave: 'square' },
    { id: 'fx_ro_crit', name: '80 RO風クリティカル', cat: '演出', type: 'chord', p1: 1046, p2: 1568, d: 0.18, g: 0.2 },
    { id: 'fx_turn_p1', name: '81 P1ターン開始', cat: '演出', type: 'chord', p1: 523, p2: 659, d: 0.18, g: 0.13 },
    { id: 'fx_turn_p2', name: '82 P2/CPUターン開始', cat: '演出', type: 'chord', p1: 440, p2: 554, d: 0.18, g: 0.13 },
    { id: 'fx_wind_change', name: '83 風変化ビューン', cat: '演出', type: 'noise', p1: 1100, p2: 340, d: 0.32, g: 0.1 },
    { id: 'fx_drop_fall', name: '84 落下ヒューーッ', cat: '演出', type: 'sweep', p1: 880, p2: 95, d: 0.72, g: 0.16, wave: 'sine' },
    { id: 'fx_splash', name: '85 水しぶきザバーン', cat: '演出', type: 'noise', p1: 1600, p2: 220, d: 0.45, g: 0.22 },
    { id: 'fx_win', name: '86 勝利ファンファーレ', cat: '演出', type: 'fanfare', p1: 523, p2: 1046, d: 0.65, g: 0.22 },
    { id: 'fx_lose', name: '87 敗北トロンボーン', cat: '演出', type: 'sad', p1: 311, p2: 185, d: 0.75, g: 0.18 },
    { id: 'fx_draw', name: '88 引き分けチャイム', cat: '演出', type: 'chord', p1: 392, p2: 523, d: 0.42, g: 0.15 },
    { id: 'fx_alarm', name: '89 ピンチ警報', cat: '演出', type: 'vibrato', p1: 880, p2: 660, d: 0.3, g: 0.13, wave: 'square' },
    { id: 'fx_cheer', name: '90 歓声ワァー', cat: '演出', type: 'noise', p1: 1200, p2: 680, d: 0.65, g: 0.15 },
    { id: 'fx_drumroll', name: '91 ドラムロール', cat: '演出', type: 'roll', p1: 200, p2: 240, d: 0.45, g: 0.14 },
    { id: 'fx_horn', name: '92 ラッパプップー', cat: '演出', type: 'chord', p1: 392, p2: 587, d: 0.22, g: 0.16 },
    { id: 'fx_quack', name: '93 アヒル鳴き声', cat: 'ギャグ', type: 'quack', p1: 540, p2: 280, d: 0.2, g: 0.2 },
    { id: 'fx_boing', name: '94 バネビヨーン', cat: 'ギャグ', type: 'boing', p1: 220, p2: 640, d: 0.32, g: 0.2 },
    { id: 'fx_slide_up', name: '95 スライド笛上昇', cat: 'ギャグ', type: 'sweep', p1: 340, p2: 1480, d: 0.32, g: 0.13, wave: 'sine' },
    { id: 'fx_slide_down', name: '96 スライド笛下降', cat: 'ギャグ', type: 'sweep', p1: 1480, p2: 240, d: 0.32, g: 0.13, wave: 'sine' },
    { id: 'fx_poof', name: '97 ズッコケぷっ', cat: 'ギャグ', type: 'sweep', p1: 180, p2: 72, d: 0.24, g: 0.2, wave: 'sawtooth' },
    { id: 'fx_hiccup', name: '98 しゃっくりヒクッ', cat: 'ギャグ', type: 'sweep', p1: 420, p2: 960, d: 0.08, g: 0.15, wave: 'square' },
    { id: 'fx_ufo', name: '99 UFOピロピロ', cat: 'ギャグ', type: 'vibrato', p1: 720, p2: 980, d: 0.42, g: 0.13, wave: 'sine' },
    { id: 'fx_coin', name: '100 コインチャリーン', cat: 'ギャグ', type: 'sparkle', p1: 988, p2: 1318, d: 0.18, g: 0.16 }
  ];

  const SFX_MAP = new Map(SFX_CATALOG.map((s) => [s.id, s]));

  class AudioEngine {
    constructor() {
      this.ctx = null;
      this.muted = false;
      this.bgmMuted = false;
      this.bgmIndex = 0;
      this.bgmStep = 0;
      this.bgmTimer = null;
      this.masterGain = null;
      this.bgmGain = null;
      this.sfxGain = null;
    }

    unlock() {
      // iOS 17+: hint playback audio session so Web Audio plays reliably
      try {
        if (navigator.audioSession && navigator.audioSession.type !== 'playback') {
          navigator.audioSession.type = 'playback';
        }
      } catch (_) {}

      if (!this.ctx) {
        const AudioCtx = window.AudioContext || window.webkitAudioContext;
        if (!AudioCtx) return;
        this.ctx = new AudioCtx();
        this.masterGain = this.ctx.createGain();
        this.bgmGain = this.ctx.createGain();
        this.sfxGain = this.ctx.createGain();
        this.masterGain.gain.value = this.muted ? 0 : 0.95;
        this.bgmGain.gain.value = this.bgmMuted ? 0 : 0.36;
        this.sfxGain.gain.value = 0.95;
        this.bgmGain.connect(this.masterGain);
        this.sfxGain.connect(this.masterGain);
        this.masterGain.connect(this.ctx.destination);
      }

      if (this.ctx.state === 'suspended' || this.ctx.state === 'interrupted') {
        this.ctx.resume().catch(() => {});
      }

      // Play a 1-sample silent buffer to firmly unlock iOS Safari Web Audio
      if (!this._iosUnlocked) {
        try {
          const buf = this.ctx.createBuffer(1, 1, 22050);
          const src = this.ctx.createBufferSource();
          src.buffer = buf;
          src.connect(this.ctx.destination);
          src.start(0);
          this._iosUnlocked = true;
        } catch (_) {}
      }
    }

    setMuted(m) {
      this.muted = m;
      if (this.masterGain && this.ctx) {
        this.masterGain.gain.setTargetAtTime(m ? 0 : 0.95, this.ctx.currentTime, 0.03);
      }
    }

    setBgmMuted(m) {
      this.bgmMuted = m;
      if (this.bgmGain && this.ctx) {
        this.bgmGain.gain.setTargetAtTime(m ? 0 : 0.36, this.ctx.currentTime, 0.04);
      }
    }

    selectBgm(idx) {
      this.bgmIndex = ((idx % BGM_TRACKS.length) + BGM_TRACKS.length) % BGM_TRACKS.length;
      this.bgmStep = 0;
      if (this.bgmTimer) {
        this.startBgm();
      }
      return BGM_TRACKS[this.bgmIndex];
    }

    startBgm() {
      this.unlock();
      this.stopBgm();
      const track = BGM_TRACKS[this.bgmIndex];
      const stepMs = (60 / track.bpm / 2) * 1000;
      this.bgmTimer = setInterval(() => {
        if (!this.ctx || this.muted || this.bgmMuted || this.ctx.state !== 'running') return;
        const now = this.ctx.currentTime;
        const i = this.bgmStep % track.melody.length;
        const leadNote = track.melody[i];
        const bassNote = track.bass[i];
        const drum = track.drums[i];
        const dur = (stepMs / 1000) * 0.85;

        if (leadNote > 0) {
          this._bgmOsc(MIDI_TO_HZ(leadNote), track.leadType, now, dur, 0.22);
        }
        if (bassNote > 0) {
          this._bgmOsc(MIDI_TO_HZ(bassNote), track.bassType, now, dur * 1.1, 0.24);
        }
        if (drum === 1) {
          this._bgmKick(now);
        } else if (drum === 2) {
          this._bgmHat(now);
        }
        this.bgmStep++;
      }, stepMs);
    }

    stopBgm() {
      if (this.bgmTimer) {
        clearInterval(this.bgmTimer);
        this.bgmTimer = null;
      }
    }

    _bgmOsc(freq, type, start, dur, vol) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, start);
      g.gain.setValueAtTime(vol, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + dur);
      osc.connect(g);
      g.connect(this.bgmGain);
      osc.start(start);
      osc.stop(start + dur + 0.01);
    }

    _bgmKick(start) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(140, start);
      osc.frequency.exponentialRampToValueAtTime(38, start + 0.09);
      g.gain.setValueAtTime(0.32, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.1);
      osc.connect(g);
      g.connect(this.bgmGain);
      osc.start(start);
      osc.stop(start + 0.11);
    }

    _bgmHat(start) {
      const len = Math.floor(this.ctx.sampleRate * 0.045);
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / len);
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'highpass';
      filt.frequency.value = 3800;
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(0.11, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + 0.045);
      src.connect(filt);
      filt.connect(g);
      g.connect(this.bgmGain);
      src.start(start);
    }

    play(id) {
      this.unlock();
      if (this.muted || !this.ctx) return;
      const s = SFX_MAP.get(id);
      if (!s) return;
      const now = this.ctx.currentTime;
      const out = this.sfxGain;

      switch (s.type) {
        case 'sweep':
          this._osc(s.wave || 'triangle', s.p1, s.p2, now, s.d, s.g, out);
          break;
        case 'cannon':
          this._osc('sawtooth', s.p1, s.p2, now, s.d, s.g, out);
          this._noise(s.d * 0.9, 950, 120, now, s.g * 0.9, out);
          break;
        case 'boom':
          this._realExplosion(now, s.d, s.g, s.nf || 600, s.p1, s.p2, out);
          break;
        case 'noise':
          this._noise(s.d, s.p1, s.p2, now, s.g, out);
          break;
        case 'rocket':
          this._osc('sawtooth', s.p1, s.p2, now, s.d, s.g * 0.7, out);
          this._noise(s.d, 1800, 320, now, s.g * 0.9, out);
          break;
        case 'boing': {
          const osc = this.ctx.createOscillator();
          const lfo = this.ctx.createOscillator();
          const lg = this.ctx.createGain();
          const g = this.ctx.createGain();
          osc.type = 'sine';
          osc.frequency.setValueAtTime(s.p1, now);
          osc.frequency.exponentialRampToValueAtTime(s.p2, now + s.d * 0.4);
          osc.frequency.exponentialRampToValueAtTime(s.p1 * 1.15, now + s.d);
          lfo.frequency.value = 18;
          lg.gain.value = 65;
          lfo.connect(lg);
          lg.connect(osc.frequency);
          g.gain.setValueAtTime(s.g, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + s.d);
          osc.connect(g);
          g.connect(out);
          lfo.start(now); osc.start(now);
          lfo.stop(now + s.d); osc.stop(now + s.d);
          break;
        }
        case 'quack': {
          const osc = this.ctx.createOscillator();
          const filt = this.ctx.createBiquadFilter();
          const g = this.ctx.createGain();
          osc.type = 'sawtooth';
          osc.frequency.setValueAtTime(s.p1, now);
          osc.frequency.exponentialRampToValueAtTime(s.p2, now + s.d);
          filt.type = 'bandpass';
          filt.frequency.setValueAtTime(980, now);
          filt.frequency.exponentialRampToValueAtTime(520, now + s.d);
          filt.Q.value = 4.2;
          g.gain.setValueAtTime(s.g, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + s.d);
          osc.connect(filt); filt.connect(g); g.connect(out);
          osc.start(now); osc.stop(now + s.d);
          break;
        }
        case 'vibrato': {
          const osc = this.ctx.createOscillator();
          const lfo = this.ctx.createOscillator();
          const lg = this.ctx.createGain();
          const g = this.ctx.createGain();
          osc.type = s.wave || 'sawtooth';
          osc.frequency.setValueAtTime(s.p1, now);
          osc.frequency.exponentialRampToValueAtTime(Math.max(40, s.p2), now + s.d);
          lfo.frequency.value = 26;
          lg.gain.value = 48;
          lfo.connect(lg); lg.connect(osc.frequency);
          g.gain.setValueAtTime(s.g, now);
          g.gain.exponentialRampToValueAtTime(0.001, now + s.d);
          osc.connect(g); g.connect(out);
          lfo.start(now); osc.start(now);
          lfo.stop(now + s.d); osc.stop(now + s.d);
          break;
        }
        case 'clang':
          this._osc('square', s.p1, s.p2, now, s.d, s.g * 0.7, out);
          this._osc('sine', s.p1 * 1.41, s.p2 * 1.1, now, s.d * 1.2, s.g * 0.8, out);
          break;
        case 'chord':
          this._osc('triangle', s.p1, s.p1, now, s.d, s.g * 0.8, out);
          this._osc('triangle', s.p2, s.p2, now + 0.04, s.d, s.g * 0.8, out);
          break;
        case 'sparkle':
          [0, 0.055, 0.11, 0.165].forEach((off, idx) => {
            const f = s.p1 + ((s.p2 - s.p1) * idx) / 3;
            this._osc('sine', f, f * 1.02, now + off, s.d * 0.65, s.g * 0.75, out);
          });
          break;
        case 'fanfare':
          [1, 1.25, 1.5, 2].forEach((m, idx) => {
            this._osc('triangle', s.p1 * m, s.p1 * m, now + idx * 0.09, s.d * 0.55, s.g * 0.75, out);
          });
          break;
        case 'sad':
          [1, 0.94, 0.88, 0.75].forEach((m, idx) => {
            this._osc('sawtooth', s.p1 * m, s.p1 * m * 0.96, now + idx * 0.16, 0.22, s.g * 0.55, out);
          });
          break;
        case 'roll':
          for (let i = 0; i < 8; i++) {
            this._noise(0.045, 700, 180, now + i * 0.05, s.g, out);
          }
          break;
      }
    }

    _osc(type, f1, f2, start, dur, vol, dest) {
      const osc = this.ctx.createOscillator();
      const g = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(Math.max(20, f1), start);
      if (f2 !== f1) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, f2), start + dur);
      }
      g.gain.setValueAtTime(vol, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + dur);
      osc.connect(g);
      g.connect(dest);
      osc.start(start);
      osc.stop(start + dur + 0.01);
    }

    _makeDistortion(amount = 28) {
      const k = amount;
      const samples = 256;
      const curve = new Float32Array(samples);
      for (let i = 0; i < samples; i++) {
        const x = (i * 2) / samples - 1;
        curve[i] = ((3 + k) * x * 20 * (Math.PI / 180)) / (Math.PI + k * Math.abs(x));
      }
      return curve;
    }

    _realExplosion(start, dur, vol, cutFreq, p1, p2, dest) {
      const sr = this.ctx.sampleRate;
      const isHeavy = dur >= 0.45;
      const tailDur = Math.max(0.42, dur * 1.45);

      // Master bus with gentle soft-clip saturation for movie-like punch
      const shaper = this.ctx.createWaveShaper();
      shaper.curve = this._makeDistortion(isHeavy ? 42 : 24);
      shaper.oversample = '2x';
      const bus = this.ctx.createGain();
      bus.gain.setValueAtTime(1.0, start);
      bus.connect(shaper);
      shaper.connect(dest);

      // 1. Sharp impact crack (high-mid transient, cuts through iPhone speakers!)
      const crackLen = Math.floor(sr * 0.085);
      const crackBuf = this.ctx.createBuffer(1, crackLen, sr);
      const cd = crackBuf.getChannelData(0);
      for (let i = 0; i < crackLen; i++) {
        cd[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / crackLen, 2.6);
      }
      const crackSrc = this.ctx.createBufferSource();
      crackSrc.buffer = crackBuf;
      const crackFilt = this.ctx.createBiquadFilter();
      crackFilt.type = 'bandpass';
      crackFilt.frequency.setValueAtTime(isHeavy ? 1450 : 1850, start);
      crackFilt.Q.value = 0.85;
      const crackGain = this.ctx.createGain();
      crackGain.gain.setValueAtTime(vol * 1.55, start);
      crackGain.gain.exponentialRampToValueAtTime(0.001, start + 0.085);
      crackSrc.connect(crackFilt);
      crackFilt.connect(crackGain);
      crackGain.connect(bus);
      crackSrc.start(start);

      // 2. Deep sub-bass body thump (chest punch)
      const sub = this.ctx.createOscillator();
      const subGain = this.ctx.createGain();
      sub.type = 'sine';
      sub.frequency.setValueAtTime(Math.max(85, p1), start);
      sub.frequency.exponentialRampToValueAtTime(Math.max(20, p2 * 0.8), start + dur * 0.65);
      subGain.gain.setValueAtTime(vol * 1.25, start);
      subGain.gain.exponentialRampToValueAtTime(0.001, start + dur * 0.78);
      sub.connect(subGain);
      subGain.connect(bus);
      sub.start(start);
      sub.stop(start + dur * 0.82);

      // 3. Layered brown/pink roaring noise tail
      const roarLen = Math.floor(sr * tailDur);
      const roarBuf = this.ctx.createBuffer(1, roarLen, sr);
      const rd = roarBuf.getChannelData(0);
      let lastOut = 0;
      for (let i = 0; i < roarLen; i++) {
        const white = Math.random() * 2 - 1;
        // Blend brown rumble + white crackle
        lastOut = (lastOut + 0.06 * white) / 1.06;
        const env = Math.pow(1 - i / roarLen, 1.55);
        rd[i] = (lastOut * 2.9 + white * 0.48) * env;
      }
      const roarSrc = this.ctx.createBufferSource();
      roarSrc.buffer = roarBuf;
      const lp = this.ctx.createBiquadFilter();
      lp.type = 'lowpass';
      lp.frequency.setValueAtTime(Math.max(950, cutFreq * 2.4), start);
      lp.frequency.exponentialRampToValueAtTime(160, start + tailDur * 0.65);
      lp.frequency.exponentialRampToValueAtTime(65, start + tailDur);
      lp.Q.value = 1.6;
      const roarGain = this.ctx.createGain();
      roarGain.gain.setValueAtTime(vol * 1.4, start);
      roarGain.gain.exponentialRampToValueAtTime(0.001, start + tailDur);
      roarSrc.connect(lp);
      lp.connect(roarGain);
      roarGain.connect(bus);
      roarSrc.start(start);

      // 4. Secondary debris / rock crackle pops
      const pops = isHeavy ? 6 : 3;
      for (let i = 0; i < pops; i++) {
        const t = start + 0.08 + Math.random() * (tailDur * 0.55);
        const pd = 0.04 + Math.random() * 0.05;
        this._noise(pd, 900 + Math.random() * 1400, 180, t, vol * (0.28 + Math.random() * 0.25), dest);
      }

      // 5. Distant low rumble aftershock for big/mega explosions
      if (isHeavy) {
        const aft = this.ctx.createBufferSource();
        aft.buffer = roarBuf;
        const alp = this.ctx.createBiquadFilter();
        alp.type = 'lowpass';
        alp.frequency.setValueAtTime(220, start + 0.14);
        alp.frequency.exponentialRampToValueAtTime(55, start + tailDur + 0.25);
        const ag = this.ctx.createGain();
        ag.gain.setValueAtTime(0.001, start);
        ag.gain.setValueAtTime(vol * 0.9, start + 0.14);
        ag.gain.exponentialRampToValueAtTime(0.001, start + tailDur + 0.25);
        aft.connect(alp);
        alp.connect(ag);
        ag.connect(dest);
        aft.start(start + 0.12);
      }
    }

    _noise(dur, fStart, fEnd, start, vol, dest) {
      const len = Math.max(1, Math.floor(this.ctx.sampleRate * dur));
      const buf = this.ctx.createBuffer(1, len, this.ctx.sampleRate);
      const d = buf.getChannelData(0);
      for (let i = 0; i < len; i++) {
        d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 1.35);
      }
      const src = this.ctx.createBufferSource();
      src.buffer = buf;
      const filt = this.ctx.createBiquadFilter();
      filt.type = 'lowpass';
      filt.frequency.setValueAtTime(Math.max(40, fStart), start);
      filt.frequency.exponentialRampToValueAtTime(Math.max(40, fEnd), start + dur);
      const g = this.ctx.createGain();
      g.gain.setValueAtTime(vol, start);
      g.gain.exponentialRampToValueAtTime(0.001, start + dur);
      src.connect(filt);
      filt.connect(g);
      g.connect(dest);
      src.start(start);
    }
  }

  const engine = new AudioEngine();

  // Eagerly unlock Web Audio on the very first user gesture (essential for iPhone Safari)
  const unlockOnce = () => {
    engine.unlock();
    if (engine.ctx && engine.ctx.state === 'running') {
      ['touchstart', 'touchend', 'pointerdown', 'click'].forEach((ev) => {
        document.removeEventListener(ev, unlockOnce, true);
      });
    }
  };
  ['touchstart', 'touchend', 'pointerdown', 'click'].forEach((ev) => {
    document.addEventListener(ev, unlockOnce, { capture: true, passive: true });
  });

  window.PotrisAudio = {
    engine,
    BGM_TRACKS,
    SFX_CATALOG
  };
})();
