/**
 * Pixel position of a character range inside a textarea, measured with a hidden
 * copy of the text. Estimating from line numbers is wrong for wrapped or long lines.
 */
export function matchPosition(el: HTMLTextAreaElement, start: number, end: number) {
  const style = getComputedStyle(el);
  const wrapped = style.whiteSpace === 'pre-wrap';
  const lineStart = el.value.slice(0, start).lastIndexOf('\n') + 1;
  const newline = el.value.indexOf('\n', end);

  const mirror = document.createElement('div');
  for (const p of ['font', 'letterSpacing', 'tabSize', 'whiteSpace', 'overflowWrap', 'wordBreak', 'padding', 'lineHeight', 'boxSizing'] as const) {
    mirror.style[p] = style[p];
  }
  Object.assign(mirror.style, { position: 'absolute', top: '0', left: '0', visibility: 'hidden', width: wrapped ? `${el.clientWidth}px` : 'max-content' });
  const match = document.createElement('span');
  match.textContent = el.value.slice(start, end);
  // unwrapped lines all have one height, so only the match's own line needs layout
  mirror.append(el.value.slice(wrapped ? 0 : lineStart, start), match, el.value.slice(end, newline === -1 ? undefined : newline));
  document.body.append(mirror);
  let above = 0;
  if (!wrapped) {
    // the browser rounds line-height; use the textarea's real pitch or the error adds up over many lines
    const lines = el.value.split('\n').length;
    const pitch = (el.scrollHeight - parseFloat(style.paddingTop) - parseFloat(style.paddingBottom)) / lines;
    above = (el.value.slice(0, lineStart).split('\n').length - 1) * pitch;
  }
  const position = {
    top: match.offsetTop + above,
    left: match.offsetLeft,
    width: match.offsetWidth,
  };
  mirror.remove();
  return position;
}
