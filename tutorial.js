/* Realms of Valor — Interactive Beginner's D&D & App Tutorial */
(function () {
  const STORAGE_KEY = 'rov_tutorial_done';

  const STEPS = [
    {
      icon: '🐉',
      tag: 'Welcome • 1 of 8',
      title: 'Welcome to Realms of Valor!',
      body: 'Never played Dungeons & Dragons? No worries! You control a <strong>Hero</strong>, team up with friends, and roll a <strong>20-sided die (d20)</strong> to see if your attacks, spells, and daring ideas succeed.',
      tip: 'You can replay this guide anytime by clicking the <strong>?</strong> button at the top.',
      highlight: null,
      mobilePane: 'map'
    },
    {
      icon: '🔑',
      tag: 'Multiplayer • 2 of 8',
      title: 'Invite Your Friends',
      body: 'See the glowing <strong>5-character Room Code</strong> in the top-right corner? Share it (or tap <strong>Invite</strong>) so friends can join from any PC, Mac, iPad, or phone — no account or download needed!',
      tip: 'Anyone can join mid-adventure, and every move syncs live across the table.',
      highlight: '.room-pill',
      mobilePane: 'map'
    },
    {
      icon: '🛡️',
      tag: 'Character Sheet • 3 of 8',
      title: 'HP, AC & Your 6 Stats',
      body: '<strong>HP (Hit Points)</strong> is your health — hit 0 and you fall! <strong>AC (Armor Class)</strong> is how hard you are to hit. Tap any of your 6 stats (<strong>STR, DEX, CON, INT, WIS, CHA</strong>) to roll an instant ability check.',
      tip: 'Higher modifier (like <code>+4</code>) = better chance to succeed at checks using that stat.',
      highlight: '#hero-sheet-section',
      mobilePane: 'sheet',
      drawerTab: 'sheet'
    },
    {
      icon: '🗺️',
      tag: 'Movement • 4 of 8',
      title: 'Moving Around the Map',
      body: 'Move your hero token anywhere open on the grid:<br>• <strong>Drag</strong> your hero with mouse or finger<br>• <strong>Tap any empty tile</strong> to step straight there<br>• Use <strong>WASD / Arrow Keys</strong> on PC, or tap <strong>🕹️ Pad</strong> for an on-screen D-Pad!',
      tip: 'Brown tables/pillars provide cover. Solid walls block movement (unless you are the DM!).',
      highlight: '.canvas-container',
      mobilePane: 'map'
    },
    {
      icon: '⚔️',
      tag: 'Combat • 5 of 8',
      title: 'Roll for Initiative & Turns',
      body: 'When monsters attack, hit <strong>⚔️ Roll Initiative</strong>! Everyone rolls to decide turn order. A glowing <strong>gold ring</strong> shines under whoever acts next — tap <strong>➡️ Next Turn</strong> when you finish.',
      tip: 'In exploration mode (before Initiative), your party can move freely to scout rooms.',
      highlight: '#start-combat-btn',
      mobilePane: 'map'
    },
    {
      icon: '🎯',
      tag: 'Attacks & Spells • 6 of 8',
      title: 'Target Foes & Unleash Abilities',
      body: '<strong>Step 1:</strong> Tap any monster token on the map to target them (a <em>red dashed ring</em> appears).<br><strong>Step 2:</strong> Click an attack or spell on your Hero Sheet!<br>If your attack roll <strong>≥ enemy AC</strong>, you <strong>HIT</strong> and deal damage. A <strong>Natural 20</strong> doubles your damage dice!',
      tip: 'Healing spells work the same way — tap yourself or an ally, then cast Cure Wounds!',
      highlight: '#abilities-list',
      mobilePane: 'sheet',
      drawerTab: 'sheet'
    },
    {
      icon: '🎲',
      tag: 'Dice & Story • 7 of 8',
      title: 'The Dice Roller & Adventure Log',
      body: 'Use the <strong>Dice Roller</strong> for checks the DM asks for (like sneaking past a guard or picking a lock). Every roll, hit, crit, and chat message appears live in the <strong>Adventure Log</strong>.',
      tip: 'Try typing a custom roll like <code>2d6+3</code> or <code>1d20+5</code>!',
      highlight: '.dice-tray-section',
      mobilePane: 'log',
      drawerTab: 'log',
      showPracticeRoll: true
    },
    {
      icon: '👑',
      tag: 'Ready to Play! • 8 of 8',
      title: 'No DM? No Problem!',
      body: 'Play with a human <strong>Dungeon Master</strong> who narrates and spawns monsters — OR play pure co-op by tapping <strong>🤖 Auto Monster</strong> so the built-in AI moves and attacks for enemies. Tap <strong>🏕️ Rest</strong> between battles to restore full HP &amp; spells!',
      tip: 'You are ready, adventurer. Good luck and may the dice favor you!',
      highlight: '#monster-ai-btn',
      mobilePane: 'map'
    }
  ];

  let currentStep = 0;
  let overlayEl = null;
  let currentHighlighted = null;
  let hasAutoShown = false;

  function clearHighlight() {
    if (currentHighlighted) {
      currentHighlighted.classList.remove('tut-spotlight');
      currentHighlighted = null;
    }
  }

  function ensureOverlay() {
    if (overlayEl) return overlayEl;
    overlayEl = document.createElement('div');
    overlayEl.id = 'tutorial-overlay';
    overlayEl.className = 'tut-overlay hidden';
    overlayEl.innerHTML = `
      <div class="tut-card" role="dialog" aria-modal="true" aria-labelledby="tut-title">
        <div class="tut-top">
          <span id="tut-tag" class="tut-tag"></span>
          <button id="tut-skip-btn" type="button" class="tut-close" aria-label="Skip Tutorial">Skip ✕</button>
        </div>
        <div class="tut-progress"><div id="tut-progress-fill" class="tut-progress-fill"></div></div>
        <div class="tut-head">
          <span id="tut-icon" class="tut-icon"></span>
          <h3 id="tut-title"></h3>
        </div>
        <p id="tut-body" class="tut-body"></p>
        <div id="tut-tip" class="tut-tip"></div>
        <div id="tut-practice-wrap" class="tut-practice hidden">
          <button id="tut-practice-btn" type="button" class="tut-practice-btn">🎲 Roll a Practice d20!</button>
          <span id="tut-practice-result" class="tut-practice-result"></span>
        </div>
        <div class="tut-actions">
          <button id="tut-prev-btn" type="button" class="tut-btn secondary">← Back</button>
          <div id="tut-dots" class="tut-dots"></div>
          <button id="tut-next-btn" type="button" class="tut-btn primary">Next →</button>
        </div>
      </div>
    `;
    document.body.appendChild(overlayEl);

    overlayEl.querySelector('#tut-skip-btn').addEventListener('click', closeTutorial);
    overlayEl.querySelector('#tut-prev-btn').addEventListener('click', () => goTo(currentStep - 1));
    overlayEl.querySelector('#tut-next-btn').addEventListener('click', () => {
      if (currentStep >= STEPS.length - 1) closeTutorial();
      else goTo(currentStep + 1);
    });
    overlayEl.querySelector('#tut-practice-btn').addEventListener('click', () => {
      const r = Math.floor(Math.random() * 20) + 1;
      const resEl = overlayEl.querySelector('#tut-practice-result');
      if (window.RealmsSFX) {
        window.RealmsSFX.dice();
        if (r === 20) setTimeout(() => window.RealmsSFX.crit(), 140);
        else if (r === 1) setTimeout(() => window.RealmsSFX.fumble(), 140);
      }
      resEl.textContent = r === 20 ? `20 — 🌟 NAT 20 CRIT!` : r === 1 ? `1 — 💀 NAT 1!` : `You rolled ${r}!`;
      resEl.className = `tut-practice-result ${r === 20 ? 'crit' : r === 1 ? 'fumble' : ''}`;
    });

    // Keyboard navigation
    window.addEventListener('keydown', (e) => {
      if (!overlayEl || overlayEl.classList.contains('hidden')) return;
      if (e.key === 'Escape') closeTutorial();
      else if (e.key === 'ArrowRight') goTo(Math.min(STEPS.length - 1, currentStep + 1));
      else if (e.key === 'ArrowLeft') goTo(Math.max(0, currentStep - 1));
    });

    return overlayEl;
  }

  function applyStepViewHint(step) {
    // On mobile phones, switch bottom tab to show the relevant pane
    if (window.innerWidth < 768 && step.mobilePane) {
      const tab = document.querySelector(`.mob-tab[data-pane="${step.mobilePane}"]`);
      if (tab) tab.click();
    }
    // On iPad, open the relevant drawer tab if needed (only when step specifically points inside sheet/log)
    else if (window.innerWidth >= 768 && window.innerWidth <= 1150) {
      const closeBtn = document.getElementById('tablet-drawer-close');
      const openBtn = document.getElementById('tablet-drawer-btn');
      if (step.drawerTab) {
        if (openBtn && document.getElementById('tablet-drawer')?.classList.contains('hidden')) openBtn.click();
        const dt = document.querySelector(`.drawer-tab[data-drawer-tab="${step.drawerTab}"]`);
        if (dt) dt.click();
      } else if (closeBtn && !document.getElementById('tablet-drawer')?.classList.contains('hidden')) {
        closeBtn.click();
      }
    }
  }

  function goTo(index) {
    currentStep = Math.max(0, Math.min(STEPS.length - 1, index));
    const step = STEPS[currentStep];
    const el = ensureOverlay();

    applyStepViewHint(step);
    clearHighlight();

    el.querySelector('#tut-tag').textContent = step.tag;
    el.querySelector('#tut-icon').textContent = step.icon;
    el.querySelector('#tut-title').textContent = step.title;
    el.querySelector('#tut-body').innerHTML = step.body;
    el.querySelector('#tut-tip').innerHTML = `💡 ${step.tip}`;
    el.querySelector('#tut-progress-fill').style.width = `${((currentStep + 1) / STEPS.length) * 100}%`;

    const practiceWrap = el.querySelector('#tut-practice-wrap');
    if (step.showPracticeRoll) {
      practiceWrap.classList.remove('hidden');
      el.querySelector('#tut-practice-result').textContent = '';
    } else {
      practiceWrap.classList.add('hidden');
    }

    const prevBtn = el.querySelector('#tut-prev-btn');
    const nextBtn = el.querySelector('#tut-next-btn');
    prevBtn.disabled = currentStep === 0;
    prevBtn.style.opacity = currentStep === 0 ? '0.4' : '1';
    nextBtn.textContent = currentStep === STEPS.length - 1 ? '⚔️ Start Playing!' : 'Next →';

    // Step dots
    const dotsEl = el.querySelector('#tut-dots');
    dotsEl.innerHTML = '';
    STEPS.forEach((_, idx) => {
      const d = document.createElement('button');
      d.type = 'button';
      d.className = `tut-dot ${idx === currentStep ? 'active' : ''}`;
      d.setAttribute('aria-label', `Step ${idx + 1}`);
      d.addEventListener('click', () => goTo(idx));
      dotsEl.appendChild(d);
    });

    if (step.highlight) {
      setTimeout(() => {
        const target = document.querySelector(step.highlight);
        if (target && target.offsetParent !== null) {
          target.classList.add('tut-spotlight');
          currentHighlighted = target;
          target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }, 60);
    }

    if (window.RealmsSFX) window.RealmsSFX.click();
  }

  function openTutorial(startIndex = 0) {
    ensureOverlay().classList.remove('hidden');
    goTo(startIndex);
  }

  function closeTutorial() {
    clearHighlight();
    if (overlayEl) overlayEl.classList.add('hidden');
    localStorage.setItem(STORAGE_KEY, '1');
    if (window.RealmsSFX) window.RealmsSFX.click();
  }

  // Expose globally
  window.RealmsTutorial = {
    open: openTutorial,
    close: closeTutorial,
    maybeAutoStart: () => {
      if (hasAutoShown) return;
      hasAutoShown = true;
      const force = new URLSearchParams(window.location.search).get('tutorial') === '1';
      if (force || localStorage.getItem(STORAGE_KEY) !== '1') {
        setTimeout(() => openTutorial(0), 450);
      }
    }
  };

  // Wire buttons on DOM ready
  document.addEventListener('DOMContentLoaded', () => {
    const topBtn = document.getElementById('tutorial-open-btn');
    const lobbyBtn = document.getElementById('lobby-tutorial-btn');
    if (topBtn) topBtn.addEventListener('click', () => openTutorial(0));
    if (lobbyBtn) lobbyBtn.addEventListener('click', () => openTutorial(0));
  });
})();
