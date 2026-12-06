// The game's rules and state, with no drawing and no browser in it: the clock, the word order,
// the rhymes caught so far, the score and streak, and what each guess earns or costs. submit()
// and skip() return what happened as bit flags, so the caller can react without the world
// knowing about screens or sound. Nothing here allocates after createWorld returns.
import { GAME_SECONDS, HINT_AFTER_WRONG, MESSAGE_SECONDS, RHYMES_TO_FINISH, SCORING, WORDS_PER_GAME } from './config.js';
import { FAMILIES, KNOWN_WORDS, shuffledFamilyOrder } from './words.js';

export const EVENT_CORRECT = 1;
export const EVENT_WRONG = 2;
export const EVENT_DUPLICATE = 4;
export const EVENT_UNKNOWN = 8;
export const EVENT_SELF = 16;
export const EVENT_COMPLETE = 32;
export const EVENT_SKIP = 64;
export const EVENT_OVER = 128;

export const MESSAGE_KIND = { good: 'good', bad: 'bad', note: 'note' };

function clean(word) {
  return word.toLowerCase().replace(/[^a-z]/g, '');
}

export function createWorld(random) {
  const state = {
    score: 0,
    streak: 0,
    bestStreak: 0,
    timeLeft: GAME_SECONDS,
    round: 0,
    order: [],
    family: null,
    found: [],
    typed: '',
    wrongOnWord: 0,
    hint: '',
    message: '',
    messageKind: MESSAGE_KIND.note,
    messageTime: 0,
    rhymesCaught: 0,
    wordsFinished: 0,
    over: false,
    finishedAll: false,
    timeBonus: 0,
  };

  function currentFamily() {
    return FAMILIES[state.order[state.round]];
  }

  function setMessage(text, kind) {
    state.message = text;
    state.messageKind = kind;
    state.messageTime = MESSAGE_SECONDS;
  }

  function uncaughtRhymes() {
    return state.family.rhymes.filter((rhyme) => !state.found.includes(rhyme));
  }

  function updateHint() {
    if (state.wrongOnWord < HINT_AFTER_WRONG) {
      state.hint = '';
      return;
    }
    const rest = uncaughtRhymes();
    if (rest.length === 0) {
      state.hint = '';
      return;
    }
    const word = rest[0];
    state.hint = `Hint: ${word[0].toUpperCase()}${'_ '.repeat(word.length - 1).trim()}`;
  }

  function startRound() {
    state.family = currentFamily();
    state.found = [];
    state.wrongOnWord = 0;
    state.typed = '';
    state.hint = '';
  }

  function reset() {
    state.score = 0;
    state.streak = 0;
    state.bestStreak = 0;
    state.timeLeft = GAME_SECONDS;
    state.round = 0;
    state.order = shuffledFamilyOrder(random).slice(0, WORDS_PER_GAME);
    state.rhymesCaught = 0;
    state.wordsFinished = 0;
    state.over = false;
    state.finishedAll = false;
    state.timeBonus = 0;
    state.message = '';
    state.messageKind = MESSAGE_KIND.note;
    state.messageTime = 0;
    startRound();
  }

  function finishGame(allDone) {
    state.over = true;
    state.finishedAll = allDone;
    if (allDone) {
      state.timeBonus = Math.ceil(state.timeLeft) * SCORING.timeBonusPerSecond;
      state.score += state.timeBonus;
    }
  }

  function nextRound() {
    if (state.round + 1 >= WORDS_PER_GAME) {
      finishGame(true);
      return;
    }
    state.round += 1;
    startRound();
  }

  /**
   * Judge one typed guess. A new rhyme scores and grows the streak; finishing a word's family
   * pays the bonus and moves on. A repeat, the target itself, a rhyme for another word and an
   * unknown word each get their own message, and only a real miss costs points and the streak.
   */
  function submit(raw) {
    if (state.over) return 0;
    const word = clean(raw);
    state.typed = '';
    if (word.length === 0) return 0;
    const target = state.family.target;
    if (word === target) {
      state.streak = 0;
      setMessage(`That's the word itself — rhyme it, don't repeat it!`, MESSAGE_KIND.note);
      return EVENT_SELF;
    }
    if (state.found.includes(word)) {
      setMessage(`You already caught ${word.toUpperCase()} — find another rhyme!`, MESSAGE_KIND.note);
      return EVENT_DUPLICATE;
    }
    if (state.family.rhymes.includes(word)) {
      state.found.push(word);
      state.rhymesCaught += 1;
      state.streak += 1;
      if (state.streak > state.bestStreak) state.bestStreak = state.streak;
      const points = SCORING.rhyme + SCORING.streakStep * (state.streak - 1);
      state.score += points;
      let events = EVENT_CORRECT;
      if (state.found.length >= RHYMES_TO_FINISH) {
        state.score += SCORING.familyBonus;
        state.wordsFinished += 1;
        setMessage(
          `${word.toUpperCase()} rhymes with ${target.toUpperCase()}! +${points} — family complete, +${SCORING.familyBonus}!`,
          MESSAGE_KIND.good,
        );
        events |= EVENT_COMPLETE;
        nextRound();
      } else {
        const left = RHYMES_TO_FINISH - state.found.length;
        setMessage(
          `${word.toUpperCase()} rhymes with ${target.toUpperCase()}! +${points} — ${left} more to finish this word.`,
          MESSAGE_KIND.good,
        );
      }
      updateHint();
      return events;
    }
    state.streak = 0;
    state.wrongOnWord += 1;
    state.score = Math.max(0, state.score - SCORING.wrongCost);
    updateHint();
    if (KNOWN_WORDS.has(word)) {
      setMessage(`${word.toUpperCase()} rhymes — but not with ${target.toUpperCase()}. −${SCORING.wrongCost}`, MESSAGE_KIND.bad);
    } else {
      setMessage(`No rhyme in the book for ${word.toUpperCase()}. −${SCORING.wrongCost}`, MESSAGE_KIND.bad);
    }
    return EVENT_WRONG;
  }

  /** Move to the next word early: costs points and the streak, and never ends the game. */
  function skip() {
    if (state.over) return 0;
    state.score = Math.max(0, state.score - SCORING.skipCost);
    state.streak = 0;
    setMessage(`Skipped ${state.family.target.toUpperCase()} — −${SCORING.skipCost}`, MESSAGE_KIND.note);
    nextRound();
    return EVENT_SKIP;
  }

  /** One fixed step: the clock runs down and the feedback message fades. */
  function step(dt) {
    if (state.over) return 0;
    state.timeLeft = Math.max(0, state.timeLeft - dt);
    if (state.messageTime > 0) {
      state.messageTime -= dt;
      if (state.messageTime <= 0) state.message = '';
    }
    if (state.timeLeft <= 0) {
      finishGame(false);
      return EVENT_OVER;
    }
    return 0;
  }

  reset();
  return { state, reset, submit, skip, step, uncaughtRhymes };
}
