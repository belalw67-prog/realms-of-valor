// Shared D&D-lite Game Data & Deterministic Room State Reducer
// Runs identically in Node.js (Socket.IO server) AND in Browser (WebRTC / PeerJS global P2P rooms)!
(function (root, factory) {
  if (typeof module === 'object' && module.exports) {
    module.exports = factory();
  } else {
    root.RealmsEngine = factory();
  }
})(typeof self !== 'undefined' ? self : this, function () {
  const CLASSES = {
    fighter: {
      id: 'fighter', name: 'Fighter', icon: '⚔️', color: '#d9483b',
      maxHp: 28, ac: 16, speed: 6,
      stats: { STR: 3, DEX: 1, CON: 2, INT: 0, WIS: 1, CHA: 0 },
      abilities: [
        { id: 'longsword', name: 'Longsword Slash', type: 'attack', stat: 'STR', dice: '1d8', bonus: 3, range: 1, desc: 'Melee weapon attack (+5 to hit, 1d8+3 slashing)' },
        { id: 'crossbow', name: 'Heavy Crossbow', type: 'attack', stat: 'DEX', dice: '1d10', bonus: 1, range: 8, desc: 'Ranged weapon attack (+3 to hit, 1d10+1 piercing)' },
        { id: 'second_wind', name: 'Second Wind', type: 'heal', dice: '1d10', bonus: 2, uses: 1, desc: 'Recover 1d10+2 HP once per rest' },
        { id: 'cleave', name: 'Whirlwind Cleave', type: 'attack', stat: 'STR', dice: '2d6', bonus: 3, range: 1, uses: 2, desc: 'Heavy sweeping strike (+5 to hit, 2d6+3 slashing)' }
      ]
    },
    wizard: {
      id: 'wizard', name: 'Wizard', icon: '🧙', color: '#4c6ef5',
      maxHp: 18, ac: 12, speed: 6,
      stats: { STR: -1, DEX: 2, CON: 1, INT: 4, WIS: 1, CHA: 0 },
      abilities: [
        { id: 'fire_bolt', name: 'Fire Bolt', type: 'attack', stat: 'INT', dice: '1d10', bonus: 0, range: 10, desc: 'Ranged spell attack (+6 to hit, 1d10 fire)' },
        { id: 'magic_missile', name: 'Magic Missile', type: 'auto_damage', dice: '3d4', bonus: 3, range: 10, uses: 3, desc: 'Unerring arcane darts (3d4+3 force, auto-hits)' },
        { id: 'fireball', name: 'Fireball', type: 'save_damage', dice: '4d6', bonus: 0, range: 10, uses: 1, desc: 'Explosive 3x3 blast (4d6 fire damage)' },
        { id: 'arcane_shield', name: 'Arcane Shield', type: 'buff', desc: 'Conjure a shimmering barrier (+3 AC this round)', uses: 2 }
      ]
    },
    rogue: {
      id: 'rogue', name: 'Rogue', icon: '🗡️', color: '#2b8a3e',
      maxHp: 22, ac: 15, speed: 7,
      stats: { STR: 0, DEX: 4, CON: 1, INT: 1, WIS: 1, CHA: 2 },
      abilities: [
        { id: 'rapier', name: 'Rapier Thrust', type: 'attack', stat: 'DEX', dice: '1d8', bonus: 4, range: 1, desc: 'Finesse melee attack (+6 to hit, 1d8+4 piercing)' },
        { id: 'shortbow', name: 'Shortbow Shot', type: 'attack', stat: 'DEX', dice: '1d6', bonus: 4, range: 8, desc: 'Ranged weapon attack (+6 to hit, 1d6+4 piercing)' },
        { id: 'sneak_attack', name: 'Sneak Attack', type: 'attack', stat: 'DEX', dice: '3d6', bonus: 4, range: 6, uses: 3, desc: 'Deadly precision strike (+6 to hit, 3d6+4 piercing)' },
        { id: 'cunning_dash', name: 'Cunning Escape', type: 'utility', desc: 'Slip through shadows without provoking attacks' }
      ]
    },
    cleric: {
      id: 'cleric', name: 'Cleric', icon: '✨', color: '#f08c00',
      maxHp: 24, ac: 16, speed: 6,
      stats: { STR: 2, DEX: 0, CON: 2, INT: 0, WIS: 3, CHA: 1 },
      abilities: [
        { id: 'mace', name: 'Blessed Mace', type: 'attack', stat: 'STR', dice: '1d6', bonus: 2, range: 1, desc: 'Melee weapon attack (+4 to hit, 1d6+2 bludgeoning)' },
        { id: 'sacred_flame', name: 'Sacred Flame', type: 'attack', stat: 'WIS', dice: '1d8', bonus: 2, range: 8, desc: 'Radiant beam (+5 to hit, 1d8+2 radiant)' },
        { id: 'cure_wounds', name: 'Cure Wounds', type: 'heal_target', dice: '2d8', bonus: 3, range: 4, uses: 3, desc: 'Restore 2d8+3 HP to yourself or an ally' },
        { id: 'guiding_bolt', name: 'Guiding Bolt', type: 'attack', stat: 'WIS', dice: '4d6', bonus: 0, range: 8, uses: 2, desc: 'Flash of divine light (+5 to hit, 4d6 radiant)' }
      ]
    },
    ranger: {
      id: 'ranger', name: 'Ranger', icon: '🏹', color: '#0ca678',
      maxHp: 25, ac: 15, speed: 6,
      stats: { STR: 1, DEX: 3, CON: 2, INT: 0, WIS: 2, CHA: 0 },
      abilities: [
        { id: 'longbow', name: 'Longbow Volley', type: 'attack', stat: 'DEX', dice: '1d8', bonus: 3, range: 10, desc: 'Long-range shot (+5 to hit, 1d8+3 piercing)' },
        { id: 'twin_blades', name: 'Twin Scimitars', type: 'attack', stat: 'DEX', dice: '2d6', bonus: 3, range: 1, desc: 'Dual melee slash (+5 to hit, 2d6+3 slashing)' },
        { id: 'hunters_shot', name: "Hunter's Mark Shot", type: 'attack', stat: 'DEX', dice: '1d8+1d6', bonus: 3, range: 10, uses: 3, desc: 'Marked quarry shot (+5 to hit, 1d8+1d6+3 piercing)' },
        { id: 'goodberry', name: 'Herbal Poultice', type: 'heal_target', dice: '1d8', bonus: 4, range: 2, uses: 2, desc: 'Heal an ally for 1d8+4 HP' }
      ]
    },
    bard: {
      id: 'bard', name: 'Bard', icon: '🎵', color: '#ae3ec9',
      maxHp: 21, ac: 14, speed: 6,
      stats: { STR: 0, DEX: 2, CON: 1, INT: 1, WIS: 0, CHA: 4 },
      abilities: [
        { id: 'vicious_mockery', name: 'Vicious Mockery', type: 'attack', stat: 'CHA', dice: '1d6', bonus: 3, range: 8, desc: 'Cutting enchantment (+6 to hit, 1d6+3 psychic)' },
        { id: 'dueling_blade', name: 'Dueling Rapier', type: 'attack', stat: 'DEX', dice: '1d8', bonus: 2, range: 1, desc: 'Swift thrust (+4 to hit, 1d8+2 piercing)' },
        { id: 'healing_word', name: 'Healing Word', type: 'heal_target', dice: '1d8', bonus: 4, range: 8, uses: 3, desc: 'Inspiring melody restores 1d8+4 HP at range' },
        { id: 'thunderwave', name: 'Thunderchord', type: 'attack', stat: 'CHA', dice: '2d8', bonus: 2, range: 3, uses: 2, desc: 'Booming sonic wave (+6 to hit, 2d8+2 thunder)' }
      ]
    },
    stand_user: {
      id: 'stand_user', name: 'Stand User', icon: '★', color: '#8f6b20',
      maxHp: 26, ac: 15, speed: 7,
      stats: { STR: 3, DEX: 3, CON: 2, INT: 1, WIS: 2, CHA: 3 },
      abilities: [
        { id: 'ora_barrage', name: 'ORA Barrage', type: 'attack', stat: 'STR', dice: '2d6', bonus: 3, range: 2, desc: 'Rapid flurry of Stand fists (+5 to hit, 2d6+3 force)' },
        { id: 'star_finger', name: 'Star Finger', type: 'attack', stat: 'DEX', dice: '1d10', bonus: 3, range: 6, desc: 'Piercing mid-range strike (+5 to hit, 1d10+3 piercing)' },
        { id: 'stand_guard', name: 'Stand Guard', type: 'buff', uses: 2, desc: 'Your Stand intercepts incoming blows (+3 AC this round)' },
        { id: 'time_stop', name: 'Time Stop: The World', type: 'save_damage', dice: '4d8', bonus: 3, range: 8, uses: 1, desc: 'Freeze time and unleash a 3x3 barrage (4d8+3 damage)' }
      ]
    },
    hamon_monk: {
      id: 'hamon_monk', name: 'Hamon Warrior', icon: '☀', color: '#a8741e',
      maxHp: 28, ac: 15, speed: 6,
      stats: { STR: 3, DEX: 2, CON: 3, INT: 1, WIS: 2, CHA: 2 },
      abilities: [
        { id: 'sunlight_overdrive', name: 'Sunlight Overdrive', type: 'attack', stat: 'STR', dice: '1d10', bonus: 3, range: 1, desc: 'Solar ripple punch (+5 to hit, 1d10+3 radiant)' },
        { id: 'clacker_volley', name: 'Clacker Volley', type: 'attack', stat: 'DEX', dice: '1d8', bonus: 2, range: 7, desc: 'Hamon-charged volley (+4 to hit, 1d8+2 bludgeoning)' },
        { id: 'breathing_focus', name: 'Ripple Breathing', type: 'heal', dice: '2d6', bonus: 3, uses: 2, desc: 'Steady your breath to recover 2d6+3 HP' },
        { id: 'scarlet_overdrive', name: 'Scarlet Overdrive', type: 'attack', stat: 'STR', dice: '3d6', bonus: 3, range: 1, uses: 2, desc: 'Blazing flame ripple (+5 to hit, 3d6+3 fire)' }
      ]
    },
    chariot_fencer: {
      id: 'chariot_fencer', name: 'Chariot Duelist', icon: '⚔', color: '#70767d',
      maxHp: 24, ac: 16, speed: 7,
      stats: { STR: 2, DEX: 4, CON: 1, INT: 1, WIS: 1, CHA: 2 },
      abilities: [
        { id: 'rapier_flurry', name: 'Silver Flurry', type: 'attack', stat: 'DEX', dice: '2d6', bonus: 4, range: 2, desc: 'Blinding sword thrusts (+6 to hit, 2d6+4 piercing)' },
        { id: 'armor_off', name: 'Shed Armor Dash', type: 'utility', desc: 'Sprint effortlessly across the rooftop leaving afterimages' },
        { id: 'shooting_blade', name: 'Blade Launch', type: 'attack', stat: 'DEX', dice: '2d8', bonus: 3, range: 9, uses: 2, desc: 'Fire the rapier blade (+6 to hit, 2d8+3 piercing)' },
        { id: 'parry_stance', name: 'Duelling Parry', type: 'buff', uses: 2, desc: 'Deflect strikes cleanly (+3 AC this round)' }
      ]
    },
    emerald_sniper: {
      id: 'emerald_sniper', name: 'Emerald Sniper', icon: '◈', color: '#2b6e49',
      maxHp: 21, ac: 14, speed: 6,
      stats: { STR: 0, DEX: 4, CON: 1, INT: 3, WIS: 2, CHA: 2 },
      abilities: [
        { id: 'emerald_splash', name: 'Emerald Splash', type: 'attack', stat: 'DEX', dice: '2d6', bonus: 3, range: 10, desc: 'Volley of crystal shards (+6 to hit, 2d6+3 force)' },
        { id: 'hierophant_lash', name: 'Coiling Tentacle', type: 'attack', stat: 'INT', dice: '1d8', bonus: 2, range: 6, desc: 'Precision snare (+5 to hit, 1d8+2 force)' },
        { id: 'barrier_net', name: '20m Barrier Trap', type: 'auto_damage', dice: '3d6', bonus: 2, range: 10, uses: 2, desc: 'Unerring Stand trap volley (3d6+2 force)' },
        { id: 'tactical_scan', name: 'Analyze Weakpoint', type: 'buff', uses: 2, desc: 'Anticipate attacks (+3 AC this round)' }
      ]
    },
    med_support: {
      id: 'med_support', name: 'Diamond Healer', icon: '♥', color: '#7d3b6a',
      maxHp: 24, ac: 15, speed: 6,
      stats: { STR: 2, DEX: 2, CON: 2, INT: 1, WIS: 3, CHA: 3 },
      abilities: [
        { id: 'dora_punch', name: 'DORA Punch', type: 'attack', stat: 'STR', dice: '1d8', bonus: 3, range: 2, desc: 'Heavy Stand strike (+4 to hit, 1d8+3 bludgeoning)' },
        { id: 'restoration', name: 'Crazy Restoration', type: 'heal_target', dice: '2d8', bonus: 4, range: 4, uses: 3, desc: 'Restore shattered matter and 2d8+4 HP' },
        { id: 'bearing_flick', name: 'Rifle Bearing Shot', type: 'attack', stat: 'DEX', dice: '1d10', bonus: 2, range: 9, desc: 'Flicked metal shot (+4 to hit, 1d10+2 piercing)' },
        { id: 'mend_barrier', name: 'Stone Wall Fix', type: 'buff', uses: 2, desc: 'Reinforce guard (+3 AC this round)' }
      ]
    },
    sorcerer: {
      id: 'sorcerer', name: 'Jujutsu Sorcerer', icon: '咒', color: '#6e2323',
      maxHp: 25, ac: 15, speed: 6,
      stats: { STR: 2, DEX: 3, CON: 2, INT: 3, WIS: 2, CHA: 2 },
      abilities: [
        { id: 'divergent_fist', name: 'Divergent Fist', type: 'attack', stat: 'STR', dice: '1d8+1d4', bonus: 2, range: 2, desc: 'Delayed cursed-energy impact (+4 to hit, 1d8+1d4+2)' },
        { id: 'black_flash', name: 'Black Flash', type: 'attack', stat: 'INT', dice: '3d6', bonus: 3, range: 4, uses: 2, desc: 'Distorted spatial strike (+5 to hit, 3d6+3 cursed)' },
        { id: 'reverse_cursed', name: 'Reverse Cursed Tech', type: 'heal_target', dice: '2d8', bonus: 3, range: 2, uses: 2, desc: 'Channel positive energy to heal 2d8+3 HP' },
        { id: 'domain_expansion', name: 'Domain Expansion', type: 'save_damage', dice: '5d6', bonus: 4, range: 10, uses: 1, desc: 'Trap nearby foes in guaranteed-hit AoE (5d6+4 cursed)' }
      ]
    },
    limitless: {
      id: 'limitless', name: 'Limitless Mage', icon: '∞', color: '#2b4a7a',
      maxHp: 24, ac: 16, speed: 7,
      stats: { STR: 1, DEX: 3, CON: 2, INT: 4, WIS: 3, CHA: 3 },
      abilities: [
        { id: 'lapse_blue', name: 'Lapse: Blue', type: 'attack', stat: 'INT', dice: '1d10', bonus: 4, range: 9, desc: 'Attractive singularity pull (+6 to hit, 1d10+4 force)' },
        { id: 'reversal_red', name: 'Reversal: Red', type: 'attack', stat: 'INT', dice: '3d6', bonus: 4, range: 8, uses: 2, desc: 'Repulsive blast (+6 to hit, 3d6+4 force)' },
        { id: 'infinity_guard', name: 'Infinity Barrier', type: 'buff', uses: 3, desc: 'Slow incoming blows to a halt (+3 AC this round)' },
        { id: 'hollow_purple', name: 'Hollow Purple', type: 'save_damage', dice: '5d6', bonus: 5, range: 10, uses: 1, desc: 'Imaginary mass erases a 3x3 line (5d6+5 force)' }
      ]
    },
    shikigami: {
      id: 'shikigami', name: 'Shadow Summoner', icon: '影', color: '#2d2d36',
      maxHp: 22, ac: 14, speed: 6,
      stats: { STR: 1, DEX: 3, CON: 2, INT: 3, WIS: 3, CHA: 2 },
      abilities: [
        { id: 'divine_dogs', name: 'Divine Dogs Bite', type: 'attack', stat: 'WIS', dice: '2d6', bonus: 3, range: 6, desc: 'Shadow hounds leap at a foe (+5 to hit, 2d6+3 slashing)' },
        { id: 'nue_bolt', name: 'Nue Lightning', type: 'attack', stat: 'INT', dice: '1d10', bonus: 3, range: 9, desc: 'Winged shikigami dive (+5 to hit, 1d10+3 lightning)' },
        { id: 'shadow_step', name: 'Ten Shadows Veil', type: 'buff', uses: 2, desc: 'Fade into shadow (+3 AC this round)' },
        { id: 'max_elephant', name: 'Max Elephant Surge', type: 'auto_damage', dice: '3d6', bonus: 3, range: 8, uses: 2, desc: 'Crushing water blast (3d6+3 auto-hit)' }
      ]
    },
    cursed_blade: {
      id: 'cursed_blade', name: 'Cursed Blade', icon: '刀', color: '#5c3323',
      maxHp: 29, ac: 16, speed: 7,
      stats: { STR: 4, DEX: 3, CON: 3, INT: 0, WIS: 1, CHA: 1 },
      abilities: [
        { id: 'split_soul', name: 'Soul Katana Slash', type: 'attack', stat: 'STR', dice: '1d10', bonus: 4, range: 2, desc: 'Severe cursed weapon strike (+6 to hit, 1d10+4 slashing)' },
        { id: 'chain_whip', name: 'Thousand-Mile Chain', type: 'attack', stat: 'DEX', dice: '1d8', bonus: 3, range: 7, desc: 'Lashing cursed tool (+5 to hit, 1d8+3 slashing)' },
        { id: 'blade_flurry', name: 'Heavy Draw', type: 'attack', stat: 'STR', dice: '3d6', bonus: 4, range: 2, uses: 2, desc: 'Decisive iaido strike (+6 to hit, 3d6+4 slashing)' },
        { id: 'iron_grit', name: 'Battle Resolve', type: 'heal', dice: '1d10', bonus: 3, uses: 1, desc: 'Shake off wounds for 1d10+3 HP' }
      ]
    },
    rct_healer: {
      id: 'rct_healer', name: 'Cursed Medic', icon: '癒', color: '#3b6b52',
      maxHp: 24, ac: 15, speed: 6,
      stats: { STR: 1, DEX: 2, CON: 2, INT: 3, WIS: 4, CHA: 2 },
      abilities: [
        { id: 'positive_palm', name: 'Positive Energy Palm', type: 'attack', stat: 'WIS', dice: '1d8', bonus: 2, range: 3, desc: 'Purging strike effective vs curses (+6 to hit, 1d8+2 radiant)' },
        { id: 'rct_mend', name: 'Reverse Cursed Mend', type: 'heal_target', dice: '2d8', bonus: 4, range: 6, uses: 3, desc: 'Heal yourself or an ally for 2d8+4 HP' },
        { id: 'cursed_speech', name: 'Cursed Command', type: 'auto_damage', dice: '2d8', bonus: 2, range: 8, uses: 2, desc: 'Overwhelming vocal shock (2d8+2 thunder)' },
        { id: 'simple_domain', name: 'Simple Domain', type: 'buff', uses: 2, desc: 'Protect your stance (+3 AC this round)' }
      ]
    }
  };

  const MONSTERS = {
    goblin: { type: 'goblin', name: 'Goblin Raider', icon: '👺', color: '#5c940d', maxHp: 10, ac: 13, initBonus: 2, attackName: 'Rusty Scimitar', toHit: 4, damageDice: '1d6', damageBonus: 2 },
    skeleton: { type: 'skeleton', name: 'Crypt Skeleton', icon: '💀', color: '#868e96', maxHp: 14, ac: 13, initBonus: 2, attackName: 'Bone Shortbow', toHit: 4, damageDice: '1d6', damageBonus: 2 },
    orc: { type: 'orc', name: 'Orc Berserker', icon: '👹', color: '#c92a2a', maxHp: 20, ac: 13, initBonus: 1, attackName: 'Greataxe', toHit: 5, damageDice: '1d12', damageBonus: 3 },
    cultist: { type: 'cultist', name: 'Shadow Cultist', icon: '🧛', color: '#5f3dc4', maxHp: 16, ac: 12, initBonus: 1, attackName: 'Necrotic Bolt', toHit: 5, damageDice: '2d6', damageBonus: 1 },
    mimic: { type: 'mimic', name: 'Treasure Mimic', icon: '📦', color: '#b0792c', maxHp: 28, ac: 14, initBonus: 1, attackName: 'Adhesive Bite', toHit: 5, damageDice: '2d8', damageBonus: 2 },
    dragon: { type: 'dragon', name: 'Young Red Dragon', icon: '🐉', color: '#e03131', maxHp: 65, ac: 17, initBonus: 2, attackName: 'Flame Breath & Claws', toHit: 7, damageDice: '2d10', damageBonus: 4 },
    stand_assassin: { type: 'stand_assassin', name: 'Stand Assassin', icon: '🗡', color: '#6b5324', maxHp: 18, ac: 14, initBonus: 3, attackName: 'Emerald Barrage', toHit: 5, damageDice: '2d6', damageBonus: 2 },
    vampire: { type: 'vampire', name: 'Pillar Vampire', icon: '🦇', color: '#5c242c', maxHp: 24, ac: 13, initBonus: 2, attackName: 'Vapor Freeze Strike', toHit: 5, damageDice: '1d10', damageBonus: 3 },
    dio: { type: 'dio', name: 'DIO & The World', icon: '♛', color: '#9c731c', maxHp: 72, ac: 17, initBonus: 4, attackName: 'Time-Stop MUDA Barrage', toHit: 8, damageDice: '2d10', damageBonus: 5 },
    cursed_spirit: { type: 'cursed_spirit', name: 'Cursed Spirit', icon: '怨', color: '#3b2e4a', maxHp: 16, ac: 13, initBonus: 2, attackName: 'Cursed Claw', toHit: 4, damageDice: '1d8', damageBonus: 2 },
    disaster_curse: { type: 'disaster_curse', name: 'Disaster Curse', icon: '火', color: '#7a2f1c', maxHp: 26, ac: 14, initBonus: 2, attackName: 'Coffin of Ember', toHit: 6, damageDice: '2d8', damageBonus: 2 },
    sukuna: { type: 'sukuna', name: 'Ryomen Sukuna', icon: '宿', color: '#7d1818', maxHp: 78, ac: 18, initBonus: 4, attackName: 'Dismantle & Cleave', toHit: 8, damageDice: '2d12', damageBonus: 5 }
  };

  const MAPS = {
    tavern: {
      id: 'tavern', name: 'The Prancing Pony Tavern', theme: 'tavern',
      description: 'Warm hearthlight flickers across oak tables as hooded strangers watch from the corner.',
      cols: 16, rows: 11,
      tiles: [
        [1,1,1,1,1,1,1,0,0,1,1,1,1,1,1,1],
        [1,0,0,0,0,0,0,0,0,0,0,0,0,0,4,1],
        [1,0,3,3,0,0,0,0,0,0,0,3,3,0,0,1],
        [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
        [1,0,0,0,0,3,0,0,0,0,3,0,0,0,0,1],
        [1,2,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
        [1,2,0,0,0,3,0,0,0,0,3,0,0,0,0,1],
        [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
        [1,0,3,3,0,0,0,0,0,0,0,1,1,0,0,1],
        [1,0,0,0,0,0,0,0,0,0,0,0,0,0,4,1],
        [1,1,1,1,1,1,1,0,0,1,1,1,1,1,1,1]
      ],
      defaultSpawns: [{ type: 'goblin', x: 12, y: 2 }, { type: 'goblin', x: 13, y: 7 }]
    },
    crypt: {
      id: 'crypt', name: 'Sunken Crypt of Dread', theme: 'crypt',
      description: 'Ancient sarcophagi line a flooded stone chamber leading to an eerie glowing altar.',
      cols: 16, rows: 11,
      tiles: [
        [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
        [1,0,0,0,1,0,0,0,0,0,0,1,0,0,4,1],
        [1,0,3,0,1,0,3,0,0,3,0,0,0,0,0,1],
        [1,0,0,0,0,0,0,0,0,0,0,0,2,2,0,1],
        [1,0,0,0,0,0,0,0,0,0,0,0,2,2,0,1],
        [0,0,0,0,0,3,0,0,0,3,0,0,0,0,4,1],
        [1,0,0,0,0,0,0,0,0,0,0,0,2,2,0,1],
        [1,0,0,0,0,0,0,0,0,0,0,0,2,2,0,1],
        [1,0,3,0,1,0,3,0,0,3,0,0,0,0,0,1],
        [1,0,0,0,1,0,0,0,0,0,0,1,0,0,4,1],
        [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
      ],
      defaultSpawns: [{ type: 'skeleton', x: 10, y: 3 }, { type: 'skeleton', x: 10, y: 7 }, { type: 'cultist', x: 13, y: 5 }]
    },
    forest: {
      id: 'forest', name: 'Whispering Woods Ambush', theme: 'forest',
      description: 'A narrow woodland trail crosses a rushing brook beneath gnarled emerald oaks.',
      cols: 16, rows: 11,
      tiles: [
        [3,3,0,0,3,3,2,2,0,3,3,0,0,3,3,3],
        [3,0,0,0,0,0,2,2,0,0,0,0,0,0,4,3],
        [0,0,3,0,0,0,2,2,0,0,3,0,0,0,0,3],
        [0,0,0,0,0,0,0,0,0,0,0,0,3,0,0,0],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,0],
        [0,0,0,3,0,0,0,0,0,0,0,0,0,0,0,0],
        [0,0,0,0,0,0,2,2,0,0,3,0,0,0,0,0],
        [0,0,0,0,0,0,2,2,0,0,0,0,0,3,0,0],
        [3,0,3,0,0,0,2,2,0,0,0,0,0,0,0,3],
        [3,0,0,0,0,2,2,0,0,0,3,0,0,0,0,3],
        [3,3,3,0,0,2,2,0,3,3,3,0,0,3,3,3]
      ],
      defaultSpawns: [{ type: 'goblin', x: 11, y: 2 }, { type: 'goblin', x: 11, y: 8 }, { type: 'orc', x: 13, y: 5 }]
    },
    lair: {
      id: 'lair', name: "Cinderpeak Dragon's Lair", theme: 'lair',
      description: 'Rivers of molten magma surround an obsidian dais piled high with cursed gold.',
      cols: 16, rows: 11,
      tiles: [
        [1,1,2,2,1,1,1,1,1,1,1,2,2,1,1,1],
        [1,2,2,0,0,0,0,0,0,0,0,2,2,4,4,1],
        [1,0,0,0,3,0,0,0,0,3,0,0,0,0,4,1],
        [1,0,0,0,0,0,2,2,0,0,0,0,0,0,0,1],
        [0,0,0,0,0,0,2,2,0,0,0,3,0,0,0,1],
        [0,0,0,3,0,0,0,0,0,0,0,0,0,0,4,1],
        [0,0,0,0,0,0,2,2,0,0,0,3,0,0,0,1],
        [1,0,0,0,0,0,2,2,0,0,0,0,0,0,0,1],
        [1,0,0,0,3,0,0,0,0,3,0,0,0,0,4,1],
        [1,2,2,0,0,0,0,0,0,0,0,2,2,4,4,1],
        [1,1,2,2,1,1,1,1,1,1,1,2,2,1,1,1]
      ],
      defaultSpawns: [{ type: 'cultist', x: 10, y: 2 }, { type: 'dragon', x: 13, y: 5 }, { type: 'mimic', x: 13, y: 8 }]
    },
    cairo_alley: {
      id: 'cairo_alley', name: 'Cairo Bazaar Ambush', theme: 'cairo',
      description: 'Lantern-lit sandstone stalls hide enemy Stand Users watching from the upper balconies.',
      cols: 16, rows: 11,
      tiles: [
        [1,1,1,1,1,1,1,0,0,1,1,1,1,1,1,1],
        [1,0,0,3,0,0,0,0,0,0,0,0,3,0,4,1],
        [1,0,0,3,0,0,0,3,3,0,0,0,3,0,0,1],
        [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
        [0,0,0,0,3,0,0,0,0,0,0,3,0,0,0,0],
        [0,0,0,0,0,0,0,2,2,0,0,0,0,0,0,0],
        [0,0,0,0,3,0,0,0,0,0,0,3,0,0,0,0],
        [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
        [1,0,0,3,0,0,0,3,3,0,0,0,3,0,0,1],
        [1,0,0,3,0,0,0,0,0,0,0,0,3,0,4,1],
        [1,1,1,1,1,1,1,0,0,1,1,1,1,1,1,1]
      ],
      defaultSpawns: [{ type: 'stand_assassin', x: 11, y: 3 }, { type: 'stand_assassin', x: 12, y: 7 }]
    },
    cairo: {
      id: 'cairo', name: "Cairo Rooftop: DIO's Manor", theme: 'cairo',
      description: "Moonlight falls over sandstone domes and clocktower arches where DIO awaits atop the roofs.",
      cols: 16, rows: 11,
      tiles: [
        [1,1,1,1,0,0,1,1,1,1,0,0,1,1,1,1],
        [1,0,0,0,0,0,0,0,0,0,0,0,0,0,4,1],
        [1,0,3,0,0,0,0,3,3,0,0,0,0,3,0,1],
        [1,0,0,0,0,2,0,0,0,0,2,0,0,0,0,1],
        [0,0,0,3,0,0,0,0,0,0,0,0,3,0,0,0],
        [0,0,0,0,0,0,0,4,4,0,0,0,0,0,0,1],
        [0,0,0,3,0,0,0,0,0,0,0,0,3,0,0,0],
        [1,0,0,0,0,2,0,0,0,0,2,0,0,0,0,1],
        [1,0,3,0,0,0,0,3,3,0,0,0,0,3,0,1],
        [1,0,0,0,0,0,0,0,0,0,0,0,0,0,4,1],
        [1,1,1,1,0,0,1,1,1,1,0,0,1,1,1,1]
      ],
      defaultSpawns: [{ type: 'stand_assassin', x: 10, y: 2 }, { type: 'vampire', x: 11, y: 8 }, { type: 'dio', x: 13, y: 5 }]
    },
    dio_throne: {
      id: 'dio_throne', name: 'Clocktower Final Showdown', theme: 'cairo',
      description: 'The tower chimes midnight as golden energy ripples across the cracked stone terrace.',
      cols: 16, rows: 11,
      tiles: [
        [1,1,2,2,1,1,1,1,1,1,1,1,2,2,1,1],
        [1,0,0,0,0,0,0,0,0,0,0,0,0,0,4,1],
        [1,0,3,0,0,0,3,0,0,3,0,0,0,3,0,1],
        [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
        [0,0,0,3,0,0,0,0,0,0,0,0,3,0,0,1],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
        [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
        [1,0,3,0,0,0,3,0,0,3,0,0,0,3,0,1],
        [1,0,0,0,0,0,0,0,0,0,0,0,0,0,4,1],
        [1,1,2,2,1,1,1,1,1,1,1,1,2,2,1,1]
      ],
      defaultSpawns: [{ type: 'vampire', x: 10, y: 2 }, { type: 'vampire', x: 10, y: 8 }, { type: 'dio', x: 13, y: 5 }]
    },
    jjk_school: {
      id: 'jjk_school', name: 'Tokyo Jujutsu High Courtyard', theme: 'shibuya',
      description: 'A curtain descends over the courtyard gates as low-grade Cursed Spirits spill from the shadows.',
      cols: 16, rows: 11,
      tiles: [
        [1,1,1,1,1,1,1,0,0,1,1,1,1,1,1,1],
        [1,0,0,0,0,3,0,0,0,0,3,0,0,0,4,1],
        [1,0,3,0,0,0,0,0,0,0,0,0,0,3,0,1],
        [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
        [0,0,0,0,0,2,2,0,0,2,2,0,0,0,0,0],
        [0,0,0,3,0,0,0,0,0,0,0,0,3,0,0,0],
        [0,0,0,0,0,2,2,0,0,2,2,0,0,0,0,0],
        [1,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
        [1,0,3,0,0,0,0,0,0,0,0,0,0,3,0,1],
        [1,0,0,0,0,3,0,0,0,0,3,0,0,0,4,1],
        [1,1,1,1,1,1,1,0,0,1,1,1,1,1,1,1]
      ],
      defaultSpawns: [{ type: 'cursed_spirit', x: 11, y: 3 }, { type: 'cursed_spirit', x: 12, y: 7 }]
    },
    shibuya: {
      id: 'shibuya', name: 'Shibuya Station: Curtain Fall', theme: 'shibuya',
      description: 'A mystical veil seals the flooded Tokyo subway beneath shattered pillars and cursed rails.',
      cols: 16, rows: 11,
      tiles: [
        [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
        [1,0,0,0,0,0,2,2,2,2,0,0,0,0,4,1],
        [1,0,3,0,0,0,0,0,0,0,0,0,3,0,0,1],
        [1,0,0,0,3,0,0,0,0,0,3,0,0,0,0,1],
        [0,0,0,0,0,0,0,3,3,0,0,0,0,0,0,1],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,4,0,1],
        [0,0,0,0,0,0,0,3,3,0,0,0,0,0,0,1],
        [1,0,0,0,3,0,0,0,0,0,3,0,0,0,0,1],
        [1,0,3,0,0,0,0,0,0,0,0,0,3,0,0,1],
        [1,0,0,0,0,0,2,2,2,2,0,0,0,0,4,1],
        [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
      ],
      defaultSpawns: [{ type: 'cursed_spirit', x: 10, y: 2 }, { type: 'disaster_curse', x: 11, y: 8 }, { type: 'sukuna', x: 13, y: 5 }]
    },
    shrine: {
      id: 'shrine', name: 'Malevolent Shrine Crater', theme: 'shibuya',
      description: 'The shattered heart of Shibuya burns crimson as the King of Curses stands ready to cleave the earth.',
      cols: 16, rows: 11,
      tiles: [
        [2,2,2,1,1,1,1,1,1,1,1,1,1,2,2,2],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [1,0,3,0,0,0,0,0,0,0,0,0,0,3,0,1],
        [1,0,0,0,0,2,0,0,0,0,2,0,0,0,0,1],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
        [0,0,0,0,0,0,0,4,0,0,0,0,0,0,0,1],
        [0,0,0,0,0,0,0,0,0,0,0,0,0,0,0,1],
        [1,0,0,0,0,2,0,0,0,0,2,0,0,0,0,1],
        [1,0,3,0,0,0,0,0,0,0,0,0,0,3,0,1],
        [2,0,0,0,0,0,0,0,0,0,0,0,0,0,0,2],
        [2,2,2,1,1,1,1,1,1,1,1,1,1,2,2,2]
      ],
      defaultSpawns: [{ type: 'disaster_curse', x: 10, y: 2 }, { type: 'disaster_curse', x: 10, y: 8 }, { type: 'sukuna', x: 13, y: 5 }]
    }
  };

  const WORLDS = {
    dnd: {
      id: 'dnd',
      name: 'Classic D&D Fantasy',
      shortName: 'D&D Realms',
      subtitle: 'Taverns, Sunken Crypts & Red Dragons',
      cover: './assets/hero-banner.jpg',
      classes: ['fighter', 'wizard', 'rogue', 'cleric', 'ranger', 'bard'],
      maps: ['tavern', 'crypt', 'forest', 'lair'],
      monsters: ['goblin', 'skeleton', 'orc', 'cultist', 'mimic', 'dragon'],
      acts: [
        { mapId: 'tavern', title: 'Act I: Trouble at the Tavern', story: 'Hooded raiders burst through the doors of The Prancing Pony. Draw your steel and defend the hearth!' },
        { mapId: 'forest', title: 'Act II: Ambush on the King’s Road', story: 'Following a crumpled map into the Whispering Woods, your party walks straight into an orc ambush.' },
        { mapId: 'crypt', title: 'Act III: The Sunken Crypt', story: 'Beneath ruined stones, skeletal archers guard a cultist conducting a dark ritual.' },
        { mapId: 'lair', title: 'Finale: Cinderpeak Dragon’s Lair', story: 'Rivers of magma glow as a Young Red Dragon awakens atop its stolen hoard!' }
      ]
    },
    jojo: {
      id: 'jojo',
      name: "JoJo's Bizarre Adventure",
      shortName: 'JoJo · Cairo Arc',
      subtitle: "Egypt Campaign — Stop DIO's Reign of Time",
      cover: './assets/cairo.jpg',
      classes: ['stand_user', 'hamon_monk', 'chariot_fencer', 'emerald_sniper', 'med_support'],
      maps: ['cairo_alley', 'cairo', 'dio_throne'],
      monsters: ['stand_assassin', 'vampire', 'dio'],
      acts: [
        { mapId: 'cairo_alley', title: 'Act I: Cairo Bazaar Ambush', story: 'Night falls over Egypt. Two enemy Stand Users reveal themselves between the sandstone stalls — protect the party!' },
        { mapId: 'cairo', title: "Act II: Rooftops of DIO's Manor", story: 'Pursuing the trail across moonlit domes, your party intercepts a Pillar Vampire and DIO himself!' },
        { mapId: 'dio_throne', title: 'Finale: Midnight Clocktower Showdown', story: 'The bell strikes twelve. DIO stops time atop the terrace — break The World before dawn!' }
      ]
    },
    jjk: {
      id: 'jjk',
      name: 'Jujutsu Kaisen',
      shortName: 'JJK · Shibuya Arc',
      subtitle: 'Tokyo Incident — Break the Curtain & Survive Sukuna',
      cover: './assets/shibuya.jpg',
      classes: ['sorcerer', 'limitless', 'shikigami', 'cursed_blade', 'rct_healer'],
      maps: ['jjk_school', 'shibuya', 'shrine'],
      monsters: ['cursed_spirit', 'disaster_curse', 'sukuna'],
      acts: [
        { mapId: 'jjk_school', title: 'Chapter I: Curtain Over Jujutsu High', story: 'A dark veil drops over the courtyard gates. Exorcise the Cursed Spirits before civilians are harmed!' },
        { mapId: 'shibuya', title: 'Chapter II: Shibuya Station Descent', story: 'Flooded platforms echo with cursed energy. A Disaster Curse stands guard beneath the emergency lamps.' },
        { mapId: 'shrine', title: 'Finale: Malevolent Shrine', story: 'The heart of Shibuya splits apart — Ryomen Sukuna steps forward, challenging every sorcerer alive!' }
      ]
    }
  };

  function generateRoomCode() {
    const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
    return Array.from({ length: 5 }, () => chars[Math.floor(Math.random() * chars.length)]).join('');
  }

  function rollSingleDie(sides) {
    return Math.floor(Math.random() * sides) + 1;
  }

  function parseAndRollDice(formulaRaw) {
    const formula = String(formulaRaw || '1d20').replace(/\s+/g, '').toLowerCase();
    const termRegex = /([+-]?)(\d*d\d+|\d+)/g;
    let match;
    let total = 0;
    const breakdown = [];
    let isD20Single = false;
    let natD20 = null;
    const matches = [];
    while ((match = termRegex.exec(formula)) !== null) {
      if (match[0] === '') break;
      matches.push(match);
    }
    if (matches.length === 0) {
      const r = rollSingleDie(20);
      return { formula: '1d20', total: r, breakdown: [`d20(${r})`], crit: r === 20, fumble: r === 1 };
    }
    matches.forEach((m, idx) => {
      const sign = m[1] === '-' ? -1 : 1;
      const body = m[2];
      if (body.includes('d')) {
        const [countStr, sidesStr] = body.split('d');
        const count = Math.min(Math.max(parseInt(countStr || '1', 10), 1), 30);
        const sides = Math.min(Math.max(parseInt(sidesStr || '20', 10), 2), 1000);
        const rolls = [];
        for (let i = 0; i < count; i++) rolls.push(rollSingleDie(sides));
        total += rolls.reduce((a, b) => a + b, 0) * sign;
        const prefix = sign < 0 ? '-' : idx > 0 ? '+' : '';
        breakdown.push(`${prefix}${count}d${sides}[${rolls.join(',')}]`);
        if (idx === 0 && count === 1 && sides === 20) {
          isD20Single = true;
          natD20 = rolls[0];
        }
      } else {
        const val = parseInt(body, 10) * sign;
        total += val;
        if (val !== 0) breakdown.push(val > 0 ? `+${val}` : `${val}`);
      }
    });
    return { formula, total, breakdown, crit: isD20Single && natD20 === 20, fumble: isD20Single && natD20 === 1, natD20 };
  }

  function distanceTiles(a, b) {
    return Math.max(Math.abs(a.x - b.x), Math.abs(a.y - b.y));
  }

  function addLog(room, entry) {
    const item = {
      id: `log_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`,
      time: new Date().toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' }),
      ...entry
    };
    room.log.push(item);
    if (room.log.length > 120) room.log.shift();
    return item;
  }

  function findOpenSpawnTile(room, startX = 2, startY = 5) {
    const map = MAPS[room.mapId];
    const occupied = new Set(Object.values(room.tokens).map((t) => `${t.x},${t.y}`));
    for (let radius = 0; radius < 12; radius++) {
      for (let dy = -radius; dy <= radius; dy++) {
        for (let dx = -radius; dx <= radius; dx++) {
          const x = startX + dx;
          const y = startY + dy;
          if (x >= 0 && y >= 0 && x < map.cols && y < map.rows) {
            const tile = map.tiles[y][x];
            if ((tile === 0 || tile === 4) && !occupied.has(`${x},${y}`)) return { x, y };
          }
        }
      }
    }
    return { x: 1, y: 1 };
  }

  function spawnMonsterInRoom(room, monsterType, x, y, silent = false) {
    const tpl = MONSTERS[monsterType] || MONSTERS.goblin;
    const id = `mon_${Date.now()}_${room.monsterSeq++}`;
    const pos = (typeof x === 'number' && typeof y === 'number') ? { x, y } : findOpenSpawnTile(room, 11, 5);
    const num = room.monsterSeq - 1;
    room.tokens[id] = {
      id, name: `${tpl.name} #${num}`, kind: 'monster', ownerId: null,
      icon: tpl.icon, color: tpl.color, x: pos.x, y: pos.y,
      hp: tpl.maxHp, maxHp: tpl.maxHp, ac: tpl.ac, tempAc: 0,
      conditions: [], monsterData: { ...tpl }
    };
    if (!silent) {
      addLog(room, { kind: 'system', author: 'Dungeon Master', text: `${tpl.icon} A ${room.tokens[id].name} appears on the battlefield!` });
    }
    return room.tokens[id];
  }

  function spawnDefaultMonsters(room) {
    const map = MAPS[room.mapId];
    if (!map || !map.defaultSpawns) return;
    map.defaultSpawns.forEach((sp) => spawnMonsterInRoom(room, sp.type, sp.x, sp.y, true));
  }

  function createRoomState(code, mapId, worldId = 'dnd') {
    const world = WORLDS[worldId] || WORLDS.dnd;
    const chosenMap = (mapId && MAPS[mapId]) ? mapId : world.acts[0].mapId;
    const actIdx = Math.max(0, world.acts.findIndex((a) => a.mapId === chosenMap));
    const room = {
      code: code || generateRoomCode(),
      worldId: world.id,
      actIndex: actIdx,
      mapId: chosenMap,
      fogEnabled: false,
      revealedCols: 7,
      round: 0,
      turnIndex: 0,
      inCombat: false,
      initiative: [],
      players: {},
      tokens: {},
      log: [],
      monsterSeq: 1
    };
    spawnDefaultMonsters(room);
    const act = world.acts[actIdx];
    addLog(room, { kind: 'narration', author: `${world.shortName} · ${act ? act.title : MAPS[chosenMap].name}`, text: act ? act.story : MAPS[chosenMap].description });
    return room;
  }

  function serializeRoom(room) {
    const world = WORLDS[room.worldId] || WORLDS.dnd;
    return {
      code: room.code,
      worldId: world.id,
      world,
      actIndex: room.actIndex || 0,
      mapId: room.mapId,
      map: MAPS[room.mapId],
      fogEnabled: room.fogEnabled,
      revealedCols: room.revealedCols,
      round: room.round,
      turnIndex: room.turnIndex,
      inCombat: room.inCombat,
      initiative: room.initiative,
      players: room.players,
      tokens: room.tokens,
      log: room.log
    };
  }

  function joinPlayerToRoom(room, { playerId, playerName, role, classId, socketId }) {
    const cleanName = String(playerName || 'Adventurer').trim().slice(0, 24) || 'Adventurer';
    const pid = String(playerId || `p_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`);
    const chosenRole = role === 'dm' ? 'dm' : 'player';
    const chosenClass = CLASSES[classId] ? classId : 'fighter';
    const existing = room.players[pid];

    if (existing) {
      existing.socketId = socketId || existing.socketId;
      existing.online = true;
      existing.name = cleanName;
      addLog(room, { kind: 'system', author: 'Party', text: `${cleanName} reconnected to the table.` });
    } else {
      let tokenId = null;
      if (chosenRole === 'player') {
        const cls = CLASSES[chosenClass];
        tokenId = `hero_${pid}`;
        const pos = findOpenSpawnTile(room, 2, 5);
        const usesLeft = {};
        cls.abilities.forEach((ab) => { if (typeof ab.uses === 'number') usesLeft[ab.id] = ab.uses; });
        room.tokens[tokenId] = {
          id: tokenId, name: cleanName, kind: 'hero', ownerId: pid,
          classId: cls.id, className: cls.name, icon: cls.icon, color: cls.color,
          x: pos.x, y: pos.y, hp: cls.maxHp, maxHp: cls.maxHp, ac: cls.ac, tempAc: 0,
          speed: cls.speed, conditions: [], stats: { ...cls.stats }, abilities: cls.abilities,
          usesLeft, notes: '', gold: 15
        };
      }
      room.players[pid] = {
        id: pid, socketId: socketId || null, name: cleanName,
        role: chosenRole, classId: chosenRole === 'player' ? chosenClass : null,
        online: true, tokenId
      };
      addLog(room, {
        kind: 'system', author: 'Party',
        text: chosenRole === 'dm'
          ? `👑 ${cleanName} took the seat of Dungeon Master!`
          : `${CLASSES[chosenClass].icon} ${cleanName} the ${CLASSES[chosenClass].name} joined the party!`
      });
    }
    return pid;
  }

  function runAutoMonsterTurn(room, token) {
    if (!token || token.hp <= 0 || token.kind !== 'monster') return;
    const heroes = Object.values(room.tokens).filter((t) => t.kind === 'hero' && t.hp > 0);
    if (heroes.length === 0) {
      addLog(room, { kind: 'combat', author: token.name, text: `${token.icon} ${token.name} snarls triumphantly — no heroes remain standing!` });
      return;
    }
    heroes.sort((a, b) => distanceTiles(token, a) - distanceTiles(token, b));
    const target = heroes[0];
    const map = MAPS[room.mapId];
    const occupied = new Set(Object.values(room.tokens).filter((t) => t.id !== token.id && t.hp > 0).map((t) => `${t.x},${t.y}`));

    let steps = 4;
    while (steps > 0 && distanceTiles(token, target) > 1) {
      const dx = Math.sign(target.x - token.x);
      const dy = Math.sign(target.y - token.y);
      const candidates = [{ x: token.x + dx, y: token.y + dy }, { x: token.x + dx, y: token.y }, { x: token.x, y: token.y + dy }];
      let moved = false;
      for (const c of candidates) {
        if (c.x >= 0 && c.y >= 0 && c.x < map.cols && c.y < map.rows && (map.tiles[c.y][c.x] === 0 || map.tiles[c.y][c.x] === 4) && !occupied.has(`${c.x},${c.y}`)) {
          token.x = c.x; token.y = c.y; moved = true; break;
        }
      }
      if (!moved) break;
      steps--;
    }

    const tpl = token.monsterData || MONSTERS.goblin;
    const dist = distanceTiles(token, target);
    const maxRange = ['skeleton', 'cultist', 'dragon', 'stand_assassin', 'dio', 'disaster_curse', 'sukuna'].includes(tpl.type) ? 6 : 1;

    if (dist <= maxRange) {
      const atkRoll = parseAndRollDice(`1d20+${tpl.toHit}`);
      const targetAc = target.ac + (target.tempAc || 0);
      const hit = atkRoll.crit || (!atkRoll.fumble && atkRoll.total >= targetAc);
      if (hit) {
        const dmgFormula = atkRoll.crit ? `${tpl.damageDice}+${tpl.damageDice}+${tpl.damageBonus}` : `${tpl.damageDice}+${tpl.damageBonus}`;
        const dmgRoll = parseAndRollDice(dmgFormula);
        const dmg = Math.max(1, dmgRoll.total);
        target.hp = Math.max(0, target.hp - dmg);
        addLog(room, { kind: 'combat', author: token.name, crit: atkRoll.crit, text: `${token.icon} ${token.name} uses ${tpl.attackName} on ${target.name}: rolled ${atkRoll.total} vs AC ${targetAc} — ${atkRoll.crit ? 'CRITICAL HIT!' : 'HIT!'} Deals ${dmg} damage (${target.hp}/${target.maxHp} HP left).` });
      } else {
        addLog(room, { kind: 'combat', author: token.name, text: `${token.icon} ${token.name} attacks ${target.name} with ${tpl.attackName}: rolled ${atkRoll.total} vs AC ${targetAc} — MISS!` });
      }
    } else {
      addLog(room, { kind: 'combat', author: token.name, text: `${token.icon} ${token.name} advances menacingly toward ${target.name}.` });
    }
  }

  function applyRoomAction(room, playerId, action, payload = {}) {
    const player = room.players[playerId];
    if (!player) return false;
    const hasDm = Object.values(room.players).some((p) => p.role === 'dm' && p.online);

    switch (action) {
      case 'move_token': {
        const token = room.tokens[payload.tokenId];
        if (!token) return false;
        const canControl = player.role === 'dm' || token.ownerId === player.id || (!hasDm && token.kind === 'monster');
        if (!canControl) return false;
        const map = MAPS[room.mapId];
        const nx = Math.max(0, Math.min(map.cols - 1, Math.round(payload.x)));
        const ny = Math.max(0, Math.min(map.rows - 1, Math.round(payload.y)));
        if (player.role !== 'dm' && map.tiles[ny][nx] === 1) return false;
        token.x = nx; token.y = ny;
        return true;
      }
      case 'roll_dice': {
        const result = parseAndRollDice(payload.formula || '1d20');
        const label = payload.label ? String(payload.label).slice(0, 40) : null;
        addLog(room, {
          kind: 'roll', author: player.name, formula: result.formula, total: result.total,
          breakdown: result.breakdown.join(' '), crit: result.crit, fumble: result.fumble, label,
          text: `🎲 ${player.name} rolled ${label ? `${label} ` : ''}(${result.formula}): ${result.total}`
        });
        return true;
      }
      case 'use_ability': {
        const actor = room.tokens[payload.actorTokenId];
        if (!actor || actor.hp <= 0) return false;
        const ability = (actor.abilities || []).find((a) => a.id === payload.abilityId);
        if (!ability) return false;
        if (typeof ability.uses === 'number') {
          const left = actor.usesLeft?.[ability.id] ?? ability.uses;
          if (left <= 0) return false;
          actor.usesLeft[ability.id] = left - 1;
        }
        const target = payload.targetTokenId ? room.tokens[payload.targetTokenId] : null;
        const profBonus = 2;

        if (ability.type === 'attack') {
          if (!target) {
            addLog(room, { kind: 'system', author: actor.name, text: `${actor.icon} Select a target token on the map first before using ${ability.name}!` });
            if (typeof ability.uses === 'number') actor.usesLeft[ability.id] += 1;
            return true;
          }
          const dist = distanceTiles(actor, target);
          if (ability.range && dist > ability.range) {
            addLog(room, { kind: 'system', author: actor.name, text: `${actor.icon} ${target.name} is ${dist} tiles away, out of range (${ability.range} tiles) for ${ability.name}!` });
            if (typeof ability.uses === 'number') actor.usesLeft[ability.id] += 1;
            return true;
          }
          const statMod = actor.stats?.[ability.stat] || 0;
          const toHitBonus = statMod + profBonus;
          const atkRoll = parseAndRollDice(`1d20${toHitBonus >= 0 ? `+${toHitBonus}` : toHitBonus}`);
          const targetAc = target.ac + (target.tempAc || 0);
          const hit = atkRoll.crit || (!atkRoll.fumble && atkRoll.total >= targetAc);
          if (hit) {
            const dmgFormula = atkRoll.crit ? `${ability.dice}+${ability.dice}${ability.bonus ? `+${ability.bonus}` : ''}` : `${ability.dice}${ability.bonus ? `+${ability.bonus}` : ''}`;
            const dmgRoll = parseAndRollDice(dmgFormula);
            const dmg = Math.max(1, dmgRoll.total);
            target.hp = Math.max(0, target.hp - dmg);
            addLog(room, { kind: 'combat', author: actor.name, crit: atkRoll.crit, text: `${actor.icon} ${actor.name} uses ${ability.name} on ${target.name}: Attack ${atkRoll.total} (${atkRoll.breakdown.join('')}) vs AC ${targetAc} — ${atkRoll.crit ? 'NATURAL 20 CRITICAL!' : 'HIT!'} Deals ${dmg} damage! ${target.hp === 0 ? `💀 ${target.name} is defeated!` : `(${target.hp}/${target.maxHp} HP)`}` });
          } else {
            addLog(room, { kind: 'combat', author: actor.name, fumble: atkRoll.fumble, text: `${actor.icon} ${actor.name} uses ${ability.name} on ${target.name}: Attack ${atkRoll.total} (${atkRoll.breakdown.join('')}) vs AC ${targetAc} — ${atkRoll.fumble ? 'NATURAL 1 FUMBLE!' : 'MISS!'}` });
          }
        } else if (ability.type === 'auto_damage' || ability.type === 'save_damage') {
          if (!target) {
            if (typeof ability.uses === 'number') actor.usesLeft[ability.id] += 1;
            return false;
          }
          const dmgRoll = parseAndRollDice(`${ability.dice}${ability.bonus ? `+${ability.bonus}` : ''}`);
          if (ability.id === 'fireball' || ability.id === 'time_stop' || ability.id === 'domain_expansion') {
            const splashed = Object.values(room.tokens).filter((t) => t.hp > 0 && distanceTiles(t, target) <= 1 && t.id !== actor.id);
            const names = [];
            splashed.forEach((victim) => { victim.hp = Math.max(0, victim.hp - dmgRoll.total); names.push(`${victim.name} (${victim.hp}/${victim.maxHp})`); });
            const fxVerb = ability.id === 'time_stop'
              ? 'stops time with THE WORLD'
              : ability.id === 'domain_expansion'
                ? 'unleashes DOMAIN EXPANSION'
                : 'hurls a FIREBALL';
            const dmgType = ability.id === 'time_stop' ? 'force' : ability.id === 'domain_expansion' ? 'cursed' : 'fire';
            addLog(room, { kind: 'combat', author: actor.name, crit: true, text: `${actor.name} ${fxVerb} centered on ${target.name} for ${dmgRoll.total} ${dmgType} damage! Hit: ${names.join(', ')}.` });
          } else {
            target.hp = Math.max(0, target.hp - dmgRoll.total);
            addLog(room, { kind: 'combat', author: actor.name, text: `✨ ${actor.name} casts ${ability.name} on ${target.name}, dealing ${dmgRoll.total} unerring force damage! ${target.hp === 0 ? `💀 ${target.name} falls!` : `(${target.hp}/${target.maxHp} HP)`}` });
          }
        } else if (ability.type === 'heal' || ability.type === 'heal_target') {
          const recipient = (ability.type === 'heal_target' && target) ? target : actor;
          const healRoll = parseAndRollDice(`${ability.dice}${ability.bonus ? `+${ability.bonus}` : ''}`);
          const before = recipient.hp;
          recipient.hp = Math.min(recipient.maxHp, recipient.hp + healRoll.total);
          addLog(room, { kind: 'heal', author: actor.name, text: `💚 ${actor.name} uses ${ability.name} on ${recipient.name}, restoring ${recipient.hp - before} HP (${recipient.hp}/${recipient.maxHp} HP)!` });
        } else if (ability.type === 'buff') {
          actor.tempAc = 3;
          addLog(room, { kind: 'heal', author: actor.name, text: `🛡️ ${actor.name} casts ${ability.name}, gaining +3 AC (total AC ${actor.ac + actor.tempAc}) until next rest/round!` });
        } else {
          addLog(room, { kind: 'combat', author: actor.name, text: `${actor.icon} ${actor.name} performs ${ability.name}: ${ability.desc}` });
        }
        return true;
      }
      case 'adjust_hp': {
        const token = room.tokens[payload.tokenId];
        if (!token) return false;
        if (player.role !== 'dm' && token.ownerId !== player.id && hasDm) return false;
        token.hp = Math.max(0, Math.min(token.maxHp, token.hp + (parseInt(payload.delta, 10) || 0)));
        return true;
      }
      case 'long_rest': {
        Object.values(room.tokens).forEach((t) => {
          if (t.kind === 'hero') {
            t.hp = t.maxHp; t.tempAc = 0;
            if (t.abilities) {
              t.usesLeft = {};
              t.abilities.forEach((ab) => { if (typeof ab.uses === 'number') t.usesLeft[ab.id] = ab.uses; });
            }
          }
        });
        addLog(room, { kind: 'heal', author: player.name, text: `🏕️ The party takes a Long Rest around the campfire. All heroes restore full HP and spell/ability charges!` });
        return true;
      }
      case 'chat_message': {
        const msg = String(payload.text || '').trim().slice(0, 400);
        if (!msg) return false;
        const isNarration = payload.kind === 'narration' && player.role === 'dm';
        addLog(room, { kind: isNarration ? 'narration' : 'chat', author: isNarration ? '📜 Dungeon Master' : player.name, text: msg });
        return true;
      }
      case 'start_combat': {
        const order = Object.values(room.tokens)
          .filter((t) => t.hp > 0)
          .map((t) => {
            const dexBonus = t.kind === 'hero' ? (t.stats?.DEX || 0) : (t.monsterData?.initBonus || 1);
            return { tokenId: t.id, name: t.name, icon: t.icon, kind: t.kind, initiative: rollSingleDie(20) + dexBonus };
          })
          .sort((a, b) => b.initiative - a.initiative);
        room.inCombat = order.length > 0;
        room.round = 1;
        room.turnIndex = 0;
        room.initiative = order;
        addLog(room, { kind: 'narration', author: 'Combat Tracker', text: `⚔️ Roll for Initiative! Round 1 begins — ${order[0] ? `${order[0].icon} ${order[0].name} acts first!` : 'No combatants.'}` });
        return true;
      }
      case 'next_turn': {
        if (!room.inCombat) return false;
        room.initiative = room.initiative.filter((item) => room.tokens[item.tokenId] && room.tokens[item.tokenId].hp > 0);
        if (room.initiative.length === 0) { room.inCombat = false; room.round = 0; return true; }
        room.turnIndex = (room.turnIndex + 1) % room.initiative.length;
        if (room.turnIndex === 0) {
          room.round += 1;
          Object.values(room.tokens).forEach((t) => { t.tempAc = 0; });
        }
        const active = room.initiative[room.turnIndex];
        const activeToken = room.tokens[active.tokenId];
        addLog(room, { kind: 'system', author: 'Turn Order', text: `➡️ Round ${room.round}: It is now ${active.icon} ${active.name}'s turn!` });
        if (payload.autoMonster && activeToken && activeToken.kind === 'monster') {
          runAutoMonsterTurn(room, activeToken);
        }
        return true;
      }
      case 'run_monster_ai': {
        const targetMonster = payload.tokenId
          ? room.tokens[payload.tokenId]
          : (room.inCombat && room.initiative[room.turnIndex] ? room.tokens[room.initiative[room.turnIndex].tokenId] : null);
        if (targetMonster && targetMonster.kind === 'monster') {
          runAutoMonsterTurn(room, targetMonster);
          return true;
        }
        return false;
      }
      case 'end_combat': {
        room.inCombat = false; room.initiative = []; room.round = 0; room.turnIndex = 0;
        addLog(room, { kind: 'system', author: 'Combat Tracker', text: `🕊️ Combat has ended. Weapons are sheathed.` });
        return true;
      }
      case 'next_act': {
        const world = WORLDS[room.worldId] || WORLDS.dnd;
        const nextIdx = ((room.actIndex || 0) + 1) % world.acts.length;
        const act = world.acts[nextIdx];
        if (!act || !MAPS[act.mapId]) return false;
        room.actIndex = nextIdx;
        room.mapId = act.mapId;
        Object.keys(room.tokens).forEach((id) => { if (room.tokens[id].kind === 'monster') delete room.tokens[id]; });
        let idx = 0;
        Object.values(room.tokens).forEach((hero) => {
          const pos = findOpenSpawnTile(room, 2, 3 + (idx % 5));
          hero.x = pos.x; hero.y = pos.y; idx++;
        });
        room.inCombat = false; room.initiative = [];
        spawnDefaultMonsters(room);
        addLog(room, { kind: 'narration', author: act.title, text: act.story });
        return true;
      }
      case 'change_map': {
        if (!MAPS[payload.mapId]) return false;
        room.mapId = payload.mapId;
        Object.keys(room.tokens).forEach((id) => { if (room.tokens[id].kind === 'monster') delete room.tokens[id]; });
        let idx = 0;
        Object.values(room.tokens).forEach((hero) => {
          const pos = findOpenSpawnTile(room, 2, 3 + (idx % 5));
          hero.x = pos.x; hero.y = pos.y; idx++;
        });
        room.inCombat = false; room.initiative = [];
        spawnDefaultMonsters(room);
        addLog(room, { kind: 'narration', author: 'Realm Chronicle', text: `🗺️ The party travels to ${MAPS[payload.mapId].name}: ${MAPS[payload.mapId].description}` });
        return true;
      }
      case 'spawn_monster': {
        spawnMonsterInRoom(room, payload.monsterType);
        return true;
      }
      case 'remove_token': {
        const tok = room.tokens[payload.tokenId];
        if (!tok || tok.kind === 'hero') return false;
        delete room.tokens[payload.tokenId];
        room.initiative = room.initiative.filter((i) => i.tokenId !== payload.tokenId);
        return true;
      }
      case 'toggle_fog': {
        if (typeof payload.fogEnabled === 'boolean') room.fogEnabled = payload.fogEnabled;
        if (typeof payload.revealedCols === 'number') room.revealedCols = Math.max(2, Math.min(16, payload.revealedCols));
        return true;
      }
      case 'update_notes': {
        const tok = room.tokens[payload.tokenId];
        if (!tok || (tok.ownerId !== player.id && player.role !== 'dm')) return false;
        if (typeof payload.notes === 'string') tok.notes = payload.notes.slice(0, 800);
        if (typeof payload.gold === 'number' && !Number.isNaN(payload.gold)) tok.gold = Math.max(0, Math.round(payload.gold));
        return true;
      }
      default:
        return false;
    }
  }

  return {
    CLASSES, MONSTERS, MAPS, WORLDS,
    generateRoomCode, parseAndRollDice, createRoomState, serializeRoom, joinPlayerToRoom, applyRoomAction
  };
});
