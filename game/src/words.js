// The rhyme book: every target word and the words that rhyme with it. Each family is one
// round's target plus the rhymes that count. The words are ordinary English; a guess counts
// only when it is in the current family's list, so a rhyme for another word is still a miss.

export const FAMILIES = [
  { target: 'moon', rhymes: ['soon', 'spoon', 'noon', 'tune', 'croon', 'balloon', 'lagoon', 'dune', 'prune', 'rune', 'swoon', 'june', 'cocoon'] },
  { target: 'night', rhymes: ['light', 'bright', 'flight', 'right', 'sight', 'kite', 'white', 'might', 'tight', 'delight', 'height', 'bite', 'write', 'quite'] },
  { target: 'day', rhymes: ['play', 'stay', 'way', 'gray', 'hay', 'may', 'say', 'bay', 'clay', 'spray', 'tray', 'sway', 'today'] },
  { target: 'cat', rhymes: ['hat', 'bat', 'mat', 'rat', 'sat', 'flat', 'chat', 'pat', 'fat', 'splat', 'brat', 'that'] },
  { target: 'star', rhymes: ['far', 'car', 'bar', 'jar', 'tar', 'scar', 'guitar', 'afar', 'bazaar', 'par'] },
  { target: 'rain', rhymes: ['train', 'brain', 'plain', 'chain', 'gain', 'main', 'pain', 'lane', 'vain', 'stain', 'again'] },
  { target: 'bee', rhymes: ['see', 'tree', 'free', 'knee', 'sea', 'key', 'me', 'three', 'tea', 'flea', 'glee', 'pea'] },
  { target: 'fire', rhymes: ['higher', 'wire', 'tire', 'liar', 'dire', 'choir', 'prior', 'flyer', 'buyer', 'sire'] },
  { target: 'heart', rhymes: ['art', 'part', 'start', 'smart', 'chart', 'dart', 'apart', 'cart', 'tart', 'restart'] },
  { target: 'book', rhymes: ['look', 'cook', 'took', 'hook', 'shook', 'brook', 'nook', 'crook'] },
  { target: 'song', rhymes: ['long', 'wrong', 'strong', 'belong', 'throng', 'along', 'gong'] },
  { target: 'blue', rhymes: ['true', 'glue', 'shoe', 'flew', 'through', 'crew', 'new', 'drew', 'few', 'stew', 'chew'] },
  { target: 'fish', rhymes: ['dish', 'wish', 'swish', 'squish'] },
  { target: 'dream', rhymes: ['cream', 'steam', 'team', 'gleam', 'beam', 'stream', 'scream', 'seem', 'theme', 'scheme'] },
  { target: 'game', rhymes: ['name', 'fame', 'tame', 'same', 'flame', 'blame', 'frame', 'came', 'shame', 'claim'] },
  { target: 'cloud', rhymes: ['loud', 'proud', 'crowd', 'allowed', 'shroud'] },
  { target: 'king', rhymes: ['ring', 'sing', 'wing', 'thing', 'spring', 'bring', 'swing', 'sting', 'fling'] },
  { target: 'ball', rhymes: ['call', 'fall', 'tall', 'wall', 'small', 'hall', 'mall', 'crawl', 'stall'] },
  { target: 'snow', rhymes: ['know', 'low', 'grow', 'blow', 'show', 'slow', 'toe', 'go', 'flow', 'glow', 'throw'] },
  { target: 'sun', rhymes: ['fun', 'run', 'bun', 'done', 'one', 'spun', 'stun', 'gun', 'won'] },
  { target: 'bear', rhymes: ['hair', 'chair', 'fair', 'care', 'share', 'rare', 'square', 'stare', 'there', 'where'] },
  { target: 'cake', rhymes: ['lake', 'make', 'take', 'shake', 'fake', 'bake', 'snake', 'awake', 'break'] },
  { target: 'time', rhymes: ['rhyme', 'climb', 'chime', 'dime', 'lime', 'prime', 'crime', 'mime'] },
  { target: 'rose', rhymes: ['nose', 'goes', 'chose', 'close', 'prose', 'those', 'suppose'] },
];

/** Every word the book knows, target or rhyme: used to tell "a rhyme, but not for this word" apart from "not in the book". */
export const KNOWN_WORDS = new Set();
for (const family of FAMILIES) {
  KNOWN_WORDS.add(family.target);
  for (const rhyme of family.rhymes) KNOWN_WORDS.add(rhyme);
}

/** A shuffled copy of the family indexes, so each game meets the words in a new order. */
export function shuffledFamilyOrder(random) {
  const order = FAMILIES.map((family, index) => index);
  for (let index = order.length - 1; index > 0; index -= 1) {
    const other = Math.floor(random() * (index + 1));
    [order[index], order[other]] = [order[other], order[index]];
  }
  return order;
}
