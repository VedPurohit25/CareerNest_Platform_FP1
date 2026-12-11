import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Briefcase, AlertCircle, CheckCircle2, ShieldCheck, Eye, EyeOff } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/auth-context';
import Button from '../components/ui/button';

const DRAFT_STORAGE_KEY = 'careernest_register_draft_v1';
const TERMS_VERSION = '1.0';

const COUNTRY_CODES = [
  { code: '+91', label: 'India (+91)' },
  { code: '+1', label: 'US / Canada (+1)' },
  { code: '+44', label: 'UK (+44)' },
  { code: '+61', label: 'Australia (+61)' },
  { code: '+49', label: 'Germany (+49)' },
  { code: '+65', label: 'Singapore (+65)' },
  { code: '+971', label: 'UAE (+971)' },
];

const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const TEN_DIGIT_PHONE_REGEX = /^\d{10}$/;

const DEFAULT_FORM = {
  name: '',
  email: '',
  emailVerified: false,
  countryCode: '+91',
  phone: '',
  phoneVerified: false,
  addressLine1: '',
  addressLine2: '',
  country: 'India',
  state: '',
  city: '',
  pincode: '',
  password: '',
  confirmPassword: '',
  role: 'JOB_SEEKER',
  termsAccepted: false,
};

function loadDraftForm() {
  try {
    const raw = sessionStorage.getItem(DRAFT_STORAGE_KEY);
    if (!raw) return DEFAULT_FORM;
    const parsed = JSON.parse(raw);
    return {
      ...DEFAULT_FORM,
      ...parsed,
      password: '',
      confirmPassword: '',
    };
  } catch {
    return DEFAULT_FORM;
  }
}

function validatePassword(password) {
  if (!password) return 'Password is required.';
  if (password.length < 8) return 'Password must be at least 8 characters long.';
  if (password.length > 20) return 'Password must be at most 20 characters long.';
  if (!/[A-Z]/.test(password)) return 'Password must contain at least one capital letter.';
  if (!/(?:\d.*){2,}/.test(password)) return 'Password must contain at least two numbers.';
  if (!/[^A-Za-z0-9]/.test(password)) return 'Password must contain at least one symbol.';
  return '';
}

