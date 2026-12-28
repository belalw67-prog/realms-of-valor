/* Realms of Valor — Interactive Website Script */
(function () {
  const Engine = window.RealmsEngine;
  if (!Engine) return;

  const THEMES = {
    tavern: { floorA: '#4a3525', floorB: '#422f20', wall: '#241811', hazard: '#d95b26', cover: '#6e4e32' },
    crypt:  { floorA: '#2a2d38', floorB: '#242731', wall: '#13151c', hazard: '#245c6e', cover: '#464b5e' },
    forest: { floorA: '#294228', floorB: '#243b23', wall: '#1b291a', hazard: '#2874a6', cover: '#1e5631' },
    lair:   { floorA: '#2e2226', floorB: '#261b1f', wall: '#140d10', hazard: '#e8590c', cover: '#4a3036' }
  };

  // Mobile Menu Toggle
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const siteNav = document.getElementById('site-nav');
  if (mobileMenuBtn && siteNav) {
    mobileMenuBtn.addEventListener('click', () => siteNav.classList.toggle('open'));
    siteNav.querySelectorAll('a').forEach((a) => {
      a.addEventListener('click', () => siteNav.classList.remove('open'));
    });
  }

  // Register Service Worker & Capture PWA Install Prompt
  let deferredPrompt = null;
  const navInstallBtn = document.getElementById('nav-install-btn');
  const dlInstallBtn = document.getElementById('dl-install-pwa-btn');
  const pwaHintText = document.getElementById('pwa-hint-text');

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => {
      navigator.serviceWorker.register('./sw.js').catch(() => {});
    });
  }

  window.addEventListener('beforeinstallprompt', (e) => {
    e.preventDefault();
    deferredPrompt = e;
    if (navInstallBtn) navInstallBtn.classList.remove('hidden');
  });

  async function installPwa() {
    if (deferredPrompt) {
      deferredPrompt.prompt();
      await deferredPrompt.userChoice;
      deferredPrompt = null;
      if (navInstallBtn) navInstallBtn.classList.add('hidden');
    } else if (pwaHintText) {
      pwaHintText.textContent = 'To install: in Chrome/Edge click the install icon in the address bar; on iPhone/iPad tap Share → Add to Home Screen.';
      pwaHintText.style.color = '#f0b44c';
    }
  }

  if (navInstallBtn) navInstallBtn.addEventListener('click', installPwa);
  if (dlInstallBtn) dlInstallBtn.addEventListener('click', installPwa);

  // Quick Join Room Code Bar
  const quickJoinForm = document.getElementById('quick-join-form');
  const quickRoomInput = document.getElementById('quick-room-code');
  if (quickJoinForm) {
    quickJoinForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const code = (quickRoomInput.value || '').trim().toUpperCase();
      if (code) {
        window.location.href = `./play.html?room=${encodeURIComponent(code)}&mode=join`;
      } else {
        window.location.href = `./play.html?mode=join`;
      }
    });
  }

  // Helper: Render any map cleanly onto a <canvas>
  function renderMapCanvas(canvas, mapObj, tokens, pingTile, pulsePhase = 0) {
    const ctx = canvas.getContext('2d');
    const tileW = canvas.width / mapObj.cols;
    const tileH = canvas.height / mapObj.rows;
    const pal = THEMES[mapObj.theme] || THEMES.tavern;

    ctx.clearRect(0, 0, canvas.width, canvas.height);
    for (let y = 0; y < mapObj.rows; y++) {
      for (let x = 0; x < mapObj.cols; x++) {
        const px = x * tileW;
        const py = y * tileH;
        const tile = mapObj.tiles[y][x];
        ctx.fillStyle = (x + y) % 2 === 0 ? pal.floorA : pal.floorB;
        ctx.fillRect(px, py, tileW, tileH);

        if (tile === 1) {
          ctx.fillStyle = pal.wall;
          ctx.fillRect(px, py, tileW, tileH);
          ctx.strokeStyle = 'rgba(255,255,255,0.06)';
          ctx.strokeRect(px + 1, py + 1, tileW - 2, tileH - 2);
        } else if (tile === 2) {
          ctx.fillStyle = pal.hazard;
          ctx.fillRect(px + 1.5, py + 1.5, tileW - 3, tileH - 3);
        } else if (tile === 3) {
          ctx.fillStyle = pal.cover;
          ctx.beginPath();
          const pad = tileW * 0.14;
          ctx.roundRect(px + pad, py + pad, tileW - pad * 2, tileH - pad * 2, 5);
          ctx.fill();
        } else if (tile === 4) {
          ctx.font = `${Math.round(tileW * 0.48)}px "Segoe UI Emoji", serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🧰', px + tileW / 2, py + tileH / 2);
        }

        ctx.strokeStyle = 'rgba(255,255,255,0.07)';
        ctx.lineWidth = 0.7;
        ctx.strokeRect(px, py, tileW, tileH);
      }
    }

    // Ping ring
    if (pingTile && pingTile.alpha > 0.02) {
      const cx = pingTile.x * tileW + tileW / 2;
      const cy = pingTile.y * tileH + tileH / 2;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 209, 117, ${pingTile.alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, tileW * (0.35 + (1 - pingTile.alpha) * 1.1), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    // Tokens
    (tokens || []).forEach((tok) => {
      const cx = tok.x * tileW + tileW / 2;
      const cy = tok.y * tileH + tileH / 2;
      const r = tileW * 0.37;

      if (tok.active) {
        ctx.save();
        ctx.strokeStyle = '#ffd43b';
        ctx.lineWidth = 2.5 + Math.sin(pulsePhase) * 0.8;
        ctx.beginPath();
        ctx.arc(cx, cy, r + 3.5, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }

      ctx.fillStyle = tok.color;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 1.8;
      ctx.strokeStyle = tok.isHero ? '#ffd43b' : '#ffffff';
      ctx.stroke();

      ctx.font = `${Math.round(tileW * 0.45)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tok.icon, cx, cy);
    });
  }

  // Hero Interactive Preview Canvas
  const heroCanvas = document.getElementById('hero-preview-canvas');
  const pingLabel = document.getElementById('preview-ping-label');
  if (heroCanvas) {
    const heroMap = Engine.MAPS.tavern;
    const demoTokens = [
      { x: 4, y: 4, icon: '⚔️', color: '#d9483b', isHero: true, active: true },
      { x: 3, y: 6, icon: '🧙', color: '#4c6ef5', isHero: true },
      { x: 6, y: 7, icon: '🏹', color: '#0ca678', isHero: true },
      { x: 12, y: 2, icon: '👺', color: '#5c940d' },
      { x: 13, y: 7, icon: '👺', color: '#5c940d' },
      { x: 10, y: 5, icon: '👹', color: '#c92a2a' }
    ];
    let ping = null;
    let phase = 0;

    heroCanvas.addEventListener('click', (evt) => {
      const rect = heroCanvas.getBoundingClientRect();
      const gx = Math.floor(((evt.clientX - rect.left) / rect.width) * heroMap.cols);
      const gy = Math.floor(((evt.clientY - rect.top) / rect.height) * heroMap.rows);
      ping = { x: gx, y: gy, alpha: 1 };
      if (pingLabel) {
        pingLabel.textContent = `📍 Pinged tile (${gx + 1}, ${gy + 1})`;
      }
    });

    function animateHeroMap() {
      phase += 0.08;
      if (ping) {
        ping.alpha = Math.max(0, ping.alpha - 0.025);
        if (ping.alpha <= 0) ping = null;
      }
      renderMapCanvas(heroCanvas, heroMap, demoTokens, ping, phase);
      requestAnimationFrame(animateHeroMap);
    }
    animateHeroMap();
  }

  // Hero Classes Interactive Showcase
  const classTabsEl = document.getElementById('hero-class-tabs');
  const classDetailEl = document.getElementById('hero-class-detail');
  let activeClassId = 'fighter';

  function renderClassShowcase() {
    if (!classTabsEl || !classDetailEl) return;
    classTabsEl.innerHTML = '';
    Object.values(Engine.CLASSES).forEach((cls) => {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = `class-tab-btn ${cls.id === activeClassId ? 'active' : ''}`;
      btn.innerHTML = `<span class="cls-emoji">${cls.icon}</span><span>${cls.name}</span>`;
      btn.addEventListener('click', () => {
        activeClassId = cls.id;
        renderClassShowcase();
      });
      classTabsEl.appendChild(btn);
    });

    const cls = Engine.CLASSES[activeClassId];
    const statsHtml = Object.entries(cls.stats)
      .map(([k, v]) => `<div class="cls-stat"><small>${k}</small><strong>${v >= 0 ? `+${v}` : v}</strong></div>`)
      .join('');
    const abilitiesHtml = cls.abilities
      .map((ab) => `
        <div class="cls-ability-item">
          <div class="cls-ability-top">
            <span>${ab.name}</span>
            <span class="cls-use-badge">${typeof ab.uses === 'number' ? `${ab.uses}/rest` : 'At-Will'}</span>
          </div>
          <p>${ab.desc}</p>
        </div>
      `)
      .join('');

    classDetailEl.innerHTML = `
      <div>
        <div class="cls-badge-header">
          <div class="cls-avatar" style="background:${cls.color}">${cls.icon}</div>
          <div>
            <h3>${cls.name}</h3>
            <span style="color:#a69db8;font-size:0.88rem;">Playable Adventurer Class</span>
          </div>
        </div>
        <div class="cls-pills">
          <span class="cls-pill">❤️ ${cls.maxHp} Max HP</span>
          <span class="cls-pill">🛡️ AC ${cls.ac}</span>
          <span class="cls-pill">👣 Speed ${cls.speed} tiles</span>
        </div>
        <div class="cls-stats-grid">${statsHtml}</div>
        <a href="./play.html?class=${encodeURIComponent(cls.id)}" class="btn-gold full">⚔️ Play as ${cls.name} →</a>
      </div>
      <div>
        <div class="cls-abilities-title">Signature Actions &amp; Spells</div>
        <div class="cls-abilities-grid">${abilitiesHtml}</div>
      </div>
    `;
  }
  renderClassShowcase();

  // Encounter Maps Gallery (Live mini canvas renders!)
  const mapsGalleryEl = document.getElementById('maps-gallery');
  if (mapsGalleryEl) {
    mapsGalleryEl.innerHTML = '';
    Object.values(Engine.MAPS).forEach((m) => {
      const card = document.createElement('article');
      card.className = 'map-card';
      const canvas = document.createElement('canvas');
      canvas.width = 480;
      canvas.height = 330;

      const tokens = (m.defaultSpawns || []).map((sp) => {
        const mon = Engine.MONSTERS[sp.type] || Engine.MONSTERS.goblin;
        return { x: sp.x, y: sp.y, icon: mon.icon, color: mon.color };
      });
      // Add sample hero entry token
      tokens.push({ x: 2, y: 5, icon: '⚔️', color: '#d9483b', isHero: true });
      renderMapCanvas(canvas, m, tokens);

      const body = document.createElement('div');
      body.className = 'map-card-body';
      body.innerHTML = `
        <h3>${m.name}</h3>
        <p>${m.description}</p>
        <div class="map-card-footer">
          <span class="map-meta">16&times;11 Grid &bull; ${(m.defaultSpawns || []).length} Default Enemies</span>
          <a href="./play.html?map=${encodeURIComponent(m.id)}" class="btn-gold small">Launch Map →</a>
        </div>
      `;
      card.appendChild(canvas);
      card.appendChild(body);
      mapsGalleryEl.appendChild(card);
    });
  }

  // Bestiary Grid
  const bestiaryGridEl = document.getElementById('bestiary-grid');
  if (bestiaryGridEl) {
    bestiaryGridEl.innerHTML = '';
    Object.values(Engine.MONSTERS).forEach((mon) => {
      const card = document.createElement('div');
      card.className = 'monster-card';
      card.innerHTML = `
        <div class="monster-icon" style="background:${mon.color}">${mon.icon}</div>
        <div>
          <h3>${mon.name}</h3>
          <div class="monster-stats">❤️ ${mon.maxHp} HP &bull; 🛡️ AC ${mon.ac} &bull; Init +${mon.initBonus}</div>
          <div class="monster-atk">Attack: <strong>${mon.attackName}</strong> (+${mon.toHit} to hit, ${mon.damageDice}+${mon.damageBonus})</div>
        </div>
      `;
      bestiaryGridEl.appendChild(card);
    });
  }

  // Live Dice Roller Demo
  const rollDisplay = document.getElementById('demo-roll-display');
  const rollHistoryEl = document.getElementById('demo-roll-history');
  const demoForm = document.getElementById('demo-dice-form');
  const demoInput = document.getElementById('demo-dice-input');
  const history = [];

  function runDemoRoll(formula) {
    const res = Engine.parseAndRollDice(formula);
    if (!rollDisplay) return;
    rollDisplay.classList.remove('crit', 'fumble', 'pop');
    void rollDisplay.offsetWidth; // restart subtle pop
    rollDisplay.classList.add('pop');
    if (res.crit) rollDisplay.classList.add('crit');
    if (res.fumble) rollDisplay.classList.add('fumble');

    const status = res.crit ? ' 🌟 NATURAL 20 CRIT!' : res.fumble ? ' 💀 NATURAL 1 FUMBLE!' : '';
    rollDisplay.innerHTML = `
      <div class="demo-roll-label">Rolled ${res.formula}${status}</div>
      <div class="demo-roll-number">${res.total}</div>
      <div class="demo-roll-breakdown">Breakdown: [${res.breakdown.join(' ')}]</div>
    `;

    history.unshift(`${res.formula}: ${res.total}${res.crit ? '!' : ''}`);
    if (history.length > 6) history.pop();
    if (rollHistoryEl) {
      rollHistoryEl.innerHTML = history.map((h) => `<span class="history-chip">${h}</span>`).join('');
    }
  }

  document.querySelectorAll('.demo-die-btn').forEach((btn) => {
    btn.addEventListener('click', () => runDemoRoll(btn.dataset.die));
  });

  if (demoForm) {
    demoForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const val = (demoInput.value || '1d20').trim();
      runDemoRoll(val);
    });
  }
})();
