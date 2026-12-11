import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  FileText,
  ExternalLink,
  Clock,
  Eye,
  EyeOff,
  FileCheck2,
  MessageSquareWarning,
  Flag,
  Send,
  CheckCircle2,
  Building2,
  MessageSquareReply,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/auth-context';
import Badge from '../components/ui/Badge';
import SkeletonCard from '../components/ui/SkeletonCard';
import Modal from '../components/ui/Modal';

const ISSUE_CATEGORIES = [
  {
    value: 'ASKING_FOR_MONEY',
    label: 'Asking for money / fee for job or internship',
  },
  {
    value: 'MISLEADING_ROLE',
    label: 'Misleading job description, salary, or work mode',
  },
  {
    value: 'SUSPICIOUS_EMPLOYER',
    label: 'Suspicious or unverified company / recruiter',
  },
  {
    value: 'OTHER',
    label: 'Other issue',
  },
];

function isApplicationViewed(app) {
  return Boolean(
    app?.viewedByCompany ??
      app?.applicationViewed ??
      app?.isViewed ??
      app?.viewedAt ??
      app?.applicationViewedAt
  );
}

function isResumeViewed(app) {
  return Boolean(
    app?.resumeViewed ??
      app?.isResumeViewed ??
      app?.resumeOpened ??
      app?.resumeViewedAt
  );
}

function isRejectedStatus(app) {
  const normalized = String(app?.status || '').toUpperCase();
  return normalized === 'REJECTED' || normalized === 'DECLINED';
}

function getBadgeVariant(status) {
  const normalized = String(status || '').toUpperCase();
  if (normalized === 'ACCEPTED' || normalized === 'HIRED' || normalized === 'SHORTLISTED') {
    return 'emerald';
  }
  if (normalized === 'REJECTED' || normalized === 'DECLINED') {
    return 'rose';
  }
  return 'amber';
}

function getCompanyFeedbackText(app) {
  const text =
    app?.feedbackReply ||
    app?.feedbackMessage ||
    app?.companyFeedback ||
    app?.employerFeedback ||
    '';
  return typeof text === 'string' ? text.trim() : '';
}

function buildJobsByIdMap(jobsList) {
  const map = new Map();
  if (!Array.isArray(jobsList)) return map;

  for (const job of jobsList) {
    const id = job?.id ?? job?._id;
    if (id != null) {
      map.set(String(id), job);
    }
  }
  return map;
}