export default function RegisterPage() {
  const { register } = useAuth();
  const navigate = useNavigate();

  const [form, setForm] = useState(loadDraftForm);

  // Phone OTP state
  const [phoneOtpSent, setPhoneOtpSent] = useState(false);
  const [phoneOtpInput, setPhoneOtpInput] = useState('');
  const [sendingPhoneOtp, setSendingPhoneOtp] = useState(false);
  const [verifyingPhoneOtp, setVerifyingPhoneOtp] = useState(false);
  const [phoneNotice, setPhoneNotice] = useState('');

  // Email OTP state
  const [emailOtpSent, setEmailOtpSent] = useState(false);
  const [emailOtpInput, setEmailOtpInput] = useState('');
  const [sendingEmailOtp, setSendingEmailOtp] = useState(false);
  const [verifyingEmailOtp, setVerifyingEmailOtp] = useState(false);
  const [emailNotice, setEmailNotice] = useState('');

  // Password visibility state
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);

  const [error, setError] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const fullPhone = `${form.countryCode}${form.phone}`;

  useEffect(() => {
    try {
      const draftToSave = {
        ...form,
        password: '',
        confirmPassword: '',
      };
      sessionStorage.setItem(DRAFT_STORAGE_KEY, JSON.stringify(draftToSave));
    } catch {
      // Ignore storage quota or privacy mode errors
    }
  }, [form]);

  const handleChange = (e) => {
    const { name, value } = e.target;

    if (name === 'phone') {
      const digitsOnly = value.replace(/\D/g, '').slice(0, 10);
      setForm((prev) => ({ ...prev, phone: digitsOnly, phoneVerified: false }));
      setPhoneOtpSent(false);
      setPhoneOtpInput('');
      setPhoneNotice('');
      return;
    }

    if (name === 'countryCode') {
      setForm((prev) => ({ ...prev, countryCode: value, phoneVerified: false }));
      setPhoneOtpSent(false);
      setPhoneOtpInput('');
      setPhoneNotice('');
      return;
    }

    if (name === 'email') {
      setForm((prev) => ({ ...prev, email: value, emailVerified: false }));
      setEmailOtpSent(false);
      setEmailOtpInput('');
      setEmailNotice('');
      return;
    }

    if (name === 'password') {
      setForm((prev) => ({ ...prev, password: value.slice(0, 20) }));
      return;
    }

    if (name === 'confirmPassword') {
      setForm((prev) => ({ ...prev, confirmPassword: value.slice(0, 20) }));
      return;
    }

    setForm((prev) => ({ ...prev, [name]: value }));
  };

  const handleSendEmailOtp = async () => {
    setError('');
    setEmailNotice('');

    const trimmed = form.email.trim();
    if (!EMAIL_REGEX.test(trimmed)) {
      setError('Please enter a valid email address before sending OTP.');
      return;
    }

    setForm((prev) => ({ ...prev, email: trimmed }));
    setSendingEmailOtp(true);
    try {
      const { data } = await axiosClient.post('/auth/send-email-otp', { email: trimmed });
      setEmailOtpSent(true);
      setEmailOtpInput('');
      if (typeof data === 'object' && data?.devOtp) {
        setEmailNotice(`${data.message || 'Email OTP sent.'} Dev OTP: ${data.devOtp}`);
      } else {
        setEmailNotice(
          typeof data === 'string' ? data : `Verification OTP sent to ${trimmed}.`
        );
      }
    } catch (err) {
      setError(
        typeof err.response?.data === 'string'
          ? err.response.data
          : err.response?.data?.message || 'Failed to send email verification OTP.'
      );
    } finally {
      setSendingEmailOtp(false);
    }
  };

  const handleConfirmEmailOtp = async () => {
    setError('');

    const trimmed = form.email.trim();
    if (!EMAIL_REGEX.test(trimmed)) {
      setError('Please enter a valid email address.');
      return;
    }

    if (!emailOtpInput.trim()) {
      setError('Please enter the email verification OTP.');
      return;
    }

    setVerifyingEmailOtp(true);
    try {
      await axiosClient.post('/auth/verify-email-otp', {
        email: trimmed,
        otp: emailOtpInput.trim(),
      });
      setForm((prev) => ({ ...prev, email: trimmed, emailVerified: true }));
      setEmailOtpSent(false);
      setEmailOtpInput('');
      setEmailNotice(`Email ${trimmed} verified.`);
    } catch (err) {
      setError(
        typeof err.response?.data === 'string'
          ? err.response.data
          : err.response?.data?.message || 'Invalid email verification OTP.'
      );
    } finally {
      setVerifyingEmailOtp(false);
    }
  };

  const handleSendPhoneOtp = async () => {
    setError('');
    setPhoneNotice('');

    if (!TEN_DIGIT_PHONE_REGEX.test(form.phone)) {
      setError('Please enter a valid 10-digit phone number before verifying.');
      return;
    }

    setSendingPhoneOtp(true);
    try {
      const { data } = await axiosClient.post('/auth/send-otp', { phone: fullPhone });
      setPhoneOtpSent(true);
      setPhoneOtpInput('');
      if (typeof data === 'object' && data?.devOtp) {
        setPhoneNotice(`${data.message} Dev OTP: ${data.devOtp}`);
      } else {
        setPhoneNotice(
          typeof data === 'string'
            ? data
            : `Verification code sent to ${form.countryCode} ${form.phone}.`
        );
      }
    } catch (err) {
      setError(
        typeof err.response?.data === 'string'
          ? err.response.data
          : err.response?.data?.message || 'Failed to send verification code.'
      );
    } finally {
      setSendingPhoneOtp(false);
    }
  };

  const handleConfirmPhoneOtp = async () => {
    setError('');

    if (!TEN_DIGIT_PHONE_REGEX.test(form.phone)) {
      setError('Phone number must be exactly 10 digits.');
      return;
    }

    if (!phoneOtpInput.trim()) {
      setError('Please enter the verification code.');
      return;
    }

    setVerifyingPhoneOtp(true);
    try {
      await axiosClient.post('/auth/verify-otp', {
        phone: fullPhone,
        otp: phoneOtpInput.trim(),
      });
      setForm((prev) => ({ ...prev, phoneVerified: true }));
      setPhoneOtpSent(false);
      setPhoneOtpInput('');
      setPhoneNotice(`Phone number ${form.countryCode} ${form.phone} verified.`);
    } catch (err) {
      setError(
        typeof err.response?.data === 'string'
          ? err.response.data
          : err.response?.data?.message || 'Invalid verification code.'
      );
    } finally {
      setVerifyingPhoneOtp(false);
    }
  };

  const validateForm = () => {
    if (!form.name.trim()) return 'Full name is required.';
    if (!form.email.trim()) return 'Email address is required.';
    if (!EMAIL_REGEX.test(form.email.trim())) return 'Please enter a valid email address.';
    if (!form.emailVerified) {
      return 'Please verify your email address with OTP before creating your account.';
    }
    if (!TEN_DIGIT_PHONE_REGEX.test(form.phone)) {
      return 'Phone number must be exactly 10 digits.';
    }
    if (!form.phoneVerified) {
      return 'Please verify your phone number before creating your account.';
    }
    if (!form.addressLine1.trim()) return 'Address Line 1 is required.';

    const passwordError = validatePassword(form.password);
    if (passwordError) return passwordError;

    if (form.password !== form.confirmPassword) {
      return 'Password and Confirm Password do not match.';
    }

    if (!form.termsAccepted) {
      return 'You must accept the Terms & Conditions and Privacy & Security Policy to register.';
    }

    return '';
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');

    const validationMessage = validateForm();
    if (validationMessage) {
      setError(validationMessage);
      return;
    }

    setSubmitting(true);

    const payload = {
      name: form.name.trim(),
      email: form.email.trim(),
      emailVerified: form.emailVerified,
      phone: fullPhone,
      countryCode: form.countryCode,
      phoneNumber: form.phone,
      phoneVerified: form.phoneVerified,
      address: {
        addressLine1: form.addressLine1.trim(),
        addressLine2: form.addressLine2.trim(),
        country: form.country.trim(),
        state: form.state.trim(),
        city: form.city.trim(),
        pincode: form.pincode.trim(),
      },
      password: form.password,
      role: form.role,
      termsAccepted: Boolean(form.termsAccepted),
      termsVersion: TERMS_VERSION,
    };

    try {
      await register(payload);
      sessionStorage.removeItem(DRAFT_STORAGE_KEY);
      navigate('/jobs');
    } catch (err) {
      setError(
        typeof err.response?.data === 'string'
          ? err.response.data
          : err.response?.data?.message || 'Registration failed. Please try again.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-10">
      <div className="w-full max-w-2xl card-surface p-6 sm:p-8 space-y-6">
        <div className="text-center space-y-1.5">
          <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center mx-auto">
            <Briefcase className="w-5 h-5" />
          </div>
          <h1 className="text-2xl font-bold text-stone-900">Create your CareerNest account</h1>
          <p className="text-sm text-stone-600">
            Fields marked with <span className="text-red-600 font-semibold">*</span> are required
          </p>
        </div>

        {error && (
          <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
            <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <form onSubmit={handleSubmit} noValidate className="space-y-5">
          {/* Name & Role */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="name" className="block text-sm font-medium text-stone-700 mb-1">
                Full Name <span className="text-red-600">*</span>
              </label>
              <input
                id="name"
                name="name"
                type="text"
                autoComplete="name"
                required
                value={form.name}
                onChange={handleChange}
                placeholder="Your full name"
                className="input-field"
              />
            </div>

            <div>
              <label htmlFor="role" className="block text-sm font-medium text-stone-700 mb-1">
                I am joining as
              </label>
              <select
                id="role"
                name="role"
                autoComplete="off"
                value={form.role}
                onChange={handleChange}
                className="input-field"
              >
                <option value="JOB_SEEKER">Job Seeker</option>
                <option value="EMPLOYER">Employer</option>
              </select>
            </div>
          </div>

          {/* Email + OTP Verification */}
          <div className="space-y-2">
            <label htmlFor="email" className="block text-sm font-medium text-stone-700 mb-1">
              Email Address <span className="text-red-600">*</span>
            </label>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                id="email"
                name="email"
                type="email"
                autoComplete="email"
                required
                value={form.email}
                onChange={handleChange}
                placeholder="you@example.com"
                className="input-field flex-1"
              />
              <Button
                type="button"
                variant="secondary"
                disabled={sendingEmailOtp}
                onClick={handleSendEmailOtp}
                className="shrink-0"
              >
                {sendingEmailOtp
                  ? 'Sending OTP...'
                  : form.emailVerified
                    ? 'Email Verified'
                    : 'Send Email OTP'}
              </Button>
            </div>

            {form.emailVerified && (
              <p className="inline-flex items-center gap-1 text-xs font-medium text-emerald-700">
                <CheckCircle2 className="w-3.5 h-3.5" />
                Email verified ({form.email})
              </p>
            )}

            {emailOtpSent && !form.emailVerified && (
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <input
                  id="emailOtp"
                  name="emailOtp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={emailOtpInput}
                  onChange={(e) => setEmailOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit email OTP"
                  className="input-field flex-1"
                />
                <Button
                  type="button"
                  variant="primary"
                  disabled={verifyingEmailOtp}
                  onClick={handleConfirmEmailOtp}
                  className="shrink-0"
                >
                  {verifyingEmailOtp ? 'Verifying...' : 'Verify Email OTP'}
                </Button>
              </div>
            )}

            {emailNotice && (
              <p className="text-xs text-teal-800 bg-teal-50 border border-teal-200 rounded-lg px-3 py-2">
                {emailNotice}
              </p>
            )}
          </div>

          {/* Country Code + 10-Digit Phone Number + Phone Verification */}
          <div className="space-y-2">
            <label htmlFor="phone" className="block text-sm font-medium text-stone-700 mb-1">
              Phone Number (10 digits) <span className="text-red-600">*</span>
            </label>
            <div className="grid grid-cols-12 gap-2">
              <div className="col-span-5 sm:col-span-3">
                <select
                  id="countryCode"
                  aria-label="Country code"
                  name="countryCode"
                  autoComplete="tel-country-code"
                  value={form.countryCode}
                  onChange={handleChange}
                  className="input-field"
                >
                  {COUNTRY_CODES.map((item) => (
                    <option key={item.code} value={item.code}>
                      {item.label}
                    </option>
                  ))}
                </select>
              </div>
              <div className="col-span-7 sm:col-span-6">
                <input
                  id="phone"
                  name="phone"
                  type="tel"
                  inputMode="numeric"
                  autoComplete="tel-national"
                  maxLength={10}
                  required
                  value={form.phone}
                  onChange={handleChange}
                  placeholder="9876543210"
                  className="input-field"
                />
              </div>
              <div className="col-span-12 sm:col-span-3">
                <Button
                  type="button"
                  variant="secondary"
                  disabled={sendingPhoneOtp}
                  onClick={handleSendPhoneOtp}
                  className="w-full"
                >
                  <ShieldCheck className="w-4 h-4" />
                  {sendingPhoneOtp ? 'Sending...' : form.phoneVerified ? 'Verified' : 'Verify Phone'}
                </Button>
              </div>
            </div>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
              <span>{form.phone.length}/10 digits entered</span>
              {form.phoneVerified && (
                <span className="inline-flex items-center gap-1 font-medium text-emerald-700">
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  Phone verified ({form.countryCode} {form.phone})
                </span>
              )}
            </div>

            {phoneOtpSent && !form.phoneVerified && (
              <div className="flex flex-col sm:flex-row gap-2 pt-1">
                <input
                  id="phoneOtp"
                  name="phoneOtp"
                  type="text"
                  inputMode="numeric"
                  autoComplete="one-time-code"
                  maxLength={6}
                  value={phoneOtpInput}
                  onChange={(e) => setPhoneOtpInput(e.target.value.replace(/\D/g, '').slice(0, 6))}
                  placeholder="Enter 6-digit phone OTP"
                  className="input-field flex-1"
                />
                <Button
                  type="button"
                  variant="primary"
                  disabled={verifyingPhoneOtp}
                  onClick={handleConfirmPhoneOtp}
                  className="shrink-0"
                >
                  {verifyingPhoneOtp ? 'Checking...' : 'Confirm OTP'}
                </Button>
              </div>
            )}

            {phoneNotice && (
              <p className="text-xs text-teal-800 bg-teal-50 border border-teal-200 rounded-lg px-3 py-2">
                {phoneNotice}
              </p>
            )}
          </div>

          {/* Address Section */}
          <div className="space-y-3 pt-2 border-t border-stone-200">
            <h2 className="text-sm font-semibold text-stone-900">Address Details</h2>

            <div>
              <label
                htmlFor="addressLine1"
                className="block text-sm font-medium text-stone-700 mb-1"
              >
                Address Line 1 <span className="text-red-600">*</span>
              </label>
              <input
                id="addressLine1"
                name="addressLine1"
                type="text"
                autoComplete="address-line1"
                required
                value={form.addressLine1}
                onChange={handleChange}
                placeholder="House / Flat no., building, street"
                className="input-field"
              />
            </div>

            <div>
              <label
                htmlFor="addressLine2"
                className="block text-sm font-medium text-stone-700 mb-1"
              >
                Address Line 2
              </label>
              <input
                id="addressLine2"
                name="addressLine2"
                type="text"
                autoComplete="address-line2"
                value={form.addressLine2}
                onChange={handleChange}
                placeholder="Landmark, area, colony (optional)"
                className="input-field"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <div>
                <label htmlFor="country" className="block text-sm font-medium text-stone-700 mb-1">
                  Country
                </label>
                <input
                  id="country"
                  name="country"
                  type="text"
                  autoComplete="country-name"
                  value={form.country}
                  onChange={handleChange}
                  placeholder="Country"
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="state" className="block text-sm font-medium text-stone-700 mb-1">
                  State
                </label>
                <input
                  id="state"
                  name="state"
                  type="text"
                  autoComplete="address-level1"
                  value={form.state}
                  onChange={handleChange}
                  placeholder="State / Province"
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="city" className="block text-sm font-medium text-stone-700 mb-1">
                  City
                </label>
                <input
                  id="city"
                  name="city"
                  type="text"
                  autoComplete="address-level2"
                  value={form.city}
                  onChange={handleChange}
                  placeholder="City"
                  className="input-field"
                />
              </div>

              <div>
                <label htmlFor="pincode" className="block text-sm font-medium text-stone-700 mb-1">
                  Pincode
                </label>
                <input
                  id="pincode"
                  name="pincode"
                  type="text"
                  inputMode="numeric"
                  autoComplete="postal-code"
                  value={form.pincode}
                  onChange={handleChange}
                  placeholder="Postal / PIN code"
                  className="input-field"
                />
              </div>
            </div>
          </div>

          {/* Password & Confirm Password */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 pt-2 border-t border-stone-200">
            <div>
              <label htmlFor="password" className="block text-sm font-medium text-stone-700 mb-1">
                Password <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <input
                  id="password"
                  name="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  maxLength={20}
                  value={form.password}
                  onChange={handleChange}
                  placeholder="Up to 20 chars (e.g. Ab12!xyz)"
                  className="input-field pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((prev) => !prev)}
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-stone-500 hover:text-stone-700"
                >
                  {showPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                </button>
              </div>
            </div>

            <div>
              <label
                htmlFor="confirmPassword"
                className="block text-sm font-medium text-stone-700 mb-1"
              >
                Confirm Password <span className="text-red-600">*</span>
              </label>
              <div className="relative">
                <input
                  id="confirmPassword"
                  name="confirmPassword"
                  type={showConfirmPassword ? 'text' : 'password'}
                  autoComplete="new-password"
                  required
                  maxLength={20}
                  value={form.confirmPassword}
                  onChange={handleChange}
                  placeholder="Re-enter password"
                  className="input-field pr-10"
                />
                <button
                  type="button"
                  onClick={() => setShowConfirmPassword((prev) => !prev)}
                  aria-label={showConfirmPassword ? 'Hide confirm password' : 'Show confirm password'}
                  className="absolute inset-y-0 right-0 flex items-center pr-3 text-stone-500 hover:text-stone-700"
                >
                  {showConfirmPassword ? (
                    <EyeOff className="w-4 h-4" />
                  ) : (
                    <Eye className="w-4 h-4" />
                  )}
                </button>
              </div>
            </div>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-stone-500">
            <span>
              Password must be <strong>8–20 characters</strong> and include at least{' '}
              <strong>1 capital letter</strong>, <strong>2 numbers</strong>, and{' '}
              <strong>1 symbol</strong> (e.g., <code className="text-stone-700">Ab12!@cd</code>).
            </span>
            <span>{form.password.length}/20</span>
          </div>

          <label className="flex items-start gap-2.5 text-sm text-stone-700 cursor-pointer">
            <input
              type="checkbox"
              checked={Boolean(form.termsAccepted)}
              onChange={(e) =>
                setForm((prev) => ({ ...prev, termsAccepted: e.target.checked }))
              }
              className="mt-1 h-4 w-4 rounded border-stone-300 text-[#0f766e] focus:ring-[#0f766e]"
              required
            />
            <span>
              I agree to the{' '}
              <Link to="/terms" className="font-medium text-[#0f766e] underline hover:text-teal-800">
                Terms &amp; Conditions
              </Link>{' '}
              and{' '}
              <Link
                to="/privacy-security"
                className="font-medium text-[#0f766e] underline hover:text-teal-800"
              >
                Privacy &amp; Security Policy
              </Link>{' '}
              as a {form.role === 'EMPLOYER' ? 'Employer' : 'Job Seeker'}.
            </span>
          </label>

          <Button type="submit" variant="primary" loading={submitting} className="w-full">
            {submitting ? 'Creating account...' : 'Create Account'}
          </Button>
        </form>

        <p className="text-center text-sm text-stone-600">
          Already have an account?{' '}
          <Link to="/login" className="font-medium text-teal-700 hover:underline">
            Sign in
          </Link>
        </p>
      </div>
    </div>
  );
}