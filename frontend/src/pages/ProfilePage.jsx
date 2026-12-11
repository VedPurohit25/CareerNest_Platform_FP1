import { useEffect, useRef, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  User as UserIcon,
  Briefcase,
  GraduationCap,
  FolderGit2,
  Award,
  FileText,
  ExternalLink,
  Plus,
  Pencil,
  Trash2,
  Upload,
  CheckCircle2,
  AlertCircle,
  Check,
  X,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import Button from '../components/ui/button';

const EMPTY_EDUCATION = {
  institution: '',
  degree: '',
  fieldOfStudy: '',
  startYear: '',
  endYear: '',
  grade: '',
};

const EMPTY_EXPERIENCE = {
  type: 'INTERNSHIP',
  company: '',
  roleTitle: '',
  startDate: '',
  endDate: '',
  current: false,
  description: '',
};

const EMPTY_PROJECT = {
  title: '',
  description: '',
  techStackText: '',
  repoUrl: '',
  liveUrl: '',
};

const EMPTY_CERTIFICATION = {
  name: '',
  issuer: '',
  issueDate: '',
  credentialUrl: '',
};

function readFileAsDataUrl(file, maxBytes) {
  return new Promise((resolve, reject) => {
    if (file.size > maxBytes) {
      reject(new Error(`File must be smaller than ${Math.round(maxBytes / (1024 * 1024))} MB.`));
      return;
    }
    const reader = new FileReader();
    reader.onload = () => resolve(String(reader.result || ''));
    reader.onerror = () => reject(new Error('Could not read the selected file.'));
    reader.readAsDataURL(file);
  });
}

export default function ProfilePage() {
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [successMessage, setSuccessMessage] = useState('');
  const navigate = useNavigate();
  const redirectTimeoutRef = useRef(null);

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phoneDisplay, setPhoneDisplay] = useState('');
  const [avatarUrl, setAvatarUrl] = useState('');
  const [linkedinUrl, setLinkedinUrl] = useState('');
  const [resumeUrl, setResumeUrl] = useState('');
  const [resumeFileName, setResumeFileName] = useState('');

  const [skills, setSkills] = useState([]);
  const [skillInput, setSkillInput] = useState('');

  const [experience, setExperience] = useState([]);
  const [education, setEducation] = useState([]);
  const [projects, setProjects] = useState([]);
  const [certifications, setCertifications] = useState([]);

  const [eduDraft, setEduDraft] = useState({ ...EMPTY_EDUCATION });
  const [editingEduIdx, setEditingEduIdx] = useState(null);

  const [projDraft, setProjDraft] = useState({ ...EMPTY_PROJECT });
  const [editingProjIdx, setEditingProjIdx] = useState(null);

  const [certDraft, setCertDraft] = useState({ ...EMPTY_CERTIFICATION });
  const [editingCertIdx, setEditingCertIdx] = useState(null);

  useEffect(() => {
    return () => {
      if (redirectTimeoutRef.current) {
        clearTimeout(redirectTimeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    let active = true;

    async function loadProfile() {
      setLoading(true);
      setError('');
      try {
        const { data } = await axiosClient.get('/profile');
        if (!active) return;

        const p = data?.profile || {};
        setName(data?.name || '');
        setEmail(data?.email || '');
        setPhoneDisplay(data?.phone || '');
        setAvatarUrl(p.avatarUrl || '');
        setLinkedinUrl(p.linkedinUrl || '');
        setResumeUrl(p.resumeUrl || '');
        setResumeFileName(p.resumeFileName || '');
        setSkills(Array.isArray(p.skills) ? p.skills : []);

        setExperience(
          Array.isArray(p.experience)
            ? p.experience.map((item) => ({
                type: item.type === 'FULL_TIME' ? 'FULL_TIME' : 'INTERNSHIP',
                company: item.company || '',
                roleTitle: item.roleTitle || '',
                startDate: item.startDate || '',
                endDate: item.endDate || '',
                current: Boolean(item.current),
                description: item.description || '',
              }))
            : []
        );

        setEducation(
          Array.isArray(p.education)
            ? p.education.map((item) => ({
                institution: item.institution || '',
                degree: item.degree || '',
                fieldOfStudy: item.fieldOfStudy || '',
                startYear: item.startYear || '',
                endYear: item.endYear || '',
                grade: item.grade || '',
              }))
            : []
        );

        setProjects(
          Array.isArray(p.projects)
            ? p.projects.map((item) => ({
                title: item.title || '',
                description: item.description || '',
                techStackText: Array.isArray(item.techStack) ? item.techStack.join(', ') : '',
                repoUrl: item.repoUrl || '',
                liveUrl: item.liveUrl || '',
              }))
            : []
        );

        setCertifications(
          Array.isArray(p.certifications)
            ? p.certifications.map((item) => ({
                name: item.name || '',
                issuer: item.issuer || '',
                issueDate: item.issueDate || '',
                credentialUrl: item.credentialUrl || '',
              }))
            : []
        );
      } catch (err) {
        if (!active) return;
        setError(
          typeof err.response?.data === 'string'
            ? err.response.data
            : err.response?.data?.message || 'Failed to load profile details.'
        );
      } finally {
        if (active) setLoading(false);
      }
    }

    loadProfile();
    return () => {
      active = false;
    };
  }, []);

  const handlePhotoUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const dataUrl = await readFileAsDataUrl(file, 2 * 1024 * 1024);
      setAvatarUrl(dataUrl);
    } catch (err) {
      setError(err.message);
    } finally {
      e.target.value = '';
    }
  };

  const handleResumeUpload = async (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setError('');
    try {
      const dataUrl = await readFileAsDataUrl(file, 3 * 1024 * 1024);
      setResumeUrl(dataUrl);
      setResumeFileName(file.name);
    } catch (err) {
      setError(err.message);
    } finally {
      e.target.value = '';
    }
  };

  const handleAddSkill = () => {
    const cleaned = skillInput.trim();
    if (!cleaned) return;
    if (!skills.some((s) => s.toLowerCase() === cleaned.toLowerCase())) {
      setSkills((prev) => [...prev, cleaned]);
    }
    setSkillInput('');
  };

  const handleSkillKeyDown = (e) => {
    if (e.key === 'Enter') {
      e.preventDefault();
      handleAddSkill();
    }
  };

  const handleRemoveSkill = (skillToRemove) => {
    setSkills((prev) => prev.filter((s) => s !== skillToRemove));
  };

  const updateListItem = (setter, index, field, value) => {
    setter((prev) =>
      prev.map((item, idx) => (idx === index ? { ...item, [field]: value } : item))
    );
  };

  const removeListItem = (setter, index) => {
    setter((prev) => prev.filter((_, idx) => idx !== index));
  };

  const handleSaveEducationEntry = () => {
    if (!eduDraft.institution.trim() && !eduDraft.degree.trim()) {
      setError('Please enter at least an institution or degree before adding education.');
      return;
    }
    setError('');
    const cleaned = {
      institution: eduDraft.institution.trim(),
      degree: eduDraft.degree.trim(),
      fieldOfStudy: eduDraft.fieldOfStudy.trim(),
      startYear: eduDraft.startYear.trim(),
      endYear: eduDraft.endYear.trim(),
      grade: eduDraft.grade.trim(),
    };

    if (editingEduIdx !== null) {
      setEducation((prev) => prev.map((item, idx) => (idx === editingEduIdx ? cleaned : item)));
      setEditingEduIdx(null);
    } else {
      setEducation((prev) => [...prev, cleaned]);
    }
    setEduDraft({ ...EMPTY_EDUCATION });
  };

  const handleEditEducation = (idx) => {
    setEduDraft({ ...education[idx] });
    setEditingEduIdx(idx);
  };

  const handleCancelEditEducation = () => {
    setEduDraft({ ...EMPTY_EDUCATION });
    setEditingEduIdx(null);
  };

  const handleDeleteEducation = (idx) => {
    removeListItem(setEducation, idx);
    if (editingEduIdx === idx) {
      handleCancelEditEducation();
    } else if (editingEduIdx !== null && editingEduIdx > idx) {
      setEditingEduIdx(editingEduIdx - 1);
    }
  };

  const handleSaveProjectEntry = () => {
    if (!projDraft.title.trim()) {
      setError('Please enter a project title before adding.');
      return;
    }
    setError('');
    const cleaned = {
      title: projDraft.title.trim(),
      description: projDraft.description.trim(),
      techStackText: projDraft.techStackText.trim(),
      repoUrl: projDraft.repoUrl.trim(),
      liveUrl: projDraft.liveUrl.trim(),
    };

    if (editingProjIdx !== null) {
      setProjects((prev) => prev.map((item, idx) => (idx === editingProjIdx ? cleaned : item)));
      setEditingProjIdx(null);
    } else {
      setProjects((prev) => [...prev, cleaned]);
    }
    setProjDraft({ ...EMPTY_PROJECT });
  };

  const handleEditProject = (idx) => {
    setProjDraft({ ...projects[idx] });
    setEditingProjIdx(idx);
  };

  const handleCancelEditProject = () => {
    setProjDraft({ ...EMPTY_PROJECT });
    setEditingProjIdx(null);
  };

  const handleDeleteProject = (idx) => {
    removeListItem(setProjects, idx);
    if (editingProjIdx === idx) {
      handleCancelEditProject();
    } else if (editingProjIdx !== null && editingProjIdx > idx) {
      setEditingProjIdx(editingProjIdx - 1);
    }
  };

  const handleSaveCertificationEntry = () => {
    if (!certDraft.name.trim()) {
      setError('Please enter a certification name before adding.');
      return;
    }
    setError('');
    const cleaned = {
      name: certDraft.name.trim(),
      issuer: certDraft.issuer.trim(),
      issueDate: certDraft.issueDate.trim(),
      credentialUrl: certDraft.credentialUrl.trim(),
    };

    if (editingCertIdx !== null) {
      setCertifications((prev) =>
        prev.map((item, idx) => (idx === editingCertIdx ? cleaned : item))
      );
      setEditingCertIdx(null);
    } else {
      setCertifications((prev) => [...prev, cleaned]);
    }
    setCertDraft({ ...EMPTY_CERTIFICATION });
  };

  const handleEditCertification = (idx) => {
    setCertDraft({ ...certifications[idx] });
    setEditingCertIdx(idx);
  };

  const handleCancelEditCertification = () => {
    setCertDraft({ ...EMPTY_CERTIFICATION });
    setEditingCertIdx(null);
  };

  const handleDeleteCertification = (idx) => {
    removeListItem(setCertifications, idx);
    if (editingCertIdx === idx) {
      handleCancelEditCertification();
    } else if (editingCertIdx !== null && editingCertIdx > idx) {
      setEditingCertIdx(editingCertIdx - 1);
    }
  };

  const handleSaveProfile = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessMessage('');

    const payload = {
      name: name.trim(),
      avatarUrl: avatarUrl.trim(),
      linkedinUrl: linkedinUrl.trim(),
      resumeUrl: resumeUrl.trim(),
      resumeFileName: resumeFileName.trim(),
      skills,
      experience: experience.map((item) => ({
        type: item.type === 'FULL_TIME' ? 'FULL_TIME' : 'INTERNSHIP',
        company: item.company.trim(),
        roleTitle: item.roleTitle.trim(),
        startDate: item.startDate.trim(),
        endDate: item.current ? '' : item.endDate.trim(),
        current: Boolean(item.current),
        description: item.description.trim(),
      })),
      education: education.map((item) => ({
        institution: item.institution.trim(),
        degree: item.degree.trim(),
        fieldOfStudy: item.fieldOfStudy.trim(),
        startYear: item.startYear.trim(),
        endYear: item.endYear.trim(),
        grade: item.grade.trim(),
      })),
      projects: projects.map((item) => ({
        title: item.title.trim(),
        description: item.description.trim(),
        techStack: item.techStackText
          .split(',')
          .map((t) => t.trim())
          .filter(Boolean),
        repoUrl: item.repoUrl.trim(),
        liveUrl: item.liveUrl.trim(),
      })),
      certifications: certifications.map((item) => ({
        name: item.name.trim(),
        issuer: item.issuer.trim(),
        issueDate: item.issueDate.trim(),
        credentialUrl: item.credentialUrl.trim(),
      })),
    };

    setSaving(true);
    try {
      const { data } = await axiosClient.put('/profile', payload);
      const updated = data?.profile || {};
      setName(data?.name ?? name);
      setAvatarUrl(updated.avatarUrl || '');
      setLinkedinUrl(updated.linkedinUrl || '');
      setResumeUrl(updated.resumeUrl || '');
      setResumeFileName(updated.resumeFileName || '');
      setSkills(Array.isArray(updated.skills) ? updated.skills : []);

      window.dispatchEvent(
        new CustomEvent('profile-updated', {
          detail: {
            name: data?.name ?? name.trim(),
            email: data?.email ?? email,
            phone: data?.phone ?? phoneDisplay,
            avatarUrl: updated.avatarUrl || '',
          },
        })
      );

      setSuccessMessage('Job seeker profile saved successfully. Redirecting to Explore Jobs...');

      if (redirectTimeoutRef.current) {
        clearTimeout(redirectTimeoutRef.current);
      }
      redirectTimeoutRef.current = setTimeout(() => {
        navigate('/jobs');
      }, 900);
    } catch (err) {
      setError(
        typeof err.response?.data === 'string'
          ? err.response.data
          : err.response?.data?.message || 'Could not save profile.'
      );
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-10">
        <div className="card-surface p-8 text-center text-sm text-stone-600">
          Loading your job seeker profile...
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Job Seeker Profile</h1>
          <p className="text-sm text-stone-600">
            Complete your photo, skills, experience (employee or internship), education, projects,
            certifications, LinkedIn link, and resume.
          </p>
        </div>
        <Button type="button" variant="primary" loading={saving} onClick={handleSaveProfile}>
          {saving ? 'Saving...' : 'Save Profile'}
        </Button>
      </div>

      {error && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {successMessage && (
        <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
          <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
          <span>{successMessage}</span>
        </div>
      )}

      <form onSubmit={handleSaveProfile} className="space-y-6">
        {/* 1. Photo, Basic Info, LinkedIn & Resume */}
        <section className="card-surface p-6 space-y-5">
          <div className="flex items-center gap-2 text-stone-900 font-semibold">
            <UserIcon className="w-4 h-4 text-teal-700" />
            <h2>Identity, LinkedIn & Resume</h2>
          </div>

          <div className="flex flex-col sm:flex-row items-start sm:items-center gap-5">
            <div className="w-20 h-20 rounded-full bg-stone-100 border border-stone-200 overflow-hidden flex items-center justify-center shrink-0">
              {avatarUrl ? (
                <img src={avatarUrl} alt="Profile" className="w-full h-full object-cover" />
              ) : (
                <UserIcon className="w-8 h-8 text-stone-400" />
              )}
            </div>

            <div className="flex-1 space-y-2 w-full">
              <label className="block text-sm font-medium text-stone-700">Profile Photo</label>
              <div className="flex flex-wrap items-center gap-2">
                <label className="btn-secondary cursor-pointer text-xs">
                  <Upload className="w-3.5 h-3.5" />
                  Upload Photo
                  <input
                    type="file"
                    accept="image/*"
                    onChange={handlePhotoUpload}
                    className="hidden"
                  />
                </label>
                <input
                  type="text"
                  value={avatarUrl.startsWith('data:') ? '' : avatarUrl}
                  onChange={(e) => setAvatarUrl(e.target.value)}
                  placeholder="Or paste image URL (https://...)"
                  className="input-field flex-1 min-w-50"
                />
              </div>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">Full Name</label>
              <input
                type="text"
                value={name}
                onChange={(e) => setName(e.target.value)}
                className="input-field"
              />
            </div>

            <div>
              <label className="block text-sm font-medium text-stone-700 mb-1">
                LinkedIn Profile URL
              </label>
              <div className="relative">
                <input
                  type="url"
                  value={linkedinUrl}
                  onChange={(e) => setLinkedinUrl(e.target.value)}
                  placeholder="https://www.linkedin.com/in/your-profile"
                  className="input-field"
                />
              </div>
              {linkedinUrl && (
                <a
                  href={linkedinUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-teal-700 hover:underline mt-1"
                >
                  <ExternalLink className="w-4 h-4" />
                  Preview LinkedIn link
                </a>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-stone-600">
            <div>
              Email: <span className="font-medium text-stone-800">{email}</span>
            </div>
            <div>
              Phone: <span className="font-medium text-stone-800">{phoneDisplay || '—'}</span>
            </div>
          </div>

          <div className="pt-3 border-t border-stone-200 space-y-2">
            <label className="flex items-center gap-1.5 text-sm font-medium text-stone-700">
              <FileText className="w-4 h-4 text-teal-700" />
              Resume File or Link
            </label>
            <div className="flex flex-wrap items-center gap-2">
              <label className="btn-secondary cursor-pointer text-xs">
                <Upload className="w-3.5 h-3.5" />
                Upload Resume (PDF / DOC)
                <input
                  type="file"
                  accept=".pdf,.doc,.docx,application/pdf,application/msword,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={handleResumeUpload}
                  className="hidden"
                />
              </label>
              <input
                type="text"
                value={resumeUrl.startsWith('data:') ? '' : resumeUrl}
                onChange={(e) => {
                  setResumeUrl(e.target.value);
                  if (!resumeFileName) setResumeFileName('Resume Link');
                }}
                placeholder="Or paste resume link (Google Drive / portfolio URL)"
                className="input-field flex-1 min-w-55"
              />
            </div>
            {(resumeFileName || resumeUrl) && (
              <p className="text-xs text-stone-600">
                Attached resume:{' '}
                <span className="font-medium text-stone-800">
                  {resumeFileName || 'Resume Link provided'}
                </span>
              </p>
            )}
          </div>
        </section>

        {/* 2. Skills */}
        <section className="card-surface p-6 space-y-4">
          <h2 className="text-base font-semibold text-stone-900">Skills</h2>
          <div className="flex gap-2">
            <input
              type="text"
              value={skillInput}
              onChange={(e) => setSkillInput(e.target.value)}
              onKeyDown={handleSkillKeyDown}
              placeholder="Add a skill (e.g., Java, Spring Boot, React) and press Enter"
              className="input-field flex-1"
            />
            <Button type="button" variant="secondary" onClick={handleAddSkill}>
              <Plus className="w-4 h-4" />
              Add
            </Button>
          </div>
          <div className="flex flex-wrap gap-2">
            {skills.map((skill) => (
              <span
                key={skill}
                className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-medium bg-teal-50 text-teal-800 border border-teal-200"
              >
                {skill}
                <button
                  type="button"
                  onClick={() => handleRemoveSkill(skill)}
                  className="text-teal-700 hover:text-red-600"
                  aria-label={`Remove ${skill}`}
                >
                  ×
                </button>
              </span>
            ))}
            {skills.length === 0 && (
              <p className="text-xs text-stone-500">No skills added yet.</p>
            )}
          </div>
        </section>

        {/* 3. Work Experience */}
        <section className="card-surface p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2 text-stone-900 font-semibold">
              <Briefcase className="w-4 h-4 text-teal-700" />
              <h2>Work Experience (Employee or Internship)</h2>
            </div>
            <Button
              type="button"
              variant="secondary"
              size="sm"
              onClick={() => setExperience((prev) => [...prev, { ...EMPTY_EXPERIENCE }])}
            >
              <Plus className="w-4 h-4" />
              Add Experience
            </Button>
          </div>

          {experience.length === 0 && (
            <p className="text-xs text-stone-500">
              No work experience or internship entries added yet.
            </p>
          )}

          <div className="space-y-4">
            {experience.map((exp, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl border border-stone-200 bg-stone-50/50 space-y-3"
              >
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <label className="text-xs font-medium text-stone-700">Role Type:</label>
                    <select
                      value={exp.type}
                      onChange={(e) =>
                        updateListItem(setExperience, idx, 'type', e.target.value)
                      }
                      className="input-field py-1.5 text-sm w-auto"
                    >
                      <option value="INTERNSHIP">Internship</option>
                      <option value="FULL_TIME">Full-Time Employee</option>
                    </select>
                  </div>
                  <button
                    type="button"
                    onClick={() => removeListItem(setExperience, idx)}
                    className="text-xs text-red-600 hover:underline inline-flex items-center gap-1"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                    Remove
                  </button>
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <input
                    type="text"
                    value={exp.company}
                    onChange={(e) => updateListItem(setExperience, idx, 'company', e.target.value)}
                    placeholder="Company / Organization name"
                    className="input-field"
                  />
                  <input
                    type="text"
                    value={exp.roleTitle}
                    onChange={(e) =>
                      updateListItem(setExperience, idx, 'roleTitle', e.target.value)
                    }
                    placeholder="Role / Title (e.g., SDE Intern, Backend Developer)"
                    className="input-field"
                  />
                  <input
                    type="text"
                    value={exp.startDate}
                    onChange={(e) =>
                      updateListItem(setExperience, idx, 'startDate', e.target.value)
                    }
                    placeholder="Start date (e.g., Jan 2026)"
                    className="input-field"
                  />
                  <input
                    type="text"
                    disabled={exp.current}
                    value={exp.current ? 'Present' : exp.endDate}
                    onChange={(e) => updateListItem(setExperience, idx, 'endDate', e.target.value)}
                    placeholder="End date (e.g., Jun 2026)"
                    className="input-field"
                  />
                </div>

                <label className="inline-flex items-center gap-2 text-xs text-stone-700">
                  <input
                    type="checkbox"
                    checked={exp.current}
                    onChange={(e) => updateListItem(setExperience, idx, 'current', e.target.checked)}
                  />
                  Currently working here
                </label>

                <textarea
                  rows={2}
                  value={exp.description}
                  onChange={(e) =>
                    updateListItem(setExperience, idx, 'description', e.target.value)
                  }
                  placeholder="Key responsibilities, tech stack, or impact..."
                  className="input-field"
                />
              </div>
            ))}
          </div>
        </section>

        {/* 4. Education */}
        <section className="card-surface p-6 space-y-4">
          <div className="flex items-center gap-2 text-stone-900 font-semibold">
            <GraduationCap className="w-4 h-4 text-teal-700" />
            <h2>Education</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 p-4 rounded-xl border border-stone-200 bg-stone-50/60 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-700">
                  {editingEduIdx !== null ? 'Edit Education Entry' : 'Add Education'}
                </h3>
                {editingEduIdx !== null && (
                  <button
                    type="button"
                    onClick={handleCancelEditEducation}
                    className="text-xs text-stone-500 hover:text-stone-800 inline-flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    Cancel
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={eduDraft.institution}
                  onChange={(e) => setEduDraft({ ...eduDraft, institution: e.target.value })}
                  placeholder="College / University / School"
                  className="input-field sm:col-span-2"
                />
                <input
                  type="text"
                  value={eduDraft.degree}
                  onChange={(e) => setEduDraft({ ...eduDraft, degree: e.target.value })}
                  placeholder="Degree / Certificate (e.g., B.Tech)"
                  className="input-field"
                />
                <input
                  type="text"
                  value={eduDraft.fieldOfStudy}
                  onChange={(e) => setEduDraft({ ...eduDraft, fieldOfStudy: e.target.value })}
                  placeholder="Field of study (e.g., Computer Engg)"
                  className="input-field"
                />
                <input
                  type="text"
                  value={eduDraft.startYear}
                  onChange={(e) => setEduDraft({ ...eduDraft, startYear: e.target.value })}
                  placeholder="Start year (e.g., 2022)"
                  className="input-field"
                />
                <input
                  type="text"
                  value={eduDraft.endYear}
                  onChange={(e) => setEduDraft({ ...eduDraft, endYear: e.target.value })}
                  placeholder="End year (e.g., 2026)"
                  className="input-field"
                />
                <input
                  type="text"
                  value={eduDraft.grade}
                  onChange={(e) => setEduDraft({ ...eduDraft, grade: e.target.value })}
                  placeholder="CGPA / Percentage (optional)"
                  className="input-field sm:col-span-2"
                />
              </div>

              <div className="flex justify-end">
                <Button type="button" variant="secondary" size="sm" onClick={handleSaveEducationEntry}>
                  {editingEduIdx !== null ? (
                    <>
                      <Check className="w-4 h-4" />
                      Update Education
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      Add to List
                    </>
                  )}
                </Button>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-600">
                Added Education ({education.length})
              </h3>

              {education.length === 0 ? (
                <div className="p-5 rounded-xl border border-dashed border-stone-200 text-center text-xs text-stone-500">
                  No education records added yet. Use the form on the left to add one.
                </div>
              ) : (
                <div className="space-y-3">
                  {education.map((edu, idx) => (
                    <div
                      key={idx}
                      className={`p-4 rounded-xl border transition-colors ${
                        editingEduIdx === idx
                          ? 'border-teal-500 bg-teal-50/40'
                          : 'border-stone-200 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <p className="text-sm font-semibold text-stone-900">
                            {edu.degree || 'Degree'}
                            {edu.fieldOfStudy ? ` in ${edu.fieldOfStudy}` : ''}
                          </p>
                          <p className="text-xs text-stone-700">{edu.institution}</p>
                          <p className="text-xs text-stone-500">
                            {[edu.startYear, edu.endYear].filter(Boolean).join(' – ')}
                            {edu.grade ? ` • Grade: ${edu.grade}` : ''}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleEditEducation(idx)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteEducation(idx)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 5. Projects */}
        <section className="card-surface p-6 space-y-4">
          <div className="flex items-center gap-2 text-stone-900 font-semibold">
            <FolderGit2 className="w-4 h-4 text-teal-700" />
            <h2>Projects</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 p-4 rounded-xl border border-stone-200 bg-stone-50/60 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-700">
                  {editingProjIdx !== null ? 'Edit Project' : 'Add Project'}
                </h3>
                {editingProjIdx !== null && (
                  <button
                    type="button"
                    onClick={handleCancelEditProject}
                    className="text-xs text-stone-500 hover:text-stone-800 inline-flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    Cancel
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={projDraft.title}
                  onChange={(e) => setProjDraft({ ...projDraft, title: e.target.value })}
                  placeholder="Project title"
                  className="input-field sm:col-span-2"
                />
                <input
                  type="text"
                  value={projDraft.techStackText}
                  onChange={(e) => setProjDraft({ ...projDraft, techStackText: e.target.value })}
                  placeholder="Tech stack (comma-separated, e.g., Java, React)"
                  className="input-field sm:col-span-2"
                />
                <input
                  type="url"
                  value={projDraft.repoUrl}
                  onChange={(e) => setProjDraft({ ...projDraft, repoUrl: e.target.value })}
                  placeholder="GitHub / Repository URL"
                  className="input-field"
                />
                <input
                  type="url"
                  value={projDraft.liveUrl}
                  onChange={(e) => setProjDraft({ ...projDraft, liveUrl: e.target.value })}
                  placeholder="Live demo URL (optional)"
                  className="input-field"
                />
                <textarea
                  rows={2}
                  value={projDraft.description}
                  onChange={(e) => setProjDraft({ ...projDraft, description: e.target.value })}
                  placeholder="What you built and key outcomes..."
                  className="input-field sm:col-span-2"
                />
              </div>

              <div className="flex justify-end">
                <Button type="button" variant="secondary" size="sm" onClick={handleSaveProjectEntry}>
                  {editingProjIdx !== null ? (
                    <>
                      <Check className="w-4 h-4" />
                      Update Project
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      Add to List
                    </>
                  )}
                </Button>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-600">
                Added Projects ({projects.length})
              </h3>

              {projects.length === 0 ? (
                <div className="p-5 rounded-xl border border-dashed border-stone-200 text-center text-xs text-stone-500">
                  No projects added yet. Use the form on the left to add one.
                </div>
              ) : (
                <div className="space-y-3">
                  {projects.map((proj, idx) => (
                    <div
                      key={idx}
                      className={`p-4 rounded-xl border transition-colors space-y-2 ${
                        editingProjIdx === idx
                          ? 'border-teal-500 bg-teal-50/40'
                          : 'border-stone-200 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-1">
                          <p className="text-sm font-semibold text-stone-900">{proj.title}</p>
                          {proj.techStackText && (
                            <div className="flex flex-wrap gap-1">
                              {proj.techStackText
                                .split(',')
                                .map((t) => t.trim())
                                .filter(Boolean)
                                .map((tech) => (
                                  <span
                                    key={tech}
                                    className="px-2 py-0.5 rounded-md text-[11px] font-medium bg-stone-100 text-stone-700"
                                  >
                                    {tech}
                                  </span>
                                ))}
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleEditProject(idx)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteProject(idx)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Remove
                          </button>
                        </div>
                      </div>

                      {proj.description && (
                        <p className="text-xs text-stone-600 line-clamp-2">{proj.description}</p>
                      )}

                      {(proj.repoUrl || proj.liveUrl) && (
                        <div className="flex flex-wrap gap-3 pt-1 text-xs">
                          {proj.repoUrl && (
                            <a
                              href={proj.repoUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-teal-700 hover:underline"
                            >
                              <ExternalLink className="w-3 h-3" />
                              Repository
                            </a>
                          )}
                          {proj.liveUrl && (
                            <a
                              href={proj.liveUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-teal-700 hover:underline"
                            >
                              <ExternalLink className="w-3 h-3" />
                              Live Demo
                            </a>
                          )}
                        </div>
                      )}
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        {/* 6. Certifications */}
        <section className="card-surface p-6 space-y-4">
          <div className="flex items-center gap-2 text-stone-900 font-semibold">
            <Award className="w-4 h-4 text-teal-700" />
            <h2>Certifications</h2>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
            <div className="lg:col-span-6 p-4 rounded-xl border border-stone-200 bg-stone-50/60 space-y-3">
              <div className="flex items-center justify-between">
                <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-700">
                  {editingCertIdx !== null ? 'Edit Certification' : 'Add Certification'}
                </h3>
                {editingCertIdx !== null && (
                  <button
                    type="button"
                    onClick={handleCancelEditCertification}
                    className="text-xs text-stone-500 hover:text-stone-800 inline-flex items-center gap-1"
                  >
                    <X className="w-3.5 h-3.5" />
                    Cancel
                  </button>
                )}
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <input
                  type="text"
                  value={certDraft.name}
                  onChange={(e) => setCertDraft({ ...certDraft, name: e.target.value })}
                  placeholder="Certification name"
                  className="input-field sm:col-span-2"
                />
                <input
                  type="text"
                  value={certDraft.issuer}
                  onChange={(e) => setCertDraft({ ...certDraft, issuer: e.target.value })}
                  placeholder="Issuing organization"
                  className="input-field"
                />
                <input
                  type="text"
                  value={certDraft.issueDate}
                  onChange={(e) => setCertDraft({ ...certDraft, issueDate: e.target.value })}
                  placeholder="Issue date (e.g., Oct 2026)"
                  className="input-field"
                />
                <input
                  type="url"
                  value={certDraft.credentialUrl}
                  onChange={(e) => setCertDraft({ ...certDraft, credentialUrl: e.target.value })}
                  placeholder="Credential URL (optional)"
                  className="input-field sm:col-span-2"
                />
              </div>

              <div className="flex justify-end">
                <Button
                  type="button"
                  variant="secondary"
                  size="sm"
                  onClick={handleSaveCertificationEntry}
                >
                  {editingCertIdx !== null ? (
                    <>
                      <Check className="w-4 h-4" />
                      Update Certification
                    </>
                  ) : (
                    <>
                      <Plus className="w-4 h-4" />
                      Add to List
                    </>
                  )}
                </Button>
              </div>
            </div>

            <div className="lg:col-span-6 space-y-3">
              <h3 className="text-xs font-semibold uppercase tracking-wide text-stone-600">
                Added Certifications ({certifications.length})
              </h3>

              {certifications.length === 0 ? (
                <div className="p-5 rounded-xl border border-dashed border-stone-200 text-center text-xs text-stone-500">
                  No certifications added yet. Use the form on the left to add one.
                </div>
              ) : (
                <div className="space-y-3">
                  {certifications.map((cert, idx) => (
                    <div
                      key={idx}
                      className={`p-4 rounded-xl border transition-colors ${
                        editingCertIdx === idx
                          ? 'border-teal-500 bg-teal-50/40'
                          : 'border-stone-200 bg-white'
                      }`}
                    >
                      <div className="flex items-start justify-between gap-2">
                        <div className="space-y-0.5">
                          <p className="text-sm font-semibold text-stone-900">{cert.name}</p>
                          <p className="text-xs text-stone-700">
                            {[cert.issuer, cert.issueDate].filter(Boolean).join(' • ')}
                          </p>
                          {cert.credentialUrl && (
                            <a
                              href={cert.credentialUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-xs text-teal-700 hover:underline pt-1"
                            >
                              <ExternalLink className="w-3 h-3" />
                              View Credential
                            </a>
                          )}
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            onClick={() => handleEditCertification(idx)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-teal-700 hover:underline cursor-pointer"
                          >
                            <Pencil className="w-3.5 h-3.5" />
                            Edit
                          </button>
                          <button
                            type="button"
                            onClick={() => handleDeleteCertification(idx)}
                            className="inline-flex items-center gap-1 text-xs font-medium text-red-600 hover:underline cursor-pointer"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                            Remove
                          </button>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </section>

        <div className="flex justify-end">
          <Button type="submit" variant="primary" loading={saving}>
            {saving ? 'Saving...' : 'Save Complete Profile'}
          </Button>
        </div>
      </form>
    </div>
  );
}