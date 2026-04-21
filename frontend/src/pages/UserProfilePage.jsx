import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  Mail, Shield, Calendar, BookOpen, Users, Edit3,
  Check, X, Loader2, MessageSquare,
  ChevronUp, ChevronDown, Pin, Lock, Eye, ArrowRight,
  FileText, MessagesSquare, Compass
} from 'lucide-react';
import { toast } from 'sonner';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import authService from '../services/authService';
import apiClient from '../services/apiClient';
import fortService from '../services/fortService';

/* ═══════════════════════════════════════════════
   fortread — ProfilePage
   Design language: ink / cream / terracotta
   DM Sans only, no gradients, no italic display font
════════════════════════════════════════════════ */

const profileService = {
  getProfile:    async ()     => (await apiClient.get('/users/me')).data.data,
  updateProfile: async (data) => (await apiClient.put('/users/me', data)).data.data,
};

const ROLE_META = {
  ADMIN:     { label: 'Admin',     color: '#a04e3b', bg: 'rgba(160,78,59,.1)'  },
  MODERATOR: { label: 'Moderator', color: '#b07a20', bg: 'rgba(196,154,60,.1)' },
  USER:      { label: 'Reader',    color: '#7a6e62', bg: 'rgba(122,110,98,.1)' },
};

function timeAgo(dateStr) {
  if (!dateStr) return '—';
  const diff = Date.now() - new Date(dateStr).getTime();
  const iv = { y: 31536000, mo: 2592000, d: 86400, h: 3600, m: 60 };
  for (const [u, s] of Object.entries(iv)) {
    const i = Math.floor(diff / 1000 / s);
    if (i >= 1) return `${i}${u} ago`;
  }
  return 'just now';
}

function formatDate(dateStr) {
  if (!dateStr) return '—';
  return new Date(dateStr).toLocaleDateString('en-US', { year: 'numeric', month: 'long', day: 'numeric' });
}

/* ── Skeleton ── */
function FeedSkeleton() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
      {[1, 2, 3].map(i => (
        <div key={i} style={{ padding: '16px 18px', background: '#fff', border: '1px solid rgba(26,22,18,.08)', borderRadius: 7, animation: 'sk 1.4s ease-in-out infinite' }}>
          <div style={{ height: 11, background: 'rgba(26,22,18,.07)', borderRadius: 3, width: '35%', marginBottom: 10 }} />
          <div style={{ height: 13, background: 'rgba(26,22,18,.07)', borderRadius: 3, width: '70%', marginBottom: 8 }} />
          <div style={{ height: 11, background: 'rgba(26,22,18,.04)', borderRadius: 3, width: '100%', marginBottom: 6 }} />
          <div style={{ height: 11, background: 'rgba(26,22,18,.04)', borderRadius: 3, width: '60%' }} />
        </div>
      ))}
    </div>
  );
}

/* ── Empty state ── */
function Empty({ icon: Icon, message, sub }) {
  return (
    <div style={{ padding: '56px 20px', textAlign: 'center' }}>
      <div style={{ width: 44, height: 44, borderRadius: 7, background: '#1a1612', display: 'flex', alignItems: 'center', justifyContent: 'center', margin: '0 auto 12px' }}>
        <Icon size={18} color='#c0614a' />
      </div>
      <p style={{ fontSize: 14, fontWeight: 600, color: '#1a1612', margin: '0 0 4px' }}>{message}</p>
      {sub && <p style={{ fontSize: 12, color: '#7a6e62', margin: 0, maxWidth: 280, marginLeft: 'auto', marginRight: 'auto', lineHeight: 1.5 }}>{sub}</p>}
    </div>
  );
}

