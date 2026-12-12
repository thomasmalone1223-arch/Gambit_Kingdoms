// Dashboard: an honest overview of what the player has actually done.
import { computeStats, getStrengthEstimate } from '../stats.js';
import { evaluateAchievements } from '../achievements.js';
import { ACHIEVEMENTS } from '../achievements.js';
import { getProgression } from '../progression.js';
import { getQuestSummary } from '../quests.js';
import { getStudyPlan } from '../recommendations.js';
import { icon } from '../icons.js';
import { escapeHtml, fmtNumber, fmtPercent, fmtDuration, fmtDate, timeAgo } from '../utils.js';
import { emptyState } from '../ui.js';

let rootEl = null;
let destroyed = false;

export default {
  render(root, app) {
    rootEl = root;
    destroyed = false;
    const stats = computeStats(app);
    evaluateAchievements(app);
    const estimate = stats.estimate || getStrengthEstimate(app);
    const recent = (app.state.games || []).slice(0, 5);
    const goal = recommendedAction(stats);
    const unlocked = ACHIEVEMENTS.filter((item) => app.state.achievements?.[item.id]);
    const progression = getProgression(app);
    const quests = getQuestSummary(app);
    const studyPlan = getStudyPlan(app);
    const planFocus = studyPlan.items[0];
    const focus = planFocus ? {
      tag: planFocus.label,
      title: planFocus.title,
      text: planFocus.text,
      href: planFocus.href,
      cta: planFocus.cta,
      primary: true
    } : goal;

    root.innerHTML = `
      <section class="hero">
        <div class="hero-copy">
          <span class="eyebrow">${icon('crown', { size: 13 })} The Royal Obsidian edition</span>
          <h2>Enter the court.<br><em>Earn the crown.</em></h2>
          <p>Travel six regions and face seven boss oaths. Play Stockfish on a living 3D board, then dress your king from a collection you earn with real results.</p>
          <div class="hero-actions">
            <a class="btn btn-primary btn-lg" href="#/journey">${icon('map', { size: 16 })} Enter the Journey</a>
            <a class="btn btn-outline btn-lg" href="#/play">${icon('play', { size: 16 })} Play a game</a>
            <a class="btn btn-ghost btn-lg" href="#/armory">${icon('crown', { size: 16 })} The Armoury</a>
          </div>
          <div class="hero-meta">
            <div><strong>${fmtNumber(stats.games.total)}</strong><span>games recorded</span></div>
            <div><strong>${stats.games.winRate === null ? '—' : fmtPercent(stats.games.winRate)}</strong><span>win rate</span></div>
            <div><strong>${estimate.value === null ? '—' : `≈${fmtNumber(estimate.value)}`}</strong><span>practice estimate</span></div>
          </div>
        </div>
        <div class="hero-board" aria-hidden="true">
          ${heroBoardMarkup(app)}
        </div>
      </section>

      <section class="card dash-progress-card mt-2">
        <div class="dash-level-main">
          <span class="dash-level-badge"><small>Level</small><strong>${progression.level}</strong></span>
          <div class="dash-level-copy">
            <div class="row-between" style="gap:10px">
              <strong>${escapeHtml(progression.title.name)}</strong>
              <span class="tiny faint">${fmtNumber(progression.xp)} XP</span>
            </div>
            <div class="xp-track"><span style="width:${progression.percent}%"></span></div>
            <small>${progression.remaining ? `${fmtNumber(progression.remaining)} XP to level ${progression.level + 1}` : 'Top level reached'}${progression.nextTitle ? ` · next title: ${escapeHtml(progression.nextTitle.name)}` : ''}</small>
          </div>
        </div>
        <div class="dash-level-side">
          <a href="#/progress">${icon('sparkles', { size: 14 })}<span><strong>${escapeHtml(progression.season.tier.name)}</strong> season · ${fmtNumber(progression.season.xp)} XP</span></a>
          <a href="#/progress">${icon('calendar', { size: 14 })}<span><strong>${quests.dailyDone}/${quests.dailyTotal}</strong> daily quests claimed</span></a>
          <a href="#/progress" class="dash-profile-link">${icon('crown', { size: 14 })}<span>Profile &amp; season track</span>${icon('arrow-right', { size: 12 })}</a>
        </div>
      </section>

      <div class="grid grid-4 mobile-2 mt-2">
        ${statCard('Games played', fmtNumber(stats.games.total), stats.games.total ? `${stats.games.wins}W · ${stats.games.draws}D · ${stats.games.losses}L` : 'No games yet', 'swords')}
        ${statCard('Win rate', stats.games.winRate === null ? '—' : fmtPercent(stats.games.winRate), stats.games.total ? `${stats.games.decisive} decisive games` : 'Play to build a record', 'chart')}
        ${statCard('Tactics', stats.training.tactics.accuracy === null ? '—' : fmtPercent(stats.training.tactics.accuracy), stats.training.tactics.attempts ? `${stats.training.tactics.solved}/${stats.training.tactics.attempts} solved` : 'No puzzles attempted', 'target')}
        ${statCard('Estimated strength', estimate.value === null ? '—' : `≈${fmtNumber(estimate.value)}`, estimate.value === null ? `Needs ${estimate.required || 3} rated AI games` : 'Estimate, not an official rating', 'trending')}
      </div>

      <div class="dash-grid">
        <div class="stack">
          <section class="card">
            <div class="card-head">
              <h3>${icon('trending', { size: 15 })} Progress over time</h3>
              <a href="#/stats" class="btn btn-sm btn-ghost">All statistics ${icon('arrow-right', { size: 13 })}</a>
            </div>
            <div class="card-body">
              ${trendMarkup(estimate, stats)}
            </div>
          </section>

          <section class="card">
            <div class="card-head">
              <h3>${icon('swords', { size: 15 })} Recent games</h3>
              <a href="#/play" class="btn btn-sm btn-ghost">New game ${icon('plus', { size: 13 })}</a>
            </div>
            ${recent.length ? `<div class="table-wrap"><table class="table">
              <thead><tr><th>Result</th><th>Opponent</th><th>Colour</th><th>Opening</th><th>Accuracy</th><th>Date</th></tr></thead>
              <tbody>${recent.map((game) => gameRow(game)).join('')}</tbody>
            </table></div>` : emptyState({
              iconName: 'swords',
              title: 'Your first game is waiting',
              text: 'Play against Stockfish at a strength that suits you. Your result, moves and timing are saved here.',
              action: '<a class="btn btn-primary btn-sm" href="#/play" style="margin-top:8px">Play your first game</a>'
            })}
          </section>

          <section>
            <div class="section-head">
              <div><h2>Training hall</h2><p>Four focused environments. Every score is computed from your real answers.</p></div>
              <a href="#/train">Open training ${icon('arrow-right', { size: 13 })}</a>
            </div>
            <div class="grid grid-4 mobile-2">
              ${modeCard('Tactics', 'target', stats.training.tactics, 'Solve real tactical positions.', 'tactics')}
              ${modeCard('Endgames', 'shield', stats.training.endgames, 'Convert theoretical positions.', 'endgames')}
              ${modeCard('Calculation', 'brain', stats.training.calculation, 'Calculate, then compare with the engine.', 'calculation')}
              ${modeCard('Blunder prevention', 'alert-triangle', stats.training.blunders, 'Spot threats before they land.', 'blunders')}
            </div>
          </section>
        </div>

        <div class="stack">
          <section class="card pad">
            <div class="row-between" style="margin-bottom:6px">
              <span class="eyebrow">${icon('compass', { size: 12 })} Recommended now</span>
              <span class="badge badge-outline">${focus.tag}</span>
            </div>
            <h3 style="font-size:17px;margin-top:8px">${focus.title}</h3>
            <p class="small muted" style="margin-top:6px;line-height:1.6">${focus.text}</p>
            <a class="btn btn-sm ${focus.primary ? 'btn-primary' : 'btn-outline'} mt-2" href="${focus.href}">${focus.cta} ${icon('arrow-right', { size: 13 })}</a>
          </section>

          <section class="card pad">
            <div class="row-between" style="margin-bottom:8px">
              <h3 style="font-size:14px">${icon('calendar', { size: 15 })} Today’s quests</h3>
              <a href="#/progress" class="link tiny">${quests.dailyDone}/${quests.dailyTotal} claimed</a>
            </div>
            <div class="progress thin mb-2"><span style="width:${quests.dailyPercent}%"></span></div>
            <div class="today-card">
              ${quests.daily.map((quest) => `<a class="today-row" href="${quest.href}">
                <span class="tick ${quest.done ? 'done' : ''}">${quest.done ? icon('check', { size: 12 }) : icon(quest.icon, { size: 12 })}</span>
                <div><strong>${escapeHtml(quest.title)}</strong><small>${quest.current}/${quest.target} · +${quest.xp} XP${quest.claimed ? ' · claimed' : ''}</small></div>
                <span class="quest-dash-state ${quest.claimed ? 'claimed' : quest.done ? 'ready' : ''}">${quest.claimed ? 'Claimed' : quest.done ? 'Ready' : 'Open'}</span>
              </a>`).join('')}
            </div>
            <p class="tiny faint" style="margin-top:9px">${quests.resets.daily} · <a class="link" href="#/progress">See all quests</a></p>
          </section>

          <section class="card pad">
            <div class="row-between" style="margin-bottom:10px">
              <h3 style="font-size:14px">${icon('award', { size: 15 })} Milestones</h3>
              <a href="#/progress" class="link tiny">View all</a>
            </div>
            ${unlocked.length ? `<div class="stack" style="gap:10px">
              ${unlocked.slice(-3).reverse().map((item) => `<div class="lesson-strip">
                <span class="lesson-art">${icon(item.icon || 'award', { size: 22 })}</span>
                <div style="min-width:0"><strong style="font-size:12.5px">${escapeHtml(item.title)}</strong><p class="tiny faint" style="line-height:1.5">${escapeHtml(item.description)}</p></div>
              </div>`).join('')}
            </div>` : `<p class="small muted">No milestones yet. Your first finished game unlocks the first one.</p>
            <div class="mt-2"><span class="badge badge-outline">${icon('lock', { size: 11 })} ${ACHIEVEMENTS.length - unlocked.length} to discover</span></div>`}
          </section>

          <section class="card pad">
            <p class="eyebrow">${icon('book-open', { size: 12 })} Study next</p>
            <div class="lesson-strip mt-2">
              <span class="lesson-art"><img src="assets/pieces/${app.settings.pieceSet}/wB.svg" alt=""></span>
              <div><strong style="font-size:13px">${goal.studyTitle}</strong><p class="tiny faint" style="line-height:1.5">${goal.studyText}</p></div>
            </div>
            <a class="btn btn-sm btn-ghost mt-2" href="${goal.studyHref}">Open the library ${icon('arrow-right', { size: 13 })}</a>
          </section>
        </div>
      </div>`;

    root.querySelectorAll('[data-game-id]').forEach((row) => {
      row.addEventListener('click', () => {
        app.pendingAnalysisGameId = row.dataset.gameId;
        app.navigate('analysis');
      });
    });
  },
  destroy() { destroyed = true; rootEl = null; }
};

