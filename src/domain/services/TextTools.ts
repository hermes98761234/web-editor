/**
 * Domain Service: TextTools
 * Stateless text transformations, modelled on the Sublime Text Edit menu.
 */

export type TextSelection = { value: string; start: number; end: number };
export type TextContext = { fileName: string; tabWidth: number };
export type TextTool = (s: TextSelection, ctx: TextContext) => TextSelection;

/** Bounds of the full lines touched by the selection (without the final newline). */
function lineBounds({ value, start, end }: TextSelection): [number, number] {
  const from = value.slice(0, start).lastIndexOf('\n') + 1;
  // a selection ending at column 0 does not include that line
  const last = end > start && value[end - 1] === '\n' ? end - 1 : end;
  const to = value.indexOf('\n', last);
  return [from, to === -1 ? value.length : to];
}

function splice(value: string, from: number, to: number, text: string, start = from, end = from + text.length): TextSelection {
  return { value: value.slice(0, from) + text + value.slice(to), start, end };
}

/** Rewrite the selected lines. A caret stays a caret, moving with its line. */
function onLines(edit: (lines: string[], ctx: TextContext) => string[]): TextTool {
  return (s, ctx) => {
    const [from, to] = lineBounds(s);
    const old = s.value.slice(from, to);
    const text = edit(old.split('\n'), ctx).join('\n');
    if (s.start !== s.end) return splice(s.value, from, to, text);
    const caret = Math.max(from, Math.min(from + text.length, s.start + text.length - old.length));
    return splice(s.value, from, to, text, caret, caret);
  };
}

/** Like onLines, but works on the whole document when nothing is selected. */
function onSelectedOrAll(edit: (lines: string[]) => string[]): TextTool {
  return (s, ctx) => {
    if (s.start !== s.end) return onLines(edit)(s, ctx);
    // a trailing newline ends the last line, it is not an empty line to sort
    const tail = s.value.endsWith('\n') ? '\n' : '';
    const text = edit(s.value.slice(0, s.value.length - tail.length).split('\n')).join('\n') + tail;
    return { value: text, start: 0, end: 0 };
  };
}

