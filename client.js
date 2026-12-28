/* Realms of Valor — Dual-Transport Multiplayer Client
   Global Cloud WebRTC + Local Socket.IO + PWA + iPad Drawer + Touch D-Pad + VFX + SFX */

const Engine = window.RealmsEngine;
const SFX = window.RealmsSFX;
const PEER_PREFIX = 'rov-dnd-v1-';
const TILE_SIZE = 56;

let META = { classes: Engine.CLASSES, monsters: Engine.MONSTERS, maps: Engine.MAPS, worlds: Engine.WORLDS };
let roomState = null;
let myPlayerId = null;
let selectedWorldId = 'dnd';
let selectedClassId = 'fighter';
let lobbyMode = 'create';
let activeTransport = 'cloud';
let selectedTargetId = null;
let draggingTokenId = null;
let dragPixelPos = null;
let pointerDownPos = null;
let lastSeenLogId = null;
let tutorialWaypoint = null; // { x, y, label } drawn on battlemap during guided duel

// VFX State
let vfxParticles = [];
let floatingTexts = [];
let animPhase = 0;
let toastTimer = null;

// Transport state
let localSocket = null;
let peerNode = null;
let hostRoomObj = null;
let hostConnections = new Map();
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
const dmLongRestMobileBtn = document.getElementById('dm-long-rest-mobile-btn');
const sfxToggleBtn = document.getElementById('sfx-toggle-btn');
const onlineCountEl = document.getElementById('online-count');
const partyListEl = document.getElementById('party-list');
const fxToast = document.getElementById('fx-toast');

const paneSheet = document.getElementById('pane-sheet');
const paneMap = document.getElementById('pane-map');
const paneLog = document.getElementById('pane-log');
const workspaceEl = document.querySelector('.workspace');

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
const dpadToggleBtn = document.getElementById('dpad-toggle-btn');
const touchDpad = document.getElementById('touch-dpad');
const targetIndicator = document.getElementById('target-indicator');
const selectedTokenActions = document.getElementById('selected-token-actions');
const deleteMonsterBtn = document.getElementById('delete-monster-btn');

const canvasContainer = document.getElementById('canvas-container');
const canvas = document.getElementById('battlemap');
const ctx = canvas.getContext('2d');

const chronicleLog = document.getElementById('chronicle-log');
const chatForm = document.getElementById('chat-form');
const chatInput = document.getElementById('chat-input');
const customDiceForm = document.getElementById('custom-dice-form');
const customDiceInput = document.getElementById('custom-dice-input');

// iPad Slide-over Drawer
const tabletDrawerBtn = document.getElementById('tablet-drawer-btn');
const tabletDrawer = document.getElementById('tablet-drawer');
const tabletDrawerBackdrop = document.getElementById('tablet-drawer-backdrop');
const tabletDrawerClose = document.getElementById('tablet-drawer-close');
const tabletDrawerBody = document.getElementById('tablet-drawer-body');
let activeDrawerTab = 'sheet';
let drawerOpen = false;

// ==========================================
// PWA SERVICE WORKER & SFX TOGGLE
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

if (sfxToggleBtn && SFX) {
  const syncSfxBtn = () => {
    sfxToggleBtn.textContent = SFX.isMuted() ? 'MUTE' : 'SFX';
  };
  syncSfxBtn();
  sfxToggleBtn.addEventListener('click', () => {
    SFX.toggleMute();
    syncSfxBtn();
  });
}

// ==========================================
// RESPONSIVE NAVIGATION (MOBILE TABS + IPAD DRAWER)
// ==========================================
function isTabletMode() {
  return window.innerWidth >= 768 && window.innerWidth <= 1150;
}

function syncPanelPlacement() {
  if (isTabletMode() && drawerOpen) {
    paneSheet.style.display = activeDrawerTab === 'sheet' ? 'flex' : 'none';
    paneLog.style.display = activeDrawerTab === 'log' ? 'flex' : 'none';
    if (paneSheet.parentElement !== tabletDrawerBody) tabletDrawerBody.appendChild(paneSheet);
    if (paneLog.parentElement !== tabletDrawerBody) tabletDrawerBody.appendChild(paneLog);
    paneSheet.style.border = 'none';
    paneSheet.style.padding = '0';
    paneSheet.style.overflow = 'visible';
    paneLog.style.border = 'none';
    paneLog.style.padding = '0';
    paneLog.style.overflow = 'visible';
  } else {
    if (paneSheet.parentElement !== workspaceEl) workspaceEl.insertBefore(paneSheet, paneMap);
    if (paneLog.parentElement !== workspaceEl) workspaceEl.appendChild(paneLog);
    paneSheet.removeAttribute('style');
    paneLog.removeAttribute('style');
  }
}

function openTabletDrawer(tab = 'sheet') {
  activeDrawerTab = tab;
  drawerOpen = true;
  document.querySelectorAll('.drawer-tab').forEach((b) => {
    b.classList.toggle('active', b.dataset.drawerTab === activeDrawerTab);
  });
  tabletDrawer.classList.remove('hidden');
  tabletDrawerBackdrop.classList.remove('hidden');
  syncPanelPlacement();
}

function closeTabletDrawer() {
  drawerOpen = false;
  tabletDrawer.classList.add('hidden');
  tabletDrawerBackdrop.classList.add('hidden');
  syncPanelPlacement();
}

if (tabletDrawerBtn) tabletDrawerBtn.addEventListener('click', () => openTabletDrawer(activeDrawerTab));
if (tabletDrawerClose) tabletDrawerClose.addEventListener('click', closeTabletDrawer);
if (tabletDrawerBackdrop) tabletDrawerBackdrop.addEventListener('click', closeTabletDrawer);
document.querySelectorAll('.drawer-tab').forEach((btn) => {
  btn.addEventListener('click', () => {
    activeDrawerTab = btn.dataset.drawerTab;
    document.querySelectorAll('.drawer-tab').forEach((b) => b.classList.toggle('active', b === btn));
    syncPanelPlacement();
  });
});

window.addEventListener('resize', () => {
  if (!isTabletMode() && drawerOpen) closeTabletDrawer();
  else syncPanelPlacement();
});

