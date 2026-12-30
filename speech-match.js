/* Тыба: exact matching of browser speech-recognition transcripts.
 *
 * This is not acoustic or phoneme scoring. Browser ASR returns text, not a
 * reliable measurement of the learner's articulation, stress or vowels.
 * Keep the Arabic consonants, hamza seats and word boundaries distinct.
 * Never report success just because the recognizer returned some text.
 *
 * Sources: King Salman Global Academy for Arabic Language, consulted answer
 * on the name of ز: https://almustashar.ksaa.gov.sa/bank/8091
 * (زاي and زاء are attested, زين is not approved for this literary course).
 * The lesson's canonical names are from the checked TYBA_DATA curriculum.
 */
(function (root) {
  'use strict';

  const VOWEL_MARKS = /[\u064B-\u0652\u0670]/gu; // tanwin, short vowels, shadda, sukun, dagger alif
  const DISPLAY_MARKS = /[\u061C\u0640\u200C-\u200F\u202A-\u202E\u2066-\u2069\uFEFF]/gu;

  function normalize(transcript) {
    if (typeof transcript !== 'string') return '';
    return transcript.normalize('NFKC')
      .replace(VOWEL_MARKS, '')
      .replace(DISPLAY_MARKS, '')
      .replace(/\p{P}+/gu, ' ') // punctuation never joins separated words
      .replace(/[\s\u200B]+/gu, ' ')
      .trim()
      .normalize('NFC');
  }

  function lookup(target) {
    const id = typeof target === 'string' ? target : target?.id;
    const data = root.TYBA_DATA;
    if (!data || typeof id !== 'string') return null;
    const kind = id[0] === 'a' ? 'letter' : id[0] === 'w' ? 'word' : id[0] === 'p' ? 'phrase' : '';
    const group = { letter: data.letters, word: data.words, phrase: data.phrases }[kind];
    const item = Array.isArray(group) && group.find(x => x.id === id);
    return item ? { item, kind } : null;
  }

  function allowedFor(item, kind) {
    // A letter-name exercise must recognize the name, not merely its glyph.
    // Use the curriculum's canonical text and a short explicit whitelist.
    // Do not apply global fuzzy matching, sound-like substitutions or
    // broad hamza/alif/ya/ta-marbuta folding.
    const choices = [normalize(kind === 'letter' ? item.arName : item.ar)];
    if (item.id === 'a01') choices.push('الف'); // common transcription without initial hamza; only here
    if (item.id === 'a11') choices.push('زاء'); // attested alternative name, not the colloquial زين
    return choices;
  }

  function compare(target, transcript) {
    const normalized = normalize(transcript);
    const found = lookup(target);
    if (!found) return { status: 'mismatch', matched: false, normalized, reason: 'unknown-target' };
    if (!normalized) return { status: 'empty', matched: false, normalized, reason: 'no-transcript' };
    const { item, kind } = found;
    if (allowedFor(item, kind).includes(normalized)) {
      return { status: 'match', matched: true, normalized };
    }
    if (kind === 'letter' && (normalized === normalize(item.ar) || item.id === 'a01' && normalized === 'أ')) {
      return { status: 'mismatch', matched: false, normalized, reason: 'symbol-only' };
    }
    return { status: 'mismatch', matched: false, normalized, reason: 'different-text' };
  }

  // An N-best hypothesis is not an independently spoken alternative. The top
  // candidate alone determines correctness; lower candidates only communicate
  // uncertainty, and cannot override another recognized curriculum target.
  function compareAlternatives(target, primary, alternatives = []) {
    const result = compare(target, primary);
    if (result.matched || result.status === 'empty') return result;
    const found = lookup(target);
    if (!found) return result;
    const group = ({ letter: root.TYBA_DATA.letters, word: root.TYBA_DATA.words, phrase: root.TYBA_DATA.phrases })[found.kind];
    const anotherKnown = group.some(item => item.id !== found.item.id && (compare(item, primary).matched || found.kind === 'letter' && compare(item, primary).reason === 'symbol-only'));
    if (!anotherKnown && Array.isArray(alternatives) && alternatives.slice(1, 3).some(a => compare(target, a?.text).matched)) {
      return { ...result, reason: 'ambiguous' };
    }
    return result;
  }

  root.TYBA_SPEECH = Object.freeze({ normalize, compare, compareAlternatives });
})(typeof window !== 'undefined' ? window : globalThis);
