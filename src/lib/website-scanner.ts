export type ScanIssue = {
  severity: 'issue' | 'warning';
  title: string;
  detail: string;
};

export type WebsiteScanResult = {
  score: number;
  htmlBytes: number;
  scriptCount: number;
  stylesheetCount: number;
  inlineScriptBytes: number;
  inlineStyleBytes: number;
  imageCount: number;
  missingAltCount: number;
  renderBlockingCount: number;
  issues: ScanIssue[];
};

const textEncoder = new TextEncoder();

function bytesOf(value: string) {
  return textEncoder.encode(value).byteLength;
}

export function analyzeHtml(html: string, pageUrl?: string): WebsiteScanResult {
  const parsed = new DOMParser().parseFromString(html, 'text/html');
  const scripts = Array.from(parsed.querySelectorAll('script'));
  const externalScripts = scripts.filter((script) => script.hasAttribute('src'));
  const renderBlockingCount = externalScripts.filter((script) => {
    const type = (script.getAttribute('type') ?? '').trim().toLowerCase();
    return !script.hasAttribute('defer') && !script.hasAttribute('async') && type !== 'module';
  }).length;
  const stylesheets = parsed.querySelectorAll('link[rel~="stylesheet" i]').length;
  const inlineScriptBytes = scripts
    .filter((script) => !script.hasAttribute('src'))
    .reduce((total, script) => total + bytesOf(script.textContent ?? ''), 0);
  const inlineStyleBytes = Array.from(parsed.querySelectorAll('style'))
    .reduce((total, style) => total + bytesOf(style.textContent ?? ''), 0);
  const images = Array.from(parsed.querySelectorAll('img'));
  const missingAltCount = images.filter((image) => !image.hasAttribute('alt')).length;
  const htmlBytes = bytesOf(html);
  const issues: ScanIssue[] = [];

  if (pageUrl) {
    try {
      if (new URL(pageUrl).protocol !== 'https:') {
        issues.push({ severity: 'issue', title: 'Page is not using HTTPS', detail: 'Use HTTPS to encrypt traffic between the page and its visitors.' });
      }
    } catch {
      issues.push({ severity: 'warning', title: 'Page protocol could not be verified', detail: 'The source URL was not available as a valid HTTP or HTTPS address.' });
    }
  }
  if (!parsed.querySelector('meta[name="viewport" i]')) {
    issues.push({ severity: 'issue', title: 'Viewport meta tag is missing', detail: 'Add a responsive viewport declaration for mobile browsers.' });
  }
  if (!parsed.querySelector('title')?.textContent?.trim()) {
    issues.push({ severity: 'issue', title: 'Page title is missing', detail: 'Add a descriptive title element for browser tabs and search results.' });
  }
  if (!parsed.querySelector('meta[name="description" i]')?.getAttribute('content')?.trim()) {
    issues.push({ severity: 'issue', title: 'Meta description is missing', detail: 'Add a concise page summary to improve search result context.' });
  }
  if (missingAltCount > 0) {
    issues.push({
      severity: 'warning',
      title: `${missingAltCount} image${missingAltCount === 1 ? '' : 's'} missing an alt attribute`,
      detail: 'Add useful alternative text, or use alt="" when an image is purely decorative.',
    });
  }
  if (renderBlockingCount > 0) {
    issues.push({
      severity: 'warning',
      title: `${renderBlockingCount} render-blocking script${renderBlockingCount === 1 ? '' : 's'} detected`,
      detail: 'Consider defer, async, or type="module" where script execution order allows.',
    });
  }
  if (stylesheets > 3) {
    issues.push({ severity: 'warning', title: `${stylesheets} external stylesheets detected`, detail: 'Review whether stylesheets can be consolidated or loaded only where needed.' });
  }
  if (inlineScriptBytes > 50 * 1024) {
    issues.push({ severity: 'warning', title: 'Large inline JavaScript payload', detail: 'Move substantial scripts into cacheable files and load only what the page needs.' });
  }
  if (inlineStyleBytes > 50 * 1024) {
    issues.push({ severity: 'warning', title: 'Large inline CSS payload', detail: 'Move substantial styles into cacheable stylesheets where practical.' });
  }
  if (htmlBytes > 250 * 1024) {
    issues.push({ severity: 'warning', title: 'Large HTML payload', detail: 'Review repeated markup and defer content that is not needed for the initial view.' });
  }

  const scorePenalty = renderBlockingCount * 8
    + Math.max(0, stylesheets - 2) * 5
    + Math.max(0, Math.ceil(htmlBytes / (100 * 1024)) - 1) * 8
    + Math.max(0, Math.ceil(inlineScriptBytes / (25 * 1024)) - 1) * 6
    + Math.max(0, Math.ceil(inlineStyleBytes / (25 * 1024)) - 1) * 4;

  return {
    score: Math.max(0, Math.min(100, 100 - scorePenalty)),
    htmlBytes,
    scriptCount: scripts.length,
    stylesheetCount: stylesheets,
    inlineScriptBytes,
    inlineStyleBytes,
    imageCount: images.length,
    missingAltCount,
    renderBlockingCount,
    issues,
  };
}

