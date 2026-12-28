/* Realms of Valor — Dual-Transport Multiplayer Client (Global Cloud WebRTC + Local Socket.IO + PWA) */

const Engine = window.RealmsEngine;
const PEER_PREFIX = 'rov-dnd-v1-';
const TILE_SIZE = 56;

let META = { classes: Engine.CLASSES, monsters: Engine.MONSTERS, maps: Engine.MAPS };
let roomState = null;
let myPlayerId = null;
let selectedClassId = 'fighter';
let lobbyMode = 'create'; // 'create' | 'join'
let activeTransport = 'cloud'; // 'cloud' | 'local'
let selectedTargetId = null;
let draggingTokenId = null;
let dragPixelPos = null;

// Transport state
let localSocket = null;
let peerNode = null;
let hostRoomObj = null; // Authoritative room when hosting a Cloud Room
let hostConnections = new Map(); // conn.peer -> { conn, playerId }
let guestHostConn = null;

// PWA install prompt
let deferredInstallPrompt = null;

// DOM Elements
const lobbyScreen = document.getElementById('lobby-screen');
const appShell = document.getElementById('app-shell');
const networkBadge = document.getElementById('network-badge');
const installLobbyBtn = document.getElementById('install-pwa-lobby-btn');
const installTopBtn = document.getElementById('install-pwa-top-btn');
const tabCreate = document.getElementById('tab-create');
const tabJoin = document.getElementById('tab-join');
const joinCodeGroup = document.getElementById('join-code-group');
const roomCodeInput = document.getElementById('room-code-input');
const playerNameInput = document.getElementById('player-name-input');
const roleSelect = document.getElementById('role-select');
const classPickerGroup = document.getElementById('class-picker-group');
const classCardsEl = document.getElementById('class-cards');
const startingMapGroup = document.getElementById('starting-map-group');
const startingMapSelect = document.getElementById('starting-map-select');
const transportSelect = document.getElementById('transport-select');
const lobbyForm = document.getElementById('lobby-form');
const lobbySubmitBtn = document.getElementById('lobby-submit-btn');
const lobbyError = document.getElementById('lobby-error');

const mapSubtitle = document.getElementById('map-subtitle');
const modeIndicator = document.getElementById('mode-indicator');
const roomCodeDisplay = document.getElementById('room-code-display');
const copyInviteBtn = document.getElementById('copy-invite-btn');
const longRestBtn = document.getElementById('long-rest-btn');
const onlineCountEl = document.getElementById('online-count');
const partyListEl = document.getElementById('party-list');

const heroSheetSection = document.getElementById('hero-sheet-section');
const sheetTitle = document.getElementById('sheet-title');
const sheetAc = document.getElementById('sheet-ac');
const sheetHpText = document.getElementById('sheet-hp-text');
const sheetHpFill = document.getElementById('sheet-hp-fill');
const statBlocksEl = document.getElementById('stat-blocks');
const abilitiesListEl = document.getElementById('abilities-list');
const goldInput = document.getElementById('gold-input');
const notesInput = document.getElementById('notes-input');

const dmMapSelect = document.getElementById('dm-map-select');
const changeMapBtn = document.getElementById('change-map-btn');
const dmMonsterSelect = document.getElementById('dm-monster-select');
const spawnMonsterBtn = document.getElementById('spawn-monster-btn');
const fogToggle = document.getElementById('fog-toggle');
const fogSlider = document.getElementById('fog-slider');
const fogColsVal = document.getElementById('fog-cols-val');

const combatStatusBadge = document.getElementById('combat-status-badge');
const initiativeOrderEl = document.getElementById('initiative-order');
const startCombatBtn = document.getElementById('start-combat-btn');
const nextTurnBtn = document.getElementById('next-turn-btn');
const monsterAiBtn = document.getElementById('monster-ai-btn');
const endCombatBtn = document.getElementById('end-combat-btn');
const targetIndicator = document.getElementById('target-indicator');
const selectedTokenActions = document.getElementById('selected-token-actions');
const deleteMonsterBtn = document.getElementById('delete-monster-btn');

const canvas = document.getElementById('battlemap');
const ctx = canvas.getContext('2d');

const chronicleLog = document.getElementById('chronicle-log');
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');
const customDiceForm = document.getElementById('custom-dice-form');
const customDiceInput = document.getElementById('custom-dice-input');

// ==========================================
// PWA SERVICE WORKER & INSTALL BUTTON
// ==========================================
if ('serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => {});
  });
}

window.addEventListener('beforeinstallprompt', (e) => {
  e.preventDefault();
  deferredInstallPrompt = e;
  installLobbyBtn.classList.remove('hidden');
  installTopBtn.classList.remove('hidden');
});

