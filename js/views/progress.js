// Player progress: level, quests, achievements, season and personal records.
import { icon } from '../icons.js';
import { openModal, toast } from '../ui.js';
import { playSound } from '../sound.js';
import { escapeHtml, fmtNumber, fmtDuration, fmtDate } from '../utils.js';
import {
  getProgression, seasonRewards, setProfile, syncLevel
} from '../progression.js';
import {
  getDailyQuests, getWeeklyQuests, getDailyCrown, getWeeklyChest,
  claimQuest, claimBonus, getQuestSummary
} from '../quests.js';
import { achievementProgress, evaluateAchievements } from '../achievements.js';
import { getStudyPlan } from '../recommendations.js';

let rootEl = null;
let appRef = null;
let destroyed = false;
let achievementFilter = 'all';

export default {
  render(root, app) {
    rootEl = root;
    appRef = app;
    destroyed = false;
    const newly = evaluateAchievements(app);
    paint(newly);
    syncLevel(app);
  },
  destroy() {
    destroyed = true;
    rootEl = null;
    appRef = null;
  }
};

function paint(newly = []) {
  if (!rootEl || !appRef || destroyed) return;
  const app = appRef;
  const progress = getProgression(app);
  const season = progress.season;
  const plan = getStudyPlan(app);
  const quests = getQuestSummary(app);
  const dailyCrown = getDailyCrown(app);
  const weeklyChest = getWeeklyChest(app);
  const achievements = achievementProgress(app);
  const records = getRecords(app);
  const campaign = progress.campaign;
  const profile = app.state.profile;
  const set = app.settings.pieceSet;
  const categories = ['all', ...new Set(achievements.map((item) => item.category))];
  const visibleAchievements = achievementFilter === 'all'
    ? achievements
    : achievements.filter((item) => item.category === achievementFilter);
  const unlockedCount = achievements.filter((item) => item.unlocked).length;
  const nextLevel = progress.nextTitle;
  const crest = profile.crest || 'wK';

  rootEl.innerHTML = `
    <section class="progress-hero">
      <div class="profile-card">
        <div class="profile-avatar">
          <img src="assets/pieces/${set}/${crest}.svg" alt="">
          <span class="profile-avatar-ring"></span>
        </div>
        <div class="profile-copy">
          <span class="eyebrow">${icon('crown', { size: 12 })} Player profile</span>
          <h2 class="display">${escapeHtml(profile.name || 'Guest')}</h2>
          <p class="profile-title">${escapeHtml(progress.title.name)}</p>
          <div class="profile-meta">
            <span class="badge badge-gold">${icon('trending', { size: 11 })} Level ${progress.level}</span>
            <span class="badge badge-outline">${fmtNumber(progress.xp)} lifetime XP</span>
            <span class="badge badge-outline">${campaign.bosses}/${campaign.bossesTotal} bosses</span>
          </div>
          <button class="btn btn-sm btn-outline" type="button" data-edit-profile>${icon('settings', { size: 13 })} Edit profile</button>
        </div>
      </div>
      <div class="level-card">
        <div class="level-card-top">
          <span class="eyebrow">${icon('chart', { size: 12 })} Level ${progress.level}</span>
          <span class="tiny faint">${fmtNumber(progress.xp)} XP</span>
        </div>
        <div class="level-ring" style="--level-pct:${progress.percent}">
          <div class="level-ring-inner"><strong>${progress.level}</strong><small>LEVEL</small></div>
        </div>
        <div class="level-copy">
          <strong>${escapeHtml(progress.title.name)}</strong>
          <span>${progress.max ? 'Maximum level reached' : `${fmtNumber(progress.into)} / ${fmtNumber(progress.need)} XP to level ${progress.level + 1}`}</span>
          <div class="xp-track"><span style="width:${progress.percent}%"></span></div>
          <small>${nextLevel ? `${escapeHtml(nextLevel.name)} at level ${nextLevel.level}` : 'Highest rank reached'}</small>
        </div>
      </div>
      <div class="season-card">
        <div class="season-card-top">
          <span class="eyebrow">${icon('sparkles', { size: 12 })} Current season</span>
          <span class="badge badge-gold">${escapeHtml(season.tier.name)}</span>
        </div>
        <h3>${escapeHtml(season.name)}</h3>
        <p>${escapeHtml(season.monthName)} · ${season.daysLeft} days left</p>
        <div class="season-xp"><strong>${fmtNumber(season.xp)}</strong><span>season XP · best ${fmtNumber(season.bestXp)}</span></div>
        <div class="season-track progress"><span style="width:${season.tier.progress}%"></span></div>
        <div class="row-between tiny faint">
          <span>${season.next ? `${fmtNumber(season.tier.toNext)} XP to ${season.next.name}` : 'Top season tier'}</span>
          <a class="link" href="#/stats">Stats ${icon('arrow-right', { size: 11 })}</a>
        </div>
      </div>
    </section>

    ${newly.length ? `<div class="progress-banner">${icon('sparkles', { size: 16 })} <strong>${newly.length} new achievement${newly.length === 1 ? '' : 's'}</strong><span>${newly.map((item) => escapeHtml(item.title)).join(' · ')}</span></div>` : ''}

    <section class="progress-section">
      <div class="section-head">
        <div><h2>Your study plan</h2><p>Three useful steps, chosen from your real progress.</p></div>
        <span class="badge badge-outline">${escapeHtml(plan.label)}</span>
      </div>
      <div class="plan-grid">
        ${plan.items.map((item, index) => `<a class="plan-card ${index === 0 ? 'primary' : ''}" href="${item.href}">
          <span class="plan-step">${String(index + 1).padStart(2, '0')}</span>
          <span class="plan-icon">${icon(item.icon || 'target', { size: 19 })}</span>
          <span class="plan-copy">
            <small>${escapeHtml(item.label)}</small>
            <strong>${escapeHtml(item.title)}</strong>
            <span>${escapeHtml(item.text)}</span>
            <em>${escapeHtml(item.meta)}</em>
          </span>
          <span class="plan-cta">${escapeHtml(item.cta)} ${icon('arrow-right', { size: 13 })}</span>
        </a>`).join('')}
      </div>
    </section>

    <section class="progress-section quest-section">
      <div class="section-head">
        <div><h2>Quests</h2><p>Short goals that reward the habits behind a stronger game.</p></div>
        <span class="badge badge-gold">${quests.claimedXp} XP claimed this period</span>
      </div>
      <div class="quest-columns">
        <div class="quest-block">
          <div class="quest-block-head">
            <div><span class="eyebrow">${icon('calendar', { size: 12 })} Daily</span><strong>Today's three</strong></div>
            <span class="tiny faint">${escapeHtml(quests.resets.daily)}</span>
          </div>
          <div class="quest-list">${quests.daily.map((quest) => questMarkup(quest, 'daily')).join('')}</div>
          ${bonusMarkup(dailyCrown, 'daily')}
        </div>
        <div class="quest-block">
          <div class="quest-block-head">
            <div><span class="eyebrow">${icon('calendar', { size: 12 })} Weekly</span><strong>This week's three</strong></div>
            <span class="tiny faint">${escapeHtml(quests.resets.weekly)}</span>
          </div>
          <div class="quest-list">${quests.weekly.map((quest) => questMarkup(quest, 'weekly')).join('')}</div>
          ${bonusMarkup(weeklyChest, 'weekly')}
        </div>
      </div>
    </section>

    <section class="progress-section season-section">
      <div class="section-head">
        <div><h2>The season track</h2><p>Earn XP from games, drills, quests, lessons and the Journey. Tiers record your best month; cosmetic regalia unlocks from the requirements shown in the Armoury.</p></div>
        <span class="badge ${season.tier.id === 'sovereign' ? 'badge-gold' : 'badge-outline'}">${escapeHtml(season.tier.name)}</span>
      </div>
      <div class="season-track-list">
        ${seasonRewards(app).map((tier) => `<div class="season-step ${tier.reached ? 'reached' : ''} ${tier.current ? 'current' : ''}" style="--tier-color:${tier.color}">
          <span class="season-dot">${tier.reached ? icon('check', { size: 12 }) : ''}</span>
          <div><strong>${escapeHtml(tier.name)}</strong><small>${fmtNumber(tier.xp)} XP · ${escapeHtml(tier.reward)}</small></div>
        </div>`).join('')}
      </div>
      <div class="season-history">
        <span class="tiny faint">${icon('clock', { size: 12 })} Past seasons</span>
        ${season.history.length ? season.history.slice(0, 4).map((item) => `<span class="chip">${escapeHtml(item.name || item.id)} · ${fmtNumber(item.xp)} XP · ${escapeHtml(item.tier || '')}</span>`).join('') : '<span class="tiny faint">This is your first recorded season.</span>'}
      </div>
    </section>

    <section class="progress-section achievements-section">
      <div class="section-head">
        <div><h2>Achievement collection</h2><p>${unlockedCount} of ${achievements.length} unlocked. Each one is checked against saved progress.</p></div>
        <span class="badge badge-gold">${icon('trophy', { size: 12 })} ${unlockedCount} / ${achievements.length}</span>
      </div>
      <div class="achievement-filters" role="tablist" aria-label="Achievement categories">
        ${categories.map((category) => `<button type="button" class="lib-chip ${achievementFilter === category ? 'active' : ''}" data-filter="${escapeHtml(category)}" role="tab" aria-selected="${achievementFilter === category}">${category === 'all' ? 'All' : escapeHtml(category)}</button>`).join('')}
      </div>
      <div class="ach-grid progress-ach-grid">
        ${visibleAchievements.map((item) => achievementCard(item)).join('')}
      </div>
    </section>

    <section class="progress-section campaign-section">
      <div class="section-head">
        <div><h2>The campaign</h2><p>Seven bosses stand between the first gate and the crownless king.</p></div>
        <span class="badge badge-gold">${campaign.stars} stars</span>
      </div>
      <div class="campaign-card">
        <div class="campaign-progress">
          <div class="row-between"><span>${campaign.cleared} / ${campaign.total} encounters</span><strong>${campaign.bosses} / ${campaign.bossesTotal} bosses</strong></div>
          <div class="progress"><span style="width:${campaign.percent}%"></span></div>
          <div class="campaign-meta">
            <span>${icon('star', { size: 12 })} ${campaign.stars} / ${campaign.maxStars} stars</span>
            ${campaign.campaignComplete ? `<span class="badge badge-gold">${icon('crown', { size: 11 })} Vault Crown earned</span>` : `<span class="tiny faint">Clear the vault to earn the final crown.</span>`}
          </div>
        </div>
        <a class="btn btn-gold" href="#/journey">${icon('map', { size: 15 })} ${campaign.campaignComplete ? 'Enter the vault again' : 'Continue the Journey'}</a>
      </div>
    </section>

    <section class="progress-section records-section">
      <div class="section-head">
        <div><h2>Hall of records</h2><p>Your personal bests. This is a local board, not a global ranking.</p></div>
        <span class="badge badge-outline">${icon('chart', { size: 12 })} Local records</span>
      </div>
      <div class="record-grid">
        ${recordCard('Longest win streak', records.streak ? `${records.streak} games` : '—', 'Wins in a row', 'trophy')}
        ${recordCard('Best accuracy', records.accuracy !== null ? `${records.accuracy.toFixed(1)}%` : '—', 'Analysed games', 'target')}
        ${recordCard('Fastest win', records.fastest ? fmtDuration(records.fastest) : '—', 'Finished games', 'clock')}
        ${recordCard('Best season', records.season ? fmtNumber(records.season) : '—', 'XP in one month', 'sparkles')}
      </div>
    </section>

    <section class="card pad progress-local">
      <div>
        <h3>${icon('shield', { size: 15 })} Local-first by design</h3>
        <p class="small muted">Games, quests and season XP stay in this browser. Use Settings → Export backup to keep a portable save file. Online friends, cloud saves and global leaderboards need a hosted account service; this local build does not pretend to have one.</p>
      </div>
      <a class="btn btn-sm btn-outline" href="#/settings">${icon('settings', { size: 13 })} Open data settings</a>
    </section>
  `;

  bind();
}

