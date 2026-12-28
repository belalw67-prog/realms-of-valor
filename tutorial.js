/* Realms of Valor — Playable Live Sparring Tutorial vs Mentor Eldrin (Classic D&D Edition) */
(function () {
  const STORAGE_KEY = 'rov_tutorial_done';

  const STAGES = [
    {
      id: 'intro',
      badge: 'Training Courtyard · Prelude',
      icon: 'E',
      title: 'Welcome, Apprentice',
      say: '“I am Eldrin, keeper of this tavern. Before you step into real peril, let us fight a brief sparring match. I shall command the Training Goblin across the floor and teach you every rule as we play.”',
      task: 'Begin the duel to take your stance on the map.',
      primaryLabel: 'Begin the Duel',
      mobilePane: 'map'
    },
    {
      id: 'move',
      badge: 'Lesson I of VII · Movement',
      icon: 'E',
      title: 'Close the Distance',
      say: '“On your turn, you may move across the grid up to your Speed. Step onto the marked brass square just beside my Goblin.”',
      task: 'Your turn: Drag your token, tap the marked square, press WASD / Arrows, or open D-Pad.',
      highlight: '.canvas-container',
      helperLabel: 'Move for me',
      mobilePane: 'map',
      waypoint: { x: 6, y: 5, label: 'STEP HERE' }
    },
    {
      id: 'initiative',
      badge: 'Lesson II of VII · Initiative',
      icon: 'E',
      title: 'Roll for Initiative',
      say: '“The Goblin bares his wooden club. When combat begins, every creature rolls a d20 plus its Dexterity modifier to determine turn order.”',
      task: 'Your turn: Press Roll Initiative above the battlemap.',
      highlight: '#start-combat-btn',
      helperLabel: 'Roll for me',
      mobilePane: 'map'
    },
    {
      id: 'target',
      badge: 'Lesson III of VII · Targeting',
      icon: 'E',
      title: 'Choose Your Quarry',
      say: '“Before swinging steel or invoking a spell, designate who stands in your sights.”',
      task: 'Your turn: Click or tap the Training Goblin token on the grid.',
      highlight: '.canvas-container',
      helperLabel: 'Target Goblin',
      mobilePane: 'map'
    },
    {
      id: 'attack',
      badge: 'Lesson IV of VII · Attack vs AC',
      icon: 'E',
      title: 'Strike the Goblin',
      say: '“An attack rolls d20 plus your bonus against the foe’s Armor Class (AC 11). Match or exceed it to deal damage. A Natural 20 doubles every damage die.”',
      task: 'Your turn: Choose any attack or spell from your Character Sheet.',
      highlight: '#abilities-list',
      helperLabel: 'Attack now',
      mobilePane: 'sheet',
      drawerTab: 'sheet'
    },
    {
      id: 'enemy_turn',
      badge: 'Lesson V of VII · Enemy Turn',
      icon: 'E',
      title: 'Brace for the Counterstrike',
      say: '“Well struck. Now it falls to me to command the Goblin against your Armor Class. Watch the Chronicle to see whether your armor turns the blow.”',
      task: 'Proceed to watch the Training Goblin take its turn.',
      highlight: '#monster-ai-btn',
      primaryLabel: 'Run Goblin Turn',
      mobilePane: 'map'
    },
    {
      id: 'check',
      badge: 'Lesson VI of VII · Ability Check',
      icon: 'E',
      title: 'Roll an Ability Check',
      say: '“The Goblin kicks a stool toward your knees. Beyond plain combat, D&D relies on Ability Checks: click any stat on your sheet (or roll a d20) to meet the danger.”',
      task: 'Your turn: Click any stat box (STR, DEX, INT…) or roll a d20.',
      highlight: '#stat-blocks',
      helperLabel: 'Roll DEX Check',
      mobilePane: 'sheet',
      drawerTab: 'sheet'
    },
    {
      id: 'heal',
      badge: 'Lesson VII of VII · Recovery',
      icon: 'E',
      title: 'Tend Your Wounds',
      say: '“Every adventurer bleeds. Patch yourself with a healing spell, add +5 HP as a potion, or take a Long Rest between battles to recover everything.”',
      task: 'Your turn: Press +5 HP, cast a healing spell, or press Long Rest.',
      highlight: '.hp-adjust-btns',
      helperLabel: 'Heal +5 HP',
      mobilePane: 'sheet',
      drawerTab: 'sheet'
    },
    {
      id: 'finish',
      badge: 'Finale · Deliver the Blow',
      icon: 'E',
      title: 'Finish the Sparring Match',
      say: '“You command movement, initiative, targeting, attacks, checks, and healing. Bring down the Training Goblin to claim your place at the table.”',
      task: 'Finale: Strike the Training Goblin until it falls to 0 HP.',
      highlight: '#abilities-list',
      helperLabel: 'Deliver Final Blow',
      mobilePane: 'sheet',
      drawerTab: 'sheet'
    },
    {
      id: 'victory',
      badge: 'Training Complete',
      icon: 'E',
      title: 'Ready for the Realm',
      say: '“Well fought. You have seen a complete D&D encounter from first step to final blow. Gather your companions, share a room code, and write your own chronicle.”',
      task: 'Select your next course:',
      isVictory: true,
      mobilePane: 'map'
    }
  ];

  let active = false;
  let stageIdx = 0;
  let panelEl = null;
  let currentHighlighted = null;
  let waitingAdvance = false;

  function bridge() { return window.RealmsTabletop; }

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
          <button id="md-exit-btn" type="button" class="tut-close">Leave Duel</button>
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
      playBtn.textContent = 'Start Real Table';
      playBtn.addEventListener('click', () => { exitDuel(); api?.returnToLobby?.(); });

      const replayBtn = document.createElement('button');
      replayBtn.type = 'button';
      replayBtn.className = 'tut-btn secondary';
      replayBtn.textContent = 'Duel Again';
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
      waitTag.textContent = 'Awaiting your action...';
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
      if (STAGES[stageIdx].id === 'finish') {
        const api = bridge();
        const gob = api?.getGoblin?.();
        if (gob && gob.hp <= 0) stageIdx = STAGES.length - 1;
        else if (gob) api?.selectTarget?.(gob.id);
      }
      renderStage();
    }, delayMs);
  }

  function handlePrimaryClick(st) {
    const api = bridge();
    if (!api) return;
    if (st.id === 'intro') {
      api.mentorSay('Lesson I — Movement: move your token onto the brass square beside the Training Goblin.');
      stageIdx = 1;
      renderStage();
    } else if (st.id === 'enemy_turn') {
      const gob = api.getGoblin();
      if (gob && gob.hp > 0) {
        api.dispatch('run_monster_ai', { tokenId: gob.id });
        showFeedback('The Goblin swings its wooden club. Check the Chronicle for the attack roll vs your AC.', 'good');
      } else {
        showFeedback('The Goblin stumbles off balance before it can swing.', 'good');
      }
      api.mentorSay('Notice how Armor Class shields you from low rolls. Next, let us practice an Ability Check.');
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
      case 'move': api.dispatch('move_token', { tokenId: hero.id, x: 6, y: 5 }); break;
      case 'initiative': api.dispatch('start_combat', {}); break;
      case 'target': if (gob) { api.selectTarget(gob.id); onSelectToken(gob); } break;
      case 'attack':
        if (gob) {
          api.selectTarget(gob.id);
          const atk = (hero.abilities || []).find((a) => a.type === 'attack' || a.type === 'auto_damage');
          if (atk) api.dispatch('use_ability', { actorTokenId: hero.id, abilityId: atk.id, targetTokenId: gob.id });
        }
        break;
      case 'check': api.dispatch('roll_dice', { formula: `1d20+${hero.stats?.DEX || 1}`, label: 'DEX Check' }); break;
      case 'heal': api.dispatch('adjust_hp', { tokenId: hero.id, delta: 5 }); break;
      case 'finish':
        if (gob) {
          gob.hp = 0;
          api.mentorSay('A decisive blow — the Training Goblin topples into the straw.');
          stageIdx = STAGES.length - 1;
          renderStage();
        }
        break;
      default: break;
    }
  }

  function onAction(action, payload, room) {
    if (!active || waitingAdvance) return;
    const st = STAGES[stageIdx];
    const api = bridge();
    const gob = room?.tokens?.training_goblin;
    const hero = api?.getHero?.();

    if (st.id === 'move' && action === 'move_token') {
      if (hero && gob && Math.max(Math.abs(hero.x - gob.x), Math.abs(hero.y - gob.y)) <= 2) {
        showFeedback('Well stepped — you have closed to melee range.', 'good');
        api.mentorSay('Good footwork. Now roll Initiative to determine turn order.');
        advanceAfter(800);
      } else {
        showFeedback('Move a little closer to the marked brass square beside the Goblin.', '');
      }
    } else if (st.id === 'initiative' && action === 'start_combat') {
      showFeedback('Initiative rolled. The brass ring marks whose turn it is.', 'good');
      api.mentorSay('Turn order is set. Click the Training Goblin to select your target.');
      advanceAfter(900);
    } else if (st.id === 'attack' && action === 'use_ability') {
      if (gob && gob.hp <= 0) {
        gob.hp = 4;
        api.mentorSay('A mighty strike — I will keep the Goblin upright at 4 HP so you may see how enemy turns resolve.');
      } else {
        api.mentorSay('Check the Chronicle for your attack roll against AC 11. Brace now for the Goblin’s turn.');
      }
      showFeedback('Attack resolved — review the roll in the Chronicle.', 'good');
      advanceAfter(1200);
    } else if (st.id === 'check' && action === 'roll_dice') {
      showFeedback('Ability check rolled — you clear the kicked stool cleanly.', 'good');
      api.mentorSay('Well handled. Whenever an action falls outside a normal attack, roll d20 plus that ability score. Now tend your wounds.');
      advanceAfter(1000);
    } else if (st.id === 'heal' && (action === 'adjust_hp' || action === 'long_rest' || action === 'use_ability')) {
      showFeedback('Wounds mended. Ready for the final exchange.', 'good');
      api.mentorSay('Deliver the final blow to conclude your training.');
      advanceAfter(950);
    } else if (st.id === 'finish' && action === 'use_ability') {
      if (gob && gob.hp <= 0) {
        showFeedback('Victory — the Training Goblin is defeated.', 'good');
        api.mentorSay('Victory is yours. You are ready for a true campaign.');
        advanceAfter(1000);
      } else {
        showFeedback(`The Goblin remains standing at ${gob?.hp ?? '?'} HP — strike again.`, '');
      }
    }
  }

  function onSelectToken(tok) {
    if (!active || waitingAdvance) return;
    const st = STAGES[stageIdx];
    const api = bridge();
    if (st.id === 'target' && tok?.kind === 'monster') {
      showFeedback('Target acquired. Now select an attack or spell from your sheet.', 'good');
      api?.mentorSay?.('Target locked. Select an attack or spell from your Character Sheet.');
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
