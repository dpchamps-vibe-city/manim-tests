import katex from 'katex';

export function renderLatexToHtml(latex: string, displayMode = false): string {
  try {
    return katex.renderToString(latex, {
      displayMode,
      throwOnError: false,
      strict: false,
    });
  } catch {
    return `<code>${escapeHtml(latex)}</code>`;
  }
}

export function renderMathInline(text: string): string {
  // Replace $$...$$ and $...$ math with placeholders first so markdown (**bold**, *italic*, `code`)
  // works cleanly even when wrapping a math expression like **$n = 5$**, without touching TeX internals.
  const placeholders: string[] = [];
  const tokenized = text.replace(/(\$\$[\s\S]+?\$\$|\$[^$\n]+?\$)/g, (match) => {
    const html =
      match.startsWith('$$') && match.endsWith('$$')
        ? `<div class="inline-display-math">${renderLatexToHtml(match.slice(2, -2).trim(), true)}</div>`
        : renderLatexToHtml(match.slice(1, -1).trim(), false);
    const key = `\uE000MATH${placeholders.length}\uE001`;
    placeholders.push(html);
    return key;
  });

  const formatted = tokenized
    .replace(/`([^`]+)`/g, '<code>$1</code>')
    .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
    .replace(/\*([^*]+)\*/g, '<em>$1</em>');

  return formatted.replace(/\uE000MATH(\d+)\uE001/g, (_, idx: string) => placeholders[Number(idx)] ?? '');
}

export function escapeHtml(str: string): string {
  return str
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}