function questMarkup(quest, scope) {
  return `<article class="quest-card ${quest.claimed ? 'claimed' : quest.done ? 'ready' : ''}">
    <div class="quest-head">
      <span class="quest-icon">${icon(quest.icon, { size: 17 })}</span>
      <div class="quest-copy"><strong>${escapeHtml(quest.title)}</strong><p>${escapeHtml(quest.description)}</p></div>
      <span class="quest-xp">+${quest.xp} XP</span>
    </div>
    <div class="quest-progress">
      <div class="progress thin"><span style="width:${quest.progress}%"></span></div>
      <span>${Math.min(quest.current, quest.target)} / ${quest.target}</span>
    </div>
    ${quest.claimed
      ? `<span class="quest-state claimed">${icon('check', { size: 12 })} Claimed</span>`
      : quest.done
        ? `<button type="button" class="btn btn-sm btn-gold btn-block" data-claim="${quest.id}" data-scope="${scope}">${icon('award', { size: 13 })} Claim ${quest.xp} XP</button>`
        : `<span class="quest-state">${icon('clock', { size: 12 })} In progress</span>`}
  </article>`;
}

function bonusMarkup(bonus, scope) {
  return `<div class="quest-bonus ${bonus.claimed ? 'claimed' : bonus.allDone ? 'ready' : ''}">
    <span class="quest-bonus-icon">${icon(scope === 'daily' ? 'crown' : 'trophy', { size: 16 })}</span>
    <div><strong>${escapeHtml(bonus.title)}</strong><small>${escapeHtml(bonus.description)} · +${bonus.xp} XP</small></div>
    ${bonus.claimed
      ? `<span class="badge badge-outline">${icon('check', { size: 10 })} Claimed</span>`
      : bonus.allDone
        ? `<button class="btn btn-sm btn-gold" type="button" data-bonus="${scope}">Claim +${bonus.xp} XP</button>`
        : `<span class="badge badge-outline">${icon('lock', { size: 10 })} Quest reward</span>`}
  </div>`;
}

