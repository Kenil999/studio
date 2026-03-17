"use client";

import React, { useState, useEffect, useRef } from 'react';
import { parseTextToHtml } from '@/lib/parser';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Card } from '@/components/ui/card';
import { 
  Clipboard, 
  Trash2, 
  FileText, 
  Info, 
  Download, 
  Maximize2, 
  Settings2,
  CheckCircle2,
  Clock,
  History
} from 'lucide-react';
import { cn } from '@/lib/utils';
import { toast } from '@/hooks/use-toast';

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
  
  const previewRef = useRef<HTMLDivElement>(null);

  // Persistence
  useEffect(() => {
    const savedSize = localStorage.getItem('t2p_page_size');
    const savedFont = localStorage.getItem('t2p_font_size');
    const savedDraft = localStorage.getItem('t2p_last_draft');
    if (savedSize === 'a4' || savedSize === 'a5') setPageSize(savedSize);
    if (savedFont === 'small' || savedFont === 'medium' || savedFont === 'large') setFontSize(savedFont);
    if (savedDraft) setContent(savedDraft);
  }, []);

  useEffect(() => {
    localStorage.setItem('t2p_page_size', pageSize);
    localStorage.setItem('t2p_font_size', fontSize);
    if (content) localStorage.setItem('t2p_last_draft', content);
  }, [pageSize, fontSize, content]);

  const handleFormat = () => {
    if (!content.trim()) {
      setError('Document content is required for processing.');
      return;
    }
    setError('');
    setIsLoading(true);

    // Simulate deterministic parsing pipeline delay for UX
    setTimeout(() => {
      try {
        const html = parseTextToHtml(content, { title, subject });
        setFormattedHtml(html);
        setIsLoading(false);
        toast({
          title: "Formatting Complete",
          description: "Your academic document is ready for preview.",
        });
        
        setTimeout(() => {
          const output = document.getElementById('output-section');
          output?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      } catch (err) {
        setError('An error occurred during multi-phase parsing.');
        setIsLoading(false);
      }
    }, 600);
  };

  const handleClear = () => {
    if (window.confirm('Clear workspace? This action is irreversible.')) {
      setTitle('');
      setSubject('');
      setFilename('');
      setContent('');
      setFormattedHtml('');
      setError('');
      localStorage.removeItem('t2p_last_draft');
    }
  };

  const handlePaste = async () => {
    try {
      const text = await navigator.clipboard.readText();
      setContent(text);
      toast({ title: "Content Pasted", description: "Successfully imported from clipboard." });
    } catch (err) {
      setError('Please use Ctrl+V / Cmd+V to paste content.');
    }
  };

  const handlePrint = () => {
    const originalTitle = document.title;
    const sanitizedFilename = (filename || title || 'Formatted_Document').trim().replace(/[/\\:*?"<>|]/g, '');
    document.title = sanitizedFilename;
    window.print();
    window.addEventListener('afterprint', () => {
      document.title = originalTitle;
    }, { once: true });
  };

  return (
    <div className="min-h-screen bg-[#0D0D0D] selection:bg-[#D4A574] selection:text-[#1A1A1A] text-[#E5E5E5] font-headline">
      <style dangerouslySetInnerHTML={{ __html: `
        @page {
          size: ${pageSize.toUpperCase()};
          margin: ${pageSize === 'a4' ? '18mm 25mm 18mm 15mm' : '12mm 20mm 12mm 12mm'};
        }
        @media print {
          body { background: white !important; color: black !important; padding: 0 !important; }
          .document-preview-container { 
            width: 100% !important; 
            max-width: none !important; 
            padding: 0 !important; 
            margin: 0 !important;
            box-shadow: none !important;
            background: transparent !important;
          }
          .no-print { display: none !important; }
          .document-preview { 
            font-size: 11pt !important; 
            line-height: 1.45 !important;
          }
        }
      `}} />

      <main className="max-w-[850px] mx-auto px-6 py-16 no-print">
        <header className="mb-12 text-center relative">
          <div className="absolute -top-8 left-1/2 -translate-x-1/2 w-32 h-1 bg-[#D4A574]/20 blur-xl" />
          <h1 className="text-5xl font-bold text-[#D4A574] mb-3 tracking-tight">TEXT2PDF</h1>
          <p className="text-[#666] text-xs uppercase tracking-[0.3em]">Premium Academic Document Engine</p>
        </header>

        <section className="space-y-8">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
            <Card className="bg-[#1A1A1A] border-[#2A2A2A] p-6 space-y-4">
              <div className="flex items-center gap-2 mb-2">
                <Settings2 className="size-4 text-[#D4A574]" />
                <h2 className="text-xs font-bold uppercase tracking-widest text-[#D4A574]">Workspace Configuration</h2>
              </div>
              
              <div className="space-y-4">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-wider text-[#666]">Page Geometry</label>
                  <div className="flex gap-1 bg-[#0D0D0D] p-1 rounded border border-[#2A2A2A]">
                    {(['a4', 'a5'] as const).map(size => (
                      <button 
                        key={size}
                        onClick={() => setPageSize(size)}
                        className={cn("flex-1 py-1.5 text-xs rounded transition-all duration-200", pageSize === size ? "bg-[#D4A574] text-[#1A1A1A] font-bold shadow-lg" : "text-[#666] hover:text-[#E5E5E5]")}>
                        {size.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-wider text-[#666]">Typographic Density</label>
                  <div className="flex gap-1 bg-[#0D0D0D] p-1 rounded border border-[#2A2A2A]">
                    {(['small', 'medium', 'large'] as const).map(size => (
                      <button 
                        key={size}
                        onClick={() => setFontSize(size)}
                        className={cn("flex-1 py-1.5 text-xs capitalize rounded transition-all duration-200", fontSize === size ? "bg-[#D4A574] text-[#1A1A1A] font-bold shadow-lg" : "text-[#666] hover:text-[#E5E5E5]")}>
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </Card>

            <Card className="bg-[#1A1A1A] border-[#2A2A2A] p-6 space-y-4">
               <div className="flex items-center gap-2 mb-2">
                <FileText className="size-4 text-[#D4A574]" />
                <h2 className="text-xs font-bold uppercase tracking-widest text-[#D4A574]">Document Metadata</h2>
              </div>
              <div className="space-y-3">
                <Input 
                  value={title}
                  onChange={e => setTitle(e.target.value)}
                  placeholder="Manuscript Title"
                  className="bg-[#0D0D0D] border-[#2A2A2A] text-sm h-10 focus:ring-1 focus:ring-[#D4A574]"
                />
                <Input 
                  value={subject}
                  onChange={e => setSubject(e.target.value)}
                  placeholder="Primary Tag (e.g. Scientific, Legal)"
                  className="bg-[#0D0D0D] border-[#2A2A2A] text-sm h-10 focus:ring-1 focus:ring-[#D4A574]"
                />
                <Input 
                  value={filename}
                  onChange={e => setFilename(e.target.value)}
                  placeholder="Export Filename"
                  className="bg-[#0D0D0D] border-[#2A2A2A] text-sm h-10 focus:ring-1 focus:ring-[#D4A574]"
                />
              </div>
            </Card>
          </div>

          <div className="relative group">
            <div className="absolute -top-3 left-6 px-2 bg-[#0D0D0D] text-[10px] uppercase tracking-widest text-[#666] z-10">Input Interface</div>
            <Textarea 
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="Inject plain text or markdown here..."
              className="bg-[#1A1A1A] border-[#2A2A2A] text-[#E5E5E5] min-h-[400px] font-body text-base p-8 focus:ring-1 focus:ring-[#D4A574] rounded-xl resize-none shadow-2xl transition-all duration-300 group-focus-within:border-[#D4A574]/40"
            />
            <div className="absolute bottom-4 right-4 flex gap-2">
              <button 
                onClick={handlePaste}
                className="bg-[#0D0D0D] hover:bg-[#2A2A2A] text-[#D4A574] px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 border border-[#2A2A2A] transition-all">
                <Clipboard className="size-3.5" />
                Import
              </button>
              <button 
                onClick={handleClear}
                className="bg-[#0D0D0D] hover:bg-red-900/20 text-[#666] hover:text-red-400 px-4 py-2 rounded-lg text-xs font-bold flex items-center gap-2 border border-[#2A2A2A] transition-all">
                <Trash2 className="size-3.5" />
                Wipe
              </button>
            </div>
            <div className="mt-3 flex justify-between items-center text-[10px] uppercase tracking-widest text-[#444] px-2">
               <span className="flex items-center gap-1.5"><Clock className="size-3" /> {content.length.toLocaleString()} Chars</span>
               <span className="flex items-center gap-1.5"><CheckCircle2 className="size-3" /> Deterministic Pipeline Active</span>
            </div>
          </div>

          <Button 
            onClick={handleFormat}
            disabled={isLoading || !content}
            className="w-full bg-[#D4A574] hover:bg-[#C49564] text-[#1A1A1A] font-black h-14 text-base tracking-widest transition-all duration-300 shadow-xl shadow-[#D4A574]/5">
            {isLoading ? "EXECUTING PIPELINE..." : "REFINING MANUSCRIPT & PREVIEW"}
          </Button>

          {error && (
            <div className="bg-red-950/20 border border-red-500/30 text-red-400 p-4 rounded-xl text-sm flex items-center gap-4">
              <Info className="size-5 shrink-0" />
              {error}
            </div>
          )}
        </section>
      </main>

      {formattedHtml && (
        <section id="output-section" className="pb-32">
          <div className="max-w-[850px] mx-auto px-6 no-print mb-8">
             <Card className="bg-[#1A1A1A] border-[#D4A574]/20 p-6 flex items-center justify-between">
                <div>
                   <p className="text-[#D4A574] text-xs font-bold uppercase tracking-widest">Preview Mode Active</p>
                   <p className="text-[#666] text-[10px] mt-1">Enable "Background Graphics" in browser for ivory page tone.</p>
                </div>
                <div className="flex gap-4">
                   <Button variant="ghost" onClick={() => {
                     navigator.clipboard.writeText(formattedHtml);
                     toast({ title: "HTML Copied", description: "Markup available for external systems." });
                   }} className="text-[#666] hover:text-[#D4A574] text-xs h-8 uppercase tracking-widest">
                     Get Source
                   </Button>
                   <Button variant="ghost" className="text-[#666] hover:text-[#D4A574] text-xs h-8 uppercase tracking-widest">
                     <Maximize2 className="size-3.5 mr-2" />
                     Fullscreen
                   </Button>
                </div>
             </Card>
          </div>

          <div className={cn(
            "document-preview-container mx-auto transition-all duration-500 bg-[#FFFDF7] shadow-[0_40px_100px_rgba(0,0,0,0.6)] relative overflow-hidden",
            pageSize === 'a4' ? "max-w-[800px] min-h-[1130px]" : "max-w-[580px] min-h-[820px]",
            fontSize === 'small' ? "text-[14px]" : fontSize === 'large' ? "text-[17px]" : "text-[15.5px]"
          )}>
            <div className="no-print absolute top-0 left-0 w-full h-[1px] bg-[#D4A574]/30" />
            <div 
              className={cn(
                "document-preview p-16 md:p-24 font-body",
                pageSize === 'a4' ? "pr-24 md:pr-32" : "pr-16 md:pr-20"
              )}
              style={{ lineHeight: fontSize === 'small' ? 1.5 : fontSize === 'large' ? 1.7 : 1.6 }}
              dangerouslySetInnerHTML={{ __html: formattedHtml }} 
            />
          </div>

          <div className="max-w-[850px] mx-auto px-6 mt-12 no-print">
            <Button 
              onClick={handlePrint}
              className="w-full bg-[#D4A574] hover:bg-[#C49564] text-[#1A1A1A] font-black h-16 text-xl rounded-2xl shadow-2xl shadow-[#D4A574]/20 border-4 border-[#1A1A1A]">
              <Download className="mr-3 size-6" />
              EXPORT AS PREMIUM PDF
            </Button>
          </div>
        </section>
      )}

      {isLoading && (
        <div className="fixed inset-0 z-[100] bg-[#0D0D0D]/90 backdrop-blur-md flex flex-col items-center justify-center gap-6">
          <div className="academic-spinner" />
          <p className="text-[#D4A574] text-xs font-bold tracking-[0.4em] uppercase animate-pulse">Running Parsing Pipeline</p>
        </div>
      )}
    </div>
  );
}