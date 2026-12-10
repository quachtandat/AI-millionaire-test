const OPTION_LABELS = ['A', 'B', 'C', 'D'];

/**
 * Shuffle a copied API options object without changing original answer keys.
 * The returned letter is presentation-only; originalLetter is the API key.
 */
function shuffleOptions(options, random = Math.random) {
  const entries = Object.entries(options || {}).filter(([, value]) => value != null && value !== '');
  for (let index = entries.length - 1; index > 0; index -= 1) {
    const randomIndex = Math.floor(random() * (index + 1));
    [entries[index], entries[randomIndex]] = [entries[randomIndex], entries[index]];
  }
  return entries.map(([originalLetter, text], index) => ({
    letter: OPTION_LABELS[index],
    originalLetter,
    text,
  }));
}

module.exports = { shuffleOptions };