// Mobile bottom thumb navigation
document.querySelectorAll('.mob-tab').forEach((tab) => {
  tab.addEventListener('click', () => {
    document.querySelectorAll('.mob-tab').forEach((t) => t.classList.remove('active'));
    tab.classList.add('active');
    const targetPane = tab.dataset.pane;
    paneMap.classList.toggle('active-pane', targetPane === 'map');
    paneSheet.classList.toggle('active-pane', targetPane === 'sheet');
    paneLog.classList.toggle('active-pane', targetPane === 'log');
    if (SFX) SFX.click();
  });
});

// On-screen Touch D-Pad (auto-show on touch devices)
const isTouchDevice = 'ontouchstart' in window || navigator.maxTouchPoints > 0;
if (isTouchDevice && window.innerWidth <= 1150) {
  touchDpad.classList.remove('hidden');
}

dpadToggleBtn.addEventListener('click', () => {
  touchDpad.classList.toggle('hidden');
  if (SFX) SFX.click();
});

touchDpad.querySelectorAll('.dpad-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    if (!roomState) return;
    const me = getMyPlayer();
    const tok = me?.tokenId ? roomState.tokens[me.tokenId] : (selectedTargetId ? roomState.tokens[selectedTargetId] : null);
    if (!tok || !canMoveToken(tok)) return;
    const dx = parseInt(btn.dataset.dx, 10);
    const dy = parseInt(btn.dataset.dy, 10);
    if (SFX) SFX.step();
    sendGameAction('move_token', { tokenId: tok.id, x: tok.x + dx, y: tok.y + dy });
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
    const localOpt = transportSelect.querySelector('option[value="local"]');
    if (localOpt) localOpt.remove();
    transportSelect.value = 'cloud';
    networkBadge.textContent = 'Cloud Ready';
  } else {
    networkBadge.textContent = 'Cloud + LAN';
  }

  const params = new URLSearchParams(window.location.search);
  const invitedRoom = params.get('room');
  const invitedMode = params.get('net');
  const preWorld = params.get('world');
  const preClass = params.get('class');
  const preMap = params.get('map');
  const preMode = params.get('mode');
  if (preWorld && META.worlds?.[preWorld]) {
    selectedWorldId = preWorld;
  } else if (preClass && META.worlds) {
    const ownerWorld = Object.values(META.worlds).find((w) => w.classes.includes(preClass));
    if (ownerWorld) selectedWorldId = ownerWorld.id;
  } else if (preMap && META.worlds) {
    const ownerWorld = Object.values(META.worlds).find((w) => w.maps.includes(preMap));
    if (ownerWorld) selectedWorldId = ownerWorld.id;
  }
  renderWorldCards();
  applyWorldToLobby(selectedWorldId);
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
  if (preMode === 'join') setLobbyMode('join');
  if (invitedRoom) {
    setLobbyMode('join');
    roomCodeInput.value = invitedRoom.toUpperCase();
  }

  // Start ambient animation loop (animated water/lava + particles + floating texts)
  requestAnimationFrame(animationLoop);

  // If visitor clicked "Launch Interactive Tutorial" from website (?tutorial=1), launch the live solo duel right away!
  if (params.get('tutorial') === '1' && window.RealmsTutorial?.startDuel) {
    setTimeout(() => window.RealmsTutorial.startDuel(), 250);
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
roleSelect.addEventListener('change', () => classPickerGroup.classList.toggle('hidden', roleSelect.value === 'dm'));

function getWorldClasses(worldId) {
  const w = META.worlds?.[worldId];
  if (!w) return Object.values(META.classes);
  return w.classes.map((id) => META.classes[id]).filter(Boolean);
}

function renderWorldCards() {
  const wrap = document.getElementById('world-cards');
  if (!wrap || !META.worlds) return;
  wrap.innerHTML = '';
  Object.values(META.worlds).forEach((w) => {
    const card = document.createElement('button');
    card.type = 'button';
    card.className = `world-card ${w.id === selectedWorldId ? 'selected' : ''}`;
    card.innerHTML = `
      <img src="${w.cover}" alt="" aria-hidden="true" />
      <div class="world-card-scrim"></div>
      <div class="world-card-text">
        <strong>${w.shortName}</strong>
        <span>${w.acts.length} Acts &middot; ${w.classes.length} Classes</span>
      </div>
    `;
    card.addEventListener('click', () => {
      selectedWorldId = w.id;
      if (SFX) SFX.click();
      renderWorldCards();
      applyWorldToLobby(w.id);
    });
    wrap.appendChild(card);
  });
}

function applyWorldToLobby(worldId) {
  const w = META.worlds?.[worldId] || META.worlds?.dnd;
  if (!w) return;
  if (!w.classes.includes(selectedClassId)) {
    selectedClassId = w.classes[0] || 'fighter';
  }
  renderClassCards();
  startingMapSelect.innerHTML = '';
  w.acts.forEach((act) => {
    startingMapSelect.add(new Option(`${act.title}`, act.mapId));
  });
}

function renderClassCards() {
  classCardsEl.innerHTML = '';
  getWorldClasses(selectedWorldId).forEach((cls) => {
    const div = document.createElement('div');
    div.className = `class-card ${cls.id === selectedClassId ? 'selected' : ''}`;
    div.innerHTML = `
      <div class="class-card-top"><span>${cls.name}</span><span style="color:#c89b3c;font-size:0.75rem">${cls.icon || cls.name[0]}</span></div>
      <div class="class-card-meta">HP ${cls.maxHp} &middot; AC ${cls.ac}</div>
    `;
    div.addEventListener('click', () => {
      selectedClassId = cls.id;
      if (SFX) SFX.click();
      renderClassCards();
    });
    classCardsEl.appendChild(div);
  });
}

function populateSelects() {
  applyWorldToLobby(selectedWorldId);
  populateDmSelectsForWorld(selectedWorldId);
}

function populateDmSelectsForWorld(worldId) {
  const w = META.worlds?.[worldId];
  dmMapSelect.innerHTML = '';
  const mapsList = w ? w.maps.map((id) => META.maps[id]).filter(Boolean) : Object.values(META.maps);
  mapsList.forEach((m) => dmMapSelect.add(new Option(m.name, m.id)));

  dmMonsterSelect.innerHTML = '';
  const monsList = w ? w.monsters.map((id) => META.monsters[id]).filter(Boolean) : Object.values(META.monsters);
  monsList.forEach((mon) => dmMonsterSelect.add(new Option(`${mon.name} (HP ${mon.maxHp})`, mon.type)));
}

// ==========================================
// UNIFIED ACTION DISPATCHER
// ==========================================
function sendGameAction(action, payload = {}) {
  if (activeTransport === 'local' && localSocket) {
    localSocket.emit(action, payload);
    return;
  }
  if (hostRoomObj) {
    if (Engine.applyRoomAction(hostRoomObj, myPlayerId, action, payload)) {
      broadcastCloudState();
      if (window.RealmsTutorial?.onAction) window.RealmsTutorial.onAction(action, payload, hostRoomObj);
    }
  } else if (guestHostConn && guestHostConn.open) {
    guestHostConn.send({ type: 'action', action, payload });
  }
}

function broadcastCloudState() {
  if (!hostRoomObj) return;
  const serialized = Engine.serializeRoom(hostRoomObj);
  onReceiveRoomState(serialized);
  for (const { conn } of hostConnections.values()) {
    if (conn.open) conn.send({ type: 'room_state', state: serialized });
  }
}

function showFxToast(text, kind = '') {
  if (!fxToast) return;
  fxToast.textContent = text;
  fxToast.className = `fx-toast ${kind}`;
  if (toastTimer) clearTimeout(toastTimer);
  toastTimer = setTimeout(() => fxToast.classList.add('hidden'), 2600);
}

function triggerShake() {
  if (!canvasContainer) return;
  canvasContainer.classList.remove('shake');
  void canvasContainer.offsetWidth;
  canvasContainer.classList.add('shake');
}

function spawnBurst(gridX, gridY, color, count = 18) {
  const cx = gridX * TILE_SIZE + TILE_SIZE / 2;
  const cy = gridY * TILE_SIZE + TILE_SIZE / 2;
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 1.6 + Math.random() * 4.2;
    vfxParticles.push({
      x: cx, y: cy,
      vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd,
      r: 2.2 + Math.random() * 3.8,
      color, life: 1
    });
  }
}