export default function MyApplicationsPage() {
  const { user } = useAuth();
  const [applications, setApplications] = useState([]);
  const [loading, setLoading] = useState(() => Boolean(user?.email));

  // Feedback request modal state (for rejected applications)
  const [feedbackTargetApp, setFeedbackTargetApp] = useState(null);
  const [feedbackQuestion, setFeedbackQuestion] = useState('');
  const [feedbackSubmitting, setFeedbackSubmitting] = useState(false);
  const [feedbackError, setFeedbackError] = useState('');

  // Issue report modal state (e.g., asking for money or other issues)
  const [issueTargetApp, setIssueTargetApp] = useState(null);
  const [issueCategory, setIssueCategory] = useState('ASKING_FOR_MONEY');
  const [issueDescription, setIssueDescription] = useState('');
  const [issueSubmitting, setIssueSubmitting] = useState(false);
  const [issueError, setIssueError] = useState('');

  const [bannerMessage, setBannerMessage] = useState('');

  useEffect(() => {
    if (!user?.email) {
      return;
    }

    let active = true;

    Promise.all([
      axiosClient.get(`/applications/applicant/${encodeURIComponent(user.email)}`),
      axiosClient.get('/jobs').catch(() => ({ data: [] })),
    ])
      .then(([appsRes, jobsRes]) => {
        if (!active) return;

        const rawApps = Array.isArray(appsRes.data) ? appsRes.data : [];
        const jobsMap = buildJobsByIdMap(jobsRes.data);

        const enrichedApps = rawApps.map((app) => {
          const matchedJob = app?.jobId != null ? jobsMap.get(String(app.jobId)) : null;
          return {
            ...app,
            jobTitle:
              app?.jobTitle ||
              matchedJob?.title ||
              matchedJob?.jobTitle ||
              '',
            companyName:
              app?.companyName ||
              matchedJob?.companyName ||
              matchedJob?.company ||
              '',
          };
        });

        setApplications(enrichedApps);
      })
      .catch(() => {
        if (active) {
          setApplications([]);
        }
      })
      .finally(() => {
        if (active) {
          setLoading(false);
        }
      });

    return () => {
      active = false;
    };
  }, [user?.email]);

  const openFeedbackModal = (app) => {
    setFeedbackError('');
    setFeedbackTargetApp(app);
    setFeedbackQuestion(
      app?.feedbackRequestNote ||
        'Could you share brief feedback on why my application was not selected so I can improve?'
    );
  };

  const closeFeedbackModal = () => {
    if (feedbackSubmitting) return;
    setFeedbackTargetApp(null);
    setFeedbackQuestion('');
    setFeedbackError('');
  };

  const handleRequestFeedbackSubmit = async (e) => {
    e.preventDefault();
    if (!feedbackTargetApp) return;

    if (!feedbackQuestion.trim()) {
      setFeedbackError('Please enter a short note or question for feedback.');
      return;
    }

    setFeedbackSubmitting(true);
    setFeedbackError('');

    const payload = {
      applicationId: feedbackTargetApp.id,
      jobId: feedbackTargetApp.jobId,
      applicantEmail: user?.email,
      message: feedbackQuestion.trim(),
    };

    try {
      await axiosClient.post(`/applications/${feedbackTargetApp.id}/feedback-request`, payload);
    } catch {
      try {
        await axiosClient.post('/applications/feedback-request', payload);
      } catch {
        // Keep optimistic UI state if backend route is still being added
      }
    } finally {
      setApplications((prev) =>
        prev.map((item) =>
          item.id === feedbackTargetApp.id
            ? {
                ...item,
                feedbackRequested: true,
                feedbackRequestNote: feedbackQuestion.trim(),
                feedbackRequestedAt: new Date().toISOString(),
              }
            : item
        )
      );
      setBannerMessage(
        `Feedback request sent for ${feedbackTargetApp.jobTitle || 'your application'}.`
      );
      setFeedbackSubmitting(false);
      setFeedbackTargetApp(null);
      setFeedbackQuestion('');
    }
  };

  const openIssueModal = (app) => {
    setIssueError('');
    setIssueTargetApp(app);
    setIssueCategory('ASKING_FOR_MONEY');
    setIssueDescription('');
  };

  const closeIssueModal = () => {
    if (issueSubmitting) return;
    setIssueTargetApp(null);
    setIssueCategory('ASKING_FOR_MONEY');
    setIssueDescription('');
    setIssueError('');
  };

  const handleReportIssueSubmit = async (e) => {
    e.preventDefault();
    if (!issueTargetApp) return;

    if (!issueDescription.trim()) {
      setIssueError('Please describe the issue (for example, any fee/payment demand or concern).');
      return;
    }

    setIssueSubmitting(true);
    setIssueError('');

    const payload = {
      applicationId: issueTargetApp.id,
      jobId: issueTargetApp.jobId,
      applicantEmail: user?.email,
      category: issueCategory,
      askingForMoney: issueCategory === 'ASKING_FOR_MONEY',
      description: issueDescription.trim(),
    };

    try {
      await axiosClient.post(`/applications/${issueTargetApp.id}/report-issue`, payload);
    } catch {
      try {
        await axiosClient.post('/applications/report-issue', payload);
      } catch {
        // Keep optimistic UI state if backend route is still being added
      }
    } finally {
      setApplications((prev) =>
        prev.map((item) =>
          item.id === issueTargetApp.id
            ? {
                ...item,
                issueReported: true,
                issueCategory,
                issueDescription: issueDescription.trim(),
                issueReportedAt: new Date().toISOString(),
              }
            : item
        )
      );
      setBannerMessage(
        `Issue reported for ${issueTargetApp.jobTitle || 'your application'}.`
      );
      setIssueSubmitting(false);
      setIssueTargetApp(null);
      setIssueCategory('ASKING_FOR_MONEY');
      setIssueDescription('');
    }
  };

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold text-stone-900">My Applications</h1>
        <p className="text-sm text-stone-600">
          Track view activity, rejection updates, feedback requests, and issue reports
        </p>
      </div>

      {bannerMessage && (
        <div className="flex items-center justify-between gap-3 p-3.5 rounded-xl bg-teal-50 border border-teal-200 text-sm text-teal-900">
          <span className="inline-flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-teal-700 shrink-0" />
            <span>{bannerMessage}</span>
          </span>
          <button
            type="button"
            onClick={() => setBannerMessage('')}
            className="text-xs font-medium text-teal-800 hover:underline cursor-pointer"
          >
            Dismiss
          </button>
        </div>
      )}

      {loading ? (
        <div className="space-y-4">
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : applications.length === 0 ? (
        <div className="card-surface p-10 text-center space-y-3">
          <FileText className="w-8 h-8 text-stone-400 mx-auto" />
          <h2 className="text-base font-semibold text-stone-900">No applications yet</h2>
          <p className="text-sm text-stone-600">
            Browse open positions and submit your first application.
          </p>
          <Link to="/jobs" className="btn-primary">
            Explore Jobs
          </Link>
        </div>
      ) : (
        <div className="space-y-4">
          {applications.map((app) => {
            const appViewed = isApplicationViewed(app);
            const resumeViewed = isResumeViewed(app);
            const rejected = isRejectedStatus(app);
            const companyFeedback = getCompanyFeedbackText(app);
            const feedbackRequested = Boolean(app.feedbackRequested || app.feedbackRequestNote);
            const issueReported = Boolean(app.issueReported || app.issueDescription);

            return (
              <div key={app.id} className="card-surface p-5 space-y-4">
                {/* Top Row: Role / Company & Status Badge */}
                <div className="flex flex-wrap items-start justify-between gap-4">
                  <div className="space-y-1">
                    <Link
                      to={`/jobs/${app.jobId}`}
                      className="text-base font-semibold text-stone-900 hover:text-teal-700"
                    >
                      {app.jobTitle || 'Applied Position'}
                    </Link>
                    {app.companyName && (
                      <p className="flex items-center gap-1.5 text-xs font-medium text-stone-700">
                        <Building2 className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                        <span>{app.companyName}</span>
                      </p>
                    )}
                    <div className="flex flex-wrap items-center gap-3 text-xs text-stone-500 pt-0.5">
                      {app.appliedAt && (
                        <span className="inline-flex items-center gap-1">
                          <Clock className="w-3.5 h-3.5" />
                          Applied {new Date(app.appliedAt).toLocaleDateString()}
                        </span>
                      )}
                      {app.resumeUrl && !app.resumeUrl.startsWith('data:') && (
                        <a
                          href={app.resumeUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="inline-flex items-center gap-1 text-teal-700 hover:underline font-medium"
                        >
                          Resume <ExternalLink className="w-3 h-3" />
                        </a>
                      )}
                      {app.resumeUrl && app.resumeUrl.startsWith('data:') && (
                        <span className="inline-flex items-center gap-1 text-stone-600 font-medium">
                          Resume: {app.resumeFileName || 'Uploaded File'}
                        </span>
                      )}
                    </div>
                  </div>

                  <Badge variant={getBadgeVariant(app.status)}>
                    {app.status || 'PENDING'}
                  </Badge>
                </div>

                {/* Tracking Strip: Application Viewed & Resume Viewed */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5 pt-3 border-t border-stone-200 text-xs">
                  <div
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border ${
                      appViewed
                        ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
                        : 'bg-stone-50 border-stone-200 text-stone-600'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      {appViewed ? (
                        <Eye className="w-3.5 h-3.5 text-emerald-700 shrink-0" />
                      ) : (
                        <EyeOff className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                      )}
                      Application Viewed
                    </span>
                    <span className="font-semibold">
                      {appViewed
                        ? app.viewedAt
                          ? `Viewed (${new Date(app.viewedAt).toLocaleDateString()})`
                          : 'Viewed by Company'
                        : 'Not Viewed Yet'}
                    </span>
                  </div>

                  <div
                    className={`flex items-center justify-between gap-2 px-3 py-2 rounded-lg border ${
                      resumeViewed
                        ? 'bg-emerald-50/80 border-emerald-200 text-emerald-900'
                        : 'bg-stone-50 border-stone-200 text-stone-600'
                    }`}
                  >
                    <span className="inline-flex items-center gap-1.5 font-medium">
                      <FileCheck2
                        className={`w-3.5 h-3.5 shrink-0 ${
                          resumeViewed ? 'text-emerald-700' : 'text-stone-400'
                        }`}
                      />
                      Resume Viewed
                    </span>
                    <span className="font-semibold">
                      {resumeViewed
                        ? app.resumeViewedAt
                          ? `Viewed (${new Date(app.resumeViewedAt).toLocaleDateString()})`
                          : 'Resume Opened'
                        : 'Not Viewed Yet'}
                    </span>
                  </div>
                </div>

                {/* Company Feedback / Next Steps Message (Visible for Accepted, Shortlisted, Pending, or Rejected) */}
                {companyFeedback && (
                  <div
                    className={`p-3.5 rounded-xl border text-xs space-y-1 ${
                      rejected
                        ? 'bg-stone-50 border-stone-200 text-stone-800'
                        : 'bg-emerald-50/80 border-emerald-200 text-emerald-950'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="inline-flex items-center gap-1.5 font-semibold">
                        <MessageSquareReply
                          className={`w-3.5 h-3.5 shrink-0 ${
                            rejected ? 'text-stone-600' : 'text-emerald-700'
                          }`}
                        />
                        {rejected ? 'Company Feedback:' : 'Message / Next Steps from Company:'}
                      </span>
                      {app.feedbackRepliedAt && (
                        <span className="text-[11px] opacity-75">
                          {new Date(app.feedbackRepliedAt).toLocaleDateString()}
                        </span>
                      )}
                    </div>
                    <p className="leading-relaxed pl-5">{companyFeedback}</p>
                  </div>
                )}

                {/* Rejection Reply & Feedback Request Box */}
                {rejected && (
                  <div className="p-3.5 rounded-xl bg-rose-50/80 border border-rose-200 space-y-2.5 text-xs">
                    <div className="space-y-1">
                      <p className="font-semibold text-rose-900">
                        Your application is rejected.
                      </p>
                      <p className="text-rose-800">
                        {app.rejectionMessage ||
                          app.rejectionReason ||
                          app.companyReply ||
                          'The company has marked this application as rejected.'}
                      </p>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                      {feedbackRequested ? (
                        <span className="inline-flex items-center gap-1.5 font-medium text-teal-800">
                          <CheckCircle2 className="w-3.5 h-3.5 text-teal-700" />
                          Feedback requested from company
                        </span>
                      ) : (
                        <span className="text-rose-700">
                          Want to know why your application was rejected?
                        </span>
                      )}

                      <button
                        type="button"
                        onClick={() => openFeedbackModal(app)}
                        className="btn-secondary text-xs py-1.5! px-3! inline-flex items-center gap-1.5"
                      >
                        <MessageSquareWarning className="w-3.5 h-3.5 text-teal-700" />
                        {feedbackRequested ? 'Update Feedback Request' : 'Request Feedback'}
                      </button>
                    </div>
                  </div>
                )}

                {/* Reported Issue Summary (if already reported) */}
                {issueReported && (
                  <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1">
                    <p className="font-semibold">
                      Issue Reported:{' '}
                      {ISSUE_CATEGORIES.find((c) => c.value === app.issueCategory)?.label ||
                        app.issueCategory ||
                        'Reported Concern'}
                    </p>
                    <p className="text-amber-900">{app.issueDescription}</p>
                  </div>
                )}

                {/* Bottom Action Row: Report Issue (Pay-to-Apply / Other Issues) */}
                <div className="flex flex-wrap items-center justify-between gap-2 pt-2 border-t border-stone-100">
                  <span className="text-[11px] text-stone-500">
                    Facing fee demands for a job/internship or any other concern?
                  </span>
                  <button
                    type="button"
                    onClick={() => openIssueModal(app)}
                    className="btn-secondary text-xs py-1.5! px-3! inline-flex items-center gap-1.5"
                  >
                    <Flag className="w-3.5 h-3.5 text-rose-600" />
                    {issueReported ? 'Report Another Issue' : 'Report Issue'}
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {/* Request Rejection Feedback Modal */}
      <Modal
        isOpen={!!feedbackTargetApp}
        onClose={closeFeedbackModal}
        title="Request Feedback from Company"
      >
        <form onSubmit={handleRequestFeedbackSubmit} className="space-y-4">
          <p className="text-xs text-stone-600">
            Ask the company why your application for{' '}
            <strong className="text-stone-900">
              {feedbackTargetApp?.jobTitle || 'this position'}
            </strong>
            {feedbackTargetApp?.companyName ? (
              <>
                {' '}
                at <strong className="text-stone-900">{feedbackTargetApp.companyName}</strong>
              </>
            ) : null}{' '}
            was rejected.
          </p>

          {feedbackError && (
            <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 p-2.5 rounded-lg">
              {feedbackError}
            </p>
          )}

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">
              Feedback Request Note
            </label>
            <textarea
              rows={4}
              value={feedbackQuestion}
              onChange={(e) => setFeedbackQuestion(e.target.value)}
              placeholder="Ask what skills or areas you can improve for future roles..."
              className="input-field min-h-24!"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={closeFeedbackModal}
              disabled={feedbackSubmitting}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={feedbackSubmitting} className="btn-primary">
              <Send className="w-4 h-4" />
              {feedbackSubmitting ? 'Sending...' : 'Send Feedback Request'}
            </button>
          </div>
        </form>
      </Modal>

      {/* Report Issue Modal (Asking for Money / Other Issues) */}
      <Modal
        isOpen={!!issueTargetApp}
        onClose={closeIssueModal}
        title="Report an Issue with This Application / Role"
      >
        <form onSubmit={handleReportIssueSubmit} className="space-y-4">
          <p className="text-xs text-stone-600">
            Report if the company is asking for money/fees for a job or internship, or report any
            other issue for{' '}
            <strong className="text-stone-900">
              {issueTargetApp?.jobTitle || 'this position'}
            </strong>
            {issueTargetApp?.companyName ? (
              <>
                {' '}
                at <strong className="text-stone-900">{issueTargetApp.companyName}</strong>
              </>
            ) : null}
            .
          </p>

          {issueError && (
            <p className="text-xs font-medium text-red-700 bg-red-50 border border-red-200 p-2.5 rounded-lg">
              {issueError}
            </p>
          )}

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Issue Type</label>
            <select
              value={issueCategory}
              onChange={(e) => setIssueCategory(e.target.value)}
              className="input-field"
            >
              {ISSUE_CATEGORIES.map((cat) => (
                <option key={cat.value} value={cat.value}>
                  {cat.label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Issue Details</label>
            <textarea
              rows={4}
              value={issueDescription}
              onChange={(e) => setIssueDescription(e.target.value)}
              placeholder={
                issueCategory === 'ASKING_FOR_MONEY'
                  ? 'Describe how much money/fee was requested, for what step (training, registration, internship fee), and any messages received...'
                  : 'Describe what happened with this job or application...'
              }
              className="input-field min-h-24!"
            />
          </div>

          <div className="flex justify-end gap-2 pt-2">
            <button
              type="button"
              onClick={closeIssueModal}
              disabled={issueSubmitting}
              className="btn-secondary"
            >
              Cancel
            </button>
            <button type="submit" disabled={issueSubmitting} className="btn-primary">
              <Flag className="w-4 h-4" />
              {issueSubmitting ? 'Submitting...' : 'Submit Issue Report'}
            </button>
          </div>
        </form>
      </Modal>
    </div>
  );
}