// Counsel's hands: clicking rack tiles or typing letters builds the word,
// Backspace takes a letter back, Enter pleads it, Esc clears the bench.
// Buttons for Play / Clear / Pass / Object are wired by main.js; this module
// owns the half-built word and which rack tiles it is using.

export function createInput(getRack, onChange) {
  const input = []; // letters of the word being built, in order
  const selected = []; // rack indices those letters came from

  function reset() {
    input.length = 0;
    selected.length = 0;
  }

  /** Append a letter, claiming the first free rack tile that bears it. */
  function typeLetter(letter) {
    const rack = getRack();
    for (let i = 0; i < rack.length; i += 1) {
      if (rack[i] === letter && !selected.includes(i)) {
        input.push(letter);
        selected.push(i);
        onChange();
        return true;
      }
    }
    return false;
  }

  /** Append the exact tile clicked. */
  function clickTile(index) {
    const rack = getRack();
    if (index < 0 || index >= rack.length || selected.includes(index)) return false;
    input.push(rack[index]);
    selected.push(index);
    onChange();
    return true;
  }

  function backspace() {
    if (input.length === 0) return false;
    input.pop();
    selected.pop();
    onChange();
    return true;
  }

  function clear() {
    if (input.length === 0) return false;
    reset();
    onChange();
    return true;
  }

  function word() {
    return input.join('');
  }

  /**
   * Handle a keydown. Returns 'play' when Enter asks to plead the word,
   * 'handled' for other consumed keys, or null to let the browser have it.
   */
  function handleKey(event) {
    if (event.metaKey || event.ctrlKey || event.altKey) return null;
    if (event.key === 'Enter') return 'play';
    if (event.key === 'Backspace') {
      backspace();
      return 'handled';
    }
    if (event.key === 'Escape') {
      clear();
      return 'handled';
    }
    if (/^[a-zA-Z]$/.test(event.key)) {
      typeLetter(event.key.toLowerCase());
      return 'handled';
    }
    return null;
  }

  return { input, selected, reset, typeLetter, clickTile, backspace, clear, word, handleKey };
}