function spawnFloatingText(gridX, gridY, text, color = '#ffe08a') {
  floatingTexts.push({
    x: gridX * TILE_SIZE + TILE_SIZE / 2,
    y: gridY * TILE_SIZE + 8,
    text, color, life: 1
  });
}

function processNewLogVfx(prevState, nextState) {
  if (!nextState?.log?.length) return;
  const latest = nextState.log[nextState.log.length - 1];
  if (!latest || latest.id === lastSeenLogId) return;
  const isFirstLoad = lastSeenLogId === null;
  lastSeenLogId = latest.id;
  if (isFirstLoad) return;

  // HP diff VFX on tokens
  if (prevState?.tokens) {
    Object.values(nextState.tokens).forEach((nt) => {
      const pt = prevState.tokens[nt.id];
      if (!pt) return;
      const diff = nt.hp - pt.hp;
      if (diff < 0) {
        spawnFloatingText(nt.x, nt.y, `${diff}`, latest.crit ? '#ffe066' : '#ff6b6b');
        spawnBurst(nt.x, nt.y, latest.crit ? '#ffe066' : '#ff6b6b', latest.crit ? 28 : 16);
        if (latest.crit || diff <= -10) triggerShake();
      } else if (diff > 0) {
        spawnFloatingText(nt.x, nt.y, `+${diff} HP`, '#55efc4');
        spawnBurst(nt.x, nt.y, '#55efc4', 18);
      }
    });
  }

  // Audio & Toast feedback
  if (latest.kind === 'roll') {
    if (SFX) {
      SFX.dice();
      if (latest.crit) setTimeout(() => SFX.crit(), 150);
      else if (latest.fumble) setTimeout(() => SFX.fumble(), 150);
    }
    const badge = latest.crit ? ' 🌟 NAT 20!' : latest.fumble ? ' 💀 NAT 1!' : '';
    showFxToast(`🎲 ${latest.author}: ${latest.total}${badge}`, latest.crit ? 'crit' : latest.fumble ? 'fumble' : '');
  } else if (latest.kind === 'combat') {
    if (latest.text.includes('FIREBALL')) {
      if (SFX) SFX.spell();
      triggerShake();
      showFxToast('🔥 FIREBALL!', 'crit');
    } else if (latest.crit) {
      if (SFX) SFX.crit();
      showFxToast('🌟 CRITICAL HIT!', 'crit');
    } else if (latest.fumble) {
      if (SFX) SFX.fumble();
      showFxToast('💀 NATURAL 1 FUMBLE!', 'fumble');
    } else if (latest.text.includes('MISS!')) {
      if (SFX) SFX.miss();
    } else {
      if (SFX) SFX.hit();
    }
  } else if (latest.kind === 'heal') {
    if (SFX) SFX.heal();
    showFxToast(`💚 ${latest.author} healed!`, '');
  } else if (latest.kind === 'system' && latest.text.includes("turn!")) {
    if (SFX) SFX.turn();
  }
}

function onReceiveRoomState(state) {
  const prevState = roomState;
  const prevLogLen = roomState ? roomState.log.length : 0;
  roomState = state;
  if (selectedTargetId && !roomState.tokens[selectedTargetId]) selectedTargetId = null;
  processNewLogVfx(prevState, state);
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
    if (activeTransport === 'local') await startLocalSocketSession(playerName);
    else await startCloudPeerSession(playerName);
    if (SFX) SFX.turn();
  } catch (err) {
    lobbyError.textContent = err.message || String(err);
    lobbyError.classList.remove('hidden');
  } finally {
    lobbySubmitBtn.disabled = false;
    lobbySubmitBtn.textContent = '⚔️ Enter the Realm';
  }
});

