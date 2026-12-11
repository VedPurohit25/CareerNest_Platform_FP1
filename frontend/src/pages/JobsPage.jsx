import { useState, useEffect, useCallback } from 'react';
import {
  Search,
  MapPin,
  RotateCcw,
  Briefcase,
  Upload,
  Link2,
  FileText,
  CheckCircle2,
  ShieldCheck,
  ArrowLeft,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/auth-context';
import JobCard from '../components/ui/JobCard';
import SkeletonCard from '../components/ui/SkeletonCard';
import Modal from '../components/ui/Modal';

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

async function requestJobs(title = '', location = '') {
  const hasFilters = title.trim() || location.trim();
  const endpoint = hasFilters ? '/jobs/search' : '/jobs';
  const params = hasFilters
    ? {
        ...(title.trim() ? { title: title.trim() } : {}),
        ...(location.trim() ? { location: location.trim() } : {}),
      }
    : undefined;

  const { data } = await axiosClient.get(endpoint, { params });
  return Array.isArray(data) ? data : [];
}

export default function JobsPage() {
  const { user, isAuthenticated } = useAuth();

  const [jobs, setJobs] = useState([]);
  const [loading, setLoading] = useState(true);
  const [titleQuery, setTitleQuery] = useState('');
  const [locationQuery, setLocationQuery] = useState('');

  // Quick Apply modal state
  const [selectedJob, setSelectedJob] = useState(null);
  const [applyStep, setApplyStep] = useState('FORM'); // 'FORM' | 'REVIEW'
  const [resumeUrl, setResumeUrl] = useState('');
  const [resumeFileName, setResumeFileName] = useState('');
  const [coverLetter, setCoverLetter] = useState('');
  const [verifiedChecked, setVerifiedChecked] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState('');
  const [applicantInfo, setApplicantInfo] = useState({
    name: '',
    email: '',
    phone: '',
    skills: [],
  });

  const fetchJobs = useCallback(async (title = '', location = '') => {
    setLoading(true);
    try {
      const list = await requestJobs(title, location);
      setJobs(list);
    } catch {
      setJobs([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const list = await requestJobs('', '');
        if (active) {
          setJobs(list);
        }
      } catch {
        if (active) {
          setJobs([]);
        }
      } finally {
        if (active) {
          setLoading(false);
        }
      }
    })();

    return () => {
      active = false;
    };
  }, []);

  const openApplyModal = async (job) => {
    if (
      String(job?.applicationMode || '').toUpperCase() === 'EXTERNAL_LINK' &&
      job?.applyUrl?.trim()
    ) {
      window.open(job.applyUrl.trim(), '_blank', 'noopener,noreferrer');
      return;
    }

    setSelectedJob(job);
    setApplyStep('FORM');
    setResumeUrl('');
    setResumeFileName('');
    setCoverLetter('');
    setVerifiedChecked(false);
    setFeedback('');
    setApplicantInfo({
      name: user?.name || '',
      email: user?.email || '',
      phone: user?.phone || '',
      skills: [],
    });

    try {
      const { data } = await axiosClient.get('/profile');
      const p = data?.profile || {};
      setApplicantInfo({
        name: data?.name || user?.name || '',
        email: data?.email || user?.email || '',
        phone: data?.phone || user?.phone || '',
        skills: Array.isArray(p.skills) ? p.skills : [],
      });
      if (p.resumeUrl) {
        setResumeUrl(p.resumeUrl);
        setResumeFileName(p.resumeFileName || 'Saved Profile Resume');
      }
    } catch {
      // Profile fetch is optional; user can still enter link or upload file directly
    }
  };

  const closeApplyModal = () => {
    if (submitting) return;
    setSelectedJob(null);
    setApplyStep('FORM');
    setResumeUrl('');
    setResumeFileName('');
    setCoverLetter('');
    setVerifiedChecked(false);
    setFeedback('');
  };

  const handleSearch = (e) => {
    e.preventDefault();
    fetchJobs(titleQuery, locationQuery);
  };

  const handleReset = () => {
    setTitleQuery('');
    setLocationQuery('');
    fetchJobs('', '');
  };

  const handleResumeFileUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setFeedback('');
    try {
      const dataUrl = await readResumeAsDataUrl(file);
      setResumeUrl(dataUrl);
      setResumeFileName(file.name);
    } catch (err) {
      setFeedback(err.message);
    } finally {
      e.target.value = '';
    }
  };

  const handleProceedToReview = (e) => {
    e.preventDefault();
    setFeedback('');
    if (!resumeUrl.trim()) {
      setFeedback('Please enter a resume link or upload a resume file before reviewing.');
      return;
    }
    if (!coverLetter.trim()) {
      setFeedback('Please enter a cover note before reviewing.');
      return;
    }
    setVerifiedChecked(false);
    setApplyStep('REVIEW');
  };

  const handleQuickApplySubmit = async (e) => {
    e.preventDefault();
    if (!selectedJob) return;
    if (!verifiedChecked) {
      setFeedback('Please confirm that all details are accurate before submitting.');
      return;
    }

    setSubmitting(true);
    setFeedback('');

    try {
      await axiosClient.post('/applications/apply', {
        jobId: selectedJob.id,
        applicantEmail: applicantInfo.email || user.email,
        resumeUrl: resumeUrl.trim(),
        resumeFileName:
          resumeFileName.trim() ||
          (resumeUrl.trim().startsWith('data:') ? 'Uploaded Resume' : 'Resume Link'),
        coverLetter: coverLetter.trim(),
      });
      setFeedback('Application sent! Closing...');
      setTimeout(() => {
        closeApplyModal();
      }, 1000);
    } catch (err) {
      setFeedback(
        typeof err?.response?.data === 'string'
          ? err.response.data
          : err?.response?.data?.message || 'Could not submit application. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const isUploadedFile = resumeUrl.startsWith('data:');

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 py-8 space-y-6">
      <div className="space-y-1">
        <h1 className="text-2xl sm:text-3xl font-bold text-stone-900">Explore Opportunities</h1>
        <p className="text-sm text-stone-600">
          Search open roles across engineering, product, and operations
        </p>
      </div>

      {/* Search Bar */}
      <form onSubmit={handleSearch} className="card-surface p-4 grid grid-cols-1 sm:grid-cols-12 gap-3">
        <div className="sm:col-span-5 relative">
          <Search className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={titleQuery}
            onChange={(e) => setTitleQuery(e.target.value)}
            placeholder="Job title or keyword (e.g. Java, React)"
            className="input-field pl-10!"
          />
        </div>

        <div className="sm:col-span-4 relative">
          <MapPin className="w-4 h-4 text-stone-400 absolute left-3.5 top-3.5" />
          <input
            type="text"
            value={locationQuery}
            onChange={(e) => setLocationQuery(e.target.value)}
            placeholder="Location (e.g. Bengaluru, Remote)"
            className="input-field pl-10!"
          />
        </div>

        <div className="sm:col-span-3 flex gap-2">
          <button type="submit" className="btn-primary flex-1">
            Search
          </button>
          {(titleQuery || locationQuery) && (
            <button
              type="button"
              onClick={handleReset}
              className="btn-secondary px-3!"
              title="Reset filters"
            >
              <RotateCcw className="w-4 h-4" />
            </button>
          )}
        </div>
      </form>

      {/* Job Grid */}
      {loading ? (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
          <SkeletonCard />
        </div>
      ) : jobs.length === 0 ? (
        <div className="card-surface p-10 text-center space-y-2">
          <Briefcase className="w-8 h-8 text-stone-400 mx-auto" />
          <h2 className="text-base font-semibold text-stone-900">No matching jobs found</h2>
          <p className="text-sm text-stone-600">Try clearing your filters or checking back soon.</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {jobs.map((job) => (
            <JobCard
              key={job.id}
              job={job}
              showApply={isAuthenticated && user?.role === 'JOB_SEEKER'}
              onQuickApply={openApplyModal}
            />
          ))}
        </div>
      )}

      {/* Quick Apply Modal */}
      <Modal
        isOpen={!!selectedJob}
        onClose={closeApplyModal}
        title={
          selectedJob
            ? applyStep === 'FORM'
              ? `Quick Apply to ${selectedJob.title}`
              : `Review & Verify — ${selectedJob.title}`
            : 'Quick Apply'
        }
      >
        {feedback && (
          <p
            className={`mb-4 text-sm font-medium p-3 rounded-lg border ${
              feedback.includes('sent!')
                ? 'text-teal-800 bg-teal-50 border-teal-200'
                : 'text-red-700 bg-red-50 border-red-200'
            }`}
          >
            {feedback}
          </p>
        )}

        {applyStep === 'FORM' ? (
          <form onSubmit={handleProceedToReview} className="space-y-4">
            {/* Resume Link */}
            <div>
              <label className="flex items-center gap-1.5 text-sm font-medium text-stone-700 mb-1">
                <Link2 className="w-4 h-4 text-teal-700" />
                Resume Link
              </label>
              <input
                type="url"
                value={isUploadedFile ? '' : resumeUrl}
                onChange={(e) => {
                  setResumeUrl(e.target.value);
                  setResumeFileName(e.target.value.trim() ? 'Resume Link' : '');
                }}
                placeholder="https://..."
                className="input-field"
              />
            </div>

            {/* Resume File Upload */}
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

            {/* Cover Note */}
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Cover Note</label>
              <textarea
                rows={3}
                required
                value={coverLetter}
                onChange={(e) => setCoverLetter(e.target.value)}
                placeholder="Why are you interested in this role?"
                className="input-field min-h-20!"
              />
            </div>

            <div className="flex justify-end gap-2 pt-2">
              <button type="button" onClick={closeApplyModal} className="btn-secondary">
                Cancel
              </button>
              <button type="submit" className="btn-primary">
                Review &amp; Verify
              </button>
            </div>
          </form>
        ) : (
          <form onSubmit={handleQuickApplySubmit} className="space-y-4">
            <div className="rounded-xl border border-stone-200 bg-stone-50 p-4 space-y-3 text-xs">
              <div className="flex items-center gap-1.5 font-semibold text-sm text-stone-900">
                <ShieldCheck className="w-4 h-4 text-teal-700" />
                <span>Verify Your Application Details</span>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-stone-200">
                <div>
                  <span className="text-stone-500">Role:</span>{' '}
                  <span className="font-semibold text-stone-800">{selectedJob?.title}</span>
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

            <div className="flex items-center justify-between gap-2 pt-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setApplyStep('FORM')}
                className="btn-secondary inline-flex items-center gap-1.5"
              >
                <ArrowLeft className="w-4 h-4" />
                Edit Details
              </button>
              <button type="submit" disabled={submitting} className="btn-primary">
                {submitting ? 'Sending...' : 'Submit Application'}
              </button>
            </div>
          </form>
        )}
      </Modal>
    </div>
  );
}