/* ------------------------------------------------------------------ */

function statCard(label, value, sub, iconName) {
  return `<div class="card stat-card">
    <div class="stat-label">${icon(iconName, { size: 13 })}<span>${label}</span></div>
    <div class="stat-value">${value}</div>
    <div class="stat-sub">${escapeHtml(sub)}</div>
  </div>`;
}

function heroBoardMarkup(app) {
  const pieces = ['', 'wN', '', '', '', 'bP', 'wP', '', 'bK', '', '', 'wQ', '', '', '', 'wP'];
  return pieces.map((piece, index) => {
    const light = (Math.floor(index / 4) + index) % 2 === 0;
    return `<span style="background:${light ? '#e8d3ad' : '#9c7350'}">${piece ? `<img src="assets/pieces/${app.settings.pieceSet}/${piece}.svg" alt="">` : ''}</span>`;
  }).join('');
}

function trendMarkup(estimate, stats) {
  const trend = estimate.trend || [];
  if (trend.length < 2) {
    return `<div class="row-between" style="gap:20px;flex-wrap:nowrap">
      <div style="min-width:0">
        <div class="stat-value" style="font-size:32px">${estimate.value === null ? '—' : `≈${fmtNumber(estimate.value)}`}</div>
        <p class="small muted" style="margin-top:4px">${estimate.value === null ? `Play at least ${estimate.required || 3} AI games to build an estimate from your results.` : 'More games make this estimate steadier.'}</p>
        <p class="tiny faint" style="margin-top:8px">This is a practice estimate from your results against engine strength targets. It is not an official Elo rating.</p>
      </div>
      <div style="width:42%;flex:0 0 auto">${sparklineStatic()}</div>
    </div>`;
  }
  const values = trend.map((point) => point.value);
  const min = Math.min(...values) - 30;
  const max = Math.max(...values) + 30;
  const width = 560;
  const height = 120;
  const step = width / Math.max(1, values.length - 1);
  const points = values.map((value, index) => {
    const x = index * step;
    const y = height - ((value - min) / (max - min)) * height;
    return { x, y, value };
  });
  const line = points.map((p, i) => `${i ? 'L' : 'M'}${p.x.toFixed(1)},${p.y.toFixed(1)}`).join(' ');
  const area = `${line} L${width},${height} L0,${height} Z`;
  const first = values[0];
  const last = values[values.length - 1];
  const delta = Math.round(last - first);
  return `<div class="sparkline-wrap">
    <div class="row-between mb-2">
      <div>
        <div class="row" style="align-items:baseline;gap:10px">
          <span class="stat-value" style="font-size:32px">≈${fmtNumber(last)}</span>
          ${delta ? `<span class="badge ${delta > 0 ? 'badge-accent' : 'badge-warn'}">${delta > 0 ? '+' : ''}${delta} since game ${estimate.required}</span>` : ''}
        </div>
        <p class="tiny faint" style="margin-top:4px">Estimated strength · ${trend.length} snapshots · ${stats.games.analysed} analysed ${stats.games.analysed === 1 ? 'game' : 'games'}</p>
      </div>
      <span class="badge badge-outline">Estimate, not Elo</span>
    </div>
    <svg class="sparkline" viewBox="0 0 ${width} ${height}" preserveAspectRatio="none" role="img" aria-label="Estimated strength trend">
      <defs><linearGradient id="dashTrend" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="rgba(110,231,183,.32)"/><stop offset="100%" stop-color="rgba(110,231,183,0)"/></linearGradient></defs>
      <path d="${area}" fill="url(#dashTrend)"/>
      <path d="${line}" fill="none" stroke="var(--accent)" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round" vector-effect="non-scaling-stroke"/>
      <circle cx="${points[points.length - 1].x}" cy="${points[points.length - 1].y}" r="4" fill="var(--accent)"/>
    </svg>
  </div>`;
}

