// Every tuning number and colour in one place. The playfield is a fixed 1280x720 logical area;
// the renderer scales it to the window, so no rule below depends on the screen size.

export const FIELD = { width: 1280, height: 720 };

/** The simulation's fixed step, in seconds: 60 updates a second whatever the display's rate. */
export const STEP = 1 / 60;

/** Seconds on the clock for a whole game. */
export const GAME_SECONDS = 100;

/** How many target words a game runs through. */
export const WORDS_PER_GAME = 6;

/** Rhymes to catch before a target word is finished. */
export const RHYMES_TO_FINISH = 5;

export const SCORING = {
  /** Points for a new rhyme. */
  rhyme: 10,
  /** Extra points per step of the current streak (first rhyme of a streak: +0). */
  streakStep: 2,
  /** Bonus for finishing a word's rhyme family. */
  familyBonus: 50,
  /** Cost of skipping to a new word. */
  skipCost: 5,
  /** Cost of a wrong guess. */
  wrongCost: 5,
  /** Points per second left when every word is finished early. */
  timeBonusPerSecond: 1,
};

/** Wrong guesses on one word before a hint appears. */
export const HINT_AFTER_WRONG = 2;

/** The longest word the input box accepts. */
export const MAX_TYPED = 16;

/** How long, in seconds, a feedback message stays on screen. */
export const MESSAGE_SECONDS = 3;

/** Warm paper-and-ink palette: a rhyme book, not a neon arcade. */
export const PALETTE = {
  backdrop: '#efe6cf',
  paper: '#fbf6e9',
  panel: '#fffdf4',
  ink: '#2b2620',
  muted: '#7a6f5d',
  accent: '#c8432b',
  gold: '#b98a1d',
  green: '#2e7d5b',
  teal: '#2e6f7d',
  chip: '#f3e3b3',
  chipEdge: '#d9c27a',
  input: '#ffffff',
  inputEdge: '#b7a67e',
  timerBack: '#e2d5b4',
  timerFill: '#c8432b',
};

export const FONT = 'Georgia, "Times New Roman", serif';
export const FONT_UI = 'system-ui, -apple-system, "Segoe UI", sans-serif';

/** Where the best score is kept between visits (this browser only). */
export const BEST_KEY = 'rhyme-riot.best';