function enterTabletopUI(roomCode) {
  if (activeTransport !== 'solo') {
    const url = new URL(window.location.href);
    url.searchParams.set('room', roomCode);
    url.searchParams.set('net', activeTransport);
    window.history.replaceState({}, '', url);
  }
  modeIndicator.textContent = activeTransport === 'solo' ? 'Duel' : activeTransport === 'cloud' ? 'Room' : 'LAN';
  lobbyScreen.classList.add('hidden');
  appShell.classList.remove('hidden');
  lastSeenLogId = roomState?.log?.[roomState.log.length - 1]?.id || null;
  syncPanelPlacement();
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
        mapId: startingMapSelect.value,
        worldId: selectedWorldId
      },
      (resp) => {
        if (!resp || !resp.ok) { reject(new Error(resp?.error || 'Could not join local room.')); return; }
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
      reject(new Error('Cloud signaling library failed to load. Check your internet connection.'));
      return;
    }
    if (peerNode) { try { peerNode.destroy(); } catch {} peerNode = null; }

    if (lobbyMode === 'create') {
      const code = Engine.generateRoomCode();
      peerNode = new window.Peer(`${PEER_PREFIX}${code}`);
      const timeout = setTimeout(() => reject(new Error('Timed out connecting to global room broker. Try again!')), 12000);
      peerNode.on('open', () => {
        clearTimeout(timeout);
        hostRoomObj = Engine.createRoomState(code, startingMapSelect.value, selectedWorldId);
        Engine.joinPlayerToRoom(hostRoomObj, { playerId: myPlayerId, playerName, role: roleSelect.value, classId: selectedClassId });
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
      peerNode.on('error', (err) => { clearTimeout(timeout); reject(new Error(`Cloud room error: ${err.type || err.message}`)); });
    } else {
      const code = roomCodeInput.value.trim().toUpperCase();
      if (!code) { reject(new Error('Enter your friend’s 5-character Room Code first!')); return; }
      peerNode = new window.Peer();
      const timeout = setTimeout(() => reject(new Error(`Could not find active Cloud Room "${code}". Make sure the host has the table open!`)), 12000);
      peerNode.on('open', () => {
        const conn = peerNode.connect(`${PEER_PREFIX}${code}`, { reliable: true });
        guestHostConn = conn;
        conn.on('open', () => conn.send({ type: 'join', playerId: myPlayerId, playerName, role: roleSelect.value, classId: selectedClassId }));
        conn.on('data', (msg) => {
          if (msg?.type === 'welcome') { clearTimeout(timeout); myPlayerId = msg.playerId; roomState = msg.state; enterTabletopUI(code); resolve(); }
          else if (msg?.type === 'room_state') onReceiveRoomState(msg.state);
        });
        conn.on('error', (err) => { clearTimeout(timeout); reject(new Error(err.message || 'Connection to host failed.')); });
      });
      peerNode.on('error', (err) => {
        clearTimeout(timeout);
        reject(new Error(err.type === 'peer-unavailable' ? `Room "${code}" was not found online. Check the code and host tab!` : `Network error: ${err.type || err.message}`));
      });
    }
  });
}

function handleHostIncomingMessage(conn, msg) {
  if (!hostRoomObj || !msg) return;
  if (msg.type === 'join') {
    const pid = Engine.joinPlayerToRoom(hostRoomObj, { playerId: msg.playerId, playerName: msg.playerName, role: msg.role, classId: msg.classId });
    hostConnections.set(conn.peer, { conn, playerId: pid });
    conn.send({ type: 'welcome', playerId: pid, state: Engine.serializeRoom(hostRoomObj) });
    broadcastCloudState();
  } else if (msg.type === 'action') {
    const info = hostConnections.get(conn.peer);
    if (info && Engine.applyRoomAction(hostRoomObj, info.playerId, msg.action, msg.payload)) broadcastCloudState();
  }
}

// ==========================================
// UI RENDERING
// ==========================================
function getMyPlayer() { return roomState?.players?.[myPlayerId] || null; }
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
  const world = roomState.world || META.worlds?.[roomState.worldId];
  if (world) {
    if (dmMapSelect.dataset.worldId !== world.id) {
      dmMapSelect.dataset.worldId = world.id;
      populateDmSelectsForWorld(world.id);
    }
    const act = world.acts?.[roomState.actIndex || 0];
    mapSubtitle.textContent = act ? `${world.shortName} · ${act.title}` : `${world.shortName} · ${roomState.map.name}`;
    const actBadge = document.getElementById('act-badge');
    if (actBadge) actBadge.textContent = `Act ${(roomState.actIndex || 0) + 1}/${world.acts.length}`;
  } else {
    mapSubtitle.textContent = roomState.map.name;
  }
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
  onlineCountEl.textContent = `${players.filter((p) => p.online).length} online`;
  partyListEl.innerHTML = '';
  players.forEach((p) => {
    const tok = p.tokenId ? roomState.tokens[p.tokenId] : null;
    const row = document.createElement('div');
    row.className = 'party-member';
    const roleTag = p.role === 'dm' ? '👑 DM' : tok ? `${tok.icon} ${tok.hp}/${tok.maxHp}` : 'Hero';
    row.innerHTML = `<span><span class="dot ${p.online ? 'online' : 'offline'}"></span><strong>${escapeHtml(p.name)}</strong> ${p.id === myPlayerId ? '(You)' : ''}</span><span>${roleTag}</span>`;
    if (tok) row.addEventListener('click', () => { selectedTargetId = tok.id; renderAll(); });
    partyListEl.appendChild(row);
  });
}

