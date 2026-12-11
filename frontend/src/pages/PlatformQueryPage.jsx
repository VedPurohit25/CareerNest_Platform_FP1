import { useCallback, useEffect, useState } from 'react';
import { MessageSquarePlus, Send } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/auth-context';

export default function PlatformQueryPage() {
  const { user } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [myQueries, setMyQueries] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  const refreshMyQueries = useCallback(async () => {
    if (!user) return;
    try {
      const res = await axiosClient.get('/api/queries/my');
      const sent = res.data?.sent || [];
      setMyQueries(sent.filter((q) => q.queryType === 'PLATFORM'));
    } catch {
      // Ignore if not signed in
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let ignore = false;

    axiosClient
      .get('/api/queries/my')
      .then((res) => {
        if (ignore) return;
        const sent = res.data?.sent || [];
        setMyQueries(sent.filter((q) => q.queryType === 'PLATFORM'));
      })
      .catch(() => {
        // Ignore if not signed in
      });

    return () => {
      ignore = true;
    };
  }, [user]);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    setSubmitting(true);
    try {
      await axiosClient.post('/api/queries/platform', {
        name: user?.name || name,
        email: user?.email || email,
        subject,
        message,
      });
      setFeedback({ type: 'success', text: 'Platform query submitted successfully.' });
      setSubject('');
      setMessage('');
      await refreshMyQueries();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Failed to submit platform query.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
        <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-[#0f766e]">
          <MessageSquarePlus className="h-3.5 w-3.5" />
          <span>Platform Support</span>
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#1c1917]">
          Ask Query to Platform
        </h1>
        <p className="mt-2 text-sm text-stone-600">
          Report an issue, ask about account or verification steps, or share product feedback with CareerNest.
        </p>

        <form onSubmit={handleSubmit} className="mt-6 space-y-4">
          {feedback.text && (
            <div
              className={`rounded-lg px-4 py-3 text-sm ${
                feedback.type === 'success'
                  ? 'border border-teal-200 bg-teal-50 text-teal-900'
                  : 'border border-red-200 bg-red-50 text-red-800'
              }`}
            >
              {feedback.text}
            </div>
          )}

          {!user && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-stone-700">Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700">Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-stone-700">Topic / Subject</label>
            <input
              type="text"
              required
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="e.g., Profile update issue, OTP verification, or feature request"
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700">Details</label>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Describe your question or issue clearly..."
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0f766e] px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            <span>{submitting ? 'Submitting...' : 'Submit Platform Query'}</span>
          </button>
        </form>

        {user && myQueries.length > 0 && (
          <div className="mt-10 border-t border-stone-200 pt-6">
            <h2 className="text-base font-semibold text-[#1c1917]">Your Submitted Platform Queries</h2>
            <div className="mt-4 space-y-3">
              {myQueries.map((q) => (
                <div key={q.id} className="rounded-xl border border-stone-200 bg-[#faf9f6] p-4">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#1c1917]">{q.subject}</span>
                    <span className="rounded-full bg-teal-100 px-2.5 py-0.5 text-xs font-medium text-[#0f766e]">
                      {q.status || 'OPEN'}
                    </span>
                  </div>
                  <p className="mt-1.5 text-sm text-stone-600">{q.message}</p>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}