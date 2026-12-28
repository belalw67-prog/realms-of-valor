/* Realms of Valor — Playable Live Sparring Tutorial vs Mentor Eldrin */
(function () {
  const STORAGE_KEY = 'rov_tutorial_done';

  // Interactive duel stages: each stage waits for the REAL player move (with an optional fallback button!)
  const STAGES = [
    {
      id: 'intro',
      badge: 'Mentor Duel • Start',
      icon: '🧙',
      title: 'Welcome, Apprentice!',
      say: "I'm <strong>Eldrin</strong>, your Dungeon Master! Instead of reading boring rules, let's <strong>actually play a real mini-duel</strong>. I'll control the <strong>Training Goblin</strong> across the tavern and teach you every move of D&amp;D as we fight!",
      task: 'Tap <strong>Begin the Duel</strong> to step onto the mat.',
      primaryLabel: '⚔️ Begin the Duel!',
      mobilePane: 'map'
    },
    {
      id: 'move',
      badge: 'Move 1 of 7 • Movement',
      icon: '👣',
      title: 'Step Up to Your Foe!',
      say: 'On your turn, you can move up to your Speed across the grid. See the glowing <strong>STEP HERE</strong> tile beside my Goblin? Walk right up to him!',
      task: '<strong>YOUR TURN:</strong> Drag your hero, tap the glowing tile, use <strong>WASD/Arrows</strong>, or tap <strong>🕹️ Pad</strong>.',
      highlight: '.canvas-container',
      helperLabel: 'Move for me →',
      mobilePane: 'map',
      waypoint: { x: 6, y: 5, label: 'STEP HERE' }
    },
    {
      id: 'initiative',
      badge: 'Move 2 of 7 • Initiative',
      icon: '⏱️',
      title: 'Roll for Initiative!',
      say: "Whoa — the Goblin spots you! Before fighting starts in D&amp;D, everyone rolls a <strong>d20 + DEX</strong> called <strong>Initiative</strong> to see who goes first.",
      task: '<strong>YOUR TURN:</strong> Click <strong>⚔️ Roll Initiative</strong> in the toolbar above the map!',
      highlight: '#start-combat-btn',
      helperLabel: 'Roll for me →',
      mobilePane: 'map'
    },
    {
      id: 'target',
      badge: 'Move 3 of 7 • Targeting',
      icon: '🎯',
      title: 'Lock Onto Your Target',
      say: 'To swing a sword or cast a spell, first tell the tabletop <strong>who</strong> you are aiming at. Click or tap the <strong>Training Goblin</strong> on the map!',
      task: '<strong>YOUR TURN:</strong> Tap the <strong>👺 Training Goblin</strong> token (a red dashed ring appears).',
      highlight: '.canvas-container',
      helperLabel: 'Target Goblin →',
      mobilePane: 'map'
    },
    {
      id: 'attack',
      badge: 'Move 4 of 7 • Attack vs AC',
      icon: '⚔️',
      title: 'Strike the Goblin!',
      say: "Every attack rolls <strong>d20 + Bonus</strong> against the enemy's <strong>Armor Class (AC 11)</strong>. Meet or beat 11 and you <strong>HIT</strong> and roll damage! Roll a <strong>20</strong> and damage DOUBLES!",
      task: '<strong>YOUR TURN:</strong> Click any <strong>Attack or Spell</strong> on your Hero Sheet!',
      highlight: '#abilities-list',
      helperLabel: 'Attack now →',
      mobilePane: 'sheet',
      drawerTab: 'sheet'
    },
    {
      id: 'enemy_turn',
      badge: 'Move 5 of 7 • Enemy Turn',
      icon: '👺',
      title: 'My Turn! Watch Out!',
      say: "Ha! Nice swing! Now it's <strong>MY turn</strong> — I'll play the Goblin against you and swing his wooden club at <strong>YOUR Armor Class (AC)</strong>. Let's see if your armor blocks it!",
      task: 'Tap below to watch the Goblin take his turn against you.',
      highlight: '#monster-ai-btn',
      primaryLabel: '👺 Let Goblin Attack Me!',
      mobilePane: 'map'
    },
    {
      id: 'check',
      badge: 'Move 6 of 7 • Ability Check',
      icon: '🎲',
      title: 'Dirty Goblin Trick! Roll a Check!',
      say: 'My Goblin kicks a chair at your legs! Outside plain attacks, D&amp;D uses <strong>Ability Checks</strong>: pick a stat (<strong>STR</strong> to smash it, <strong>DEX</strong> to dodge, <strong>INT</strong> to predict) or roll a <strong>d20</strong>!',
      task: '<strong>YOUR TURN:</strong> Click any <strong>Stat Box</strong> on your sheet OR press <strong>🎲 d20</strong>!',
      highlight: '#stat-blocks',
      helperLabel: 'Roll DEX Check →',
      mobilePane: 'sheet',
      drawerTab: 'sheet'
    },
    {
      id: 'heal',
      badge: 'Move 7 of 7 • Heal & Rest',
      icon: '💚',
      title: 'Patch Yourself Up!',
      say: "Taking hits is part of every hero's story! You can heal with spells like <em>Cure Wounds</em>, drink potions (<strong>+5 HP</strong>), or hit <strong>🏕️ Rest</strong> between fights to restore full HP &amp; spells.",
      task: '<strong>YOUR TURN:</strong> Tap <strong>+5</strong> HP, cast a healing ability, OR click <strong>🏕️ Rest</strong>!',
      highlight: '.hp-adjust-btns',
      helperLabel: 'Heal me →',
      mobilePane: 'sheet',
      drawerTab: 'sheet'
    },
    {
      id: 'finish',
      badge: 'Final Blow • Victory!',
      icon: '🏆',
      title: 'Finish the Training Goblin!',
      say: "You know movement, initiative, targeting, attacks vs AC, enemy turns, skill checks, and healing! <strong>Now finish off the Training Goblin</strong> to earn your Adventurer's Crest!",
      task: '<strong>FINALE:</strong> Target the Goblin and attack until he drops to <strong>0 HP</strong>!',
      highlight: '#abilities-list',
      helperLabel: 'Deliver Final Blow →',
      mobilePane: 'sheet',
      drawerTab: 'sheet'
    },
    {
      id: 'victory',
      badge: 'Tutorial Complete! 🎉',
      icon: '👑',
      title: 'You Are Ready for Adventure!',
      say: "Bravo, hero! You just fought and won a real D&amp;D duel — from rolling initiative all the way to victory. Now gather your friends with a 5-character room code and conquer a real realm!",
      task: 'Choose what to do next:',
      isVictory: true,
      mobilePane: 'map'
    }
  ];

  let active = false;
  let stageIdx = 0;
  let panelEl = null;
  let currentHighlighted = null;
  let waitingAdvance = false;

  function bridge() {
    return window.RealmsTabletop;
  }

  function clearHighlight() {
    if (currentHighlighted) {
      currentHighlighted.classList.remove('tut-spotlight');
      currentHighlighted = null;
    }
  }

  function ensurePanel() {
    if (panelEl) return panelEl;
    panelEl = document.createElement('div');
    panelEl.id = 'mentor-duel-hud';
    panelEl.className = 'tut-overlay duel-mode hidden';
    panelEl.innerHTML = `
      <div class="tut-card mentor-card" role="dialog" aria-live="polite">
        <div class="tut-top">
          <span id="md-badge" class="tut-tag"></span>
          <button id="md-exit-btn" type="button" class="tut-close">Exit Duel ✕</button>
        </div>
        <div class="tut-progress"><div id="md-progress" class="tut-progress-fill"></div></div>
        <div class="tut-head">
          <span id="md-icon" class="tut-icon mentor-avatar"></span>
          <h3 id="md-title"></h3>
        </div>
        <p id="md-say" class="tut-body"></p>
        <div id="md-task" class="tut-tip duel-task"></div>
        <div id="md-feedback" class="duel-feedback hidden"></div>
        <div id="md-actions" class="tut-actions duel-actions"></div>
      </div>
    `;
    document.body.appendChild(panelEl);
    panelEl.querySelector('#md-exit-btn').addEventListener('click', exitDuel);
    return panelEl;
  }

  function showFeedback(text, tone = '') {
    if (!panelEl) return;
    const fb = panelEl.querySelector('#md-feedback');
    fb.innerHTML = text;
    fb.className = `duel-feedback ${tone}`;
    fb.classList.remove('hidden');
  }

  function applyDevicePane(stage) {
    if (window.innerWidth < 768 && stage.mobilePane) {
      const tab = document.querySelector(`.mob-tab[data-pane="${stage.mobilePane}"]`);
      if (tab) tab.click();
    } else if (window.innerWidth >= 768 && window.innerWidth <= 1150) {
      const drawer = document.getElementById('tablet-drawer');
      const openBtn = document.getElementById('tablet-drawer-btn');
      const closeBtn = document.getElementById('tablet-drawer-close');
      if (stage.drawerTab) {
        if (openBtn && drawer?.classList.contains('hidden')) openBtn.click();
        const dt = document.querySelector(`.drawer-tab[data-drawer-tab="${stage.drawerTab}"]`);
        if (dt) dt.click();
      } else if (closeBtn && drawer && !drawer.classList.contains('hidden')) {
        closeBtn.click();
      }
    }
  }

  function renderStage() {
    if (!active) return;
    const st = STAGES[stageIdx];
    const el = ensurePanel();
    const api = bridge();

    clearHighlight();
    if (api?.setWaypoint) api.setWaypoint(st.waypoint || null);
    applyDevicePane(st);

    el.classList.remove('hidden');
    el.querySelector('#md-badge').textContent = st.badge;
    el.querySelector('#md-icon').textContent = st.icon;
    el.querySelector('#md-title').textContent = st.title;
    el.querySelector('#md-say').innerHTML = st.say;
    el.querySelector('#md-task').innerHTML = st.task;
    el.querySelector('#md-progress').style.width = `${((stageIdx + 1) / STAGES.length) * 100}%`;
    el.querySelector('#md-feedback').classList.add('hidden');

    const actions = el.querySelector('#md-actions');
    actions.innerHTML = '';

    if (st.isVictory) {
      localStorage.setItem(STORAGE_KEY, '1');
      const hero = api?.getHero?.();
      if (hero && api?.celebrate) api.celebrate(hero.x, hero.y);

      const playBtn = document.createElement('button');
      playBtn.type = 'button';
      playBtn.className = 'tut-btn primary';
      playBtn.textContent = '⚔️ Start Real Adventure!';
      playBtn.addEventListener('click', () => {
        exitDuel();
        api?.returnToLobby?.();
      });

      const replayBtn = document.createElement('button');
      replayBtn.type = 'button';
      replayBtn.className = 'tut-btn secondary';
      replayBtn.textContent = '🔁 Duel Again';
      replayBtn.addEventListener('click', () => startDuel());

      actions.appendChild(replayBtn);
      actions.appendChild(playBtn);
    } else if (st.primaryLabel) {
      const btn = document.createElement('button');
      btn.type = 'button';
      btn.className = 'tut-btn primary full-tut';
      btn.textContent = st.primaryLabel;
      btn.addEventListener('click', () => handlePrimaryClick(st));
      actions.appendChild(btn);
    } else {
      const waitTag = document.createElement('span');
      waitTag.className = 'duel-wait-pill';
      waitTag.textContent = '⏳ Waiting for your move...';
      actions.appendChild(waitTag);

      if (st.helperLabel) {
        const helpBtn = document.createElement('button');
        helpBtn.type = 'button';
        helpBtn.className = 'tut-btn secondary';
        helpBtn.textContent = st.helperLabel;
        helpBtn.addEventListener('click', () => performAssistedMove(st));
        actions.appendChild(helpBtn);
      }
    }

    if (st.highlight) {
      setTimeout(() => {
        const target = document.querySelector(st.highlight);
        if (target && target.offsetParent !== null) {
          target.classList.add('tut-spotlight');
          currentHighlighted = target;
          target.scrollIntoView({ behavior: 'smooth', block: 'nearest' });
        }
      }, 70);
    }
  }

  function advanceAfter(delayMs = 850) {
    if (waitingAdvance || !active) return;
    waitingAdvance = true;
    setTimeout(() => {
      waitingAdvance = false;
      if (!active) return;
      stageIdx = Math.min(STAGES.length - 1, stageIdx + 1);
      // On finishing stage, ensure goblin is targeted automatically for effortless final strike
      if (STAGES[stageIdx].id === 'finish') {
        const api = bridge();
        const gob = api?.getGoblin?.();
        if (gob && gob.hp <= 0) {
          stageIdx = STAGES.length - 1;
        } else if (gob) {
          api?.selectTarget?.(gob.id);
        }
      }
      renderStage();
    }, delayMs);
  }

  function handlePrimaryClick(st) {
    const api = bridge();
    if (!api) return;
    if (st.id === 'intro') {
      api.mentorSay('First lesson: Movement! Drag or tap your hero onto the glowing golden tile right beside the Goblin.');
      stageIdx = 1;
      renderStage();
    } else if (st.id === 'enemy_turn') {
      const gob = api.getGoblin();
      if (gob && gob.hp > 0) {
        api.dispatch('run_monster_ai', { tokenId: gob.id });
        showFeedback('👺 <strong>Goblin swings!</strong> Watch the Adventure Log &amp; your HP — AC blocks low rolls!', 'good');
      } else {
        showFeedback('The Goblin is too dizzy to swing — great job!', 'good');
      }
      api.mentorSay('See how my Goblin rolled against your AC? Now let’s practice a D&D Ability Check!');
      advanceAfter(1400);
    }
  }

  function performAssistedMove(st) {
    const api = bridge();
    if (!api) return;
    const hero = api.getHero();
    const gob = api.getGoblin();
    if (!hero) return;

    switch (st.id) {
      case 'move':
        api.dispatch('move_token', { tokenId: hero.id, x: 6, y: 5 });
        break;
      case 'initiative':
        api.dispatch('start_combat', {});
        break;
      case 'target':
        if (gob) {
          api.selectTarget(gob.id);
          onSelectToken(gob);
        }
        break;
      case 'attack':
        if (gob) {
          api.selectTarget(gob.id);
          const atk = (hero.abilities || []).find((a) => a.type === 'attack' || a.type === 'auto_damage');
          if (atk) api.dispatch('use_ability', { actorTokenId: hero.id, abilityId: atk.id, targetTokenId: gob.id });
        }
        break;
      case 'check':
        api.dispatch('roll_dice', { formula: `1d20+${hero.stats?.DEX || 1}`, label: 'DEX Dodge Check' });
        break;
      case 'heal':
        api.dispatch('adjust_hp', { tokenId: hero.id, delta: 5 });
        break;
      case 'finish':
        if (gob) {
          gob.hp = 0;
          api.mentorSay('BOOM! Direct hit — the Training Goblin collapses into a heap of hay! Victory!');
          stageIdx = STAGES.length - 1;
          renderStage();
        }
        break;
      default:
        break;
    }
  }

  // Real-time event hooks called from client.js when the player performs actual actions!
  function onAction(action, payload, room) {
    if (!active || waitingAdvance) return;
    const st = STAGES[stageIdx];
    const api = bridge();
    const gob = room?.tokens?.training_goblin;
    const hero = api?.getHero?.();

    if (st.id === 'move' && action === 'move_token') {
      if (hero && gob) {
        const dist = Math.max(Math.abs(hero.x - gob.x), Math.abs(hero.y - gob.y));
        if (dist <= 2) {
          showFeedback('✅ <strong>Great footwork!</strong> You closed the distance!', 'good');
          api.mentorSay('Nice move! Now let’s roll Initiative to see who strikes first.');
          advanceAfter(800);
        } else {
          showFeedback('Almost there! Move closer to the glowing <strong>STEP HERE</strong> tile.', '');
        }
      }
    } else if (st.id === 'initiative' && action === 'start_combat') {
      showFeedback('✅ <strong>Initiative rolled!</strong> Gold ring = whose turn it is!', 'good');
      api.mentorSay('Awesome! Notice the glowing gold ring showing turn order. Next: click the Goblin to target him!');
      advanceAfter(900);
    } else if (st.id === 'attack' && action === 'use_ability') {
      if (gob && gob.hp <= 0) {
        // Keep the sparring goblin standing on 1 HP just so the player still gets to watch an enemy turn!
        gob.hp = 4;
        api.mentorSay("WHOA — huge hit! I'll stand him back up at 4 HP so you can see how enemy attacks work next!");
      } else {
        api.mentorSay('Nice strike! Check the Adventure Log to see your attack roll vs AC 11. Now brace yourself — MY turn!');
      }
      showFeedback('✅ <strong>Attack complete!</strong> Check the damage &amp; log!', 'good');
      advanceAfter(1200);
    } else if (st.id === 'check' && action === 'roll_dice') {
      showFeedback('✅ <strong>Smooth move!</strong> You rolled an Ability Check!', 'good');
      api.mentorSay('Well dodged! Whenever you try something creative in D&D, roll d20 + that stat. Now let’s practice healing!');
      advanceAfter(1000);
    } else if (st.id === 'heal' && (action === 'adjust_hp' || action === 'long_rest' || action === 'use_ability')) {
      showFeedback('✅ <strong>Patched up!</strong> Full strength for the finale!', 'good');
      api.mentorSay('Ready for the grand finale? Knock out that Training Goblin to graduate!');
      advanceAfter(950);
    } else if (st.id === 'finish' && action === 'use_ability') {
      if (gob && gob.hp <= 0) {
        showFeedback('🏆 <strong>TRAINING GOBLIN DEFEATED!</strong>', 'good');
        api.mentorSay('BOOM! Victory is yours — you just conquered your first D&D battle!');
        advanceAfter(1000);
      } else {
        showFeedback('⚔️ <strong>Goblin has ' + (gob?.hp ?? '?') + ' HP left!</strong> Strike again to finish him!', '');
      }
    }
  }

  function onSelectToken(tok) {
    if (!active || waitingAdvance) return;
    const st = STAGES[stageIdx];
    const api = bridge();
    if (st.id === 'target' && tok?.kind === 'monster') {
      showFeedback('🎯 <strong>Locked on!</strong> Red dashed ring means targeted!', 'good');
      api?.mentorSay?.('Target locked! Now pick any attack or spell from your Character Sheet to strike!');
      advanceAfter(750);
    }
  }

  function startDuel() {
    const api = bridge();
    if (!api?.startSoloRoom) return;
    active = true;
    waitingAdvance = false;
    stageIdx = 0;
    api.startSoloRoom({});
    renderStage();
    if (window.RealmsSFX) window.RealmsSFX.turn();
  }

  function exitDuel() {
    active = false;
    waitingAdvance = false;
    clearHighlight();
    bridge()?.setWaypoint?.(null);
    if (panelEl) panelEl.classList.add('hidden');
  }

  window.RealmsTutorial = {
    open: () => startDuel(),
    startDuel,
    close: exitDuel,
    onAction,
    onSelectToken,
    maybeAutoStart: () => {}
  };

  document.addEventListener('DOMContentLoaded', () => {
    const soloBtn = document.getElementById('lobby-solo-duel-btn');
    const lobbyHelpBtn = document.getElementById('lobby-tutorial-btn');
    const topBtn = document.getElementById('tutorial-open-btn');
    if (soloBtn) soloBtn.addEventListener('click', startDuel);
    if (lobbyHelpBtn) lobbyHelpBtn.addEventListener('click', startDuel);
    if (topBtn) topBtn.addEventListener('click', startDuel);
  });
})();