async function triggerPwaInstall() {
  if (!deferredInstallPrompt) return;
  deferredInstallPrompt.prompt();
  await deferredInstallPrompt.userChoice;
  deferredInstallPrompt = null;
  installLobbyBtn.classList.add('hidden');
  installTopBtn.classList.add('hidden');
}

installLobbyBtn.addEventListener('click', triggerPwaInstall);
installTopBtn.addEventListener('click', triggerPwaInstall);

// Mobile bottom/top tabs
document.querySelectorAll('.mob-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.mob-tab').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    const targetPane = tab.dataset.pane;
    document.getElementById('pane-map').classList.toggle('active-pane', targetPane === 'map');
    document.getElementById('pane-sheet').classList.toggle('active-pane', targetPane === 'sheet');
    document.getElementById('pane-log').classList.toggle('active-pane', targetPane === 'log');
  });
});

// ==========================================
// INITIALIZATION & TRANSPORT DETECTION
// ==========================================
async function init() {
  renderClassCards();
  populateSelects();

  const savedName = localStorage.getItem('rov_player_name');
  if (savedName) playerNameInput.value = savedName;

  // Check if local Node Socket.IO server is present
  let hasLocalServer = false;
  try {
    const ctrl = new AbortController();
    const timer = setTimeout(() => ctrl.abort(), 1200);
    const r = await fetch('./api/meta', { signal: ctrl.signal });
    clearTimeout(timer);
    if (r.ok) {
      hasLocalServer = true;
      await loadScriptOnce('./socket.io/socket.io.js');
    }
  } catch {
    hasLocalServer = false;
  }

  if (!hasLocalServer) {
    // Running on GitHub Pages / static cloud PWA — remove LAN option and use Cloud WebRTC automatically
    const localOpt = transportSelect.querySelector('option[value="local"]');
    if (localOpt) localOpt.remove();
    transportSelect.value = 'cloud';
    networkBadge.textContent = '🌐 Global Cloud App Ready';
  } else {
    networkBadge.textContent = '🌐 Cloud + 🏠 Local Server Ready';
  }

  const params = new URLSearchParams(window.location.search);
  const invitedRoom = params.get('room');
  const invitedMode = params.get('net');
  const preClass = params.get('class');
  const preMap = params.get('map');
  const preMode = params.get('mode');
  if (preClass && META.classes[preClass]) {
    selectedClassId = preClass;
    renderClassCards();
  }
  if (preMap && META.maps[preMap]) {
    startingMapSelect.value = preMap;
  }
  if (invitedMode === 'local' && hasLocalServer) {
    transportSelect.value = 'local';
  } else if (invitedMode === 'cloud') {
    transportSelect.value = 'cloud';
  }
  if (preMode === 'join') {
    setLobbyMode('join');
  }
  if (invitedRoom) {
    setLobbyMode('join');
    roomCodeInput.value = invitedRoom.toUpperCase();
  }
}

function loadScriptOnce(src) {
  return new Promise((resolve) => {
    const s = document.createElement('script');
    s.src = src;
    s.onload = () => resolve(true);
    s.onerror = () => resolve(false);
    document.head.appendChild(s);
  });
}

function setLobbyMode(mode) {
  lobbyMode = mode;
  tabCreate.classList.toggle('active', mode === 'create');
  tabJoin.classList.toggle('active', mode === 'join');
  joinCodeGroup.classList.toggle('hidden', mode === 'create');
  startingMapGroup.classList.toggle('hidden', mode === 'join');
}

tabCreate.addEventListener('click', () => setLobbyMode('create'));
tabJoin.addEventListener('click', () => setLobbyMode('join'));

roleSelect.addEventListener('change', () => {
  classPickerGroup.classList.toggle('hidden', roleSelect.value === 'dm');
});

function renderClassCards() {
  classCardsEl.innerHTML = '';
  Object.values(META.classes).forEach((cls) => {
    const div = document.createElement('div');
    div.className = `class-card ${cls.id === selectedClassId ? 'selected' : ''}`;
    div.innerHTML = `
      <div class="class-card-top">
        <span>${cls.icon}</span>
        <span>${cls.name}</span>
      </div>
      <div class="class-card-meta">❤️ ${cls.maxHp} HP &bull; 🛡️ AC ${cls.ac}</div>
    `;
    div.addEventListener('click', () => {
      selectedClassId = cls.id;
      renderClassCards();
    });
    classCardsEl.appendChild(div);
  });
}

function populateSelects() {
  startingMapSelect.innerHTML = '';
  dmMapSelect.innerHTML = '';
  Object.values(META.maps).forEach((m) => {
    startingMapSelect.add(new Option(m.name, m.id));
    dmMapSelect.add(new Option(m.name, m.id));
  });

  dmMonsterSelect.innerHTML = '';
  Object.values(META.monsters).forEach((mon) => {
    dmMonsterSelect.add(new Option(`${mon.icon} ${mon.name} (HP ${mon.maxHp})`, mon.type));
  });
}

