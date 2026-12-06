// Drawing only: the world's state and the current screen in, pixels out. The 1280x720 playfield
// is scaled to fit the window and centred, the margin filled with the backdrop colour. Warm
// paper colours, canvas text for the HUD and the panels, rounded cards and rhyme chips. Text
// that holds a number is rebuilt only when the number changes, so a frame allocates nothing.
import { FIELD, FONT, FONT_UI, GAME_SECONDS, PALETTE, RHYMES_TO_FINISH } from './config.js';

export const SCREEN_TITLE = 'title';
export const SCREEN_PLAY = 'play';
export const SCREEN_PAUSED = 'paused';
export const SCREEN_OVER = 'over';

/** The on-screen buttons, in field coordinates: the loop tests clicks against them. */
export const SEND_BUTTON = { x: 940, y: 336, width: 150, height: 64 };
export const NEXT_BUTTON = { x: 565, y: 440, width: 150, height: 44 };

const PANEL = { width: 780, line: 32 };
const CHIP = { height: 44, gap: 10, pad: 16 };
const INPUT_BOX = { x: 340, y: 336, width: 580, height: 64 };

function cachedLabel(prefix) {
  let value = -1;
  let text = '';
  return function label(next) {
    if (next !== value) {
      value = next;
      text = prefix + next;
    }
    return text;
  };
}

function formatTime(seconds) {
  const whole = Math.ceil(seconds);
  return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
}

