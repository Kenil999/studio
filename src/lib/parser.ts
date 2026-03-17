export type ParseOptions = {
  title?: string;
  subject?: string;
};

/**
 * Multi-Phase Deterministic Markdown Parser
 * 
 * Phase 1: Code Block and Inline Code extraction (Restoration tags)
 * Phase 2: Block-level parsing (Headings, Tables, Lists, Quotes)
 * Phase 3: Inline formatting (Bold, Italic, Links, Strikethrough)
 * Phase 4: Smart Typography (Dashes, Quotes, Ellipses, Fractions)
 * Phase 5: Aesthetic Enhancements (Drop Caps)
 * Phase 6: Restoration and Wrapping
 */
export function parseTextToHtml(text: string, options: ParseOptions = {}): string {
  // Normalize line endings and strip BOM
  let content = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/^\uFEFF/, '');

  const codeBlocks: string[] = [];
  const inlineCodes: string[] = [];

  // Phase 1: Code Extraction
  content = content.replace(/```(\w*)\n([\s\S]*?)```/g, (match, lang, code) => {
    const placeholder = `\u0000BLOCK_${codeBlocks.length}\u0000`;
    codeBlocks.push(escapeHtml(code.trim()));
    return placeholder;
  });

  content = content.replace(/`([^`\n]+)`/g, (match, code) => {
    const placeholder = `\u0000INLINE_${inlineCodes.length}\u0000`;
    inlineCodes.push(escapeHtml(code));
    return placeholder;
  });

  // Phase 2: Block-Level Parsing
  const lines = content.split('\n');
  let html = '';
  let state: 'idle' | 'paragraph' | 'ul' | 'ol' | 'blockquote' | 'table' = 'idle';
  let listStack: ('ul' | 'ol')[] = [];
  let tableRows: string[][] = [];

  const closeBlocks = () => {
    if (state === 'paragraph') html += '</p>';
    if (state === 'ul' || state === 'ol') {
      while (listStack.length > 0) {
        html += `</li></${listStack.pop()}>`;
      }
    }
    if (state === 'blockquote') html += '</blockquote>';
    if (state === 'table') {
      html += renderTable(tableRows);
      tableRows = [];
    }
    state = 'idle';
  };

  lines.forEach((line) => {
    const trimmed = line.trim();

    if (!trimmed) {
      closeBlocks();
      return;
    }

    // Headings
    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      closeBlocks();
      const level = headingMatch[1].length;
      html += `<h${level}>${applyInlineFormatting(headingMatch[2])}</h${level}>`;
      return;
    }

    // HR
    if (trimmed.match(/^([-*_])\1{2,}$/)) {
      closeBlocks();
      html += '<hr>';
      return;
    }

    // Tables
    if (line.startsWith('|')) {
      if (state !== 'table') closeBlocks();
      state = 'table';
      const cells = line.split('|').map(c => c.trim()).filter((_, i, arr) => i > 0 && i < arr.length - 1);
      if (!cells.every(c => c.match(/^:?-+:?$/))) {
        tableRows.push(cells);
      }
      return;
    }

    // Blockquotes
    if (line.startsWith('>')) {
      if (state !== 'blockquote') {
        closeBlocks();
        state = 'blockquote';
        html += '<blockquote>';
      }
      html += applyInlineFormatting(line.replace(/^>\s?/, '')) + '<br>';
      return;
    }

    // Lists
    const ulMatch = line.match(/^(\s*)([-*+])\s+(.+)$/);
    const olMatch = line.match(/^(\s*)(\d+)\.\s+(.+)$/);
    if (ulMatch || olMatch) {
      const match = ulMatch || olMatch!;
      const indent = match[1].length;
      const type = ulMatch ? 'ul' : 'ol';
      const level = Math.floor(indent / 2);
      const content = applyInlineFormatting(match[3]);

      if (state !== 'ul' && state !== 'ol') {
        closeBlocks();
        state = type;
        listStack.push(type);
        html += `<${type}><li>${content}`;
      } else {
        const currentLevel = listStack.length - 1;
        if (level > currentLevel) {
          listStack.push(type);
          html += `<${type}><li>${content}`;
        } else if (level < currentLevel) {
          while (listStack.length - 1 > level) {
            html += `</li></${listStack.pop()}>`;
          }
          html += `</li><li>${content}`;
        } else {
          html += `</li><li>${content}`;
        }
      }
      return;
    }

    // Paragraph
    if (state !== 'paragraph') {
      closeBlocks();
      state = 'paragraph';
      html += `<p>${applyInlineFormatting(line)}`;
    } else {
      html += ` ${applyInlineFormatting(line)}`;
    }
  });

  closeBlocks();

  // Phase 4: Smart Typography & Drop Caps
  html = applySmartTypography(html);
  html = applyDropCaps(html);

  // Phase 5: Restoration
  codeBlocks.forEach((code, i) => {
    html = html.replace(`\u0000BLOCK_${i}\u0000`, `<pre><code>${code}</code></pre>`);
  });
  inlineCodes.forEach((code, i) => {
    html = html.replace(`\u0000INLINE_${i}\u0000`, `<code>${code}</code>`);
  });

  // Header Preparation
  let finalHtml = '';
  if (options.title) {
    finalHtml += `<h1 class="doc-title">${escapeHtml(options.title)}</h1><div class="doc-title-rule"></div>`;
  }
  if (options.subject) {
    finalHtml += `<div class="doc-subject">${escapeHtml(options.subject)}</div>`;
  }

  return finalHtml + html;
}

function escapeHtml(text: string): string {
  const map: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
  return text.replace(/[&<>"']/g, m => map[m]);
}

function applyInlineFormatting(text: string): string {
  return text
    .replace(/(\*\*\*|___)(.*?)\1/g, '<strong><em>$2</em></strong>')
    .replace(/(\*\*|__)(.*?)\1/g, '<strong>$2</strong>')
    .replace(/(\*|_)(.*?)\1/g, '<em>$2</em>')
    .replace(/~~(.*?)~~/g, '<del>$1</del>')
    .replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
}

function applySmartTypography(html: string): string {
  return html
    .replace(/---/g, '—')
    .replace(/--/g, '–')
    .replace(/\.\.\./g, '…')
    .replace(/\b1\/4\b/g, '¼')
    .replace(/\b1\/2\b/g, '½')
    .replace(/\b3\/4\b/g, '¾')
    // Quotes
    .replace(/(^|[\s>])"/g, '$1\u201C')
    .replace(/"/g, '\u201D')
    .replace(/(\w)'(\w)/g, '$1\u2019$2')
    .replace(/(^|[\s>])'/g, '$1\u2018')
    .replace(/'/g, '\u2019');
}

function applyDropCaps(html: string): string {
  let alreadyApplied = false;
  return html.replace(/<p>(.*?)<\/p>|(<h[12]>.*?<\/h[12]>)/g, (full, pContent, hContent) => {
    if (hContent) { alreadyApplied = false; return full; }
    if (pContent && !alreadyApplied) {
      const stripped = pContent.replace(/<[^>]*>/g, '').trim();
      if (stripped.length >= 30) {
        alreadyApplied = true;
        return `<p class="drop-cap">${pContent}</p>`;
      }
    }
    return full;
  });
}

function renderTable(rows: string[][]): string {
  if (rows.length === 0) return '';
  let html = '<table><thead><tr>';
  rows[0].forEach(cell => { html += `<th>${applyInlineFormatting(cell)}</th>`; });
  html += '</tr></thead><tbody>';
  for (let i = 1; i < rows.length; i++) {
    html += '<tr>';
    rows[0].forEach((_, colIndex) => {
      const cell = rows[i][colIndex] || '';
      html += `<td>${applyInlineFormatting(cell)}</td>`;
    });
    html += '</tr>';
  }
  html += '</tbody></table>';
  return html;
}