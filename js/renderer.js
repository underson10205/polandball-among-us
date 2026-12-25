// Lightweight Canvas2D World, Minimap, Security Cams, Admin Map, and Visual Alibi Map Renderer
// Designed for smooth 60fps even on older iPads (DPR capped at 1.5, cached static map & Polandball sprites, zero shadowBlur)
window.PBAmongRenderer = (function () {
  'use strict';

  var Data = window.PBAmongData;
  var MapMod = window.PBAmongMap;

  var staticMapCanvas = null;
  var staticMapEasyMode = null;

  function getMedscanSpot() {
    for (var t = 0; t < MapMod.TASK_SPOTS.length; t++) {
      if (MapMod.TASK_SPOTS[t].id === 'spot_medscan') return MapMod.TASK_SPOTS[t];
    }
    return { x: 1290, y: 840 };
  }

  function buildStaticMap(easyMode) {
    if (staticMapCanvas && staticMapEasyMode === !!easyMode) {
      return staticMapCanvas;
    }
    var mapW = 1600;
    var mapH = 1080;
    var scX = mapW / MapMod.WORLD_W;
    var scY = mapH / MapMod.WORLD_H;

    var cv = document.createElement('canvas');
    cv.width = mapW;
    cv.height = mapH;
    cv._scaleX = scX;
    cv._scaleY = scY;

    var ctx = cv.getContext('2d');
    ctx.save();
    ctx.scale(scX, scY);

    // Deep space background with crisp stars
    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, MapMod.WORLD_W, MapMod.WORLD_H);
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    for (var s = 0; s < 240; s++) {
      var sx = ((s * 631 + 143) % (MapMod.WORLD_W - 40)) + 20;
      var sy = ((s * 389 + 83) % (MapMod.WORLD_H - 40)) + 20;
      var sz = (s % 4 === 0) ? 5.2 : 3.2;
      ctx.fillRect(sx, sy, sz, sz);
    }

    // Outer metallic hull wall border for corridors & rooms
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 18;
    var i;
    for (i = 0; i < MapMod.CORRIDORS.length; i++) {
      var c = MapMod.CORRIDORS[i];
      ctx.strokeRect(c.x, c.y, c.w, c.h);
    }
    for (i = 0; i < MapMod.ROOMS.length; i++) {
      var rm = MapMod.ROOMS[i].rect;
      ctx.strokeRect(rm.x, rm.y, rm.w, rm.h);
    }

    // Fill corridors
    for (i = 0; i < MapMod.CORRIDORS.length; i++) {
      var cr = MapMod.CORRIDORS[i];
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(cr.x, cr.y, cr.w, cr.h);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.fillRect(cr.x + 14, cr.y + 14, cr.w - 28, cr.h - 28);
    }

    // Fill rooms
    for (i = 0; i < MapMod.ROOMS.length; i++) {
      var room = MapMod.ROOMS[i];
      var rect = room.rect;
      ctx.fillStyle = room.floorColor;
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

      // Subtle floor tile grid
      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 2;
      for (var gx = rect.x + 80; gx < rect.x + rect.w; gx += 80) {
        ctx.beginPath();
        ctx.moveTo(gx, rect.y);
        ctx.lineTo(gx, rect.y + rect.h);
        ctx.stroke();
      }
      for (var gy = rect.y + 80; gy < rect.y + rect.h; gy += 80) {
        ctx.beginPath();
        ctx.moveTo(rect.x, gy);
        ctx.lineTo(rect.x + rect.w, gy);
        ctx.stroke();
      }

      // Room accent strip
      ctx.fillStyle = room.accentColor;
      ctx.globalAlpha = 0.28;
      ctx.fillRect(rect.x, rect.y, rect.w, 14);
      ctx.globalAlpha = 1;
    }

    // Cafeteria Emergency Table
    var eb = MapMod.EMERGENCY_BUTTON;
    ctx.fillStyle = '#475569';
    ctx.beginPath();
    ctx.arc(eb.x, eb.y, 54, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#94a3b8';
    ctx.lineWidth = 5;
    ctx.stroke();
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(eb.x, eb.y, 20, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#fecaca';
    ctx.lineWidth = 3;
    ctx.stroke();

    // Medbay Scanner Pad
    var medSp = getMedscanSpot();
    ctx.fillStyle = '#064e3b';
    ctx.strokeStyle = '#34d399';
    ctx.lineWidth = 5;
    ctx.beginPath();
    ctx.arc(medSp.x, medSp.y, 32, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Security Monitor Console & Admin Map Table
    ctx.fillStyle = '#0c4a6e';
    ctx.fillRect(MapMod.SECURITY_CAM_CONSOLE.x - 28, MapMod.SECURITY_CAM_CONSOLE.y - 20, 56, 40);
    ctx.strokeStyle = '#38bdf8';
    ctx.lineWidth = 3;
    ctx.strokeRect(MapMod.SECURITY_CAM_CONSOLE.x - 28, MapMod.SECURITY_CAM_CONSOLE.y - 20, 56, 40);

    ctx.fillStyle = '#14532d';
    ctx.fillRect(MapMod.ADMIN_CONSOLE.x - 38, MapMod.ADMIN_CONSOLE.y - 24, 76, 48);
    ctx.strokeStyle = '#4ade80';
    ctx.strokeRect(MapMod.ADMIN_CONSOLE.x - 38, MapMod.ADMIN_CONSOLE.y - 24, 76, 48);

    // Vents
    for (i = 0; i < MapMod.VENTS.length; i++) {
      var v = MapMod.VENTS[i];
      ctx.fillStyle = '#334155';
      ctx.fillRect(v.x - 22, v.y - 14, 44, 28);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 3;
      ctx.strokeRect(v.x - 22, v.y - 14, 44, 28);
    }

    // Room Labels (scaled legible typography for overview modals)
    ctx.font = '800 34px "M PLUS Rounded 1c", system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (i = 0; i < MapMod.ROOMS.length; i++) {
      var r = MapMod.ROOMS[i];
      var lbl = MapMod.getRoomName(r.id, easyMode);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.84)';
      ctx.fillRect(r.center.x - 160, r.rect.y + 18, 320, 48);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(lbl, r.center.x, r.rect.y + 54);
    }

    ctx.restore();
    staticMapCanvas = cv;
    staticMapEasyMode = !!easyMode;
    return cv;
  }

  function isRectVisible(rx, ry, rw, rh, vx, vy, vw, vh) {
    var margin = 80;
    return rx + rw >= vx - margin && rx <= vx + vw + margin &&
           ry + rh >= vy - margin && ry <= vy + vh + margin;
  }

  function drawWorldMapViewport(ctx, camX, camY, viewW, viewH, easyMode) {
    // Crisp viewport-culled stars
    ctx.fillStyle = 'rgba(255, 255, 255, 0.55)';
    var s;
    for (s = 0; s < 240; s++) {
      var sx = ((s * 631 + 143) % (MapMod.WORLD_W - 20)) + 10;
      var sy = ((s * 389 + 83) % (MapMod.WORLD_H - 20)) + 10;
      if (sx < camX - 10 || sx > camX + viewW + 10 || sy < camY - 10 || sy > camY + viewH + 10) continue;
      var sz = (s % 4 === 0) ? 2.6 : 1.5;
      ctx.fillRect(sx, sy, sz, sz);
    }

    // Outer metallic hull wall border for visible corridors & rooms
    ctx.strokeStyle = '#64748b';
    ctx.lineWidth = 10;
    var i;
    for (i = 0; i < MapMod.CORRIDORS.length; i++) {
      var c = MapMod.CORRIDORS[i];
      if (!isRectVisible(c.x, c.y, c.w, c.h, camX, camY, viewW, viewH)) continue;
      ctx.strokeRect(c.x, c.y, c.w, c.h);
    }
    for (i = 0; i < MapMod.ROOMS.length; i++) {
      var rm = MapMod.ROOMS[i].rect;
      if (!isRectVisible(rm.x, rm.y, rm.w, rm.h, camX, camY, viewW, viewH)) continue;
      ctx.strokeRect(rm.x, rm.y, rm.w, rm.h);
    }

    // Fill visible corridors
    for (i = 0; i < MapMod.CORRIDORS.length; i++) {
      var cr = MapMod.CORRIDORS[i];
      if (!isRectVisible(cr.x, cr.y, cr.w, cr.h, camX, camY, viewW, viewH)) continue;
      ctx.fillStyle = '#1e293b';
      ctx.fillRect(cr.x, cr.y, cr.w, cr.h);
      ctx.fillStyle = 'rgba(148, 163, 184, 0.08)';
      ctx.fillRect(cr.x + 10, cr.y + 10, cr.w - 20, cr.h - 20);
    }

    // Fill visible rooms + 50px tile grid + accent strip
    for (i = 0; i < MapMod.ROOMS.length; i++) {
      var room = MapMod.ROOMS[i];
      var rect = room.rect;
      if (!isRectVisible(rect.x, rect.y, rect.w, rect.h, camX, camY, viewW, viewH)) continue;
      ctx.fillStyle = room.floorColor;
      ctx.fillRect(rect.x, rect.y, rect.w, rect.h);

      ctx.strokeStyle = 'rgba(255,255,255,0.05)';
      ctx.lineWidth = 1;
      for (var gx = rect.x + 50; gx < rect.x + rect.w; gx += 50) {
        ctx.beginPath();
        ctx.moveTo(gx, rect.y);
        ctx.lineTo(gx, rect.y + rect.h);
        ctx.stroke();
      }
      for (var gy = rect.y + 50; gy < rect.y + rect.h; gy += 50) {
        ctx.beginPath();
        ctx.moveTo(rect.x, gy);
        ctx.lineTo(rect.x + rect.w, gy);
        ctx.stroke();
      }

      ctx.fillStyle = room.accentColor;
      ctx.globalAlpha = 0.28;
      ctx.fillRect(rect.x, rect.y, rect.w, 10);
      ctx.globalAlpha = 1;
    }

    // Emergency Table (when visible)
    var eb = MapMod.EMERGENCY_BUTTON;
    if (isRectVisible(eb.x - 60, eb.y - 60, 120, 120, camX, camY, viewW, viewH)) {
      ctx.fillStyle = '#475569';
      ctx.beginPath();
      ctx.arc(eb.x, eb.y, 54, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 4;
      ctx.stroke();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(eb.x, eb.y, 20, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#fecaca';
      ctx.lineWidth = 2.5;
      ctx.stroke();
    }

    // Medbay Scanner Pad (when visible)
    var medSp = getMedscanSpot();
    if (isRectVisible(medSp.x - 40, medSp.y - 40, 80, 80, camX, camY, viewW, viewH)) {
      ctx.fillStyle = '#064e3b';
      ctx.strokeStyle = '#34d399';
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(medSp.x, medSp.y, 30, 0, Math.PI * 2);
      ctx.fill();
      ctx.stroke();
    }

    // Security Monitor Console (when visible)
    var sc = MapMod.SECURITY_CAM_CONSOLE;
    if (isRectVisible(sc.x - 36, sc.y - 26, 72, 52, camX, camY, viewW, viewH)) {
      ctx.fillStyle = '#0c4a6e';
      ctx.fillRect(sc.x - 28, sc.y - 18, 56, 36);
      ctx.strokeStyle = '#38bdf8';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(sc.x - 28, sc.y - 18, 56, 36);
    }

    // Admin Map Table (when visible)
    var ac = MapMod.ADMIN_CONSOLE;
    if (isRectVisible(ac.x - 44, ac.y - 30, 88, 60, camX, camY, viewW, viewH)) {
      ctx.fillStyle = '#14532d';
      ctx.fillRect(ac.x - 36, ac.y - 22, 72, 44);
      ctx.strokeStyle = '#4ade80';
      ctx.lineWidth = 2.5;
      ctx.strokeRect(ac.x - 36, ac.y - 22, 72, 44);
    }

    // Visible Vents
    for (i = 0; i < MapMod.VENTS.length; i++) {
      var v = MapMod.VENTS[i];
      if (!isRectVisible(v.x - 24, v.y - 16, 48, 32, camX, camY, viewW, viewH)) continue;
      ctx.fillStyle = '#334155';
      ctx.fillRect(v.x - 20, v.y - 13, 40, 26);
      ctx.strokeStyle = '#94a3b8';
      ctx.lineWidth = 2;
      ctx.strokeRect(v.x - 20, v.y - 13, 40, 26);
      ctx.fillStyle = '#0f172a';
      for (var sl = -12; sl <= 12; sl += 8) {
        ctx.fillRect(v.x + sl - 2, v.y - 9, 4, 18);
      }
    }

    // Visible Room Labels (razor-sharp native vector text)
    ctx.font = '800 22px "M PLUS Rounded 1c", system-ui, sans-serif';
    ctx.textAlign = 'center';
    for (i = 0; i < MapMod.ROOMS.length; i++) {
      var r = MapMod.ROOMS[i];
      if (!isRectVisible(r.center.x - 110, r.rect.y + 16, 220, 32, camX, camY, viewW, viewH)) continue;
      var lbl = MapMod.getRoomName(r.id, easyMode);
      ctx.fillStyle = 'rgba(15, 23, 42, 0.80)';
      ctx.fillRect(r.center.x - 110, r.rect.y + 16, 220, 32);
      ctx.fillStyle = '#f8fafc';
      ctx.fillText(lbl, r.center.x, r.rect.y + 39);
    }
  }

  function computeCameraZoom(cssW, cssH) {
    if (cssW < cssH) {
      // Portrait phone / tablet: ~1.8-2x closer than old 0.68, showing ~315-480 world px across
      return Math.max(1.15, Math.min(1.60, cssW / 315));
    }
    // Landscape PC / iPad / phone: Among Us proportions (~720x460 world viewport, ~2x closer than old 0.78)
    return Math.max(1.08, Math.min(2.40, Math.min(cssW / 720, cssH / 460)));
  }

  function getVisionRadius(me, myRole, lightsOut) {
    return (!me || !me.alive || myRole === 'impostor') ? 540 : (lightsOut ? 175 : 335);
  }

  function renderWorld(canvas, snapshot, myId, myRole, timeSec, impostorIds) {
    if (!canvas || !snapshot) return;
    var dpr = Math.min(window.devicePixelRatio || 1, 1.5);
    var rect = canvas.getBoundingClientRect();
    var cssW = Math.max(300, Math.round(rect.width || window.innerWidth));
    var cssH = Math.max(220, Math.round(rect.height || window.innerHeight));
    var targetW = Math.round(cssW * dpr);
    var targetH = Math.round(cssH * dpr);

    if (canvas.width !== targetW || canvas.height !== targetH) {
      canvas.width = targetW;
      canvas.height = targetH;
    }

    var ctx = canvas.getContext('2d');
    ctx.save();
    ctx.scale(dpr, dpr);

    var easy = !!(snapshot.settings && snapshot.settings.easyJapanese);

    var me = null;
    var i;
    for (i = 0; i < snapshot.players.length; i++) {
      if (snapshot.players[i].id === myId) {
        me = snapshot.players[i];
        break;
      }
    }
    if (!me) me = snapshot.players[0] || { x: MapMod.EMERGENCY_BUTTON.x, y: MapMod.EMERGENCY_BUTTON.y, alive: true };

    var zoom = computeCameraZoom(cssW, cssH);
    var viewW = cssW / zoom;
    var viewH = cssH / zoom;
    var camX = me.x - viewW / 2;
    var camY = me.y - viewH / 2;
    var maxCamX = Math.max(0, MapMod.WORLD_W - viewW);
    var maxCamY = Math.max(0, MapMod.WORLD_H - viewH);
    camX = Math.max(0, Math.min(maxCamX, camX));
    camY = Math.max(0, Math.min(maxCamY, camY));

    ctx.fillStyle = '#090d16';
    ctx.fillRect(0, 0, cssW, cssH);

    ctx.save();
    ctx.scale(zoom, zoom);
    ctx.translate(-camX, -camY);

    // Draw razor-sharp viewport-culled vector spaceship map
    drawWorldMapViewport(ctx, camX, camY, viewW, viewH, easy);

    // Closed sabotage doors
    if (snapshot.sabotage && snapshot.sabotage.doors) {
      var doors = snapshot.sabotage.doors;
      for (i = 0; i < MapMod.CORRIDORS.length; i++) {
        var cor = MapMod.CORRIDORS[i];
        if (cor.doorRoomId && doors[cor.doorRoomId]) {
          ctx.fillStyle = 'rgba(220, 38, 38, 0.72)';
          ctx.fillRect(cor.x + 2, cor.y + 2, cor.w - 4, cor.h - 4);
          ctx.strokeStyle = '#fca5a5';
          ctx.lineWidth = 4;
          ctx.strokeRect(cor.x + 4, cor.y + 4, cor.w - 8, cor.h - 8);
        }
      }
    }

    // Highlight my remaining tasks & active sabotage spots
    if (me.tasks && myRole !== 'impostor') {
      for (i = 0; i < me.tasks.length; i++) {
        if (me.tasks[i].done) continue;
        for (var s = 0; s < MapMod.TASK_SPOTS.length; s++) {
          var sp = MapMod.TASK_SPOTS[s];
          if (sp.id === me.tasks[i].spotId) {
            var pulse = 18 + Math.sin(timeSec * 5) * 4;
            ctx.strokeStyle = '#facc15';
            ctx.lineWidth = 3;
            ctx.beginPath();
            ctx.arc(sp.x, sp.y, pulse, 0, Math.PI * 2);
            ctx.stroke();
            break;
          }
        }
      }
    }

    if (snapshot.sabotage && snapshot.sabotage.active) {
      for (i = 0; i < MapMod.SABOTAGE_FIX_SPOTS.length; i++) {
        var fsp = MapMod.SABOTAGE_FIX_SPOTS[i];
        if (fsp.sabotageId === snapshot.sabotage.active) {
          ctx.strokeStyle = '#ef4444';
          ctx.lineWidth = 4;
          ctx.beginPath();
          ctx.arc(fsp.x, fsp.y, 24 + Math.sin(timeSec * 8) * 6, 0, Math.PI * 2);
          ctx.stroke();
        }
      }
    }

    // Draw Fainted Bodies (Comical X X eyes + spinning stars!)
    var lightsOut = snapshot.sabotage && snapshot.sabotage.active === 'lights';
    var myVision = getVisionRadius(me, myRole, lightsOut);

    if (snapshot.bodies) {
      for (i = 0; i < snapshot.bodies.length; i++) {
        var body = snapshot.bodies[i];
        if (me.alive && Math.hypot(body.x - me.x, body.y - me.y) > myVision + 40) continue;

        ctx.save();
        ctx.translate(body.x, body.y + 4);
        ctx.rotate(0.45);
        window.PBRenderer.drawBall(ctx, 0, 0, 17, body.countryId, {
          mood: 'dead',
          time: timeSec,
          moving: false,
          cached: true
        });
        ctx.restore();

        // Spinning dizzy stars above fainted Polandball
        ctx.font = '14px sans-serif';
        ctx.textAlign = 'center';
        for (var st = 0; st < 2; st++) {
          var ang = timeSec * 4 + st * Math.PI;
          ctx.fillText('⭐', body.x + Math.cos(ang) * 16, body.y - 18 + Math.sin(ang) * 5);
        }
      }
    }

    // Draw Players sorted by Y for nice overlap
    var drawList = snapshot.players.slice().sort(function (a, b) { return a.y - b.y; });
    for (i = 0; i < drawList.length; i++) {
      var p = drawList[i];
      if (!p.alive && me.alive) continue; // Living players cannot see ghosts
      if (p.inVent && p.id !== myId && myRole !== 'impostor' && me.alive) continue;

      var dist = Math.hypot(p.x - me.x, p.y - me.y);
      if (me.alive && p.id !== myId && dist > myVision + 25) continue;

      // Visual task ring (Medscan / Asteroids proof!)
      if (p.activeVisualTask && p.alive) {
        ctx.strokeStyle = '#34d399';
        ctx.lineWidth = 3;
        ctx.beginPath();
        ctx.arc(p.x, p.y + 4, 25 + Math.sin(timeSec * 8) * 3, 0, Math.PI * 2);
        ctx.stroke();
      }

      var isKnownImp = (p.role === 'impostor') || (myRole === 'impostor' && impostorIds && impostorIds.indexOf(p.id) !== -1);
      var isImpShown = (!me.alive || myRole === 'impostor' || snapshot.phase === 'gameover') && isKnownImp;
      var dispName = (isImpShown ? '😈 ' : '') + Data.getCountryName(p.countryId, easy) + (p.isCpu ? '' : '★');
      var lblColor = isImpShown ? '#f87171' : (p.id === myId ? '#fde047' : '#ffffff');

      if (p.inVent) {
        ctx.globalAlpha = 0.45;
      }

      window.PBRenderer.drawBall(ctx, p.x, p.y, MapMod.PLAYER_RADIUS, p.countryId, {
        mood: !p.alive ? 'dead' : (p.moving ? 'normal' : 'normal'),
        lookX: p.lookX || 0,
        lookY: p.lookY || 0,
        time: timeSec,
        moving: !!p.moving,
        ghost: !p.alive,
        cached: true,
        label: dispName,
        labelColor: lblColor
      });
      ctx.globalAlpha = 1;
    }

    ctx.restore();

    // Lightweight Vision Vignette (only when alive)
    if (me.alive) {
      var screenMeX = (me.x - camX) * zoom;
      var screenMeY = (me.y - camY) * zoom;
      var rInner = Math.max(40, myVision * zoom * 0.58);
      var rOuter = Math.max(80, myVision * zoom * 1.05);
      var grad = ctx.createRadialGradient(screenMeX, screenMeY, rInner, screenMeX, screenMeY, rOuter);
      grad.addColorStop(0, 'rgba(6, 10, 20, 0)');
      grad.addColorStop(0.75, lightsOut ? 'rgba(6, 10, 20, 0.85)' : 'rgba(6, 10, 20, 0.48)');
      grad.addColorStop(1, lightsOut ? 'rgba(6, 10, 20, 0.96)' : 'rgba(6, 10, 20, 0.84)');
      ctx.fillStyle = grad;
      ctx.fillRect(0, 0, cssW, cssH);
    }

    // Subtle Red Alert Pulse during urgent sabotage
    if (snapshot.sabotage && (snapshot.sabotage.active === 'reactor' || snapshot.sabotage.active === 'o2')) {
      var alpha = 0.14 + Math.abs(Math.sin(timeSec * 4)) * 0.16;
      ctx.fillStyle = 'rgba(239, 68, 68, ' + alpha.toFixed(2) + ')';
      ctx.fillRect(0, 0, cssW, cssH);
    }

    // Task / Sabotage guide arrows around edge of screen
    var guides = [];
    if (snapshot.sabotage && snapshot.sabotage.active) {
      for (i = 0; i < MapMod.SABOTAGE_FIX_SPOTS.length; i++) {
        if (MapMod.SABOTAGE_FIX_SPOTS[i].sabotageId === snapshot.sabotage.active) {
          guides.push({ x: MapMod.SABOTAGE_FIX_SPOTS[i].x, y: MapMod.SABOTAGE_FIX_SPOTS[i].y, color: '#ef4444' });
        }
      }
    } else if (me.tasks && myRole !== 'impostor') {
      for (i = 0; i < me.tasks.length; i++) {
        if (me.tasks[i].done) continue;
        for (var j = 0; j < MapMod.TASK_SPOTS.length; j++) {
          if (MapMod.TASK_SPOTS[j].id === me.tasks[i].spotId) {
            guides.push({ x: MapMod.TASK_SPOTS[j].x, y: MapMod.TASK_SPOTS[j].y, color: '#facc15' });
            break;
          }
        }
      }
    }

    for (i = 0; i < guides.length; i++) {
      var g = guides[i];
      var gx = (g.x - camX) * zoom;
      var gy = (g.y - camY) * zoom;
      if (gx >= 24 && gx <= cssW - 24 && gy >= 24 && gy <= cssH - 24) continue;
      var ang = Math.atan2(gy - cssH / 2, gx - cssW / 2);
      var ax = cssW / 2 + Math.cos(ang) * (cssW * 0.40);
      var ay = cssH / 2 + Math.sin(ang) * (cssH * 0.36);
      ctx.save();
      ctx.translate(ax, ay);
      ctx.rotate(ang);
      ctx.fillStyle = g.color;
      ctx.beginPath();
      ctx.moveTo(12, 0);
      ctx.lineTo(-8, -7);
      ctx.lineTo(-4, 0);
      ctx.lineTo(-8, 7);
      ctx.closePath();
      ctx.fill();
      ctx.restore();
    }

    ctx.restore();
  }

  function renderAdminMap(canvas, snapshot, easyMode) {
    if (!canvas || !snapshot) return;
    var w = canvas.width;
    var h = canvas.height;
    var ctx = canvas.getContext('2d');
    var sx = w / MapMod.WORLD_W;
    var sy = h / MapMod.WORLD_H;

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(buildStaticMap(easyMode), 0, 0, w, h);

    // Count alive players inside each room
    var counts = {};
    var i;
    for (i = 0; i < snapshot.players.length; i++) {
      var p = snapshot.players[i];
      if (!p.alive || p.inVent) continue;
      var rid = MapMod.getRoomAt(p.x, p.y);
      if (rid !== 'corridor') {
        counts[rid] = (counts[rid] || 0) + 1;
      }
    }

    for (i = 0; i < MapMod.ROOMS.length; i++) {
      var r = MapMod.ROOMS[i];
      var cnt = counts[r.id] || 0;
      if (!cnt) continue;
      var rx = r.center.x * sx;
      var ry = r.center.y * sy;
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(rx, ry, 15, 0, Math.PI * 2);
      ctx.fill();
      ctx.strokeStyle = '#ffffff';
      ctx.lineWidth = 2;
      ctx.stroke();
      ctx.fillStyle = '#052e16';
      ctx.font = '900 13px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(String(cnt), rx, ry);
    }
  }

  function renderSecurityCameras(canvas, snapshot, timeSec) {
    if (!canvas || !snapshot) return;
    var w = canvas.width;
    var h = canvas.height;
    var ctx = canvas.getContext('2d');
    var mapImg = buildStaticMap(!!(snapshot.settings && snapshot.settings.easyJapanese));
    var imgScX = mapImg._scaleX || (mapImg.width / MapMod.WORLD_W);
    var imgScY = mapImg._scaleY || (mapImg.height / MapMod.WORLD_H);
    var halfW = w / 2;
    var halfH = h / 2;

    ctx.clearRect(0, 0, w, h);
    for (var i = 0; i < MapMod.CAMERAS.length; i++) {
      var cam = MapMod.CAMERAS[i];
      var dx = (i % 2) * halfW;
      var dy = Math.floor(i / 2) * halfH;
      ctx.save();
      ctx.beginPath();
      ctx.rect(dx + 2, dy + 2, halfW - 4, halfH - 4);
      ctx.clip();

      var srcW = 540;
      var srcH = 360;
      var srcX = Math.max(0, Math.min(MapMod.WORLD_W - srcW, cam.x - srcW / 2));
      var srcY = Math.max(0, Math.min(MapMod.WORLD_H - srcH, cam.y - srcH / 2));
      ctx.drawImage(mapImg, srcX * imgScX, srcY * imgScY, srcW * imgScX, srcH * imgScY, dx, dy, halfW, halfH);

      var scaleX = halfW / srcW;
      var scaleY = halfH / srcH;

      // Draw players in camera feed
      for (var p = 0; p < snapshot.players.length; p++) {
        var pl = snapshot.players[p];
        if (!pl.alive || pl.inVent) continue;
        if (pl.x >= srcX && pl.x <= srcX + srcW && pl.y >= srcY && pl.y <= srcY + srcH) {
          var px = dx + (pl.x - srcX) * scaleX;
          var py = dy + (pl.y - srcY) * scaleY;
          window.PBRenderer.drawBall(ctx, px, py, 11, pl.countryId, {
            time: timeSec,
            moving: !!pl.moving,
            cached: true
          });
        }
      }

      // Camera header overlay
      ctx.fillStyle = 'rgba(0,0,0,0.6)';
      ctx.fillRect(dx + 6, dy + 6, 130, 20);
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(dx + 16, dy + 16, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#f8fafc';
      ctx.font = '700 11px sans-serif';
      ctx.fillText(cam.name, dx + 26, dy + 20);
      ctx.restore();
    }
  }

  function drawBodyPin(ctx, m, sx, sy, w, h, compact) {
    if (!m || m.reason !== 'body') return;
    var hasExact = typeof m.bodyX === 'number' && typeof m.bodyY === 'number';
    var bx, by;
    if (hasExact) {
      bx = m.bodyX * sx;
      by = m.bodyY * sy;
      // Subtle room border ONLY when actually inside a room (never highlight a nearby room for corridor bodies!)
      if (!m.bodyInCorridor && m.bodyRoomId && MapMod.ROOM_MAP[m.bodyRoomId]) {
        var brRoom = MapMod.ROOM_MAP[m.bodyRoomId];
        ctx.save();
        ctx.strokeStyle = 'rgba(239, 68, 68, 0.72)';
        ctx.lineWidth = compact ? 2 : 2.5;
        ctx.setLineDash([5, 3]);
        ctx.strokeRect(brRoom.rect.x * sx, brRoom.rect.y * sy, brRoom.rect.w * sx, brRoom.rect.h * sy);
        ctx.restore();
      }
    } else if (m.bodyRoomId && MapMod.ROOM_MAP[m.bodyRoomId]) {
      var br = MapMod.ROOM_MAP[m.bodyRoomId];
      bx = br.center.x * sx;
      by = br.center.y * sy;
    } else {
      return;
    }

    // Concentric red target pin at exact coordinates
    var ringR = compact ? 13 : 17;
    ctx.save();
    ctx.fillStyle = 'rgba(239, 68, 68, 0.30)';
    ctx.beginPath();
    ctx.arc(bx, by, ringR, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = compact ? 2.5 : 3;
    ctx.beginPath();
    ctx.arc(bx, by, ringR, 0, Math.PI * 2);
    ctx.stroke();

    if (m.victimCountryId && window.PBRenderer) {
      window.PBRenderer.drawBall(ctx, bx, by, compact ? 8 : 10, m.victimCountryId, {
        mood: 'dead',
        cached: true
      });
    } else {
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(bx, by, 5, 0, Math.PI * 2);
      ctx.fill();
    }

    // Clamped label pill right above pin
    var pillW = compact ? 62 : 76;
    var pillH = compact ? 17 : 20;
    var lx = Math.max(pillW / 2 + 4, Math.min(w - pillW / 2 - 4, bx));
    var ly = by - ringR - pillH / 2 - 4;
    if (ly < pillH / 2 + 4) ly = by + ringR + pillH / 2 + 4;
    ctx.fillStyle = '#dc2626';
    ctx.fillRect(lx - pillW / 2, ly - pillH / 2, pillW, pillH);
    ctx.strokeStyle = '#fecaca';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(lx - pillW / 2, ly - pillH / 2, pillW, pillH);
    ctx.fillStyle = '#ffffff';
    ctx.font = compact ? '900 10px sans-serif' : '900 11.5px sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText('💫 げんば', lx, ly);
    ctx.restore();
  }

  function renderBodySpotMap(canvas, snapshot, easyMode) {
    if (!canvas || !snapshot || !snapshot.meeting) return;
    var w = canvas.width;
    var h = canvas.height;
    var ctx = canvas.getContext('2d');
    var sx = w / MapMod.WORLD_W;
    var sy = h / MapMod.WORLD_H;
    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(buildStaticMap(easyMode), 0, 0, w, h);
    drawBodyPin(ctx, snapshot.meeting, sx, sy, w, h, true);
  }

  function renderAlibiMap(canvas, snapshot, easyMode) {
    if (!canvas || !snapshot) return;
    var w = canvas.width;
    var h = canvas.height;
    var ctx = canvas.getContext('2d');
    var sx = w / MapMod.WORLD_W;
    var sy = h / MapMod.WORLD_H;

    ctx.clearRect(0, 0, w, h);
    ctx.drawImage(buildStaticMap(easyMode), 0, 0, w, h);

    var m = snapshot.meeting;
    if (!m) return;

    var pMap = {};
    var i;
    for (i = 0; i < snapshot.players.length; i++) {
      pMap[snapshot.players[i].id] = snapshot.players[i];
    }

    // Group claimed players by room
    var byRoom = {};
    var claims = m.alibiClaims || {};
    for (var pid in claims) {
      if (!Object.prototype.hasOwnProperty.call(claims, pid)) continue;
      var cl = claims[pid];
      if (!cl || !cl.roomId) continue;
      if (!byRoom[cl.roomId]) byRoom[cl.roomId] = [];
      byRoom[cl.roomId].push(pid);
    }

    // Draw exact body discovery pin (works accurately in both corridors and rooms!)
    drawBodyPin(ctx, m, sx, sy, w, h, false);

    // Draw claimed faces inside claimed rooms
    for (var rid in byRoom) {
      if (!Object.prototype.hasOwnProperty.call(byRoom, rid)) continue;
      var room = MapMod.ROOM_MAP[rid];
      if (!room) continue;
      var list = byRoom[rid];
      var cols = Math.min(4, list.length);
      var rows = Math.ceil(list.length / 4);
      for (i = 0; i < list.length; i++) {
        var pl = pMap[list[i]];
        if (!pl) continue;
        var col = i % 4;
        var row = Math.floor(i / 4);
        var rowCount = (row === rows - 1 && list.length % 4 !== 0) ? (list.length % 4) : cols;
        var offsetX = (col - (rowCount - 1) / 2) * 24;
        var offsetY = (row - (rows - 1) / 2) * 22;
        var cx = room.center.x * sx + offsetX;
        var cy = (room.center.y + 18) * sy + offsetY;
        window.PBRenderer.drawBall(ctx, cx, cy, 11, pl.countryId, {
          cached: true,
          ghost: !pl.alive
        });
      }
    }

    // Draw red dashed contradiction arrows (deduplicated per room pair)
    var contradictions = m.contradictions || [];
    var drawnPairs = {};
    for (i = 0; i < contradictions.length; i++) {
      var ct = contradictions[i];
      var pairKey = ct.claimedRoom + '->' + ct.seenRoom;
      if (drawnPairs[pairKey]) continue;
      drawnPairs[pairKey] = true;

      var rFrom = MapMod.ROOM_MAP[ct.claimedRoom];
      var rTo = MapMod.ROOM_MAP[ct.seenRoom];
      if (!rFrom || !rTo) continue;

      ctx.save();
      ctx.strokeStyle = '#ef4444';
      ctx.lineWidth = 2.5;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.moveTo(rFrom.center.x * sx, rFrom.center.y * sy);
      ctx.lineTo(rTo.center.x * sx, rTo.center.y * sy);
      ctx.stroke();
      ctx.restore();

      var midX = ((rFrom.center.x + rTo.center.x) / 2) * sx;
      var midY = ((rFrom.center.y + rTo.center.y) / 2) * sy;
      ctx.fillStyle = '#dc2626';
      ctx.fillRect(midX - 24, midY - 10, 48, 20);
      ctx.fillStyle = '#ffffff';
      ctx.font = '800 11px sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('⚡むじゅん', midX, midY);
    }
  }

  return {
    computeCameraZoom: computeCameraZoom,
    getVisionRadius: getVisionRadius,
    renderWorld: renderWorld,
    renderAdminMap: renderAdminMap,
    renderSecurityCameras: renderSecurityCameras,
    renderBodySpotMap: renderBodySpotMap,
    renderAlibiMap: renderAlibiMap
  };
})();
