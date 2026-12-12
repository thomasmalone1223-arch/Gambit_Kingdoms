// A short study plan built from the player's real weak areas, quests and journey.
import { computeStats } from './stats.js';
import { questsForRecommendations } from './quests.js';
import { allMissions, entryFor, isMissionUnlocked } from './journey.js';

const PLAN_LABELS = {
  game: 'Play',
  tactics: 'Tactics',
  endgames: 'Endgames',
  calculation: 'Calculation',
  blunders: 'Blunder prevention',
  openings: 'Openings',
  journey: 'Journey',
  analysis: 'Game analysis',
  study: 'Library'
};

function nextMission(app) {
  for (const entry of allMissions()) {
    if (entryFor(app, entry.mission.id)) continue;
    if (isMissionUnlocked(app, entry.region, entry.mission)) {
      return { ...entry, href: `#/play?journey=${entry.region.id}:${entry.mission.id}` };
    }
  }
  return null;
}

export function getStudyPlan(app) {
  let stats = null;
  try { stats = computeStats(app); } catch { /* keep the plan useful even with partial data */ }
  const quest = questsForRecommendations(app);
  const items = [];

  if (quest) {
    items.push({
      kind: 'quest',
      icon: quest.icon,
      label: quest.done ? 'Ready to claim' : 'Daily quest',
      title: quest.title,
      text: quest.description,
      meta: `${Math.min(quest.current, quest.target)} / ${quest.target} · +${quest.xp} XP`,
      href: '#/progress',
      cta: quest.done ? 'Claim the reward' : 'Open quests'
    });
  }

  const weak = stats?.areas?.weakest;
  if (weak) {
    const href = weak.key === 'openings' ? '#/openings' : weak.key === 'game' ? '#/analysis' : '#/train';
    items.push({
      kind: weak.key,
      icon: weak.key === 'openings' ? 'book' : weak.key === 'game' ? 'activity' : 'target',
      label: 'Focus area',
      title: `Lift your ${weak.label.toLowerCase()}`,
      text: `Your ${weak.evidence} here is ${Math.round(weak.score)}% across ${weak.detail}.`,
      meta: PLAN_LABELS[weak.key] || 'Focused practice',
      href,
      cta: 'Start a focused session'
    });
  }

  const mission = nextMission(app);
  if (mission) {
    items.push({
      kind: 'journey',
      icon: 'map',
      label: mission.mission.kind === 'boss' ? 'Next boss' : 'Next encounter',
      title: mission.mission.name,
      text: mission.mission.blurb,
      meta: `${mission.region.name} · ${mission.mission.oath ? 'Boss oath' : 'Campaign'}`,
      href: mission.href,
      cta: 'Open the briefing'
    });
  }

  if (!stats?.games?.analysed && (stats?.games?.total || 0) > 0) {
    items.push({
      kind: 'analysis',
      icon: 'activity',
      label: 'Review habit',
      title: 'Turn one result into a lesson',
      text: 'Run the engine review on a finished game. Accuracy and mistake patterns are only shown when they are real.',
      meta: 'Game analysis',
      href: '#/analysis',
      cta: 'Analyse a game'
    });
  }

  if (items.length < 3 && stats?.games?.total === 0) {
    items.push({
      kind: 'journey',
      icon: 'compass',
      label: 'First step',
      title: 'Meet the first gatekeeper',
      text: 'Choose an opponent, play a full game and let the coach explain the turning points.',
      meta: 'Journey · Chapter I',
      href: '#/journey',
      cta: 'Enter the Journey'
    });
  }

  if (items.length < 3) {
    items.push({
      kind: 'study',
      icon: 'book-open',
      label: 'Study next',
      title: 'One idea before the next game',
      text: 'A short lesson gives the next game a purpose. Read it, then try the guided practice board.',
      meta: 'Library',
      href: '#/library',
      cta: 'Open the library'
    });
  }

  return {
    label: weak?.label || (stats?.games?.total ? 'Keep building' : 'Begin'),
    headline: quest?.done ? 'A reward is waiting.' : stats?.games?.total ? 'Your next useful step.' : 'Your first move.',
    items: items.slice(0, 3)
  };
}