// ==========================================
// UNIFIED ACTION DISPATCHER (CLOUD P2P OR LOCAL SOCKET.IO)
// ==========================================
function sendGameAction(action, payload = {}) {
  if (activeTransport === 'local' && localSocket) {
    localSocket.emit(action, payload);
    return;
  }

  // Cloud WebRTC mode
  if (hostRoomObj) {
    // We are the Room Host
    if (Engine.applyRoomAction(hostRoomObj, myPlayerId, action, payload)) {
      broadcastCloudState();
    }
  } else if (guestHostConn && guestHostConn.open) {
    // We are a Guest sending an action to the Room Host
    guestHostConn.send({ type: 'action', action, payload });
  }
}

function broadcastCloudState() {
  if (!hostRoomObj) return;
  const serialized = Engine.serializeRoom(hostRoomObj);
  onReceiveRoomState(serialized);
  for (const { conn } of hostConnections.values()) {
    if (conn.open) {
      conn.send({ type: 'room_state', state: serialized });
    }
  }
}

function onReceiveRoomState(state) {
  const prevLogLen = roomState ? roomState.log.length : 0;
  roomState = state;
  if (selectedTargetId && !roomState.tokens[selectedTargetId]) {
    selectedTargetId = null;
  }
  renderAll(state.log.length > prevLogLen);
}

