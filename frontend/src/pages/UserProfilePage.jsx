import React, { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User, Mail, Shield, Calendar, BookOpen,
  Castle, Edit3, Check, X, Loader2, LogOut, ArrowRight
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { toast } from 'sonner';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import authService from '../services/authService';
import apiClient from '../services/apiClient';

/* ═══════════════════════════════════════════════════════
   fortread — ProfilePage (Crisp Literary Aesthetic)
   Colors: #1a1612 (Ink), #f5f0e8 (Cream), #c0614a (Terracotta)
   Fonts: Lora (Serif), Inter (Sans)
════════════════════════════════════════════════════════ */

// ── API calls ─────────────────────────────────────────────────────────────────
const profileService = {
  getProfile: async () => {
    const res = await apiClient.get('/users/me');
    return res.data.data;
  },
  updateProfile: async (data) => {
    const res = await apiClient.put('/users/me', data);
    return res.data.data;
  },
};

// ── Role badge ────────────────────────────────────────────────────────────────
const roleMeta = {
  ADMIN:     { label: 'Head Archivist', color: 'text-[#c0614a]', border: 'border-[#c0614a]/30' },
  MODERATOR: { label: 'Librarian',      color: 'text-[#9a7320]', border: 'border-[#9a7320]/30' },
  USER:      { label: 'Reader',         color: 'text-[#1a1612]', border: 'border-[#1a1612]/20' },
};

function RoleBadge({ role }) {
  const meta = roleMeta[role] || roleMeta.USER;
  return (
    <span className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-[10px] uppercase tracking-widest font-semibold border bg-transparent ${meta.color} ${meta.border}`}>
      <Shield size={10} strokeWidth={2.5} />
      {meta.label}
    </span>
  );
}

// ── Stat Block ────────────────────────────────────────────────────────────────
function StatBlock({ label, value }) {
  return (
    <div className="flex flex-col items-center justify-center p-6 text-center">
      <span className="font-serif text-3xl font-medium text-[#1a1612] mb-1">
        {value ?? '—'}
      </span>
      <span className="text-[10px] uppercase tracking-widest text-[#7a6e62] font-semibold">
        {label}
      </span>
    </div>
  );
}

// ── Main Page ─────────────────────────────────────────────────────────────────
const ProfilePage = () => {
  const navigate = useNavigate();
  const [profile, setProfile]     = useState(null);
  const [loading, setLoading]     = useState(true);
  const [editing, setEditing]     = useState(false);
  const [saving, setSaving]       = useState(false);
  const [newUserName, setNewUserName] = useState('');
  const [error, setError]         = useState('');

  useEffect(() => {
    if (!authService.isAuthenticated()) {
      navigate('/login');
      return;
    }
    loadProfile();
  }, [navigate]);

  async function loadProfile() {
    setLoading(true);
    try {
      const data = await profileService.getProfile();
      setProfile(data);
      setNewUserName(data.userName || '');
    } catch {
      toast.error('The archives are currently inaccessible. Please try again.');
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    const trimmed = newUserName.trim();
    if (!trimmed) { setError('Username cannot be empty'); return; }
    if (trimmed.length < 3) { setError('At least 3 characters'); return; }
    if (trimmed.length > 30) { setError('Max 30 characters'); return; }
    if (trimmed === profile.userName) { setEditing(false); return; }

    setSaving(true);
    setError('');
    try {
      const updated = await profileService.updateProfile({ userName: trimmed });
      setProfile(updated);
      setNewUserName(updated.userName);
      localStorage.setItem('userName', updated.userName);
      setEditing(false);
      toast.success('Identity successfully updated.');
    } catch (err) {
      const msg = err.response?.data?.message || 'Failed to update username';
      setError(msg);
    } finally {
      setSaving(false);
    }
  }

  function handleCancel() {
    setNewUserName(profile.userName || '');
    setError('');
    setEditing(false);
  }

  function handleLogout() {
    authService.logout();
    navigate('/login');
  }

  function formatDate(dateStr) {
    if (!dateStr) return '—';
    return new Date(dateStr).toLocaleDateString('en-US', {
      year: 'numeric', month: 'long', day: 'numeric'
    });
  }

  // ── Loading ──────────────────────────────────────────────────────────────
  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-[#f5f0e8] font-sans">
        <Header />
        <div className="flex flex-1 items-center justify-center">
          <div className="text-center animate-pulse flex flex-col items-center">
            <Loader2 className="mb-3 h-6 w-6 animate-spin text-[#c0614a]" />
            <p className="text-[10px] font-semibold text-[#7a6e62] tracking-widest uppercase">Retrieving Records</p>
          </div>
        </div>
      </div>
    );
  }

  // ── Main ─────────────────────────────────────────────────────────────────
  return (
    <div className="flex min-h-screen flex-col bg-[#f5f0e8] font-sans text-[#1a1612] selection:bg-[#c0614a] selection:text-white">
      <Header variant="solid" />

      <main className="flex-1 mt-16 py-16 px-6">
        <div className="max-w-3xl mx-auto animate-in fade-in slide-in-from-bottom-4 duration-700">
          
          {/* Main Crisp Card */}
          <div className="bg-white border border-[#1a1612]/10 rounded-sm shadow-sm overflow-hidden relative">
            
            {/* Top Red Hairline */}
            <div className="absolute top-0 left-0 right-0 h-[2px] bg-[#c0614a]" />
            
            {/* Header Section */}
            <div className="p-10 md:p-14 flex flex-col md:flex-row items-center md:items-start gap-8 text-center md:text-left">
              
              {/* Sharp Avatar */}
              <div className="h-24 w-24 rounded-full bg-[#1a1612] flex items-center justify-center text-[#f5f0e8] font-serif text-4xl font-medium flex-shrink-0">
                {(profile.userName || profile.email || '?').charAt(0).toUpperCase()}
              </div>

              <div className="flex-1 min-w-0 w-full">
                {editing ? (
                  <div className="max-w-sm mx-auto md:mx-0">
                    <label className="block text-[10px] font-bold uppercase tracking-widest text-[#7a6e62] mb-2">Edit Alias</label>
                    <div className="flex flex-col gap-2">
                      <Input
                        value={newUserName}
                        onChange={e => { setNewUserName(e.target.value); setError(''); }}
                        onKeyDown={e => { if (e.key === 'Enter') handleSave(); if (e.key === 'Escape') handleCancel(); }}
                        className="font-serif text-xl h-12 border-[#1a1612]/20 focus-visible:ring-0 focus-visible:border-[#c0614a] bg-transparent rounded-sm px-3"
                        placeholder="Enter your alias"
                        autoFocus
                        maxLength={30}
                      />
                      {error && <p className="text-[11px] text-[#c0614a] font-semibold">{error}</p>}
                      <div className="flex gap-2 mt-2">
                        <Button onClick={handleSave} disabled={saving} 
                          className="h-9 px-6 bg-[#1a1612] hover:bg-[#c0614a] text-white text-xs font-medium rounded-sm transition-colors">
                          {saving ? <Loader2 className="h-3 w-3 animate-spin mr-2" /> : <Check className="h-3 w-3 mr-2" />}
                          Save
                        </Button>
                        <Button onClick={handleCancel} variant="ghost" 
                          className="h-9 px-4 text-[#7a6e62] hover:text-[#1a1612] hover:bg-[#f5f0e8] text-xs font-medium rounded-sm">
                          Cancel
                        </Button>
                      </div>
                    </div>
                  </div>
                ) : (
                  <div>
                    <h1 className="font-serif text-3xl md:text-4xl font-semibold text-[#1a1612] mb-3 truncate">
                      {profile.userName || 'Unknown Reader'}
                    </h1>
                    <div className="flex items-center justify-center md:justify-start gap-4 mb-5">
                      <RoleBadge role={profile.role} />
                      <button onClick={() => setEditing(true)}
                        className="flex items-center gap-1.5 text-[11px] font-semibold tracking-wider text-[#7a6e62] hover:text-[#c0614a] transition-colors uppercase">
                        <Edit3 size={12} /> Edit Profile
                      </button>
                    </div>
                    <p className="text-xs text-[#7a6e62] flex items-center justify-center md:justify-start gap-2">
                      <Calendar size={13} />
                      Member since {formatDate(profile.joinedAt)}
                    </p>
                  </div>
                )}
              </div>
            </div>

            {/* Stats Row (Crisp Column Layout) */}
            <div className="grid grid-cols-3 divide-x divide-[#1a1612]/10 border-y border-[#1a1612]/10 bg-[#faf8f5]">
              <StatBlock label="Books Saved" value={profile.savedBooksCount} />
              <StatBlock label="Forts Joined" value={profile.fortsJoinedCount} />
              <StatBlock label="Forts Created" value={profile.fortsCreatedCount} />
            </div>

            {/* Private Records Section */}
            <div className="p-10 md:p-14">
              <h3 className="text-[10px] font-bold uppercase tracking-widest text-[#7a6e62] mb-6 border-b border-[#1a1612]/10 pb-2">
                Private Records
              </h3>
              
              <div className="space-y-6">
                <div className="flex items-start gap-4">
                  <Mail size={16} className="text-[#7a6e62] mt-0.5" />
                  <div>
                    <p className="text-[10px] uppercase tracking-widest font-semibold text-[#7a6e62] mb-1">Email Address</p>
                    <p className="text-sm font-medium text-[#1a1612]">{profile.email}</p>
                  </div>
                </div>

                {profile.lastLogin && (
                  <div className="flex items-start gap-4">
                    <User size={16} className="text-[#7a6e62] mt-0.5" />
                    <div>
                      <p className="text-[10px] uppercase tracking-widest font-semibold text-[#7a6e62] mb-1">Last Active</p>
                      <p className="text-sm font-medium text-[#1a1612]">{formatDate(profile.lastLogin)}</p>
                    </div>
                  </div>
                )}
              </div>
            </div>

            {/* Footer / Logout */}
            <div className="bg-[#faf8f5] border-t border-[#1a1612]/10 p-6 flex justify-center">
              <button onClick={handleLogout}
                className="flex items-center gap-2 text-xs font-semibold tracking-widest uppercase text-[#c0614a] hover:text-[#a04e3b] transition-colors py-2 px-4">
                <LogOut size={14} /> Leave the Archives
              </button>
            </div>

          </div>

        </div>
      </main>
      <Footer />
    </div>
  );
};

export default ProfilePage;