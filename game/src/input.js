// Keyboard and pointer input. Letters type into the guess box, Enter sends the guess, Tab skips
// to a new word, Escape pauses; Space or Enter starts or restarts, and a click does the same on
// the title and game-over screens. One-shot presses are queued as bit flags and taken once by the
// loop, so a press between two frames is never lost and never counted twice. Clicks are handed
// back in canvas pixels, so the loop can test them against the buttons the renderer draws.

export const ACTION_CONFIRM = 1;
export const ACTION_PAUSE = 2;
export const ACTION_SUBMIT = 4;
export const ACTION_SKIP = 8;

// P and N are letters players type, so they cannot also be controls: pause is Escape and
// skipping a word is Tab, neither of which can appear in a rhyme.
const CONFIRM = new Set(['Space']);
const SUBMIT = new Set(['Enter']);
const PAUSE = new Set(['Escape']);
const SKIP = new Set(['Tab']);

export function createInput(target, maxTyped) {
  let typed = '';
  let actions = 0;
  let click = null;

  window.addEventListener('keydown', (event) => {
    if (CONFIRM.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM;
      event.preventDefault();
      return;
    }
    // Enter both starts the game (title / game over) and sends a guess (in play): the loop
    // decides which by the screen it is on.
    if (SUBMIT.has(event.code)) {
      if (!event.repeat) actions |= ACTION_CONFIRM | ACTION_SUBMIT;
      event.preventDefault();
      return;
    }
    if (PAUSE.has(event.code)) {
      if (!event.repeat) actions |= ACTION_PAUSE;
      event.preventDefault();
      return;
    }
    if (SKIP.has(event.code)) {
      if (!event.repeat) actions |= ACTION_SKIP;
      event.preventDefault();
      return;
    }
    if (event.code === 'Backspace') {
      typed = typed.slice(0, -1);
      event.preventDefault();
      return;
    }
    if (/^Key[A-Z]$/.test(event.code) && !event.ctrlKey && !event.metaKey && !event.altKey) {
      if (typed.length < maxTyped) typed += event.code.slice(3).toLowerCase();
      event.preventDefault();
    }
  });
  // A key released while the tab is hidden never sends keyup; typing needs no held keys, so
  // there is nothing to let go of here.
  target.addEventListener('pointerdown', (event) => {
    const rect = target.getBoundingClientRect();
    click = { x: event.clientX - rect.left, y: event.clientY - rect.top };
    actions |= ACTION_CONFIRM;
  });

  return {
    /** The guess as typed so far. */
    typed() {
      return typed;
    },
    /** Replace the typed guess (the world clears it after judging a guess). */
    setTyped(value) {
      typed = value;
    },
    /** The one-shot presses since the last call, as ACTION_* flags. */
    takeActions() {
      const taken = actions;
      actions = 0;
      return taken;
    },
    /** The latest click in canvas pixels, or null; cleared on read. */
    takeClick() {
      const taken = click;
      click = null;
      return taken;
    },
  };
}
