(function (root) {
  'use strict';

  var MapMod = typeof module !== 'undefined' && module.exports ? require('./map.js') : root.PBAmongMap;

  function ensureAiState(p) {
    if (!p.ai) {
      p.ai = {
        mode: 'idle',        // 'task' | 'fake_task' | 'work' | 'sabotage_fix' | 'hunt' | 'flee' | 'report' | 'emergency' | 'follow' | 'wander'
        targetX: p.x,
        targetY: p.y,
        targetSpotId: null,
        targetSabId: null,
        targetBodyId: null,
        targetVentId: null,
        followTargetId: null,
        followTimer: 0,
        repathTimer: 0,
        killIntentCooldown: 3.0 + Math.random() * 5.0,
        huntTargetId: null,
        huntTimer: 0,
        huntRepathTimer: 0,
        path: [],
        waitTimer: 0,
        workTimer: 0,
        thinkTimer: 0,
        stuckTimer: 0,
        lastCheckX: p.x,
        lastCheckY: p.y,
        lastCheckAge: 0,
        sabotageCooldown: 12 + Math.random() * 14
      };
    }
    return p.ai;
  }

  function pick(arr) {
    if (!arr || !arr.length) return null;
    return arr[Math.floor(Math.random() * arr.length)];
  }

  function pickFollowTarget(state, p) {
    var followerCounts = {};
    var i, o;
    for (i = 0; i < state.players.length; i++) {
      o = state.players[i];
      if (o.alive && o.ai && o.ai.mode === 'follow' && o.ai.followTargetId) {
        followerCounts[o.ai.followTargetId] = (followerCounts[o.ai.followTargetId] || 0) + 1;
      }
    }

    var preferred = [];
    var nonMutual = [];
    var anyAlive = [];
    for (i = 0; i < state.players.length; i++) {
      o = state.players[i];
      if (!o.alive || o.id === p.id || o.inVent) continue;
      anyAlive.push(o);
      var followsMe = !!(o.ai && o.ai.mode === 'follow' && o.ai.followTargetId === p.id);
      if (!followsMe) {
        nonMutual.push(o);
        if ((followerCounts[o.id] || 0) < 2) {
          preferred.push(o);
        }
      }
    }
    if (preferred.length) return pick(preferred);
    if (nonMutual.length) return pick(nonMutual);
    return pick(anyAlive);
  }

  function setDestination(p, x, y, closedDoors) {
    var ai = ensureAiState(p);
    ai.targetX = x;
    ai.targetY = y;
    if (!p.alive) {
      ai.path = [{ x: x, y: y }];
    } else {
      ai.path = MapMod.findPath(p.x, p.y, x, y, closedDoors);
    }
  }

  function countNearbyWitnesses(state, actor, target, radius) {
    var count = 0;
    var proxRad = radius * 0.72;
    for (var i = 0; i < state.players.length; i++) {
      var o = state.players[i];
      if (!o.alive || o.id === actor.id || (target && o.id === target.id) || o.inVent) continue;
      if (o.role === 'impostor') continue;
      var dActor = Math.hypot(o.x - actor.x, o.y - actor.y);
      var dTarget = target ? Math.hypot(o.x - target.x, o.y - target.y) : Infinity;
      var closeEnough = dActor <= proxRad || dTarget <= proxRad;
      var inSight = (dActor <= radius && MapMod.isSegmentWalkable(o.x, o.y, actor.x, actor.y, null)) ||
                    (target && dTarget <= radius && MapMod.isSegmentWalkable(o.x, o.y, target.x, target.y, null));
      if (closeEnough || inSight) count++;
    }
    return count;
  }

  function stepCpu(state, p, dt, actions) {
    var ai = ensureAiState(p);
    var closedDoors = state.sabotage ? state.sabotage.doors : null;
    var speed = (state.settings && state.settings.moveSpeed) || 215;
    if (!p.alive) speed *= 0.85;

    // If inside vent (impostor), wait briefly then jump or exit
    if (p.inVent) {
      ai.waitTimer -= dt;
      if (ai.waitTimer <= 0) {
        var vent = MapMod.VENT_MAP[p.ventId];
        if (vent && vent.targets && vent.targets.length && Math.random() < 0.72 && !ai.ventJumped) {
          ai.ventJumped = true;
          actions.useVent(p.id, pick(vent.targets));
          ai.waitTimer = 0.65;
        } else {
          ai.ventJumped = false;
          actions.useVent(p.id, null); // exit vent
          ai.mode = 'idle';
          ai.waitTimer = 0.4;
        }
      }
      p.vx = 0;
      p.vy = 0;
      p.moving = false;
      return;
    }

    // Stuck detection (exempt working, waiting-to-report, and calmly standing beside follow buddy)
    ai.lastCheckAge += dt;
    if (ai.lastCheckAge >= 1.8) {
      var movedDist = Math.hypot(p.x - ai.lastCheckX, p.y - ai.lastCheckY);
      var nearBuddy = false;
      if (ai.mode === 'follow' && ai.followTargetId && state.playersById && state.playersById[ai.followTargetId]) {
        var bCheck = state.playersById[ai.followTargetId];
        if (bCheck.alive && !bCheck.inVent && Math.hypot(bCheck.x - p.x, bCheck.y - p.y) <= 105) {
          nearBuddy = true;
        }
      }
      if (ai.mode !== 'work' && !nearBuddy && ai.waitTimer <= 0 && movedDist < 10) {
        ai.mode = 'idle';
        ai.followTargetId = null;
        ai.path = [];
      }
      ai.lastCheckX = p.x;
      ai.lastCheckY = p.y;
      ai.lastCheckAge = 0;
    }

    // Check alive crewmate reactions (bodies, witnessed crimes, urgent sabotage)
    if (p.alive && p.role === 'crewmate') {
      // 1. Report visible dead body (with line-of-sight check so CPUs don't spot through walls)
      if (state.bodies && state.bodies.length && ai.mode !== 'report') {
        for (var b = 0; b < state.bodies.length; b++) {
          var body = state.bodies[b];
          var bd = Math.hypot(p.x - body.x, p.y - body.y);
          var vis = (state.sabotage && state.sabotage.active === 'lights') ? 145 : 270;
          if (bd <= vis && MapMod.isSegmentWalkable(p.x, p.y, body.x, body.y, null)) {
            ai.mode = 'report';
            ai.targetBodyId = body.id;
            ai.followTargetId = null;
            ai.waitTimer = 0.45 + Math.random() * 0.35;
            setDestination(p, body.x, body.y, closedDoors);
            p.activeVisualTask = false;
            break;
          }
        }
      }

      if (ai.mode === 'report') {
        var tgtBody = null;
        if (state.bodies) {
          for (var tb = 0; tb < state.bodies.length; tb++) {
            if (state.bodies[tb].id === ai.targetBodyId) {
              tgtBody = state.bodies[tb];
              break;
            }
          }
        }
        if (!tgtBody) {
          ai.mode = 'idle';
          ai.targetBodyId = null;
          ai.path = [];
        } else {
          var distToBody = Math.hypot(p.x - tgtBody.x, p.y - tgtBody.y);
          if (distToBody <= 125) {
            ai.waitTimer -= dt;
            p.vx = 0;
            p.vy = 0;
            p.moving = false;
            if (ai.waitTimer <= 0) {
              var reported = actions.reportBody(p.id, tgtBody.id);
              if (reported) {
                ai.mode = 'idle';
                ai.targetBodyId = null;
                return;
              }
              ai.waitTimer = 0.2;
              setDestination(p, tgtBody.x, tgtBody.y, closedDoors);
            } else {
              return;
            }
          } else if (!ai.path || !ai.path.length) {
            setDestination(p, tgtBody.x, tgtBody.y, closedDoors);
          }
        }
      }

      // 2. If witnessed kill or vent, rush to Emergency button!
      if (ai.mode !== 'emergency' && ai.mode !== 'report' && !p.emergencyUsed && state.emergencyCooldown <= 0) {
        var mem = p.memory;
        if (mem && mem.sightings) {
          var sawCrime = false;
          for (var s = mem.sightings.length - 1; s >= 0; s--) {
            if ((mem.sightings[s].kind === 'kill' || mem.sightings[s].kind === 'vent') &&
                (state.elapsedRoundSec - mem.sightings[s].time) < 25) {
              sawCrime = true;
              break;
            }
          }
          if (sawCrime) {
            ai.mode = 'emergency';
            ai.followTargetId = null;
            p.activeVisualTask = false;
            setDestination(p, MapMod.EMERGENCY_BUTTON.x, MapMod.EMERGENCY_BUTTON.y, closedDoors);
          }
        }
      }

      if (ai.mode === 'emergency') {
        if (Math.hypot(p.x - MapMod.EMERGENCY_BUTTON.x, p.y - MapMod.EMERGENCY_BUTTON.y) <= 60) {
          actions.callEmergency(p.id);
          ai.mode = 'idle';
          return;
        }
      }

      // 3. Urgent sabotage reaction (first ~3 slots in list tend to fix)
      var activeSab = state.sabotage ? state.sabotage.active : null;
      if (activeSab && ai.mode !== 'sabotage_fix' && ai.mode !== 'emergency' && ai.mode !== 'report') {
        var slotFactor = (p.slotIndex % 3 === 0) || activeSab === 'reactor' || activeSab === 'o2';
        if (slotFactor && Math.random() < 0.75) {
          var fixSpot = null;
          for (var fs = 0; fs < MapMod.SABOTAGE_FIX_SPOTS.length; fs++) {
            if (MapMod.SABOTAGE_FIX_SPOTS[fs].sabotageId === activeSab) {
              fixSpot = MapMod.SABOTAGE_FIX_SPOTS[fs];
              break;
            }
          }
          if (fixSpot) {
            ai.mode = 'sabotage_fix';
            ai.targetSabId = activeSab;
            ai.followTargetId = null;
            p.activeVisualTask = false;
            setDestination(p, fixSpot.x, fixSpot.y, closedDoors);
          }
        }
      }
    }

    // Impostor CPU combat & sabotage brain (patient, witness-aware, human-like stealth)
    if (p.alive && p.role === 'impostor') {
      var lightsOut = !!(state.sabotage && state.sabotage.active === 'lights');
      var diff = (state.settings && state.settings.difficulty) || 'normal';
      var killSafeRad = lightsOut ? 210 : (diff === 'easy' ? 340 : 460);
      var stalkSafeRad = lightsOut ? 260 : (diff === 'easy' ? 420 : 540);

      ai.sabotageCooldown -= dt;
      if (ai.sabotageCooldown <= 0 && (!state.sabotage || !state.sabotage.active) && state.sabotageCooldown <= 0) {
        ai.sabotageCooldown = 22 + Math.random() * 14;
        var sChoices = ['lights', 'lights', 'reactor', 'o2', 'doors'];
        actions.triggerSabotage(p.id, pick(sChoices), pick(MapMod.ROOMS).id);
      }

      // Manage active cautious stalk: immediately abort if a third player approaches, target escapes, or timer expires
      if (ai.mode === 'hunt') {
        ai.huntTimer -= dt;
        var ht = (state.playersById && ai.huntTargetId) ? state.playersById[ai.huntTargetId] : null;
        var huntBroken = !ht || !ht.alive || ht.role === 'impostor' ||
          p.killCooldown > 0 || state.roundGraceLeft > 0 ||
          ai.huntTimer <= 0 ||
          Math.hypot(ht.x - p.x, ht.y - p.y) > 270 ||
          countNearbyWitnesses(state, p, ht, stalkSafeRad) > 0 ||
          !MapMod.isSegmentWalkable(p.x, p.y, ht.x, ht.y, closedDoors);

        if (huntBroken) {
          ai.mode = 'idle';
          ai.huntTargetId = null;
          ai.path = [];
          ai.killIntentCooldown = 4.0 + Math.random() * 5.0;
        } else {
          ai.huntRepathTimer -= dt;
          if (!ai.path || !ai.path.length || ai.huntRepathTimer <= 0) {
            setDestination(p, ht.x, ht.y, closedDoors);
            ai.huntRepathTimer = 0.35;
          }
        }
      }

      // Look for patient, genuinely isolated kill opportunity
      if (state.roundGraceLeft <= 0 && p.killCooldown <= 0) {
        if (ai.killIntentCooldown > 0) {
          ai.killIntentCooldown = Math.max(0, ai.killIntentCooldown - dt);
        }
        ai.thinkTimer -= dt;

        var bestTarget = null;
        var bestDist = Infinity;
        var protectHumansEarly = (diff === 'easy' && state.elapsedRoundSec < 45);

        for (var j = 0; j < state.players.length; j++) {
          var cand = state.players[j];
          if (!cand.alive || cand.role === 'impostor') continue;
          if (protectHumansEarly && !cand.isCpu) continue;
          var dist = Math.hypot(cand.x - p.x, cand.y - p.y);
          if (dist < bestDist && dist <= 230 && MapMod.isSegmentWalkable(p.x, p.y, cand.x, cand.y, closedDoors)) {
            bestDist = dist;
            bestTarget = cand;
          }
        }

        if (bestTarget) {
          var inOpenCafe = !lightsOut &&
            MapMod.getRoomAt(bestTarget.x, bestTarget.y) === 'cafeteria' &&
            countNearbyWitnesses(state, p, bestTarget, 640) > 0;

          if (bestDist <= 82 && (ai.killIntentCooldown <= 0 || ai.mode === 'hunt')) {
            var witCount = countNearbyWitnesses(state, p, bestTarget, killSafeRad);
            if (witCount === 0 && !inOpenCafe) {
              actions.killPlayer(p.id, bestTarget.id);
              ai.huntTargetId = null;
              ai.huntTimer = 0;
              ai.killIntentCooldown = 3.5 + Math.random() * 5.5;

              // Escape via nearby vent ONLY if nobody is watching the vent; otherwise calmly leave the room
              var nearVent = null;
              for (var v = 0; v < MapMod.VENTS.length; v++) {
                if (Math.hypot(MapMod.VENTS[v].x - p.x, MapMod.VENTS[v].y - p.y) <= 220 &&
                    MapMod.isSegmentWalkable(p.x, p.y, MapMod.VENTS[v].x, MapMod.VENTS[v].y, closedDoors)) {
                  nearVent = MapMod.VENTS[v];
                  break;
                }
              }
              var ventSafe = nearVent && countNearbyWitnesses(state, p, null, lightsOut ? 200 : 380) === 0;
              if (ventSafe && Math.random() < 0.65) {
                ai.ventJumped = false;
                actions.useVent(p.id, nearVent.id);
                ai.waitTimer = 0.55;
              } else {
                var fleeRoom = pick(MapMod.ROOMS);
                ai.mode = 'flee';
                setDestination(p, fleeRoom.center.x, fleeRoom.center.y, closedDoors);
              }
              return;
            }
          } else if (
            bestDist <= 195 &&
            ai.killIntentCooldown <= 0 &&
            ai.thinkTimer <= 0 &&
            ai.mode !== 'flee' &&
            ai.mode !== 'hunt' &&
            ai.mode !== 'work'
          ) {
            ai.thinkTimer = 1.0 + Math.random() * 0.8;
            if (!inOpenCafe && countNearbyWitnesses(state, p, bestTarget, stalkSafeRad) === 0) {
              var engageChance = lightsOut ? 0.82 : 0.52;
              if (Math.random() < engageChance) {
                ai.mode = 'hunt';
                ai.huntTargetId = bestTarget.id;
                ai.huntTimer = 2.2 + Math.random() * 1.2;
                ai.huntRepathTimer = 0.35;
                setDestination(p, bestTarget.x, bestTarget.y, closedDoors);
              } else {
                // Deliberately hold back and keep blending in like a real human impostor
                ai.killIntentCooldown = 2.5 + Math.random() * 3.5;
              }
            }
          }
        }
      }
    }

    // Working at task or sabotage spot
    if (ai.mode === 'work') {
      ai.workTimer -= dt;
      p.vx = 0;
      p.vy = 0;
      p.moving = false;
      if (ai.workTimer <= 0) {
        p.activeVisualTask = false;
        if (p.role === 'crewmate' && ai.targetSpotId) {
          actions.completeTaskSpot(p.id, ai.targetSpotId);
          ai.targetSpotId = null;
        }
        ai.mode = 'idle';
        ai.waitTimer = p.alive ? (1.6 + Math.random() * 1.8) : (2.8 + Math.random() * 2.4);
      }
      return;
    }

    if (ai.waitTimer > 0 && ai.mode === 'idle') {
      ai.waitTimer -= dt;
      p.vx = 0;
      p.vy = 0;
      p.moving = false;
      return;
    }

    // Active buddy / pair following for task-finished crewmates
    if (p.alive && p.role === 'crewmate' && ai.mode === 'follow') {
      var buddy = (state.playersById && ai.followTargetId) ? state.playersById[ai.followTargetId] : null;
      ai.followTimer -= dt;
      if (!buddy || !buddy.alive || buddy.inVent || ai.followTimer <= 0) {
        ai.followTargetId = null;
        ai.mode = 'idle';
        ai.path = [];
        ai.waitTimer = 0.4;
      } else {
        var distBuddy = Math.hypot(buddy.x - p.x, buddy.y - p.y);
        if (distBuddy <= 82 && MapMod.isSegmentWalkable(p.x, p.y, buddy.x, buddy.y, closedDoors)) {
          ai.path = [];
          p.vx = 0;
          p.vy = 0;
          p.moving = false;
          return;
        }
        ai.repathTimer -= dt;
        if (!ai.path || !ai.path.length || ai.repathTimer <= 0) {
          setDestination(p, buddy.x, buddy.y, closedDoors);
          ai.repathTimer = 0.55;
        }
      }
    }

    // Pick new destination if idle
    if (ai.mode !== 'report' && ai.mode !== 'follow' && ai.mode !== 'hunt' && (ai.mode === 'idle' || !ai.path || !ai.path.length)) {
      if (p.role === 'crewmate') {
        // Pick an uncompleted assigned task
        var openTask = null;
        if (p.tasks && p.tasks.length) {
          for (var tk = 0; tk < p.tasks.length; tk++) {
            if (!p.tasks[tk].done) { openTask = p.tasks[tk]; break; }
          }
        }
        if (openTask) {
          // Occasional human-like patrol / checking a room between tasks so CPUs don't speedrun robotic straight lines
          if (p.alive && !ai.justPatrolled && Math.random() < 0.28) {
            var patrolRm = pick(MapMod.ROOMS);
            ai.justPatrolled = true;
            ai.mode = 'wander';
            setDestination(p, patrolRm.center.x + (Math.random() * 140 - 70), patrolRm.center.y + (Math.random() * 140 - 70), closedDoors);
          } else {
            ai.justPatrolled = false;
            var spot = null;
            for (var sp = 0; sp < MapMod.TASK_SPOTS.length; sp++) {
              if (MapMod.TASK_SPOTS[sp].id === openTask.spotId) { spot = MapMod.TASK_SPOTS[sp]; break; }
            }
            if (spot) {
              ai.mode = 'task';
              ai.targetSpotId = spot.id;
              setDestination(p, spot.x, spot.y, closedDoors);
            }
          }
        } else {
          // All tasks finished! Alive crewmates pair up and follow another alive player; ghosts wander.
          var buddyTarget = p.alive ? pickFollowTarget(state, p) : null;
          if (buddyTarget) {
            ai.mode = 'follow';
            ai.followTargetId = buddyTarget.id;
            ai.followTimer = 18 + Math.random() * 14;
            ai.repathTimer = 0.55;
            setDestination(p, buddyTarget.x, buddyTarget.y, closedDoors);
          } else {
            var rm = pick(MapMod.ROOMS);
            ai.mode = 'wander';
            setDestination(p, rm.center.x + (Math.random() * 140 - 70), rm.center.y + (Math.random() * 140 - 70), closedDoors);
          }
        }
      } else {
        // Impostor: pretend to do a task spot
        var fakeSpot = pick(MapMod.TASK_SPOTS);
        ai.mode = 'fake_task';
        ai.targetSpotId = null;
        setDestination(p, fakeSpot.x, fakeSpot.y, closedDoors);
      }
    }

    // Follow waypoint path
    if (ai.path && ai.path.length) {
      var wp = ai.path[0];
      var dx = wp.x - p.x;
      var dy = wp.y - p.y;
      var distWp = Math.hypot(dx, dy);

      if (distWp <= 18) {
        ai.path.shift();
        if (!ai.path.length) {
          // Arrived at final destination!
          if (ai.mode === 'report') {
            // Stay in report mode so the report timer completes and triggers reportBody()
          } else if (ai.mode === 'follow') {
            // Stay paired with buddy and re-check position shortly
            ai.repathTimer = 0.3;
          } else if (ai.mode === 'hunt') {
            ai.huntRepathTimer = 0.2;
          } else if (ai.mode === 'sabotage_fix' && ai.targetSabId) {
            actions.fixSabotage(p.id, ai.targetSabId);
            ai.targetSabId = null;
            ai.mode = 'idle';
            ai.waitTimer = 0.5;
          } else if (ai.mode === 'task') {
            ai.mode = 'work';
            ai.workTimer = 6.0 + Math.random() * 4.0;
            // Activate visual task flag if medscan or asteroids
            if (ai.targetSpotId === 'spot_medscan' || ai.targetSpotId === 'spot_asteroids') {
              p.activeVisualTask = true;
            }
          } else if (ai.mode === 'fake_task') {
            ai.mode = 'work';
            ai.workTimer = 5.0 + Math.random() * 3.5;
          } else {
            ai.mode = 'idle';
            ai.waitTimer = 1.0 + Math.random() * 1.2;
          }
        }
        p.vx = 0;
        p.vy = 0;
        p.moving = false;
        return;
      }

      var nx = dx / distWp;
      var ny = dy / distWp;
      var stepLen = Math.min(distWp, speed * dt);
      var moved = MapMod.moveWithSlide(p.x, p.y, nx * stepLen, ny * stepLen, closedDoors, !p.alive);
      p.x = moved.x;
      p.y = moved.y;
      p.vx = nx * speed;
      p.vy = ny * speed;
      p.lookX = nx;
      p.lookY = ny;
      p.moving = true;
    } else {
      p.vx = 0;
      p.vy = 0;
      p.moving = false;
    }
  }

  var api = {
    stepCpu: stepCpu
  };

  if (typeof module !== 'undefined' && module.exports) {
    module.exports = api;
  }
  root.PBAmongCPU = api;
})(typeof window !== 'undefined' ? window : globalThis);