function renderCharacterSheet() {
  const hero = getMyHeroToken();
  if (!hero) { heroSheetSection.classList.add('hidden'); return; }
  heroSheetSection.classList.remove('hidden');
  sheetTitle.textContent = `${hero.name}`;
  sheetAc.textContent = `AC ${hero.ac + (hero.tempAc || 0)}`;
  sheetHpText.textContent = `${hero.hp} / ${hero.maxHp}`;
  const pct = Math.max(0, Math.min(100, (hero.hp / hero.maxHp) * 100));
  sheetHpFill.style.width = `${pct}%`;
  sheetHpFill.style.background = pct < 30 ? 'linear-gradient(90deg, #5c1313, #9e2626)' : pct < 60 ? 'linear-gradient(90deg, #7a4b19, #b87c2a)' : 'linear-gradient(90deg, #6e1a1a, #b02e2e)';

  statBlocksEl.innerHTML = '';
  Object.entries(hero.stats || { STR: 0, DEX: 0, CON: 0, INT: 0, WIS: 0, CHA: 0 }).forEach(([stat, mod]) => {
    const box = document.createElement('div');
    box.className = 'stat-box';
    box.title = `Roll ${stat} Check (1d20${mod >= 0 ? `+${mod}` : mod})`;
    box.innerHTML = `<div class="stat-name">${stat}</div><div class="stat-mod">${mod >= 0 ? `+${mod}` : mod}</div>`;
    box.addEventListener('click', () => sendGameAction('roll_dice', { formula: `1d20${mod >= 0 ? `+${mod}` : mod}`, label: `${stat} Check` }));
    statBlocksEl.appendChild(box);
  });

  abilitiesListEl.innerHTML = '';
  (hero.abilities || []).forEach((ab) => {
    const usesLeft = typeof ab.uses === 'number' ? (hero.usesLeft?.[ab.id] ?? ab.uses) : null;
    const btn = document.createElement('button');
    btn.type = 'button';
    btn.className = 'ability-btn';
    btn.disabled = (usesLeft !== null && usesLeft <= 0) || hero.hp <= 0;
    btn.innerHTML = `<div class="ability-top"><span>${ab.name}</span><span>${usesLeft !== null ? `${usesLeft}/${ab.uses}` : 'At-Will'}</span></div><div class="ability-desc">${ab.desc}</div>`;
    btn.addEventListener('click', () => {
      sendGameAction('use_ability', { actorTokenId: hero.id, abilityId: ab.id, targetTokenId: selectedTargetId });
    });
    abilitiesListEl.appendChild(btn);
  });

  if (document.activeElement !== goldInput && typeof hero.gold === 'number') goldInput.value = hero.gold;
  if (document.activeElement !== notesInput && typeof hero.notes === 'string') notesInput.value = hero.notes;
}

function renderCombatHeader() {
  if (roomState.inCombat) {
    combatStatusBadge.textContent = `Round ${roomState.round}`;
    combatStatusBadge.classList.add('active');
    startCombatBtn.classList.add('hidden');
    nextTurnBtn.classList.remove('hidden');
    endCombatBtn.classList.remove('hidden');
  } else {
    combatStatusBadge.textContent = 'Exploration';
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
    chip.addEventListener('click', () => { selectedTargetId = tok.id; renderAll(); });
    initiativeOrderEl.appendChild(chip);
  });
}

function renderTargetPill() {
  const target = selectedTargetId ? roomState.tokens[selectedTargetId] : null;
  if (!target) {
    targetIndicator.innerHTML = 'Target: <strong>None</strong>';
    selectedTokenActions.classList.add('hidden');
  } else {
    targetIndicator.innerHTML = `Target: <strong>${escapeHtml(target.name)}</strong> (${target.hp}/${target.maxHp} HP)`;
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
    div.innerHTML = `<div class="log-meta"><strong>${escapeHtml(entry.author || 'System')}</strong><span>${entry.time || ''}</span></div><div>${bodyHtml}</div>`;
    chronicleLog.appendChild(div);
  });
  if (scrollToBottom) chronicleLog.scrollTop = chronicleLog.scrollHeight;
}

// ==========================================
// CLASSIC CARTOGRAPHIC BATTLEMAP + VFX
// ==========================================
const THEMES = {
  tavern:  { floorA: '#503926', floorB: '#463120', wall: '#20150e', hazard: '#c2571f', cover: '#6d4a2d', glow: 'rgba(235,175,90,0.09)' },
  crypt:   { floorA: '#323438', floorB: '#2a2c30', wall: '#141416', hazard: '#2c5d6b', cover: '#47474b', glow: 'rgba(130,175,195,0.07)' },
  forest:  { floorA: '#2f4528', floorB: '#283b22', wall: '#192416', hazard: '#2c6582', cover: '#214d28', glow: 'rgba(155,195,120,0.06)' },
  lair:    { floorA: '#332420', floorB: '#291c19', wall: '#140e0c', hazard: '#c44618', cover: '#4d322b', glow: 'rgba(220,105,40,0.11)' },
  cairo:   { floorA: '#574734', floorB: '#4b3d2c', wall: '#241b13', hazard: '#b58d35', cover: '#756045', glow: 'rgba(230,195,115,0.10)' },
  shibuya: { floorA: '#2d2c31', floorB: '#252429', wall: '#121114', hazard: '#7a2525', cover: '#45434c', glow: 'rgba(185,75,75,0.09)' }
};

