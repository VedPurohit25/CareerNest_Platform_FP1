import { useState, useEffect } from 'react';
import { useParams, useNavigate, Link } from 'react-router-dom';
import {
  ArrowLeft,
  Building2,
  MapPin,
  IndianRupee,
  Clock,
  Send,
  Trash2,
  CheckCircle2,
  AlertCircle,
  Users,
  Upload,
  Link2,
  FileText,
  ShieldCheck,
  Eye,
  FileCheck2,
  XCircle,
  MessageSquareReply,
  ExternalLink,
  Zap,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/auth-context';
import Badge from '../components/ui/Badge';
import SkeletonCard from '../components/ui/SkeletonCard';

const MAX_RESUME_BYTES = 3 * 1024 * 1024;

function readResumeAsDataUrl(file) {
  return new Promise((resolve, reject) => {
    if (file.size > MAX_RESUME_BYTES) {
      reject(new Error('Resume file must be smaller than 3 MB.'));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected resume file.'));
    reader.readAsDataURL(file);
  });
}

function openResumeInTab(resumeUrl) {
  if (!resumeUrl) return;
  if (!resumeUrl.startsWith('data:')) {
    window.open(resumeUrl, '_blank', 'noopener,noreferrer');
    return;
  }

  try {
    const [header, base64Data] = resumeUrl.split(',');
    const mimeMatch = header.match(/data:(.*?);base64/);
    const mimeType = mimeMatch ? mimeMatch[1] : 'application/pdf';
    const binary = atob(base64Data);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) {
      bytes[i] = binary.charCodeAt(i);
    }
    const blob = new Blob([bytes], { type: mimeType });
    const blobUrl = URL.createObjectURL(blob);
    window.open(blobUrl, '_blank', 'noopener,noreferrer');
    setTimeout(() => URL.revokeObjectURL(blobUrl), 60_000);
  } catch {
    window.open(resumeUrl, '_blank', 'noopener,noreferrer');
  }
}

export default function JobDetailsPage() {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, isAuthenticated } = useAuth();

  const [jobState, setJobState] = useState({
    job: null,
    loading: Boolean(id),
    error: id ? '' : 'Invalid job ID.',
  });

  // Seeker apply state
  const [applyStep, setApplyStep] = useState('FORM'); // 'FORM' | 'REVIEW'
  const [coverLetter, setCoverLetter] = useState('');
  const [resumeUrl, setResumeUrl] = useState('');
  const [resumeFileName, setResumeFileName] = useState('');
  const [verifiedChecked, setVerifiedChecked] = useState(false);
  const [applying, setApplying] = useState(false);
  const [applySuccess, setApplySuccess] = useState('');
  const [applyError, setApplyError] = useState('');
  const [applicantInfo, setApplicantInfo] = useState({
    name: '',
    email: '',
    phone: '',
    skills: [],
  });

  // Employer applicants state
  const [applicants, setApplicants] = useState([]);
  const [deleting, setDeleting] = useState(false);
  const [employerNotice, setEmployerNotice] = useState('');
  const [busyAppId, setBusyAppId] = useState('');

  // Reject with message state per applicant
  const [rejectingAppId, setRejectingAppId] = useState('');
  const [rejectionDrafts, setRejectionDrafts] = useState({});

  // Feedback reply state per applicant
  const [feedbackAppId, setFeedbackAppId] = useState('');
  const [feedbackDrafts, setFeedbackDrafts] = useState({});

  useEffect(() => {
    if (!id) {
      return;
    }

    let active = true;

    (async () => {
      try {
        const res = await axiosClient.get(`/jobs/${id}`);
        if (active) {
          setJobState({ job: res.data, loading: false, error: '' });
        }
      } catch {
        if (active) {
          setJobState({
            job: null,
            loading: false,
            error: 'Job not found or no longer available.',
          });
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [id]);

  // Load saved profile details & default resume for Job Seeker
  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'JOB_SEEKER') {
      return;
    }

    let active = true;

    (async () => {
      try {
        const { data } = await axiosClient.get('/profile');
        if (!active) return;
        const p = data?.profile || {};
        setApplicantInfo({
          name: data?.name || user?.name || '',
          email: data?.email || user?.email || '',
          phone: data?.phone || user?.phone || '',
          skills: Array.isArray(p.skills) ? p.skills : [],
        });
        if (p.resumeUrl) {
          setResumeUrl((prev) => prev || p.resumeUrl);
          setResumeFileName((prev) => prev || p.resumeFileName || 'Saved Profile Resume');
        }
      } catch {
        if (active) {
          setApplicantInfo({
            name: user?.name || '',
            email: user?.email || '',
            phone: user?.phone || '',
            skills: [],
          });
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [isAuthenticated, user]);

  useEffect(() => {
    if (!isAuthenticated || user?.role !== 'EMPLOYER' || !id) {
      return;
    }

    let active = true;

    (async () => {
      try {
        const res = await axiosClient.get(`/applications/job/${id}`);
        if (active) {
          setApplicants(Array.isArray(res.data) ? res.data : []);
        }
      } catch {
        if (active) {
          setApplicants([]);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, [id, isAuthenticated, user?.role]);

  const { job, loading, error } = jobState;

  const replaceApplicant = (updatedApp) => {
    if (!updatedApp?.id) return;
    setApplicants((prev) => prev.map((item) => (item.id === updatedApp.id ? updatedApp : item)));
  };

  const handleMarkApplicationViewed = async (app) => {
    setBusyAppId(app.id);
    setEmployerNotice('');
    try {
      const { data } = await axiosClient.post(`/applications/${app.id}/view-application`);
      replaceApplicant(data);
      setEmployerNotice(`Marked application from ${app.applicantEmail} as viewed.`);
    } catch {
      setEmployerNotice('Could not mark application as viewed.');
    } finally {
      setBusyAppId('');
    }
  };

  const handleMarkResumeViewed = async (app) => {
    if (app.resumeUrl) {
      openResumeInTab(app.resumeUrl);
    }
    setBusyAppId(app.id);
    setEmployerNotice('');
    try {
      const { data } = await axiosClient.post(`/applications/${app.id}/view-resume`);
      replaceApplicant(data);
      setEmployerNotice(`Marked resume from ${app.applicantEmail} as viewed.`);
    } catch {
      setEmployerNotice('Could not mark resume as viewed.');
    } finally {
      setBusyAppId('');
    }
  };

  const handleAcceptApplication = async (app) => {
    setBusyAppId(app.id);
    setEmployerNotice('');
    try {
      const { data } = await axiosClient.patch(`/applications/${app.id}/status`, {
        status: 'ACCEPTED',
      });
      replaceApplicant(data);
      setEmployerNotice(`Application from ${app.applicantEmail} marked as ACCEPTED.`);
    } catch {
      setEmployerNotice('Could not update application status.');
    } finally {
      setBusyAppId('');
    }
  };

  const handleRejectWithMessage = async (e, app) => {
    e.preventDefault();
    const message =
      (rejectionDrafts[app.id] || '').trim() ||
      'Thank you for applying. After reviewing your profile, we have decided not to move forward.';

    setBusyAppId(app.id);
    setEmployerNotice('');
    try {
      const { data } = await axiosClient.patch(`/applications/${app.id}/status`, {
        status: 'REJECTED',
        rejectionMessage: message,
      });
      replaceApplicant(data);
      setRejectingAppId('');
      setEmployerNotice(`Application from ${app.applicantEmail} rejected with message.`);
    } catch {
      setEmployerNotice('Could not send rejection message.');
    } finally {
      setBusyAppId('');
    }
  };

  const handleSendFeedbackReply = async (e, app) => {
    e.preventDefault();
    const reply = (feedbackDrafts[app.id] || '').trim();
    if (!reply) return;

    setBusyAppId(app.id);
    setEmployerNotice('');
    try {
      const { data } = await axiosClient.post(`/applications/${app.id}/feedback-reply`, {
        feedbackReply: reply,
      });
      replaceApplicant(data);
      setFeedbackAppId('');
      setEmployerNotice(`Feedback reply sent to ${app.applicantEmail}.`);
    } catch {
      setEmployerNotice('Could not send feedback reply.');
    } finally {
      setBusyAppId('');
    }
  };

  const handleResumeFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setApplyError('');
    try {
      const dataUrl = await readResumeAsDataUrl(file);
      setResumeUrl(dataUrl);
      setResumeFileName(file.name);
    } catch (err) {
      setApplyError(err.message);
    } finally {
      e.target.value = '';
    }
  };

  const handleProceedToReview = (e) => {
    e.preventDefault();
    setApplyError('');
    setApplySuccess('');

    if (!resumeUrl.trim()) {
      setApplyError('Please provide a resume link or upload a resume file before reviewing.');
      return;
    }
    if (!coverLetter.trim()) {
      setApplyError('Please enter a cover note before reviewing.');
      return;
    }
    setVerifiedChecked(false);
    setApplyStep('REVIEW');
  };

  const handleApply = async (e) => {
    e.preventDefault();
    setApplyError('');
    setApplySuccess('');

    if (!verifiedChecked) {
      setApplyError('Please confirm that all details are accurate before submitting.');
      return;
    }

    setApplying(true);

    try {
      await axiosClient.post('/applications/apply', {
        jobId: id,
        applicantEmail: applicantInfo.email || user.email,
        coverLetter: coverLetter.trim(),
        resumeUrl: resumeUrl.trim(),
        resumeFileName:
          resumeFileName.trim() ||
          (resumeUrl.trim().startsWith('data:') ? 'Uploaded Resume' : 'Resume Link'),
      });
      setApplySuccess('Application submitted! Confirmation details have been triggered.');
      setCoverLetter('');
      setResumeUrl('');
      setResumeFileName('');
      setVerifiedChecked(false);
      setApplyStep('FORM');
    } catch (err) {
      setApplyError(
        typeof err.response?.data === 'string'
          ? err.response.data
          : 'Could not submit application. Please try again.'
      );
    } finally {
      setApplying(false);
    }
  };

  const handleDeleteJob = async () => {
    if (!window.confirm('Delete this job posting and all associated applications?')) return;
    setDeleting(true);
    try {
      await axiosClient.delete(`/jobs/${id}`);
      navigate('/jobs');
    } catch {
      setJobState((prev) => ({
        ...prev,
        error: 'Failed to delete job. Make sure you have Employer permissions.',
      }));
      setDeleting(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8">
        <SkeletonCard />
      </div>
    );
  }

  if (error || !job) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-8 space-y-4">
        <Link
          to="/jobs"
          className="inline-flex items-center gap-1.5 text-sm text-teal-700 hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Jobs
        </Link>
        <div className="card-surface p-6 text-red-700">{error || 'Job not found.'}</div>
      </div>
    );
  }

  const isUploadedFile = resumeUrl.startsWith('data:');
  const trimmedApplyUrl = typeof job.applyUrl === 'string' ? job.applyUrl.trim() : '';
  const isExternalApply =
    String(job.applicationMode || '').toUpperCase() === 'EXTERNAL_LINK' &&
    Boolean(trimmedApplyUrl);

  return (
    <div className="max-w-4xl mx-auto px-4 py-8 space-y-6">
      <div className="flex items-center justify-between gap-4">
        <Link
          to="/jobs"
          className="inline-flex items-center gap-1.5 text-sm font-medium text-stone-600 hover:text-stone-900"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Jobs
        </Link>

        {isAuthenticated && user?.role === 'EMPLOYER' && (
          <button
            type="button"
            onClick={handleDeleteJob}
            disabled={deleting}
            className="btn-danger min-h-9! px-3!"
          >
            <Trash2 className="w-4 h-4" />
            {deleting ? 'Deleting...' : 'Delete Job'}
          </button>
        )}
      </div>

      <section className="card-surface p-6 sm:p-8 space-y-5">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <h1 className="text-2xl font-bold text-stone-900">{job.title}</h1>
            <div className="flex items-center gap-2 text-stone-600 mt-1.5">
              <Building2 className="w-4 h-4 text-stone-400" />
              <span className="font-medium">{job.company}</span>
            </div>
          </div>
          {job.jobType && <Badge variant="teal">{job.jobType.replace('_', ' ')}</Badge>}
        </div>

        <div className="flex flex-wrap gap-4 text-sm text-stone-600 pb-4 border-b border-stone-200">
          {job.location && (
            <span className="inline-flex items-center gap-1.5">
              <MapPin className="w-4 h-4 text-stone-400" />
              {job.location}
            </span>
          )}
          {job.salary && (
            <span className="inline-flex items-center gap-1.5">
              <IndianRupee className="w-4 h-4 text-stone-400" />
              {job.salary}
            </span>
          )}
          {job.createdAt && (
            <span className="inline-flex items-center gap-1.5">
              <Clock className="w-4 h-4 text-stone-400" />
              Posted {new Date(job.createdAt).toLocaleDateString()}
            </span>
          )}
        </div>

        <div className="space-y-2">
          <h2 className="text-base font-semibold text-stone-900">Role Description</h2>
          <p className="text-sm text-stone-700 leading-relaxed whitespace-pre-line">
            {job.description}
          </p>
        </div>

        {Array.isArray(job.requirements) && job.requirements.length > 0 && (
          <div className="space-y-2">
            <h2 className="text-base font-semibold text-stone-900">Required Skills</h2>
            <div className="flex flex-wrap gap-2">
              {job.requirements.map((req, idx) => (
                <Badge key={`${req}-${idx}`} variant="neutral">
                  {req}
                </Badge>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Job Seeker Application Section: External Apply Link vs Direct Quick Apply */}
      {isAuthenticated && user?.role === 'JOB_SEEKER' && (
        isExternalApply ? (
          <section className="card-surface p-6 sm:p-8 flex flex-wrap items-center justify-between gap-4">
            <div className="space-y-1">
              <h2 className="text-lg font-semibold text-stone-900">Apply on Company Website</h2>
              <p className="text-sm text-stone-600">
                This employer accepts applications directly through their external career link.
              </p>
            </div>
            <a
              href={trimmedApplyUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="btn-primary inline-flex items-center gap-2"
            >
              Apply
              <ExternalLink className="w-4 h-4" />
            </a>
          </section>
        ) : (
          <section className="card-surface p-6 sm:p-8 space-y-4">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-lg font-semibold text-stone-900 inline-flex items-center gap-2">
                <Zap className="w-5 h-5 text-teal-700" />
                Quick Apply for this Position
              </h2>
              <span className="text-xs font-medium text-stone-500">
                {applyStep === 'FORM' ? 'Step 1 of 2: Enter Details' : 'Step 2 of 2: Review & Verify'}
              </span>
            </div>

            {applySuccess && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{applySuccess}</span>
              </div>
            )}

            {applyError && (
              <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{applyError}</span>
              </div>
            )}

            {applyStep === 'FORM' ? (
              <form onSubmit={handleProceedToReview} className="space-y-4">
                <div>
                  <label
                    htmlFor="resume-url"
                    className="flex items-center gap-1.5 text-sm font-medium text-stone-700 mb-1"
                  >
                    <Link2 className="w-4 h-4 text-teal-700" />
                    Resume / Portfolio Link
                  </label>
                  <input
                    id="resume-url"
                    type="url"
                    value={isUploadedFile ? '' : resumeUrl}
                    onChange={(e) => {
                      setResumeUrl(e.target.value);
                      setResumeFileName(e.target.value.trim() ? 'Resume Link' : '');
                    }}
                    placeholder="https://drive.google.com/... or GitHub/LinkedIn link"
                    className="input-field"
                  />
                </div>

                <div className="p-3.5 rounded-xl border border-dashed border-stone-300 bg-stone-50/70 space-y-2">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="text-xs font-medium text-stone-700 flex items-center gap-1.5">
                      <FileText className="w-4 h-4 text-teal-700" />
                      Or upload resume (PDF / DOC / DOCX — max 3 MB)
                    </span>
                    <label className="btn-secondary cursor-pointer text-xs py-1.5! px-3!">
                      <Upload className="w-3.5 h-3.5" />
                      Upload File
                      <input
                        type="file"
                        accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                        onChange={handleResumeFileUpload}
                        className="hidden"
                      />
                    </label>
                  </div>

                  {resumeUrl && (
                    <div className="flex items-center justify-between gap-2 text-xs text-emerald-800 bg-emerald-50 border border-emerald-200 rounded-lg px-3 py-1.5">
                      <span className="inline-flex items-center gap-1.5 truncate">
                        <CheckCircle2 className="w-3.5 h-3.5 shrink-0" />
                        <strong className="truncate">
                          {resumeFileName || (isUploadedFile ? 'Uploaded Resume' : resumeUrl)}
                        </strong>
                      </span>
                      <button
                        type="button"
                        onClick={() => {
                          setResumeUrl('');
                          setResumeFileName('');
                        }}
                        className="text-red-600 hover:underline shrink-0 cursor-pointer"
                      >
                        Clear
                      </button>
                    </div>
                  )}
                </div>

                <div>
                  <label
                    htmlFor="cover-letter"
                    className="block text-sm font-medium text-stone-700 mb-1"
                  >
                    Cover Note
                  </label>
                  <textarea
                    id="cover-letter"
                    rows={4}
                    required
                    value={coverLetter}
                    onChange={(e) => setCoverLetter(e.target.value)}
                    placeholder="Briefly highlight why you're a strong match for this role..."
                    className="input-field min-h-24!"
                  />
                </div>

                <button type="submit" className="btn-primary">
                  Review &amp; Verify
                </button>
              </form>
            ) : (
              <form onSubmit={handleApply} className="space-y-4">
                <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-3 text-xs">
                  <div className="flex items-center gap-1.5 font-semibold text-sm text-stone-900">
                    <ShieldCheck className="w-4 h-4 text-teal-700" />
                    <span>Verify Your Application Details</span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-stone-200">
                    <div>
                      <span className="text-stone-500">Role:</span>{' '}
                      <span className="font-semibold text-stone-800">{job.title}</span>
                    </div>
                    <div>
                      <span className="text-stone-500">Applicant:</span>{' '}
                      <span className="font-semibold text-stone-800">
                        {applicantInfo.name || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-stone-500">Email:</span>{' '}
                      <span className="font-medium text-stone-800">
                        {applicantInfo.email || user?.email || '—'}
                      </span>
                    </div>
                    <div>
                      <span className="text-stone-500">Phone:</span>{' '}
                      <span className="font-medium text-stone-800">
                        {applicantInfo.phone || '—'}
                      </span>
                    </div>
                  </div>

                  <div className="pt-2 border-t border-stone-200 space-y-1">
                    <p className="text-stone-500">Submitted Resume:</p>
                    {isUploadedFile ? (
                      <p className="font-semibold text-stone-900">
                        File: {resumeFileName || 'Uploaded Resume'}
                      </p>
                    ) : (
                      <a
                        href={resumeUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="font-medium text-teal-700 hover:underline break-all block"
                      >
                        {resumeUrl}
                      </a>
                    )}
                  </div>

                  <div className="pt-2 border-t border-stone-200 space-y-1">
                    <p className="text-stone-500">Cover Note:</p>
                    <p className="text-stone-800 whitespace-pre-line">{coverLetter}</p>
                  </div>

                  {applicantInfo.skills.length > 0 && (
                    <div className="pt-2 border-t border-stone-200 space-y-1">
                      <p className="text-stone-500">Profile Skills Included:</p>
                      <div className="flex flex-wrap gap-1">
                        {applicantInfo.skills.map((skill) => (
                          <span
                            key={skill}
                            className="px-2 py-0.5 rounded-md bg-teal-50 text-teal-800 border border-teal-200 font-medium"
                          >
                            {skill}
                          </span>
                        ))}
                      </div>
                    </div>
                  )}
                </div>

                <label className="flex items-start gap-2 text-xs text-stone-700 cursor-pointer">
                  <input
                    type="checkbox"
                    checked={verifiedChecked}
                    onChange={(e) => setVerifiedChecked(e.target.checked)}
                    className="mt-0.5"
                  />
                  <span>
                    I have re-verified all submitted details above and confirm they are correct.
                  </span>
                </label>

                <div className="flex flex-wrap items-center gap-3 pt-1">
                  <button
                    type="button"
                    disabled={applying}
                    onClick={() => setApplyStep('FORM')}
                    className="btn-secondary inline-flex items-center gap-1.5"
                  >
                    <ArrowLeft className="w-4 h-4" />
                    Edit Details
                  </button>
                  <button type="submit" disabled={applying} className="btn-primary">
                    <Send className="w-4 h-4" />
                    {applying ? 'Submitting...' : 'Quick Apply'}
                  </button>
                </div>
              </form>
            )}
          </section>
        )
      )}

      {!isAuthenticated && (
        <section className="card-surface p-6 flex flex-wrap items-center justify-between gap-4">
          <p className="text-sm text-stone-700">Sign in as a Job Seeker to apply for this opening.</p>
          <Link to="/login" className="btn-primary">
            Sign In to Apply
          </Link>
        </section>
      )}

      {/* Employer Applicants Overview */}
      {isAuthenticated && user?.role === 'EMPLOYER' && (
        <section className="card-surface p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-2">
            <Users className="w-5 h-5 text-teal-700" />
            <h2 className="text-lg font-semibold text-stone-900">
              Applicants ({applicants.length})
            </h2>
          </div>

          {isExternalApply && (
            <div className="p-3 rounded-lg bg-stone-50 border border-stone-200 text-xs text-stone-700">
              External apply link active:{' '}
              <a
                href={trimmedApplyUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="text-teal-700 font-medium hover:underline break-all"
              >
                {trimmedApplyUrl}
              </a>
            </div>
          )}

          {employerNotice && (
            <div className="p-3 rounded-lg bg-teal-50 border border-teal-200 text-xs font-medium text-teal-900">
              {employerNotice}
            </div>
          )}

          {applicants.length === 0 ? (
            <p className="text-sm text-stone-500">No applications received for this role yet.</p>
          ) : (
            <div className="divide-y divide-stone-200">
              {applicants.map((app) => {
                const isBusy = busyAppId === app.id;
                const badgeVariant =
                  app.status === 'ACCEPTED'
                    ? 'emerald'
                    : app.status === 'REJECTED'
                    ? 'rose'
                    : 'amber';

                return (
                  <div key={app.id} className="py-5 first:pt-0 last:pb-0 space-y-3">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div>
                        <span className="font-medium text-stone-900 text-sm">
                          {app.applicantEmail}
                        </span>
                        <div className="flex flex-wrap gap-2 mt-1 text-[11px] text-stone-500">
                          <span>
                            App Viewed: <strong>{app.viewedByCompany ? 'Yes' : 'No'}</strong>
                          </span>
                          <span>•</span>
                          <span>
                            Resume Viewed: <strong>{app.resumeViewed ? 'Yes' : 'No'}</strong>
                          </span>
                          {app.feedbackRequested && (
                            <>
                              <span>•</span>
                              <span className="text-teal-700 font-semibold">
                                Feedback Requested
                              </span>
                            </>
                          )}
                          {app.issueReported && (
                            <>
                              <span>•</span>
                              <span className="text-rose-700 font-semibold">
                                Issue Reported ({app.issueCategory || 'Issue'})
                              </span>
                            </>
                          )}
                        </div>
                      </div>
                      <Badge variant={badgeVariant}>{app.status || 'PENDING'}</Badge>
                    </div>

                    {app.coverLetter && (
                      <p className="text-sm text-stone-600">{app.coverLetter}</p>
                    )}

                    {app.rejectionMessage && (
                      <p className="text-xs text-rose-800 bg-rose-50 border border-rose-200 rounded-lg p-2.5">
                        <strong>Rejection Message:</strong> {app.rejectionMessage}
                      </p>
                    )}

                    {app.feedbackRequestNote && (
                      <p className="text-xs text-stone-700 bg-stone-50 border border-stone-200 rounded-lg p-2.5">
                        <strong>Applicant Feedback Question:</strong> {app.feedbackRequestNote}
                      </p>
                    )}

                    {app.feedbackReply && (
                      <p className="text-xs text-teal-900 bg-teal-50 border border-teal-200 rounded-lg p-2.5">
                        <strong>Your Feedback Reply:</strong> {app.feedbackReply}
                      </p>
                    )}

                    {app.issueReported && app.issueDescription && (
                      <p className="text-xs text-amber-950 bg-amber-50 border border-amber-200 rounded-lg p-2.5">
                        <strong>Reported Issue ({app.issueCategory}):</strong> {app.issueDescription}
                      </p>
                    )}

                    {/* Employer Action Buttons */}
                    <div className="flex flex-wrap items-center gap-2 pt-1">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => handleMarkApplicationViewed(app)}
                        className="btn-secondary text-xs py-1.5! px-3! inline-flex items-center gap-1.5"
                      >
                        <Eye className="w-3.5 h-3.5 text-teal-700" />
                        {app.viewedByCompany ? 'Application Viewed' : 'Mark Application Viewed'}
                      </button>

                      {app.resumeUrl && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleMarkResumeViewed(app)}
                          className="btn-secondary text-xs py-1.5! px-3! inline-flex items-center gap-1.5"
                        >
                          <FileCheck2 className="w-3.5 h-3.5 text-teal-700" />
                          {app.resumeViewed
                            ? `View Resume (${app.resumeFileName || 'Resume'})`
                            : `Mark Resume Viewed (${app.resumeFileName || 'Resume'})`}
                        </button>
                      )}

                      {app.status !== 'ACCEPTED' && (
                        <button
                          type="button"
                          disabled={isBusy}
                          onClick={() => handleAcceptApplication(app)}
                          className="btn-secondary text-xs py-1.5! px-3! inline-flex items-center gap-1.5"
                        >
                          <CheckCircle2 className="w-3.5 h-3.5 text-emerald-700" />
                          Accept
                        </button>
                      )}

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setRejectingAppId((prev) => (prev === app.id ? '' : app.id));
                          setRejectionDrafts((prev) => ({
                            ...prev,
                            [app.id]:
                              prev[app.id] ??
                              app.rejectionMessage ??
                              'Your application is rejected.',
                          }));
                        }}
                        className="btn-secondary text-xs py-1.5! px-3! inline-flex items-center gap-1.5"
                      >
                        <XCircle className="w-3.5 h-3.5 text-rose-600" />
                        Reject with Message
                      </button>

                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => {
                          setFeedbackAppId((prev) => (prev === app.id ? '' : app.id));
                          setFeedbackDrafts((prev) => ({
                            ...prev,
                            [app.id]: prev[app.id] ?? app.feedbackReply ?? '',
                          }));
                        }}
                        className="btn-secondary text-xs py-1.5! px-3! inline-flex items-center gap-1.5"
                      >
                        <MessageSquareReply className="w-3.5 h-3.5 text-teal-700" />
                        Send Feedback Reply
                      </button>
                    </div>

                    {/* Inline Reject with Message Form */}
                    {rejectingAppId === app.id && (
                      <form
                        onSubmit={(e) => handleRejectWithMessage(e, app)}
                        className="p-3 rounded-xl bg-rose-50/70 border border-rose-200 space-y-2"
                      >
                        <label className="block text-xs font-medium text-rose-900">
                          Rejection Message for Applicant
                        </label>
                        <textarea
                          rows={2}
                          value={rejectionDrafts[app.id] ?? ''}
                          onChange={(e) =>
                            setRejectionDrafts((prev) => ({
                              ...prev,
                              [app.id]: e.target.value,
                            }))
                          }
                          className="input-field text-xs"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setRejectingAppId('')}
                            className="btn-secondary text-xs py-1! px-2.5!"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={isBusy}
                            className="btn-danger text-xs py-1! px-2.5!"
                          >
                            Confirm Rejection
                          </button>
                        </div>
                      </form>
                    )}

                    {/* Inline Send Feedback Reply Form */}
                    {feedbackAppId === app.id && (
                      <form
                        onSubmit={(e) => handleSendFeedbackReply(e, app)}
                        className="p-3 rounded-xl bg-stone-50 border border-stone-200 space-y-2"
                      >
                        <label className="block text-xs font-medium text-stone-800">
                          Feedback Reply for Applicant
                        </label>
                        <textarea
                          rows={2}
                          value={feedbackDrafts[app.id] ?? ''}
                          onChange={(e) =>
                            setFeedbackDrafts((prev) => ({
                              ...prev,
                              [app.id]: e.target.value,
                            }))
                          }
                          placeholder="Share constructive feedback on skills, project depth, or fit..."
                          className="input-field text-xs"
                        />
                        <div className="flex justify-end gap-2">
                          <button
                            type="button"
                            onClick={() => setFeedbackAppId('')}
                            className="btn-secondary text-xs py-1! px-2.5!"
                          >
                            Cancel
                          </button>
                          <button
                            type="submit"
                            disabled={isBusy || !(feedbackDrafts[app.id] || '').trim()}
                            className="btn-primary text-xs py-1! px-2.5!"
                          >
                            Send Reply
                          </button>
                        </div>
                      </form>
                    )}
                  </div>
                );
              })}
            </div>
          )}
        </section>
      )}
    </div>
  );
}