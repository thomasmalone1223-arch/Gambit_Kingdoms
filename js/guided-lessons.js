// Interactive lessons on a real board. The student must find the move;
// the app checks it, plays the reply and explains why it works.
import { Chess } from '../vendor/chess.js';
import { ChessBoard } from './board.js';
import { icon } from './icons.js';
import { escapeHtml } from './utils.js';
import { openModal, toast } from './ui.js';
import { playSound } from './sound.js';
import { evaluateAchievements } from './achievements.js';

export const GUIDED_LESSONS = [
  {
    id: 'opening-principles',
    title: 'Open with a plan',
    category: 'Opening principles',
    level: 'Beginner',
    icon: 'compass',
    blurb: 'Claim the centre, develop a knight and put the bishop on a useful diagonal.',
    intro: 'You are White. Play the three moves that start almost every strong game: a central pawn, a developing knight and an active bishop.',
    fen: 'rnbqkbnr/pppppppp/8/8/8/8/PPPPPPPP/RNBQKBNR w KQkq - 0 1',
    steps: [
      { expect: 'e4', reply: 'e5', prompt: 'Claim the centre.', why: 'e4 takes space in the centre and opens the queen and bishop. Black answers with e5.' },
      { expect: 'Nf3', reply: 'Nc6', prompt: 'Develop a knight and attack e5.', why: 'Nf3 develops a piece and puts pressure on e5. Black defends with Nc6.' },
      { expect: 'Bc4', reply: 'Bc5', prompt: 'Put the bishop on its best diagonal.', why: 'Bc4 aims at f7, the weakest square near the black king. Black mirrors with Bc5.' }
    ]
  },
  {
    id: 'back-rank-mate',
    title: 'The back rank is a cage',
    category: 'Checkmate',
    level: 'Beginner',
    icon: 'crown',
    blurb: 'The king is trapped by its own pawns. Find the mate in one.',
    intro: 'Black has castled, but the pawns on f7, g7 and h7 have sealed the back rank. You are White. Find the move that ends the game.',
    fen: '6k1/5ppp/8/8/8/8/5PPP/4R1K1 w - - 0 1',
    steps: [
      { expect: 'Re8#', prompt: 'Deliver checkmate in one.', why: 'Re8 is mate. The black king cannot leave the back rank because its own pawns block f7, g7 and h7, and the rook covers every escape square.' }
    ]
  },
  {
    id: 'knight-fork',
    title: 'The knight fork',
    category: 'Tactics',
    level: 'Intermediate',
    icon: 'target',
    blurb: 'One jump attacks the king and a rook. The fork wins material.',
    intro: 'Your knight on d5 has a jumping square that attacks two important pieces at once. Find the check that wins the rook.',
    fen: 'r3k2r/pp2pppp/2n5/3N4/8/8/PPP2PPP/R3K2R w KQkq - 0 1',
    steps: [
      { expect: 'Nc7+', reply: 'Kd7', prompt: 'Fork the king and the rook.', why: 'Nc7+ attacks the king on e8 and the rook on a8. Black must answer the check, so the rook is lost.' },
      { expect: 'Nxa8', prompt: 'Take the rook.', why: 'Nxa8 removes the rook. This is a fork: one move created two threats, and Black could only answer one.' }
    ]
  },
  {
    id: 'castle-safety',
    title: 'Bring the king to safety',
    category: 'King safety',
    level: 'Beginner',
    icon: 'shield',
    blurb: 'Your centre is stable and your pieces can develop. Castle.',
    intro: 'The centre is open and both sides have developed. You are White. Use the one move that protects the king and connects the rooks.',
    fen: 'r1bqk2r/pppp1ppp/2n2n2/2b1p3/2B1P3/2N2N2/PPPP1PPP/R1BQK2R w KQkq - 4 4',
    steps: [
      { expect: 'O-O', reply: 'd6', prompt: 'Castle on the king side.', why: 'O-O puts the king behind three pawns and connects the rooks. Black takes space with d6.' }
    ]
  },
  {
    id: 'promote-the-pawn',
    title: 'A pawn becomes a queen',
    category: 'Endgames',
    level: 'Beginner',
    icon: 'award',
    blurb: 'The last pawn is one square from promotion. Turn it into a queen.',
    intro: 'You are White. The pawn on e7 is one step from the last rank. Choose the strongest piece when it promotes.',
    fen: '8/4P3/8/8/8/8/8/4K2k w - - 0 1',
    steps: [
      { expect: 'e8=Q', prompt: 'Promote the pawn to a queen.', why: 'e8=Q creates a queen. A queen controls lines, diagonals and ranks at once. Underpromotion to a rook or bishop is legal here, but the queen is the move that wins the exercise.' }
    ]
  }
];

