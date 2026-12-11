export const COUNTRY_CODES = [
  { code: '+91', label: 'India (+91)' },
  { code: '+1', label: 'US / Canada (+1)' },
  { code: '+44', label: 'UK (+44)' },
  { code: '+61', label: 'Australia (+61)' },
  { code: '+49', label: 'Germany (+49)' },
  { code: '+65', label: 'Singapore (+65)' },
  { code: '+971', label: 'UAE (+971)' },
];

export const EMAIL_REGEX = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
export const TEN_DIGIT_PHONE_REGEX = /^\d{10}$/;

export function isValidEmail(email) {
  if (!email || typeof email !== 'string') return false;
  return EMAIL_REGEX.test(email.trim());
}

export function sanitizeTenDigitPhone(value) {
  if (!value) return '';
  return String(value).replace(/\D/g, '').slice(0, 10);
}

export function validatePassword(password) {
  if (!password) return 'Password is required.';
  if (password.length < 8) return 'Password must be at least 8 characters long.';
  if (password.length > 20) return 'Password must be at most 20 characters long.';
  if (!/[A-Z]/.test(password)) return 'Password must contain at least one capital letter.';
  if (!/(?:\d.*){2,}/.test(password)) return 'Password must contain at least two numbers.';
  if (!/[^A-Za-z0-9]/.test(password)) return 'Password must contain at least one symbol.';
  return '';
}
export function formatFullPhone(countryCode = '+91', phone = '') {
  const cleanCode = countryCode.startsWith('+') ? countryCode.trim() : `+${countryCode.trim()}`;
  const cleanDigits = sanitizeTenDigitPhone(phone);
  return `${cleanCode}${cleanDigits}`;
}
export function validateTermsAcceptance(termsAccepted) {
  if (!termsAccepted) {
    return 'You must agree to the Terms & Conditions and Privacy & Security Policy to register.';
  }
  return '';
}

export function buildRegistrationPayload(form, termsVersion = '1.0') {
  return {
    name: (form.name || '').trim(),
    email: (form.email || '').trim().toLowerCase(),
    emailVerified: Boolean(form.emailVerified),
    countryCode: form.countryCode || '+91',
    phone: sanitizeTenDigitPhone(form.phone),
    phoneVerified: Boolean(form.phoneVerified),
    addressLine1: (form.addressLine1 || '').trim(),
    addressLine2: (form.addressLine2 || '').trim(),
    country: (form.country || 'India').trim(),
    state: (form.state || '').trim(),
    city: (form.city || '').trim(),
    pincode: (form.pincode || '').trim(),
    password: form.password,
    role: form.role || 'JOB_SEEKER',
    termsAccepted: Boolean(form.termsAccepted),
    termsVersion,
  };
}