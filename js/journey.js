// Journey campaign: six regions, real chess objectives and saved chapter progress.
// A boss oath is checked against the actual move history and final position.

export const REGIONS = [
  {
    id: 'forgotten-kingdom',
    numeral: 'I',
    name: 'The Forgotten Kingdom',
    kicker: 'Chapter I · The moss-grown gate',
    blurb: 'An old kingdom sleeps under ivy and dust. Its guardians still keep the first oaths of the board.',
    palette: ['#2b3326', '#141a13'],
    accent: '#b8c48d',
    levels: '≈800 – 1200',
    missions: [
      { id: 'fk-1', name: 'A Place at the Table', kind: 'trial', level: 'casual', blurb: 'The gatekeeper tests whether you can finish a simple game.' },
      { id: 'fk-2', name: 'The Old Road', kind: 'trial', level: 'intermediate', blurb: 'Long files, loose pieces and an opponent who sees short tactics.' },
      { id: 'fk-3', name: 'Keep of Broken Banners', kind: 'trial', level: 'club', blurb: 'A solid club player holds the keep. Break the defence.' },
      {
        id: 'fk-boss',
        name: 'The Hollow Warden',
        kind: 'boss',
        level: 'club',
        blurb: 'The Warden will not chase you. He waits behind his walls and lets impatience lose the game.',
        style: 'Patient · defensive · punishes haste',
        oath: 'keep-king',
        noHints: true,
        reward: 'Chapter I sigil · +1 boss for armoury unlocks'
      }
    ]
  },
  {
    id: 'obsidian-citadel',
    numeral: 'II',
    name: 'The Obsidian Citadel',
    kicker: 'Chapter II · The black glass court',
    blurb: 'A citadel cut from one piece of black glass. Every corridor reflects the move you should not have made.',
    palette: ['#26262b', '#0d0d10'],
    accent: '#d8b477',
    levels: '≈1200 – 1400',
    missions: [
      { id: 'oc-1', name: 'Gates of Black Glass', kind: 'trial', level: 'club', blurb: 'The outer gate is held by a steady club player.' },
      { id: 'oc-2', name: 'The Gilded Stair', kind: 'trial', level: 'advanced', blurb: 'Climb against sharper calculation and limited-strength Stockfish.' },
      { id: 'oc-3', name: 'Hall of Mirrors', kind: 'trial', level: 'advanced', blurb: 'The same strength, a different position. No hints from the hall.' },
      {
        id: 'oc-boss',
        name: 'The Gilded Tyrant',
        kind: 'boss',
        level: 'advanced',
        blurb: 'He offers you gold for your queen. Refuse. Win with her still on the board, within 40 of your moves.',
        style: 'Proud · material-hungry · relentless',
        oath: 'keep-queen',
        maxMoves: 40,
        noHints: true,
        reward: 'Chapter II sigil · +1 boss for armoury unlocks'
      }
    ]
  },
  {
    id: 'frozen-frontier',
    numeral: 'III',
    name: 'The Frozen Frontier',
    kicker: 'Chapter III · The white silence',
    blurb: 'Beyond the last road the air turns to glass. The Winter Queen gives you thirty moves before the cold closes in.',
    palette: ['#1d2e38', '#0a1218'],
    accent: '#b9dbe8',
    levels: '≈1400 – 1600',
    missions: [
      { id: 'ff-1', name: 'The Long Winter', kind: 'trial', level: 'advanced', blurb: 'A long game against a player who understands plans.' },
      { id: 'ff-2', name: 'Frozen River', kind: 'trial', level: 'strong', blurb: 'Stronger calculation. Keep your pieces coordinated.' },
      { id: 'ff-3', name: "Sentinel's Watch", kind: 'trial', level: 'strong', blurb: 'The sentinel does not blunder twice.' },
      {
        id: 'ff-boss',
        name: 'The Winter Queen',
        kind: 'boss',
        level: 'strong',
        blurb: 'The cold counts every move. Win within 30 of your moves. Hints are frozen shut.',
        style: 'Cold · precise · slow squeeze',
        oath: null,
        maxMoves: 30,
        noHints: true,
        reward: 'Chapter III sigil · +1 boss for armoury unlocks'
      }
    ]
  },
  {
    id: 'crimson-empire',
    numeral: 'IV',
    name: 'The Crimson Empire',
    kicker: 'Chapter IV · The ember throne',
    blurb: 'Furnace light on red stone. The Ember Khan forbids the safety of castling and attacks without pause.',
    palette: ['#381f1a', '#160b09'],
    accent: '#e08a5c',
    levels: '≈1600 – 1800',
    missions: [
      { id: 'ce-1', name: 'Ashen Gate', kind: 'trial', level: 'strong', blurb: 'The first gate burns against a strong opponent.' },
      { id: 'ce-2', name: 'The Red Court', kind: 'trial', level: 'expert', blurb: 'Deep calculation in a narrow court. Every tempo matters.' },
      { id: 'ce-3', name: 'Siege of Cinders', kind: 'trial', level: 'expert', blurb: 'Hold the centre while the walls come down.' },
      {
        id: 'ce-boss',
        name: 'The Ember Khan',
        kind: 'boss',
        level: 'expert',
        blurb: 'The Khan calls castling a coward’s oath. Win without castling, within 35 of your moves.',
        style: 'Bold · forcing · kingside pressure',
        oath: 'no-castle',
        maxMoves: 35,
        noHints: true,
        reward: 'Chapter IV sigil · +1 boss for armoury unlocks'
      }
    ]
  },
  {
    id: 'celestial-realm',
    numeral: 'V',
    name: 'The Celestial Realm',
    kicker: 'Chapter V · The last constellation',
    blurb: 'Above the smoke, a quiet hall of stars. The Astral Sovereign asks for the hardest proof: a pawn that becomes a queen.',
    palette: ['#252844', '#0d0e1a'],
    accent: '#d9c58d',
    levels: '≈1800 – 2000',
    missions: [
      { id: 'cr-1', name: 'Stair of Stars', kind: 'trial', level: 'expert', blurb: 'The lower heaven is guarded by expert calculation.' },
      { id: 'cr-2', name: 'The Quiet Sphere', kind: 'trial', level: 'master', blurb: 'A master-strength opponent. No shortcuts.' },
      { id: 'cr-3', name: 'The Last Constellation', kind: 'trial', level: 'master', blurb: 'One final test before the throne.' },
      {
        id: 'cr-boss',
        name: 'The Astral Sovereign',
        kind: 'boss',
        level: 'master',
        blurb: 'Promote a pawn, then win within 45 of your moves. The Sovereign sees every quiet move.',
        style: 'Serene · master strength · endgame hunter',
        oath: 'promote',
        maxMoves: 45,
        noHints: true,
        reward: 'Chapter V sigil · the last constellation'
      }
    ]
  },
  {
    id: 'obsidian-vault',
    numeral: 'VI',
    name: 'The Obsidian Vault',
    kicker: 'The sealed chapter · The lost vault',
    blurb: 'Below the celestial hall is a vault that was struck from the histories. Two kings wait inside. Both have learned from every oath you have broken.',
    palette: ['#1d1c2b', '#09080d'],
    accent: '#c7a6e8',
    levels: '≈2000 – 2400',
    missions: [
      { id: 'ov-1', name: 'The Black Salt Gate', kind: 'trial', level: 'master', blurb: 'The vault gate is held by a master-strength opponent who does not hurry.' },
      { id: 'ov-2', name: 'The Silent Archive', kind: 'trial', level: 'master', blurb: 'An elite trial: win after sacrificing your queen. Hints are barred.', oath: 'no-queen', noHints: true },
      {
        id: 'ov-boss',
        name: 'The Vault Warden',
        kind: 'boss',
        level: 'master',
        blurb: 'The Warden bars the inner door. Break through with a clear material edge, within 45 of your moves.',
        style: 'Patient · material-first · endgame wall',
        oath: 'material',
        maxMoves: 45,
        noHints: true,
        reward: 'Vault sigil · a new crown in the Armoury'
      },
      {
        id: 'ov-final',
        name: 'The Crownless King',
        kind: 'boss',
        level: 'grandmaster',
        blurb: 'The last king has no crown and nothing to protect. Take his queen, then win within 55 of your moves.',
        style: 'Cold · full engine power · queen hunter',
        oath: 'capture-queen',
        maxMoves: 55,
        noHints: true,
        reward: 'The Vault Crown · the campaign is complete'
      }
    ]
  }
];

