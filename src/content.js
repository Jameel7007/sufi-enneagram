// Every claim here is traceable; see docs/sources.md.
// fa: the term as Ṭūsī's Persian ethics has it. tr: transliteration.

export const FACULTY = {
  9: { virtue: 'Wisdom', faculty: 'reason', seat: 'the brain' },
  3: { virtue: 'Courage', faculty: 'anger', seat: 'the heart' },
  6: { virtue: 'Temperance', faculty: 'desire', seat: 'the gut' },
};

export const POINTS = {
  1: { of: 9, sign: '+', name: 'Perplexity', fa: 'حیرت', tr: 'ḥayrat', state: 'Wisdom, too much',
    text: 'Reason overworked. Arguments pull for and against until the mind can no longer tell true from false.',
    cure: 'Begin from one certainty: a thing cannot be both true and false. Then learn the rules of inference, and the weak arguments give themselves away.' },
  2: { of: 3, sign: '−', name: 'Cowardice', fa: 'جبن', tr: 'jubn', state: 'Courage, too little',
    text: 'The power that should defend what matters stays quiet when it is needed.' },
  3: { of: 3, sign: '∗', name: 'Fear', fa: 'خوف', tr: 'khawf', state: 'Courage, missing',
    text: 'Not a small amount of courage but the same power turned bad. Ṭūsī gives most attention to the fear of death.' },
  4: { of: 3, sign: '+', name: 'Anger', fa: 'غضب', tr: 'ghaḍab', state: 'Courage, too much',
    text: 'The defending power out of hand. Following Miskawayh, Ṭūsī lists ten causes of it.' },
  5: { of: 6, sign: '−', name: 'Idleness', fa: 'بطالت', tr: 'baṭālat', state: 'Temperance, too little',
    text: 'Desire fallen so low that nothing is worth getting up for. Restraint is not the same as having no appetite for the good.' },
  6: { of: 6, sign: '∗', name: 'Grief and envy', fa: 'حزن و حسد', tr: 'ḥuzn, ḥasad', state: 'Temperance, missing',
    text: 'Desire turned against itself. Envy, for Ṭūsī, is wanting another person’s good fortune undone, without even wanting it for yourself.' },
  7: { of: 6, sign: '+', name: 'Excess of appetite', fa: 'افراط شهوت', tr: 'ifrāṭ-i shahwat', state: 'Temperance, too much',
    text: 'Desire with nothing to measure it. The wanting grows faster than anything can satisfy it.' },
  8: { of: 9, sign: '−', name: 'Simple ignorance', fa: 'جهل بسیط', tr: 'jahl-i basīṭ', state: 'Wisdom, too little',
    text: 'Not knowing, and knowing that you don’t. All learning starts here. It becomes an illness when a person is content to stay.' },
  9: { of: 9, sign: '∗', name: 'Compound ignorance', fa: 'جهل مرکب', tr: 'jahl-i murakkab', state: 'Wisdom, missing',
    text: 'Not knowing, and being sure that you do. Ṭūsī thought it almost incurable.',
    cure: 'Study mathematics. It may at least bring you back to simple ignorance.' },
};

export const VIRTUES = {
  9: { name: 'Wisdom', fa: 'حکمت', tr: 'ḥikmat', state: 'Reason in balance',
    text: 'The leaf that marked wisdom’s absence now rests where the lines from its excess and its deficiency cross.' },
  3: { name: 'Courage', fa: 'شجاعت', tr: 'shajāʿat', state: 'Anger in balance',
    text: 'The same power that was fear at the rim. Held between anger and cowardice, it protects.' },
  6: { name: 'Temperance', fa: 'عفت', tr: 'ʿiffat', state: 'Desire in balance',
    text: 'Desire is still here. It has a measure now, between excess of appetite and idleness.' },
};

export const JUSTICE = { name: 'Justice', fa: 'عدالت', tr: 'ʿadālat',
  closed: { state: 'The centre, closed',
    text: 'Justice has no place of its own on the circle. It appears when wisdom, courage and temperance are all in balance. Fold the three leaves in and the centre opens.' },
  open: { state: 'All three in balance',
    text: 'Bakhtiar numbers this point zero: the person emptied of self. She adds that others have to confirm it. You can’t declare yourself just.',
    more: 'Reason has done its work here. She borrows an image from Rūmī for what comes next: a lit candle carried into the noonday sun.' } };

export const INTRO = {
  text: 'Nine ways to lose your balance, and the way back. In Laleh Bakhtiar’s reading, the points around the rim are illnesses of the soul. The virtues lie further in.',
};

export const LABEL = (n) => n === 0
  ? 'Centre: Justice'
  : `Point ${n}: ${POINTS[n].name}. ${POINTS[n].state}`;