function animationLoop() {
  animPhase += 0.055;
  if (roomState && !appShell.classList.contains('hidden')) {
    drawBattlemap();
  }
  requestAnimationFrame(animationLoop);
}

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

      // Theme floor texture
      if (tile === 0) {
        if (map.theme === 'tavern') {
          ctx.fillStyle = 'rgba(0,0,0,0.12)';
          ctx.fillRect(px, py + 18, TILE_SIZE, 1);
          ctx.fillRect(px, py + 38, TILE_SIZE, 1);
        } else if (map.theme === 'crypt') {
          ctx.strokeStyle = 'rgba(255,255,255,0.04)';
          ctx.strokeRect(px + 5, py + 5, TILE_SIZE - 10, TILE_SIZE - 10);
        } else if (map.theme === 'forest' && ((x * 7 + y * 13) % 5 === 0)) {
          ctx.fillStyle = 'rgba(130, 210, 110, 0.14)';
          ctx.fillRect(px + 12, py + 18, 4, 8);
          ctx.fillRect(px + 34, py + 32, 3, 7);
        }
      }

      if (tile === 1) {
        ctx.fillStyle = pal.wall;
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.fillStyle = 'rgba(255,255,255,0.05)';
        ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, 6);
        ctx.strokeStyle = 'rgba(0,0,0,0.45)';
        ctx.strokeRect(px + 1, py + 1, TILE_SIZE - 2, TILE_SIZE - 2);
      } else if (tile === 2) {
        const flicker = 0.78 + Math.sin(animPhase * 1.4 + x * 1.3 + y * 0.9) * 0.18;
        ctx.save();
        ctx.globalAlpha = flicker;
        ctx.fillStyle = pal.hazard;
        ctx.fillRect(px + 2, py + 2, TILE_SIZE - 4, TILE_SIZE - 4);
        ctx.fillStyle = 'rgba(255,255,255,0.18)';
        ctx.beginPath();
        ctx.arc(px + TILE_SIZE * 0.45, py + TILE_SIZE * (0.45 + Math.sin(animPhase + x) * 0.08), 8, 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      } else if (tile === 3) {
        // Cover prop with shadow
        ctx.fillStyle = 'rgba(0,0,0,0.34)';
        ctx.beginPath();
        ctx.roundRect(px + 10, py + 12, TILE_SIZE - 16, TILE_SIZE - 16, 10);
        ctx.fill();
        ctx.fillStyle = pal.cover;
        ctx.beginPath();
        ctx.roundRect(px + 7, py + 7, TILE_SIZE - 14, TILE_SIZE - 14, map.theme === 'forest' ? 20 : 9);
        ctx.fill();
        ctx.strokeStyle = 'rgba(255,220,160,0.18)';
        ctx.stroke();
      } else if (tile === 4) {
        ctx.save();
        const halo = ctx.createRadialGradient(px + TILE_SIZE / 2, py + TILE_SIZE / 2, 4, px + TILE_SIZE / 2, py + TILE_SIZE / 2, 24);
        halo.addColorStop(0, 'rgba(255,214,102,0.38)');
        halo.addColorStop(1, 'transparent');
        ctx.fillStyle = halo;
        ctx.fillRect(px, py, TILE_SIZE, TILE_SIZE);
        ctx.font = '26px "Segoe UI Emoji", serif';
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('🧰', px + TILE_SIZE / 2, py + TILE_SIZE / 2);
        ctx.restore();
      }

      ctx.strokeStyle = 'rgba(255, 255, 255, 0.065)';
      ctx.lineWidth = 1;
      ctx.strokeRect(px, py, TILE_SIZE, TILE_SIZE);
    }
  }

  // Ambient tabletop torchlight glow + soft vignette
  const vg = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, 120, canvas.width / 2, canvas.height / 2, 560);
  vg.addColorStop(0, pal.glow);
  vg.addColorStop(1, 'rgba(0,0,0,0.36)');
  ctx.fillStyle = vg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  // Tutorial glowing waypoint beacon tile
  if (tutorialWaypoint) {
    const wx = tutorialWaypoint.x * TILE_SIZE;
    const wy = tutorialWaypoint.y * TILE_SIZE;
    const pulse = 0.5 + 0.5 * Math.sin(animPhase * 2.4);
    ctx.save();
    ctx.fillStyle = `rgba(255, 212, 59, ${0.18 + pulse * 0.22})`;
    ctx.fillRect(wx + 2, wy + 2, TILE_SIZE - 4, TILE_SIZE - 4);
    ctx.strokeStyle = `rgba(255, 224, 102, ${0.7 + pulse * 0.3})`;
    ctx.lineWidth = 3;
    ctx.strokeRect(wx + 3, wy + 3, TILE_SIZE - 6, TILE_SIZE - 6);
    ctx.font = 'bold 9px "Plus Jakarta Sans", sans-serif';
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffe08a';
    ctx.shadowColor = 'rgba(0,0,0,0.95)';
    ctx.shadowBlur = 4;
    ctx.fillText(tutorialWaypoint.label || 'STEP HERE', wx + TILE_SIZE / 2, wy + TILE_SIZE - 8);
    ctx.restore();
  }

  const activeCombatTokenId = roomState.inCombat && roomState.initiative[roomState.turnIndex] ? roomState.initiative[roomState.turnIndex].tokenId : null;
  const me = getMyPlayer();

  Object.values(roomState.tokens).forEach((tok) => {
    if (roomState.fogEnabled && me?.role !== 'dm' && tok.kind === 'monster' && tok.x >= roomState.revealedCols) return;
    const isDragging = draggingTokenId === tok.id && dragPixelPos;
    const cx = isDragging ? dragPixelPos.x : tok.x * TILE_SIZE + TILE_SIZE / 2;
    const cy = isDragging ? dragPixelPos.y : tok.y * TILE_SIZE + TILE_SIZE / 2;
    const radius = TILE_SIZE * 0.39;

    // Selection target ring
    if (selectedTargetId === tok.id) {
      ctx.save();
      ctx.strokeStyle = '#ff6b6b';
      ctx.lineWidth = 3;
      ctx.setLineDash([7, 5]);
      ctx.lineDashOffset = -animPhase * 4;
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 7, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Active turn pulsing gold aura
    if (activeCombatTokenId === tok.id) {
      ctx.save();
      ctx.strokeStyle = '#ffd43b';
      ctx.lineWidth = 3.5 + Math.sin(animPhase * 2) * 0.9;
      ctx.shadowColor = '#ffd43b';
      ctx.shadowBlur = 12;
      ctx.beginPath();
      ctx.arc(cx, cy, radius + 3.5, 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Drop shadow
    ctx.save();
    ctx.fillStyle = 'rgba(0,0,0,0.48)';
    ctx.beginPath();
    ctx.ellipse(cx + 2, cy + 5, radius, radius * 0.85, 0, 0, Math.PI * 2);
    ctx.fill();

    ctx.globalAlpha = tok.hp <= 0 ? 0.42 : 1;
    const grad = ctx.createRadialGradient(cx - 5, cy - 6, 3, cx, cy, radius);
    grad.addColorStop(0, '#ffffff33');
    grad.addColorStop(1, tok.color || '#4c6ef5');
    ctx.fillStyle = tok.color || '#4c6ef5';
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = grad;
    ctx.fill();

    ctx.lineWidth = tok.ownerId === myPlayerId ? 3.2 : 2.2;
    ctx.strokeStyle = tok.ownerId === myPlayerId ? '#ffe08a' : '#f8f9fa';
    ctx.stroke();

    ctx.font = '24px "Segoe UI Emoji", "Apple Color Emoji", sans-serif';
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillText(tok.hp <= 0 ? '💀' : tok.icon, cx, cy);
    ctx.restore();

    // HP Bar
    const barW = TILE_SIZE - 10;
    const barH = 5.5;
    const bx = cx - barW / 2;
    const by = cy - radius - 10;
    ctx.fillStyle = 'rgba(0,0,0,0.82)';
    ctx.fillRect(bx - 1, by - 1, barW + 2, barH + 2);
    ctx.fillStyle = tok.kind === 'monster' ? '#fa5252' : '#40c057';
    ctx.fillRect(bx, by, barW * Math.max(0, Math.min(1, tok.hp / tok.maxHp)), barH);

    // Readable Nameplate Pill
    const label = tok.name.slice(0, 14);
    ctx.font = 'bold 10px "Plus Jakarta Sans", "Segoe UI", sans-serif';
    const tw = ctx.measureText(label).width + 8;
    ctx.fillStyle = 'rgba(8,6,14,0.78)';
    ctx.beginPath();
    ctx.roundRect(cx - tw / 2, cy + radius + 3, tw, 13, 4);
    ctx.fill();
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = '#f8f9fa';
    ctx.fillText(label, cx, cy + radius + 9.5);
  });

  // Fog of War
  if (roomState.fogEnabled && roomState.revealedCols < map.cols) {
    const fogX = roomState.revealedCols * TILE_SIZE;
    ctx.fillStyle = me?.role === 'dm' ? 'rgba(9, 7, 15, 0.45)' : 'rgba(6, 4, 11, 0.95)';
    ctx.fillRect(fogX, 0, canvas.width - fogX, canvas.height);
  }

  // VFX Particles
  if (vfxParticles.length > 0) {
    vfxParticles = vfxParticles.filter((p) => p.life > 0.03);
    vfxParticles.forEach((p) => {
      p.x += p.vx; p.y += p.vy; p.life -= 0.032;
      ctx.save();
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });
  }

  // Floating Hit / Heal Text
  if (floatingTexts.length > 0) {
    floatingTexts = floatingTexts.filter((f) => f.life > 0.02);
    floatingTexts.forEach((f) => {
      f.y -= 0.75; f.life -= 0.018;
      ctx.save();
      ctx.globalAlpha = f.life;
      ctx.font = '900 18px "Cinzel", Georgia, sans-serif';
      ctx.textAlign = 'center';
      ctx.strokeStyle = 'rgba(0,0,0,0.9)';
      ctx.lineWidth = 4;
      ctx.strokeText(f.text, f.x, f.y);
      ctx.fillStyle = f.color;
      ctx.fillText(f.text, f.x, f.y);
      ctx.restore();
    });
  }
}

// ==========================================
// UNIFIED POINTER / TOUCH / KEYBOARD
// ==========================================
function getCanvasCoords(evt) {
  const rect = canvas.getBoundingClientRect();
  const px = (evt.clientX - rect.left) * (canvas.width / rect.width);
  const py = (evt.clientY - rect.top) * (canvas.height / rect.height);
  return { px, py, gx: Math.floor(px / TILE_SIZE), gy: Math.floor(py / TILE_SIZE) };
}

function canMoveToken(tok) {
  const me = getMyPlayer();
  if (!me || !tok) return false;
  const hasDm = Object.values(roomState.players).some((p) => p.role === 'dm' && p.online);
  return me.role === 'dm' || tok.ownerId === myPlayerId || (!hasDm && tok.kind === 'monster');
}

canvas.addEventListener('pointerdown', (evt) => {
  if (!roomState) return;
  const { px, py, gx, gy } = getCanvasCoords(evt);
  pointerDownPos = { px, py, gx, gy };
  const clicked = Object.values(roomState.tokens).find((t) => t.x === gx && t.y === gy);
  if (clicked) {
    selectedTargetId = clicked.id;
    if (SFX) SFX.click();
    if (canMoveToken(clicked)) {
      draggingTokenId = clicked.id;
      dragPixelPos = { x: px, y: py };
      try { canvas.setPointerCapture(evt.pointerId); } catch {}
    }
    if (window.RealmsTutorial?.onSelectToken) window.RealmsTutorial.onSelectToken(clicked);
    renderAll();
  }
});

canvas.addEventListener('pointermove', (evt) => {
  if (!draggingTokenId) return;
  const { px, py } = getCanvasCoords(evt);
  dragPixelPos = { x: px, y: py };
});

canvas.addEventListener('pointerup', (evt) => {
  const { px, py, gx, gy } = getCanvasCoords(evt);
  if (draggingTokenId) {
    try { canvas.releasePointerCapture(evt.pointerId); } catch {}
    const tok = roomState?.tokens?.[draggingTokenId];
    if (tok && (tok.x !== gx || tok.y !== gy)) {
      if (SFX) SFX.step();
      sendGameAction('move_token', { tokenId: draggingTokenId, x: gx, y: gy });
    }
    draggingTokenId = null;
    dragPixelPos = null;
  } else if (pointerDownPos && roomState) {
    const dist = Math.hypot(px - pointerDownPos.px, py - pointerDownPos.py);
    // Tap empty tile -> smoothly move your hero there (great for iPad & mobile!)
    if (dist < 14) {
      const me = getMyPlayer();
      const myTok = me?.tokenId ? roomState.tokens[me.tokenId] : null;
      const occupied = Object.values(roomState.tokens).some((t) => t.x === gx && t.y === gy);
      if (!occupied && myTok && canMoveToken(myTok) && roomState.map.tiles[gy]?.[gx] !== 1) {
        if (SFX) SFX.step();
        sendGameAction('move_token', { tokenId: myTok.id, x: gx, y: gy });
      }
    }
  }
  pointerDownPos = null;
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
    if (SFX) SFX.step();
    sendGameAction('move_token', { tokenId: tok.id, x: tok.x + d[0], y: tok.y + d[1] });
  }
});

// ==========================================
// UI BUTTONS & SHARE
// ==========================================
copyInviteBtn.addEventListener('click', async () => {
  const basePath = window.location.pathname.endsWith('/') ? `${window.location.pathname}play.html` : window.location.pathname;
  const url = `${window.location.origin}${basePath}?room=${roomState.code}&net=${activeTransport}`;
  if (navigator.share) {
    try { await navigator.share({ title: 'Join my D&D Party in Realms of Valor!', text: `Room Code: ${roomState.code}`, url }); return; } catch {}
  }
  try {
    await navigator.clipboard.writeText(url);
    copyInviteBtn.textContent = 'Copied!';
    setTimeout(() => { copyInviteBtn.textContent = 'Invite'; }, 1800);
  } catch { prompt('Share this link with your friends:', url); }
});

longRestBtn.addEventListener('click', () => sendGameAction('long_rest'));
if (dmLongRestMobileBtn) dmLongRestMobileBtn.addEventListener('click', () => sendGameAction('long_rest'));

document.querySelectorAll('.mini-hp-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const hero = getMyHeroToken();
    if (!hero) return;
    sendGameAction('adjust_hp', { tokenId: hero.id, delta: parseInt(btn.dataset.hpDelta, 10) });
  });
});