function achievementCard(item) {
  return `<button type="button" class="ach-card ${item.unlocked ? 'unlocked' : 'locked'}" data-achievement-id="${item.id}" aria-label="${escapeHtml(item.title)} — ${item.unlocked ? 'unlocked' : `${item.progressPct}% complete`}">
    <span class="ach-icon">${icon(item.icon, { size: 20 })}${item.unlocked ? '' : `<span class="ach-lock">${icon('lock', { size: 10 })}</span>`}</span>
    <span class="ach-copy">
      <span class="ach-category">${escapeHtml(item.category)}</span>
      <strong>${escapeHtml(item.title)}</strong>
      <small>${escapeHtml(item.description)}</small>
      ${item.unlocked
        ? `<span class="ach-status">${icon('check', { size: 11 })} Unlocked ${item.unlockedAt ? fmtDate(item.unlockedAt) : ''}</span>`
        : `<span class="ach-progress"><span class="progress thin"><span style="width:${item.progressPct}%"></span></span><em>${item.progressPct}%</em></span>`}
    </span>
  </button>`;
}

function recordCard(label, value, sub, iconName) {
  return `<div class="record-card"><span class="record-icon">${icon(iconName, { size: 18 })}</span><span class="record-label">${escapeHtml(label)}</span><strong>${escapeHtml(value)}</strong><small>${escapeHtml(sub)}</small></div>`;
}