export const OATHS = {
  'keep-king': {
    label: 'The king may not move',
    short: 'King must stay home',
    detail: 'Do not move your king. Castling breaks the oath.',
    check: (game) => !game.history({ verbose: true }).some((move) => move.color === 'w' && move.piece === 'k')
  },
  'keep-queen': {
    label: 'The queen must survive',
    short: 'Queen must survive',
    detail: 'Win with your queen still on the board.',
    check: (game) => game.board().some((row) => row.some((piece) => piece && piece.type === 'q' && piece.color === 'w'))
  },
  'no-castle': {
    label: 'No castling',
    short: 'No castling',
    detail: 'Win without castling at any point.',
    check: (game) => !game.history({ verbose: true }).some((move) => move.color === 'w' && (move.flags?.includes('k') || move.flags?.includes('q')))
  },
  promote: {
    label: 'Raise a new queen',
    short: 'Promote a pawn',
    detail: 'Promote at least one pawn, then win.',
    check: (game) => game.history({ verbose: true }).some((move) => move.color === 'w' && move.promotion)
  },
  material: {
    label: 'Win with a clear material edge',
    short: 'Finish +3 material',
    detail: 'Finish the game at least three pawns of material ahead.',
    check: (game) => {
      const value = { p: 1, n: 3, b: 3, r: 5, q: 9 };
      let balance = 0;
      for (const row of game.board()) {
        for (const piece of row) {
          if (!piece) continue;
          balance += (piece.color === 'w' ? 1 : -1) * (value[piece.type] || 0);
        }
      }
      return balance >= 3;
    }
  },
  'capture-queen': {
    label: 'Take the enemy queen',
    short: 'Capture the queen',
    detail: 'Capture the black queen at least once, then win.',
    check: (game) => game.history({ verbose: true }).some((move) => move.color === 'w' && move.captured === 'q')
  },
  'no-queen': {
    label: 'Win without your queen',
    short: 'Queen must fall',
    detail: 'Your queen must not be on the board at the end. Hints and takebacks are barred.',
    check: (game) => !game.board().some((row) => row.some((piece) => piece?.type === 'q' && piece.color === 'w'))
  }
};

