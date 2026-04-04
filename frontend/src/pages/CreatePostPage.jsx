import React, { useState } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, BookOpen, PenTool, EyeOff } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Checkbox } from '@/components/ui/checkbox';
import { toast } from 'sonner';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import fortService from '../services/fortService';

/* ═══════════════════════════════════════════════════════
   fortread — CreatePostPage
   Design language: worn literary journal × modern web
   Ink navy + warm cream + terracotta
   Fonts: Lora (Subtle Serif) + Inter (Clean Sans)
════════════════════════════════════════════════════════ */

const CreatePostPage = () => {
  const { fortName } = useParams();
  const navigate = useNavigate();
  
  const [loading, setLoading] = useState(false);
  const [formData, setFormData] = useState({
    title: '',
    content: '',
    googleBooksId: '',
    isAnonymous: false,
  });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);

    try {
      const response = await fortService.createPost(fortName, formData);
      toast.success('Dispatch published to the archives.');
      navigate(`/forts/posts/${response.data.id}`);
    } catch (error) {
      toast.error(error.response?.data?.message || 'Failed to publish dispatch');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f0e8] font-sans text-[#1a1612]">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=Inter:wght@300;400;500;600;700&family=Lora:ital,wght@0,400;0,500;0,600;0,700;1,400;1,500&display=swap');
        
        /* Custom Scrollbar for Textarea */
        textarea::-webkit-scrollbar { width: 6px; }
        textarea::-webkit-scrollbar-track { background: transparent; }
        textarea::-webkit-scrollbar-thumb { background: rgba(26,22,18,.2); border-radius: 4px; }
        textarea::-webkit-scrollbar-thumb:hover { background: rgba(26,22,18,.4); }
      `}</style>

      <Header variant="solid" />

      <main className="flex-1 mt-16 py-12 px-6">
        
        {/* Header Section */}
        <section className="max-w-3xl mx-auto mb-8">
          <button
            onClick={() => navigate(`/forts/${fortName}`)}
            className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#7a6e62] hover:text-[#c0614a] transition-colors mb-8"
          >
            <ArrowLeft size={14} />
            Return to Fort
          </button>

          <div className="flex items-center gap-3 mb-2">
            <PenTool size={20} className="text-[#c0614a]" />
            <span className="inline-block text-[10px] font-bold uppercase tracking-[0.15em] text-[#c0614a]">
              Compose
            </span>
          </div>
          <h1 className="font-serif text-4xl md:text-5xl font-bold text-[#1a1612]">
            Publish a <em className="text-[#c0614a] font-normal italic">Dispatch</em>
          </h1>
          <p className="mt-3 text-[15px] text-[#7a6e62] max-w-lg leading-relaxed">
            Share your thoughts, pose a question, or spark a discussion with the members of this fort.
          </p>
        </section>

        {/* Form Section */}
        <section className="max-w-3xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="bg-white border border-[#1a1612]/10 rounded-sm shadow-[0_12px_40px_rgba(26,22,18,0.06)] relative overflow-hidden">
            
            {/* Top Terracotta Hairline */}
            <div className="absolute top-0 left-0 right-0 h-[3px] bg-[#c0614a]" />

            <form onSubmit={handleSubmit} className="p-8 md:p-12 space-y-8">
              
              {/* Title Input */}
              <div>
                <Label htmlFor="title" className="block text-[11px] font-bold uppercase tracking-widest text-[#7a6e62] mb-3">
                  Title of your dispatch
                </Label>
                <Input
                  id="title"
                  value={formData.title}
                  onChange={(e) => setFormData({ ...formData, title: e.target.value })}
                  placeholder="E.g., Thoughts on the ending of..."
                  required
                  minLength={3}
                  maxLength={300}
                  className="font-serif text-2xl md:text-3xl h-auto py-3 px-0 border-0 border-b border-[#1a1612]/20 rounded-none focus-visible:ring-0 focus-visible:border-[#c0614a] bg-transparent text-[#1a1612] placeholder:text-[#1a1612]/30 placeholder:font-serif shadow-none transition-colors"
                />
                <p className={`mt-2 text-[10px] font-medium tracking-wider uppercase text-right ${formData.title.length > 280 ? 'text-[#c0614a]' : 'text-[#7a6e62]/60'}`}>
                  {formData.title.length} / 300
                </p>
              </div>

              {/* Content Textarea */}
              <div>
                <Label htmlFor="content" className="block text-[11px] font-bold uppercase tracking-widest text-[#7a6e62] mb-3">
                  The Manuscript
                </Label>
                <Textarea
                  id="content"
                  value={formData.content}
                  onChange={(e) => setFormData({ ...formData, content: e.target.value })}
                  placeholder="Write your thoughts here. The ink is yours..."
                  required
                  minLength={1}
                  maxLength={40000}
                  className="min-h-[360px] text-[15px] leading-relaxed p-4 bg-[#faf8f5] border border-[#1a1612]/10 rounded-sm focus-visible:ring-1 focus-visible:ring-[#c0614a] focus-visible:border-[#c0614a] text-[#1a1612] placeholder:text-[#7a6e62]/50 shadow-inner resize-y transition-all"
                />
                <p className="mt-2 text-[10px] font-medium tracking-wider uppercase text-right text-[#7a6e62]/60">
                  {formData.content.length.toLocaleString()} / 40,000 words
                </p>
              </div>

              {/* Book Reference (Optional) */}
              <div className="p-5 bg-[#ede6d6]/50 border border-[#1a1612]/5 rounded-sm">
                <Label htmlFor="googleBooksId" className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#1a1612] mb-3">
                  <BookOpen className="h-3.5 w-3.5 text-[#c0614a]" />
                  Attach Book Reference <span className="text-[#7a6e62] font-normal tracking-normal normal-case ml-1">(Optional)</span>
                </Label>
                <Input
                  id="googleBooksId"
                  value={formData.googleBooksId}
                  onChange={(e) => setFormData({ ...formData, googleBooksId: e.target.value })}
                  placeholder="Paste Google Books ID here"
                  className="h-11 bg-white border-[#1a1612]/10 rounded-sm focus-visible:ring-[#c0614a] focus-visible:border-[#c0614a] shadow-sm"
                />
              </div>

              {/* Action Bar (Anonymous + Buttons) */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pt-6 border-t border-[#1a1612]/10">
                
                {/* Anonymous Posting */}
                <div className="flex items-center space-x-3">
                  <Checkbox
                    id="anonymous"
                    checked={formData.isAnonymous}
                    onCheckedChange={(checked) => 
                      setFormData({ ...formData, isAnonymous: checked })
                    }
                    className="border-[#1a1612]/30 data-[state=checked]:bg-[#1a1612] data-[state=checked]:border-[#1a1612]"
                  />
                  <label
                    htmlFor="anonymous"
                    className="flex items-center gap-1.5 text-sm font-medium text-[#1a1612] cursor-pointer"
                  >
                    <EyeOff size={14} className="text-[#7a6e62]" />
                    Publish Anonymously
                  </label>
                </div>

                {/* Actions */}
                <div className="flex gap-3 w-full sm:w-auto">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => navigate(`/forts/${fortName}`)}
                    className="flex-1 sm:flex-none h-12 px-6 rounded-sm border border-[rgba(26,22,18,0.1)] text-[#7a6e62] hover:text-[#1a1612] hover:bg-[#ede6d6] bg-transparent text-[11px] font-bold uppercase tracking-widest transition-colors"
                  >
                    Discard
                  </Button>
                  <Button
                    type="submit"
                    disabled={loading || !formData.title.trim() || !formData.content.trim()}
                    className="flex-1 sm:flex-none h-12 px-8 rounded-sm bg-[#c0614a] hover:bg-[#a04e3b] text-white text-[11px] font-bold uppercase tracking-widest transition-all shadow-[0_4px_12px_rgba(192,97,74,0.25)] hover:shadow-[0_6px_16px_rgba(192,97,74,0.35)] disabled:bg-[#c0614a]/50 disabled:shadow-none disabled:cursor-not-allowed hover:-translate-y-[1px]"
                  >
                    {loading ? (
                      <>
                        <Loader2 className="h-4 w-4 animate-spin mr-2" />
                        Sealing...
                      </>
                    ) : (
                      'Publish'
                    )}
                  </Button>
                </div>

              </div>
            </form>
          </div>
        </section>
      </main>

      <Footer />
    </div>
  );
};

export default CreatePostPage;