function sparklineStatic() {
  return `<svg viewBox="0 0 220 90" class="sparkline" aria-hidden="true" style="height:70px">
    <defs><linearGradient id="dashEmpty" x1="0" y1="0" x2="0" y2="1"><stop offset="0%" stop-color="rgba(110,231,183,.18)"/><stop offset="100%" stop-color="rgba(110,231,183,0)"/></linearGradient></defs>
    <path d="M0,66 C30,64 42,58 64,60 C90,62 100,44 124,46 C150,48 160,35 186,31 C200,29 210,24 220,22 L220,90 L0,90 Z" fill="url(#dashEmpty)"/>
    <path d="M0,66 C30,64 42,58 64,60 C90,62 100,44 124,46 C150,48 160,35 186,31 C200,29 210,24 220,22" fill="none" stroke="rgba(110,231,183,.35)" stroke-width="2" stroke-dasharray="4 5"/>
  </svg>`;
}

function gameRow(game) {
  const result = game.result || (game.winner ? (game.winner === game.playerColor ? 'win' : 'loss') : 'draw');
  const resultClass = result === 'win' ? 'result-win' : result === 'loss' ? 'result-loss' : 'result-draw';
  const mark = result === 'win' ? 'W' : result === 'loss' ? 'L' : 'D';
  const color = game.playerColor === 'b' ? 'Black' : 'White';
  const opening = game.opening?.name ? escapeHtml(game.opening.name.split(':')[0]) : '—';
  const colorKey = game.playerColor === 'b' ? 'b' : 'w';
  const accuracy = game.analysis?.accuracyByColor?.[colorKey] ?? game.analysis?.accuracy ?? game.accuracy;
  return `<tr data-game-id="${escapeHtml(game.id)}" style="cursor:pointer" title="Open game analysis">
    <td><span class="result-mark ${resultClass}">${mark}</span></td>
    <td><strong style="font-weight:600">${escapeHtml(game.levelName || (game.mode === 'local' ? 'Two-player' : 'Practice'))}</strong>${game.mode === 'ai' && game.levelElo ? `<span class="tiny faint"> · ≈${game.levelElo}</span>` : ''}</td>
    <td>${color}</td>
    <td class="small muted">${opening}</td>
    <td class="num">${accuracy != null ? `${fmtNumber(accuracy, 1)}%` : '—'}</td>
    <td class="tiny faint nowrap">${timeAgo(game.date)}</td>
  </tr>`;
}