/* ── Load more button ── */
function LoadMore({ onClick, loading, label }) {
  return (
    <button onClick={onClick} disabled={loading} style={{
      width: '100%', padding: '10px', fontSize: 13, fontWeight: 500,
      color: '#7a6e62', background: '#fff', border: '1px solid rgba(26,22,18,.15)',
      borderRadius: 6, cursor: loading ? 'not-allowed' : 'pointer',
      display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 7,
      fontFamily: 'inherit', transition: 'border-color .15s',
    }}
      onMouseEnter={e => { if (!loading) e.currentTarget.style.borderColor = '#c0614a'; }}
      onMouseLeave={e => e.currentTarget.style.borderColor = 'rgba(26,22,18,.15)'}
    >
      {loading ? <Loader2 size={13} style={{ animation: 'spin .8s linear infinite' }} /> : label}
    </button>
  );
}

/* ── Post item ── */
function PostItem({ post, navigate }) {
  const score = (post.upvoteCount || 0) - (post.downvoteCount || 0);
  return (
    <div onClick={() => navigate(`/forts/posts/${post.id}`)} style={{ padding: '15px 17px', background: '#fff', border: '1px solid rgba(26,22,18,.08)', borderRadius: 7, cursor: 'pointer', transition: 'box-shadow .15s, border-color .15s' }}
      onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 4px 14px rgba(26,22,18,.09)'; e.currentTarget.style.borderColor = 'rgba(26,22,18,.18)'; }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.borderColor = 'rgba(26,22,18,.08)'; }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 7, fontSize: 11, color: '#7a6e62' }}>
        <span style={{ fontWeight: 600, color: '#c0614a', cursor: 'pointer' }}
          onClick={e => { e.stopPropagation(); navigate(`/forts/${post.fortName}`); }}>
          f/{post.fortName || post.fortDisplayName}
        </span>
        <span>·</span>
        <span>{timeAgo(post.createdAt)}</span>
        {post.isEdited && <span style={{ color: '#9a8f84' }}>(edited)</span>}
      </div>
      <h3 style={{ fontSize: 13, fontWeight: 600, color: '#1a1612', margin: '0 0 6px', lineHeight: 1.3, display: 'flex', alignItems: 'center', gap: 5 }}>
        {post.isPinned && <Pin size={12} color='#3a7a4a' />}
        {post.isLocked && <Lock size={12} color='#9a8f84' />}
        {post.title}
      </h3>
      {post.content && <p style={{ fontSize: 12, color: '#7a6e62', margin: '0 0 10px', lineHeight: 1.5, overflow: 'hidden', display: '-webkit-box', WebkitLineClamp: 2, WebkitBoxOrient: 'vertical' }}>{post.content}</p>}
      <div style={{ display: 'flex', alignItems: 'center', gap: 14, fontSize: 11, color: '#9a8f84' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
          <ChevronUp size={12} /><span style={{ fontWeight: 600, color: '#7a6e62' }}>{score}</span><ChevronDown size={12} />
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <MessageSquare size={11} />{post.commentCount || 0} comments
        </span>
        <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
          <Eye size={11} />{post.viewCount || 0}
        </span>
      </div>
    </div>
  );
}

/* ── Comment item ── */
function CommentItem({ comment, navigate }) {
  const score = (comment.upvoteCount || 0) - (comment.downvoteCount || 0);
  return (
    <div onClick={() => navigate(`/forts/posts/${comment.postId}`)} style={{ padding: '15px 17px', background: '#fff', border: '1px solid rgba(26,22,18,.08)', borderRadius: 7, cursor: 'pointer', transition: 'box-shadow .15s, border-color .15s' }}
      onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 4px 14px rgba(26,22,18,.09)'; e.currentTarget.style.borderColor = 'rgba(26,22,18,.18)'; }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.borderColor = 'rgba(26,22,18,.08)'; }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 7, fontSize: 11, color: '#7a6e62', flexWrap: 'wrap' }}>
        <MessageSquare size={11} />
        <span>Comment in</span>
        <span style={{ fontWeight: 600, color: '#c0614a', cursor: 'pointer' }}
          onClick={e => { e.stopPropagation(); navigate(`/forts/${comment.fortName}`); }}>
          f/{comment.fortName}
        </span>
        <span>·</span>
        <span style={{ overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap', maxWidth: 180 }}>{comment.postTitle}</span>
        <span>·</span>
        <span>{timeAgo(comment.createdAt)}</span>
      </div>
      <p style={{ fontSize: 13, color: comment.isRemoved ? '#9a8f84' : '#1a1612', margin: '0 0 10px', lineHeight: 1.55, display: '-webkit-box', WebkitLineClamp: 3, WebkitBoxOrient: 'vertical', overflow: 'hidden' }}>
        {comment.content}
      </p>
      <div style={{ display: 'flex', alignItems: 'center', gap: 12, fontSize: 11, color: '#9a8f84' }}>
        <span style={{ display: 'flex', alignItems: 'center', gap: 3 }}>
          <ChevronUp size={12} /><span style={{ fontWeight: 600, color: '#7a6e62' }}>{score}</span><ChevronDown size={12} />
        </span>
        {comment.isEdited && <span style={{ color: '#9a8f84' }}>(edited)</span>}
        <span style={{ marginLeft: 'auto', display: 'flex', alignItems: 'center', gap: 4, color: '#c0614a', fontSize: 11 }}>
          View post <ArrowRight size={11} />
        </span>
      </div>
    </div>
  );
}

/* ── Fort item ── */
function FortItem({ fort, navigate }) {
  const initial = (fort.displayName || fort.name || '?').charAt(0).toUpperCase();
  return (
    <div onClick={() => navigate(`/forts/${fort.name}`)} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '13px 16px', background: '#fff', border: '1px solid rgba(26,22,18,.08)', borderRadius: 7, cursor: 'pointer', transition: 'box-shadow .15s, border-color .15s' }}
      onMouseEnter={e => { e.currentTarget.style.boxShadow = '0 4px 14px rgba(26,22,18,.09)'; e.currentTarget.style.borderColor = 'rgba(26,22,18,.18)'; }}
      onMouseLeave={e => { e.currentTarget.style.boxShadow = 'none'; e.currentTarget.style.borderColor = 'rgba(26,22,18,.08)'; }}
    >
      <div style={{ width: 38, height: 38, borderRadius: 7, background: '#1a1612', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 16, fontWeight: 700, color: '#c0614a', flexShrink: 0 }}>{initial}</div>
      <div style={{ flex: 1, minWidth: 0 }}>
        <h3 style={{ fontSize: 13, fontWeight: 600, color: '#1a1612', margin: '0 0 2px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{fort.displayName || fort.name}</h3>
        <p style={{ fontSize: 11, color: '#7a6e62', margin: '0 0 4px', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{fort.description}</p>
        <div style={{ display: 'flex', gap: 12, fontSize: 11, color: '#9a8f84' }}>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><Users size={11} color='#c0614a' />{fort.memberCount ?? 0} members</span>
          <span style={{ display: 'flex', alignItems: 'center', gap: 4 }}><FileText size={11} color='#c0614a' />{fort.postCount ?? 0} posts</span>
        </div>
      </div>
      <ArrowRight size={14} color='#c0b8b0' style={{ flexShrink: 0 }} />
    </div>
  );
}

/* ── Stat cell ── */
function StatCell({ value, label }) {
  return (
    <div style={{ textAlign: 'center', padding: '14px 16px' }}>
      <p style={{ fontSize: 20, fontWeight: 600, color: '#1a1612', margin: '0 0 3px', letterSpacing: '-0.01em' }}>{value ?? 0}</p>
      <p style={{ fontSize: 10, color: '#7a6e62', margin: 0, textTransform: 'uppercase', letterSpacing: '0.07em', fontWeight: 500 }}>{label}</p>
    </div>
  );
}

/* ══════════ MAIN ══════════ */
const ProfilePage = () => {
  const navigate = useNavigate();

  const [profile,       setProfile]       = useState(null);
  const [profileLoading,setProfileLoading]= useState(true);
  const [editing,       setEditing]       = useState(false);
  const [saving,        setSaving]        = useState(false);
  const [newUserName,   setNewUserName]   = useState('');
  const [editError,     setEditError]     = useState('');
  const [activeTab,     setActiveTab]     = useState('posts');
  const [focused,       setFocused]       = useState(false);

  const [posts,            setPosts]            = useState([]);
  const [postsLoading,     setPostsLoading]     = useState(false);
  const [postsPage,        setPostsPage]        = useState(0);
  const [postsTotalPages,  setPostsTotalPages]  = useState(0);
  const [postsLoaded,      setPostsLoaded]      = useState(false);

  const [comments,           setComments]           = useState([]);
  const [commentsLoading,    setCommentsLoading]    = useState(false);
  const [commentsPage,       setCommentsPage]       = useState(0);
  const [commentsTotalPages, setCommentsTotalPages] = useState(0);
  const [commentsLoaded,     setCommentsLoaded]     = useState(false);

  const [forts,        setForts]        = useState([]);
  const [fortsLoading, setFortsLoading] = useState(false);
  const [fortsLoaded,  setFortsLoaded]  = useState(false);

  useEffect(() => {
    if (!authService.isAuthenticated()) { navigate('/login'); return; }
    loadProfile();
  }, []);

  useEffect(() => {
    if (!profile) return;
    if (activeTab === 'posts'    && !postsLoaded)    loadPosts(0);
    if (activeTab === 'comments' && !commentsLoaded) loadComments(0);
    if (activeTab === 'forts'    && !fortsLoaded)    loadForts();
  }, [activeTab, profile]);

  async function loadProfile() {
    setProfileLoading(true);
    try {
      const data = await profileService.getProfile();
      setProfile(data);
      setNewUserName(data.userName || '');
    } catch { toast.error('Failed to load profile'); }
    finally { setProfileLoading(false); }
  }

  async function loadPosts(page = 0) {
    setPostsLoading(true);
    try {
      const res = await fortService.getMyPosts({ page, size: 10 });
      const data = res.data;
      if (page === 0) setPosts(data.content || []);
      else setPosts(prev => [...prev, ...(data.content || [])]);
      setPostsPage(data.number ?? 0);
      setPostsTotalPages(data.totalPages ?? 1);
      setPostsLoaded(true);
    } catch { toast.error('Failed to load posts'); }
    finally { setPostsLoading(false); }
  }

  async function loadComments(page = 0) {
    setCommentsLoading(true);
    try {
      const res = await apiClient.get('/forts/comments/my', { params: { page, size: 10 } });
      const data = res.data.data;
      if (page === 0) setComments(data.items || []);
      else setComments(prev => [...prev, ...(data.items || [])]);
      setCommentsPage(data.page ?? 0);
      setCommentsTotalPages(data.totalPages ?? 1);
      setCommentsLoaded(true);
    } catch { toast.error('Failed to load comments'); }
    finally { setCommentsLoading(false); }
  }

  async function loadForts() {
    setFortsLoading(true);
    try {
      const res = await fortService.getMyJoinedForts({ page: 0, size: 50 });
      setForts(res.data.content || []);
      setFortsLoaded(true);
    } catch { toast.error('Failed to load forts'); }
    finally { setFortsLoading(false); }
  }

  async function handleSave() {
    const trimmed = newUserName.trim();
    if (!trimmed)           { setEditError('Username cannot be empty'); return; }
    if (trimmed.length < 3) { setEditError('At least 3 characters'); return; }
    if (trimmed.length > 30){ setEditError('Max 30 characters'); return; }
    if (trimmed === profile.userName) { setEditing(false); return; }
    setSaving(true); setEditError('');
    try {
      const updated = await profileService.updateProfile({ userName: trimmed });
      setProfile(updated);
      setNewUserName(updated.userName);
      localStorage.setItem('userName', updated.userName);
      setEditing(false);
      toast.success('Username updated');
    } catch (err) {
      setEditError(err.response?.data?.message || 'Failed to update username');
    } finally { setSaving(false); }
  }

  function handleCancel() {
    setNewUserName(profile?.userName || '');
    setEditError('');
    setEditing(false);
  }

  const TABS = [
    { key: 'posts',    label: 'Posts',    icon: FileText,       count: profile?.totalPosts },
    { key: 'comments', label: 'Comments', icon: MessagesSquare, count: null },
    { key: 'forts',    label: 'Forts',    icon: Compass,        count: profile?.fortsJoinedCount },
  ];

  /* Loading */
  if (profileLoading) return (
    <div style={{ display: 'flex', minHeight: '100vh', flexDirection: 'column', background: '#f5f0e8', fontFamily: "'DM Sans', sans-serif" }}>
      <Header />
      <div style={{ flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
        <div style={{ textAlign: 'center' }}>
          <div style={{ width: 44, height: 44, borderRadius: '50%', border: '3px solid rgba(192,97,74,.2)', borderTopColor: '#c0614a', animation: 'spin .8s linear infinite', margin: '0 auto 12px' }} />
          <p style={{ fontSize: 13, color: '#7a6e62' }}>Loading profile…</p>
        </div>
      </div>
    </div>
  );

  const role = ROLE_META[profile?.role] || ROLE_META.USER;
  const initial = (profile?.userName || profile?.email || '?').charAt(0).toUpperCase();

  return (
    <>
      <style>{`
        @import url('https://fonts.googleapis.com/css2?family=DM+Sans:opsz,wght@9..40,400;9..40,500;9..40,600&display=swap');
        *, *::before, *::after { box-sizing: border-box; margin: 0; padding: 0; }
        body { background: #f5f0e8; color: #1a1612; font-family: 'DM Sans', system-ui, sans-serif; -webkit-font-smoothing: antialiased; }
        @keyframes sk   { 0%,100%{opacity:1} 50%{opacity:.5} }
        @keyframes spin { to { transform: rotate(360deg); } }
        @keyframes fadeUp { from{opacity:0;transform:translateY(14px)} to{opacity:1;transform:translateY(0)} }
      `}</style>

      <div style={{ display: 'flex', minHeight: '100vh', flexDirection: 'column', background: '#f5f0e8' }}>
        <Header />

        <main style={{ flex: 1, maxWidth: 680, margin: '0 auto', width: '100%', padding: '40px 24px 80px' }}>

          {/* ── Profile card ── */}
          <div style={{ background: '#fff', border: '1px solid rgba(26,22,18,.08)', borderRadius: 8, overflow: 'hidden', marginBottom: 16, animation: 'fadeUp .5s ease both' }}>
            {/* Terracotta top accent */}
            <div style={{ height: 3, background: '#c0614a' }} />

            <div style={{ padding: '24px 24px 20px' }}>
              {/* Avatar + name */}
              <div style={{ display: 'flex', alignItems: 'flex-start', gap: 16, marginBottom: 20 }}>
                <div style={{ width: 64, height: 64, borderRadius: 10, background: '#1a1612', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: 26, fontWeight: 700, color: '#c0614a', flexShrink: 0 }}>
                  {initial}
                </div>

                <div style={{ flex: 1, minWidth: 0 }}>
                  {/* Username edit */}
                  {editing ? (
                    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                      <input
                        value={newUserName}
                        onChange={e => { setNewUserName(e.target.value); setEditError(''); }}
                        onKeyDown={e => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') handleCancel(); }}
                        onFocus={() => setFocused(true)} onBlur={() => setFocused(false)}
                        placeholder="Username" autoFocus maxLength={30}
                        style={{ fontSize: 18, fontWeight: 600, padding: '8px 12px', fontFamily: 'inherit', color: '#1a1612', background: '#fff', border: `1px solid ${focused ? '#c0614a' : 'rgba(26,22,18,.2)'}`, borderRadius: 6, outline: 'none', boxShadow: focused ? '0 0 0 3px rgba(192,97,74,.1)' : 'none', transition: 'border-color .15s' }}
                      />
                      {editError && <p style={{ fontSize: 11, color: '#a04e3b', margin: 0 }}>{editError}</p>}
                      <div style={{ display: 'flex', gap: 7 }}>
                        <button onClick={handleSave} disabled={saving} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 14px', fontSize: 12, fontWeight: 500, color: '#f5f0e8', background: saving ? '#c0b8b0' : '#1a1612', border: 'none', borderRadius: 5, cursor: saving ? 'not-allowed' : 'pointer', fontFamily: 'inherit' }}>
                          {saving ? <Loader2 size={12} style={{ animation: 'spin .8s linear infinite' }} /> : <Check size={12} />} Save
                        </button>
                        <button onClick={handleCancel} style={{ display: 'flex', alignItems: 'center', gap: 5, padding: '7px 14px', fontSize: 12, color: '#7a6e62', background: '#fff', border: '1px solid rgba(26,22,18,.15)', borderRadius: 5, cursor: 'pointer', fontFamily: 'inherit' }}>
                          <X size={12} /> Cancel
                        </button>
                      </div>
                    </div>
                  ) : (
                    <div style={{ display: 'flex', alignItems: 'center', gap: 9, flexWrap: 'wrap' }}>
                      <h1 style={{ fontSize: 20, fontWeight: 600, color: '#1a1612', margin: 0, letterSpacing: '-0.01em', overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                        {profile?.userName || 'No username'}
                      </h1>
                      <button onClick={() => setEditing(true)} style={{ display: 'flex', alignItems: 'center', gap: 4, fontSize: 11, color: '#7a6e62', background: 'none', border: 'none', cursor: 'pointer', fontFamily: 'inherit', padding: 0 }}
                        onMouseEnter={e => e.currentTarget.style.color = '#1a1612'}
                        onMouseLeave={e => e.currentTarget.style.color = '#7a6e62'}
                      >
                        <Edit3 size={11} /> Edit
                      </button>
                    </div>
                  )}

                  {/* Role + joined */}
                  <div style={{ display: 'flex', alignItems: 'center', gap: 9, marginTop: 8, flexWrap: 'wrap' }}>
                    <span style={{ display: 'inline-flex', alignItems: 'center', gap: 5, padding: '3px 9px', borderRadius: 20, fontSize: 11, fontWeight: 500, color: role.color, background: role.bg, border: `1px solid ${role.color}28` }}>
                      <Shield size={10} /> {role.label}
                    </span>
                    <span style={{ display: 'flex', alignItems: 'center', gap: 5, fontSize: 11, color: '#7a6e62' }}>
                      <Calendar size={11} color='#c0614a' /> Joined {formatDate(profile?.joinedAt)}
                    </span>
                  </div>
                </div>
              </div>

              {/* Email row */}
              <div style={{ display: 'flex', alignItems: 'center', gap: 10, padding: '10px 14px', background: 'rgba(26,22,18,.03)', border: '1px solid rgba(26,22,18,.07)', borderRadius: 6, marginBottom: 16 }}>
                <Mail size={13} color='#c0614a' />
                <span style={{ fontSize: 13, color: '#3d352d', flex: 1, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{profile?.email}</span>
                <span style={{ fontSize: 10, color: '#7a6e62', background: 'rgba(26,22,18,.06)', padding: '2px 8px', borderRadius: 20, flexShrink: 0, fontWeight: 500, letterSpacing: '0.05em' }}>Google</span>
              </div>

              {/* Stats */}
              <div style={{ display: 'flex', border: '1px solid rgba(26,22,18,.08)', borderRadius: 7, overflow: 'hidden' }}>
                {[
                  { value: profile?.savedBooksCount,   label: 'Books saved'   },
                  { value: profile?.fortsJoinedCount,  label: 'Forts joined'  },
                  { value: profile?.fortsCreatedCount, label: 'Forts created' },
                ].map(({ value, label }, i) => (
                  <React.Fragment key={label}>
                    {i > 0 && <div style={{ width: 1, background: 'rgba(26,22,18,.08)', alignSelf: 'stretch' }} />}
                    <StatCell value={value} label={label} />
                  </React.Fragment>
                ))}
              </div>
            </div>
          </div>

          {/* ── Tabs ── */}
          <div style={{ display: 'flex', gap: 4, background: 'rgba(26,22,18,.05)', borderRadius: 7, padding: 3, marginBottom: 14 }}>
            {TABS.map(({ key, label, icon: Icon, count }) => {
              const on = activeTab === key;
              return (
                <button key={key} onClick={() => setActiveTab(key)} style={{
                  flex: 1, display: 'flex', alignItems: 'center', justifyContent: 'center', gap: 6,
                  padding: '8px 12px', borderRadius: 5, fontSize: 13, fontWeight: on ? 500 : 400,
                  color: on ? '#1a1612' : '#7a6e62',
                  background: on ? '#fff' : 'transparent',
                  border: 'none', cursor: 'pointer', fontFamily: 'inherit',
                  boxShadow: on ? '0 1px 4px rgba(26,22,18,.1)' : 'none',
                  transition: 'all .15s',
                }}>
                  <Icon size={13} />
                  {label}
                  {count != null && count > 0 && (
                    <span style={{ fontSize: 10, fontWeight: 600, padding: '1px 6px', borderRadius: 20, background: on ? 'rgba(192,97,74,.1)' : 'rgba(26,22,18,.07)', color: on ? '#c0614a' : '#7a6e62' }}>{count}</span>
                  )}
                </button>
              );
            })}
          </div>

          {/* ── Posts ── */}
          {activeTab === 'posts' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {postsLoading && posts.length === 0 ? <FeedSkeleton />
                : posts.length === 0 ? <Empty icon={FileText} message="No posts yet" sub="Join a Fort and share your thoughts — your posts will appear here." />
                : <>
                    {posts.map(p => <PostItem key={p.id} post={p} navigate={navigate} />)}
                    {postsPage + 1 < postsTotalPages && <LoadMore onClick={() => loadPosts(postsPage + 1)} loading={postsLoading} label="Load more posts" />}
                  </>
              }
            </div>
          )}

          {/* ── Comments ── */}
          {activeTab === 'comments' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {commentsLoading && comments.length === 0 ? <FeedSkeleton />
                : comments.length === 0 ? <Empty icon={MessagesSquare} message="No comments yet" sub="Start a conversation in a Fort — your comments will appear here." />
                : <>
                    {comments.map(c => <CommentItem key={c.id} comment={c} navigate={navigate} />)}
                    {commentsPage + 1 < commentsTotalPages && <LoadMore onClick={() => loadComments(commentsPage + 1)} loading={commentsLoading} label="Load more comments" />}
                  </>
              }
            </div>
          )}

          {/* ── Forts ── */}
          {activeTab === 'forts' && (
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {fortsLoading ? <FeedSkeleton />
                : forts.length === 0 ? <Empty icon={Compass} message="No forts joined yet" sub="Explore the Forts page and join communities around your favourite books." />
                : forts.map(f => <FortItem key={f.id || f.name} fort={f} navigate={navigate} />)
              }
            </div>
          )}

        </main>

        <Footer />
      </div>
    </>
  );
};

export default ProfilePage;