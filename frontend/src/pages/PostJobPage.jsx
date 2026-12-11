import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { PlusCircle, AlertCircle, Zap, ExternalLink } from 'lucide-react';
import axiosClient from '../api/axiosClient';

export default function PostJobPage() {
  const navigate = useNavigate();

  const [form, setForm] = useState({
    title: '',
    company: '',
    location: '',
    salary: '',
    jobType: 'FULL_TIME',
    requirementsText: '',
    description: '',
    applicationMode: 'DIRECT',
    applyUrl: '',
  });
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const handleChange = (e) => {
    setForm((prev) => ({ ...prev, [e.target.name]: e.target.value }));
  };

  const handleModeChange = (mode) => {
    setError('');
    setForm((prev) => ({
      ...prev,
      applicationMode: mode,
      applyUrl: mode === 'DIRECT' ? '' : prev.applyUrl,
    }));
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const isExternal = form.applicationMode === 'EXTERNAL_LINK';
    const trimmedApplyUrl = form.applyUrl.trim();

    if (isExternal) {
      if (!trimmedApplyUrl) {
        setError('Please enter an external application URL.');
        return;
      }
      if (!/^https?:\/\//i.test(trimmedApplyUrl)) {
        setError('External apply URL must start with http:// or https://');
        return;
      }
    }

    setSubmitting(true);

    const requirements = form.requirementsText
      .split(',')
      .map((item) => item.trim())
      .filter(Boolean);

    try {
      const { data } = await axiosClient.post('/jobs/post', {
        title: form.title,
        company: form.company,
        location: form.location,
        salary: form.salary,
        jobType: form.jobType,
        requirements,
        description: form.description,
        applicationMode: form.applicationMode,
        applyUrl: isExternal ? trimmedApplyUrl : null,
      });
      navigate(`/jobs/${data.id}`);
    } catch (err) {
      setError(
        err.response?.status === 403
          ? 'Access denied: Only Employer accounts can post jobs.'
          : err.response?.data?.message || 'Failed to create job listing. Please verify your inputs.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const isExternalMode = form.applicationMode === 'EXTERNAL_LINK';

  return (
    <div className="max-w-2xl mx-auto px-4 py-8">
      <div className="card-surface p-6 sm:p-8 space-y-6">
        <div className="space-y-1">
          <h1 className="text-2xl font-bold text-stone-900">Post a New Job</h1>
          <p className="text-sm text-stone-600">Publish an opening to CareerNest candidates</p>
        </div>

        {error && (
          <div className="flex items-start gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Job Title</label>
              <input
                name="title"
                required
                value={form.title}
                onChange={handleChange}
                placeholder="Backend Software Engineer"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Company</label>
              <input
                name="company"
                required
                value={form.company}
                onChange={handleChange}
                placeholder="Acme Tech"
                className="input-field"
              />
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Location</label>
              <input
                name="location"
                required
                value={form.location}
                onChange={handleChange}
                placeholder="Bengaluru / Remote"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Salary / CTC</label>
              <input
                name="salary"
                value={form.salary}
                onChange={handleChange}
                placeholder="8 - 12 LPA"
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Job Type</label>
              <select
                name="jobType"
                value={form.jobType}
                onChange={handleChange}
                className="input-field"
              >
                <option value="FULL_TIME">FULL_TIME</option>
                <option value="PART_TIME">PART_TIME</option>
                <option value="REMOTE">REMOTE</option>
                <option value="INTERNSHIP">INTERNSHIP</option>
              </select>
            </div>
          </div>

          {/* Application Mode Selector: Direct (Quick Apply) vs External Apply Link (Apply) */}
          <div className="space-y-2">
            <label className="block text-sm font-medium text-stone-700">
              How Candidates Should Apply
            </label>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <button
                type="button"
                onClick={() => handleModeChange('DIRECT')}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  !isExternalMode
                    ? 'border-teal-600 bg-teal-50/70 ring-1 ring-teal-600'
                    : 'border-stone-200 bg-white hover:border-stone-300'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-stone-900">
                  <Zap className="w-4 h-4 text-teal-700 shrink-0" />
                  <span>Direct on Platform</span>
                </div>
                <p className="text-xs text-stone-600 mt-1">
                  Shows <strong>Quick Apply</strong> button and collects applications on CareerNest.
                </p>
              </button>

              <button
                type="button"
                onClick={() => handleModeChange('EXTERNAL_LINK')}
                className={`p-3.5 rounded-xl border text-left transition-all cursor-pointer ${
                  isExternalMode
                    ? 'border-teal-600 bg-teal-50/70 ring-1 ring-teal-600'
                    : 'border-stone-200 bg-white hover:border-stone-300'
                }`}
              >
                <div className="flex items-center gap-2 text-sm font-semibold text-stone-900">
                  <ExternalLink className="w-4 h-4 text-teal-700 shrink-0" />
                  <span>External Apply Link</span>
                </div>
                <p className="text-xs text-stone-600 mt-1">
                  Shows <strong>Apply</strong> button that redirects candidates to your career portal.
                </p>
              </button>
            </div>

            {isExternalMode && (
              <div className="pt-2">
                <label className="block text-sm font-medium text-stone-700 mb-1">
                  External Application URL
                </label>
                <input
                  type="url"
                  name="applyUrl"
                  required
                  value={form.applyUrl}
                  onChange={handleChange}
                  placeholder="https://company.com/careers/job-id"
                  className="input-field"
                />
              </div>
            )}
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">
              Required Skills (comma-separated)
            </label>
            <input
              name="requirementsText"
              required
              value={form.requirementsText}
              onChange={handleChange}
              placeholder="Java, Spring Boot, MongoDB, REST APIs"
              className="input-field"
            />
          </div>

          <div>
            <label className="block text-sm font-medium text-stone-700 mb-1">Job Description</label>
            <textarea
              name="description"
              rows={5}
              required
              value={form.description}
              onChange={handleChange}
              placeholder="Describe responsibilities, tech stack, and expectations..."
              className="input-field min-h-28!"
            />
          </div>

          <button type="submit" disabled={submitting} className="btn-primary w-full">
            <PlusCircle className="w-4 h-4" />
            {submitting ? 'Publishing...' : 'Publish Job'}
          </button>
        </form>
      </div>
    </div>
  );
}