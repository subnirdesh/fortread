import React, { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import {
  ArrowLeft, Save, Plus, Trash2, UserPlus, UserMinus,
  Settings, Shield, BookOpen, Image, Loader2, Sparkles
} from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Label } from '@/components/ui/label';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Badge } from '@/components/ui/badge';
import { Skeleton } from '@/components/ui/skeleton';
import { toast } from 'sonner';
import Header from '@/components/layout/Header';
import Footer from '@/components/layout/Footer';
import fortService from '../services/fortService';
import authService from '../services/authService';

export default function FortManagePage() {
  const { fortName } = useParams();
  const navigate = useNavigate();

  const [fort, setFort] = useState(null);
  const [members, setMembers] = useState([]);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [appointUsername, setAppointUsername] = useState('');
  const [appointing, setAppointing] = useState(false);

  const [form, setForm] = useState({
    displayName: '',
    description: '',
    rulesSummary: '',
    iconUrl: '',
    bannerUrl: '',
    coverImageUrl: '',
    rules: [],
  });

  const currentUser = authService.getCurrentUser();

  useEffect(() => {
    loadFort();
  }, [fortName]);

  async function loadFort() {
    setLoading(true);
    try {
      const res = await fortService.getFortDetails(fortName);
      const f = res.data;
      setFort(f);
      setForm({
        displayName: f.displayName || '',
        description: f.description || '',
        rulesSummary: f.rulesSummary || '',
        iconUrl: f.iconUrl || '',
        bannerUrl: f.bannerUrl || '',
        coverImageUrl: f.coverImageUrl || '',
        rules: f.rules || [],
      });

      const membersRes = await fortService.getFortMembers(fortName, { size: 100 });
      setMembers(membersRes.data?.content || membersRes.data || []);
    } catch (err) {
      toast.error('Failed to load fort');
      navigate('/my-forts');
    } finally {
      setLoading(false);
    }
  }

  async function handleSave() {
    setSaving(true);
    try {
      await fortService.updateFortSettings(fortName, {
        ...form,
        rules: form.rules.map((r, i) => ({ ...r, ruleNumber: i + 1 })),
      });
      toast.success('Fort settings saved!');
    } catch {
      toast.error('Failed to save settings');
    } finally {
      setSaving(false);
    }
  }

  async function handleAppoint() {
    if (!appointUsername.trim()) return;
    setAppointing(true);
    try {
      await fortService.appointModerator(fortName, { username: appointUsername.trim() });
      toast.success(`${appointUsername} is now a moderator!`);
      setAppointUsername('');
      loadFort();
    } catch (err) {
      toast.error(err.response?.data?.message || 'Failed to appoint moderator');
    } finally {
      setAppointing(false);
    }
  }

  async function handleRemoveMod(userId, userName) {
    if (!window.confirm(`Remove ${userName} as moderator?`)) return;
    try {
      await fortService.removeModerator(fortName, userId);
      toast.success('Moderator removed');
      loadFort();
    } catch {
      toast.error('Failed to remove moderator');
    }
  }

  function addRule() {
    setForm(f => ({ ...f, rules: [...f.rules, { title: '', description: '', ruleNumber: f.rules.length + 1 }] }));
  }

  function updateRule(i, field, value) {
    setForm(f => {
      const rules = [...f.rules];
      rules[i] = { ...rules[i], [field]: value };
      return { ...f, rules };
    });
  }

  function removeRule(i) {
    setForm(f => ({ ...f, rules: f.rules.filter((_, idx) => idx !== i) }));
  }

  const moderators = members.filter(m => m.role === 'MODERATOR');
  const isCreator = fort?.creatorId === members.find(m => m.email === currentUser?.email)?.userId;

  if (loading) {
    return (
      <div className="flex min-h-screen flex-col bg-white">
        <Header />
        <div className="flex-1 px-4 py-8 max-w-4xl mx-auto w-full space-y-4">
          <Skeleton className="h-10 w-1/3" />
          <Skeleton className="h-64 w-full" />
          <Skeleton className="h-48 w-full" />
        </div>
      </div>
    );
  }

  return (
    <div className="flex min-h-screen flex-col bg-white overflow-hidden">
      <Header />
      <main className="flex-1">
        {/* Hero */}
        <section className="relative overflow-hidden bg-gradient-to-br from-indigo-50/50 via-purple-50/30 to-pink-50/50 px-4 py-8 sm:px-6 lg:px-8">
          <div className="pointer-events-none absolute inset-0">
            <div className="absolute -top-40 right-[-10%] h-[400px] w-[400px] rounded-full bg-gradient-to-br from-indigo-400/10 via-purple-400/10 to-pink-400/10 blur-3xl" />
          </div>
          <div className="relative z-10 mx-auto max-w-4xl">
            <Button onClick={() => navigate(`/forts/${fortName}`)} variant="ghost"
              className="mb-4 gap-2 text-indigo-600 hover:text-indigo-700 hover:bg-indigo-50 font-semibold rounded-lg">
              <ArrowLeft className="h-4 w-4" /> Back to Fort
            </Button>
            <div className="mb-2 inline-flex items-center gap-2 rounded-full border border-indigo-200/50 bg-indigo-50/50 px-4 py-1.5 text-xs font-medium text-indigo-700">
              <Sparkles className="h-3 w-3 text-indigo-500" /> Fort Management
            </div>
            <h1 className="text-4xl font-bold tracking-tight text-gray-900">
              <span className="block">Manage</span>
              <span className="block bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 bg-clip-text text-transparent">
                {fort?.displayName}
              </span>
            </h1>
          </div>
        </section>

        <section className="px-4 py-8 sm:px-6 lg:px-8">
          <div className="mx-auto max-w-4xl space-y-6">

            {/* Basic Info */}
            <Card className="border border-indigo-100 bg-white/90 shadow-sm overflow-hidden">
              <div className="h-1 w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  <Settings className="h-4 w-4 text-indigo-500" /> Basic Info
                </CardTitle>
              </CardHeader>
              <CardContent className="space-y-4">
                <div>
                  <Label className="text-sm font-semibold text-gray-700">Display Name</Label>
                  <Input value={form.displayName}
                    onChange={e => setForm(f => ({ ...f, displayName: e.target.value }))}
                    className="mt-1.5 rounded-xl border-2 border-indigo-200 focus:border-indigo-400 text-gray-900 bg-white" />
                </div>
                <div>
                  <Label className="text-sm font-semibold text-gray-700">Description</Label>
                  <Textarea value={form.description}
                    onChange={e => setForm(f => ({ ...f, description: e.target.value }))}
                    rows={3}
                    className="mt-1.5 rounded-xl border-2 border-indigo-200 focus:border-indigo-400 text-gray-900 bg-white resize-none" />
                </div>
                <div>
                  <Label className="text-sm font-semibold text-gray-700">Rules Summary <span className="text-gray-400 font-normal">(shown on fort header)</span></Label>
                  <Textarea value={form.rulesSummary}
                    onChange={e => setForm(f => ({ ...f, rulesSummary: e.target.value }))}
                    rows={2}
                    placeholder="Brief rules shown to all visitors..."
                    className="mt-1.5 rounded-xl border-2 border-indigo-200 focus:border-indigo-400 text-gray-900 bg-white resize-none" />
                </div>
              </CardContent>
            </Card>

            {/* Images */}
            <Card className="border border-indigo-100 bg-white/90 shadow-sm overflow-hidden">
              <div className="h-1 w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  <Image className="h-4 w-4 text-indigo-500" /> Images
                </CardTitle>
                <CardDescription>Paste image URLs (file upload coming in Phase 4)</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {[
                  { key: 'iconUrl', label: 'Icon URL', placeholder: 'https://...' },
                  { key: 'bannerUrl', label: 'Banner URL', placeholder: 'https://...' },
                  { key: 'coverImageUrl', label: 'Cover Image URL', placeholder: 'https://...' },
                ].map(({ key, label, placeholder }) => (
                  <div key={key}>
                    <Label className="text-sm font-semibold text-gray-700">{label}</Label>
                    <Input
                      value={form[key]}
                      onChange={e => setForm(f => ({ ...f, [key]: e.target.value }))}
                      placeholder={placeholder}
                      className="mt-1.5 rounded-xl border-2 border-indigo-200 focus:border-indigo-400 text-gray-900 bg-white placeholder:text-gray-400"
                    />
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Fort Rules */}
            <Card className="border border-indigo-100 bg-white/90 shadow-sm overflow-hidden">
              <div className="h-1 w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="flex items-center gap-2 text-base bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                    <BookOpen className="h-4 w-4 text-indigo-500" /> Fort Rules
                  </CardTitle>
                  <Button onClick={addRule} size="sm" variant="outline"
                    className="h-8 gap-1.5 text-xs border-indigo-200 text-indigo-600 hover:bg-indigo-50">
                    <Plus className="h-3.5 w-3.5" /> Add Rule
                  </Button>
                </div>
              </CardHeader>
              <CardContent className="space-y-3">
                {form.rules.length === 0 && (
                  <p className="text-sm text-gray-400 text-center py-4">No rules yet — add some to guide your community</p>
                )}
                {form.rules.map((rule, i) => (
                  <div key={i} className="flex gap-3 p-3 rounded-xl bg-indigo-50/50 border border-indigo-100">
                    <div className="flex-shrink-0 w-7 h-7 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-xs font-bold">
                      {i + 1}
                    </div>
                    <div className="flex-1 space-y-2">
                      <Input
                        value={rule.title}
                        onChange={e => updateRule(i, 'title', e.target.value)}
                        placeholder="Rule title..."
                        className="h-8 text-sm rounded-lg border-indigo-200 text-gray-900 bg-white"
                      />
                      <Input
                        value={rule.description || ''}
                        onChange={e => updateRule(i, 'description', e.target.value)}
                        placeholder="Description (optional)..."
                        className="h-8 text-sm rounded-lg border-indigo-200 text-gray-900 bg-white placeholder:text-gray-400"
                      />
                    </div>
                    <button onClick={() => removeRule(i)}
                      className="flex-shrink-0 p-1.5 text-gray-400 hover:text-red-500 transition-colors">
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>
                ))}
              </CardContent>
            </Card>

            {/* Moderators */}
            <Card className="border border-indigo-100 bg-white/90 shadow-sm overflow-hidden">
              <div className="h-1 w-full bg-gradient-to-r from-indigo-500 via-purple-500 to-pink-500" />
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-base bg-gradient-to-r from-indigo-600 to-purple-600 bg-clip-text text-transparent">
                  <Shield className="h-4 w-4 text-indigo-500" /> Moderators
                </CardTitle>
                <CardDescription>Moderators can manage reports, remove content, and issue strikes</CardDescription>
              </CardHeader>
              <CardContent className="space-y-4">
                {/* Appoint */}
                <div className="flex gap-2">
                  <Input
                    value={appointUsername}
                    onChange={e => setAppointUsername(e.target.value)}
                    placeholder="Username to appoint..."
                    className="rounded-xl border-2 border-indigo-200 text-gray-900 bg-white placeholder:text-gray-400"
                    onKeyDown={e => e.key === 'Enter' && handleAppoint()}
                  />
                  <Button onClick={handleAppoint} disabled={appointing || !appointUsername.trim()}
                    className="gap-1.5 bg-gradient-to-r from-indigo-600 to-purple-600 text-white hover:shadow-lg hover:scale-105 transition-all duration-300">
                    {appointing ? <Loader2 className="h-4 w-4 animate-spin" /> : <UserPlus className="h-4 w-4" />}
                    Appoint
                  </Button>
                </div>

                {/* Current mods */}
                {moderators.length === 0 ? (
                  <p className="text-sm text-gray-400 text-center py-3">No moderators yet</p>
                ) : (
                  <div className="space-y-2">
                    {moderators.map(mod => (
                      <div key={mod.userId} className="flex items-center justify-between px-4 py-3 rounded-xl bg-indigo-50/50 border border-indigo-100">
                        <div className="flex items-center gap-3">
                          <div className="h-8 w-8 rounded-full bg-gradient-to-br from-indigo-500 to-purple-600 flex items-center justify-center text-white text-sm font-bold">
                            {(mod.userName || 'M').charAt(0).toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm font-semibold text-gray-800">{mod.userName}</p>
                            <Badge variant="outline" className="text-xs border-purple-200 text-purple-700 bg-purple-50">Moderator</Badge>
                          </div>
                        </div>
                        <Button size="sm" variant="outline" onClick={() => handleRemoveMod(mod.userId, mod.userName)}
                          className="h-8 gap-1.5 text-xs border-red-200 text-red-500 hover:bg-red-50">
                          <UserMinus className="h-3.5 w-3.5" /> Remove
                        </Button>
                      </div>
                    ))}
                  </div>
                )}
              </CardContent>
            </Card>

            {/* Save */}
            <div className="flex gap-3 pb-8">
              <Button variant="outline" onClick={() => navigate(`/forts/${fortName}`)}
                className="flex-1 h-12 rounded-xl border-2 border-gray-200 text-gray-600 hover:bg-gray-50">
                Cancel
              </Button>
              <Button onClick={handleSave} disabled={saving}
                className="flex-1 h-12 rounded-xl bg-gradient-to-r from-indigo-600 via-purple-600 to-pink-600 text-white font-semibold hover:shadow-xl hover:scale-105 transition-all duration-300">
                {saving ? <><Loader2 className="h-5 w-5 animate-spin mr-2" />Saving...</> : <><Save className="h-5 w-5 mr-2" />Save Changes</>}
              </Button>
            </div>
          </div>
        </section>
      </main>
      <Footer />
    </div>
  );
}