// ==========================================
// JOIN / CREATE ROOM HANDLERS
// ==========================================
lobbyForm.addEventListener('submit', async (e) => {
  e.preventDefault();
  lobbyError.classList.add('hidden');

  const playerName = playerNameInput.value.trim() || 'Adventurer';
  localStorage.setItem('rov_player_name', playerName);

  if (!sessionStorage.getItem('rov_tab_player_id')) {
    sessionStorage.setItem('rov_tab_player_id', `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
  }
  myPlayerId = sessionStorage.getItem('rov_tab_player_id');
  activeTransport = transportSelect.value;

  lobbySubmitBtn.disabled = true;
  lobbySubmitBtn.textContent = '✨ Opening Portal...';

  try {
    if (activeTransport === 'local') {
      await startLocalSocketSession(playerName);
    } else {
      await startCloudPeerSession(playerName);
    }
  } catch (err) {
    lobbyError.textContent = err.message || String(err);
    lobbyError.classList.remove('hidden');
  } finally {
    lobbySubmitBtn.disabled = false;
    lobbySubmitBtn.textContent = '⚔️ Enter the Realm';
  }
});

function enterTabletopUI(roomCode) {
  const url = new URL(window.location.href);
  url.searchParams.set('room', roomCode);
  url.searchParams.set('net', activeTransport);
  window.history.replaceState({}, '', url);

  modeIndicator.textContent = activeTransport === 'cloud' ? '🌐 CLOUD' : '🏠 LAN';
  lobbyScreen.classList.add('hidden');
  appShell.classList.remove('hidden');
  renderAll(true);
}

function startLocalSocketSession(playerName) {
  return new Promise((resolve, reject) => {
    if (typeof window.io !== 'function') {
      reject(new Error('Local Wi-Fi server not reachable. Switch Multiplayer Mode to "Internet Cloud Room"!'));
      return;
    }
    if (!localSocket) {
      localSocket = window.io();
      localSocket.on('room_state', onReceiveRoomState);
    }
    localSocket.emit(
      'join_room',
      {
        mode: lobbyMode,
        roomCode: roomCodeInput.value.trim().toUpperCase(),
        playerId: myPlayerId,
        playerName,
        role: roleSelect.value,
        classId: selectedClassId,
        mapId: startingMapSelect.value
      },
      (resp) => {
        if (!resp || !resp.ok) {
          reject(new Error(resp?.error || 'Could not join local room.'));
          return;
        }
        myPlayerId = resp.playerId;
        roomState = resp.state;
        enterTabletopUI(resp.roomCode);
        resolve();
      }
    );
  });
}

function startCloudPeerSession(playerName) {
  return new Promise((resolve, reject) => {
    if (typeof window.Peer !== 'function') {
      reject(new Error('Cloud signaling library failed to load. Check your internet connection or use Local Wi-Fi mode.'));
      return;
    }

    if (peerNode) {
      try { peerNode.destroy(); } catch {}
      peerNode = null;
    }

    if (lobbyMode === 'create') {
      const code = Engine.generateRoomCode();
      const hostPeerId = `${PEER_PREFIX}${code}`;
      peerNode = new window.Peer(hostPeerId);

      const timeout = setTimeout(() => {
        reject(new Error('Timed out connecting to global room broker. Try again!'));
      }, 12000);

      peerNode.on('open', () => {
        clearTimeout(timeout);
        hostRoomObj = Engine.createRoomState(code, startingMapSelect.value || 'tavern');
        Engine.joinPlayerToRoom(hostRoomObj, {
          playerId: myPlayerId,
          playerName,
          role: roleSelect.value,
          classId: selectedClassId
        });

        peerNode.on('connection', (conn) => {
          conn.on('data', (msg) => handleHostIncomingMessage(conn, msg));
          conn.on('close', () => {
            const info = hostConnections.get(conn.peer);
            if (info && hostRoomObj?.players[info.playerId]) {
              hostRoomObj.players[info.playerId].online = false;
              hostConnections.delete(conn.peer);
              broadcastCloudState();
            }
          });
        });

        roomState = Engine.serializeRoom(hostRoomObj);
        enterTabletopUI(code);
        resolve();
      });

      peerNode.on('error', (err) => {
        clearTimeout(timeout);
        reject(new Error(`Cloud room error: ${err.type || err.message}`));
      });
    } else {
      const code = roomCodeInput.value.trim().toUpperCase();
      if (!code) {
        reject(new Error('Enter your friend’s 5-character Room Code first!'));
        return;
      }

      peerNode = new window.Peer();
      const timeout = setTimeout(() => {
        reject(new Error(`Could not find active Cloud Room "${code}". Make sure the room host has the table open!`));
      }, 12000);

      peerNode.on('open', () => {
        const conn = peerNode.connect(`${PEER_PREFIX}${code}`, { reliable: true });
        guestHostConn = conn;

        conn.on('open', () => {
          conn.send({
            type: 'join',
            playerId: myPlayerId,
            playerName,
            role: roleSelect.value,
            classId: selectedClassId
          });
        });

        conn.on('data', (msg) => {
          if (msg?.type === 'welcome') {
            clearTimeout(timeout);
            myPlayerId = msg.playerId;
            roomState = msg.state;
            enterTabletopUI(code);
            resolve();
          } else if (msg?.type === 'room_state') {
            onReceiveRoomState(msg.state);
          }
        });

        conn.on('error', (err) => {
          clearTimeout(timeout);
          reject(new Error(err.message || 'Connection to host failed.'));
        });
      });

      peerNode.on('error', (err) => {
        clearTimeout(timeout);
        if (err.type === 'peer-unavailable') {
          reject(new Error(`Room "${code}" was not found online. Check the code and ensure the host tab/app is open!`));
        } else {
          reject(new Error(`Network error: ${err.type || err.message}`));
        }
      });
    }
  });
}

function handleHostIncomingMessage(conn, msg) {
  if (!hostRoomObj || !msg) return;
  if (msg.type === 'join') {
    const pid = Engine.joinPlayerToRoom(hostRoomObj, {
      playerId: msg.playerId,
      playerName: msg.playerName,
      role: msg.role,
      classId: msg.classId
    });
    hostConnections.set(conn.peer, { conn, playerId: pid });
    conn.send({
      type: 'welcome',
      playerId: pid,
      state: Engine.serializeRoom(hostRoomObj)
    });
    broadcastCloudState();
  } else if (msg.type === 'action') {
    const info = hostConnections.get(conn.peer);
    if (!info) return;
    if (Engine.applyRoomAction(hostRoomObj, info.playerId, msg.action, msg.payload)) {
      broadcastCloudState();
    }
  }
}

// ==========================================
// RENDERING
// ==========================================
function getMyPlayer() {
  return roomState?.players?.[myPlayerId] || null;
}

function getMyHeroToken() {
  const me = getMyPlayer();
  if (!me) return null;
  if (me.tokenId && roomState.tokens[me.tokenId]) return roomState.tokens[me.tokenId];
  if (selectedTargetId && roomState.tokens[selectedTargetId]) return roomState.tokens[selectedTargetId];
  return Object.values(roomState.tokens).find((t) => t.kind === 'hero') || null;
}

function renderAll(scrollToBottom = false) {
  if (!roomState) return;
  roomCodeDisplay.textContent = roomState.code;
  mapSubtitle.textContent = roomState.map.name;
  dmMapSelect.value = roomState.mapId;

  fogToggle.checked = Boolean(roomState.fogEnabled);
  fogSlider.value = roomState.revealedCols;
  fogColsVal.textContent = roomState.revealedCols;

  renderParty();
  renderCharacterSheet();
  renderCombatHeader();
  renderTargetPill();
  renderLog(scrollToBottom);
  drawBattlemap();
}

function renderParty() {
  const players = Object.values(roomState.players);
  const online = players.filter((p) => p.online).length;
  onlineCountEl.textContent = `${online} online`;

  partyListEl.innerHTML = '';
  players.forEach((p) => {
    const tok = p.tokenId ? roomState.tokens[p.tokenId] : null;
    const row = document.createElement('div');
    row.className = 'party-member';
    const roleTag = p.role === 'dm' ? '👑 DM' : tok ? `${tok.icon} ${tok.hp}/${tok.maxHp} HP` : 'Hero';
    row.innerHTML = `
      <span><span class="dot ${p.online ? 'online' : 'offline'}"></span><strong>${escapeHtml(p.name)}</strong> ${p.id === myPlayerId ? '(You)' : ''}</span>
      <span>${roleTag}</span>
    `;
    if (tok) {
      row.addEventListener('click', () => {
        selectedTargetId = tok.id;
        renderAll();
      });
    }
    partyListEl.appendChild(row);
  });
}

function renderCharacterSheet() {
  const hero = getMyHeroToken();
  if (!hero) {
    heroSheetSection.classList.add('hidden');
    return;
  }
  heroSheetSection.classList.remove('hidden');

  sheetTitle.textContent = `${hero.icon} ${hero.name}`;
  const totalAc = hero.ac + (hero.tempAc || 0);
  sheetAc.textContent = `🛡️ AC ${totalAc}`;
  sheetHpText.textContent = `${hero.hp} / ${hero.maxHp}`;
  const pct = Math.max(0, Math.min(100, (hero.hp / hero.maxHp) * 100));
  sheetHpFill.style.width = `${pct}%`;
  sheetHpFill.style.background = pct < 30
    ? 'linear-gradient(90deg, #c92a2a, #ff6b6b)'
    : pct < 60
      ? 'linear-gradient(90deg, #e67700, #ffd43b)'
      : 'linear-gradient(90deg, #2fb36c, #5be397)';

  statBlocksEl.innerHTML = '';
  const stats = hero.stats || { STR: 0, DEX: 0, CON: 0, INT: 0, WIS: 0, CHA: 0 };
  Object.entries(stats).forEach(([stat, mod]) => {
    const box = document.createElement('div');
    box.className = 'stat-box';
    box.title = `Roll ${stat} Check (1d20${mod >= 0 ? `+${mod}` : mod})`;
    box.innerHTML = `
      <div class="stat-name">${stat}</div>
      <div class="stat-mod">${mod >= 0 ? `+${mod}` : mod}</div>
    `;
    box.addEventListener('click', () => {
      sendGameAction('roll_dice', { formula: `1d20${mod >= 0 ? `+${mod}` : mod}`, label: `${stat} Check` });
    });
    statBlocksEl.appendChild(box);
  });

  abilitiesListEl.innerHTML = '';
  (hero.abilities || []).forEach((ab) => {
    const usesLeft = typeof ab.uses === 'number' ? (hero.usesLeft?.[ab.id] ?? ab.uses) : null;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ability-btn';
    btn.disabled = (usesLeft !== null && usesLeft <= 0) || hero.hp <= 0;
    btn.innerHTML = `
      <div class="ability-top">
        <span>${ab.name}</span>
        <span>${usesLeft !== null ? `${usesLeft}/${ab.uses} uses` : 'At-Will'}</span>
      </div>
      <div class="ability-desc">${ab.desc}</div>
    `;
    btn.addEventListener('click', () => {
      sendGameAction('use_ability', {
        actorTokenId: hero.id,
        abilityId: ab.id,
        targetTokenId: selectedTargetId
      });
    });
    abilitiesListEl.appendChild(btn);
  });

  if (document.activeElement !== goldInput && typeof hero.gold === 'number') goldInput.value = hero.gold;
  if (document.activeElement !== notesInput && typeof hero.notes === 'string') notesInput.value = hero.notes;
}

function renderCombatHeader() {
  if (roomState.inCombat) {
    combatStatusBadge.textContent = `⚔️ Round ${roomState.round}`;
    combatStatusBadge.classList.add('active');
    startCombatBtn.classList.add('hidden');
    nextTurnBtn.classList.remove('hidden');
    endCombatBtn.classList.remove('hidden');
  } else {
    combatStatusBadge.textContent = '🧭 Exploration';
    combatStatusBadge.classList.remove('active');
    startCombatBtn.classList.remove('hidden');
    nextTurnBtn.classList.add('hidden');
    endCombatBtn.classList.add('hidden');
  }

  initiativeOrderEl.innerHTML = '';
  roomState.initiative.forEach((item, idx) => {
    const tok = roomState.tokens[item.tokenId];
    if (!tok || tok.hp <= 0) return;
    const chip = document.createElement('div');
    chip.className = `init-chip ${idx === roomState.turnIndex ? 'current-turn' : ''}`;
    chip.textContent = `${item.icon} ${item.name} (${item.initiative})`;
    chip.addEventListener('click', () => {
      selectedTargetId = tok.id;
      renderAll();
    });
    initiativeOrderEl.appendChild(chip);
  });
}

function renderTargetPill() {
  const target = selectedTargetId ? roomState.tokens[selectedTargetId] : null;
  if (!target) {
    targetIndicator.innerHTML = '🎯 Target: <strong>None (tap any token)</strong>';
    selectedTokenActions.classList.add('hidden');
  } else {
    targetIndicator.innerHTML = `🎯 Target: <strong>${target.icon} ${escapeHtml(target.name)}</strong> (${target.hp}/${target.maxHp} HP, AC ${target.ac + (target.tempAc || 0)})`;
    selectedTokenActions.classList.toggle('hidden', target.kind !== 'monster');
  }
}

function renderLog(scrollToBottom) {
  chronicleLog.innerHTML = '';
  roomState.log.forEach((entry) => {
    const div = document.createElement('div');
    div.className = `log-item ${entry.kind || ''} ${entry.crit ? 'crit' : ''}`;
    let bodyHtml = escapeHtml(entry.text);
    if (entry.kind === 'roll') {
      const badge = entry.crit ? ' 🌟 NAT 20!' : entry.fumble ? ' 💀 NAT 1!' : '';
      bodyHtml = `🎲 Rolled <strong>${escapeHtml(entry.label || entry.formula)}</strong>: <span class="roll-total-pill">${entry.total}${badge}</span> <span style="opacity:0.75;font-size:0.74rem">[${escapeHtml(entry.breakdown)}]</span>`;
    }
    div.innerHTML = `
      <div class="log-meta">
        <strong>${escapeHtml(entry.author || 'System')}</strong>
        <span>${entry.time || ''}</span>
      </div>
      <div>${bodyHtml}</div>
    `;
    chronicleLog.appendChild(div);
  });
  if (scrollToBottom) chronicleLog.scrollTop = chronicleLog.scrollHeight;
}

// ==========================================
// BATTLEMAP CANVAS & POINTER/TOUCH EVENTS
// ==========================================
const THEMES = {
  tavern: { floorA: '#4a3525', floorB: '#422f20', wall: '#241811', hazard: '#d95b26', cover: '#6e4e32' },
  crypt:  { floorA: '#2a2d38', floorB: '#242731', wall: '#13151c', hazard: '#245c6e', cover: '#464b5e' },
  forest: { floorA: '#294228', floorB: '#243b23', wall: '#1b291a', hazard: '#2874a6', cover: '#1e5631' },
  lair:   { floorA: '#2e2226', floorB: '#261b1f', wall: '#140d10', hazard: '#e8590c', cover: '#4a3036' }
};

function drawBattlemap() {
  if (!roomState) return;
  const map = roomState.map;
  const pal = THEMES[map.theme] || THEMES.tavern;

  ctx.clearRect(0, 0, canvas.width, canvas.height);

  for (let y = 0; y < map.rows; y++) {
    for (let x = 0; x < map.cols; x++) {
      const px = x * TILE_SIZE;
      const py = y * TILE_SIZE;
      const tile = map.tiles[y][x];

      ctx.fillStyle = (x + y) % 2 === 0 ? pal.floorA : pal.floorB;
      ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);

      if (tile === 1) {
        ctx.fillStyle = pal.wall;
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.strokeRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      } else if (tile === 2) {
        ctx.fillStyle = pal.hazard;
        ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
      } else if (tile === 3) {
        ctx.fillStyle = pal.cover;
        ctx.beginPath();
        ctx.roundRect(px + 8, py + 8, TILE_SIZE - 16, TILE_SIZE - 16, 8);
        ctx.fill();
      } else if (tile === 4) {
        ctx.font = '24px serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🧰', px + TILE_SIZE / 2, py + TILE_SIZE / 2);
      }

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.08)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px, py, TILE_SIZE, TILE_SIZE);
    }
  }

  const activeCombatTokenId =
    roomState.inCombat && roomState.initiative[roomState.turnIndex]
      ? roomState.initiative[roomState.turnIndex].tokenId
      : null;

  const me = getMyPlayer();
  Object.values(roomState.tokens).forEach((tok) => {
    if (roomState.fogEnabled && me?.role !== 'dm' && tok.kind === 'monster' && tok.x >= roomState.revealedCols) {
      return;
    }

    const isDragging = draggingTokenId === tok.id && dragPixelPos;
    const cx = isDragging ? dragPixelPos.x : tok.x * TILE_SIZE + TILE_SIZE / 2;
    const cy = isDragging ? dragPixelPos.y : tok.y * TILE_SIZE + TILE_SIZE / 2;
    const radius = TILE_SIZE * 0.39;

    if (selectedTargetId === tok.id) {
      ctx.save();
      ctx.strokeStyle = '#ff6b6b';
      ctx.lineWidth = 3;
      ctx.setLineDash([6, 4]);
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 6, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    if (activeCombatTokenId === tok.id) {
      ctx.save();
      ctx.strokeStyle = '#ffd43b';
      ctx.lineWidth = 3.5;
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 3, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    ctx.save();
    ctx.globalAlpha = tok.hp <= 0 ? 0.42 : 1;
    ctx.fillStyle = tok.color || '#4c6ef5';
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.lineWidth = tok.ownerId === myPlayerId ? 3 : 2;
    ctx.strokeStyle = tok.ownerId === myPlayerId ? '#ffd43b' : '#ffffff';
    ctx.stroke();

    ctx.font = '23px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tok.hp <= 0 ? '💀' : tok.icon, cx, cy);
    ctx.restore();

    const barW = TILE_SIZE - 12;
    const barH = 5;
    const bx = cx - barW / 2;
    const by = cy - radius - 9;
    ctx.fillStyle = 'rgba(0, 0, 0, 0.75)';
    ctx.fillRect(bx, by, barW, barH);
    const hpRatio = Math.max(0, Math.min(1, tok.hp / tok.maxHp));
    ctx.fillStyle = tok.kind === 'monster' ? '#fa5252' : '#40c057';
    ctx.fillRect(bx, by, barW * hpRatio, barH);

    ctx.font = 'bold 10px "Segoe UI", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#f8f9fa';
    ctx.shadowColor = 'rgba(0,0,0,0.9)';
    ctx.shadowBlur = 4;
    ctx.fillText(tok.name.slice(0, 14), cx, cy + radius + 10);
    ctx.shadowBlur = 0;
  });

  if (roomState.fogEnabled && roomState.revealedCols < map.cols) {
    const fogX = roomState.revealedCols * TILE_SIZE;
    ctx.fillStyle = me?.role === 'dm' ? 'rgba(10, 8, 16, 0.45)' : 'rgba(9, 7, 14, 0.94)';
    ctx.fillRect(fogX, 0, canvas.width - fogX, canvas.height);
  }
}

function getCanvasCoords(evt) {
  const rect = canvas.getBoundingClientRect();
  const scaleX = canvas.width / rect.width;
  const scaleY = canvas.height / rect.height;
  const px = (evt.clientX - rect.left) * scaleX;
  const py = (evt.clientY - rect.top) * scaleY;
  return { px, py, gx: Math.floor(px / TILE_SIZE), gy: Math.floor(py / TILE_SIZE) };
}

function canMoveToken(tok) {
  const me = getMyPlayer();
  if (!me || !tok) return false;
  const hasDm = Object.values(roomState.players).some((p) => p.role === 'dm' && p.online);
  return me.role === 'dm' || tok.ownerId === myPlayerId || (!hasDm && tok.kind === 'monster');
}

// Unified Pointer Events work seamlessly across Mouse, Pen, iOS Touch, and Android Touch!
canvas.addEventListener('pointerdown', (evt) => {
  if (!roomState) return;
  const { px, py, gx, gy } = getCanvasCoords(evt);
  const clicked = Object.values(roomState.tokens).find((t) => t.x === gx && t.y === gy);

  if (clicked) {
    selectedTargetId = clicked.id;
    if (canMoveToken(clicked)) {
      draggingTokenId = clicked.id;
      dragPixelPos = { x: px, y: py };
      try { canvas.setPointerCapture(evt.pointerId); } catch {}
    }
    renderAll();
  } else {
    // Tapping an empty tile on mobile moves your own hero token if within 1 step or when no drag!
    const me = getMyPlayer();
    const myTok = me?.tokenId ? roomState.tokens[me.tokenId] : null;
    if (evt.pointerType === 'touch' && myTok && canMoveToken(myTok)) {
      sendGameAction('move_token', { tokenId: myTok.id, x: gx, y: gy });
    }
  }
});

canvas.addEventListener('pointermove', (evt) => {
  if (!draggingTokenId) return;
  const { px, py } = getCanvasCoords(evt);
  dragPixelPos = { x: px, y: py };
  drawBattlemap();
});

canvas.addEventListener('pointerup', (evt) => {
  if (!draggingTokenId) return;
  try { canvas.releasePointerCapture(evt.pointerId); } catch {}
  const { gx, gy } = getCanvasCoords(evt);
  const tok = roomState?.tokens?.[draggingTokenId];
  if (tok && (tok.x !== gx || tok.y !== gy)) {
    sendGameAction('move_token', { tokenId: draggingTokenId, x: gx, y: gy });
  }
  draggingTokenId = null;
  dragPixelPos = null;
  drawBattlemap();
});

window.addEventListener('keydown', (evt) => {
  if (!roomState || ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement?.tagName)) return;
  const me = getMyPlayer();
  const tok = me?.tokenId ? roomState.tokens[me.tokenId] : (selectedTargetId ? roomState.tokens[selectedTargetId] : null);
  if (!tok || !canMoveToken(tok)) return;
  const dirs = { ArrowUp: [0, -1], KeyW: [0, -1], ArrowDown: [0, 1], KeyS: [0, 1], ArrowLeft: [-1, 0], KeyA: [-1, 0], ArrowRight: [1, 0], KeyD: [1, 0] };
  const d = dirs[evt.code];
  if (d) {
    evt.preventDefault();
    sendGameAction('move_token', { tokenId: tok.id, x: tok.x + d[0], y: tok.y + d[1] });
  }
});

// ==========================================
// UI CONTROLS & NATIVE SHARE SHEET
// ==========================================
copyInviteBtn.addEventListener('click', async () => {
  const basePath = window.location.pathname.endsWith('/')
    ? `${window.location.pathname}play.html`
    : window.location.pathname;
  const url = `${window.location.origin}${basePath}?room=${roomState.code}&net=${activeTransport}`;
  if (navigator.share) {
    try {
      await navigator.share({
        title: 'Join my D&D Party in Realms of Valor!',
        text: `Join my D&D table with Room Code: ${roomState.code}`,
        url
      });
      return;
    } catch {}
  }
  try {
    await navigator.clipboard.writeText(url);
    copyInviteBtn.textContent = 'Copied!';
    setTimeout(() => { copyInviteBtn.textContent = 'Share Invite'; }, 1800);
  } catch {
    prompt('Share this link with your friends:', url);
  }
});

longRestBtn.addEventListener('click', () => sendGameAction('long_rest'));

document.querySelectorAll('.mini-hp-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const hero = getMyHeroToken();
    if (!hero) return;
    sendGameAction('adjust_hp', { tokenId: hero.id, delta: parseInt(btn.dataset.hpDelta, 10) });
  });
});

goldInput.addEventListener('change', () => {
  const hero = getMyHeroToken();
  if (!hero) return;
  sendGameAction('update_notes', { tokenId: hero.id, gold: parseInt(goldInput.value, 10) || 0 });
});

notesInput.addEventListener('change', () => {
  const hero = getMyHeroToken();
  if (!hero) return;
  sendGameAction('update_notes', { tokenId: hero.id, notes: notesInput.value });
});

document.querySelectorAll('.die-btn').forEach((btn) => {
  btn.addEventListener('click', () => sendGameAction('roll_dice', { formula: btn.dataset.die }));
});

customDiceForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = customDiceInput.value.trim();
  if (!f) return;
  sendGameAction('roll_dice', { formula: f });
});

chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = chatInput.value.trim();
  if (!text) return;
  const me = getMyPlayer();
  sendGameAction('chat_message', { text, kind: me?.role === 'dm' ? 'narration' : 'chat' });
  chatInput.value = '';
});

startCombatBtn.addEventListener('click', () => sendGameAction('start_combat'));
nextTurnBtn.addEventListener('click', () => sendGameAction('next_turn', { autoMonster: true }));
monsterAiBtn.addEventListener('click', () => {
  const target = selectedTargetId && roomState.tokens[selectedTargetId]?.kind === 'monster' ? selectedTargetId : null;
  sendGameAction('run_monster_ai', { tokenId: target });
});
endCombatBtn.addEventListener('click', () => sendGameAction('end_combat'));

changeMapBtn.addEventListener('click', () => sendGameAction('change_map', { mapId: dmMapSelect.value }));
spawnMonsterBtn.addEventListener('click', () => sendGameAction('spawn_monster', { monsterType: dmMonsterSelect.value }));
deleteMonsterBtn.addEventListener('click', () => {
  if (selectedTargetId) {
    sendGameAction('remove_token', { tokenId: selectedTargetId });
    selectedTargetId = null;
  }
});

fogToggle.addEventListener('change', () => {
  sendGameAction('toggle_fog', { fogEnabled: fogToggle.checked, revealedCols: parseInt(fogSlider.value, 10) });
});

fogSlider.addEventListener('input', () => {
  fogColsVal.textContent = fogSlider.value;
  sendGameAction('toggle_fog', { fogEnabled: fogToggle.checked, revealedCols: parseInt(fogSlider.value, 10) });
});

function escapeHtml(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

init();
