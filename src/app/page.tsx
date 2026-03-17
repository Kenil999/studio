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
  Layout,
  Globe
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
  
  // Persistence
  useEffect(() => {
    const savedSize = localStorage.getItem('t2p_page_size');
    const savedDraft = localStorage.getItem('t2p_last_draft');
    if (savedSize === 'a4' || savedSize === 'a5') setPageSize(savedSize);
    if (savedDraft) setContent(savedDraft);
  }, []);

  useEffect(() => {
    localStorage.setItem('t2p_page_size', pageSize);
    if (content) localStorage.setItem('t2p_last_draft', content);
  }, [pageSize, content]);

  const handleFormat = () => {
    if (!content.trim()) {
      setError('Content required for processing.');
      return;
    }
    setError('');
    setIsLoading(true);

    setTimeout(() => {
      try {
        const html = parseTextToHtml(content, { title, subject });
        setFormattedHtml(html);
        setIsLoading(false);
        toast({ title: "Document Refined", description: "Manuscript prepared for final export." });
        
        setTimeout(() => {
          document.getElementById('output-section')?.scrollIntoView({ behavior: 'smooth' });
        }, 100);
      } catch (err) {
        setError('Engine failure during parsing.');
        setIsLoading(false);
      }
    }, 600);
  };

  const handleDownloadStandalone = () => {
    const styles = Array.from(document.querySelectorAll('style'))
      .map(s => s.innerHTML)
      .join('\n');
    
    const standalone = `
<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>${title || 'Exported Document'}</title>
    <link href="https://fonts.googleapis.com/css2?family=Crimson+Pro:ital,wght@0,400;0,600;1,400;1,600&family=Source+Sans+3:wght@400;600;700&family=JetBrains+Mono:wght@400&display=swap" rel="stylesheet">
    <style>
      ${styles}
      body { background: #FFFDF7; color: #2D2D2D; margin: 0; padding: 50px; font-family: 'Crimson Pro', serif; }
      .container { max-width: 800px; margin: 0 auto; }
    </style>
</head>
<body>
    <div class="container document-preview">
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
    URL.revokeObjectURL(url);
    toast({ title: "Portable File Generated", description: "Standalone HTML document downloaded." });
  };

  const handlePrint = () => {
    const originalTitle = document.title;
    document.title = (filename || title || 'Formatted_Document').trim();
    window.print();
    window.addEventListener('afterprint', () => { document.title = originalTitle; }, { once: true });
  };

  return (
    <div className="min-h-screen bg-[#0D0D0D] text-[#E5E5E5] font-headline">
      <style dangerouslySetInnerHTML={{ __html: `
        @page { size: ${pageSize.toUpperCase()}; margin: 20mm; }
        @media print {
          body { background: white !important; }
          .document-preview-container { box-shadow: none !important; width: 100% !important; max-width: none !important; margin: 0 !important; }
          .no-print { display: none !important; }
        }
      `}} />

      <main className="max-w-[850px] mx-auto px-6 py-20 no-print">
        <header className="mb-16 text-center">
          <h1 className="text-6xl font-black text-primary mb-2 tracking-tighter">TEXT2PDF</h1>
          <p className="text-[#666] text-[10px] uppercase tracking-[0.5em] font-bold">Standard Engineering & Academic Document Pipeline</p>
        </header>

        <section className="space-y-10">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-10">
            <Card className="bg-[#1A1A1A] border-[#2A2A2A] p-8 space-y-6">
              <div className="flex items-center gap-3">
                <Settings2 className="size-4 text-primary" />
                <h2 className="text-xs font-black uppercase tracking-widest text-primary">Pipeline Config</h2>
              </div>
              <div className="space-y-5">
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-wider text-[#666] font-bold">Geometry</label>
                  <div className="flex gap-1 bg-[#0D0D0D] p-1 rounded-lg border border-[#2A2A2A]">
                    {(['a4', 'a5'] as const).map(size => (
                      <button key={size} onClick={() => setPageSize(size)} className={cn("flex-1 py-2 text-xs rounded transition-all", pageSize === size ? "bg-primary text-[#1A1A1A] font-black" : "text-[#666] hover:text-[#E5E5E5]")}>
                        {size.toUpperCase()}
                      </button>
                    ))}
                  </div>
                </div>
                <div className="space-y-2">
                  <label className="text-[10px] uppercase tracking-wider text-[#666] font-bold">Scale</label>
                  <div className="flex gap-1 bg-[#0D0D0D] p-1 rounded-lg border border-[#2A2A2A]">
                    {(['small', 'medium', 'large'] as const).map(size => (
                      <button key={size} onClick={() => setFontSize(size)} className={cn("flex-1 py-2 text-xs capitalize rounded transition-all", fontSize === size ? "bg-primary text-[#1A1A1A] font-black" : "text-[#666] hover:text-[#E5E5E5]")}>
                        {size}
                      </button>
                    ))}
                  </div>
                </div>
              </div>
            </Card>

            <Card className="bg-[#1A1A1A] border-[#2A2A2A] p-8 space-y-6">
               <div className="flex items-center gap-3">
                <FileText className="size-4 text-primary" />
                <h2 className="text-xs font-black uppercase tracking-widest text-primary">Document Tags</h2>
              </div>
              <div className="space-y-4">
                <Input value={title} onChange={e => setTitle(e.target.value)} placeholder="Manuscript Title" className="bg-[#0D0D0D] border-[#2A2A2A] h-11 text-sm focus:ring-1 focus:ring-primary" />
                <Input value={subject} onChange={e => setSubject(e.target.value)} placeholder="Subject Area" className="bg-[#0D0D0D] border-[#2A2A2A] h-11 text-sm focus:ring-1 focus:ring-primary" />
                <Input value={filename} onChange={e => setFilename(e.target.value)} placeholder="Export Alias" className="bg-[#0D0D0D] border-[#2A2A2A] h-11 text-sm focus:ring-1 focus:ring-primary" />
              </div>
            </Card>
          </div>

          <div className="relative">
            <Textarea 
              value={content}
              onChange={e => setContent(e.target.value)}
              placeholder="Inject raw text or markdown content..."
              className="bg-[#1A1A1A] border-[#2A2A2A] text-[#E5E5E5] min-h-[450px] font-body text-lg p-10 focus:ring-2 focus:ring-primary/20 rounded-2xl resize-none shadow-3xl"
            />
            <div className="absolute bottom-6 right-6 flex gap-3">
              <button onClick={() => navigator.clipboard.readText().then(setContent)} className="bg-[#0D0D0D] hover:bg-[#2A2A2A] text-primary px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest border border-[#2A2A2A] transition-all">Import</button>
              <button onClick={() => { setContent(''); setTitle(''); setSubject(''); }} className="bg-[#0D0D0D] hover:bg-red-950/20 text-[#444] hover:text-red-400 px-5 py-2.5 rounded-xl text-[10px] font-black uppercase tracking-widest border border-[#2A2A2A] transition-all">Reset</button>
            </div>
          </div>

          <Button 
            onClick={handleFormat}
            disabled={isLoading || !content}
            className="w-full bg-primary hover:bg-primary/90 text-[#1A1A1A] font-black h-16 text-lg tracking-widest rounded-2xl shadow-2xl shadow-primary/5">
            {isLoading ? "EXECUTING PHASE PIPELINE..." : "INITIATE REFINEMENT ENGINE"}
          </Button>

          {error && <div className="bg-red-950/20 border border-red-500/30 text-red-400 p-5 rounded-2xl text-sm font-bold flex items-center gap-4 animate-in fade-in slide-in-from-top-2">{error}</div>}
        </section>
      </main>

      {formattedHtml && (
        <section id="output-section" className="pb-40 animate-in fade-in duration-700">
          <div className="max-w-[900px] mx-auto px-6 no-print mb-12">
             <Card className="bg-[#1A1A1A] border-primary/20 p-8 flex items-center justify-between rounded-2xl shadow-2xl">
                <div>
                   <p className="text-primary text-xs font-black uppercase tracking-[0.2em]">Preview Active</p>
                   <p className="text-[#666] text-[10px] font-medium mt-1 uppercase tracking-widest">Premium Tyopgraphy & Asymmetric Margins Applied</p>
                </div>
                <div className="flex gap-4">
                   <Button variant="ghost" onClick={handleDownloadStandalone} className="text-[#666] hover:text-primary text-[10px] font-black uppercase tracking-widest h-10">
                     <Globe className="size-3.5 mr-2" />
                     Standalone HTML
                   </Button>
                   <Button variant="ghost" onClick={handlePrint} className="text-[#666] hover:text-primary text-[10px] font-black uppercase tracking-widest h-10">
                     <Download className="size-3.5 mr-2" />
                     Export PDF
                   </Button>
                </div>
             </Card>
          </div>

          <div className={cn(
            "document-preview-container mx-auto transition-all duration-700 bg-white relative overflow-hidden",
            pageSize === 'a4' ? "max-w-[850px] min-h-[1130px]" : "max-w-[620px] min-h-[850px]",
            fontSize === 'small' ? "text-[14px]" : fontSize === 'large' ? "text-[18px]" : "text-[16px]"
          )}>
            <div 
              className={cn(
                "document-preview p-20 md:p-32 font-body",
                pageSize === 'a4' ? "pr-32 md:pr-40" : "pr-24 md:pr-32" // Asymmetric margin for binding
              )}
              style={{ lineHeight: 1.6 }}
              dangerouslySetInnerHTML={{ __html: formattedHtml }} 
            />
          </div>
        </section>
      )}

      {isLoading && (
        <div className="fixed inset-0 z-[200] bg-[#0D0D0D]/95 backdrop-blur-xl flex flex-col items-center justify-center gap-8">
          <div className="academic-spinner" />
          <p className="text-primary text-[10px] font-black tracking-[0.6em] uppercase animate-pulse">Running Multi-Phase Parser</p>
        </div>
      )}
    </div>
  );
}