export function createRenderer(canvas) {
  const context = canvas.getContext('2d');
  const view = { scale: 1, x: 0, y: 0 };
  const scoreLabel = cachedLabel('Score ');
  const streakLabel = cachedLabel('Streak ×');
  const finalLabel = cachedLabel('Score ');
  const bestLabel = cachedLabel('Best ');
  const roundLabel = cachedLabel('Word ');
  const caughtLabel = cachedLabel('Rhymes caught: ');
  const streakBestLabel = cachedLabel('Best streak: ×');

  function resize() {
    const ratio = window.devicePixelRatio || 1;
    const width = Math.round(window.innerWidth * ratio);
    const height = Math.round(window.innerHeight * ratio);
    canvas.width = width;
    canvas.height = height;
    view.scale = Math.min(width / FIELD.width, height / FIELD.height);
    view.x = (width - FIELD.width * view.scale) / 2;
    view.y = (height - FIELD.height * view.scale) / 2;
  }

  const fonts = new Map();
  function text(value, x, y, size, color, align, font = FONT_UI) {
    const key = `${size}|${font}`;
    if (!fonts.has(key)) fonts.set(key, `${size}px ${font}`);
    context.font = fonts.get(key);
    context.fillStyle = color;
    context.textAlign = align;
    context.textBaseline = 'alphabetic';
    context.fillText(value, x, y);
  }

  function roundRect(x, y, width, height, radius) {
    context.beginPath();
    context.moveTo(x + radius, y);
    context.lineTo(x + width - radius, y);
    context.arcTo(x + width, y, x + width, y + radius, radius);
    context.lineTo(x + width, y + height - radius);
    context.arcTo(x + width, y + height, x + width - radius, y + height, radius);
    context.lineTo(x + radius, y + height);
    context.arcTo(x, y + height, x, y + height - radius, radius);
    context.lineTo(x, y + radius);
    context.arcTo(x, y, x + radius, y, radius);
    context.closePath();
  }

  /** Dim the field behind a modal panel so the panel, not the playfield, is what reads. */
  function drawVeil() {
    context.fillStyle = 'rgba(43, 38, 32, 0.38)';
    context.fillRect(0, 0, FIELD.width, FIELD.height);
  }

  function drawPanel(title, lines, prompt, titleColor = PALETTE.ink) {
    const height = 150 + lines.length * PANEL.line + 70;
    const x = (FIELD.width - PANEL.width) / 2;
    const y = (FIELD.height - height) / 2;
    context.fillStyle = PALETTE.panel;
    roundRect(x, y, PANEL.width, height, 18);
    context.fill();
    context.strokeStyle = PALETTE.chipEdge;
    context.lineWidth = 2;
    context.stroke();
    text(title, FIELD.width / 2, y + 76, 52, titleColor, 'center', FONT);
    for (let index = 0; index < lines.length; index += 1) {
      text(lines[index], FIELD.width / 2, y + 132 + index * PANEL.line, 21, PALETTE.muted, 'center');
    }
    text(prompt, FIELD.width / 2, y + height - 34, 24, PALETTE.accent, 'center');
  }

  function drawHud(state) {
    text(scoreLabel(state.score), 32, 46, 30, PALETTE.ink, 'left');
    text(roundLabel(`${state.round + 1} of 6`), 32, 80, 20, PALETTE.muted, 'left');
    text(streakLabel(state.streak), FIELD.width - 32, 46, 30, PALETTE.ink, 'right');
    const barWidth = 260;
    const barX = (FIELD.width - barWidth) / 2;
    const barY = 22;
    context.fillStyle = PALETTE.timerBack;
    roundRect(barX, barY, barWidth, 22, 11);
    context.fill();
    const fraction = Math.max(0, state.timeLeft / GAME_SECONDS);
    context.fillStyle = state.timeLeft <= 15 ? PALETTE.accent : PALETTE.teal;
    if (fraction > 0) {
      roundRect(barX, barY, Math.max(22, barWidth * fraction), 22, 11);
      context.fill();
    }
    text(formatTime(state.timeLeft), FIELD.width / 2, 76, 24, state.timeLeft <= 15 ? PALETTE.accent : PALETTE.ink, 'center');
  }

  function drawTargetCard(state) {
    const card = { x: 290, y: 108, width: 700, height: 196 };
    context.fillStyle = PALETTE.paper;
    roundRect(card.x, card.y, card.width, card.height, 20);
    context.fill();
    context.strokeStyle = PALETTE.chipEdge;
    context.lineWidth = 2;
    context.stroke();
    text('TYPE A WORD THAT RHYMES WITH', FIELD.width / 2, card.y + 52, 22, PALETTE.muted, 'center');
    text(state.family.target.toUpperCase(), FIELD.width / 2, card.y + 150, 92, PALETTE.accent, 'center', FONT);
    const left = RHYMES_TO_FINISH - state.found.length;
    text(
      left > 0 ? `${left} more rhyme${left === 1 ? '' : 's'} to finish this word` : 'Word finished!',
      FIELD.width / 2,
      card.y + 182,
      20,
      PALETTE.gold,
      'center',
    );
  }

  function drawInputBox(state, now) {
    const box = INPUT_BOX;
    context.fillStyle = PALETTE.input;
    roundRect(box.x, box.y, box.width, box.height, 12);
    context.fill();
    context.strokeStyle = PALETTE.inputEdge;
    context.lineWidth = 2;
    context.stroke();
    const shown = state.typed.toUpperCase();
    if (shown.length > 0) {
      text(shown, box.x + 22, box.y + 44, 34, PALETTE.ink, 'left', FONT);
    } else {
      text('type a rhyme…', box.x + 22, box.y + 42, 26, PALETTE.muted, 'left');
    }
    // Blinking caret after the typed word; hidden while the box is empty, where the caret
    // would strike through the placeholder text.
    if (shown.length > 0 && Math.floor(now / 500) % 2 === 0) {
      const measureWidth = shown.length > 0 ? context.measureText(shown).width : 0;
      const caretX = box.x + 22 + measureWidth + 4;
      context.fillStyle = PALETTE.accent;
      context.fillRect(caretX, box.y + 14, 3, 36);
    }
    const send = SEND_BUTTON;
    context.fillStyle = PALETTE.accent;
    roundRect(send.x, send.y, send.width, send.height, 12);
    context.fill();
    text('SEND ↵', send.x + send.width / 2, send.y + 41, 24, '#fffdf4', 'center');
  }

  function drawNextButton() {
    const next = NEXT_BUTTON;
    context.fillStyle = PALETTE.chip;
    roundRect(next.x, next.y, next.width, next.height, 10);
    context.fill();
    context.strokeStyle = PALETTE.chipEdge;
    context.lineWidth = 2;
    context.stroke();
    text('Next word (Tab) −5', next.x + next.width / 2, next.y + 29, 19, PALETTE.ink, 'center');
  }

  function drawChips(state) {
    text('CAUGHT RHYMES', FIELD.width / 2, 540, 18, PALETTE.muted, 'center');
    if (state.found.length === 0) {
      text('— none yet —', FIELD.width / 2, 580, 22, PALETTE.muted, 'center', FONT);
      return;
    }
    context.font = `22px ${FONT}`;
    const widths = state.found.map((word) => context.measureText(word.toUpperCase()).width + CHIP.pad * 2);
    const total = widths.reduce((sum, width) => sum + width, 0) + CHIP.gap * (widths.length - 1);
    let x = (FIELD.width - total) / 2;
    for (let index = 0; index < state.found.length; index += 1) {
      context.fillStyle = PALETTE.chip;
      roundRect(x, 552, widths[index], CHIP.height, 10);
      context.fill();
      context.strokeStyle = PALETTE.chipEdge;
      context.lineWidth = 2;
      context.stroke();
      context.fillStyle = PALETTE.ink;
      context.textAlign = 'center';
      context.textBaseline = 'middle';
      context.fillText(state.found[index].toUpperCase(), x + widths[index] / 2, 552 + CHIP.height / 2 + 1);
      x += widths[index] + CHIP.gap;
    }
    context.textBaseline = 'alphabetic';
  }

  function drawFeedback(state) {
    if (state.message.length === 0) return;
    const color = state.messageKind === 'good' ? PALETTE.green : state.messageKind === 'bad' ? PALETTE.accent : PALETTE.muted;
    text(state.message, FIELD.width / 2, 648, 24, color, 'center');
  }

  function drawHint(state) {
    if (state.hint.length > 0) text(state.hint, FIELD.width / 2, 682, 20, PALETTE.teal, 'center');
    else text('Type letters · Enter to send · Tab next word · Esc pause', FIELD.width / 2, 682, 18, PALETTE.muted, 'center');
  }

  const TITLE_LINES = [
    'A word appears. Type any word that RHYMES with it.',
    'Each new rhyme scores 10, plus 2 for every step of your streak.',
    'Catch 5 rhymes to finish a word: +50 bonus.',
    'Wrong guess: −5 and your streak breaks. A rhyme you already',
    'caught scores nothing — and a rhyme for another word is still a miss.',
    '100 seconds, 6 words. Finish them all early for a time bonus.',
    'Type letters · Enter to send · Tab next word (−5) · Esc pause',
    '',
  ];
  const TITLE_DECOR = ['moon — soon — noon — spoon', 'night — light — bright — flight', 'rain — train — brain — plain'];
  const PAUSED_LINES = ['The clock is stopped. Your rhymes are safe.'];
  const OVER_LINES = ['', '', '', ''];

  /** Paint one frame: the field, then the HUD or a panel for the screen the game is on. */
  function draw(state, screen, best, now = 0) {
    context.setTransform(1, 0, 0, 1, 0, 0);
    context.fillStyle = PALETTE.backdrop;
    context.fillRect(0, 0, canvas.width, canvas.height);
    context.setTransform(view.scale, 0, 0, view.scale, view.x, view.y);
    if (screen === SCREEN_TITLE) {
      for (let index = 0; index < TITLE_DECOR.length; index += 1) {
        text(TITLE_DECOR[index], FIELD.width / 2, 40 + index * 26, 20, '#dccfae', 'center', FONT);
      }
      TITLE_LINES[7] = best > 0 ? `Best score: ${best}` : 'No best score yet — set one!';
      drawPanel('RHYME RIOT', TITLE_LINES, 'Press Space or click to start');
      text('A rhyming word race — the twist is the rhyme, not the spelling.', FIELD.width / 2, FIELD.height - 34, 20, PALETTE.muted, 'center', FONT);
      return;
    }
    drawHud(state);
    drawTargetCard(state);
    drawInputBox(state, now);
    drawNextButton();
    drawChips(state);
    drawFeedback(state);
    drawHint(state);
    if (screen === SCREEN_PAUSED) {
      drawVeil();
      drawPanel('Paused', PAUSED_LINES, 'Press Esc to resume');
    } else if (screen === SCREEN_OVER) {
      drawVeil();
      OVER_LINES[0] = finalLabel(state.score);
      OVER_LINES[1] = caughtLabel(state.rhymesCaught);
      OVER_LINES[2] = streakBestLabel(state.bestStreak);
      OVER_LINES[3] = state.finishedAll
        ? `All 6 words finished! Time bonus +${state.timeBonus}.`
        : `Best ${best} — can you beat it?`;
      drawPanel(state.finishedAll ? 'Rhyme Riot!' : "Time's up!", OVER_LINES, 'Press Space or click to play again', state.finishedAll ? PALETTE.green : PALETTE.accent);
    }
  }

  /** Convert CSS pixels on the canvas to playfield coordinates, for click tests. */
  function toField(cssX, cssY) {
    const ratio = window.devicePixelRatio || 1;
    return { x: (cssX * ratio - view.x) / view.scale, y: (cssY * ratio - view.y) / view.scale };
  }

  resize();
  window.addEventListener('resize', resize);
  return { draw, toField };
}