goldInput.addEventListener('change', () => {
  const hero = getMyHeroToken();
  if (hero) sendGameAction('update_notes', { tokenId: hero.id, gold: parseInt(goldInput.value, 10) || 0 });
});

notesInput.addEventListener('change', () => {
  const hero = getMyHeroToken();
  if (hero) sendGameAction('update_notes', { tokenId: hero.id, notes: notesInput.value });
});

document.querySelectorAll('.die-btn').forEach((btn) => {
  btn.addEventListener('click', () => sendGameAction('roll_dice', { formula: btn.dataset.die }));
});

customDiceForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const f = customDiceInput.value.trim();
  if (f) sendGameAction('roll_dice', { formula: f });
});

chatForm.addEventListener('submit', (e) => {
  e.preventDefault();
  const text = chatInput.value.trim();
  if (!text) return;
  sendGameAction('chat_message', { text, kind: getMyPlayer()?.role === 'dm' ? 'narration' : 'chat' });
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
const nextActBtn = document.getElementById('next-act-btn');
if (nextActBtn) nextActBtn.addEventListener('click', () => sendGameAction('next_act'));
spawnMonsterBtn.addEventListener('click', () => sendGameAction('spawn_monster', { monsterType: dmMonsterSelect.value }));
deleteMonsterBtn.addEventListener('click', () => {
  if (selectedTargetId) { sendGameAction('remove_token', { tokenId: selectedTargetId }); selectedTargetId = null; }
});
fogToggle.addEventListener('change', () => sendGameAction('toggle_fog', { fogEnabled: fogToggle.checked, revealedCols: parseInt(fogSlider.value, 10) }));
fogSlider.addEventListener('input', () => {
  fogColsVal.textContent = fogSlider.value;
  sendGameAction('toggle_fog', { fogEnabled: fogToggle.checked, revealedCols: parseInt(fogSlider.value, 10) });
});

function escapeHtml(str) {
  return String(str || '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
}

// Public bridge so the playable Tutorial Duel can spawn a live local training match & react to moves
window.RealmsTabletop = {
  startSoloRoom({ playerName, classId }) {
    if (peerNode) { try { peerNode.destroy(); } catch {} peerNode = null; }
    if (localSocket) { try { localSocket.disconnect(); } catch {} localSocket = null; }
    hostConnections.clear();
    activeTransport = 'solo';

    const cleanName = String(playerName || playerNameInput?.value || 'Hero').trim() || 'Hero';
    const chosenClass = Engine.CLASSES[classId || selectedClassId] ? (classId || selectedClassId) : 'fighter';
    myPlayerId = `solo_${Date.now()}`;
    const room = Engine.createRoomState('TRAIN', 'tavern');
    room.tokens = {}; // Clear default spawns for a crisp 1v1 training duel!
    room.log = [];

    Engine.joinPlayerToRoom(room, {
      playerId: myPlayerId,
      playerName: cleanName,
      role: 'player',
      classId: chosenClass
    });
    const heroTok = Object.values(room.tokens)[0];
    heroTok.x = 4;
    heroTok.y = 5;

    // Spawn Eldrin's Training Goblin right across from the hero!
    const gobId = 'training_goblin';
    room.tokens[gobId] = {
      id: gobId,
      name: 'Training Goblin',
      kind: 'monster',
      ownerId: null,
      icon: '👺',
      color: '#5c940d',
      x: 7,
      y: 5,
      hp: 16,
      maxHp: 16,
      ac: 11,
      tempAc: 0,
      conditions: [],
      monsterData: {
        type: 'goblin',
        name: 'Training Goblin',
        icon: '👺',
        color: '#5c940d',
        maxHp: 16,
        ac: 11,
        initBonus: 1,
        attackName: 'Wooden Practice Club',
        toHit: 3,
        damageDice: '1d4',
        damageBonus: 1
      }
    };

    room.log.push({
      id: `log_tut_${Date.now()}`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      kind: 'narration',
      author: '🧙 Eldrin the Mentor',
      text: `Welcome to the Training Courtyard, ${cleanName}! Today I'll play the Training Goblin against you and teach you every move of D&D.`
    });

    hostRoomObj = room;
    roomState = Engine.serializeRoom(room);
    selectedTargetId = null;
    enterTabletopUI('TRAIN');
    return { heroId: heroTok.id, goblinId: gobId, room };
  },
  getState: () => hostRoomObj || roomState,
  getHero: () => getMyHeroToken(),
  getGoblin: () => (hostRoomObj?.tokens?.training_goblin || roomState?.tokens?.training_goblin || null),
  getSelectedTargetId: () => selectedTargetId,
  selectTarget: (id) => { selectedTargetId = id; renderAll(); },
  setWaypoint: (wp) => { tutorialWaypoint = wp; },
  dispatch: (action, payload) => sendGameAction(action, payload),
  mentorSay: (text, kind = 'narration') => {
    if (!hostRoomObj) return;
    hostRoomObj.log.push({
      id: `log_m_${Date.now()}_${Math.random().toString(36).slice(2, 5)}`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      kind,
      author: '🧙 Eldrin the Mentor',
      text
    });
    broadcastCloudState();
  },
  celebrate: (gx, gy) => {
    spawnBurst(gx, gy, '#ffe066', 44);
    spawnBurst(gx, gy, '#f2ba54', 28);
    spawnFloatingText(gx, gy, 'VICTORY!', '#ffe066');
    triggerShake();
    if (SFX) SFX.crit();
  },
  returnToLobby: () => {
    tutorialWaypoint = null;
    appShell.classList.add('hidden');
    lobbyScreen.classList.remove('hidden');
    activeTransport = 'cloud';
    hostRoomObj = null;
  }
};

init();