export function allMissions() {
  return REGIONS.flatMap((region, regionIndex) => region.missions.map((mission, missionIndex) => ({ region, regionIndex, mission, missionIndex })));
}

export function getRegion(regionId) {
  return REGIONS.find((region) => region.id === regionId) || null;
}

export function getMission(regionId, missionId) {
  const region = getRegion(regionId);
  const mission = region?.missions.find((entry) => entry.id === missionId);
  return mission ? { region, mission } : null;
}

export function journeyState(app) {
  const state = app?.state || {};
  if (!state.journey) state.journey = { completed: {} };
  if (!state.journey.completed) state.journey.completed = {};
  return state.journey;
}

export function entryFor(app, missionId) {
  return journeyState(app).completed[missionId] || null;
}

export function isRegionUnlocked(app, regionIndex) {
  if (regionIndex === 0) return true;
  const previous = REGIONS[regionIndex - 1];
  const boss = previous.missions.find((mission) => mission.kind === 'boss');
  return Boolean(entryFor(app, boss.id));
}

export function isMissionUnlocked(app, region, mission) {
  const index = REGIONS.findIndex((entry) => entry.id === region.id);
  if (!isRegionUnlocked(app, index)) return false;
  const position = region.missions.indexOf(mission);
  if (mission.kind === 'boss') {
    const trialsCleared = region.missions.filter((entry) => entry.kind === 'trial').every((entry) => entryFor(app, entry.id));
    if (!trialsCleared) return false;
    // A second boss waits behind the first boss in the sealed chapter.
    const earlierBoss = region.missions.slice(0, position).filter((entry) => entry.kind === 'boss').pop();
    return earlierBoss ? Boolean(entryFor(app, earlierBoss.id)) : true;
  }
  if (position === 0) return true;
  return Boolean(entryFor(app, region.missions[position - 1].id));
}

