(function (root) {
  'use strict';

  var WORLD_W = 4000;
  var WORLD_H = 2700;
  var PLAYER_RADIUS = 18;

  var ROOMS = [
    {
      id: 'upper_engine',
      name: 'アッパーエンジン',
      kana: 'うえのエンジン',
      rect: { x: 320, y: 160, w: 560, h: 480 },
      floorColor: '#2d3748',
      accentColor: '#f59e0b',
      center: { x: 600, y: 400 }
    },
    {
      id: 'medbay',
      name: '医務室',
      kana: 'いむしつ',
      rect: { x: 1120, y: 600, w: 500, h: 380 },
      floorColor: '#23424c',
      accentColor: '#34d399',
      center: { x: 1370, y: 790 }
    },
    {
      id: 'cafeteria',
      name: 'カフェテリア',
      kana: 'しょくどう',
      rect: { x: 1840, y: 120, w: 760, h: 600 },
      floorColor: '#334155',
      accentColor: '#60a5fa',
      center: { x: 2220, y: 420 }
    },
    {
      id: 'weapons',
      name: '武器庫',
      kana: 'ぶきこ',
      rect: { x: 2880, y: 160, w: 560, h: 480 },
      floorColor: '#2c3645',
      accentColor: '#f87171',
      center: { x: 3160, y: 400 }
    },
    {
      id: 'reactor',
      name: 'リアクター',
      kana: 'リアクター',
      rect: { x: 40, y: 1000, w: 400, h: 600 },
      floorColor: '#2b2d42',
      accentColor: '#a78bfa',
      center: { x: 240, y: 1300 }
    },
    {
      id: 'security',
      name: 'セキュリティ',
      kana: 'かんししつ',
      rect: { x: 760, y: 1040, w: 420, h: 480 },
      floorColor: '#293548',
      accentColor: '#38bdf8',
      center: { x: 970, y: 1280 }
    },
    {
      id: 'electrical',
      name: '電気室',
      kana: 'でんきしつ',
      rect: { x: 1280, y: 1160, w: 440, h: 480 },
      floorColor: '#312e2b',
      accentColor: '#facc15',
      center: { x: 1500, y: 1400 }
    },
    {
      id: 'admin',
      name: 'アドミン',
      kana: 'かんりしつ',
      rect: { x: 2300, y: 1240, w: 460, h: 420 },
      floorColor: '#263a35',
      accentColor: '#4ade80',
      center: { x: 2530, y: 1450 }
    },
    {
      id: 'o2',
      name: 'O2',
      kana: 'さんそしつ',
      rect: { x: 2560, y: 780, w: 420, h: 360 },
      floorColor: '#213a4a',
      accentColor: '#2dd4bf',
      center: { x: 2770, y: 960 }
    },
    {
      id: 'navigation',
      name: 'ナビゲーション',
      kana: 'そうじゅうしつ',
      rect: { x: 3460, y: 1000, w: 420, h: 560 },
      floorColor: '#25324a',
      accentColor: '#818cf8',
      center: { x: 3670, y: 1280 }
    },
    {
      id: 'storage',
      name: 'ストレージ',
      kana: 'そうこ',
      rect: { x: 1720, y: 1800, w: 720, h: 680 },
      floorColor: '#36322f',
      accentColor: '#fb923c',
      center: { x: 2080, y: 2140 }
    },
    {
      id: 'shields',
      name: 'シールド',
      kana: 'シールド',
      rect: { x: 2880, y: 1840, w: 560, h: 520 },
      floorColor: '#2a344a',
      accentColor: '#fbbf24',
      center: { x: 3160, y: 2100 }
    }
  ];

  var ROOM_MAP = {};
  for (var r = 0; r < ROOMS.length; r++) {
    ROOM_MAP[ROOMS[r].id] = ROOMS[r];
  }

  // Uniform 160px wide hallways with >=60px overlap at every room & T-junction
  var CORRIDORS = [
    { id: 'c_ue_cafe_w', x: 820, y: 320, w: 940, h: 160, doorRoomId: null },
    { id: 'c_cafe_w_door', x: 1660, y: 320, w: 280, h: 160, doorRoomId: 'cafeteria' },
    { id: 'c_medbay_ent', x: 1290, y: 400, w: 160, h: 280, doorRoomId: 'medbay' },
    { id: 'c_cafe_weapons', x: 2520, y: 320, w: 440, h: 160, doorRoomId: 'cafeteria' },

    { id: 'c_west_spine', x: 475, y: 560, w: 160, h: 1550, doorRoomId: null },
    { id: 'c_reactor_ent', x: 360, y: 1220, w: 200, h: 160, doorRoomId: 'reactor' },
    { id: 'c_sec_ent', x: 555, y: 1200, w: 285, h: 160, doorRoomId: 'security' },

    { id: 'c_south_west', x: 475, y: 1950, w: 1325, h: 160, doorRoomId: null },
    { id: 'c_elec_ent', x: 1420, y: 1560, w: 160, h: 470, doorRoomId: 'electrical' },

    { id: 'c_cafe_south', x: 2010, y: 640, w: 160, h: 240, doorRoomId: 'cafeteria' },
    { id: 'c_center_mid', x: 2010, y: 800, w: 160, h: 940, doorRoomId: null },
    { id: 'c_storage_north', x: 2010, y: 1660, w: 160, h: 220, doorRoomId: 'storage' },
    { id: 'c_admin_ent', x: 2090, y: 1370, w: 290, h: 160, doorRoomId: 'admin' },

    { id: 'c_east_spine', x: 3084, y: 560, w: 160, h: 1360, doorRoomId: null },
    { id: 'c_o2_ent', x: 2900, y: 880, w: 264, h: 160, doorRoomId: null },
    { id: 'c_nav_ent', x: 3164, y: 1200, w: 376, h: 160, doorRoomId: null },
    { id: 'c_storage_shields', x: 2360, y: 2030, w: 600, h: 160, doorRoomId: 'storage' }
  ];

  var EMERGENCY_BUTTON = { x: 2220, y: 420, roomId: 'cafeteria', radius: 76 };

  var SECURITY_CAM_CONSOLE = { x: 970, y: 1200, roomId: 'security', radius: 64 };
  var ADMIN_CONSOLE = { x: 2530, y: 1450, roomId: 'admin', radius: 68 };

  var CAMERAS = [
    { id: 'cam_west', name: 'にし ろうか', x: 555, y: 920 },
    { id: 'cam_center', name: 'ちゅうおう ろうか', x: 2090, y: 1080 },
    { id: 'cam_cafe', name: 'しょくどう まえ', x: 1700, y: 400 },
    { id: 'cam_east', name: 'ひがし ろうか', x: 3164, y: 1040 }
  ];

  // 3 loop systems of vents
  var VENTS = [
    { id: 'v_med', group: 'A', roomId: 'medbay', x: 1510, y: 690, targets: ['v_elec', 'v_sec'] },
    { id: 'v_elec', group: 'A', roomId: 'electrical', x: 1360, y: 1260, targets: ['v_sec', 'v_med'] },
    { id: 'v_sec', group: 'A', roomId: 'security', x: 850, y: 1410, targets: ['v_med', 'v_elec'] },

    { id: 'v_cafe', group: 'B', roomId: 'cafeteria', x: 2490, y: 590, targets: ['v_admin', 'v_weap'] },
    { id: 'v_admin', group: 'B', roomId: 'admin', x: 2660, y: 1570, targets: ['v_weap', 'v_cafe'] },
    { id: 'v_weap', group: 'B', roomId: 'weapons', x: 3330, y: 530, targets: ['v_cafe', 'v_admin'] },

    { id: 'v_ue', group: 'C', roomId: 'upper_engine', x: 420, y: 270, targets: ['v_reac', 'v_nav'] },
    { id: 'v_reac', group: 'C', roomId: 'reactor', x: 140, y: 1110, targets: ['v_nav', 'v_ue'] },
    { id: 'v_nav', group: 'C', roomId: 'navigation', x: 3770, y: 1110, targets: ['v_ue', 'v_reac'] }
  ];

  var VENT_MAP = {};
  for (var v = 0; v < VENTS.length; v++) {
    VENT_MAP[VENTS[v].id] = VENTS[v];
  }

  var TASK_SPOTS = [
    { id: 'spot_wiring_elec', taskId: 'wiring', roomId: 'electrical', x: 1610, y: 1270 },
    { id: 'spot_wiring_admin', taskId: 'wiring', roomId: 'admin', x: 2390, y: 1310 },
    { id: 'spot_wiring_nav', taskId: 'wiring', roomId: 'navigation', x: 3750, y: 1440 },
    { id: 'spot_wiring_storage', taskId: 'wiring', roomId: 'storage', x: 1840, y: 1920 },

    { id: 'spot_medscan', taskId: 'medscan', roomId: 'medbay', x: 1290, y: 840 },
    { id: 'spot_asteroids', taskId: 'asteroids', roomId: 'weapons', x: 3160, y: 290 },
    { id: 'spot_card', taskId: 'card_swipe', roomId: 'admin', x: 2640, y: 1350 },

    { id: 'spot_trash_cafe', taskId: 'trash', roomId: 'cafeteria', x: 2480, y: 240 },
    { id: 'spot_trash_o2', taskId: 'trash', roomId: 'o2', x: 2670, y: 860 },
    { id: 'spot_trash_storage', taskId: 'trash', roomId: 'storage', x: 2280, y: 2330 },

    { id: 'spot_fuel_ue', taskId: 'fuel', roomId: 'upper_engine', x: 450, y: 510 },
    { id: 'spot_fuel_shields', taskId: 'fuel', roomId: 'shields', x: 3290, y: 2220 },

    { id: 'spot_numbers_reac', taskId: 'numbers', roomId: 'reactor', x: 160, y: 1450 },
    { id: 'spot_numbers_sec', taskId: 'numbers', roomId: 'security', x: 1070, y: 1410 },

    { id: 'spot_leaves_o2', taskId: 'leaves', roomId: 'o2', x: 2850, y: 1050 }
  ];

  var SABOTAGE_FIX_SPOTS = [
    { sabotageId: 'lights', roomId: 'electrical', x: 1500, y: 1540, label: 'でんきを なおす' },
    { sabotageId: 'reactor', roomId: 'reactor', x: 160, y: 1290, label: 'リアクターをとめる' },
    { sabotageId: 'o2', roomId: 'o2', x: 2770, y: 950, label: 'さんそを なおす' }
  ];

  // Waypoint graph connecting every room and corridor intersection
  var WAYPOINTS = [
    { id: 'w_ue', x: 600, y: 400, roomId: 'upper_engine' },
    { id: 'w_ue_cor', x: 555, y: 490, roomId: null },
    { id: 'w_top_w', x: 1370, y: 400, roomId: null },
    { id: 'w_med', x: 1370, y: 790, roomId: 'medbay' },
    { id: 'w_cafe_w', x: 1920, y: 400, roomId: 'cafeteria' },
    { id: 'w_cafe', x: 2220, y: 420, roomId: 'cafeteria' },
    { id: 'w_cafe_s', x: 2090, y: 660, roomId: 'cafeteria' },
    { id: 'w_weap', x: 3160, y: 400, roomId: 'weapons' },

    { id: 'w_west_reac', x: 555, y: 1300, roomId: null },
    { id: 'w_reac', x: 240, y: 1300, roomId: 'reactor' },
    { id: 'w_sec', x: 970, y: 1280, roomId: 'security' },
    { id: 'w_west_bot', x: 555, y: 2030, roomId: null },
    { id: 'w_sw_elec', x: 1500, y: 2030, roomId: null },
    { id: 'w_elec', x: 1500, y: 1400, roomId: 'electrical' },

    { id: 'w_mid', x: 2090, y: 1450, roomId: null },
    { id: 'w_admin', x: 2530, y: 1450, roomId: 'admin' },
    { id: 'w_stor', x: 2090, y: 2080, roomId: 'storage' },

    { id: 'w_east_o2', x: 3164, y: 960, roomId: null },
    { id: 'w_o2', x: 2770, y: 960, roomId: 'o2' },
    { id: 'w_east_nav', x: 3164, y: 1280, roomId: null },
    { id: 'w_nav', x: 3670, y: 1280, roomId: 'navigation' },
    { id: 'w_shld', x: 3160, y: 2100, roomId: 'shields' }
  ];

  var WAYPOINT_EDGES = [
    ['w_ue', 'w_ue_cor'],
    ['w_ue', 'w_top_w'],
    ['w_top_w', 'w_med'],
    ['w_top_w', 'w_cafe_w'],
    ['w_cafe_w', 'w_cafe'],
    ['w_cafe', 'w_cafe_s'],
    ['w_cafe', 'w_weap'],

    ['w_ue_cor', 'w_west_reac'],
    ['w_west_reac', 'w_reac'],
    ['w_west_reac', 'w_sec'],
    ['w_west_reac', 'w_west_bot'],
    ['w_west_bot', 'w_sw_elec'],
    ['w_sw_elec', 'w_elec'],
    ['w_sw_elec', 'w_stor'],

    ['w_cafe_s', 'w_mid'],
    ['w_mid', 'w_admin'],
    ['w_mid', 'w_stor'],

    ['w_weap', 'w_east_o2'],
    ['w_east_o2', 'w_o2'],
    ['w_east_o2', 'w_east_nav'],
    ['w_east_nav', 'w_nav'],
    ['w_east_nav', 'w_shld'],
    ['w_stor', 'w_shld']
  ];

  var WP_MAP = {};
  var WP_ADJ = {};
  for (var w = 0; w < WAYPOINTS.length; w++) {
    WP_MAP[WAYPOINTS[w].id] = WAYPOINTS[w];
    WP_ADJ[WAYPOINTS[w].id] = [];
  }
  for (var e = 0; e < WAYPOINT_EDGES.length; e++) {
    var a = WAYPOINT_EDGES[e][0];
    var b = WAYPOINT_EDGES[e][1];
    var wa = WP_MAP[a];
    var wb = WP_MAP[b];
    var dist = Math.hypot(wa.x - wb.x, wa.y - wb.y);
    WP_ADJ[a].push({ id: b, dist: dist });
    WP_ADJ[b].push({ id: a, dist: dist });
  }

  function pointInRect(x, y, rect, pad) {
    var p = pad || 0;
    return (
      x >= rect.x + p &&
      x <= rect.x + rect.w - p &&
      y >= rect.y + p &&
      y <= rect.y + rect.h - p
    );
  }

  function isDoorClosed(doorRoomId, closedDoors) {
    if (!doorRoomId || !closedDoors) return false;
    return !!closedDoors[doorRoomId];
  }

  function isWalkable(x, y, closedDoors, isGhost) {
    if (x < 30 || x > WORLD_W - 30 || y < 30 || y > WORLD_H - 30) return false;
    if (isGhost) return true;
    var pad = 12;
    for (var i = 0; i < ROOMS.length; i++) {
      if (pointInRect(x, y, ROOMS[i].rect, pad)) return true;
    }
    for (var j = 0; j < CORRIDORS.length; j++) {
      var c = CORRIDORS[j];
      if (isDoorClosed(c.doorRoomId, closedDoors)) continue;
      if (pointInRect(x, y, c, pad)) return true;
    }
    return false;
  }

  function moveWithSlide(x, y, dx, dy, closedDoors, isGhost) {
    var nx = x + dx;
    var ny = y + dy;
    if (isWalkable(nx, ny, closedDoors, isGhost)) {
      return { x: nx, y: ny };
    }
    if (isWalkable(nx, y, closedDoors, isGhost)) {
      return { x: nx, y: y };
    }
    if (isWalkable(x, ny, closedDoors, isGhost)) {
      return { x: x, y: ny };
    }
    return { x: x, y: y };
  }

  function getRoomAt(x, y) {
    for (var i = 0; i < ROOMS.length; i++) {
      if (pointInRect(x, y, ROOMS[i].rect, 0)) {
        return ROOMS[i].id;
      }
    }
    return 'corridor';
  }

  function getNearestRoomId(x, y) {
    var direct = getRoomAt(x, y);
    if (direct !== 'corridor') return direct;
    var bestId = 'cafeteria';
    var bestDist = Infinity;
    for (var i = 0; i < ROOMS.length; i++) {
      var d = Math.hypot(x - ROOMS[i].center.x, y - ROOMS[i].center.y);
      if (d < bestDist) {
        bestDist = d;
        bestId = ROOMS[i].id;
      }
    }
    return bestId;
  }

  function getRoomName(roomId, easyMode) {
    if (roomId === 'corridor') return easyMode ? 'ろうか' : '廊下';
    var r = ROOM_MAP[roomId];
    if (!r) return easyMode ? 'うちゅうせん' : '宇宙船内';
    return easyMode ? r.kana : r.name;
  }

  function describeLocation(x, y, easyMode) {
    var direct = getRoomAt(x, y);
    if (direct !== 'corridor') {
      return getRoomName(direct, easyMode);
    }
    var cid = null;
    for (var i = 0; i < CORRIDORS.length; i++) {
      if (pointInRect(x, y, CORRIDORS[i], 0)) {
        cid = CORRIDORS[i].id;
        break;
      }
    }
    if (cid === 'c_ue_cafe_w' || cid === 'c_cafe_w_door') {
      return easyMode ? 'うえのエンジンと しょくどう の ろうか' : 'アッパーエンジンとカフェテリアの間の通路';
    }
    if (cid === 'c_medbay_ent') {
      return easyMode ? 'いむしつ まえの ろうか' : '医務室まえの通路';
    }
    if (cid === 'c_cafe_weapons') {
      return easyMode ? 'しょくどうと ぶきこ の ろうか' : 'カフェテリアと武器庫の間の通路';
    }
    if (cid === 'c_reactor_ent') {
      return easyMode ? 'リアクター まえの ろうか' : 'リアクターまえの通路';
    }
    if (cid === 'c_sec_ent') {
      return easyMode ? 'かんししつ まえの ろうか' : 'セキュリティまえの通路';
    }
    if (cid === 'c_west_spine') {
      if (y < 1050) return easyMode ? 'うえのエンジンと リアクター の ろうか' : 'アッパーエンジンとリアクターの間の通路';
      if (y <= 1550) return easyMode ? 'リアクターと かんししつ の ろうか' : 'リアクターとセキュリティの間の通路';
      return easyMode ? 'リアクター した の ろうか' : 'リアクター南側の通路';
    }
    if (cid === 'c_south_west') {
      if (x < 1250) return easyMode ? 'リアクターと でんきしつ の ろうか' : 'リアクターと電気室の間の南通路';
      return easyMode ? 'でんきしつと そうこ の ろうか' : '電気室とストレージの間の通路';
    }
    if (cid === 'c_elec_ent') {
      return easyMode ? 'でんきしつ まえの ろうか' : '電気室まえの通路';
    }
    if (cid === 'c_cafe_south') {
      return easyMode ? 'しょくどう した の ろうか' : 'カフェテリア南の通路';
    }
    if (cid === 'c_center_mid') {
      if (y < 1200) return easyMode ? 'しょくどうと かんりしつ の ろうか' : 'カフェテリアとアドミンの間の中央通路';
      return easyMode ? 'かんりしつと そうこ の ろうか' : 'アドミンとストレージの間の中央通路';
    }
    if (cid === 'c_storage_north') {
      return easyMode ? 'そうこ うえ の ろうか' : 'ストレージ北の通路';
    }
    if (cid === 'c_admin_ent') {
      return easyMode ? 'かんりしつ まえの ろうか' : 'アドミンまえの通路';
    }
    if (cid === 'c_o2_ent') {
      return easyMode ? 'さんそしつ まえの ろうか' : 'O2まえの通路';
    }
    if (cid === 'c_nav_ent') {
      return easyMode ? 'そうじゅうしつ まえの ろうか' : 'ナビゲーションまえの通路';
    }
    if (cid === 'c_east_spine') {
      if (y < 960) return easyMode ? 'ぶきこと さんそしつ の ろうか' : '武器庫とO2の間の東通路';
      if (y <= 1450) return easyMode ? 'さんそしつと そうじゅうしつ の ろうか' : 'O2とナビゲーションの間の東通路';
      return easyMode ? 'そうじゅうしつと シールド の ろうか' : 'ナビゲーションとシールドの間の東通路';
    }
    if (cid === 'c_storage_shields') {
      return easyMode ? 'そうこと シールド の ろうか' : 'ストレージとシールドの間の通路';
    }
    var near = getRoomName(getNearestRoomId(x, y), easyMode);
    return easyMode ? (near + ' ちかくの ろうか') : (near + '近くの通路');
  }

  function isSegmentWalkable(x1, y1, x2, y2, closedDoors) {
    var len = Math.hypot(x2 - x1, y2 - y1);
    var steps = Math.max(1, Math.ceil(len / 14));
    for (var s = 0; s <= steps; s++) {
      var t = s / steps;
      if (!isWalkable(x1 + (x2 - x1) * t, y1 + (y2 - y1) * t, closedDoors, false)) {
        return false;
      }
    }
    return true;
  }

  function nearestWaypoint(x, y, closedDoors) {
    var best = null;
    var bestD = Infinity;
    var i, d;

    // Pass 1: closest directly reachable waypoint (no wall in between)
    for (i = 0; i < WAYPOINTS.length; i++) {
      d = Math.hypot(x - WAYPOINTS[i].x, y - WAYPOINTS[i].y);
      if (d < bestD && isSegmentWalkable(x, y, WAYPOINTS[i].x, WAYPOINTS[i].y, closedDoors)) {
        bestD = d;
        best = WAYPOINTS[i];
      }
    }
    if (best) return best;

    // Pass 2: retry ignoring closed doors if all nearby exits are sealed
    if (closedDoors) {
      bestD = Infinity;
      for (i = 0; i < WAYPOINTS.length; i++) {
        d = Math.hypot(x - WAYPOINTS[i].x, y - WAYPOINTS[i].y);
        if (d < bestD && isSegmentWalkable(x, y, WAYPOINTS[i].x, WAYPOINTS[i].y, null)) {
          bestD = d;
          best = WAYPOINTS[i];
        }
      }
      if (best) return best;
    }

    // Pass 3: prefer a waypoint belonging to the current room before Euclidean fallback
    var curRoom = getRoomAt(x, y);
    if (curRoom !== 'corridor') {
      bestD = Infinity;
      for (i = 0; i < WAYPOINTS.length; i++) {
        if (WAYPOINTS[i].roomId === curRoom) {
          d = Math.hypot(x - WAYPOINTS[i].x, y - WAYPOINTS[i].y);
          if (d < bestD) {
            bestD = d;
            best = WAYPOINTS[i];
          }
        }
      }
      if (best) return best;
    }

    best = WAYPOINTS[0];
    bestD = Infinity;
    for (i = 0; i < WAYPOINTS.length; i++) {
      d = Math.hypot(x - WAYPOINTS[i].x, y - WAYPOINTS[i].y);
      if (d < bestD) {
        bestD = d;
        best = WAYPOINTS[i];
      }
    }
    return best;
  }

  function findPath(x1, y1, x2, y2, closedDoors) {
    if (isSegmentWalkable(x1, y1, x2, y2, closedDoors)) {
      return [{ x: x2, y: y2 }];
    }
    var startWp = nearestWaypoint(x1, y1, closedDoors);
    var endWp = nearestWaypoint(x2, y2, null);
    if (startWp.id === endWp.id) {
      return [{ x: startWp.x, y: startWp.y }, { x: x2, y: y2 }];
    }

    // Dijkstra across 22 waypoints
    var dist = {};
    var prev = {};
    var visited = {};
    var i;
    for (i = 0; i < WAYPOINTS.length; i++) {
      dist[WAYPOINTS[i].id] = Infinity;
    }
    dist[startWp.id] = 0;

    for (var step = 0; step < WAYPOINTS.length; step++) {
      var u = null;
      var best = Infinity;
      for (i = 0; i < WAYPOINTS.length; i++) {
        var wid = WAYPOINTS[i].id;
        if (!visited[wid] && dist[wid] < best) {
          best = dist[wid];
          u = wid;
        }
      }
      if (!u || u === endWp.id) break;
      visited[u] = true;

      var edges = WP_ADJ[u];
      for (var k = 0; k < edges.length; k++) {
        var nb = edges[k];
        var nextWp = WP_MAP[nb.id];
        // Penalize closed door rooms slightly so CPU waits or detours if possible
        var penalty = (closedDoors && nextWp.roomId && closedDoors[nextWp.roomId]) ? 2400 : 0;
        var alt = dist[u] + nb.dist + penalty;
        if (alt < dist[nb.id]) {
          dist[nb.id] = alt;
          prev[nb.id] = u;
        }
      }
    }

    var chain = [];
    var cur = endWp.id;
    while (cur) {
      chain.unshift({ x: WP_MAP[cur].x, y: WP_MAP[cur].y });
      if (cur === startWp.id) break;
      cur = prev[cur];
    }
    chain.push({ x: x2, y: y2 });
    return chain;
  }

  function getCafeteriaSpawn(index, total) {
    var t = Math.max(1, total || 1);
    var angle = (index / t) * Math.PI * 2 - Math.PI / 2;
    var rad = t <= 12 ? 115 : Math.min(210, 115 + (t - 12) * 8);
    return {
      x: Math.round(EMERGENCY_BUTTON.x + Math.cos(angle) * rad),
      y: Math.round(EMERGENCY_BUTTON.y + Math.sin(angle) * rad)
    };
  }

  var api = {
    WORLD_W: WORLD_W,
    WORLD_H: WORLD_H,
    PLAYER_RADIUS: PLAYER_RADIUS,
    ROOMS: ROOMS,
    ROOM_MAP: ROOM_MAP,
    CORRIDORS: CORRIDORS,
    EMERGENCY_BUTTON: EMERGENCY_BUTTON,
    SECURITY_CAM_CONSOLE: SECURITY_CAM_CONSOLE,
    ADMIN_CONSOLE: ADMIN_CONSOLE,
    CAMERAS: CAMERAS,
    VENTS: VENTS,
    VENT_MAP: VENT_MAP,
    TASK_SPOTS: TASK_SPOTS,
    SABOTAGE_FIX_SPOTS: SABOTAGE_FIX_SPOTS,
    WAYPOINTS: WAYPOINTS,
    WAYPOINT_EDGES: WAYPOINT_EDGES,
    WP_MAP: WP_MAP,
    isSegmentWalkable: isSegmentWalkable,
    isWalkable: isWalkable,
    moveWithSlide: moveWithSlide,
    getRoomAt: getRoomAt,
    getNearestRoomId: getNearestRoomId,
    getRoomName: getRoomName,
    describeLocation: describeLocation,
    findPath: findPath,
    getCafeteriaSpawn: getCafeteriaSpawn
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.PBAmongMap = api;
})(typeof window !== 'undefined' ? window : globalThis);
