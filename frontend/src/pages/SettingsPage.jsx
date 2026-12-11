import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Bell, CheckCircle2, Save, Settings as SettingsIcon, Shield } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/auth-context';

export default function SettingsPage() {
  const { user } = useAuth();
  const [settings, setSettings] = useState({
    emailNotifications: true,
    smsNotifications: true,
    profilePublic: true,
    termsAccepted: false,
    termsVersion: '1.0',
  });
  const [loading, setLoading] = useState(() => Boolean(user));
  const [saving, setSaving] = useState(false);
  const [message, setMessage] = useState('');

  useEffect(() => {
    if (!user) return;
    let ignore = false;

    axiosClient
      .get('/api/settings')
      .then((res) => {
        if (ignore) return;
        if (res.data) {
          setSettings((prev) => ({ ...prev, ...res.data }));
        }
      })
      .catch(() => {})
      .finally(() => {
        if (!ignore) setLoading(false);
      });

    return () => {
      ignore = true;
    };
  }, [user]);

  const handleSave = async (e) => {
    e.preventDefault();
    setMessage('');
    setSaving(true);
    try {
      const res = await axiosClient.put('/api/settings', {
        emailNotifications: settings.emailNotifications,
        smsNotifications: settings.smsNotifications,
        profilePublic: settings.profilePublic,
      });
      if (res.data) setSettings((prev) => ({ ...prev, ...res.data }));
      setMessage('Preferences saved.');
    } catch {
      setMessage('Could not save settings right now.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
        <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-[#0f766e]">
          <SettingsIcon className="h-3.5 w-3.5" />
          <span>Account Settings</span>
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#1c1917]">Settings</h1>
        <p className="mt-2 text-sm text-stone-600">
          Manage notifications, profile visibility, and account agreements.
        </p>

        {!user ? (
          <div className="mt-6 rounded-xl border border-stone-200 bg-[#faf9f6] p-5 text-sm text-stone-700">
            Sign in to customize your account preferences.{' '}
            <Link to="/login" className="font-semibold text-[#0f766e] underline">
              Sign in
            </Link>
          </div>
        ) : loading ? (
          <p className="mt-6 text-sm text-stone-500">Loading settings...</p>
        ) : (
          <form onSubmit={handleSave} className="mt-6 space-y-6">
            {message && (
              <div className="rounded-lg border border-teal-200 bg-teal-50 px-4 py-3 text-sm text-teal-900">
                {message}
              </div>
            )}

            <div className="space-y-4 rounded-xl border border-stone-200 bg-[#faf9f6] p-5">
              <div className="flex items-center gap-2 text-sm font-semibold text-[#1c1917]">
                <Bell className="h-4 w-4 text-[#0f766e]" />
                <span>Notifications &amp; Visibility</span>
              </div>

              <label className="flex items-center justify-between gap-4 text-sm text-stone-700">
                <span>Email updates for application &amp; account activity</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings.emailNotifications)}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, emailNotifications: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-stone-300 text-[#0f766e]"
                />
              </label>

              <label className="flex items-center justify-between gap-4 text-sm text-stone-700">
                <span>SMS alerts for important status updates</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings.smsNotifications)}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, smsNotifications: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-stone-300 text-[#0f766e]"
                />
              </label>

              <label className="flex items-center justify-between gap-4 text-sm text-stone-700">
                <span>Allow profile visibility during hiring workflows</span>
                <input
                  type="checkbox"
                  checked={Boolean(settings.profilePublic)}
                  onChange={(e) =>
                    setSettings((s) => ({ ...s, profilePublic: e.target.checked }))
                  }
                  className="h-4 w-4 rounded border-stone-300 text-[#0f766e]"
                />
              </label>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-stone-200 bg-[#faf9f6] p-5 text-sm">
              <div className="flex items-center gap-2 text-stone-700">
                <Shield className="h-4 w-4 text-[#0f766e]" />
                <span>
                  Terms &amp; Conditions (v{settings.termsVersion || '1.0'}):{' '}
                  <strong className="text-[#1c1917]">
                    {settings.termsAccepted ? 'Accepted' : 'Pending'}
                  </strong>
                </span>
              </div>
              <div className="flex items-center gap-4">
                <Link to="/terms" className="text-xs font-medium text-[#0f766e] underline">
                  View Terms
                </Link>
                <Link
                  to={user.role === 'EMPLOYER' ? '/employer/profile' : '/profile'}
                  className="inline-flex items-center gap-1 text-xs font-medium text-[#0f766e] underline"
                >
                  <CheckCircle2 className="h-3.5 w-3.5" />
                  <span>Edit Profile</span>
                </Link>
              </div>
            </div>

            <button
              type="submit"
              disabled={saving}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0f766e] px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
            >
              <Save className="h-4 w-4" />
              <span>{saving ? 'Saving...' : 'Save Settings'}</span>
            </button>
          </form>
        )}
      </div>
    </div>
  );
}