export function minifyCss(source: string) {
  const output: string[] = [];
  const functionStack: string[] = [];
  let pendingSpace = false;
  let quote = '';
  let index = 0;

  const previousFunctionName = () => {
    let start = output.length;
    while (start > 0 && /\s/.test(output[start - 1])) start -= 1;
    const end = start;
    while (start > 0 && /[\w-]/.test(output[start - 1])) start -= 1;
    return output.slice(start, end).join('').toLowerCase();
  };
  const calcFunctions = new Set(['calc', 'min', 'max', 'clamp', 'round', 'mod', 'rem', 'hypot']);

  while (index < source.length) {
    const character = source[index];
    const next = source[index + 1];

    if (quote) {
      output.push(character);
      if (character === '\\' && index + 1 < source.length) {
        output.push(source[index + 1]);
        index += 2;
        continue;
      }
      if (character === quote) quote = '';
      index += 1;
      continue;
    }

    if (character === '"' || character === "'") {
      pendingSpace = false;
      quote = character;
      output.push(character);
      index += 1;
      continue;
    }

    if (character === '/' && next === '*') {
      const commentEnd = source.indexOf('*/', index + 2);
      index = commentEnd === -1 ? source.length : commentEnd + 2;
      pendingSpace = true;
      continue;
    }

    if (/\s/.test(character)) {
      pendingSpace = true;
      index += 1;
      continue;
    }

    if (character === ';') {
      let lookahead = index + 1;
      while (lookahead < source.length) {
        if (/\s/.test(source[lookahead])) {
          lookahead += 1;
          continue;
        }
        if (source[lookahead] === '/' && source[lookahead + 1] === '*') {
          const commentEnd = source.indexOf('*/', lookahead + 2);
          if (commentEnd === -1) break;
          lookahead = commentEnd + 2;
          continue;
        }
        break;
      }
      if (source[lookahead] === '}') {
        index += 1;
        continue;
      }
    }

    const previous = output.at(-1) ?? '';
    const inCalculation = functionStack.some((functionName) => calcFunctions.has(functionName));
    const punctuation = '{}:;,>~+';
    const preserveCalculationSpacing = inCalculation && (character === '+' || previous === '+');
    if (
      pendingSpace
      && output.length > 0
      && (preserveCalculationSpacing || (!punctuation.includes(character) && !punctuation.includes(previous)))
    ) {
      output.push(' ');
    }
    pendingSpace = false;

    if (character === '(') {
      functionStack.push(previousFunctionName());
    } else if (character === ')') {
      functionStack.pop();
    }

    output.push(character);
    index += 1;
  }

  return output.join('').trim();
}

function isIdentifierCharacter(character: string | undefined) {
  return character !== undefined && /[$_\p{ID_Continue}\u200c\u200d]/u.test(character);
}

function isIdentifierStart(character: string | undefined) {
  return character !== undefined && /[$_\p{ID_Start}]/u.test(character);
}

function readQuotedEnd(source: string, start: number, quote: string) {
  let index = start + 1;
  while (index < source.length) {
    if (source[index] === '\\') {
      index += 2;
      continue;
    }
    if (source[index] === quote) return index + 1;
    index += 1;
  }
  return source.length;
}

function readRegexEnd(source: string, start: number) {
  let inCharacterClass = false;
  let index = start + 1;
  while (index < source.length) {
    const character = source[index];
    if (character === '\\') {
      index += 2;
      continue;
    }
    if (character === '\n' || character === '\r') return null;
    if (character === '[') inCharacterClass = true;
    else if (character === ']') inCharacterClass = false;
    else if (character === '/' && !inCharacterClass) {
      index += 1;
      while (isIdentifierCharacter(source[index])) index += 1;
      return index;
    }
    index += 1;
  }
  return null;
}

