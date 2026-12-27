/**
 * The file of docs-index/ that has a word: by its first letter, 0 for digits, _ for all else.
 * @param {string} word In lower case.
 */
export const wordFile = (word) => `${/^[a-z]/.test(word) ? word[0] : /^[0-9]/.test(word) ? '0' : '_'}.txt`;
