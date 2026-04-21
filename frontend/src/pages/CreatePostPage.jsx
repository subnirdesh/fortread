import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import { ArrowLeft, Loader2, BookOpen, PenTool, EyeOff } from 'lucide-react';
import { toast } from 'sonner';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import fortService from '../services/fortService';

const CreatePostPage = () => {
  const { fortName, postId } = useParams();
  const navigate  = useNavigate();
  const isEditing = !!postId;

  const [loading,     setLoading]     = useState(false);
  const [loadingPost, setLoadingPost] = useState(isEditing);
  const [formData, setFormData] = useState({
    title:         '',
    content:       '',
    googleBooksId: '',
    isAnonymous:   false,
  });

  // Load existing post when editing
  useEffect(() => {
    if (!isEditing) return;
    setLoadingPost(true);
    fortService.getPost(postId)
      .then(res => {
        const post = res.data || res;
        setFormData({
          title:         post.title         || '',
          content:       post.content       || '',
          googleBooksId: post.googleBooksId || '',
          isAnonymous:   post.isAnonymous   || false,
        });
      })
      .catch(() => {
        toast.error('Could not load post');
        navigate(-1);
      })
      .finally(() => setLoadingPost(false));
  }, [postId]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setLoading(true);
    try {
      if (isEditing) {
        await fortService.updatePost(postId, formData);
        toast.success('Post updated.');
        navigate(`/forts/posts/${postId}`, { replace: true });
      } else {
        const response = await fortService.createPost(fortName, formData);
        toast.success('Post published.');
        navigate(`/forts/posts/${response.data.id}`, { replace: true });
      }
    } catch (error) {
      toast.error(error.response?.data?.message || (isEditing ? 'Failed to update' : 'Failed to publish'));
    } finally {
      setLoading(false);
    }
  };

  if (loadingPost) {
    return (
      <div className="flex min-h-screen flex-col bg-[#f5f0e8] font-sans">
        <Header variant="solid" />
        <div className="flex-1 flex items-center justify-center">
          <Loader2 className="h-6 w-6 animate-spin text-[#c0614a]" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-[#f5f0e8] font-sans text-[#1a1612]">
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&display=swap');
        textarea::-webkit-scrollbar { width: 6px; }
        textarea::-webkit-scrollbar-track { background: transparent; }
        textarea::-webkit-scrollbar-thumb { background: rgba(26,22,18,.2); border-radius: 4px; }
        .cp-checkbox {
          width: 16px; height: 16px; border: 1.5px solid rgba(26,22,18,.3);
          background: #fff; cursor: pointer; appearance: none; flex-shrink: 0;
          position: relative;
          transition: background .15s, border-color .15s;
        }
        .cp-checkbox:checked { background: #1a1612; border-color: #1a1612; }
        .cp-checkbox:checked::after {
          content: ''; position: absolute;
          left: 4px; top: 1px;
          width: 4px; height: 8px;
          border: 2px solid #fff; border-top: none; border-left: none;
          transform: rotate(45deg);
        }
      `}</style>

      <Header variant="solid" />

      <main className="flex-1 mt-16 py-12 px-6">

        {/* Header */}
        <section className="max-w-3xl mx-auto mb-8">
          <button
            onClick={() => navigate(isEditing ? `/forts/posts/${postId}` : `/forts/${fortName}`)}
            className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#7a6e62] hover:text-[#c0614a] transition-colors mb-8"
          >
            <ArrowLeft size={14} />
            {isEditing ? 'Back to post' : 'Return to fort'}
          </button>

          <div className="flex items-center gap-3 mb-2">
            <PenTool size={18} className="text-[#c0614a]" />
            <span className="text-[10px] font-bold uppercase tracking-[0.15em] text-[#c0614a]">
              {isEditing ? 'Edit post' : 'Compose'}
            </span>
          </div>
          <h1 className="font-sans text-4xl md:text-5xl font-bold text-[#1a1612] tracking-tight leading-tight">
            {isEditing ? 'Edit your post' : 'New post'}
          </h1>
          <p className="mt-2 text-[14px] text-[#7a6e62] max-w-lg leading-relaxed">
            {isEditing
              ? 'Update your post below. Changes are saved immediately.'
              : 'Share your thoughts, pose a question, or spark a discussion.'}
          </p>
        </section>

        {/* Form */}
        <section className="max-w-3xl mx-auto">
          <div className="bg-white border border-[#1a1612]/10 rounded-sm shadow-[0_12px_40px_rgba(26,22,18,0.06)] relative overflow-hidden">

            <div className="absolute top-0 left-0 right-0 h-[3px] bg-[#c0614a]" />

            <form onSubmit={handleSubmit} className="p-8 md:p-12 space-y-8">

              {/* Title */}
              <div>
                <label htmlFor="title" className="block text-[11px] font-bold uppercase tracking-widest text-[#7a6e62] mb-3">
                  Title <span style={{ color: '#c0614a' }}>*</span>
                </label>
                <input
                  id="title"
                  type="text"
                  value={formData.title}
                  onChange={e => setFormData(f => ({ ...f, title: e.target.value }))}
                  placeholder="What's this post about?"
                  required minLength={3} maxLength={300}
                  style={{
                    width: '100%', fontSize: 24, fontWeight: 700,
                    fontFamily: "'DM Sans', sans-serif",
                    color: '#1a1612', background: 'transparent',
                    border: 'none', borderBottom: '1px solid rgba(26,22,18,.2)',
                    padding: '8px 0', outline: 'none', letterSpacing: '-0.01em',
                    transition: 'border-color .2s',
                  }}
                  onFocus={e => e.target.style.borderBottomColor = '#c0614a'}
                  onBlur={e => e.target.style.borderBottomColor = 'rgba(26,22,18,.2)'}
                />
                <p className={`mt-2 text-[10px] font-medium tracking-wider uppercase text-right ${formData.title.length > 280 ? 'text-[#c0614a]' : 'text-[#7a6e62]/60'}`}>
                  {formData.title.length} / 300
                </p>
              </div>

              {/* Content */}
              <div>
                <label htmlFor="content" className="block text-[11px] font-bold uppercase tracking-widest text-[#7a6e62] mb-3">
                  Content <span style={{ color: '#c0614a' }}>*</span>
                </label>
                <textarea
                  id="content"
                  value={formData.content}
                  onChange={e => setFormData(f => ({ ...f, content: e.target.value }))}
                  placeholder="Write your thoughts here…"
                  required minLength={1} maxLength={40000}
                  style={{
                    width: '100%', minHeight: 320, fontSize: 15, lineHeight: 1.75,
                    fontFamily: "'DM Sans', sans-serif", fontWeight: 400,
                    color: '#1a1612', background: '#faf8f5',
                    border: '1px solid rgba(26,22,18,.1)', padding: '16px',
                    outline: 'none', resize: 'vertical',
                    transition: 'border-color .2s, box-shadow .2s',
                  }}
                  onFocus={e => { e.target.style.borderColor = '#c0614a'; e.target.style.boxShadow = '0 0 0 3px rgba(192,97,74,.08)'; }}
                  onBlur={e => { e.target.style.borderColor = 'rgba(26,22,18,.1)'; e.target.style.boxShadow = 'none'; }}
                />
                <p className="mt-2 text-[10px] font-medium tracking-wider uppercase text-right text-[#7a6e62]/60">
                  {formData.content.length.toLocaleString()} / 40,000
                </p>
              </div>

              {/* Book reference */}
              <div className="p-5 bg-[#ede6d6]/50 border border-[#1a1612]/5">
                <label htmlFor="googleBooksId" className="flex items-center gap-2 text-[11px] font-bold uppercase tracking-widest text-[#1a1612] mb-3">
                  <BookOpen className="h-3.5 w-3.5 text-[#c0614a]" />
                  Book reference
                  <span className="text-[#7a6e62] font-normal tracking-normal normal-case ml-1">(optional)</span>
                </label>
                <input
                  id="googleBooksId"
                  type="text"
                  value={formData.googleBooksId}
                  onChange={e => setFormData(f => ({ ...f, googleBooksId: e.target.value }))}
                  placeholder="Paste Google Books ID here"
                  style={{
                    width: '100%', padding: '9px 12px', fontSize: 13,
                    fontFamily: "'DM Sans', sans-serif", color: '#1a1612',
                    background: '#fff', border: '1px solid rgba(26,22,18,.12)',
                    outline: 'none', transition: 'border-color .2s',
                  }}
                  onFocus={e => e.target.style.borderColor = '#c0614a'}
                  onBlur={e => e.target.style.borderColor = 'rgba(26,22,18,.12)'}
                />
              </div>

              {/* Footer actions */}
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-6 pt-6 border-t border-[#1a1612]/10">

                {/* Anonymous */}
                <label className="flex items-center gap-3 cursor-pointer">
                  <input
                    type="checkbox"
                    className="cp-checkbox"
                    checked={formData.isAnonymous}
                    onChange={e => setFormData(f => ({ ...f, isAnonymous: e.target.checked }))}
                  />
                  <span className="flex items-center gap-1.5 text-[13px] font-medium text-[#1a1612]">
                    <EyeOff size={13} className="text-[#7a6e62]" />
                    Post anonymously
                  </span>
                </label>

                <div className="flex gap-3 w-full sm:w-auto">
                  <button
                    type="button"
                    onClick={() => navigate(isEditing ? `/forts/posts/${postId}` : `/forts/${fortName}`)}
                    className="flex-1 sm:flex-none h-11 px-6 border border-[rgba(26,22,18,0.12)] text-[#7a6e62] hover:text-[#1a1612] hover:bg-[#ede6d6] bg-transparent text-[11px] font-bold uppercase tracking-widest transition-colors"
                  >
                    {isEditing ? 'Cancel' : 'Discard'}
                  </button>
                  <button
                    type="submit"
                    disabled={loading || !formData.title.trim() || !formData.content.trim()}
                    className="flex-1 sm:flex-none h-11 px-8 bg-[#c0614a] hover:bg-[#a04e3b] text-white text-[11px] font-bold uppercase tracking-widest transition-all shadow-[0_4px_12px_rgba(192,97,74,0.25)] disabled:opacity-50 disabled:cursor-not-allowed flex items-center justify-center gap-2"
                  >
                    {loading
                      ? <><Loader2 className="h-4 w-4 animate-spin" />{isEditing ? 'Saving…' : 'Publishing…'}</>
                      : isEditing ? 'Save changes' : 'Publish'
                    }
                  </button>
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