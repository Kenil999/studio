
"use client";

import React, { useState, useEffect, useRef } from 'react';
import { parseTextToHtml } from '@/lib/parser';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { Loader2, Clipboard, Trash2, FileText, Info } from 'lucide-react';
import { cn } from '@/lib/utils';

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
  const [stats, setStats] = useState({ chars: 0, pages: 0 });
  
  const previewRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const savedSize = localStorage.getItem('t2p_page_size');
    const savedFont = localStorage.getItem('t2p_font_size');
    if (savedSize === 'a4' || savedSize === 'a5') setPageSize(savedSize);
    if (savedFont === 'small' || savedFont === 'medium' || savedFont === 'large') setFontSize(savedFont);
  }, []);

  useEffect(() => {
    localStorage.setItem('t2p_page_size', pageSize);
    localStorage.setItem('t2p_font_size', fontSize);
  }, [pageSize, fontSize]);

  const handleFormat = () => {
    if (!content.trim()) {
      setError('Please paste some content before formatting.');
      return;
    }
    setError('');
    setIsLoading(true);

    // Ensure browser renders the loading state
    setTimeout(() => {
      const html = parseTextToHtml(content, { title, subject });
      setFormattedHtml(html);
      setStats({
        chars: content.length,
        pages: Math.ceil(content.length / 2500) || 1
      });
      setIsLoading(false);
      
      // Smooth scroll to preview
      setTimeout(() => {
        const output = document.getElementById('output-section');
        output?.scrollIntoView({ behavior: 'smooth' });
      }, 100);
    }, 50);
  };

  const handleClear = () => {
    if (window.confirm('Clear all content and reset?')) {
      setTitle('');
      setSubject('');
      setFilename('');
      setContent('');
      setFormattedHtml('');
      setError('');
    }
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setContent(text);
    } catch (err) {
      setError('Long-press in the text area to paste manually.');
      setTimeout(() => setError(''), 4000);
    }
  };

  const handlePrint = () => {
    const originalTitle = document.title;
    const sanitizedFilename = (filename || title || 'Text2PDF').trim().replace(/[/\\:*?"<>|]/g, '');
    document.title = sanitizedFilename;
    window.print();
    window.addEventListener('afterprint', () => {
      document.title = originalTitle;
    }, { once: true });
  };

  return (
    <div className="min-h-screen bg-[#0D0D0D] pb-20 selection:bg-[#D4A574] selection:text-[#1A1A1A]">
      <style dangerouslySetInnerHTML={{ __html: `
        @page {
          size: ${pageSize.toUpperCase()};
          margin: ${pageSize === 'a4' ? '18mm 20mm 18mm 18mm' : '12mm 15mm 12mm 12mm'};
        }
        @media print {
          body { background: white !important; color: black !important; }
          .document-preview-container { 
            width: 100% !important; 
            max-width: none !important; 
            padding: 0 !important; 
            margin: 0 !important;
            box-shadow: none !important;
            border: none !important;
            background: transparent !important;
          }
          .no-print { display: none !important; }
          .document-preview { 
            font-size: 10pt !important; 
            line-height: 1.32 !important;
          }
          .document-preview h1, .document-preview h2, .document-preview h3, .document-preview h4 {
            margin-top: 1em !important;
            margin-bottom: 0.5em !important;
          }
          .document-preview p, .document-preview blockquote, .document-preview pre, .document-preview table {
            margin-top: 0.5em !important;
            margin-bottom: 0.5em !important;
          }
        }
      `}} />

      <main className="max-w-[800px] mx-auto px-4 pt-12 no-print">
        <header className="mb-10 text-center">
          <h1 className="text-4xl font-headline font-bold text-[#D4A574] mb-2">Text2PDF</h1>
          <p className="text-[#999] text-sm font-headline tracking-wide uppercase">Engineering Professional Manuscripts</p>
        </header>

        <section className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            <div className="space-y-2">
              <label className="text-xs uppercase tracking-wider text-[#999] font-headline">Page Geometry</label>
              <div className="flex gap-1 bg-[#1A1A1A] p-1 rounded-md border border-[#2A2A2A]">
                <button 
                  onClick={() => setPageSize('a4')}
                  className={cn("flex-1 py-2 text-sm font-headline rounded transition-colors", pageSize === 'a4' ? "bg-[#D4A574] text-[#1A1A1A] font-semibold" : "text-[#999] hover:text-[#E5E5E5]")}>
                  A4
                </button>
                <button 
                  onClick={() => setPageSize('a5')}
                  className={cn("flex-1 py-2 text-sm font-headline rounded transition-colors", pageSize === 'a5' ? "bg-[#D4A574] text-[#1A1A1A] font-semibold" : "text-[#999] hover:text-[#E5E5E5]")}>
                  A5
                </button>
              </div>
            </div>

            <div className="space-y-2">
              <label className="text-xs uppercase tracking-wider text-[#999] font-headline">Typographic Density</label>
              <div className="flex gap-1 bg-[#1A1A1A] p-1 rounded-md border border-[#2A2A2A]">
                {(['small', 'medium', 'large'] as const).map(size => (
                  <button 
                    key={size}
                    onClick={() => setFontSize(size)}
                    className={cn("flex-1 py-2 text-sm font-headline capitalize rounded transition-colors", fontSize === size ? "bg-[#D4A574] text-[#1A1A1A] font-semibold" : "text-[#999] hover:text-[#E5E5E5]")}>
                    {size}
                  </button>
                ))}
              </div>
            </div>
          </div>

          <div className="space-y-4">
            <Input 
              value={title}
              onChange={e => setTitle(e.target.value)}
              placeholder="Document title (optional)"
              className="bg-[#1A1A1A] border-[#2A2A2A] text-[#E5E5E5] h-12 focus:ring-[#D4A574]"
            />
            <Input 
              value={subject}
              onChange={e => setSubject(e.target.value)}
              placeholder="Subject tag — e.g. Cardiology, Pharmacology (optional)"
              className="bg-[#1A1A1A] border-[#2A2A2A] text-[#E5E5E5] h-12 focus:ring-[#D4A574]"
            />
            <Input 
              value={filename}
              onChange={e => setFilename(e.target.value)}
              placeholder="PDF file name (optional)"
              className="bg-[#1A1A1A] border-[#2A2A2A] text-[#E5E5E5] h-12 focus:ring-[#D4A574]"
            />
          </div>

          <div className="relative">
            <Textarea 
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="Paste your AI-generated content here..."
              className="bg-[#1A1A1A] border-[#2A2A2A] text-[#E5E5E5] min-h-[300px] focus:ring-[#D4A574] resize-y"
            />
            <button 
              onClick={handlePaste}
              className="absolute top-2 right-2 px-4 py-1.5 h-9 bg-[#2A2A2A] hover:bg-[#3A3A3A] text-[#D4A574] rounded-md text-sm font-headline flex items-center gap-2 transition-colors border border-[#3A3A3A]">
              <Clipboard className="size-4" />
              Paste
            </button>
            <div className="mt-2 flex justify-between items-center text-[10px] uppercase tracking-[0.1em] text-[#666]">
               <span>{content.length.toLocaleString()} characters</span>
               <span>~{Math.ceil(content.length / 450).toLocaleString()} words</span>
            </div>
          </div>

          <div className="flex gap-4">
            <Button 
              onClick={handleFormat}
              disabled={isLoading}
              className="flex-1 bg-[#D4A574] hover:bg-[#C49564] text-[#1A1A1A] font-bold h-12">
              {isLoading ? <Loader2 className="animate-spin mr-2" /> : <FileText className="mr-2" />}
              Format & Preview
            </Button>
            <Button 
              variant="outline"
              onClick={handleClear}
              className="border-[#2A2A2A] bg-transparent text-[#E74C3C] hover:bg-[#E74C3C]/10 h-12 px-6">
              <Trash2 className="size-4" />
            </Button>
          </div>

          {error && (
            <div className="bg-[#E74C3C]/10 border border-[#E74C3C]/30 text-[#E74C3C] p-4 rounded-md text-sm flex items-center gap-3">
              <Info className="size-5 shrink-0" />
              {error}
            </div>
          )}
        </section>
      </main>

      {formattedHtml && (
        <section id="output-section" className="mt-16">
          <div className="max-w-[800px] mx-auto px-4 no-print">
             <Card className="bg-[#1A1A1A] border-[#2A2A2A] p-6 mb-8">
               <div className="flex flex-col md:flex-row justify-between items-start md:items-center gap-4">
                 <div className="space-y-1">
                   <p className="text-[#D4A574] font-headline font-semibold flex items-center gap-2">
                     <span className="size-2 bg-[#D4A574] rounded-full" />
                     {stats.chars.toLocaleString()} characters · ~{stats.pages} pages · Content preserved
                   </p>
                   <p className="text-[#666] text-xs">Tip: Enable &quot;Background graphics&quot; in Chrome settings for warm page color</p>
                 </div>
                 <Button 
                  onClick={() => {
                    navigator.clipboard.writeText(formattedHtml);
                    // Simple logic for feedback
                  }}
                  variant="ghost"
                  className="text-[#999] hover:text-[#D4A574] text-xs h-8">
                   Copy HTML
                 </Button>
               </div>
             </Card>
          </div>

          <div className={cn(
            "document-preview-container mx-auto transition-all duration-300 bg-[#FFFDF7] shadow-2xl relative",
            pageSize === 'a4' ? "max-w-[780px]" : "max-w-[560px]",
            fontSize === 'small' ? "text-[13.5px]" : fontSize === 'large' ? "text-[16.5px]" : "text-[15px]"
          )}>
            <div className="no-print absolute top-0 left-0 w-full h-1 bg-[#D4A574]/20" />
            <div 
              className={cn(
                "document-preview p-12 md:p-16 text-[#2D2D2D] font-body",
                pageSize === 'a4' ? "pr-16 md:pr-20" : "pr-12 md:pr-14"
              )}
              style={{ lineHeight: fontSize === 'small' ? 1.4 : fontSize === 'large' ? 1.5 : 1.45 }}
              dangerouslySetInnerHTML={{ __html: formattedHtml }} 
            />
          </div>

          <div className="max-w-[800px] mx-auto px-4 mt-8 no-print">
            <Button 
              onClick={handlePrint}
              className="w-full bg-[#D4A574] hover:bg-[#C49564] text-[#1A1A1A] font-bold h-14 text-lg rounded-xl shadow-lg shadow-[#D4A574]/10">
              Save as PDF
            </Button>
          </div>
        </section>
      )}

      {isLoading && (
        <div className="fixed inset-0 z-[100] bg-[#0D0D0D]/80 backdrop-blur-sm flex flex-col items-center justify-center gap-4">
          <div className="size-12 border-4 border-[#2A2A2A] border-t-[#D4A574] rounded-full animate-spin" />
          <p className="text-[#D4A574] font-headline font-semibold tracking-widest uppercase text-sm">Formatting document...</p>
        </div>
      )}
    </div>
  );
}
