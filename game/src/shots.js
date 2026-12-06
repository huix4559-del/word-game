// The screenshot scenes behind ?shot=start|play|end. Each one plays the real rules forward from
// a fresh world, so the frame is what a short game really looks like and the same seed always
// gives the same frame. The play scene catches three rhymes for the first word and leaves a
// fourth typed but unsent, so the input box, the rhyme chips and the feedback all show at once.
// The end scene plays on, catching rhymes and skipping words, until the clock runs out or the
// last word is finished.
import { STEP } from './config.js';
import { EVENT_OVER } from './world.js';
import { SCREEN_OVER, SCREEN_PLAY, SCREEN_TITLE } from './render.js';

const PLAY_SECONDS = 20;
const SKIP_EVERY_SECONDS = 12;
const RHYMES_BEFORE_SKIP = 4;
const END_LIMIT_SECONDS = 600;

/** Catch a few rhymes for the current word, leaving the next one typed but unsent. */
function playScene(world) {
  world.reset();
  for (let index = 0; index < PLAY_SECONDS / STEP; index += 1) world.step(STEP);
  const rest = world.uncaughtRhymes();
  for (let index = 0; index < 3 && index < rest.length; index += 1) world.submit(rest[index]);
  const next = world.uncaughtRhymes()[0];
  if (next !== undefined) world.state.typed = next;
  return { screen: SCREEN_PLAY, best: world.state.score };
}

function endScene(world) {
  world.reset();
  let sinceSkip = 0;
  for (let index = 0; index < END_LIMIT_SECONDS / STEP; index += 1) {
    if (world.state.over) break;
    const rest = world.uncaughtRhymes();
    if (world.state.found.length < RHYMES_BEFORE_SKIP && rest.length > 0) world.submit(rest[0]);
    if (world.step(STEP) & EVENT_OVER) break;
    sinceSkip += STEP;
    if (sinceSkip >= SKIP_EVERY_SECONDS && !world.state.over) {
      world.skip();
      sinceSkip = 0;
    }
  }
  return { screen: SCREEN_OVER, best: world.state.score };
}

/**
 * Set `world` to the named scene (start, play or end; any other name is start) and return the
 * screen to draw over it and the best score to show.
 */
export function stageShot(name, world) {
  if (name === 'play') return playScene(world);
  if (name === 'end') return endScene(world);
  world.reset();
  return { screen: SCREEN_TITLE, best: 0 };
}
