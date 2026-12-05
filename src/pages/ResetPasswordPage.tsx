import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import { QuoteFlowLogo } from '../components/ui/Logo';
import { useAuth } from '../contexts/AuthContext';

export function ResetPasswordPage() {
  const { updatePassword } = useAuth();
  const navigate = useNavigate();
  const [password, setPassword] = useState('');
  const [confirm, setConfirm] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (password.length < 8) {
      toast.error('Password must be at least 8 characters');
      return;
    }
    if (password !== confirm) {
      toast.error('Passwords do not match');
      return;
    }
    setLoading(true);
    const { error } = await updatePassword(password);
    setLoading(false);
    if (error) {
      toast.error(error.message || 'Could not update password');
    } else {
      toast.success('Password updated! You can now continue.');
      navigate('/dashboard');
    }
  };

  return (
    <div className="min-h-screen bg-light-surface text-light-on-surface flex flex-col items-center justify-center p-gutter-lg">
      <Link to="/" className="flex items-center gap-gutter-sm mb-gutter-xl">
        <QuoteFlowLogo size={40} variant="purple-box" />
        <span className="font-headline text-headline-md text-light-on-surface">QuoteFlow</span>
      </Link>

      <main className="w-full max-w-md bg-light-surface-container-lowest rounded-lg border border-light-outline-variant/60 shadow-sm p-gutter-xl flex flex-col gap-gutter-lg">
        <div>
          <h1 className="font-headline text-headline-lg text-light-on-surface">Set new password</h1>
          <p className="font-body text-body-md text-light-on-surface-variant mt-1">
            Choose a strong password for your QuoteFlow workspace.
          </p>
        </div>

        <form className="flex flex-col gap-gutter-md" onSubmit={handleSubmit}>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-body text-label-md text-light-on-surface">New Password</span>
            <input
              type="password"
              value={password}
              onChange={e => setPassword(e.target.value)}
              minLength={8}
              required
              placeholder="Minimum 8 characters"
              className="input-field"
            />
          </label>
          <label className="flex flex-col gap-gutter-xs">
            <span className="font-body text-label-md text-light-on-surface">Confirm Password</span>
            <input
              type="password"
              value={confirm}
              onChange={e => setConfirm(e.target.value)}
              minLength={8}
              required
              placeholder="Re-enter password"
              className="input-field"
            />
          </label>
          <button
            type="submit"
            disabled={loading}
            className="w-full btn-primary py-3"
          >
            {loading ? 'Updating…' : 'Update Password'}
          </button>
        </form>
      </main>
    </div>
  );
}
