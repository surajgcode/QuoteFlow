import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { supabase, isSupabaseConfigured } from '../lib/supabase';
import { useAuth } from '../contexts/AuthContext';

export function UserProfilePage() {
  const { user, profile, business, refreshProfile, signOut, updatePassword } = useAuth();
  const navigate = useNavigate();

  const [saving, setSaving] = useState(false);
  const [pwdSaving, setPwdSaving] = useState(false);
  const [form, setForm] = useState({
    name: '',
    role: '',
    email: '',
    phone: '',
  });
  const [newPassword, setNewPassword] = useState('');

  useEffect(() => {
    setForm({
      name: profile?.name || (user?.user_metadata?.name as string) || '',
      role: profile?.role || 'Founder & Design Director',
      email: profile?.email || user?.email || '',
      phone: profile?.phone || (user?.user_metadata?.phone as string) || '',
    });
  }, [profile, user]);

  const initials = (form.name || form.email || 'QF')
    .split(/\s+/)
    .filter(Boolean)
    .map(w => w[0])
    .join('')
    .toUpperCase()
    .slice(0, 2);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!user || !isSupabaseConfigured) {
      toast.error('Supabase credentials missing');
      return;
    }
    setSaving(true);
    const { error } = await supabase.from('profiles').upsert({
      id: user.id,
      name: form.name.trim(),
      role: form.role.trim(),
      email: form.email.trim(),
      phone: form.phone.trim(),
    });
    if (!error) {
      await supabase.auth.updateUser({
        data: { name: form.name.trim(), phone: form.phone.trim() },
      });
      await refreshProfile();
      toast.success('Profile updated!');
    } else {
      toast.error('Failed to update profile: ' + error.message);
    }
    setSaving(false);
  };

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    setPwdSaving(true);
    const { error } = await updatePassword(newPassword);
    setPwdSaving(false);
    if (error) {
      toast.error(error.message || 'Password update failed');
    } else {
      toast.success('Password updated!');
      setNewPassword('');
    }
  };

  const handleSignOut = async () => {
    await signOut();
    navigate('/login');
  };

  return (
    <div className="max-w-4xl mx-auto flex flex-col gap-gutter-lg">
      <div>
        <h1 className="font-headline text-headline-lg text-light-on-surface">User Profile</h1>
        <p className="font-body text-body-md text-light-on-surface-variant mt-1">
          Manage your personal account details, notification preferences, and security.
        </p>
      </div>

      <section className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/60 shadow-sm p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-xl">
        <div className="flex flex-wrap items-center justify-between gap-gutter-md pb-gutter-lg border-b border-light-outline-variant/60">
          <div className="flex items-center gap-gutter-md">
            <span className="w-16 h-16 rounded-full bg-light-primary-tint text-light-primary flex items-center justify-center font-headline text-headline-md shrink-0">
              {initials}
            </span>
            <div>
              <h2 className="font-headline text-headline-sm text-light-on-surface">
                {form.name || 'QuoteFlow User'}
              </h2>
              <p className="font-body text-body-md text-light-on-surface-variant">
                {form.role}
                {business?.name ? ` • ${business.name}` : ''}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleSignOut}
            className="inline-flex items-center gap-gutter-xs px-4 py-2 rounded border border-light-error text-light-error font-body text-label-md hover:bg-light-error-container transition-colors"
          >
            <span className="material-symbols-outlined text-title-md" aria-hidden="true">
              logout
            </span>
            <span>Sign Out</span>
          </button>
        </div>

        <form onSubmit={handleSave} className="grid grid-cols-1 sm:grid-cols-2 gap-gutter-md">
          <label className="flex flex-col gap-gutter-xs">
            <span className="form-label">Full Name</span>
            <input
              type="text"
              value={form.name}
              onChange={e => setForm(f => ({ ...f, name: e.target.value }))}
              placeholder="Priya Nair"
              className="input-field"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="form-label">Role</span>
            <input
              type="text"
              value={form.role}
              onChange={e => setForm(f => ({ ...f, role: e.target.value }))}
              placeholder="Founder & Design Director"
              className="input-field"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="form-label">Work Email</span>
            <input
              type="email"
              value={form.email}
              onChange={e => setForm(f => ({ ...f, email: e.target.value }))}
              className="input-field"
            />
          </label>

          <label className="flex flex-col gap-gutter-xs">
            <span className="form-label">Phone</span>
            <input
              type="tel"
              value={form.phone}
              onChange={e => setForm(f => ({ ...f, phone: e.target.value }))}
              placeholder="+91 98450 22190"
              className="input-field"
            />
          </label>

          <div className="sm:col-span-2 pt-gutter-md flex justify-end">
            <button type="submit" disabled={saving} className="btn-primary px-6">
              {saving ? 'Updating…' : 'Update Profile'}
            </button>
          </div>
        </form>
      </section>

      {/* Password & Security Card */}
      <section className="bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/60 shadow-sm p-gutter-lg sm:p-gutter-xl flex flex-col gap-gutter-md">
        <h2 className="font-headline text-headline-sm text-light-on-surface">Security &amp; Password</h2>
        <form onSubmit={handlePasswordChange} className="flex flex-wrap items-end gap-gutter-md">
          <label className="flex-1 min-w-[220px] flex flex-col gap-gutter-xs">
            <span className="form-label">New Password</span>
            <input
              type="password"
              value={newPassword}
              onChange={e => setNewPassword(e.target.value)}
              minLength={8}
              placeholder="Enter at least 8 characters"
              className="input-field"
            />
          </label>
          <button type="submit" disabled={pwdSaving || !newPassword} className="btn-secondary">
            {pwdSaving ? 'Updating…' : 'Change Password'}
          </button>
        </form>
      </section>
    </div>
  );
}