const regexPrefixKeywords = new Set([
  'await', 'case', 'delete', 'do', 'else', 'in', 'instanceof', 'new', 'of', 'return',
  'throw', 'typeof', 'void', 'yield',
]);
const controlParenKeywords = new Set(['catch', 'for', 'if', 'switch', 'while', 'with']);

function readTemplateExpressionEnd(source: string, start: number): number {
  let depth = 1;
  let index = start;
  let canStartRegex = true;
  let previousToken = '';
  const parenStack: boolean[] = [];

  while (index < source.length) {
    const character = source[index];
    if (/\s/.test(character)) {
      index += 1;
      continue;
    }
    if (character === "'" || character === '"') {
      index = readQuotedEnd(source, index, character);
      canStartRegex = false;
      previousToken = 'literal';
      continue;
    }
    if (character === '`') {
      index = readTemplateEnd(source, index);
      canStartRegex = false;
      previousToken = 'literal';
      continue;
    }
    if (character === '/' && source[index + 1] === '/') {
      index += 2;
      while (index < source.length && source[index] !== '\n' && source[index] !== '\r') index += 1;
      continue;
    }
    if (character === '/' && source[index + 1] === '*') {
      const end = source.indexOf('*/', index + 2);
      index = end === -1 ? source.length : end + 2;
      continue;
    }
    if (character === '/' && canStartRegex) {
      const regexEnd = readRegexEnd(source, index);
      if (regexEnd !== null) {
        index = regexEnd;
        canStartRegex = false;
        previousToken = 'literal';
        continue;
      }
    }
    if (isIdentifierStart(character)) {
      const startIndex = index;
      index += 1;
      while (isIdentifierCharacter(source[index])) index += 1;
      previousToken = source.slice(startIndex, index);
      canStartRegex = regexPrefixKeywords.has(previousToken);
      continue;
    }
    if (character === '{') {
      depth += 1;
      canStartRegex = true;
      previousToken = character;
      index += 1;
      continue;
    }
    if (character === '}') {
      depth -= 1;
      index += 1;
      if (depth === 0) return index;
      canStartRegex = false;
      previousToken = character;
      continue;
    }
    if (character === '(') {
      parenStack.push(controlParenKeywords.has(previousToken));
      canStartRegex = true;
    } else if (character === ')') {
      canStartRegex = parenStack.pop() ?? false;
    } else {
      canStartRegex = ![']', '.', '?.', '++', '--'].includes(character);
    }
    previousToken = character;
    index += 1;
  }
  return source.length;
}

function readTemplateEnd(source: string, start: number): number {
  let index = start + 1;
  while (index < source.length) {
    if (source[index] === '\\') {
      index += 2;
      continue;
    }
    if (source[index] === '`') return index + 1;
    if (source[index] === '$' && source[index + 1] === '{') {
      index = readTemplateExpressionEnd(source, index + 2);
      continue;
    }
    index += 1;
  }
  return source.length;
}

function readNumberEnd(source: string, start: number) {
  const match = source.slice(start).match(/^(?:0[xX][\da-fA-F_]+n?|0[bB][01_]+n?|0[oO][0-7_]+n?|(?:\d[\d_]*\.?[\d_]*|\.\d[\d_]*)(?:[eE][+-]?[\d_]+)?n?)/);
  return match ? start + match[0].length : start + 1;
}

const punctuators = [
  '>>>=', '===', '!==', '**=', '>>>', '<<=', '>>=', '&&=', '||=', '??=', '...',
  '=>', '==', '!=', '<=', '>=', '++', '--', '&&', '||', '??', '?.', '**',
  '<<', '>>', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=',
];
const mergeablePairs = new Set([
  '++', '--', '//', '/*', '=>', '==', '!=', '<=', '>=', '&&', '||', '??', '?.',
  '**', '<<', '>>', '+=', '-=', '*=', '/=', '%=', '&=', '|=', '^=',
]);