function modeCard(name, iconName, bucket, blurb, modeId) {
  const attempts = Number(bucket?.attempts || 0);
  const solved = Number(bucket?.solved || 0);
  const accuracy = attempts ? (solved / attempts) * 100 : null;
  return `<a class="card card-hover" href="#/train" style="display:block;padding:16px">
    <span class="quick-icon" style="margin-bottom:10px">${icon(iconName, { size: 19 })}</span>
    <h4 style="font-size:13.5px;font-weight:680">${name}</h4>
    <p class="tiny faint" style="margin-top:2px;line-height:1.5">${blurb}</p>
    <div class="progress thin" style="margin-top:10px"><span style="width:${accuracy === null ? 0 : Math.min(100, accuracy)}%"></span></div>
    <div class="row-between" style="margin-top:6px"><span class="tiny faint">${attempts ? `${solved}/${attempts} correct` : 'Not started'}</span><span class="tiny ${accuracy !== null ? 'strong' : 'faint'}">${accuracy === null ? '' : fmtPercent(accuracy)}</span></div>
  </a>`;
}

function recommendedAction(stats) {
  const total = stats.games.total;
  if (!total) {
    return {
      tag: 'First step',
      title: 'Play one game against the computer',
      text: 'Start at Casual (≈800) or Club Player (≈1200). The coach explains your moves while you play, and the result builds your practice estimate.',
      href: '#/play',
      cta: 'Choose an opponent',
      primary: true,
      studyTitle: 'Opening principles',
      studyText: 'Develop your pieces, control the centre and castle early.',
      studyHref: '#/library'
    };
  }
  if (stats.areas.weakest) {
    const weak = stats.areas.weakest;
    return {
      tag: 'Focus area',
      title: `Work on your ${weak.label.toLowerCase()}`,
      text: `Your ${weak.evidence} here is ${fmtPercent(weak.score)} across ${weak.detail}. Short, focused practice will lift this fastest.`,
      href: weak.key === 'openings' ? '#/openings' : weak.key === 'game' ? '#/analysis' : '#/train',
      cta: 'Start a focused session',
      primary: true,
      studyTitle: weak.key === 'game' ? 'Review your mistakes' : 'Technique wins games',
      studyText: weak.key === 'endgames' ? 'Endgame theory turns small advantages into points.' : 'Use the library to study the ideas behind your weakest area.',
      studyHref: '#/library'
    };
  }
  return {
    tag: 'Keep going',
    title: stats.games.analysed ? 'Convert your best positions' : 'Analyse your latest game',
    text: stats.games.analysed ? 'Your record is still growing. Play another rated game or drill tactics to give the estimate more evidence.' : 'Accuracy, blunders and turning points come from real engine analysis. Open a finished game to see exactly where it changed.',
    href: stats.games.analysed ? '#/play' : '#/analysis',
    cta: stats.games.analysed ? 'Play another game' : 'Analyse a game',
    primary: true,
    studyTitle: 'Middlegame plans',
    studyText: 'Improve your pieces before you start a tactical operation.',
    studyHref: '#/library'
  };
}