export const GUIDED_BY_ID = Object.fromEntries(GUIDED_LESSONS.map((lesson) => [lesson.id, lesson]));

export function guidedCompleted(app, id) {
  return Boolean(app?.state?.study?.guided?.[id]?.completedAt);
}

export function validateGuidedLessons() {
  const errors = [];
  for (const lesson of GUIDED_LESSONS) {
    try {
      const game = new Chess(lesson.fen);
      for (const step of lesson.steps) {
        const expected = game.moves({ verbose: true }).find((move) => move.san === step.expect);
        if (!expected) {
          errors.push(`${lesson.id}: expected move ${step.expect} is not legal`);
          break;
        }
        game.move({ from: expected.from, to: expected.to, promotion: expected.promotion });
        if (step.reply) {
          const reply = game.moves({ verbose: true }).find((move) => move.san === step.reply);
          if (!reply) {
            errors.push(`${lesson.id}: reply ${step.reply} is not legal`);
            break;
          }
          game.move({ from: reply.from, to: reply.to, promotion: reply.promotion });
        }
      }
    } catch (error) {
      errors.push(`${lesson.id}: ${error.message}`);
    }
  }
  return errors;
}

export function openGuidedLesson(app, lessonId) {
  const lesson = GUIDED_BY_ID[lessonId];
  if (!lesson || !app) return;
  let board = null;
  let game = null;
  let stepIndex = 0;
  let done = false;
  let waiting = false;
  let closed = false;
  let timers = [];

  const body = `<div class="guided-modal">
    <div class="guided-board-card"><div class="guided-board-host" id="guided-board"></div></div>
    <div class="guided-panel">
      <div class="guided-progress" id="guided-progress">${lesson.steps.map(() => '<span></span>').join('')}</div>
      <span class="eyebrow">${icon('graduation-cap', { size: 12 })} Guided lesson</span>
      <h3 class="guided-prompt" id="guided-prompt"></h3>
      <p class="guided-copy" id="guided-copy"></p>
      <div class="guided-feedback" id="guided-feedback"></div>
      <div class="guided-actions">
        <button class="btn btn-sm btn-outline" type="button" id="guided-hint">${icon('bulb', { size: 13 })} Hint</button>
        <button class="btn btn-sm btn-ghost" type="button" id="guided-restart">${icon('rotate-ccw', { size: 13 })} Restart</button>
      </div>
    </div>
  </div>`;

  const modal = openModal({
    title: lesson.title,
    subtitle: `${lesson.category} · ${lesson.level}`,
    body,
    wide: true,
    actions: [{ label: 'Close lesson', variant: 'btn-outline' }],
    onMount: (modalEl) => {
      const host = modalEl.querySelector('#guided-board');
      const promptEl = modalEl.querySelector('#guided-prompt');
      const copyEl = modalEl.querySelector('#guided-copy');
      const feedbackEl = modalEl.querySelector('#guided-feedback');
      const hintBtn = modalEl.querySelector('#guided-hint');
      const restartBtn = modalEl.querySelector('#guided-restart');
      const progressEl = modalEl.querySelector('#guided-progress');

      board = new ChessBoard(host, {
        theme: app.settings.boardTheme,
        pieceSet: app.settings.pieceSet,
        showCoords: app.settings.showCoords,
        animation: app.settings.animation,
        orientation: 'white',
        interactive: true,
        movesFor: (square) => {
          if (done || waiting || !game || game.turn() !== 'w' || closed) return [];
          return game.moves({ square, verbose: true });
        },
        onMove: ({ from, to, promotion }) => handleMove({ from, to, promotion })
      });

      const say = (text, kind = '') => {
        if (!feedbackEl) return;
        feedbackEl.textContent = text;
        feedbackEl.className = `guided-feedback ${kind}`;
      };

      const renderStep = ({ clearFeedback = false } = {}) => {
        if (done) return;
        const step = lesson.steps[stepIndex];
        if (promptEl) promptEl.textContent = step?.prompt || '';
        if (copyEl) copyEl.textContent = stepIndex === 0 ? lesson.intro : 'Keep the plan going. The last idea is in the feedback below.';
        progressEl?.querySelectorAll('span').forEach((node, index) => node.classList.toggle('done', index < stepIndex));
        if (clearFeedback) say('');
        board?.setArrows([]);
      };

      const finish = () => {
        done = true;
        waiting = false;
        if (copyEl) copyEl.style.display = 'none';
        if (promptEl) promptEl.textContent = 'Lesson complete';
        feedbackEl?.classList.add('good');
        if (feedbackEl) feedbackEl.innerHTML = 'All the moves are yours. The idea is now part of your game.';
        progressEl?.querySelectorAll('span').forEach((node) => node.classList.add('done'));
        if (hintBtn) hintBtn.hidden = true;
        if (!app.state.study.guided) app.state.study.guided = {};
        const current = app.state.study.guided[lesson.id];
        const first = !current?.completedAt;
        const now = new Date().toISOString();
        app.state.study.guided[lesson.id] = {
          completedAt: current?.completedAt || now,
          lastAt: now
        };
        if (first) {
          app.touchActivity('guided');
          app.save({ immediate: true });
          evaluateAchievements(app);
          playSound('success');
          toast(`<strong>${escapeHtml(lesson.title)}</strong><br>Guided lesson complete. +25 XP.`, 'success', { timeout: 4200 });
        } else {
          app.save({ immediate: true });
          playSound('click');
          toast('Lesson reviewed. The idea is yours.', 'success', { timeout: 3000 });
        }
      };

      const applyPosition = (animate = true) => {
        if (!board || !game) return;
        const last = game.history({ verbose: true }).slice(-1)[0];
        board.setPosition(game.fen(), {
          lastMove: last ? { from: last.from, to: last.to } : null,
          checkSquare: game.isCheck() ? findKing(game) : null,
          animate
        });
      };

      const schedule = (fn, delay) => {
        const timer = setTimeout(() => {
          if (!closed) fn();
        }, delay);
        timers.push(timer);
      };

      const handleMove = ({ from, to, promotion }) => {
        if (!game || done || waiting) return;
        const step = lesson.steps[stepIndex];
        let move = null;
        try { move = game.move({ from, to, promotion }); } catch { move = null; }
        if (!move) {
          applyPosition(false);
          return;
        }
        if (move.san !== step.expect) {
          game.undo();
          applyPosition(false);
          playSound('error');
          say(`That is legal, but this lesson is looking for a stronger idea. ${step.hint || 'Look for the move that meets the prompt.'}`, 'bad');
          return;
        }

        playSound(move.san?.includes('#') ? 'check' : 'move');
        applyPosition(true);
        say(step.why, 'good');
        stepIndex += 1;
        progressEl?.querySelectorAll('span').forEach((node, index) => node.classList.toggle('done', index < stepIndex));

        if (stepIndex >= lesson.steps.length) {
          schedule(finish, 450);
          return;
        }

        if (step.reply) {
          waiting = true;
          const reply = game.moves({ verbose: true }).find((item) => item.san === step.reply);
          if (!reply) {
            waiting = false;
            finish();
            return;
          }
          schedule(() => {
            game.move({ from: reply.from, to: reply.to, promotion: reply.promotion });
            waiting = false;
            applyPosition(true);
            renderStep();
          }, 620);
        } else {
          schedule(() => renderStep(), 500);
        }
      };

      hintBtn?.addEventListener('click', () => {
        if (!game || done) return;
        const step = lesson.steps[stepIndex];
        const expected = game.moves({ verbose: true }).find((move) => move.san === step.expect);
        if (!expected) return;
        board?.setArrows([{ from: expected.from, to: expected.to, color: 'gold' }]);
        say(step.hint || `Look at the ${expected.from} square. A piece there can make a stronger move.`, '');
      });

      const reset = () => {
        timers.forEach((timer) => clearTimeout(timer));
        timers = [];
        game = new Chess(lesson.fen);
        stepIndex = 0;
        done = false;
        waiting = false;
        if (copyEl) copyEl.style.display = '';
        if (hintBtn) hintBtn.hidden = false;
        board?.setInteractive(true);
        applyPosition(false);
        renderStep({ clearFeedback: true });
        say('The board is reset. Try the lesson from the start.', '');
      };

      restartBtn?.addEventListener('click', reset);
      game = new Chess(lesson.fen);
      applyPosition(false);
      renderStep();
    },
    onClose: () => {
      closed = true;
      timers.forEach((timer) => clearTimeout(timer));
      timers = [];
      board?.destroy();
      board = null;
      game = null;
      void modal;
    }
  });
}

function findKing(game) {
  const color = game.turn();
  for (const row of game.board()) {
    for (const piece of row) {
      if (piece?.type === 'k' && piece.color === color) return piece.square;
    }
  }
  return null;
}
