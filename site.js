/* Realms of Valor — Website Script (Authentic D&D Edition) */
(function () {
  const Engine = window.RealmsEngine;
  const SFX = window.RealmsSFX;
  if (!Engine) return;

  const THEMES = {
    tavern:  { floorA: '#503926', floorB: '#463120', wall: '#20150e', hazard: '#c2571f', cover: '#6d4a2d' },
    crypt:   { floorA: '#323438', floorB: '#2a2c30', wall: '#141416', hazard: '#2c5d6b', cover: '#47474b' },
    forest:  { floorA: '#2f4528', floorB: '#283b22', wall: '#192416', hazard: '#2c6582', cover: '#214d28' },
    lair:    { floorA: '#332420', floorB: '#291c19', wall: '#140e0c', hazard: '#c44618', cover: '#4d322b' },
    cairo:   { floorA: '#574734', floorB: '#4b3d2c', wall: '#241b13', hazard: '#b58d35', cover: '#756045' },
    shibuya: { floorA: '#2d2c31', floorB: '#252429', wall: '#121114', hazard: '#7a2525', cover: '#45434c' }
  };

  const CLASS_ROLES = {
    fighter:        'Classic D&D · Martial Frontline',
    wizard:         'Classic D&D · Arcane Evocation',
    rogue:          'Classic D&D · Finesse & Stealth',
    cleric:         'Classic D&D · Divine Healer',
    ranger:         'Classic D&D · Marksman',
    bard:           'Classic D&D · Lore & Support',
    stand_user:     "JoJo's Bizarre Adventure · Star Stand",
    hamon_monk:     "JoJo's Bizarre Adventure · Solar Ripple",
    chariot_fencer: "JoJo's Bizarre Adventure · Silver Rapier",
    emerald_sniper: "JoJo's Bizarre Adventure · Crystal Volley",
    med_support:    "JoJo's Bizarre Adventure · Restoration",
    sorcerer:       'Jujutsu Kaisen · Black Flash & Domain',
    limitless:      'Jujutsu Kaisen · Infinity & Purple',
    shikigami:      'Jujutsu Kaisen · Ten Shadows',
    cursed_blade:   'Jujutsu Kaisen · Cursed Weapon',
    rct_healer:     'Jujutsu Kaisen · Positive Energy'
  };

  const REALM_IMAGES = {
    tavern:      './assets/tavern.jpg',
    crypt:       './assets/crypt.jpg',
    forest:      './assets/forest.jpg',
    lair:        './assets/lair.jpg',
    cairo_alley: './assets/cairo.jpg',
    cairo:       './assets/cairo.jpg',
    dio_throne:  './assets/cairo.jpg',
    jjk_school:  './assets/shibuya.jpg',
    shibuya:     './assets/shibuya.jpg',
    shrine:      './assets/shibuya.jpg'
  };

  const REALM_TAGS = {
    tavern:      'Classic D&D · Act I',
    forest:      'Classic D&D · Act II',
    crypt:       'Classic D&D · Act III',
    lair:        'Classic D&D · Finale',
    cairo_alley: "JoJo's · Act I",
    cairo:       "JoJo's · Act II",
    dio_throne:  "JoJo's · Finale",
    jjk_school:  'Jujutsu Kaisen · Ch. I',
    shibuya:     'Jujutsu Kaisen · Ch. II',
    shrine:      'Jujutsu Kaisen · Finale'
  };

  const MONSTER_META = {
    goblin:         { cr: 'CR 1/4', type: 'Small humanoid (goblinoid), chaotic evil' },
    skeleton:       { cr: 'CR 1/4', type: 'Medium undead, lawful evil' },
    orc:            { cr: 'CR 1/2', type: 'Medium humanoid (orc), chaotic evil' },
    cultist:        { cr: 'CR 1',   type: 'Medium humanoid, dark devotion' },
    mimic:          { cr: 'CR 2',   type: 'Medium monstrosity (shapechanger)' },
    dragon:         { cr: 'CR 10 · Boss', type: 'Large dragon, chaotic evil', boss: true },
    stand_assassin: { cr: 'CR 2',   type: "JoJo's Bizarre Adventure · Enemy Stand User" },
    vampire:        { cr: 'CR 3',   type: "JoJo's Bizarre Adventure · Undead Stalker" },
    dio:            { cr: 'CR 12 · Boss', type: "JoJo's Bizarre Adventure · Time-Stop Vampire", boss: true },
    cursed_spirit:  { cr: 'CR 2',   type: 'Jujutsu Kaisen · Grade 2 Curse' },
    disaster_curse: { cr: 'CR 4',   type: 'Jujutsu Kaisen · Special Grade Curse' },
    sukuna:         { cr: 'CR 14 · Boss', type: 'Jujutsu Kaisen · King of Curses', boss: true }
  };

  // Scroll header state
  const siteHeader = document.getElementById('site-header');
  window.addEventListener('scroll', () => {
    if (siteHeader) siteHeader.classList.toggle('scrolled', window.scrollY > 24);
  }, { passive: true });

  // Mobile nav
  const mobileMenuBtn = document.getElementById('mobile-menu-btn');
  const siteNav = document.getElementById('site-nav');
  if (mobileMenuBtn && siteNav) {
    mobileMenuBtn.addEventListener('click', () => siteNav.classList.toggle('open'));
    siteNav.querySelectorAll('a').forEach((a) => a.addEventListener('click', () => siteNav.classList.remove('open')));
  }

  // PWA Service Worker + Install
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
      pwaHintText.textContent = 'iOS Safari: tap Share, then Add to Home Screen. Chrome or Edge: use the install icon in the address bar.';
      pwaHintText.style.color = '#e3c271';
    }
  }
  if (navInstallBtn) navInstallBtn.addEventListener('click', installPwa);
  if (dlInstallBtn) dlInstallBtn.addEventListener('click', installPwa);

  // Quick Join Room Code
  const quickJoinForm = document.getElementById('quick-join-form');
  const quickRoomInput = document.getElementById('quick-room-code');
  if (quickJoinForm) {
    quickJoinForm.addEventListener('submit', (e) => {
      e.preventDefault();
      const code = (quickRoomInput.value || '').trim().toUpperCase();
      window.location.href = code ? `./play.html?room=${encodeURIComponent(code)}&mode=join` : './play.html?mode=join';
    });
  }

  // Hand-drawn cartographic grid renderer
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
          ctx.fillStyle = 'rgba(0,0,0,0.14)';
          ctx.fillRect(px, py + tileH * 0.5, tileW, 1);
        }
        if (tile === 1) {
          ctx.fillStyle = pal.wall;
          ctx.fillRect(px, py, tileW, tileH);
          ctx.strokeStyle = 'rgba(200,155,60,0.08)';
          ctx.strokeRect(px + 1, py + 1, tileW - 2, tileH - 2);
        } else if (tile === 2) {
          ctx.save();
          ctx.globalAlpha = 0.78 + Math.sin(phase * 1.2 + x + y) * 0.14;
          ctx.fillStyle = pal.hazard;
          ctx.fillRect(px + 1.5, py + 1.5, tileW - 3, tileH - 3);
          ctx.restore();
        } else if (tile === 3) {
          ctx.fillStyle = pal.cover;
          ctx.beginPath();
          const pad = tileW * 0.15;
          ctx.roundRect(px + pad, py + pad, tileW - pad * 2, tileH - pad * 2, 4);
          ctx.fill();
          ctx.strokeStyle = 'rgba(232,210,165,0.16)';
          ctx.stroke();
        } else if (tile === 4) {
          ctx.fillStyle = '#c89b3c';
          ctx.fillRect(px + tileW * 0.26, py + tileH * 0.3, tileW * 0.48, tileH * 0.4);
          ctx.strokeStyle = '#3a2410';
          ctx.lineWidth = 1.5;
          ctx.strokeRect(px + tileW * 0.26, py + tileH * 0.3, tileW * 0.48, tileH * 0.4);
        }
        ctx.strokeStyle = 'rgba(20, 14, 10, 0.28)';
        ctx.lineWidth = 0.8;
        ctx.strokeRect(px, py, tileW, tileH);
      }
    }

    // Subtle aged candlelight vignette
    const vg = ctx.createRadialGradient(canvas.width / 2, canvas.height / 2, canvas.width * 0.16, canvas.width / 2, canvas.height / 2, canvas.width * 0.65);
    vg.addColorStop(0, 'rgba(230, 185, 110, 0.06)');
    vg.addColorStop(1, 'rgba(0, 0, 0, 0.38)');
    ctx.fillStyle = vg;
    ctx.fillRect(0, 0, canvas.width, canvas.height);

    // Subtle compass marker
    ctx.save();
    ctx.font = 'bold 11px Cinzel, Georgia, serif';
    ctx.fillStyle = 'rgba(227, 194, 113, 0.5)';
    ctx.textAlign = 'right';
    ctx.fillText('N ↑', canvas.width - 12, 20);
    ctx.restore();

    if (pingTile && pingTile.alpha > 0.02) {
      const cx = pingTile.x * tileW + tileW / 2;
      const cy = pingTile.y * tileH + tileH / 2;
      ctx.save();
      ctx.strokeStyle = `rgba(227, 194, 113, ${pingTile.alpha})`;
      ctx.lineWidth = 2.5;
      ctx.beginPath();
      ctx.arc(cx, cy, tileW * (0.35 + (1 - pingTile.alpha) * 1.1), 0, Math.PI * 2);
      ctx.stroke();
      ctx.restore();
    }

    (tokens || []).forEach((tok) => {
      const cx = tok.x * tileW + tileW / 2;
      const cy = tok.y * tileH + tileH / 2;
      const r = tileW * 0.36;
      if (tok.active) {
        ctx.save();
        ctx.strokeStyle = '#e3c271';
        ctx.lineWidth = 2.5;
        ctx.beginPath();
        ctx.arc(cx, cy, r + 4, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      ctx.save();
      ctx.fillStyle = 'rgba(0,0,0,0.48)';
      ctx.beginPath();
      ctx.arc(cx + 1.5, cy + 2.5, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = tok.isHero ? '#7c1f1f' : '#2d3b22';
      ctx.beginPath();
      ctx.arc(cx, cy, r, 0, Math.PI * 2);
      ctx.fill();
      ctx.lineWidth = 2;
      ctx.strokeStyle = tok.isHero ? '#e3c271' : '#a8997f';
      ctx.stroke();
      ctx.font = `bold ${Math.round(tileW * 0.38)}px Cinzel, Georgia, serif`;
      ctx.fillStyle = '#f2e8d4';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText(tok.glyph || 'H', cx, cy + 1);
      ctx.restore();
    });
  }

  // Hero Plate Preview Canvas
  const heroCanvas = document.getElementById('hero-preview-canvas');
  const pingLabel = document.getElementById('preview-ping-label');
  if (heroCanvas) {
    const heroMap = Engine.MAPS.tavern;
    const demoTokens = [
      { x: 4, y: 4, glyph: 'F', isHero: true, active: true },
      { x: 3, y: 6, glyph: 'W', isHero: true },
      { x: 6, y: 7, glyph: 'R', isHero: true },
      { x: 12, y: 2, glyph: 'G' },
      { x: 13, y: 7, glyph: 'G' },
      { x: 10, y: 5, glyph: 'O' }
    ];
    let ping = null;
    let phase = 0;

    heroCanvas.addEventListener('click', (evt) => {
      const rect = heroCanvas.getBoundingClientRect();
      const gx = Math.floor(((evt.clientX - rect.left) / rect.width) * heroMap.cols);
      const gy = Math.floor(((evt.clientY - rect.top) / rect.height) * heroMap.rows);
      ping = { x: gx, y: gy, alpha: 1 };
      if (SFX) SFX.click();
      if (pingLabel) pingLabel.textContent = `Square ${String.fromCharCode(65 + (gx % 16))}${gy + 1}`;
    });

    function tick() {
      phase += 0.05;
      if (ping) {
        ping.alpha = Math.max(0, ping.alpha - 0.025);
        if (ping.alpha <= 0) ping = null;
      }
      renderMapCanvas(heroCanvas, heroMap, demoTokens, ping, phase);
      requestAnimationFrame(tick);
    }
    tick();
  }

  // Worlds Showcase
  const worldsEl = document.getElementById('worlds-showcase');
  if (worldsEl && Engine.WORLDS) {
    worldsEl.innerHTML = '';
    Object.values(Engine.WORLDS).forEach((w) => {
      const card = document.createElement('article');
      card.className = 'world-showcase-card';
      const actsHtml = w.acts.map((a) => `<li>&rsaquo; ${a.title}</li>`).join('');
      card.innerHTML = `
        <div class="world-cover">
          <img src="${w.cover}" alt="${w.name}" />
          <span class="world-cover-tag">${w.acts.length} Acts &middot; ${w.classes.length} Classes</span>
        </div>
        <div class="world-body">
          <h3>${w.name}</h3>
          <p>${w.subtitle}</p>
          <ul class="world-acts-list">${actsHtml}</ul>
          <a href="./play.html?world=${encodeURIComponent(w.id)}" class="btn-crimson full">Play ${w.shortName} With Friends</a>
        </div>
      `;
      worldsEl.appendChild(card);
    });
  }

  // Class Folio Showcase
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
      btn.textContent = cls.name;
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
            <span class="cls-use-badge">${typeof ab.uses === 'number' ? `${ab.uses} / Rest` : 'At-Will'}</span>
          </div>
          <p>${ab.desc}</p>
        </div>
      `)
      .join('');

    classDetailEl.innerHTML = `
      <div>
        <div class="cls-badge-header">
          <div class="cls-avatar" style="background:#541a1a"><span style="font-family:Cinzel,serif;font-weight:800;color:#e3c271;font-size:1.6rem">${cls.name[0]}</span></div>
          <div>
            <h3>${cls.name}</h3>
            <span class="cls-role-tag">${CLASS_ROLES[cls.id] || 'Adventurer'}</span>
          </div>
        </div>
        <div class="cls-pills">
          <span class="cls-pill"><strong>HP</strong> ${cls.maxHp}</span>
          <span class="cls-pill"><strong>AC</strong> ${cls.ac}</span>
          <span class="cls-pill"><strong>Speed</strong> ${cls.speed * 5} ft.</span>
        </div>
        <div class="cls-stats-grid">${statsHtml}</div>
        <a href="./play.html?class=${encodeURIComponent(cls.id)}" class="btn-crimson full">Play as ${cls.name}</a>
      </div>
      <div>
        <div class="cls-abilities-title">Features, Attacks &amp; Spells</div>
        <div class="cls-abilities-grid">${abilitiesHtml}</div>
      </div>
    `;
  }
  renderClassShowcase();

  // Four Battlefields Atlas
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
        return { x: sp.x, y: sp.y, glyph: mon.name[0] };
      });
      tokens.push({ x: 2, y: 5, glyph: 'H', isHero: true });
      renderMapCanvas(canvas, m, tokens);

      const toggleBtn = document.createElement('button');
      toggleBtn.type = 'button';
      toggleBtn.className = 'map-toggle-btn';
      toggleBtn.textContent = 'View Grid';
      toggleBtn.addEventListener('click', () => {
        const showingGrid = !canvas.classList.contains('hidden-layer');
        canvas.classList.toggle('hidden-layer', showingGrid);
        toggleBtn.textContent = showingGrid ? 'View Grid' : 'View Painting';
        if (SFX) SFX.click();
      });

      const badge = document.createElement('span');
      badge.className = 'map-badge-chip';
      badge.textContent = REALM_TAGS[m.id] || 'Battlefield';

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
          <span class="map-meta">16&times;11 Grid &middot; ${(m.defaultSpawns || []).length} Encounters</span>
          <a href="./play.html?map=${encodeURIComponent(m.id)}" class="btn-brass-outline small">Open Map</a>
        </div>
      `;

      card.appendChild(media);
      card.appendChild(body);
      mapsGalleryEl.appendChild(card);
    });
  }

  // Monster Manual 5e-style Stat Blocks
  const bestiaryGridEl = document.getElementById('bestiary-grid');
  if (bestiaryGridEl) {
    bestiaryGridEl.innerHTML = '';
    Object.values(Engine.MONSTERS).forEach((mon) => {
      const meta = MONSTER_META[mon.type] || { cr: 'CR 1', type: 'Medium creature' };
      const card = document.createElement('div');
      card.className = `statblock ${meta.boss ? 'boss' : ''}`;
      card.innerHTML = `
        <div class="sb-head">
          <h3>${mon.name}</h3>
          <span class="sb-cr">${meta.cr}</span>
        </div>
        <div class="sb-sub">${meta.type}</div>
        <div class="sb-props">
          <span><strong>AC</strong> ${mon.ac}</span>
          <span><strong>HP</strong> ${mon.maxHp}</span>
          <span><strong>Init</strong> +${mon.initBonus}</span>
        </div>
        <div class="sb-action"><em>${mon.attackName}.</em> Melee or Ranged Attack: +${mon.toHit} to hit. <em>Hit:</em> ${mon.damageDice} + ${mon.damageBonus} damage.</div>
      `;
      bestiaryGridEl.appendChild(card);
    });
  }

  // Dice Tray Demo
  const rollDisplay = document.getElementById('demo-roll-display');
  const rollHistoryEl = document.getElementById('demo-roll-history');
  const demoForm = document.getElementById('demo-dice-form');
  const demoInput = document.getElementById('demo-dice-input');
  const demoMuteBtn = document.getElementById('demo-mute-btn');
  const history = [];

  if (demoMuteBtn && SFX) {
    const syncMute = () => { demoMuteBtn.textContent = SFX.isMuted() ? 'Sound Off' : 'Sound On'; };
    syncMute();
    demoMuteBtn.addEventListener('click', () => { SFX.toggleMute(); syncMute(); });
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
    if (res.crit) rollDisplay.classList.add('crit');
    else if (res.fumble) rollDisplay.classList.add('fumble');

    const status = res.crit ? ' — Natural 20 Critical' : res.fumble ? ' — Natural 1 Fumble' : '';
    rollDisplay.innerHTML = `
      <div class="demo-roll-label">Rolled ${res.formula}${status}</div>
      <div class="demo-d20-stage"><div class="d20-poly"><span class="demo-roll-number">${res.total}</span></div></div>
      <div class="demo-roll-breakdown">Dice: [${res.breakdown.join(' ')}]</div>
    `;
    history.unshift(`${res.formula}: ${res.total}`);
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