function bind() {
  if (!rootEl) return;
  rootEl.querySelector('[data-edit-profile]')?.addEventListener('click', () => openProfileEditor(appRef));
  rootEl.querySelectorAll('[data-filter]').forEach((button) => {
    button.addEventListener('click', () => {
      achievementFilter = button.dataset.filter;
      paint();
    });
  });
  rootEl.querySelectorAll('[data-claim]').forEach((button) => {
    button.addEventListener('click', () => {
      const result = claimQuest(appRef, button.dataset.claim, button.dataset.scope);
      if (!result.ok) {
        toast(result.message, 'info');
        return;
      }
      playSound('success');
      toast(`<strong>${escapeHtml(result.quest.title)}</strong><br>+${result.quest.xp} XP added.`, 'success', { timeout: 3600 });
      paint(evaluateAchievements(appRef));
    });
  });
  rootEl.querySelectorAll('[data-bonus]').forEach((button) => {
    button.addEventListener('click', () => {
      const result = claimBonus(appRef, button.dataset.bonus);
      if (!result.ok) {
        toast(result.message, 'info');
        return;
      }
      playSound('success');
      toast(`<strong>${escapeHtml(result.bonus.title)}</strong><br>+${result.bonus.xp} XP added.`, 'success', { timeout: 3800 });
      paint(evaluateAchievements(appRef));
    });
  });
  rootEl.querySelectorAll('[data-achievement-id]').forEach((button) => {
    button.addEventListener('click', () => {
      const item = achievementProgress(appRef).find((entry) => entry.id === button.dataset.achievementId);
      if (item) showAchievement(item);
    });
  });
}

