/* Realms of Valor — Redesigned Interactive Website Script */
(function () {
  const Engine = window.RealmsEngine;
  const SFX = window.RealmsSFX;
  if (!Engine) return;

  const THEMES = {
    tavern: { floorA: '#543b27', floorB: '#493321', wall: '#241811', hazard: '#e86a24', cover: '#734f30' },
    crypt:  { floorA: '#2e3342', floorB: '#262b38', wall: '#12151e', hazard: '#1f7a8c', cover: '#474f66' },
    forest: { floorA: '#2d4c2a', floorB: '#264123', wall: '#192a17', hazard: '#2980b9', cover: '#1d5730' },
    lair:   { floorA: '#322228', floorB: '#281b20', wall: '#130c0f', hazard: '#f05a14', cover: '#52323a' }
  };

  const CLASS_ROLES = {
    fighter: 'Frontline Tank • Heavy Melee',
    wizard:  'Arcane Artillery • AoE Spells',
    rogue:   'Stealth Striker • Critical Hits',
    cleric:  'Radiant Healer • Support & Smite',
    ranger:  'Long-Range Hunter • Versatile',
    bard:    'Enchantment Support • Thunder & Healing'
  };

  const REALM_IMAGES = {
    tavern: './assets/tavern.jpg',
    crypt:  './assets/crypt.jpg',
    forest: './assets/forest.jpg',
    lair:   './assets/lair.jpg'
  };

  const REALM_TAGS = {
    tavern: 'Starter Encounter • Hearthlight',
    crypt:  'Undead Dungeon • Arcane Ruins',
    forest: 'Woodland Ambush • Night Trail',
    lair:   'Boss Arena • Molten Cavern'
  };

  const THREAT = {
    goblin:   { label: 'Skirmisher', cls: '' },
    skeleton: { label: 'Ranged', cls: '' },
    orc:      { label: 'Bruiser', cls: '' },
    cultist:  { label: 'Caster', cls: '' },
    mimic:    { label: 'Ambush', cls: '' },
    dragon:   { label: 'BOSS', cls: 'boss' }
  };

  // Header scroll glass transition
  const siteHeader = document.getElementById('site-header');
  window.addEventListener('scroll', () => {
    if (siteHeader) siteHeader.classList.toggle('scrolled', window.scrollY > 24);
  }, { passive: true });

  // Mobile menu
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const siteNav = document.getElementById('site-nav');
  if (mobileMenuBtn && siteNav) {
    mobileMenuBtn.addEventListener('click', () => siteNav.classList.toggle('open'));
    siteNav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => siteNav.classList.remove('open')));
  }

  // PWA service worker + install
  let deferredPrompt = null;
  const navInstallBtn = document.getElementById('nav-install-btn');
  const dlInstallBtn = document.getElementById('dl-install-pwa-btn');
  const pwaHintText = document.getElementById('pwa-hint-text');

  if ('serviceWorker' in navigator) {
    window.addEventListener('load', () => navigator.serviceWorker.register('./sw.js').catch(() => {}));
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
      pwaHintText.textContent = 'iPhone/iPad Safari: tap Share → Add to Home Screen. Chrome/Edge: tap Install icon in the address bar.';
      pwaHintText.style.color = '#ffe08a';
    }
  }
  if (navInstallBtn) navInstallBtn.addEventListener('click', installPwa);
  if (dlInstallBtn) dlInstallBtn.addEventListener('click', installPwa);

  // Quick join form
  const quickJoinForm = document.getElementById('quick-join-form');
  const quickRoomInput = document.getElementById('quick-room-code');
  if (quickJoinForm) {
    quickJoinForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const code = (quickRoomInput.value || '').trim().toUpperCase();
      window.location.href = code ? `./play.html?room=${encodeURIComponent(code)}&mode=join` : './play.html?mode=join';
    });
  }

  // Floating Golden Ember Particles on Hero
  const emberCanvas = document.getElementById('hero-embers');
  if (emberCanvas) {
    const ectx = emberCanvas.getContext('2d');
    let embers = [];
    function resizeEmbers() {
      emberCanvas.width = emberCanvas.clientWidth || window.innerWidth;
      emberCanvas.height = emberCanvas.clientHeight || 680;
    }
    resizeEmbers();
    window.addEventListener('resize', resizeEmbers);
    for (let i = 0; i < 42; i++) {
      embers.push({
        x: Math.random() * emberCanvas.width,
        y: Math.random() * emberCanvas.height,
        r: 1 + Math.random() * 2.4,
        vy: 0.35 + Math.random() * 0.9,
        vx: (Math.random() - 0.5) * 0.35,
        a: 0.25 + Math.random() * 0.65
      });
    }
    function tickEmbers() {
      ectx.clearRect(0, 0, emberCanvas.width, emberCanvas.height);
      embers.forEach((p) => {
        p.y -= p.vy;
        p.x += p.vx + Math.sin(p.y * 0.02) * 0.25;
        if (p.y < -10) {
          p.y = emberCanvas.height + 10;
          p.x = Math.random() * emberCanvas.width;
        }
        ectx.beginPath();
        ectx.fillStyle = `rgba(255, 200, 95, ${p.a})`;
        ectx.shadowColor = '#f59f00';
        ectx.shadowBlur = 10;
        ectx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
        ectx.fill();
      });
      ectx.shadowBlur = 0;
      requestAnimationFrame(tickEmbers);
    }
    tickEmbers();
  }

  // Enhanced Mini Tactical Map Renderer
  function renderMapCanvas(canvas, mapObj, tokens, pingTile, phase = 0) {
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

        if (mapObj.theme === 'tavern' && tile === 0) {
          ctx.fillStyle = 'rgba(0,0,0,0.08)';
          ctx.fillRect(px, py + tileH * 0.5, tileW, 1);
        }
        if (tile === 1) {
          ctx.fillStyle = pal.wall;
          ctx.fillRect(px, py, tileW, tileH);
          ctx.fillStyle = 'rgba(255,255,255,0.04)';
          ctx.fillRect(px + 2, py + 2, tileW - 4, 4);
        } else if (tile === 2) {
          const glow = 0.72 + Math.sin(phase * 1.6 + x + y) * 0.18;
          ctx.save();
          ctx.globalAlpha = glow;
          ctx.fillStyle = pal.hazard;
          ctx.fillRect(px + 1.5, py + 1.5, tileW - 3, tileH - 3);
          ctx.restore();
        } else if (tile === 3) {
          ctx.fillStyle = pal.cover;
          ctx.beginPath();
          const pad = tileW * 0.14;
          ctx.roundRect(px + pad, py + pad, tileW - pad * 2, tileH - pad * 2, 6);
          ctx.fill();
          ctx.strokeStyle = 'rgba(255,220,160,0.12)';
          ctx.stroke();
        } else if (tile === 4) {
          ctx.font = `${Math.round(tileW * 0.5)}px "Segoe UI Emoji", serif`;
          ctx.textAlign = 'center';
          ctx.textBaseline = 'middle';
          ctx.fillText('🧰', px + tileW / 2, py + tileH / 2);
        }
        ctx.strokeStyle = 'rgba(255,255,255,0.06)';
        ctx.lineWidth = 0.7;
        ctx.strokeRect(px, py, tileW, tileH);
      }
    }

    // Subtle warm tabletop vignette
    const vg = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, canvas.width * 0.18, canvas.width / 2, canvas.height / 2, canvas.width * 0.65);
    vg.addColorStop(0, 'rgba(255,190,100,0.06)');
    vg.addColorStop(1, 'rgba(0,0,0,0.34)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    if (pingTile && pingTile.alpha > 0.02) {
      const cx = pingTile.x * tileW + tileW / 2;
      const cy = pingTile.y * tileH + tileH / 2;
      ctx.save();
      ctx.strokeStyle = `rgba(255, 220, 125, ${pingTile.alpha})`;
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.arc(cx, cy, tileW * (0.35 + (1 - pingTile.alpha) * 1.15), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    (tokens || []).forEach((tok) => {
      const cx = tok.x * tileW + tileW / 2;
      const cy = tok.y * tileH + tileH / 2;
      const r = tileW * 0.37;
      if (tok.active) {
        ctx.save();
        ctx.strokeStyle = '#ffd43b';
        ctx.lineWidth = 2.8 + Math.sin(phase * 1.8) * 0.9;
        ctx.beginPath();
        ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.45)';
      ctx.beginPath();
      ctx.arc(cx + 2, cy + 3, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = tok.color;
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = tok.isHero ? '#ffe08a' : '#ffffff';
      ctx.stroke();
      ctx.font = `${Math.round(tileW * 0.45)}px "Segoe UI Emoji", "Apple Color Emoji", sans-serif`;
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tok.icon, cx, cy);
      ctx.restore();
    });
  }

  // Hero Live Canvas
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
      if (SFX) SFX.click();
      if (pingLabel) pingLabel.textContent = `📍 Pinged tile (${gx + 1}, ${gy + 1})`;
    });

    function animateHeroMap() {
      phase += 0.06;
      if (ping) {
        ping.alpha = Math.max(0, ping.alpha - 0.025);
        if (ping.alpha <= 0) ping = null;
      }
      renderMapCanvas(heroCanvas, heroMap, demoTokens, ping, phase);
      requestAnimationFrame(animateHeroMap);
    }
    animateHeroMap();
  }

  // Class Showcase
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
        if (SFX) SFX.click();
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
          <div class="cls-avatar" style="background:${cls.color};--cls-glow:${cls.color}66">${cls.icon}</div>
          <div>
            <h3>${cls.name}</h3>
            <span class="cls-role-tag">${CLASS_ROLES[cls.id] || 'Adventurer'}</span>
          </div>
        </div>
        <div class="cls-pills">
          <span class="cls-pill">❤️ ${cls.maxHp} Max HP</span>
          <span class="cls-pill">🛡️ AC ${cls.ac}</span>
          <span class="cls-pill">👣 Speed ${cls.speed} tiles</span>
        </div>
        <div class="cls-stats-grid">${statsHtml}</div>
        <a href="./play.html?class=${encodeURIComponent(cls.id)}" class="btn-gold full shimmer">⚔️ Play as ${cls.name} →</a>
      </div>
      <div>
        <div class="cls-abilities-title">Signature Actions &amp; Spells</div>
        <div class="cls-abilities-grid">${abilitiesHtml}</div>
      </div>
    `;
  }
  renderClassShowcase();

  // Four Painted Realms Gallery with Art <-> Grid Toggle!
  const mapsGalleryEl = document.getElementById('maps-gallery');
  if (mapsGalleryEl) {
    mapsGalleryEl.innerHTML = '';
    Object.values(Engine.MAPS).forEach((m) => {
      const card = document.createElement('article');
      card.className = 'map-card';

      const media = document.createElement('div');
      media.className = 'map-media';

      const img = document.createElement('img');
      img.src = REALM_IMAGES[m.id] || './assets/tavern.jpg';
      img.alt = m.name;

      const canvas = document.createElement('canvas');
      canvas.width = 480;
      canvas.height = 270;
      canvas.className = 'hidden-layer';
      const tokens = (m.defaultSpawns || []).map((sp) => {
        const mon = Engine.MONSTERS[sp.type] || Engine.MONSTERS.goblin;
        return { x: sp.x, y: sp.y, icon: mon.icon, color: mon.color };
      });
      tokens.push({ x: 2, y: 5, icon: '⚔️', color: '#d9483b', isHero: true });
      renderMapCanvas(canvas, m, tokens);

      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'map-toggle-btn';
      toggleBtn.textContent = '🗺️ View Grid';
      toggleBtn.addEventListener('click', () => {
        const showingGrid = !canvas.classList.contains('hidden-layer');
        canvas.classList.toggle('hidden-layer', showingGrid);
        toggleBtn.textContent = showingGrid ? '🗺️ View Grid' : '🎨 View Art';
        if (SFX) SFX.click();
      });

      const badge = document.createElement('span');
      badge.className = 'map-badge-chip';
      badge.textContent = REALM_TAGS[m.id] || 'Encounter Map';

      media.appendChild(img);
      media.appendChild(canvas);
      media.appendChild(toggleBtn);
      media.appendChild(badge);

      const body = document.createElement('div');
      body.className = 'map-card-body';
      body.innerHTML = `
        <h3>${m.name}</h3>
        <p>${m.description}</p>
        <div class="map-card-footer">
          <span class="map-meta">16&times;11 Grid &bull; ${(m.defaultSpawns || []).length} Default Enemies</span>
          <a href="./play.html?map=${encodeURIComponent(m.id)}" class="btn-gold small">Launch Realm →</a>
        </div>
      `;

      card.appendChild(media);
      card.appendChild(body);
      mapsGalleryEl.appendChild(card);
    });
  }

  // Bestiary
  const bestiaryGridEl = document.getElementById('bestiary-grid');
  if (bestiaryGridEl) {
    bestiaryGridEl.innerHTML = '';
    Object.values(Engine.MONSTERS).forEach((mon) => {
      const th = THREAT[mon.type] || { label: 'Foe', cls: '' };
      const card = document.createElement('div');
      card.className = `monster-card ${th.cls}`;
      card.innerHTML = `
        <span class="threat-badge ${th.cls}">${th.label}</span>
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

  // Dice Shrine Demo + Spark Burst + SFX
  const rollDisplay = document.getElementById('demo-roll-display');
  const rollHistoryEl = document.getElementById('demo-roll-history');
  const demoForm = document.getElementById('demo-dice-form');
  const demoInput = document.getElementById('demo-dice-input');
  const demoMuteBtn = document.getElementById('demo-mute-btn');
  const sparkCanvas = document.getElementById('dice-sparks');
  const history = [];
  let sparks = [];

  if (demoMuteBtn && SFX) {
    const syncMute = () => { demoMuteBtn.textContent = SFX.isMuted() ? '🔇 SFX Off' : '🔊 SFX On'; };
    syncMute();
    demoMuteBtn.addEventListener('click', () => { SFX.toggleMute(); syncMute(); });
  }

  function spawnSparks(color = '#ffd43b', count = 28) {
    if (!sparkCanvas) return;
    sparkCanvas.width = sparkCanvas.clientWidth || 800;
    sparkCanvas.height = sparkCanvas.clientHeight || 360;
    const cx = sparkCanvas.width * 0.72;
    const cy = sparkCanvas.height * 0.45;
    for (let i = 0; i < count; i++) {
      const ang = Math.random() * Math.PI * 2;
      const spd = 2 + Math.random() * 5.5;
      sparks.push({ x: cx, y: cy, vx: Math.cos(ang) * spd, vy: Math.sin(ang) * spd, life: 1, color, r: 2 + Math.random() * 3 });
    }
  }

  if (sparkCanvas) {
    const sctx = sparkCanvas.getContext('2d');
    function tickSparks() {
      if (sparks.length > 0) {
        sctx.clearRect(0, 0, sparkCanvas.width, sparkCanvas.height);
        sparks = sparks.filter((s) => s.life > 0.02);
        sparks.forEach((s) => {
          s.x += s.vx;
          s.y += s.vy;
          s.vy += 0.1;
          s.life -= 0.025;
          sctx.globalAlpha = s.life;
          sctx.fillStyle = s.color;
          sctx.beginPath();
          sctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
          sctx.fill();
        });
        sctx.globalAlpha = 1;
      }
      requestAnimationFrame(tickSparks);
    }
    tickSparks();
  }

  function runDemoRoll(formula) {
    const res = Engine.parseAndRollDice(formula);
    if (!rollDisplay) return;
    if (SFX) {
      SFX.dice();
      if (res.crit) setTimeout(() => SFX.crit(), 160);
      else if (res.fumble) setTimeout(() => SFX.fumble(), 160);
    }
    rollDisplay.classList.remove('crit', 'fumble', 'tumble');
    void rollDisplay.offsetWidth;
    rollDisplay.classList.add('tumble');
    if (res.crit) {
      rollDisplay.classList.add('crit');
      spawnSparks('#ffe066', 44);
    } else if (res.fumble) {
      rollDisplay.classList.add('fumble');
      spawnSparks('#ff6b6b', 22);
    } else {
      spawnSparks('#f2ba54', 12);
    }

    const status = res.crit ? ' 🌟 NATURAL 20 CRIT!' : res.fumble ? ' 💀 NATURAL 1 FUMBLE!' : '';
    rollDisplay.innerHTML = `
      <div class="demo-roll-label">Rolled ${res.formula}${status}</div>
      <div class="demo-d20-stage"><div class="d20-poly"><span class="demo-roll-number">${res.total}</span></div></div>
      <div class="demo-roll-breakdown">Breakdown: [${res.breakdown.join(' ')}]</div>
    `;
    history.unshift(`${res.formula}: ${res.total}${res.crit ? '!' : ''}`);
    if (history.length > 6) history.pop();
    if (rollHistoryEl) rollHistoryEl.innerHTML = history.map((h) => `<span class="history-chip">${h}</span>`).join('');
  }

  document.querySelectorAll('.demo-die-btn').forEach((btn) => {
    btn.addEventListener('click', () => runDemoRoll(btn.dataset.die));
  });
  if (demoForm) {
    demoForm.addEventListener('submit', (e) => {
      e.preventDefault();
      runDemoRoll((demoInput.value || '1d20').trim());
    });
  }
})();
