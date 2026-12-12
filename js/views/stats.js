// Statistics & progression dashboard.
import { computeStats } from '../stats.js';
import { achievementProgress, evaluateAchievements } from '../achievements.js';
import { resetState, saveState } from '../storage.js';
import { getProgression } from '../progression.js';
import { icon } from '../icons.js';
import { escapeHtml, fmtDate, fmtDuration } from '../utils.js';

const esc = escapeHtml;

const pct = (value) => (Number.isFinite(value) ? `${Math.round(value)}%` : '—');
const pct1 = (value) => (Number.isFinite(value) ? `${(Math.round(value * 10) / 10).toFixed(1)}%` : '—');
const num = (value) => (Number.isFinite(value) ? Math.round(value).toLocaleString('en-GB') : '—');

function shortDate(value) {
  const date = new Date(value);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'short' });
}

function formatMs(ms) {
  if (!Number.isFinite(ms) || ms <= 0) return '—';
  if (ms < 1000) return `${Math.round(ms)} ms`;
  return `${(ms / 1000).toFixed(1)} s`;
}

function resultMark(result) {
  if (result === 'win') return '<span class="result-mark result-win" title="Win">W</span>';
  if (result === 'loss') return '<span class="result-mark result-loss" title="Loss">L</span>';
  return '<span class="result-mark result-draw" title="Draw">D</span>';
}

function confidenceBadge(estimate) {
  if (estimate.value === null) return '<span class="badge badge-outline">Needs more games</span>';
  const cls = estimate.confidenceKey === 'high' ? 'badge-accent'
    : estimate.confidenceKey === 'medium' ? 'badge-info' : 'badge-warn';
  return `<span class="badge ${cls}">${esc(estimate.confidence)} confidence</span>`;
}

/* ------------------------------------------------------------------ */
/* Hero + estimate                                                     */
/* ------------------------------------------------------------------ */

