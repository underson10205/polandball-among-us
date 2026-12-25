// WebRTC P2P Online Multiplayer Layer (Up to 26 Players: Host 1P + Guests 2P..26P)
// Uses PeerJS Star Topology + Google STUN + BroadcastChannel local same-browser fallback
window.PBAmongNet = (function () {
  'use strict';

  var PEER_PREFIX = 'pbamong26-';
  var MAX_GUESTS = 25;
  var ICE_SERVERS = [
    { urls: 'stun:stun.l.google.com:19302' },
    { urls: 'stun:stun1.l.google.com:19302' },
    { urls: 'stun:stun2.l.google.com:19302' }
  ];

  var peer = null;
  var hostConn = null;
  var guestConns = new Map();
  var bc = null;
  var role = null; // 'host' | 'guest' | null
  var myPid = 0;
  var roomCode = '';
  var connected = false;
  var bcClientId = '';

  var handlers = {
    status: function () {},
    peerJoin: function () {},
    peerLeave: function () {},
    message: function () {},
    error: function () {}
  };

  function on(event, fn) {
    handlers[event] = fn || function () {};
  }

  function genRoomCode() {
    return String(1000 + Math.floor(Math.random() * 9000));
  }

  function allocateGuestPid() {
    for (var pid = 1; pid <= MAX_GUESTS; pid++) {
      if (!guestConns.has(pid)) return pid;
    }
    return -1;
  }

  function getConnectedGuestPids() {
    var out = [];
    guestConns.forEach(function (entry, pid) {
      if (entry.open) out.push(pid);
    });
    return out.sort(function (a, b) { return a - b; });
  }

  function cleanup() {
    if (hostConn) {
      try { hostConn.close(); } catch (e) {}
      hostConn = null;
    }
    guestConns.forEach(function (entry) {
      if (entry.conn) {
        try { entry.conn.close(); } catch (e) {}
      }
    });
    guestConns.clear();
    if (peer) {
      try { peer.destroy(); } catch (e) {}
      peer = null;
    }
    if (bc) {
      try { bc.close(); } catch (e) {}
      bc = null;
    }
    role = null;
    myPid = 0;
    connected = false;
    roomCode = '';
  }

  function hostRoom(customCode) {
    cleanup();
    role = 'host';
    myPid = 0;
    roomCode = customCode || genRoomCode();
    var peerId = PEER_PREFIX + roomCode;

    try {
      bc = new BroadcastChannel('pbamong-' + roomCode);
      bc.onmessage = function (ev) {
        var msg = ev.data;
        if (!msg || msg._from === 'host') return;
        if (msg.type === 'bc_join') {
          var pid = -1;
          guestConns.forEach(function (v, k) {
            if (v.bcClientId === msg.clientId) pid = k;
          });
          if (pid === -1) pid = allocateGuestPid();
          if (pid === -1) {
            bc.postMessage({ _from: 'host', _to: msg.clientId, type: 'room_full' });
            return;
          }
          guestConns.set(pid, {
            conn: null,
            bcClientId: msg.clientId,
            open: true,
            name: msg.name || ((pid + 1) + 'P')
          });
          connected = true;
          bc.postMessage({ _from: 'host', _to: msg.clientId, type: 'bc_welcome', pid: pid });
          handlers.peerJoin(pid, msg.name || ((pid + 1) + 'P'));
          return;
        }
        if (msg.type === 'bc_leave') {
          var delPid = -1;
          guestConns.forEach(function (v, pid) {
            if (v.bcClientId === msg.clientId) delPid = pid;
          });
          if (delPid !== -1) {
            guestConns.delete(delPid);
            handlers.peerLeave(delPid);
          }
          return;
        }
        if (typeof msg._pid === 'number') {
          handlers.message(msg.payload, msg._pid);
        }
      };
    } catch (e) {}

    return new Promise(function (resolve) {
      if (typeof window.Peer === 'undefined') {
        handlers.status('ローカル接続モードで待機中（PeerJS未読込）');
        resolve({ roomCode: roomCode, offline: true });
        return;
      }

      peer = new window.Peer(peerId, {
        debug: 0,
        config: { iceServers: ICE_SERVERS }
      });

      peer.on('open', function () {
        handlers.status('ルーム ' + roomCode + ' を作成しました！参加者を待機中...');
        resolve({ roomCode: roomCode, offline: false });
      });

      peer.on('connection', function (conn) {
        var pid = allocateGuestPid();
        if (pid === -1) {
          conn.on('open', function () {
            conn.send({ type: 'room_full' });
            setTimeout(function () { try { conn.close(); } catch (e) {} }, 300);
          });
          return;
        }

        var entry = { conn: conn, bcClientId: null, open: false, name: (pid + 1) + 'P' };
        guestConns.set(pid, entry);

        conn.on('open', function () {
          entry.open = true;
          connected = true;
          conn.send({ type: 'welcome', pid: pid });
          handlers.peerJoin(pid, entry.name);
        });

        conn.on('data', function (data) {
          if (data && data.type === 'hello') {
            entry.name = data.name || ((pid + 1) + 'P');
            handlers.message(data, pid);
            return;
          }
          handlers.message(data, pid);
        });

        conn.on('close', function () {
          guestConns.delete(pid);
          handlers.peerLeave(pid);
        });

        conn.on('error', function () {
          guestConns.delete(pid);
          handlers.peerLeave(pid);
        });
      });

      peer.on('error', function (err) {
        if (err && err.type === 'unavailable-id') {
          hostRoom(genRoomCode()).then(resolve);
          return;
        }
        handlers.status('ローカル待機モードで待機中（同一ブラウザ接続OK）');
        resolve({ roomCode: roomCode, offline: true });
      });
    });
  }

  function joinRoom(code, playerName) {
    cleanup();
    role = 'guest';
    roomCode = String(code || '').trim();
    bcClientId = 'bc-' + Math.random().toString(36).slice(2, 9);
    var pName = playerName || 'ゲスト';

    return new Promise(function (resolve, reject) {
      var settled = false;
      function done(ok, val) {
        if (settled) return;
        settled = true;
        if (ok) resolve(val);
        else reject(val);
      }

      try {
        bc = new BroadcastChannel('pbamong-' + roomCode);
        bc.onmessage = function (ev) {
          var msg = ev.data;
          if (!msg || msg._from !== 'host') return;
          if (msg._to && msg._to !== bcClientId) return;
          if (msg.type === 'room_full') {
            done(false, new Error('部屋が満員です（最大26人）'));
            return;
          }
          if (msg.type === 'bc_welcome') {
            myPid = msg.pid;
            connected = true;
            if (peer) { try { peer.destroy(); } catch (e) {} peer = null; }
            handlers.status('ルーム ' + roomCode + ' に参加しました（' + (myPid + 1) + 'P）');
            done(true, { pid: myPid, via: 'bc' });
            return;
          }
          if (msg.payload) {
            handlers.message(msg.payload, 0);
          }
        };
        bc.postMessage({ _from: 'guest', type: 'bc_join', clientId: bcClientId, name: pName });
      } catch (e) {}

      setTimeout(function () {
        if (settled) return;
        if (typeof window.Peer === 'undefined') {
          done(false, new Error('PeerJSが読み込まれていません'));
          return;
        }
        handlers.status('ルーム ' + roomCode + ' に接続中...');
        peer = new window.Peer(undefined, {
          debug: 0,
          config: { iceServers: ICE_SERVERS }
        });

        var timeout = setTimeout(function () {
          if (!settled) {
            cleanup();
            done(false, new Error('接続タイムアウト：ルーム番号を確認してください'));
          }
        }, 12000);

        peer.on('open', function () {
          var conn = peer.connect(PEER_PREFIX + roomCode, { reliable: true });
          hostConn = conn;

          conn.on('open', function () {
            conn.send({ type: 'hello', name: pName });
          });

          conn.on('data', function (data) {
            if (!data) return;
            if (data.type === 'room_full') {
              clearTimeout(timeout);
              cleanup();
              done(false, new Error('部屋が満員です（最大26人）'));
              return;
            }
            if (data.type === 'welcome') {
              clearTimeout(timeout);
              myPid = data.pid;
              connected = true;
              handlers.status('ルーム ' + roomCode + ' に参加しました（' + (myPid + 1) + 'P）');
              done(true, { pid: myPid, via: 'peerjs' });
              return;
            }
            handlers.message(data, 0);
          });

          conn.on('close', function () {
            if (connected) {
              connected = false;
              handlers.error('ホストとの接続が切れました');
            }
          });
        });

        peer.on('error', function (err) {
          clearTimeout(timeout);
          if (!settled) {
            cleanup();
            done(false, new Error('ルームが見つかりません: ' + ((err && err.type) || err)));
          }
        });
      }, 280);
    });
  }

  function sendTo(pid, payload) {
    if (role !== 'host') return;
    var entry = guestConns.get(pid);
    if (!entry || !entry.open) return;
    if (entry.conn && entry.conn.open) {
      try { entry.conn.send(payload); } catch (e) {}
    } else if (entry.bcClientId && bc) {
      try { bc.postMessage({ _from: 'host', _to: entry.bcClientId, payload: payload }); } catch (e) {}
    }
  }

  function broadcast(payload) {
    if (role !== 'host') return;
    guestConns.forEach(function (entry) {
      if (!entry.open) return;
      if (entry.conn && entry.conn.open) {
        try { entry.conn.send(payload); } catch (e) {}
      } else if (entry.bcClientId && bc) {
        try { bc.postMessage({ _from: 'host', _to: entry.bcClientId, payload: payload }); } catch (e) {}
      }
    });
  }

  function sendToHost(payload) {
    if (role !== 'guest' || !connected) return;
    if (hostConn && hostConn.open) {
      try { hostConn.send(payload); } catch (e) {}
    } else if (bc) {
      try { bc.postMessage({ _from: 'guest', _pid: myPid, payload: payload }); } catch (e) {}
    }
  }

  return {
    on: on,
    hostRoom: hostRoom,
    joinRoom: joinRoom,
    sendTo: sendTo,
    broadcast: broadcast,
    sendToHost: sendToHost,
    cleanup: cleanup,
    getRole: function () { return role; },
    getMyPid: function () { return myPid; },
    getRoomCode: function () { return roomCode; },
    isConnected: function () { return connected; },
    isHost: function () { return role === 'host' || role === null; },
    getConnectedGuestPids: getConnectedGuestPids
  };
})();