function needsJavaScriptSeparator(previous: string, current: string) {
  const previousLast = previous.at(-1) ?? '';
  const currentFirst = current[0] ?? '';
  if (isIdentifierCharacter(previousLast) && isIdentifierCharacter(currentFirst)) return true;
  if (/\d/.test(previousLast) && (currentFirst === '.' || isIdentifierCharacter(currentFirst))) return true;
  return mergeablePairs.has(previousLast + currentFirst);
}

export function minifyJavaScript(source: string) {
  const output: string[] = [];
  const parenStack: boolean[] = [];
  const operators = [...punctuators].sort((left, right) => right.length - left.length);
  let previousToken = '';
  let pendingSpace = false;
  let pendingLineBreak = false;
  let canStartRegex = true;
  let index = 0;

  const appendToken = (token: string) => {
    if (output.length > 0) {
      if (pendingLineBreak) {
        if (!output.at(-1)?.endsWith('\n')) output.push('\n');
      } else if (pendingSpace && needsJavaScriptSeparator(previousToken, token)) {
        output.push(' ');
      }
    }
    output.push(token);
    pendingSpace = false;
    pendingLineBreak = false;
    previousToken = token;
  };

  while (index < source.length) {
    const character = source[index];
    const next = source[index + 1];

    if (/\s/.test(character)) {
      if (character === '\n' || character === '\r') pendingLineBreak = true;
      else pendingSpace = true;
      index += 1;
      continue;
    }
    if (character === '/' && next === '/') {
      index += 2;
      while (index < source.length && source[index] !== '\n' && source[index] !== '\r') index += 1;
      pendingSpace = true;
      continue;
    }
    if (character === '/' && next === '*') {
      const commentEnd = source.indexOf('*/', index + 2);
      const end = commentEnd === -1 ? source.length : commentEnd + 2;
      const comment = source.slice(index, end);
      pendingLineBreak ||= /[\r\n]/.test(comment);
      pendingSpace ||= !pendingLineBreak;
      index = end;
      continue;
    }
    if (character === "'" || character === '"') {
      const end = readQuotedEnd(source, index, character);
      appendToken(source.slice(index, end));
      canStartRegex = false;
      index = end;
      continue;
    }
    if (character === '`') {
      const end = readTemplateEnd(source, index);
      appendToken(source.slice(index, end));
      canStartRegex = false;
      index = end;
      continue;
    }
    if (character === '/' && canStartRegex) {
      const end = readRegexEnd(source, index);
      if (end !== null) {
        appendToken(source.slice(index, end));
        canStartRegex = false;
        index = end;
        continue;
      }
    }
    if (isIdentifierStart(character)) {
      const start = index;
      index += 1;
      while (isIdentifierCharacter(source[index])) index += 1;
      const token = source.slice(start, index);
      appendToken(token);
      canStartRegex = regexPrefixKeywords.has(token);
      continue;
    }
    if (/\d/.test(character) || (character === '.' && /\d/.test(next ?? ''))) {
      const end = readNumberEnd(source, index);
      const token = source.slice(index, end);
      appendToken(token);
      canStartRegex = false;
      index = end;
      continue;
    }

    const punctuator = operators.find((operator) => source.startsWith(operator, index));
    const token = punctuator ?? character;
    const priorToken = previousToken;
    appendToken(token);
    if (token === '(') {
      parenStack.push(controlParenKeywords.has(priorToken));
      canStartRegex = true;
    } else if (token === ')') {
      canStartRegex = parenStack.pop() ?? false;
    } else if ([']', '}', '.', '?.', '++', '--'].includes(token)) {
      canStartRegex = false;
    } else {
      canStartRegex = true;
    }
    index += token.length;
  }

  return output.join('').trim();
}

export function minifyHtml(source: string) {
  const protectedBlock = /<(pre|code|script|style)\b[^>]*>[\s\S]*?<\/\1\s*>/gi;
  let output = '';
  let lastIndex = 0;

  for (const match of source.matchAll(protectedBlock)) {
    const start = match.index ?? 0;
    const protectedSource = match[0];
    const ordinaryHtml = source.slice(lastIndex, start)
      .replace(/<!--[\s\S]*?-->/g, '')
      .replace(/>\s+</g, '><');
    output += ordinaryHtml + protectedSource;
    lastIndex = start + protectedSource.length;
  }

  return (output + source.slice(lastIndex)
    .replace(/<!--[\s\S]*?-->/g, '')
    .replace(/>\s+</g, '><')).trim();
}