/** Transform the selection, or the word at the caret. */
function onSelectionOrWord(edit: (text: string) => string): TextTool {
  return ({ value, start, end }) => {
    let [from, to] = [start, end];
    if (from === to) {
      from -= value.slice(0, from).match(/[\p{L}\p{N}_']*$/u)![0].length;
      to += value.slice(to).match(/^[\p{L}\p{N}_']*/u)![0].length;
    }
    const text = edit(value.slice(from, to));
    return start === end ? splice(value, from, to, text, start, start) : splice(value, from, to, text);
  };
}

function swapLines(direction: -1 | 1): TextTool {
  return (s) => {
    const [from, to] = lineBounds(s);
    if (direction < 0 ? from === 0 : to === s.value.length) return s;
    const block = s.value.slice(from, to);
    if (direction < 0) {
      const above = s.value.slice(0, from - 1).lastIndexOf('\n') + 1;
      const shift = from - above;
      return splice(s.value, above, to, `${block}\n${s.value.slice(above, from - 1)}`, s.start - shift, s.end - shift);
    }
    const next = s.value.indexOf('\n', to + 1);
    const belowEnd = next === -1 ? s.value.length : next;
    const below = s.value.slice(to + 1, belowEnd);
    const shift = below.length + 1;
    return splice(s.value, from, belowEnd, `${below}\n${block}`, s.start + shift, s.end + shift);
  };
}

function commentMarks(fileName: string): [string, string] {
  const ext = fileName.split('.').pop()?.toLowerCase() ?? '';
  if (['py', 'sh', 'rb', 'yml', 'yaml', 'toml', 'conf', 'ini'].includes(ext)) return ['#', ''];
  if (['sql', 'lua', 'hs'].includes(ext)) return ['--', ''];
  if (['html', 'xml', 'md', 'svg'].includes(ext)) return ['<!--', '-->'];
  if (ext === 'css') return ['/*', '*/'];
  return ['//', ''];
}

const toggleComment = onLines((lines, { fileName }) => {
  const [open, close] = commentMarks(fileName);
  const filled = lines.filter((l) => l.trim());
  const commented = filled.length > 0 && filled.every((l) => l.trimStart().startsWith(open));
  return lines.map((line) => {
    if (!line.trim()) return line;
    const indent = line.match(/^\s*/)![0];
    let body = line.slice(indent.length);
    if (!commented) return `${indent}${open} ${body}${close && ` ${close}`}`;
    body = body.slice(open.length).replace(/^ /, '');
    if (close && body.endsWith(close)) body = body.slice(0, -close.length).replace(/ $/, '');
    return indent + body;
  });
});

function wrapLine(line: string, width: number): string[] {
  const indent = line.match(/^\s*/)![0];
  const out: string[] = [];
  let current = '';
  for (const word of line.trim().split(/\s+/)) {
    if (current && indent.length + current.length + 1 + word.length > width) {
      out.push(indent + current);
      current = word;
    } else current = current ? `${current} ${word}` : word;
  }
  out.push(current ? indent + current : '');
  return out;
}

const shuffle = (lines: string[]) => {
  for (let i = lines.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [lines[i], lines[j]] = [lines[j], lines[i]];
  }
  return lines;
};

export const TextTools = {
  indent: onLines((lines) => lines.map((l) => (l ? `\t${l}` : l))),
  outdent: onLines((lines, { tabWidth }) => lines.map((l) => l.replace(new RegExp(`^(\\t| {1,${tabWidth}})`), ''))),
  swapLineUp: swapLines(-1),
  swapLineDown: swapLines(1),
  duplicate: (s: TextSelection) => {
    if (s.start !== s.end) {
      const text = s.value.slice(s.start, s.end);
      return splice(s.value, s.end, s.end, text);
    }
    const [from, to] = lineBounds(s);
    const copy = `\n${s.value.slice(from, to)}`;
    return splice(s.value, to, to, copy, s.start + copy.length, s.start + copy.length);
  },
  deleteLine: (s: TextSelection) => {
    let [from, to] = lineBounds(s);
    if (to < s.value.length) to += 1;
    else if (from > 0) from -= 1;
    return splice(s.value, from, to, '');
  },
  joinLines: (s: TextSelection) => {
    let [from, to] = lineBounds(s);
    if (!s.value.slice(from, to).includes('\n') && to < s.value.length) {
      const next = s.value.indexOf('\n', to + 1);
      to = next === -1 ? s.value.length : next;
    }
    const text = s.value.slice(from, to).replace(/[ \t]*\n[ \t]*/g, ' ');
    return splice(s.value, from, to, text, from + text.length);
  },
  toggleComment,
  insertLineBefore: (s: TextSelection) => {
    const [from] = lineBounds(s);
    const indent = s.value.slice(from).match(/^[ \t]*/)![0];
    return splice(s.value, from, from, `${indent}\n`, from + indent.length, from + indent.length);
  },
  insertLineAfter: (s: TextSelection) => {
    const [from, to] = lineBounds(s);
    const indent = s.value.slice(from).match(/^[ \t]*/)![0];
    return splice(s.value, to, to, `\n${indent}`, to + 1 + indent.length);
  },
  deleteToLineStart: (s: TextSelection) => splice(s.value, lineBounds(s)[0], s.end, ''),
  deleteToLineEnd: (s: TextSelection) => splice(s.value, s.start, lineBounds(s)[1], ''),
  transpose: (s: TextSelection) => {
    // swap the two characters around the caret
    const i = Math.min(s.start, s.value.length - 1);
    if (s.start !== s.end || i < 1) return s;
    return splice(s.value, i - 1, i + 1, s.value[i] + s.value[i - 1], i + 1, i + 1);
  },
  titleCase: onSelectionOrWord((t) => t.toLowerCase().replace(/(?<![\p{L}\p{N}'])\p{L}/gu, (c) => c.toUpperCase())),
  upperCase: onSelectionOrWord((t) => t.toUpperCase()),
  lowerCase: onSelectionOrWord((t) => t.toLowerCase()),
  swapCase: onSelectionOrWord((t) => Array.from(t, (c) => (c === c.toUpperCase() ? c.toLowerCase() : c.toUpperCase())).join('')),
  // ponytail: fixed 80-column wrap; add a preference if another width is needed
  wrapAt80: onSelectedOrAll((lines) => lines.flatMap((l) => (l.length > 80 ? wrapLine(l, 80) : [l]))),
  sortLines: onSelectedOrAll((lines) => lines.sort((a, b) => a.localeCompare(b, undefined, { sensitivity: 'base' }))),
  sortLinesCaseSensitive: onSelectedOrAll((lines) => lines.sort()),
  reverseLines: onSelectedOrAll((lines) => lines.reverse()),
  uniqueLines: onSelectedOrAll((lines) => [...new Set(lines)]),
  shuffleLines: onSelectedOrAll(shuffle),
} satisfies Record<string, TextTool>;

export type TextToolName = keyof typeof TextTools;
