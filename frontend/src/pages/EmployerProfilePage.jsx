import { useState, useEffect } from 'react';
import {
  Building2,
  User,
  Mail,
  Phone,
  MapPin,
  Globe,
  Briefcase,
  Camera,
  Save,
  Plus,
  X,
  CheckCircle2,
  AlertCircle,
} from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/auth-context';
import Badge from '../components/ui/Badge';
import SkeletonCard from '../components/ui/SkeletonCard';

const MAX_AVATAR_BYTES = 2 * 1024 * 1024;

export default function EmployerProfilePage() {
  const { user } = useAuth();

  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [notice, setNotice] = useState('');
  const [error, setError] = useState('');

  const [form, setForm] = useState({
    name: '',
    email: '',
    phone: '',
    companyName: '',
    designation: '',
    department: '',
    industry: '',
    companySize: '',
    location: '',
    websiteUrl: '',
    linkedinUrl: '',
    companyBio: '',
    avatarUrl: '',
    hiringFocus: [],
  });

  const [focusInput, setFocusInput] = useState('');

  useEffect(() => {
    let active = true;

    (async () => {
      try {
        const { data } = await axiosClient.get('/employer/profile');
        if (!active) return;
        const ep = data?.employerProfile || {};
        setForm({
          name: data?.name || user?.name || '',
          email: data?.email || user?.email || '',
          phone: data?.phone || user?.phone || '',
          companyName: ep.companyName || '',
          designation: ep.designation || '',
          department: ep.department || '',
          industry: ep.industry || '',
          companySize: ep.companySize || '',
          location: ep.location || '',
          websiteUrl: ep.websiteUrl || '',
          linkedinUrl: ep.linkedinUrl || '',
          companyBio: ep.companyBio || '',
          avatarUrl: ep.avatarUrl || '',
          hiringFocus: Array.isArray(ep.hiringFocus) ? ep.hiringFocus : [],
        });
      } catch {
        if (active) {
          setError('Could not load employer profile details.');
        }
      } finally {
        if (active) setLoading(false);
      }
    })();

    return () => {
      active = false;
    };
  }, [user]);

  const updateField = (key, value) => {
    setForm((prev) => ({ ...prev, [key]: value }));
  };

  const handleAvatarUpload = (e) => {
    const file = e.target.files?.[0];
    if (!file) return;
    if (file.size > MAX_AVATAR_BYTES) {
      setError('Logo / photo must be under 2 MB.');
      e.target.value = '';
      return;
    }

    const reader = new FileReader();
    reader.onload = () => {
      updateField('avatarUrl', String(reader.result || ''));
      setError('');
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleAddFocus = (e) => {
    e.preventDefault();
    const trimmed = focusInput.trim();
    if (!trimmed) return;
    if (!form.hiringFocus.includes(trimmed)) {
      updateField('hiringFocus', [...form.hiringFocus, trimmed]);
    }
    setFocusInput('');
  };

  const handleRemoveFocus = (tag) => {
    updateField(
      'hiringFocus',
      form.hiringFocus.filter((item) => item !== tag)
    );
  };

  const handleSave = async (e) => {
    e.preventDefault();
    setSaving(true);
    setNotice('');
    setError('');

    try {
      const payload = {
        name: form.name.trim(),
        phone: form.phone.trim(),
        employerProfile: {
          companyName: form.companyName.trim(),
          designation: form.designation.trim(),
          department: form.department.trim(),
          industry: form.industry.trim(),
          companySize: form.companySize.trim(),
          location: form.location.trim(),
          websiteUrl: form.websiteUrl.trim(),
          linkedinUrl: form.linkedinUrl.trim(),
          companyBio: form.companyBio.trim(),
          avatarUrl: form.avatarUrl,
          hiringFocus: form.hiringFocus,
        },
      };

      const { data } = await axiosClient.put('/employer/profile', payload);

      // Sync Navbar identity
      window.dispatchEvent(
        new CustomEvent('profile-updated', {
          detail: {
            name: data?.name || form.name,
            avatarUrl: data?.employerProfile?.avatarUrl || form.avatarUrl,
          },
        })
      );

      setNotice('Employer profile updated successfully.');
    } catch {
      setError('Could not save employer profile. Please try again.');
    } finally {
      setSaving(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-5xl mx-auto px-4 py-8">
        <SkeletonCard />
      </div>
    );
  }

  return (
    <div className="max-w-5xl mx-auto px-4 py-8 space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold text-stone-900">Employer &amp; Company Profile</h1>
          <p className="text-sm text-stone-600">
            Manage your recruiter identity and company overview visible across postings.
          </p>
        </div>
        <Badge variant="teal">EMPLOYER ACCOUNT</Badge>
      </div>

      {notice && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
          <CheckCircle2 className="w-4 h-4 shrink-0" />
          <span>{notice}</span>
        </div>
      )}

      {error && (
        <div className="flex items-center gap-2 p-3 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Summary Card */}
        <aside className="card-surface p-6 space-y-5 h-fit">
          <div className="flex flex-col items-center text-center space-y-3">
            <div className="relative">
              {form.avatarUrl ? (
                <img
                  src={form.avatarUrl}
                  alt={form.companyName || form.name}
                  className="w-24 h-24 rounded-2xl object-cover border border-stone-200"
                />
              ) : (
                <div className="w-24 h-24 rounded-2xl bg-teal-50 border border-teal-200 flex items-center justify-center text-teal-700">
                  <Building2 className="w-10 h-10" />
                </div>
              )}

              <label
                title="Upload Company Logo or Avatar"
                className="absolute -bottom-2 -right-2 p-2 rounded-full bg-teal-700 text-white shadow cursor-pointer hover:bg-teal-800"
              >
                <Camera className="w-3.5 h-3.5" />
                <input
                  type="file"
                  accept="image/*"
                  onChange={handleAvatarUpload}
                  className="hidden"
                />
              </label>
            </div>

            <div>
              <h2 className="font-bold text-lg text-stone-900">
                {form.companyName || 'Your Company Name'}
              </h2>
              <p className="text-xs font-medium text-stone-600 mt-0.5">
                {form.name} {form.designation ? `• ${form.designation}` : ''}
              </p>
            </div>
          </div>

          <div className="space-y-2.5 pt-4 border-t border-stone-200 text-xs text-stone-600">
            <div className="flex items-center gap-2">
              <Mail className="w-4 h-4 text-stone-400 shrink-0" />
              <span className="truncate">{form.email}</span>
            </div>
            {form.phone && (
              <div className="flex items-center gap-2">
                <Phone className="w-4 h-4 text-stone-400 shrink-0" />
                <span>{form.phone}</span>
              </div>
            )}
            {form.location && (
              <div className="flex items-center gap-2">
                <MapPin className="w-4 h-4 text-stone-400 shrink-0" />
                <span>{form.location}</span>
              </div>
            )}
            {form.industry && (
              <div className="flex items-center gap-2">
                <Briefcase className="w-4 h-4 text-stone-400 shrink-0" />
                <span>
                  {form.industry} {form.companySize ? `(${form.companySize})` : ''}
                </span>
              </div>
            )}
            {form.websiteUrl && (
              <div className="flex items-center gap-2">
                <Globe className="w-4 h-4 text-stone-400 shrink-0" />
                <a
                  href={form.websiteUrl}
                  target="_blank"
                  rel="noreferrer"
                  className="text-teal-700 hover:underline truncate"
                >
                  {form.websiteUrl}
                </a>
              </div>
            )}
          </div>

          {form.hiringFocus.length > 0 && (
            <div className="pt-4 border-t border-stone-200 space-y-2">
              <p className="text-xs font-semibold text-stone-700">Hiring Focus</p>
              <div className="flex flex-wrap gap-1.5">
                {form.hiringFocus.map((tag) => (
                  <Badge key={tag} variant="neutral">
                    {tag}
                  </Badge>
                ))}
              </div>
            </div>
          )}
        </aside>

        {/* Right Edit Form */}
        <form onSubmit={handleSave} className="lg:col-span-2 card-surface p-6 sm:p-8 space-y-6">
          <div className="space-y-4">
            <h3 className="text-base font-semibold text-stone-900 flex items-center gap-2">
              <User className="w-4 h-4 text-teal-700" />
              Recruiter Contact Details
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Full Name
                </label>
                <input
                  type="text"
                  required
                  value={form.name}
                  onChange={(e) => updateField('name', e.target.value)}
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Work Email (Read-only)
                </label>
                <input
                  type="email"
                  disabled
                  value={form.email}
                  className="input-field bg-stone-100 text-stone-500 cursor-not-allowed"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Phone Number
                </label>
                <input
                  type="tel"
                  value={form.phone}
                  onChange={(e) => updateField('phone', e.target.value)}
                  placeholder="+91 98765 43210"
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Your Designation / Role
                </label>
                <input
                  type="text"
                  value={form.designation}
                  onChange={(e) => updateField('designation', e.target.value)}
                  placeholder="Talent Acquisition Lead / Engineering Manager"
                  className="input-field"
                />
              </div>
            </div>
          </div>

          <div className="space-y-4 pt-4 border-t border-stone-200">
            <h3 className="text-base font-semibold text-stone-900 flex items-center gap-2">
              <Building2 className="w-4 h-4 text-teal-700" />
              Company Information
            </h3>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Company Name
                </label>
                <input
                  type="text"
                  value={form.companyName}
                  onChange={(e) => updateField('companyName', e.target.value)}
                  placeholder="Acme Technologies Pvt Ltd"
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Department
                </label>
                <input
                  type="text"
                  value={form.department}
                  onChange={(e) => updateField('department', e.target.value)}
                  placeholder="Engineering / People Operations"
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Industry
                </label>
                <input
                  type="text"
                  value={form.industry}
                  onChange={(e) => updateField('industry', e.target.value)}
                  placeholder="FinTech, SaaS, Cloud Infrastructure"
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Company Size
                </label>
                <select
                  value={form.companySize}
                  onChange={(e) => updateField('companySize', e.target.value)}
                  className="input-field"
                >
                  <option value="">Select size</option>
                  <option value="1-10 employees">1–10 employees</option>
                  <option value="11-50 employees">11–50 employees</option>
                  <option value="51-200 employees">51–200 employees</option>
                  <option value="201-1000 employees">201–1,000 employees</option>
                  <option value="1000+ employees">1,000+ employees</option>
                </select>
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Headquarters / Office Location
                </label>
                <input
                  type="text"
                  value={form.location}
                  onChange={(e) => updateField('location', e.target.value)}
                  placeholder="Bengaluru, India"
                  className="input-field"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-stone-700 mb-1">
                  Company Website
                </label>
                <input
                  type="url"
                  value={form.websiteUrl}
                  onChange={(e) => updateField('websiteUrl', e.target.value)}
                  placeholder="https://company.example.com"
                  className="input-field"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-stone-700 mb-1">
                About the Company
              </label>
              <textarea
                rows={4}
                value={form.companyBio}
                onChange={(e) => updateField('companyBio', e.target.value)}
                placeholder="Describe your company's mission, culture, and engineering teams..."
                className="input-field min-h-24!"
              />
            </div>
          </div>

          <div className="space-y-3 pt-4 border-t border-stone-200">
            <label className="block text-xs font-medium text-stone-700">
              Primary Hiring Domains / Tech Stack
            </label>
            <div className="flex gap-2">
              <input
                type="text"
                value={focusInput}
                onChange={(e) => setFocusInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === 'Enter') handleAddFocus(e);
                }}
                placeholder="e.g., Java, Spring Boot, React, DevOps"
                className="input-field"
              />
              <button
                type="button"
                onClick={handleAddFocus}
                className="btn-secondary shrink-0"
              >
                <Plus className="w-4 h-4" />
                Add
              </button>
            </div>

            {form.hiringFocus.length > 0 && (
              <div className="flex flex-wrap gap-2">
                {form.hiringFocus.map((tag) => (
                  <span
                    key={tag}
                    className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-teal-50 border border-teal-200 text-xs font-medium text-teal-900"
                  >
                    {tag}
                    <button
                      type="button"
                      onClick={() => handleRemoveFocus(tag)}
                      className="text-teal-700 hover:text-rose-600 cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </span>
                ))}
              </div>
            )}
          </div>

          <div className="flex justify-end pt-2">
            <button type="submit" disabled={saving} className="btn-primary">
              <Save className="w-4 h-4" />
              {saving ? 'Saving Changes...' : 'Save Employer Profile'}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}