function heroMarkup(stats, isNew) {
  const estimate = stats.estimate;
  const hasEstimate = estimate.value !== null;
  const delta = estimate.delta;
  const deltaHtml = Number.isFinite(delta) && delta !== 0
    ? `<span class="strength-delta ${delta > 0 ? 'up' : 'down'}">${delta > 0 ? '+' : ''}${Math.round(delta)} since ${shortDate(estimate.since)}</span>`
    : '';

  const headline = isNew
    ? 'Your report starts with the <em>first move.</em>'
    : 'Your chess, <em>measured.</em>';
  const intro = isNew
    ? 'Play a game, solve a puzzle or practise an opening. Every number on this page is built from what you actually do on this device — never from a placeholder.'
    : 'A clear view of your results, training habits and the patterns behind them. Every figure is calculated from saved games and drills.';

  return `<section class="stats-hero">
    <div class="stats-hero-copy">
      <p class="eyebrow">${icon('trending', { size: 12 })} Training report</p>
      <h2>${headline}</h2>
      <p>${intro}</p>
      <div class="stats-hero-chips">
        <span class="chip"><strong>${num(stats.games.total)}</strong> games</span>
        <span class="chip"><strong>${num(stats.games.analysed)}</strong> analysed</span>
        <span class="chip"><strong>${num(stats.training.totalAttempts)}</strong> training reps</span>
        <span class="chip"><strong>${num(stats.streak.current)}</strong> day streak</span>
      </div>
    </div>
    <div class="strength-card">
      <div class="strength-head">
        <span class="strength-label">${icon('activity', { size: 13 })} Estimated strength</span>
        ${confidenceBadge(estimate)}
      </div>
      <div class="strength-number">${hasEstimate ? `≈ ${num(estimate.value)}` : '—'}</div>
      <p class="strength-meta">${hasEstimate
        ? `${estimate.sample} AI game${estimate.sample === 1 ? '' : 's'} · average opponent ≈ ${num(estimate.opponents)}`
        : `Play ${Math.max(0, estimate.required - estimate.sample)} more AI game${Math.max(0, estimate.required - estimate.sample) === 1 ? '' : 's'} to start the estimate.`}</p>
      ${deltaHtml}
      <p class="strength-note">A training estimate, not an official rating.</p>
    </div>
  </section>
  <div class="stats-method">
    ${icon('info', { size: 15 })}
    <p><strong>How the estimate works.</strong> ${esc(estimate.method)}</p>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Progression and XP sources                                          */
/* ------------------------------------------------------------------ */

function progressionSection(progression, app) {
  const guided = Object.keys(app.state.study?.guided || {}).length;
  const sources = [
    ['Games', progression.breakdown.games, 'swords'],
    ['Training', progression.breakdown.training, 'target'],
    ['Journey', progression.breakdown.journey, 'map'],
    ['Study', progression.breakdown.study, 'book-open'],
    ['Quests', progression.breakdown.quests, 'calendar'],
    ['Milestones', progression.breakdown.achievements, 'award']
  ];
  const max = Math.max(1, ...sources.map(([, value]) => value));
  return `<section class="stats-progress card">
    <div class="stats-level-block">
      <span class="dash-level-badge"><small>Level</small><strong>${progression.level}</strong></span>
      <div class="stats-level-copy">
        <span class="stats-kpi-label">Player level</span>
        <strong>${esc(progression.title.name)}</strong>
        <div class="xp-track"><span style="width:${progression.percent}%"></span></div>
        <small>${num(progression.xp)} XP total · ${progression.remaining ? `${num(progression.remaining)} XP to level ${progression.level + 1}` : 'maximum level'}</small>
      </div>
    </div>
    <div class="stats-season-block">
      <span class="stats-kpi-label">This season</span>
      <strong>${esc(progression.season.tier.name)} <span class="stats-season-tier">tier</span></strong>
      <div class="progress thin"><span style="width:${progression.season.percent}%"></span></div>
      <small>${num(progression.season.xp)} season XP · ${progression.season.daysLeft} day${progression.season.daysLeft === 1 ? '' : 's'} left</small>
    </div>
    <div class="stats-xp-sources">
      <span class="stats-kpi-label">Where your XP came from</span>
      <div class="stats-xp-grid">
        ${sources.map(([label, value, iconName]) => `<div class="stats-xp-source"><span>${icon(iconName, { size: 12 })} ${label}</span><div class="stats-xp-bar"><i style="width:${(value / max) * 100}%"></i></div><strong>${num(value)}</strong></div>`).join('')}
      </div>
    </div>
    <div class="stats-study-count"><span>${guided}</span><small>guided lesson${guided === 1 ? '' : 's'} complete</small></div>
  </section>`;
}

/* ------------------------------------------------------------------ */
/* KPI cards                                                           */
/* ------------------------------------------------------------------ */

function kpiMarkup(stats) {
  const games = stats.games;
  const puzzles = stats.puzzles;
  const time = stats.time;
  return `<div class="stats-kpis">
    <div class="card stats-kpi">
      <span class="stats-kpi-icon">${icon('swords', { size: 18 })}</span>
      <div class="stats-kpi-copy">
        <span class="stats-kpi-label">Games played</span>
        <strong class="stats-kpi-value">${num(games.total)}</strong>
        <span class="stats-kpi-sub">${games.ai} vs AI · ${games.local} local</span>
      </div>
    </div>
    <div class="card stats-kpi">
      <span class="stats-kpi-icon">${icon('trophy', { size: 18 })}</span>
      <div class="stats-kpi-copy">
        <span class="stats-kpi-label">Win rate</span>
        <strong class="stats-kpi-value">${pct(games.winRate)}</strong>
        <span class="stats-kpi-sub">${games.wins}W · ${games.draws}D · ${games.losses}L</span>
      </div>
    </div>
    <div class="card stats-kpi">
      <span class="stats-kpi-icon">${icon('scale', { size: 18 })}</span>
      <div class="stats-kpi-copy">
        <span class="stats-kpi-label">Score</span>
        <strong class="stats-kpi-value">${pct(games.scorePct)}</strong>
        <span class="stats-kpi-sub">Win = 1 · draw = ½</span>
      </div>
    </div>
    <div class="card stats-kpi">
      <span class="stats-kpi-icon">${icon('target', { size: 18 })}</span>
      <div class="stats-kpi-copy">
        <span class="stats-kpi-label">Puzzle accuracy</span>
        <strong class="stats-kpi-value">${pct(puzzles.accuracy)}</strong>
        <span class="stats-kpi-sub">${puzzles.attempts ? `${puzzles.solved} first-try solves · ${puzzles.attempts} attempts` : 'No puzzles yet'}</span>
      </div>
    </div>
    <div class="card stats-kpi">
      <span class="stats-kpi-icon">${icon('clock', { size: 18 })}</span>
      <div class="stats-kpi-copy">
        <span class="stats-kpi-label">Average move time</span>
        <strong class="stats-kpi-value">${formatMs(time.avgMoveMs)}</strong>
        <span class="stats-kpi-sub">${time.sampleMoves ? `${num(time.sampleMoves)} recorded moves` : 'Not recorded yet'}</span>
      </div>
    </div>
  </div>`;
}

/* ------------------------------------------------------------------ */
/* Trend chart                                                         */
/* ------------------------------------------------------------------ */

function trendChart(estimate) {
  const trend = Array.isArray(estimate.trend) ? estimate.trend : [];
  if (trend.length < 2) {
    return `<div class="stats-chart-empty">
      ${icon('activity', { size: 26 })}
      <p>${estimate.value === null
        ? 'Your strength trend appears after three completed AI games.'
        : 'One more AI game will draw the trend line.'}</p>
    </div>`;
  }

  const width = 760;
  const height = 260;
  const pad = { left: 48, right: 18, top: 18, bottom: 36 };
  const values = trend.map((point) => Number(point.value)).filter(Number.isFinite);
  let low = Math.min(...values);
  let high = Math.max(...values);
  if (high - low < 200) {
    const middle = (high + low) / 2;
    low = middle - 100;
    high = middle + 100;
  }
  low = Math.max(200, Math.floor((low - 20) / 50) * 50);
  high = Math.ceil((high + 20) / 50) * 50;
  if (high <= low) high = low + 200;

  const x = (index) => pad.left + (index * (width - pad.left - pad.right)) / Math.max(1, trend.length - 1);
  const y = (value) => pad.top + ((high - value) / (high - low)) * (height - pad.top - pad.bottom);
  const line = trend.map((point, index) => `${index === 0 ? 'M' : 'L'}${x(index).toFixed(1)},${y(point.value).toFixed(1)}`).join(' ');
  const area = `${line} L${x(trend.length - 1).toFixed(1)},${height - pad.bottom} L${pad.left},${height - pad.bottom} Z`;

  const grid = [0, 1, 2, 3].map((index) => {
    const value = low + ((high - low) * index) / 3;
    const lineY = y(value);
    return `<line x1="${pad.left}" y1="${lineY.toFixed(1)}" x2="${width - pad.right}" y2="${lineY.toFixed(1)}" class="stats-chart-grid"/>
      <text x="${pad.left - 10}" y="${(lineY + 3).toFixed(1)}" text-anchor="end" class="stats-chart-label">${Math.round(value)}</text>`;
  }).join('');

  const dots = trend.map((point, index) => `<circle cx="${x(index).toFixed(1)}" cy="${y(point.value).toFixed(1)}" r="${index === trend.length - 1 ? 4.5 : 2.6}" class="stats-chart-dot"><title>${shortDate(point.date)} · ≈ ${Math.round(point.value)} after ${point.sample} games</title></circle>`).join('');

  const labelIndexes = [...new Set([0, Math.floor((trend.length - 1) / 2), trend.length - 1])];
  const xLabels = labelIndexes.map((index) => `<text x="${x(index).toFixed(1)}" y="${height - 10}" text-anchor="${index === 0 ? 'start' : index === trend.length - 1 ? 'end' : 'middle'}" class="stats-chart-label">${shortDate(trend[index].date)}</text>`).join('');

  const first = Math.round(trend[0].value);
  const last = Math.round(trend[trend.length - 1].value);

  return `<svg class="stats-chart" viewBox="0 0 ${width} ${height}" role="img" aria-label="Estimated strength trend from ${first} to ${last} over ${trend[trend.length - 1].sample} AI games">
    <defs>
      <linearGradient id="statsTrendFill" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0%" stop-color="rgba(110,231,183,0.28)"/>
        <stop offset="100%" stop-color="rgba(110,231,183,0)"/>
      </linearGradient>
    </defs>
    ${grid}
    <path d="${area}" fill="url(#statsTrendFill)"/>
    <path d="${line}" class="stats-chart-line"/>
    ${dots}
    ${xLabels}
  </svg>`;
}

/* ------------------------------------------------------------------ */
/* Sections                                                            */
/* ------------------------------------------------------------------ */

function trendSection(stats) {
  const estimate = stats.estimate;
  return `<section class="card stats-section">
    <div class="stats-card-head">
      <div>
        <h3>Estimated strength trend</h3>
        <p>Each point uses your results up to that game.</p>
      </div>
      <span class="badge badge-outline">${estimate.sample} AI game${estimate.sample === 1 ? '' : 's'}</span>
    </div>
    <div class="stats-chart-wrap">${trendChart(estimate)}</div>
    <p class="stats-footnote">${icon('info', { size: 13 })} The line is a training estimate from results against approximate AI targets. It is not an official rating.</p>
  </section>`;
}

function difficultySection(stats) {
  const rows = stats.byLevel;
  const best = rows.filter((row) => row.games >= 2).sort((a, b) => b.scorePct - a.scorePct)[0];
  const body = rows.length ? `
    <div class="table-wrap">
      <table class="table stats-table">
        <thead><tr>
          <th>Opponent</th><th class="num">Target</th><th class="num">Games</th><th>W · D · L</th><th>Score</th><th class="num">Accuracy</th>
        </tr></thead>
        <tbody>
          ${rows.map((row) => `<tr>
            <td><span class="stats-opponent">${esc(row.name)}${best && best.id === row.id ? ' <span class="badge badge-accent">Best</span>' : ''}</span></td>
            <td class="num">≈ ${num(row.elo)}</td>
            <td class="num">${row.games}</td>
            <td class="nowrap"><span class="stats-wdl"><b>${row.wins}</b> · <i>${row.draws}</i> · <em>${row.losses}</em></span></td>
            <td><div class="stats-score"><div class="score-bar" aria-hidden="true">
              <span class="score-win" style="width:${(row.wins / row.games) * 100}%"></span>
              <span class="score-draw" style="width:${(row.draws / row.games) * 100}%"></span>
              <span class="score-loss" style="width:${(row.losses / row.games) * 100}%"></span>
            </div><span>${pct(row.scorePct)}</span></div></td>
            <td class="num">${row.avgAccuracy !== null ? pct(row.avgAccuracy) : '—'}</td>
          </tr>`).join('')}
        </tbody>
      </table>
    </div>
    <p class="stats-footnote">${icon('info', { size: 13 })} Target strength is set by this app and is approximate. Accuracy appears only for analysed games.</p>`
    : `<div class="stats-empty-inline">
        ${icon('bot', { size: 24 })}
        <p>No AI games yet. Choose an opponent in Play and your results will appear here.</p>
        <a class="btn btn-sm btn-primary" href="#/play">Play a game</a>
      </div>`;

  return `<section class="card stats-section">
    <div class="stats-card-head">
      <div><h3>Performance by opponent level</h3><p>Your score against each AI target.</p></div>
      <span class="badge badge-outline">${rows.length} level${rows.length === 1 ? '' : 's'} played</span>
    </div>
    ${body}
  </section>`;
}

function openingsSection(stats) {
  const openings = stats.openings;
  const rows = openings.openings.slice(0, 8);
  const body = openings.games ? `
    <div class="stats-opening-summary">
      <span class="chip"><strong>${openings.games}</strong> games with a recognised opening</span>
      <span class="chip">Score <strong>${pct(openings.scorePct)}</strong></span>
      <span class="chip">Win rate <strong>${pct(openings.winRate)}</strong></span>
    </div>
    <div class="table-wrap">
      <table class="table stats-table">
        <thead><tr><th>Opening</th><th class="num">ECO</th><th class="num">Games</th><th>Score</th><th class="num">Win rate</th></tr></thead>
        <tbody>${rows.map((row) => `<tr>
          <td><span class="stats-opening-name">${esc(row.name)}</span></td>
          <td class="num mono">${esc(row.eco || '—')}</td>
          <td class="num">${row.games}</td>
          <td><div class="stats-score"><div class="score-bar" aria-hidden="true">
            <span class="score-win" style="width:${(row.wins / row.games) * 100}%"></span>
            <span class="score-draw" style="width:${(row.draws / row.games) * 100}%"></span>
            <span class="score-loss" style="width:${(row.losses / row.games) * 100}%"></span>
          </div><span>${pct(row.scorePct)}</span></div></td>
          <td class="num">${pct(row.winRate)}</td>
        </tr>`).join('')}</tbody>
      </table>
    </div>
    ${openings.openings.length > rows.length ? `<p class="stats-footnote">Showing your ${rows.length} most-played openings.</p>` : ''}`
    : `<div class="stats-empty-inline">
        ${icon('book', { size: 24 })}
        <p>No recognised openings recorded yet. A game is grouped here when its first moves match the opening book.</p>
        <a class="btn btn-sm btn-outline" href="#/openings">Explore openings</a>
      </div>`;

  return `<section class="card stats-section">
    <div class="stats-card-head">
      <div><h3>Opening success</h3><p>Results grouped by the opening played.</p></div>
      <a class="link" href="#/openings">Opening explorer</a>
    </div>
    ${body}
  </section>`;
}

function recentFormSection(stats) {
  const form = stats.recentForm;
  return `<section class="card stats-section">
    <div class="stats-card-head">
      <div><h3>Recent form</h3><p>Your last ${form.length || 0} finished game${form.length === 1 ? '' : 's'}.</p></div>
      <a class="link" href="#/analysis">Analyse</a>
    </div>
    ${form.length ? `<div class="recent-list">
      ${form.map((game) => `<div class="recent-item">
        ${resultMark(game.result)}
        <div class="recent-info">
          <strong>${game.mode === 'local' ? 'Local game' : `vs ${esc(game.levelName)}`}</strong>
          <small>${game.opening ? esc(game.opening) : game.mode === 'local' ? 'Two-player game' : 'Opening not recorded'} · ${game.moves} plies</small>
        </div>
        <div class="recent-right">
          <small>${shortDate(game.date)}</small>
          ${game.accuracy !== null ? `<span class="badge badge-outline">${pct(game.accuracy)}</span>` : ''}
        </div>
      </div>`).join('')}
    </div>` : `<div class="stats-empty-inline compact">
      ${icon('swords', { size: 22 })}
      <p>No finished games yet.</p>
      <a class="btn btn-sm btn-primary" href="#/play">Play your first game</a>
    </div>`}
  </section>`;
}

function trainingSection(stats) {
  const training = stats.training;
  const rows = [
    ['openings', 'Opening practice', 'correct moves'],
    ['tactics', 'Tactics', 'first-try solves'],
    ['endgames', 'Endgames', 'drills completed'],
    ['calculation', 'Calculation', 'positions solved'],
    ['blunders', 'Blunder prevention', 'first-try solves']
  ];
  return `<section class="card stats-section">
    <div class="stats-card-head">
      <div><h3>Training accuracy</h3><p>Correct answers across every drill type.</p></div>
      <a class="link" href="#/train">Train</a>
    </div>
    <div class="meter-list">
      ${rows.map(([key, label, basis]) => {
        const bucket = training[key];
        return `<div class="meter-item">
          <div class="meter-top"><span>${label}</span><strong>${pct(bucket.accuracy)}</strong></div>
          <div class="progress thin"><span style="width:${bucket.accuracy || 0}%"></span></div>
          <small>${bucket.attempts ? `${bucket.solved} ${basis} · ${bucket.attempts} attempts` : 'No attempts yet'}</small>
        </div>`;
      }).join('')}
    </div>
    <div class="stats-mini-row">
      <span>${icon('clock', { size: 13 })} Average move time</span>
      <strong>${formatMs(stats.time.avgMoveMs)}</strong>
    </div>
    <div class="stats-mini-row">
      <span>${icon('calendar', { size: 13 })} Time played</span>
      <strong>${stats.time.totalMinutes ? fmtDuration(stats.time.totalMinutes * 60000) : '—'}</strong>
    </div>
  </section>`;
}

function analysisSection(stats) {
  const analysis = stats.analysis;
  const maxCount = Math.max(1, ...analysis.commonMistakes.map((item) => item.count));
  return `<section class="card stats-section">
    <div class="stats-card-head">
      <div><h3>Mistake patterns</h3><p>From ${analysis.games} analysed game${analysis.games === 1 ? '' : 's'}.</p></div>
      ${analysis.avgAccuracy !== null ? `<span class="badge badge-info">${pct(analysis.avgAccuracy)} avg accuracy</span>` : ''}
    </div>
    ${analysis.games ? `
      <div class="mistake-list">
        ${analysis.commonMistakes.length ? analysis.commonMistakes.map((item) => `<div class="mistake-row">
          <div class="mistake-top"><span>${esc(item.label)}</span><strong>${num(item.count)}</strong></div>
          <div class="mistake-track"><span class="mistake-fill ${item.tone}" style="width:${(item.count / maxCount) * 100}%"></span></div>
        </div>`).join('') : '<p class="stats-footnote">No mistakes were recorded in your analysed games.</p>'}
      </div>
      <div class="stats-mini-row">
        <span>${icon('crosshair', { size: 13 })} Missed tactics</span>
        <strong>${num(analysis.missedTactics)}</strong>
      </div>
      ${analysis.bestAccuracy ? `<div class="stats-mini-row">
        <span>${icon('star', { size: 13 })} Best analysed game</span>
        <strong>${pct(analysis.bestAccuracy.accuracy)}</strong>
      </div>` : ''}
      <a class="btn btn-sm btn-outline btn-block mt-2" href="#/analysis">${icon('activity', { size: 14 })} Open game analysis</a>`
    : `<div class="stats-empty-inline compact">
        ${icon('activity', { size: 22 })}
        <p>No analysed games yet. Run the engine review after a game to see accuracy and mistake patterns.</p>
        <a class="btn btn-sm btn-outline" href="#/analysis">Go to analysis</a>
      </div>`}
  </section>`;
}

function focusSection(stats) {
  const { strongest, weakest } = stats.areas;
  return `<section class="card stats-section">
    <div class="stats-card-head">
      <div><h3>Focus next</h3><p>Based on your drill and game accuracy.</p></div>
    </div>
    ${strongest || weakest ? `<div class="focus-grid">
      ${strongest ? `<div class="focus-card best">
        <span class="focus-icon">${icon('trending', { size: 17 })}</span>
        <div><span class="focus-label">Strongest area</span><strong>${esc(strongest.label)}</strong><small>${pct(strongest.score)} ${esc(strongest.evidence)} · ${esc(strongest.detail)}</small></div>
      </div>` : ''}
      ${weakest ? `<div class="focus-card weak">
        <span class="focus-icon">${icon('target', { size: 17 })}</span>
        <div><span class="focus-label">Work on</span><strong>${esc(weakest.label)}</strong><small>${pct(weakest.score)} ${esc(weakest.evidence)} · ${esc(weakest.detail)}</small></div>
      </div>` : ''}
    </div>` : `<p class="stats-footnote">Complete at least three drills in a category, or analyse two games, to reveal your strongest and weakest areas. We do not guess from a single result.</p>`}
  </section>`;
}

function achievementsSection(achievements, newly) {
  const unlocked = achievements.filter((item) => item.unlocked).length;
  const sorted = [...achievements].sort((a, b) => Number(b.unlocked) - Number(a.unlocked) || b.progressPct - a.progressPct);
  const newNames = newly.slice(0, 3).map((item) => item.title).join(', ') + (newly.length > 3 ? ` +${newly.length - 3} more` : '');
  return `<section class="stats-achievements">
    <div class="section-head">
      <div>
        <h2>Achievements</h2>
        <p>${unlocked} of ${achievements.length} unlocked. Milestones come from real saved progress.</p>
      </div>
      <span class="badge badge-gold">${icon('trophy', { size: 12 })} ${unlocked} / ${achievements.length}</span>
    </div>
    ${newly.length ? `<div class="stats-banner">${icon('sparkles', { size: 16 })}<span>Newly unlocked: <strong>${esc(newNames)}</strong></span></div>` : ''}
    <div class="ach-grid">
      ${sorted.map((item) => `<button type="button" class="ach-card ${item.unlocked ? 'unlocked' : 'locked'}" data-achievement="${item.id}" aria-label="${esc(item.title)} — ${item.unlocked ? 'unlocked' : `${item.progressPct}% complete`}">
        <span class="ach-icon">${icon(item.icon, { size: 20 })}${item.unlocked ? '' : `<span class="ach-lock">${icon('lock', { size: 10 })}</span>`}</span>
        <span class="ach-copy">
          <span class="ach-category">${esc(item.category)}</span>
          <strong>${esc(item.title)}</strong>
          <small>${esc(item.description)}</small>
          ${item.unlocked
            ? `<span class="ach-status">${icon('check', { size: 11 })} Unlocked ${item.unlockedAt ? shortDate(item.unlockedAt) : ''}</span>`
            : `<span class="ach-progress"><span class="progress thin"><span style="width:${item.progressPct}%"></span></span><em>${item.progressPct}%</em></span>`}
        </span>
      </button>`).join('')}
    </div>
  </section>`;
}

function newUserMarkup() {
  const cards = [
    ['swords', 'Play a game', 'Results against each AI level feed your strength estimate and win rate.', '#/play', 'Find an opponent'],
    ['target', 'Solve puzzles', 'Tactics, endgames and calculation drills build the training accuracy section.', '#/train', 'Start training'],
    ['book', 'Study openings', 'Opening practice records correct recall moves and feeds your opening report.', '#/openings', 'Open the explorer'],
    ['activity', 'Analyse a game', 'Engine review adds accuracy, blunder counts and turning points to your report.', '#/analysis', 'See analysis']
  ];
  return `<div class="stats-new-grid">
    ${cards.map(([iconName, title, text, href, action]) => `<a class="card stats-new-card" href="${href}">
      <span class="stats-new-icon">${icon(iconName, { size: 20 })}</span>
      <strong>${title}</strong>
      <p>${text}</p>
      <span class="stats-new-link">${action} ${icon('arrow-right', { size: 13 })}</span>
    </a>`).join('')}
  </div>`;
}

function dangerSection(stats) {
  if (!stats.games.total && !stats.training.totalAttempts && !stats.achievements.unlocked) return '';
  return `<section class="stats-danger">
    <div>
      <h3>${icon('shield', { size: 15 })} Your data</h3>
      <p>Games, training results and achievements are stored only in this browser. Export a backup from Settings before clearing this device.</p>
    </div>
    <button class="btn btn-danger btn-sm" type="button" id="stats-reset">${icon('trash', { size: 14 })} Reset all progress</button>
  </section>`;
}

/* ------------------------------------------------------------------ */
/* Interactions                                                        */
/* ------------------------------------------------------------------ */

function showAchievement(app, item) {
  const body = `<div class="ach-modal">
    <span class="ach-modal-icon ${item.unlocked ? 'is-unlocked' : ''}">${icon(item.icon, { size: 28 })}</span>
    <p class="lead" style="font-size:13.5px">${esc(item.description)}</p>
    <div class="ach-modal-meter">
      <div class="meter-top"><span>${esc(item.metric.label || 'Progress')}</span><strong>${item.unlocked ? 'Complete' : `${Math.round(Math.min(item.metric.current, item.metric.target))} / ${Math.round(item.metric.target)}`}</strong></div>
      <div class="progress"><span style="width:${item.progressPct}%"></span></div>
    </div>
    <p class="tiny faint">${item.unlocked
      ? `Unlocked ${item.unlockedAt ? fmtDate(item.unlockedAt, true) : 'earlier'}.`
      : 'Keep training — this milestone is saved automatically when you reach it.'}</p>
  </div>`;
  app.ui.openModal({
    title: item.title,
    subtitle: `${item.category} achievement`,
    body,
    actions: [{ label: 'Close', variant: 'btn-outline' }]
  });
}

function wire(root, app, achievements) {
  root.querySelectorAll('[data-achievement]').forEach((button) => {
    button.addEventListener('click', () => {
      const item = achievements.find((entry) => entry.id === button.dataset.achievement);
      if (item) showAchievement(app, item);
    });
  });

  root.querySelector('#stats-reset')?.addEventListener('click', async () => {
    const confirmed = await app.ui.confirmDialog({
      title: 'Reset all progress?',
      message: 'This removes every saved game, training result and achievement from this browser. It cannot be undone. Export a backup first if you want to keep your data.',
      confirmText: 'Reset everything',
      danger: true
    });
    if (!confirmed) return;
    const fresh = resetState();
    Object.keys(app.state).forEach((key) => { delete app.state[key]; });
    Object.assign(app.state, fresh);
    saveState(app.state, { immediate: true });
    app.applySettings();
    app.events.emit('data:changed', { area: 'all' });
    app.ui.toast('All progress was reset.', 'success');
    renderStats(root, app);
  });
}

/* ------------------------------------------------------------------ */
/* View                                                                */
/* ------------------------------------------------------------------ */

function renderStats(root, app) {
  const newly = evaluateAchievements(app);
  const stats = computeStats(app);
  const achievements = achievementProgress(app);
  const progression = getProgression(app);
  const isNew = stats.games.total === 0 && stats.training.totalAttempts === 0 && stats.achievements.unlocked === 0;

  const main = isNew
    ? newUserMarkup()
    : `<div class="stats-layout">
        <div class="stats-main">
          ${trendSection(stats)}
          ${difficultySection(stats)}
          ${openingsSection(stats)}
        </div>
        <aside class="stats-side">
          ${recentFormSection(stats)}
          ${trainingSection(stats)}
          ${analysisSection(stats)}
          ${focusSection(stats)}
        </aside>
      </div>`;

  root.innerHTML = `<div class="stats-page">
    ${heroMarkup(stats, isNew)}
    ${progressionSection(progression, app)}
    ${isNew ? '' : kpiMarkup(stats)}
    ${main}
    ${achievementsSection(achievements, newly)}
    ${dangerSection(stats)}
  </div>`;

  wire(root, app, achievements);

  if (newly.length) {
    app.ui.toast(
      newly.length === 1 ? `Achievement unlocked: ${newly[0].title}` : `${newly.length} achievements unlocked`,
      'success',
      { title: 'Milestone reached' }
    );
  }
}

export default {
  render: renderStats,
  destroy() {}
};
