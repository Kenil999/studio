export type ParseOptions = {
  title?: string;
  subject?: string;
};

export function parseTextToHtml(text: string, options: ParseOptions = {}): string {
  // Normalize line endings
  let content = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n');
  // Strip BOM
  content = content.replace(/^\uFEFF/, '');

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

  // Phase 2: Block-Level Parsing (State Machine)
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

    // 1. Empty line
    if (!trimmed) {
      closeBlocks();
      return;
    }

    // 2. ATX Heading
    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      closeBlocks();
      const level = headingMatch[1].length;
      html += `<h${level}>${applyInlineFormatting(headingMatch[2])}</h${level}>`;
      return;
    }

    // 3. Horizontal Rule
    if (trimmed.match(/^([-*_])\1{2,}$/)) {
      closeBlocks();
      html += '<hr>';
      return;
    }

    // 4. Table Row
    if (line.startsWith('|')) {
      if (state !== 'table') closeBlocks();
      state = 'table';
      const cells = line.split('|').map(c => c.trim()).filter((_, i, arr) => i > 0 && i < arr.length - 1);
      // Skip separator row
      if (!cells.every(c => c.match(/^:?-+:?$/))) {
        tableRows.push(cells);
      }
      return;
    }

    // 5. Blockquote
    if (line.startsWith('>')) {
      if (state !== 'blockquote') closeBlocks();
      state = 'blockquote';
      if (!html.endsWith('<blockquote>')) html = html.substring(0, html.length - 13) + '<blockquote>'; // This is a bit naive for multi-phase, but handled by state
      // Instead, just append to current blockquote
      const quoteContent = line.replace(/^>\s?/, '');
      if (html.endsWith('</blockquote>')) {
         html = html.substring(0, html.length - 13) + '<br>' + applyInlineFormatting(quoteContent) + '</blockquote>';
      } else {
         html += '<blockquote>' + applyInlineFormatting(quoteContent) + '</blockquote>';
      }
      return;
    }

    // 6 & 7. Lists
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
        // Handle nesting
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

    // 8. Paragraph
    if (state !== 'paragraph') {
      closeBlocks();
      state = 'paragraph';
      html += `<p>${applyInlineFormatting(line)}`;
    } else {
      html += `<br>${applyInlineFormatting(line)}`;
    }
  });

  closeBlocks();

  // Phase 4: Smart Typography & Drop Caps
  html = applySmartTypography(html);

  // Apply Drop Caps
  html = applyDropCaps(html);

  // Phase 5: Code Restoration
  codeBlocks.forEach((code, i) => {
    html = html.replace(`\u0000BLOCK_${i}\u0000`, `<pre><code>${code}</code></pre>`);
  });
  inlineCodes.forEach((code, i) => {
    html = html.replace(`\u0000INLINE_${i}\u0000`, `<code>${code}</code>`);
  });

  // Wrap with Header if needed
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
  const map: Record<string, string> = {
    '&': '&amp;',
    '<': '&lt;',
    '>': '&gt;',
    '"': '&quot;',
    "'": '&#39;'
  };
  return text.replace(/[&<>"']/g, m => map[m]);
}

function applyInlineFormatting(text: string): string {
  let res = text;
  // Bold-Italic
  res = res.replace(/(\*\*\*|___)(.*?)\1/g, '<strong><em>$2</em></strong>');
  // Bold
  res = res.replace(/(\*\*|__)(.*?)\1/g, '<strong>$2</strong>');
  // Italic
  res = res.replace(/(\*|_)(.*?)\1/g, '<em>$2</em>');
  // Strikethrough
  res = res.replace(/~~(.*?)~~/g, '<del>$1</del>');
  // Links
  res = res.replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" rel="noopener">$1</a>');
  return res;
}

function applySmartTypography(html: string): string {
  let res = html;
  // Em-dash
  res = res.replace(/---/g, '—');
  // En-dash
  res = res.replace(/--/g, '–');
  // Ellipsis
  res = res.replace(/\.\.\./g, '…');
  // Fractions
  res = res.replace(/\b1\/4\b/g, '¼');
  res = res.replace(/\b1\/2\b/g, '½');
  res = res.replace(/\b3\/4\b/g, '¾');
  // Smart quotes
  // Double quotes
  res = res.replace(/(^|[\s>])"/g, '$1\u201C');
  res = res.replace(/"/g, '\u201D');
  // Single quotes / Apostrophes
  res = res.replace(/(\w)'(\w)/g, '$1\u2019$2');
  res = res.replace(/(^|[\s>])'/g, '$1\u2018');
  res = res.replace(/'/g, '\u2019');
  return res;
}

function applyDropCaps(html: string): string {
  // Find first qualifying paragraph
  // Criteria: first <p> in doc OR first <p> after h1/h2
  // Must be > 20 chars stripped
  
  const pRegex = /<p>(.*?)<\/p>/g;
  let match;
  let alreadyApplied = false;

  const transformed = html.replace(/<p>(.*?)<\/p>|(<h[12]>.*?<\/h[12]>)/g, (full, pContent, hContent) => {
    if (hContent) {
      // If we see an H1/H2, the NEXT paragraph might qualify
      alreadyApplied = false;
      return full;
    }
    
    if (pContent && !alreadyApplied) {
      const stripped = pContent.replace(/<[^>]*>/g, '').trim();
      if (stripped.length >= 20) {
        alreadyApplied = true;
        return `<p class="drop-cap">${pContent}</p>`;
      }
    }
    return full;
  });

  return transformed;
}

function renderTable(rows: string[][]): string {
  if (rows.length === 0) return '';
  let html = '<table><thead><tr>';
  rows[0].forEach(cell => {
    html += `<th>${applyInlineFormatting(cell)}</th>`;
  });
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
