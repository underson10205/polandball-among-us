(function (root) {
  'use strict';

  var WORLD_W = 2000;
  var WORLD_H = 1350;
  var PLAYER_RADIUS = 18;

  var ROOMS = [
    {
      id: 'upper_engine',
      name: 'アッパーエンジン',
      kana: 'うえのエンジン',
      rect: { x: 160, y: 80, w: 280, h: 240 },
      floorColor: '#2d3748',
      accentColor: '#f59e0b',
      center: { x: 300, y: 200 }
    },
    {
      id: 'medbay',
      name: '医務室（いむしつ）',
      kana: 'いむしつ',
      rect: { x: 560, y: 300, w: 250, h: 190 },
      floorColor: '#23424c',
      accentColor: '#34d399',
      center: { x: 685, y: 395 }
    },
    {
      id: 'cafeteria',
      name: 'カフェテリア',
      kana: 'しょくどう',
      rect: { x: 920, y: 60, w: 380, h: 300 },
      floorColor: '#334155',
      accentColor: '#60a5fa',
      center: { x: 1110, y: 210 }
    },
    {
      id: 'weapons',
      name: '武器庫（ぶきこ）',
      kana: 'ぶきこ',
      rect: { x: 1440, y: 80, w: 280, h: 240 },
      floorColor: '#2c3645',
      accentColor: '#f87171',
      center: { x: 1580, y: 200 }
    },
    {
      id: 'reactor',
      name: 'リアクター',
      kana: 'リアクター',
      rect: { x: 60, y: 500, w: 230, h: 300 },
      floorColor: '#2b2d42',
      accentColor: '#a78bfa',
      center: { x: 175, y: 650 }
    },
    {
      id: 'security',
      name: 'セキュリティ',
      kana: 'かんししつ',
      rect: { x: 380, y: 520, w: 210, h: 240 },
      floorColor: '#293548',
      accentColor: '#38bdf8',
      center: { x: 485, y: 640 }
    },
    {
      id: 'electrical',
      name: '電気室（でんきしつ）',
      kana: 'でんきしつ',
      rect: { x: 640, y: 580, w: 220, h: 240 },
      floorColor: '#312e2b',
      accentColor: '#facc15',
      center: { x: 750, y: 700 }
    },
    {
      id: 'admin',
      name: 'アドミン',
      kana: 'かんりしつ',
      rect: { x: 1150, y: 620, w: 230, h: 210 },
      floorColor: '#263a35',
      accentColor: '#4ade80',
      center: { x: 1265, y: 725 }
    },
    {
      id: 'o2',
      name: 'O2（さんそしつ）',
      kana: 'さんそしつ',
      rect: { x: 1280, y: 390, w: 210, h: 180 },
      floorColor: '#213a4a',
      accentColor: '#2dd4bf',
      center: { x: 1385, y: 480 }
    },
    {
      id: 'navigation',
      name: 'ナビゲーション',
      kana: 'そうじゅうしつ',
      rect: { x: 1730, y: 500, w: 210, h: 280 },
      floorColor: '#25324a',
      accentColor: '#818cf8',
      center: { x: 1835, y: 640 }
    },
    {
      id: 'storage',
      name: 'ストレージ',
      kana: 'そうこ',
      rect: { x: 860, y: 900, w: 360, h: 340 },
      floorColor: '#36322f',
      accentColor: '#fb923c',
      center: { x: 1040, y: 1070 }
    },
    {
      id: 'shields',
      name: 'シールド',
      kana: 'シールド',
      rect: { x: 1440, y: 920, w: 280, h: 260 },
      floorColor: '#2a344a',
      accentColor: '#fbbf24',
      center: { x: 1580, y: 1050 }
    }
  ];

  var ROOM_MAP = {};
  for (var r = 0; r < ROOMS.length; r++) {
    ROOM_MAP[ROOMS[r].id] = ROOMS[r];
  }

  // Generous overlapping corridor rectangles (104-120px wide, >=35px overlap into rooms)
  var CORRIDORS = [
    { id: 'c_ue_cafe_w', x: 400, y: 145, w: 465, h: 110, doorRoomId: null },
    { id: 'c_cafe_w_door', x: 825, y: 145, w: 135, h: 110, doorRoomId: 'cafeteria' },
    { id: 'c_medbay_ent', x: 630, y: 225, w: 110, h: 115, doorRoomId: 'medbay' },
    { id: 'c_cafe_weapons', x: 1265, y: 145, w: 215, h: 110, doorRoomId: 'cafeteria' },

    { id: 'c_west_spine', x: 220, y: 280, w: 115, h: 800, doorRoomId: null },
    { id: 'c_reactor_ent', x: 195, y: 590, w: 115, h: 120, doorRoomId: 'reactor' },
    { id: 'c_sec_ent', x: 300, y: 585, w: 120, h: 110, doorRoomId: 'security' },

    { id: 'c_south_west', x: 220, y: 960, w: 685, h: 115, doorRoomId: null },
    { id: 'c_elec_ent', x: 695, y: 780, w: 115, h: 220, doorRoomId: 'electrical' },

    { id: 'c_cafe_south', x: 985, y: 325, w: 120, h: 115, doorRoomId: 'cafeteria' },
    { id: 'c_center_mid', x: 985, y: 405, w: 120, h: 465, doorRoomId: null },
    { id: 'c_storage_north', x: 985, y: 830, w: 120, h: 110, doorRoomId: 'storage' },
    { id: 'c_admin_ent', x: 1070, y: 670, w: 120, h: 110, doorRoomId: 'admin' },

    { id: 'c_east_spine', x: 1525, y: 280, w: 115, h: 680, doorRoomId: null },
    { id: 'c_o2_ent', x: 1450, y: 430, w: 115, h: 105, doorRoomId: null },
    { id: 'c_nav_ent', x: 1605, y: 585, w: 165, h: 110, doorRoomId: null },
    { id: 'c_storage_shields', x: 1185, y: 1000, w: 295, h: 115, doorRoomId: 'storage' }
  ];

  var EMERGENCY_BUTTON = { x: 1110, y: 210, roomId: 'cafeteria', radius: 68 };

  var SECURITY_CAM_CONSOLE = { x: 485, y: 600, roomId: 'security', radius: 62 };
  var ADMIN_CONSOLE = { x: 1265, y: 725, roomId: 'admin', radius: 64 };

  var CAMERAS = [
    { id: 'cam_west', name: 'にし ろうか', x: 278, y: 460 },
    { id: 'cam_center', name: 'ちゅうおう ろうか', x: 1045, y: 540 },
    { id: 'cam_cafe', name: 'しょくどう まえ', x: 860, y: 200 },
    { id: 'cam_east', name: 'ひがし ろうか', x: 1582, y: 520 }
  ];

  // 3 loop systems of vents
  var VENTS = [
    { id: 'v_med', group: 'A', roomId: 'medbay', x: 755, y: 345, targets: ['v_elec', 'v_sec'] },
    { id: 'v_elec', group: 'A', roomId: 'electrical', x: 680, y: 630, targets: ['v_sec', 'v_med'] },
    { id: 'v_sec', group: 'A', roomId: 'security', x: 425, y: 705, targets: ['v_med', 'v_elec'] },

    { id: 'v_cafe', group: 'B', roomId: 'cafeteria', x: 1245, y: 295, targets: ['v_admin', 'v_weap'] },
    { id: 'v_admin', group: 'B', roomId: 'admin', x: 1330, y: 785, targets: ['v_weap', 'v_cafe'] },
    { id: 'v_weap', group: 'B', roomId: 'weapons', x: 1665, y: 265, targets: ['v_cafe', 'v_admin'] },

    { id: 'v_ue', group: 'C', roomId: 'upper_engine', x: 210, y: 135, targets: ['v_reac', 'v_nav'] },
    { id: 'v_reac', group: 'C', roomId: 'reactor', x: 115, y: 555, targets: ['v_nav', 'v_ue'] },
    { id: 'v_nav', group: 'C', roomId: 'navigation', x: 1885, y: 555, targets: ['v_ue', 'v_reac'] }
  ];

  var VENT_MAP = {};
  for (var v = 0; v < VENTS.length; v++) {
    VENT_MAP[VENTS[v].id] = VENTS[v];
  }

  var TASK_SPOTS = [
    { id: 'spot_wiring_elec', taskId: 'wiring', roomId: 'electrical', x: 805, y: 635 },
    { id: 'spot_wiring_admin', taskId: 'wiring', roomId: 'admin', x: 1195, y: 655 },
    { id: 'spot_wiring_nav', taskId: 'wiring', roomId: 'navigation', x: 1875, y: 720 },
    { id: 'spot_wiring_storage', taskId: 'wiring', roomId: 'storage', x: 920, y: 960 },

    { id: 'spot_medscan', taskId: 'medscan', roomId: 'medbay', x: 645, y: 420 },
    { id: 'spot_asteroids', taskId: 'asteroids', roomId: 'weapons', x: 1580, y: 145 },
    { id: 'spot_card', taskId: 'card_swipe', roomId: 'admin', x: 1320, y: 675 },

    { id: 'spot_trash_cafe', taskId: 'trash', roomId: 'cafeteria', x: 1240, y: 120 },
    { id: 'spot_trash_o2', taskId: 'trash', roomId: 'o2', x: 1335, y: 430 },
    { id: 'spot_trash_storage', taskId: 'trash', roomId: 'storage', x: 1140, y: 1165 },

    { id: 'spot_fuel_ue', taskId: 'fuel', roomId: 'upper_engine', x: 225, y: 255 },
    { id: 'spot_fuel_shields', taskId: 'fuel', roomId: 'shields', x: 1645, y: 1110 },

    { id: 'spot_numbers_reac', taskId: 'numbers', roomId: 'reactor', x: 125, y: 725 },
    { id: 'spot_numbers_sec', taskId: 'numbers', roomId: 'security', x: 535, y: 705 },

    { id: 'spot_leaves_o2', taskId: 'leaves', roomId: 'o2', x: 1425, y: 525 }
  ];

  var SABOTAGE_FIX_SPOTS = [
    { sabotageId: 'lights', roomId: 'electrical', x: 750, y: 770, label: 'でんきを なおす' },
    { sabotageId: 'reactor', roomId: 'reactor', x: 130, y: 645, label: 'リアクターをとめる' },
    { sabotageId: 'o2', roomId: 'o2', x: 1385, y: 475, label: 'さんそを なおす' }
  ];

  // Waypoint graph connecting every room and corridor intersection
  var WAYPOINTS = [
    { id: 'w_ue', x: 300, y: 200, roomId: 'upper_engine' },
    { id: 'w_ue_cor', x: 277, y: 245, roomId: null },
    { id: 'w_top_w', x: 685, y: 200, roomId: null },
    { id: 'w_med', x: 685, y: 395, roomId: 'medbay' },
    { id: 'w_cafe_w', x: 960, y: 200, roomId: 'cafeteria' },
    { id: 'w_cafe', x: 1110, y: 210, roomId: 'cafeteria' },
    { id: 'w_cafe_s', x: 1045, y: 330, roomId: 'cafeteria' },
    { id: 'w_weap', x: 1580, y: 200, roomId: 'weapons' },

    { id: 'w_west_reac', x: 277, y: 650, roomId: null },
    { id: 'w_reac', x: 175, y: 650, roomId: 'reactor' },
    { id: 'w_sec', x: 485, y: 640, roomId: 'security' },
    { id: 'w_west_bot', x: 277, y: 1015, roomId: null },
    { id: 'w_sw_elec', x: 752, y: 1015, roomId: null },
    { id: 'w_elec', x: 750, y: 700, roomId: 'electrical' },

    { id: 'w_mid', x: 1045, y: 725, roomId: null },
    { id: 'w_admin', x: 1265, y: 725, roomId: 'admin' },
    { id: 'w_stor', x: 1040, y: 1070, roomId: 'storage' },

    { id: 'w_east_o2', x: 1582, y: 480, roomId: null },
    { id: 'w_o2', x: 1385, y: 480, roomId: 'o2' },
    { id: 'w_east_nav', x: 1582, y: 640, roomId: null },
    { id: 'w_nav', x: 1835, y: 640, roomId: 'navigation' },
    { id: 'w_shld', x: 1580, y: 1050, roomId: 'shields' }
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
    if (roomId === 'corridor') return easyMode ? 'ろうか' : '廊下（ろうか）';
    var r = ROOM_MAP[roomId];
    if (!r) return easyMode ? 'うちゅうせん' : '宇宙船内';
    return easyMode ? r.kana : r.name;
  }

  function nearestWaypoint(x, y) {
    var best = WAYPOINTS[0];
    var bestD = Infinity;
    for (var i = 0; i < WAYPOINTS.length; i++) {
      var d = Math.hypot(x - WAYPOINTS[i].x, y - WAYPOINTS[i].y);
      if (d < bestD) {
        bestD = d;
        best = WAYPOINTS[i];
      }
    }
    return best;
  }

  function findPath(x1, y1, x2, y2, closedDoors) {
    var startWp = nearestWaypoint(x1, y1);
    var endWp = nearestWaypoint(x2, y2);
    if (startWp.id === endWp.id) {
      return [{ x: x2, y: y2 }];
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
        var penalty = (closedDoors && nextWp.roomId && closedDoors[nextWp.roomId]) ? 1200 : 0;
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
    var angle = (index / Math.max(1, total)) * Math.PI * 2 - Math.PI / 2;
    var rad = 92;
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
    isWalkable: isWalkable,
    moveWithSlide: moveWithSlide,
    getRoomAt: getRoomAt,
    getNearestRoomId: getNearestRoomId,
    getRoomName: getRoomName,
    findPath: findPath,
    getCafeteriaSpawn: getCafeteriaSpawn
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.PBAmongMap = api;
})(typeof window !== 'undefined' ? window : globalThis);
