import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, ChevronUp, ChevronDown, MessageSquare,
  Eye, Pin, Lock, Pencil, Trash2, Loader2, User, Clock, Share2, X
} from 'lucide-react';
import { toast } from 'sonner';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import CommentSection from '../components/forts/CommentSection';
import fortService from '../services/fortService';
import authService from '../services/authService';

const INK   = '#1a1612';
const CREAM = '#f5f0e8';
const TERRA = '#c0614a';
const MUTED = '#7a6e62';
const FF    = "'DM Sans', sans-serif";

function timeAgo(date) {
  const seconds = Math.floor((new Date() - new Date(date)) / 1000);
  const intervals = { y: 31536000, m: 2592000, d: 86400, h: 3600, min: 60 };
  for (const [unit, s] of Object.entries(intervals)) {
    const i = Math.floor(seconds / s);
    if (i >= 1) return `${i}${unit}`;
  }
  return 'now';
}

/* ── Inline confirm dialog ── */
function DeleteConfirm({ onConfirm, onCancel, deleting }) {
  return (
    <div style={{ position: 'fixed', inset: 0, zIndex: 100, display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 16 }}>
      <div style={{ position: 'absolute', inset: 0, background: 'rgba(26,22,18,.5)', backdropFilter: 'blur(4px)' }} onClick={onCancel} />
      <div style={{
        position: 'relative', width: '100%', maxWidth: 400,
        background: CREAM, border: '1px solid rgba(26,22,18,.12)',
        borderRadius: 10, overflow: 'hidden',
        boxShadow: '0 20px 60px rgba(26,22,18,.2)',
        fontFamily: FF,
      }}>
        <div style={{ background: INK, padding: '16px 20px', display: 'flex', alignItems: 'center', justifyContent: 'space-between' }}>
          <p style={{ fontSize: 14, fontWeight: 600, color: '#f5f0e8', margin: 0 }}>Delete this dispacth?</p>
          <button onClick={onCancel} style={{ background: 'rgba(255,255,255,.08)', border: 'none', borderRadius: 4, width: 26, height: 26, display: 'flex', alignItems: 'center', justifyContent: 'center', cursor: 'pointer', color: 'rgba(245,240,232,.5)' }}>
            <X size={13} />
          </button>
        </div>
        <div style={{ padding: '18px 20px 20px' }}>
          <p style={{ fontSize: 13, color: MUTED, margin: '0 0 18px', lineHeight: 1.55 }}>
            This will permanently remove the post and all its comments. This cannot be undone.
          </p>
          <div style={{ display: 'flex', gap: 8 }}>
            <button onClick={onCancel} disabled={deleting} style={{
              flex: 1, padding: '9px', fontSize: 13, fontWeight: 400,
              color: MUTED, background: '#fff', border: '1px solid rgba(26,22,18,.15)',
              borderRadius: 6, cursor: 'pointer', fontFamily: FF,
            }}>Cancel</button>
            <button onClick={onConfirm} disabled={deleting} style={{
              flex: 1, padding: '9px', fontSize: 13, fontWeight: 500,
              color: '#fff', background: deleting ? '#c0b8b0' : '#a04e3b',
              border: 'none', borderRadius: 6,
              cursor: deleting ? 'not-allowed' : 'pointer',
              display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
              fontFamily: FF, transition: 'background .15s',
            }}>
              {deleting ? <><Loader2 size={13} style={{ animation: 'spin .8s linear infinite' }} /> Deleting…</> : 'Delete post'}
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}

export default function PostDetailPage() {
  const { postId } = useParams();
  const navigate   = useNavigate();

  const [post,          setPost]          = useState(null);
  const [loading,       setLoading]       = useState(true);
  const [voting,        setVoting]        = useState(false);
  const [showConfirm,   setShowConfirm]   = useState(false);
  const [deleting,      setDeleting]      = useState(false);

  useEffect(() => { loadPost(); }, [postId]);

  async function loadPost() {
    setLoading(true);
    try {
      const res = await fortService.getPost(postId);
      setPost(res.data);
    } catch {
      toast.error('Post not found.');
      navigate(-1);
    } finally {
      setLoading(false);
    }
  }

  async function handleVote(voteType) {
    if (!authService.isAuthenticated()) { toast.error('Sign in to vote'); return; }
    if (voting) return;
    setVoting(true);
    try {
      const res = await fortService.votePost(post.id, { voteType });
      setPost(prev => ({ ...prev, upvoteCount: res.data.upvoteCount, downvoteCount: res.data.downvoteCount, userVote: res.data.userVote }));
    } catch {
      toast.error('Vote failed');
    } finally {
      setVoting(false);
    }
  }

  async function handleDelete() {
    setDeleting(true);
    try {
      await fortService.deletePost(post.id);
      toast.success('Post deleted');
      navigate(`/forts/${post.fortName}`, { replace: true });
    } catch (err) {
      toast.error(err?.response?.data?.message || 'Delete failed');
      setDeleting(false);
      setShowConfirm(false);
    }
  }

  if (loading) return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: CREAM }}>
      <Header variant="solid" />
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <Loader2 size={22} color={TERRA} style={{ animation: 'spin .8s linear infinite' }} />
      </div>
      <style>{`@keyframes spin { to { transform: rotate(360deg); } }`}</style>
    </div>
  );

  if (!post) return null;

  const score = (post.upvoteCount || 0) - (post.downvoteCount || 0);

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600;9..40,700&display=swap');
        *, *::before, *::after { box-sizing: border-box; }
        body { background: ${CREAM}; font-family: ${FF}; -webkit-font-smoothing: antialiased; }
        @keyframes spin { to { transform: rotate(360deg); } }
      `}</style>

      {showConfirm && (
        <DeleteConfirm
          onConfirm={handleDelete}
          onCancel={() => setShowConfirm(false)}
          deleting={deleting}
        />
      )}

      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', background: CREAM, color: INK, fontFamily: FF }}>
        <Header variant="solid" />

        <main style={{ flex: 1, marginTop: 68 }}>

          {/* Breadcrumb */}
          <div style={{ maxWidth: 720, margin: '0 auto', padding: '24px 24px 0' }}>
            <button
              onClick={() => navigate(`/forts/${post.fortName}`)}
              style={{
                display: 'inline-flex', alignItems: 'center', gap: 6,
                fontSize: 10, fontWeight: 700, textTransform: 'uppercase',
                letterSpacing: '0.14em', color: MUTED, background: 'none',
                border: 'none', cursor: 'pointer', padding: 0, fontFamily: FF,
                transition: 'color .15s',
              }}
              onMouseEnter={e => e.currentTarget.style.color = TERRA}
              onMouseLeave={e => e.currentTarget.style.color = MUTED}
            >
              <ArrowLeft size={11} /> {post.fortDisplayName}
            </button>
          </div>

          <section style={{ padding: '20px 24px 60px' }}>
            <div style={{ maxWidth: 720, margin: '0 auto' }}>

              {/* Post card */}
              <div style={{ background: '#fff', border: '1px solid rgba(26,22,18,.1)', borderRadius: 10, overflow: 'hidden', marginBottom: 32 }}>
                <div style={{ display: 'flex' }}>

                  {/* Vote column */}
                  <div style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 6,
                    padding: '20px 12px', background: '#faf8f5',
                    borderRight: '1px solid rgba(26,22,18,.06)', minWidth: 48,
                  }}>
                    <button onClick={() => handleVote('UPVOTE')} disabled={voting} style={{
                      background: 'none', border: 'none', cursor: voting ? 'not-allowed' : 'pointer', padding: 4,
                      color: post.userVote === 'UPVOTE' ? TERRA : MUTED,
                      transition: 'color .15s',
                    }}>
                      <ChevronUp size={20} strokeWidth={2.5} />
                    </button>
                    <span style={{ fontSize: 13, fontWeight: 700, color: post.userVote === 'UPVOTE' ? TERRA : INK, fontVariantNumeric: 'tabular-nums' }}>
                      {score}
                    </span>
                    <button onClick={() => handleVote('DOWNVOTE')} disabled={voting} style={{
                      background: 'none', border: 'none', cursor: voting ? 'not-allowed' : 'pointer', padding: 4,
                      color: post.userVote === 'DOWNVOTE' ? INK : MUTED,
                      transition: 'color .15s',
                    }}>
                      <ChevronDown size={20} strokeWidth={2.5} />
                    </button>
                  </div>

                  {/* Content */}
                  <div style={{ flex: 1, padding: '24px 28px' }}>

                    {/* Meta */}
                    <div style={{ display: 'flex', alignItems: 'center', gap: 12, marginBottom: 14, flexWrap: 'wrap' }}>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 500, color: MUTED, fontFamily: FF }}>
                        <User size={11} style={{ opacity: .6 }} />
                        {post.isAnonymous ? 'Anonymous' : post.authorName}
                      </span>
                      <span style={{ color: 'rgba(26,22,18,.2)', fontSize: 12 }}>·</span>
                      <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 500, color: MUTED, fontFamily: FF }}>
                        <Clock size={11} style={{ opacity: .6 }} />
                        {timeAgo(post.createdAt)}
                      </span>
                      {post.isEdited && (
                        <span style={{ fontSize: 10, color: MUTED, opacity: .5, fontFamily: FF }}>edited</span>
                      )}
                    </div>

                    {/* Title */}
                    <h1 style={{ fontSize: 'clamp(20px,3vw,26px)', fontWeight: 700, color: INK, margin: '0 0 16px', lineHeight: 1.2, letterSpacing: '-0.02em', fontFamily: FF }}>
                      {post.isPinned && <Pin size={16} style={{ display: 'inline', color: TERRA, marginRight: 6, verticalAlign: 'middle' }} />}
                      {post.isLocked && <Lock size={16} style={{ display: 'inline', color: MUTED, marginRight: 6, verticalAlign: 'middle' }} />}
                      {post.title}
                    </h1>

                    {/* Body */}
                    <div style={{ fontSize: 14, lineHeight: 1.75, color: '#3d352d', whiteSpace: 'pre-wrap', marginBottom: 24, fontFamily: FF, fontWeight: 400 }}>
                      {post.content}
                    </div>

                    {/* Action row */}
                    <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', flexWrap: 'wrap', gap: 12, paddingTop: 16, borderTop: '1px solid rgba(26,22,18,.06)' }}>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 16 }}>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: MUTED, fontFamily: FF }}>
                          <MessageSquare size={13} style={{ opacity: .6 }} /> {post.commentCount || 0} Comments
                        </span>
                        <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, fontSize: 11, fontWeight: 600, textTransform: 'uppercase', letterSpacing: '0.08em', color: MUTED, fontFamily: FF }}>
                          <Eye size={13} style={{ opacity: .6 }} /> {post.viewCount || 0} Views
                        </span>
                      </div>

                      <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                        {post.isAuthor ? (
                          <>
                            <button
                              onClick={() => navigate(`/forts/${post.fortName}/edit-post/${post.id}`)}
                              style={{
                                display: 'inline-flex', alignItems: 'center', gap: 5,
                                padding: '6px 12px', fontSize: 11, fontWeight: 600,
                                textTransform: 'uppercase', letterSpacing: '0.08em',
                                color: TERRA, background: 'none',
                                border: '1px solid rgba(192,97,74,.25)',
                                borderRadius: 5, cursor: 'pointer', fontFamily: FF,
                                transition: 'background .15s',
                              }}
                              onMouseEnter={e => e.currentTarget.style.background = 'rgba(192,97,74,.06)'}
                              onMouseLeave={e => e.currentTarget.style.background = 'none'}
                            >
                              <Pencil size={11} /> Edit
                            </button>
                            {/* Delete — uses custom dialog, NOT window.confirm */}
                            <button
                              onClick={() => setShowConfirm(true)}
                              style={{
                                display: 'inline-flex', alignItems: 'center', gap: 5,
                                padding: '6px 12px', fontSize: 11, fontWeight: 600,
                                textTransform: 'uppercase', letterSpacing: '0.08em',
                                color: '#a04e3b', background: 'none',
                                border: '1px solid rgba(160,78,59,.25)',
                                borderRadius: 5, cursor: 'pointer', fontFamily: FF,
                                transition: 'background .15s',
                              }}
                              onMouseEnter={e => e.currentTarget.style.background = 'rgba(160,78,59,.06)'}
                              onMouseLeave={e => e.currentTarget.style.background = 'none'}
                            >
                              <Trash2 size={11} /> Delete
                            </button>
                          </>
                        ) : (
                          <button style={{
                            display: 'inline-flex', alignItems: 'center', gap: 5,
                            padding: '6px 14px', fontSize: 11, fontWeight: 600,
                            textTransform: 'uppercase', letterSpacing: '0.08em',
                            color: TERRA, background: 'none',
                            border: '1px solid rgba(192,97,74,.3)',
                            borderRadius: 5, cursor: 'pointer', fontFamily: FF,
                            transition: 'all .15s',
                          }}
                            onMouseEnter={e => { e.currentTarget.style.background = TERRA; e.currentTarget.style.color = '#fff'; }}
                            onMouseLeave={e => { e.currentTarget.style.background = 'none'; e.currentTarget.style.color = TERRA; }}
                          >
                            <Share2 size={11} /> Share
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              </div>

              {/* Comments */}
              <CommentSection postId={post.id} isLocked={post.isLocked} />
            </div>
          </section>
        </main>

        <Footer />
      </div>
    </>
  );
}