export function regionCleared(app, region) {
  return region.missions.filter((mission) => entryFor(app, mission.id)).length;
}

export function journeySummary(app) {
  const missions = allMissions();
  const cleared = missions.filter(({ mission }) => entryFor(app, mission.id));
  const stars = cleared.reduce((sum, { mission }) => sum + (entryFor(app, mission.id)?.stars || 0), 0);
  const bosses = cleared.filter(({ mission }) => mission.kind === 'boss').length;
  const bossesTotal = missions.filter(({ mission }) => mission.kind === 'boss').length;
  return {
    cleared: cleared.length,
    total: missions.length,
    stars,
    maxStars: missions.length * 3,
    bosses,
    bossesTotal,
    campaignComplete: bossesTotal > 0 && bosses >= bossesTotal,
    percent: (cleared.length / missions.length) * 100
  };
}

export function missionGoals(mission, game = null, run = {}) {
  const goals = [{ key: 'win', label: 'Win the game', met: run.result ? run.result === 'win' : null }];
  if (mission.oath) {
    const oath = OATHS[mission.oath];
    goals.push({ key: 'oath', label: oath.label, detail: oath.detail, met: game ? Boolean(oath.check(game)) : null });
  }
  if (mission.maxMoves) {
    const moves = game ? game.history({ verbose: true }).filter((move) => move.color === 'w').length : null;
    const within = moves !== null && moves <= mission.maxMoves;
    goals.push({
      key: 'moves',
      label: `Win within ${mission.maxMoves} of your moves`,
      met: run.result ? run.result === 'win' && within : within ? null : false,
      note: game ? `${moves || 0}/${mission.maxMoves}` : ''
    });
  }
  if (mission.noHints) {
    goals.push({ key: 'hints', label: 'No hints or takebacks', met: run.hints !== undefined ? (run.hints === 0 && run.undos === 0) : null });
  }
  return goals;
}

export function completeMission(app, region, mission, { result, game, hints = 0, undos = 0 }) {
  const goals = missionGoals(mission, game, { result, hints, undos });
  const met = goals.every((goal) => goal.met === true);
  const wins = result === 'win';
  let stars = 0;
  if (wins && met) stars = hints === 0 && undos === 0 ? 3 : 2;
  else if (wins) stars = 1;
  const previous = entryFor(app, mission.id);
  const best = Math.max(previous?.stars || 0, stars);
  if (met && wins) {
    journeyState(app).completed[mission.id] = {
      stars: best,
      date: new Date().toISOString(),
      boss: mission.kind === 'boss',
      regionId: region.id
    };
    app.save({ immediate: true });
  }
  return {
    goals,
    met,
    stars: wins ? stars : 0,
    best,
    firstClear: Boolean(met && wins && !previous),
    improved: Boolean(met && wins && (!previous || stars > previous.stars)),
    completed: met && wins
  };
}

export function parseMissionHash(hash = '') {
  const match = /journey=([a-z-]+):([a-z0-9-]+)/i.exec(hash);
  if (!match) return null;
  return { regionId: match[1], missionId: match[2] };
}

export function levelNameFor(id) {
  const names = {
    beginner: 'Beginner', easy: 'Easy', casual: 'Casual', intermediate: 'Intermediate',
    club: 'Club Player', advanced: 'Advanced', strong: 'Strong', expert: 'Expert',
    master: 'Master', grandmaster: 'Grandmaster'
  };
  return names[id] || id;
}
