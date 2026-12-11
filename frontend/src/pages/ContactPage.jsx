import { useState } from 'react';
import { Mail, MapPin, Send } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/auth-context';

export default function ContactPage() {
  const { user } = useAuth();
  const [name, setName] = useState(user?.name || '');
  const [email, setEmail] = useState(user?.email || '');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [status, setStatus] = useState({ type: '', text: '' });

  const handleSubmit = async (e) => {
    e.preventDefault();
    setStatus({ type: '', text: '' });
    setSubmitting(true);
    try {
      await axiosClient.post('/api/queries/contact', {
        name: user?.name || name,
        email: user?.email || email,
        subject,
        message,
      });
      setStatus({
        type: 'success',
        text: 'Your message has been sent. Our team will get back to you soon.',
      });
      setSubject('');
      setMessage('');
    } catch (err) {
      setStatus({
        type: 'error',
        text: err.response?.data?.message || 'Could not send your message. Please try again.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="grid gap-8 lg:grid-cols-3">
        <div className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm">
          <h1 className="text-2xl font-bold text-[#1c1917]">Contact Us</h1>
          <p className="text-sm text-stone-600">
            Have a general question, partnership inquiry, or feedback about CareerNest? Reach out here.
          </p>
          <div className="space-y-3 pt-2 text-sm text-stone-700">
            <div className="flex items-center gap-2.5">
              <Mail className="h-4 w-4 text-[#0f766e]" />
              <span>support@careernest.app</span>
            </div>
            <div className="flex items-center gap-2.5">
              <MapPin className="h-4 w-4 text-[#0f766e]" />
              <span>CareerNest Support Desk</span>
            </div>
          </div>
        </div>

        <form
          onSubmit={handleSubmit}
          className="space-y-4 rounded-2xl border border-stone-200 bg-white p-6 shadow-sm lg:col-span-2"
        >
          {status.text && (
            <div
              className={`rounded-lg px-4 py-3 text-sm ${
                status.type === 'success'
                  ? 'bg-teal-50 text-teal-900 border border-teal-200'
                  : 'bg-red-50 text-red-800 border border-red-200'
              }`}
            >
              {status.text}
            </div>
          )}

          {!user && (
            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-stone-700">Your Name</label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-[#0f766e] focus:outline-none"
                />
              </div>
              <div>
                <label className="block text-xs font-medium text-stone-700">Your Email</label>
                <input
                  type="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-[#0f766e] focus:outline-none"
                />
              </div>
            </div>
          )}

          <div>
            <label className="block text-xs font-medium text-stone-700">Subject</label>
            <input
              type="text"
              value={subject}
              onChange={(e) => setSubject(e.target.value)}
              placeholder="How can we help?"
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-[#0f766e] focus:outline-none"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-stone-700">Message</label>
            <textarea
              rows={4}
              required
              value={message}
              onChange={(e) => setMessage(e.target.value)}
              placeholder="Write your message..."
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm focus:border-[#0f766e] focus:outline-none"
            />
          </div>

          <button
            type="submit"
            disabled={submitting}
            className="inline-flex items-center gap-2 rounded-lg bg-[#0f766e] px-5 py-2.5 text-sm font-medium text-white transition hover:bg-teal-800 disabled:opacity-60"
          >
            <Send className="h-4 w-4" />
            <span>{submitting ? 'Sending...' : 'Send Message'}</span>
          </button>
        </form>
      </div>
    </div>
  );
}