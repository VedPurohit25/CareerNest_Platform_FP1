import { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Briefcase, Send } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/auth-context';

export default function RecruiterQueryPage() {
  const { user } = useAuth();
  const [jobs, setJobs] = useState([]);
  const [selectedJobId, setSelectedJobId] = useState('');
  const [targetEmployerEmail, setTargetEmployerEmail] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [queries, setQueries] = useState([]);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState({ type: '', text: '' });

  useEffect(() => {
    let ignore = false;

    axiosClient
      .get('/api/jobs')
      .then((res) => {
        if (ignore) return;
        const list = Array.isArray(res.data) ? res.data : res.data?.content || [];
        setJobs(list);
      })
      .catch(() => {});

    return () => {
      ignore = true;
    };
  }, []);

  const refreshQueries = useCallback(async () => {
    if (!user) return;
    try {
      const res = await axiosClient.get('/api/queries/my');
      const sent = (res.data?.sent || []).filter((q) => q.queryType === 'RECRUITER');
      const received = res.data?.received || [];
      setQueries(
        user.role === 'EMPLOYER'
          ? received.map((r) => ({ ...r, _direction: 'Received' }))
          : sent.map((s) => ({ ...s, _direction: 'Sent' }))
      );
    } catch {
      // Ignore
    }
  }, [user]);

  useEffect(() => {
    if (!user) return;
    let ignore = false;

    axiosClient
      .get('/api/queries/my')
      .then((res) => {
        if (ignore) return;
        const sent = (res.data?.sent || []).filter((q) => q.queryType === 'RECRUITER');
        const received = res.data?.received || [];
        setQueries(
          user.role === 'EMPLOYER'
            ? received.map((r) => ({ ...r, _direction: 'Received' }))
            : sent.map((s) => ({ ...s, _direction: 'Sent' }))
        );
      })
      .catch(() => {
        // Ignore
      });

    return () => {
      ignore = true;
    };
  }, [user]);

  const handleJobSelect = (jobId) => {
    setSelectedJobId(jobId);
    const job = jobs.find((j) => String(j.id) === String(jobId));
    if (job) {
      const employerEmail = job.postedByEmail || job.employerEmail || job.recruiterEmail || '';
      if (employerEmail) setTargetEmployerEmail(employerEmail);
      if (!subject) setSubject(`Question regarding ${job.title || 'Job Opening'}`);
    }
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setFeedback({ type: '', text: '' });
    if (!user) {
      setFeedback({ type: 'error', text: 'Please sign in first to ask a query to a recruiter.' });
      return;
    }

    const chosenJob = jobs.find((j) => String(j.id) === String(selectedJobId));
    setSubmitting(true);
    try {
      await axiosClient.post('/api/queries/recruiter', {
        jobId: chosenJob?.id || selectedJobId || '',
        jobTitle: chosenJob?.title || '',
        targetEmployerId: chosenJob?.employerId || chosenJob?.postedById || '',
        targetEmployerEmail:
          targetEmployerEmail ||
          chosenJob?.postedByEmail ||
          chosenJob?.employerEmail ||
          '',
        subject,
        message,
      });
      setFeedback({ type: 'success', text: 'Your query has been sent to the recruiter.' });
      setSubject('');
      setMessage('');
      await refreshQueries();
    } catch (err) {
      setFeedback({
        type: 'error',
        text: err.response?.data?.message || 'Could not send recruiter query.',
      });
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
        <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-[#0f766e]">
          <Briefcase className="h-3.5 w-3.5" />
          <span>Recruiter Queries</span>
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#1c1917]">
          Ask Query to Recruiter
        </h1>
        <p className="mt-2 text-sm text-stone-600">
          Ask role, eligibility, or interview questions tied to an open job posting on CareerNest.
        </p>

        {!user ? (
          <div className="mt-6 rounded-xl border border-stone-200 bg-[#faf9f6] p-5 text-sm text-stone-700">
            Please{' '}
            <Link to="/login" className="font-semibold text-[#0f766e] underline">
              sign in
            </Link>{' '}
            to send a query to a recruiter or view your recruiter query history.
          </div>
        ) : (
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

            <div className="grid gap-4 sm:grid-cols-2">
              <div>
                <label className="block text-xs font-medium text-stone-700">Select Job Opening</label>
                <select
                  value={selectedJobId}
                  onChange={(e) => handleJobSelect(e.target.value)}
                  className="mt-1 w-full rounded-lg border border-stone-300 bg-white px-3 py-2 text-sm"
                >
                  <option value="">-- Choose a job (optional) --</option>
                  {jobs.map((job) => (
                    <option key={job.id} value={job.id}>
                      {job.title} {job.companyName ? `— ${job.companyName}` : ''}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700">
                  Recruiter / Employer Email
                </label>
                <input
                  type="email"
                  value={targetEmployerEmail}
                  onChange={(e) => setTargetEmployerEmail(e.target.value)}
                  placeholder="recruiter@company.com"
                  className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700">Subject</label>
              <input
                type="text"
                required
                value={subject}
                onChange={(e) => setSubject(e.target.value)}
                placeholder="e.g., Clarification on work mode or required experience"
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700">Your Question</label>
              <textarea
                rows={4}
                required
                value={message}
                onChange={(e) => setMessage(e.target.value)}
                placeholder="Write your question for the hiring team..."
                className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm"
              />
            </div>

            <button
              type="submit"
              disabled={submitting}
              className="inline-flex items-center gap-2 rounded-lg bg-[#0f766e] px-5 py-2.5 text-sm font-medium text-white hover:bg-teal-800 disabled:opacity-60"
            >
              <Send className="h-4 w-4" />
              <span>{submitting ? 'Sending...' : 'Send Query to Recruiter'}</span>
            </button>
          </form>
        )}

        {queries.length > 0 && (
          <div className="mt-10 border-t border-stone-200 pt-6">
            <h2 className="text-base font-semibold text-[#1c1917]">
              {user?.role === 'EMPLOYER' ? 'Queries from Candidates' : 'Your Recruiter Queries'}
            </h2>
            <div className="mt-4 space-y-3">
              {queries.map((q) => (
                <div key={q.id} className="rounded-xl border border-stone-200 bg-[#faf9f6] p-4">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-sm font-semibold text-[#1c1917]">{q.subject}</span>
                    <span className="rounded-full bg-teal-100 px-2.5 py-0.5 text-xs font-medium text-[#0f766e]">
                      {q._direction} • {q.status || 'OPEN'}
                    </span>
                  </div>
                  {q.jobTitle && (
                    <p className="mt-1 text-xs font-medium text-stone-500">Job: {q.jobTitle}</p>
                  )}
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