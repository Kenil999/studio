"use client";

import React, { useState, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { 
  FileText, 
  Download, 
  Globe,
  Trash2,
  Copy,
  Settings2,
  Maximize2,
  Type,
  ChevronRight
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';

/** 
 * ============================================================================
 * PHASE-DETERMINISTIC ACADEMIC PARSER ENGINE (Self-Contained)
 * ============================================================================
 */

type ParseOptions = {
  title?: string;
  subject?: string;
};

function parseTextToHtml(text: string, options: ParseOptions = {}): string {
  let content = text.replace(/\r\n/g, '\n').replace(/\r/g, '\n').replace(/^\uFEFF/, '');
  const codeBlocks: string[] = [];
  const inlineCodes: string[] = [];

  const escapeHtml = (str: string) => {
    const map: Record<string, string> = { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' };
    return str.replace(/[&<>"']/g, m => map[m]);
  };

  const applyInlineFormatting = (t: string) => {
    return t
      .replace(/(\*\*\*|___)(.*?)\1/g, '<strong><em>$2</em></strong>')
      .replace(/(\*\*|__)(.*?)\1/g, '<strong>$2</strong>')
      .replace(/(\*|_)(.*?)\1/g, '<em>$2</em>')
      .replace(/~~(.*?)~~/g, '<del>$1</del>')
      .replace(/\[(.*?)\]\((.*?)\)/g, '<a href="$2" target="_blank" class="text-primary hover:underline">$1</a>');
  };

  // Phase 1: Code Extraction
  content = content.replace(/```(\w*)\n([\s\S]*?)```/g, (_, lang, code) => {
    const placeholder = `\u0000BLOCK_${codeBlocks.length}\u0000`;
    codeBlocks.push(escapeHtml(code.trim()));
    return placeholder;
  });

  content = content.replace(/`([^`\n]+)`/g, (_, code) => {
    const placeholder = `\u0000INLINE_${inlineCodes.length}\u0000`;
    inlineCodes.push(escapeHtml(code));
    return placeholder;
  });

  // Phase 2: Structural Block Mapping
  const lines = content.split('\n');
  let html = '';
  let state: 'idle' | 'paragraph' | 'ul' | 'ol' | 'blockquote' | 'table' = 'idle';
  let listStack: ('ul' | 'ol')[] = [];
  let tableRows: string[][] = [];

  const closeBlocks = () => {
    if (state === 'paragraph') html += '</p>';
    if (state === 'ul' || state === 'ol') {
      while (listStack.length > 0) html += `</li></${listStack.pop()}>`;
    }
    if (state === 'blockquote') html += '</blockquote>';
    if (state === 'table') {
      if (tableRows.length > 0) {
        html += '<table><thead><tr>';
        tableRows[0].forEach(cell => { html += `<th>${applyInlineFormatting(cell)}</th>`; });
        html += '</tr></thead><tbody>';
        for (let i = 1; i < tableRows.length; i++) {
          html += '<tr>';
          tableRows[0].forEach((_, colIndex) => {
            html += `<td>${applyInlineFormatting(tableRows[i][colIndex] || '')}</td>`;
          });
          html += '</tr>';
        }
        html += '</tbody></table>';
      }
      tableRows = [];
    }
    state = 'idle';
  };

  lines.forEach((line) => {
    const trimmed = line.trim();
    if (!trimmed) { closeBlocks(); return; }

    const headingMatch = line.match(/^(#{1,4})\s+(.+)$/);
    if (headingMatch) {
      closeBlocks();
      const level = headingMatch[1].length;
      html += `<h${level}>${applyInlineFormatting(headingMatch[2])}</h${level}>`;
      return;
    }

    if (line.startsWith('|')) {
      if (state !== 'table') closeBlocks();
      state = 'table';
      const cells = line.split('|').map(c => c.trim()).filter((_, i, arr) => i > 0 && i < arr.length - 1);
      if (!cells.every(c => c.match(/^:?-+:?$/))) tableRows.push(cells);
      return;
    }

    if (line.startsWith('>')) {
      if (state !== 'blockquote') { closeBlocks(); state = 'blockquote'; html += '<blockquote>'; }
      html += applyInlineFormatting(line.replace(/^>\s?/, '')) + '<br>';
      return;
    }

    const ulMatch = line.match(/^(\s*)([-*+])\s+(.+)$/);
    const olMatch = line.match(/^(\s*)(\d+)\.\s+(.+)$/);
    if (ulMatch || olMatch) {
      const match = ulMatch || olMatch!;
      const type = ulMatch ? 'ul' : 'ol';
      const indent = match[1].length;
      const level = Math.floor(indent / 2);
      const content = applyInlineFormatting(match[3]);

      if (state !== 'ul' && state !== 'ol') {
        closeBlocks(); state = type; listStack.push(type); html += `<${type}><li>${content}`;
      } else {
        const currentLevel = listStack.length - 1;
        if (level > currentLevel) { listStack.push(type); html += `<${type}><li>${content}`; }
        else if (level < currentLevel) {
          while (listStack.length - 1 > level) html += `</li></${listStack.pop()}>`;
          html += `</li><li>${content}`;
        } else html += `</li><li>${content}`;
      }
      return;
    }

    if (state !== 'paragraph') { closeBlocks(); state = 'paragraph'; html += `<p>${applyInlineFormatting(line)}`; }
    else html += ` ${applyInlineFormatting(line)}`;
  });

  closeBlocks();

  // Phase 4: Smart Typography
  html = html
    .replace(/---/g, '—').replace(/--/g, '–').replace(/\.\.\./g, '…')
    .replace(/\b1\/4\b/g, '¼').replace(/\b1\/2\b/g, '½').replace(/\b3\/4\b/g, '¾')
    .replace(/(^|[\s>])"/g, '$1\u201C').replace(/"/g, '\u201D')
    .replace(/(\w)'(\w)/g, '$1\u2019$2').replace(/(^|[\s>])'/g, '$1\u2018').replace(/'/g, '\u2019');

  // Phase 5: Aesthetic Drop Caps
  let appliedDropCap = false;
  html = html.replace(/<p>(.*?)<\/p>/g, (match, pContent) => {
    if (!appliedDropCap && pContent.replace(/<[^>]*>/g, '').length > 60) {
      appliedDropCap = true;
      return `<p class="drop-cap">${pContent}</p>`;
    }
    return match;
  });

  // Phase 6: Restoration
  codeBlocks.forEach((code, i) => {
    html = html.replace(`\u0000BLOCK_${i}\u0000`, `<pre><code>${code}</code></pre>`);
  });
  inlineCodes.forEach((code, i) => {
    html = html.replace(`\u0000INLINE_${i}\u0000`, `<code>${code}</code>`);
  });

  let headerHtml = '';
  if (options.title) headerHtml += `<h1 class="doc-title">${escapeHtml(options.title)}</h1><div class="doc-title-rule"></div>`;
  if (options.subject) headerHtml += `<div class="doc-subject">${escapeHtml(options.subject)}</div>`;

  return headerHtml + html;
}

/** 
 * ============================================================================
 * MAIN APPLICATION COMPONENT
 * ============================================================================
 */

export default function Text2PDFApp() {
  const [pageSize, setPageSize] = useState<'a4' | 'a5'>('a4');
  const [fontSize, setFontSize] = useState<'small' | 'medium' | 'large'>('medium');
  const [title, setTitle] = useState('');
  const [subject, setSubject] = useState('');
  const [filename, setFilename] = useState('');
  const [content, setContent] = useState('');
  const [formattedHtml, setFormattedHtml] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState('');
  
  // Local persistence for drafts
  useEffect(() => {
    const savedDraft = localStorage.getItem('t2p_draft');
    if (savedDraft) setContent(savedDraft);
  }, []);

  useEffect(() => {
    if (content) localStorage.setItem('t2p_draft', content);
  }, [content]);

  const handleProcess = () => {
    if (!content.trim()) {
      setError('Injection stream empty. Data required.');
      return;
    }
    setError('');
    setIsLoading(true);

    setTimeout(() => {
      try {
        const html = parseTextToHtml(content, { title, subject });
        setFormattedHtml(html);
        setIsLoading(false);
        toast({ title: "Pipeline Complete", description: "Manuscript refined and ready for export." });
        
        setTimeout(() => {
          document.getElementById('output-section')?.scrollIntoView({ behavior: 'smooth' });
        }, 300);
      } catch (err) {
        setError('Engine failure during parsing phase.');
        setIsLoading(false);
      }
    }, 800);
  };

  const handleExportStandalone = () => {
    const standalone = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title || 'Exported Document'}</title>
    <link href="https://fonts.googleapis.com/css2?family=Crimson+Pro:ital,wght@0,400;0,600;1,400;1,600&family=Source+Sans+3:wght@400;600;700&family=JetBrains+Mono:wght@400&display=swap" rel="stylesheet">
    <style>
      body { background: #FFFDF7; color: #2D2D2D; margin: 0; padding: 40px; font-family: 'Crimson Pro', serif; line-height: 1.7; }
      .container { max-width: 800px; margin: 0 auto; background: white; padding: 60px 80px 60px 120px; box-shadow: 0 10px 30px rgba(0,0,0,0.05); }
      h1, h2, h3 { font-family: 'Source Sans 3', sans-serif; font-weight: 800; color: #1A1A1A; margin-top: 1.5em; margin-bottom: 0.5em; }
      h1.doc-title { font-size: 3em; text-align: center; border-bottom: 3px solid #D4A574; padding-bottom: 15px; margin-bottom: 10px; }
      .doc-title-rule { height: 2px; width: 20%; background: #D4A574; margin: 0 auto 20px; }
      .doc-subject { text-align: center; font-family: 'Source Sans 3', sans-serif; text-transform: uppercase; letter-spacing: 0.4em; font-size: 11px; color: #999; margin-bottom: 80px; }
      .drop-cap::first-letter { float: left; font-size: 4.5em; line-height: 0.7; margin-right: 0.12em; margin-top: 0.15em; font-weight: bold; color: #000; }
      p { margin-bottom: 1.2em; text-align: justify; }
      table { width: 100%; border-collapse: separate; border-spacing: 0; margin: 40px 0; border-radius: 8px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.05); }
      th { background: #F5F3EE; padding: 18px; text-align: left; border-bottom: 2px solid #D4A574; font-size: 0.9em; text-transform: uppercase; letter-spacing: 0.1em; }
      td { padding: 18px; border-bottom: 1px solid #E8E4DC; background: white; }
      blockquote { border-left: 5px solid #D4A574; background: #F7F5EE; padding: 30px; font-style: italic; margin: 40px 0; border-radius: 0 8px 8px 0; }
      pre { background: #F0EDE6; padding: 25px; border-radius: 12px; margin: 30px 0; font-family: 'JetBrains Mono', monospace; font-size: 0.9em; overflow-x: auto; }
      code { font-family: 'JetBrains Mono', monospace; color: #A64D00; background: #F0EDE6; padding: 2px 4px; border-radius: 4px; }
      ul, ol { margin-left: 2em; margin-bottom: 1.5em; }
      li { margin-bottom: 0.5em; }
    </style>
</head>
<body>
    <div class="container">
        ${formattedHtml}
    </div>
</body>
</html>`;

    const blob = new Blob([standalone], { type: 'text/html' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${filename || title || 'manuscript'}.html`;
    a.click();
    toast({ title: "Asset Generated", description: "Portable HTML manuscript exported successfully." });
  };

  const handlePrint = () => {
    window.print();
  };

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-[#E5E5E5] font-headline selection:bg-primary selection:text-primary-foreground">
      {/* Dynamic Print & Geometry Styles */}
      <style dangerouslySetInnerHTML={{ __html: `
        @page { size: ${pageSize.toUpperCase()}; margin: 20mm; }
        @media print {
          body { background: white !important; color: black !important; }
          .no-print { display: none !important; }
          .document-preview-container { box-shadow: none !important; width: 100% !important; max-width: none !important; margin: 0 !important; }
          .document-preview { background: white !important; color: black !important; }
        }
        .document-preview-container { background-color: #FFFDF7; color: #2D2D2D; }
        .document-preview { font-family: 'Crimson Pro', serif; }
        .document-preview h1, .document-preview h2, .document-preview h3 { font-family: 'Source Sans 3', sans-serif; font-weight: 800; color: #1A1A1A; margin-top: 1.5em; margin-bottom: 0.5em; }
        .document-preview p { margin-bottom: 1.2em; text-justify: inter-word; text-align: justify; }
        .document-preview .doc-title { font-size: 3em; text-align: center; border-bottom: 3px solid #D4A574; padding-bottom: 15px; margin-bottom: 10px; }
        .document-preview .doc-title-rule { height: 2px; width: 20%; background: #D4A574; margin: 0 auto 20px; }
        .document-preview .doc-subject { text-align: center; font-size: 11px; text-transform: uppercase; letter-spacing: 0.4em; color: #999; margin-bottom: 80px; }
        .document-preview .drop-cap::first-letter { float: left; font-size: 4.5em; line-height: 0.7; margin-right: 0.12em; margin-top: 0.15em; font-weight: bold; color: #000; }
        .document-preview blockquote { border-left: 5px solid #D4A574; background: #F7F5EE; padding: 30px; font-style: italic; margin: 40px 0; border-radius: 0 8px 8px 0; }
        .document-preview pre { background: #F0EDE6; padding: 25px; border-radius: 12px; margin: 30px 0; font-size: 0.9em; box-shadow: inset 0 2px 4px rgba(0,0,0,0.05); }
        .document-preview table { width: 100%; margin: 40px 0; border-collapse: separate; border-spacing: 0; border-radius: 10px; overflow: hidden; box-shadow: 0 4px 15px rgba(0,0,0,0.05); }
        .document-preview th { background: #F5F3EE; padding: 18px; text-align: left; border-bottom: 2px solid #D4A574; font-size: 0.9em; text-transform: uppercase; letter-spacing: 0.1em; }
        .document-preview td { padding: 18px; border-bottom: 1px solid #E8E4DC; background: white; }
        .document-preview ul, .document-preview ol { margin-left: 2em; margin-bottom: 1.5em; list-style-type: disc; }
        .document-preview ol { list-style-type: decimal; }
        .document-preview li { margin-bottom: 0.5em; }
        .academic-spinner { width: 60px; height: 60px; border: 4px solid rgba(212, 165, 116, 0.1); border-top: 4px solid #D4A574; border-radius: 50%; animation: spin 0.8s cubic-bezier(0.4, 0, 0.2, 1) infinite; }
        @keyframes spin { 0% { transform: rotate(0deg); } 100% { transform: rotate(360deg); } }
      `}} />

      <main className="max-w-[1000px] mx-auto px-8 py-24 no-print">
        <header className="mb-20 text-center">
          <div className="inline-block border-y border-primary/20 py-4 px-12 mb-6">
            <h1 className="text-7xl font-black text-primary tracking-[-0.05em]">TEXT2PDF</h1>
          </div>
        </header>

        <section className="grid grid-cols-1 lg:grid-cols-3 gap-12 mb-16">
          <div className="lg:col-span-1 space-y-8">
            <Card className="bg-[#1A1A1A] border-[#2A2A2A] p-8 shadow-2xl rounded-3xl">
              <div className="space-y-6">
                <div className="space-y-3">
                  <label className="text-[10px] uppercase tracking-wider text-[#666] font-bold">Document Geometry</label>
                  <div className="flex gap-1 bg-[#0D0D0D] p-1 rounded-xl border border-[#2A2A2A]">
                    {(['a4', 'a5'] as const).map(size => (
                      <button key={size} onClick={() => setPageSize(size)} className={cn("flex-1 py-3 text-[10px] uppercase font-black rounded-lg transition-all", pageSize === size ? "bg-primary text-[#1A1A1A]" : "text-[#555] hover:text-[#E5E5E5]")}>
                        {size}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-3">
                  <label className="text-[10px] uppercase tracking-wider text-[#666] font-bold">Typography Scale</label>
                  <div className="flex gap-1 bg-[#0D0D0D] p-1 rounded-xl border border-[#2A2A2A]">
                    {(['small', 'medium', 'large'] as const).map(size => (
                      <button key={size} onClick={() => setFontSize(size)} className={cn("flex-1 py-3 text-[10px] uppercase font-black rounded-lg transition-all", fontSize === size ? "bg-primary text-[#1A1A1A]" : "text-[#555] hover:text-[#E5E5E5]")}>
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </Card>

            <Card className="bg-[#1A1A1A] border-[#2A2A2A] p-8 shadow-2xl rounded-3xl">
              <div className="flex items-center gap-3 mb-8">
                <FileText className="size-4 text-primary" />
                <h2 className="text-xs font-black uppercase tracking-widest text-primary">Metadata Tags</h2>
              </div>
              <div className="space-y-5">
                <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Full Manuscript Title" className="bg-[#0D0D0D] border-[#2A2A2A] h-12 text-sm focus:ring-1 focus:ring-primary rounded-xl" />
                <Input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Subject Discipline" className="bg-[#0D0D0D] border-[#2A2A2A] h-12 text-sm focus:ring-1 focus:ring-primary rounded-xl" />
                <Input value={filename} onChange={e => setFilename(e.target.value)} placeholder="Export Filename" className="bg-[#0D0D0D] border-[#2A2A2A] h-12 text-sm focus:ring-1 focus:ring-primary rounded-xl" />
              </div>
            </Card>
          </div>

          <div className="lg:col-span-2 space-y-8">
            <div className="relative group">
              <div className="absolute -inset-0.5 bg-gradient-to-b from-primary/10 to-transparent rounded-3xl blur opacity-50 group-hover:opacity-100 transition duration-1000"></div>
              <Textarea 
                value={content}
                onChange={e => setContent(e.target.value)}
                placeholder="Paste raw text, Markdown, or tables here..."
                className="relative bg-[#1A1A1A] border-[#2A2A2A] text-[#E5E5E5] min-h-[580px] font-body text-xl p-12 focus:ring-0 rounded-3xl border-none resize-none shadow-inner"
              />
              <div className="absolute bottom-8 right-8 flex gap-4">
                <button onClick={() => { setContent(''); setTitle(''); setSubject(''); }} className="bg-[#0D0D0D] hover:bg-red-950/20 text-[#444] hover:text-red-400 px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest border border-[#2A2A2A] transition-all">Clear Stream</button>
                <button onClick={() => navigator.clipboard.readText().then(setContent)} className="bg-primary hover:bg-primary/90 text-[#1A1A1A] px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">Import Clip</button>
              </div>
            </div>

            <Button 
              onClick={handleProcess}
              disabled={isLoading || !content}
              className="w-full bg-primary hover:bg-primary/90 text-[#1A1A1A] font-black h-20 text-xl tracking-[0.2em] rounded-3xl shadow-3xl shadow-primary/10 transition-all active:scale-[0.98]">
              {isLoading ? "EXECUTING REFINEMENT PIPELINE..." : "INITIATE REFINEMENT ENGINE"}
            </Button>
            {error && <div className="bg-red-950/20 border border-red-500/30 text-red-400 p-6 rounded-2xl text-xs font-black uppercase tracking-widest flex items-center gap-4 animate-in fade-in zoom-in-95">{error}</div>}
          </div>
        </section>
      </main>

      {formattedHtml && (
        <section id="output-section" className="pb-40 animate-in fade-in slide-in-from-bottom-10 duration-1000">
          <div className="max-w-[1000px] mx-auto px-8 no-print mb-16">
             <Card className="bg-[#1A1A1A] border-primary/20 p-10 flex flex-col md:flex-row items-center justify-between rounded-3xl shadow-3xl">
                <div className="mb-6 md:mb-0 text-center md:text-left">
                   <p className="text-primary text-[10px] font-black uppercase tracking-[0.4em]">Draft Refinement Complete</p>
                   <p className="text-[#666] text-[10px] font-medium mt-2 uppercase tracking-widest">Applying Asymmetric Margins & Premium Kerning</p>
                </div>
                <div className="flex gap-4">
                   <Button variant="ghost" onClick={handleExportStandalone} className="text-[#666] hover:text-primary text-[10px] font-black uppercase tracking-[0.2em] h-12 px-8 rounded-xl border border-transparent hover:border-primary/20">
                     <Globe className="size-4 mr-3" />
                     Standalone Asset
                   </Button>
                   <Button variant="ghost" onClick={handlePrint} className="bg-primary/5 text-primary hover:bg-primary hover:text-[#1A1A1A] text-[10px] font-black uppercase tracking-[0.2em] h-12 px-8 rounded-xl transition-all">
                     <Download className="size-4 mr-3" />
                     Export Final PDF
                   </Button>
                </div>
             </Card>
          </div>

          <div className={cn(
            "document-preview-container mx-auto transition-all duration-1000 shadow-2xl relative overflow-hidden",
            pageSize === 'a4' ? "max-w-[850px] min-h-[1130px]" : "max-w-[620px] min-h-[850px]",
            fontSize === 'small' ? "text-[14px]" : fontSize === 'large' ? "text-[20px]" : "text-[17px]"
          )}>
            {/* The Asymmetric Page (Binding Gutter) */}
            <div 
              className={cn(
                "document-preview p-16 md:p-24 font-body",
                pageSize === 'a4' ? "pr-24 md:pr-40" : "pr-20 md:pr-32"
              )}
              style={{ lineHeight: 1.7 }}
              dangerouslySetInnerHTML={{ __html: formattedHtml }} 
            />
            
            <div className="absolute left-0 top-0 bottom-0 w-8 bg-gradient-to-r from-black/5 to-transparent pointer-events-none no-print"></div>
          </div>
        </section>
      )}

      {isLoading && (
        <div className="fixed inset-0 z-[300] bg-[#0D0D0D]/98 backdrop-blur-2xl flex flex-col items-center justify-center gap-10">
          <div className="academic-spinner" />
          <div className="text-center space-y-4">
            <p className="text-primary text-[11px] font-black tracking-[0.8em] uppercase animate-pulse">Running Multi-Phase Parser</p>
            <p className="text-[#444] text-[9px] uppercase tracking-widest">Optimizing Node Geometry & Smart Glyphs</p>
          </div>
        </div>
      )}
    </div>
  );
}
