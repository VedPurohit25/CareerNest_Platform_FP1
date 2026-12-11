import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { LogIn, AlertCircle, CheckCircle2, KeyRound, ArrowLeft, Eye, EyeOff } from 'lucide-react';
import axiosClient from '../api/axiosClient';
import { useAuth } from '../context/auth-context';
import Button from '../components/ui/button';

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

function validateNewPassword(password) {
  if (!password) return 'New password is required.';
  if (password.length < 8) return 'Password must be at least 8 characters long.';
  if (password.length > 20) return 'Password must be at most 20 characters long.';
  if (!/[A-Z]/.test(password)) return 'Password must contain at least one capital letter.';
  if (!/(?:\d.*){2,}/.test(password)) return 'Password must contain at least two numbers.';
  if (!/[^A-Za-z0-9]/.test(password)) return 'Password must contain at least one symbol.';
  return '';
}

export default function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();

  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [showLoginPassword, setShowLoginPassword] = useState(false);
  const [error, setError] = useState('');
  const [successNotice, setSuccessNotice] = useState('');
  const [submitting, setSubmitting] = useState(false);

  // Forgot password state
  const [forgotMode, setForgotMode] = useState(false);
  const [resetChannel, setResetChannel] = useState('EMAIL');
  const [resetEmail, setResetEmail] = useState('');
  const [countryCode, setCountryCode] = useState('+91');
  const [resetPhone, setResetPhone] = useState('');
  const [otpSent, setOtpSent] = useState(false);
  const [resetOtp, setResetOtp] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmNewPassword, setConfirmNewPassword] = useState('');
  const [showNewPassword, setShowNewPassword] = useState(false);
  const [resetNotice, setResetNotice] = useState('');
  const [resetError, setResetError] = useState('');
  const [sendingResetOtp, setSendingResetOtp] = useState(false);
  const [resettingPassword, setResettingPassword] = useState(false);

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setSuccessNotice('');
    setSubmitting(true);
    try {
      await login(email.trim(), password);
      navigate('/jobs');
    } catch (err) {
      setError(
        typeof err.response?.data === 'string'
          ? err.response.data
          : err.response?.data?.message || 'Invalid email or password.'
      );
    } finally {
      setSubmitting(false);
    }
  };

  const openForgotPassword = () => {
    setError('');
    setSuccessNotice('');
    setResetError('');
    setResetNotice('');
    setResetEmail(email.trim());
    setForgotMode(true);
  };

  const handleSendResetOtp = async () => {
    setResetError('');
    setResetNotice('');

    if (resetChannel === 'EMAIL') {
      const trimmedEmail = resetEmail.trim();
      if (!EMAIL_REGEX.test(trimmedEmail)) {
        setResetError('Please enter a valid email address.');
        return;
      }
    } else if (!TEN_DIGIT_PHONE_REGEX.test(resetPhone)) {
      setResetError('Please enter a valid 10-digit phone number.');
      return;
    }

    setSendingResetOtp(true);
    try {
      const payload =
        resetChannel === 'EMAIL'
          ? { channel: 'EMAIL', email: resetEmail.trim() }
          : { channel: 'PHONE', phone: `${countryCode}${resetPhone}` };

      const { data } = await axiosClient.post('/auth/forgot-password', payload);
      setOtpSent(true);
      if (typeof data === 'object' && data?.devOtp) {
        setResetNotice(`${data.message || 'Reset OTP sent.'} Dev OTP: ${data.devOtp}`);
      } else {
        setResetNotice(data?.message || 'Reset OTP sent. Check your inbox or messages.');
      }
    } catch (err) {
      setResetError(
        typeof err.response?.data === 'string'
          ? err.response.data
          : err.response?.data?.message || 'Could not send reset OTP.'
      );
    } finally {
      setSendingResetOtp(false);
    }
  };

  const handleResetPassword = async (e) => {
    e.preventDefault();
    setResetError('');
    setResetNotice('');

    if (!resetOtp.trim()) {
      setResetError('Please enter the OTP code.');
      return;
    }

    const pwdError = validateNewPassword(newPassword);
    if (pwdError) {
      setResetError(pwdError);
      return;
    }

    if (newPassword !== confirmNewPassword) {
      setResetError('New password and confirm password do not match.');
      return;
    }

    setResettingPassword(true);
    try {
      const payload =
        resetChannel === 'EMAIL'
          ? {
              channel: 'EMAIL',
              email: resetEmail.trim(),
              otp: resetOtp.trim(),
              newPassword,
            }
          : {
              channel: 'PHONE',
              phone: `${countryCode}${resetPhone}`,
              otp: resetOtp.trim(),
              newPassword,
            };

      const { data } = await axiosClient.post('/auth/reset-password', payload);
      if (resetChannel === 'EMAIL') {
        setEmail(resetEmail.trim());
      }
      setPassword('');
      setResetOtp('');
      setNewPassword('');
      setConfirmNewPassword('');
      setOtpSent(false);
      setForgotMode(false);
      setSuccessNotice(data?.message || 'Password updated. Please sign in with your new password.');
    } catch (err) {
      setResetError(
        typeof err.response?.data === 'string'
          ? err.response.data
          : err.response?.data?.message || 'Failed to reset password.'
      );
    } finally {
      setResettingPassword(false);
    }
  };

  return (
    <div className="min-h-[calc(100vh-4rem)] flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md card-surface p-6 sm:p-8 space-y-6">
        {!forgotMode ? (
          <>
            <div className="text-center space-y-1.5">
              <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center mx-auto">
                <LogIn className="w-5 h-5" />
              </div>
              <h1 className="text-2xl font-bold text-stone-900">Welcome back</h1>
              <p className="text-sm text-stone-600">Sign in to your CareerNest account</p>
            </div>

            {successNotice && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-emerald-50 border border-emerald-200 text-sm text-emerald-800">
                <CheckCircle2 className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{successNotice}</span>
              </div>
            )}

            {error && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{error}</span>
              </div>
            )}

            <form onSubmit={handleSubmit} className="space-y-4">
              <div>
                <label htmlFor="email" className="block text-sm font-medium text-stone-700 mb-1">
                  Email address
                </label>
                <input
                  id="email"
                  name="email"
                  type="email"
                  autoComplete="email"
                  required
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  placeholder="you@example.com"
                  className="input-field"
                />
              </div>

              <div>
                <div className="flex items-center justify-between gap-2 mb-1">
                  <label htmlFor="password" className="block text-sm font-medium text-stone-700">
                    Password
                  </label>
                  <button
                    type="button"
                    onClick={openForgotPassword}
                    className="text-xs font-medium text-[#0f766e] hover:underline"
                  >
                    Forgot password?
                  </button>
                </div>
                <div className="relative">
                  <input
                    id="password"
                    name="password"
                    type={showLoginPassword ? 'text' : 'password'}
                    autoComplete="current-password"
                    required
                    maxLength={20}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="input-field pr-10"
                  />
                  <button
                    type="button"
                    onClick={() => setShowLoginPassword((prev) => !prev)}
                    aria-label={showLoginPassword ? 'Hide password' : 'Show password'}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-stone-500 hover:text-stone-700"
                  >
                    {showLoginPassword ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              <Button type="submit" variant="primary" loading={submitting} className="w-full">
                {submitting ? 'Signing in...' : 'Sign In'}
              </Button>
            </form>

            <p className="text-center text-sm text-stone-600">
              New to CareerNest?{' '}
              <Link to="/register" className="font-medium text-teal-700 hover:underline">
                Create an account
              </Link>
            </p>
          </>
        ) : (
          <>
            <div className="space-y-1.5">
              <button
                type="button"
                onClick={() => {
                  setForgotMode(false);
                  setOtpSent(false);
                  setResetError('');
                  setResetNotice('');
                }}
                className="inline-flex items-center gap-1 text-xs font-medium text-stone-600 hover:text-stone-900"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to Sign In</span>
              </button>

              <div className="w-11 h-11 rounded-xl bg-teal-50 text-teal-700 flex items-center justify-center mx-auto">
                <KeyRound className="w-5 h-5" />
              </div>
              <h1 className="text-2xl font-bold text-stone-900 text-center">Reset Password</h1>
              <p className="text-sm text-stone-600 text-center">
                Verify via email or phone OTP and set a new password.
              </p>
            </div>

            {resetError && (
              <div className="flex items-start gap-2.5 p-3.5 rounded-lg bg-red-50 border border-red-200 text-sm text-red-700">
                <AlertCircle className="w-4 h-4 mt-0.5 shrink-0" />
                <span>{resetError}</span>
              </div>
            )}

            {resetNotice && (
              <div className="p-3.5 rounded-lg bg-teal-50 border border-teal-200 text-xs text-teal-900">
                {resetNotice}
              </div>
            )}

            <form onSubmit={handleResetPassword} className="space-y-4">
              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  onClick={() => {
                    setResetChannel('EMAIL');
                    setOtpSent(false);
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold border ${
                    resetChannel === 'EMAIL'
                      ? 'bg-teal-50 border-[#0f766e] text-[#0f766e]'
                      : 'bg-white border-stone-300 text-stone-600'
                  }`}
                >
                  Via Email
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setResetChannel('PHONE');
                    setOtpSent(false);
                  }}
                  className={`py-2 px-3 rounded-lg text-xs font-semibold border ${
                    resetChannel === 'PHONE'
                      ? 'bg-teal-50 border-[#0f766e] text-[#0f766e]'
                      : 'bg-white border-stone-300 text-stone-600'
                  }`}
                >
                  Via Phone SMS
                </button>
              </div>

              {resetChannel === 'EMAIL' ? (
                <div className="flex flex-col sm:flex-row gap-2">
                  <label htmlFor="reset-email" className="sr-only">
                    Reset email address
                  </label>
                  <input
                    id="reset-email"
                    name="resetEmail"
                    type="email"
                    autoComplete="email"
                    value={resetEmail}
                    onChange={(e) => setResetEmail(e.target.value)}
                    placeholder="you@example.com"
                    className="input-field flex-1"
                  />
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={sendingResetOtp}
                    onClick={handleSendResetOtp}
                    className="shrink-0"
                  >
                    {sendingResetOtp ? 'Sending...' : 'Send OTP'}
                  </Button>
                </div>
              ) : (
                <div className="space-y-2">
                  <div className="grid grid-cols-12 gap-2">
                    <div className="col-span-5">
                      <label htmlFor="reset-country-code" className="sr-only">
                        Country code
                      </label>
                      <select
                        id="reset-country-code"
                        name="countryCode"
                        value={countryCode}
                        onChange={(e) => setCountryCode(e.target.value)}
                        className="input-field"
                      >
                        {COUNTRY_CODES.map((c) => (
                          <option key={c.code} value={c.code}>
                            {c.label}
                          </option>
                        ))}
                      </select>
                    </div>
                    <div className="col-span-7">
                      <label htmlFor="reset-phone" className="sr-only">
                        10-digit phone number
                      </label>
                      <input
                        id="reset-phone"
                        name="resetPhone"
                        type="tel"
                        inputMode="numeric"
                        autoComplete="tel-national"
                        maxLength={10}
                        value={resetPhone}
                        onChange={(e) =>
                          setResetPhone(e.target.value.replace(/\D/g, '').slice(0, 10))
                        }
                        placeholder="9876543210"
                        className="input-field"
                      />
                    </div>
                  </div>
                  <Button
                    type="button"
                    variant="secondary"
                    disabled={sendingResetOtp}
                    onClick={handleSendResetOtp}
                    className="w-full"
                  >
                    {sendingResetOtp ? 'Sending OTP...' : 'Send Reset OTP'}
                  </Button>
                </div>
              )}

              {otpSent && (
                <>
                  <div>
                    <label htmlFor="reset-otp" className="block text-xs font-medium text-stone-700 mb-1">
                      6-Digit Reset OTP
                    </label>
                    <input
                      id="reset-otp"
                      name="resetOtp"
                      type="text"
                      inputMode="numeric"
                      autoComplete="one-time-code"
                      maxLength={6}
                      value={resetOtp}
                      onChange={(e) => setResetOtp(e.target.value.replace(/\D/g, '').slice(0, 6))}
                      placeholder="Enter OTP"
                      className="input-field"
                    />
                  </div>

                  <div>
                    <label htmlFor="new-password" className="block text-xs font-medium text-stone-700 mb-1">
                      New Password (8–20 chars, 1 A-Z, 2 digits, 1 symbol)
                    </label>
                    <div className="relative">
                      <input
                        id="new-password"
                        name="newPassword"
                        type={showNewPassword ? 'text' : 'password'}
                        autoComplete="new-password"
                        maxLength={20}
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value.slice(0, 20))}
                        placeholder="e.g., Ab12!@cd"
                        className="input-field pr-10"
                      />
                      <button
                        type="button"
                        onClick={() => setShowNewPassword((prev) => !prev)}
                        aria-label={showNewPassword ? 'Hide new password' : 'Show new password'}
                        className="absolute inset-y-0 right-0 flex items-center pr-3 text-stone-500 hover:text-stone-700"
                      >
                        {showNewPassword ? (
                          <EyeOff className="w-4 h-4" />
                        ) : (
                          <Eye className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="confirm-new-password"
                      className="block text-xs font-medium text-stone-700 mb-1"
                    >
                      Confirm New Password
                    </label>
                    <input
                      id="confirm-new-password"
                      name="confirmNewPassword"
                      type={showNewPassword ? 'text' : 'password'}
                      autoComplete="new-password"
                      maxLength={20}
                      value={confirmNewPassword}
                      onChange={(e) => setConfirmNewPassword(e.target.value.slice(0, 20))}
                      placeholder="Re-enter new password"
                      className="input-field"
                    />
                  </div>

                  <Button
                    type="submit"
                    variant="primary"
                    loading={resettingPassword}
                    className="w-full"
                  >
                    {resettingPassword ? 'Updating Password...' : 'Update Password'}
                  </Button>
                </>
              )}
            </form>
          </>
        )}
      </div>
    </div>
  );
}