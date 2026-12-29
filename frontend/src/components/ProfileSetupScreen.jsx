import { useState } from 'react';
import { updateProfile } from '../api';
import BrandLogo from './BrandLogo';
import { UserAvatar } from './UserAvatar';

const ProfileSetupScreen = ({
  user,
  token,
  isEditing = false,
  onProfileSaved,
  onCancel,
  onSignOut,
}) => {
  const [name, setName] = useState(user.name || '');
  const [displayName, setDisplayName] = useState(user.displayName || '');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleSubmit = async (e) => {
    e.preventDefault();
    const trimmedName = name.trim();
    const trimmedDisplayName = displayName.trim();

    if (trimmedName.length < 2) {
      setError('Full name must be at least 2 characters');
      return;
    }
    if (trimmedDisplayName.length < 2) {
      setError('Display name must be at least 2 characters');
      return;
    }

    setError('');
    setSubmitting(true);
    try {
      const data = await updateProfile(token, {
        name: trimmedName,
        displayName: trimmedDisplayName,
      });
      onProfileSaved(data);
    } catch (err) {
      setError(err.message || 'Could not save your details');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen w-screen flex items-center justify-center bg-slate-100 p-4">
      <div className="bg-white rounded-xl shadow-md border border-slate-200 w-full max-w-md p-8">
        <div className="flex justify-center mb-4">
          <BrandLogo size="md" showText />
        </div>
        <div className="flex items-center justify-center gap-2 text-[11px] font-medium text-slate-400 mb-6">
          <span className="text-emerald-600 font-semibold">1. Sign In</span>
          <span>→</span>
          <span className="text-blue-600 font-semibold">2. Your Details</span>
          <span>→</span>
          <span>3. Channel</span>
        </div>

        <div className="flex items-center justify-between mb-6 pb-4 border-b border-slate-100">
          <div className="flex items-center gap-3 min-w-0">
            <UserAvatar name={displayName || name || user.email} avatar={user.avatar} size="lg" />
            <div className="min-w-0">
              <p className="text-xs font-medium text-emerald-700">Signed in as</p>
              <p className="text-sm font-semibold text-slate-800 truncate">{user.email}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={onSignOut}
            className="text-xs text-slate-500 hover:text-slate-800 border border-slate-200 rounded-lg px-2.5 py-1 shrink-0"
          >
            Sign Out
          </button>
        </div>

        <h1 className="text-xl font-bold text-slate-900">Complete Your Details</h1>
        <p className="text-sm text-slate-500 mt-1 mb-5">
          Confirm your name and choose the display name shown to others in chat channels.
        </p>

        {error && (
          <div className="mb-4 rounded-lg bg-red-50 border border-red-200 px-3 py-2 text-sm text-red-700">
            {error}
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Full Name
            </label>
            <input
              type="text"
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="Your full name"
              value={name}
              onChange={(e) => setName(e.target.value)}
              maxLength={60}
              disabled={submitting}
              required
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 mb-1">
              Display Name
            </label>
            <input
              type="text"
              className="w-full border border-slate-300 rounded-lg px-3 py-2.5 text-sm focus:outline-none focus:ring-2 focus:ring-blue-500"
              placeholder="e.g. Alex, alex_dev"
              value={displayName}
              onChange={(e) => setDisplayName(e.target.value)}
              maxLength={30}
              disabled={submitting}
              required
            />
            <p className="text-[11px] text-slate-400 mt-1">
              Shown next to every message you send in a channel.
            </p>
          </div>

          <div className="flex gap-2 pt-1">
            {isEditing && onCancel && (
              <button
                type="button"
                onClick={onCancel}
                disabled={submitting}
                className="flex-1 border border-slate-300 text-slate-700 hover:bg-slate-50 font-medium py-2.5 px-4 rounded-lg text-sm transition"
              >
                Cancel
              </button>
            )}
            <button
              type="submit"
              disabled={submitting}
              className="flex-1 bg-blue-600 hover:bg-blue-700 disabled:opacity-50 text-white font-medium py-2.5 px-4 rounded-lg text-sm transition"
            >
              {submitting ? 'Saving...' : isEditing ? 'Save Details' : 'Save & Continue'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
};

export default ProfileSetupScreen;