function openProfileEditor(app) {
  if (!app) return;
  const set = app.settings.pieceSet;
  const progress = getProgression(app);
  const profile = app.state.profile;
  const titles = progress.availableTitles;
  const crests = [
    ['wK', 'White king'], ['wQ', 'White queen'], ['wN', 'White knight'], ['bK', 'Black king']
  ];
  const body = `<div class="profile-edit">
    <div class="field"><label class="label" for="profile-name">Name</label><input class="input" id="profile-name" maxlength="28" value="${escapeHtml(profile.name || 'Guest')}" autocomplete="nickname"></div>
    <div class="field"><span class="label">Crest</span><div class="crest-picker">${crests.map(([id, label]) => `<label><input type="radio" name="profile-crest" value="${id}" ${profile.crest === id ? 'checked' : ''}><span><img src="assets/pieces/${set}/${id}.svg" alt="">${label}</span></label>`).join('')}</div></div>
    <div class="field"><label class="label" for="profile-title">Title</label><select class="select" id="profile-title">${titles.map((title) => `<option value="${title.id}" ${profile.titleId === title.id ? 'selected' : ''}>${escapeHtml(title.name)}${title.campaign ? ' · campaign' : ` · level ${title.level}`}</option>`).join('')}</select><p class="tiny faint" style="margin-top:5px">Titles unlock with levels and the Vault campaign.</p></div>
  </div>`;
  openModal({
    title: 'Edit your profile',
    subtitle: 'Your name, crest and unlocked title are saved on this device.',
    body,
    actions: [
      { label: 'Cancel', variant: 'btn-ghost' },
      {
        label: 'Save profile',
        variant: 'btn-gold',
        icon: 'check',
        onClick: ({ modal }) => {
          const name = modal.querySelector('#profile-name')?.value?.trim() || '';
          if (name.length < 2) {
            toast('Use at least two characters for your name.', 'warn');
            return false;
          }
          setProfile(app, {
            name,
            titleId: modal.querySelector('#profile-title')?.value,
            crest: modal.querySelector('input[name="profile-crest"]:checked')?.value
          });
          modal.close();
          playSound('success');
          toast('Profile saved.', 'success');
          paint();
        }
      }
    ]
  });
}

function showAchievement(item) {
  openModal({
    title: item.title,
    subtitle: `${item.category} achievement`,
    body: `<div class="ach-modal">
      <span class="ach-modal-icon ${item.unlocked ? 'is-unlocked' : ''}">${icon(item.icon, { size: 28 })}</span>
      <p class="lead" style="font-size:13.5px">${escapeHtml(item.description)}</p>
      <div class="ach-modal-meter">
        <div class="meter-top"><span>${escapeHtml(item.metric.label || 'Progress')}</span><strong>${item.unlocked ? 'Complete' : `${Math.round(Math.min(item.metric.current, item.metric.target))} / ${Math.round(item.metric.target)}`}</strong></div>
        <div class="progress"><span style="width:${item.progressPct}%"></span></div>
      </div>
      <p class="tiny faint">${item.unlocked ? `Unlocked ${item.unlockedAt ? fmtDate(item.unlockedAt, true) : 'earlier'}.` : 'This milestone unlocks from saved progress. No purchase is needed.'}</p>
    </div>`,
    actions: [{ label: 'Close', variant: 'btn-outline' }]
  });
}

function getRecords(app) {
  const games = Array.isArray(app?.state?.games) ? [...app.state.games] : [];
  const dated = games.filter((game) => game?.date).sort((a, b) => new Date(a.date) - new Date(b.date));
  let streak = 0;
  let bestStreak = 0;
  for (const game of dated) {
    if (game.result === 'win') {
      streak += 1;
      bestStreak = Math.max(bestStreak, streak);
    } else if (game.result) {
      streak = 0;
    }
  }
  const bestAccuracy = games.reduce((best, game) => {
    if (!game.analysis) return best;
    const color = game.playerColor === 'b' ? 'b' : 'w';
    const value = game.analysis?.accuracyByColor?.[color] ?? game.analysis?.accuracy ?? game.accuracy;
    return Number.isFinite(value) ? Math.max(best, value) : best;
  }, 0);
  const fastest = games
    .filter((game) => game.result === 'win' && Number.isFinite(game.durationMs) && game.durationMs > 0)
    .reduce((best, game) => Math.min(best, game.durationMs), Infinity);
  const season = Math.max(
    Number(app?.state?.progress?.bestSeasonXp) || 0,
    Number(getProgression(app).season.bestXp) || 0
  );
  return {
    streak: bestStreak,
    accuracy: bestAccuracy > 0 ? bestAccuracy : null,
    fastest: Number.isFinite(fastest) ? fastest : null,
    season
  };
}
