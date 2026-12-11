import { Link } from 'react-router-dom';
import { KeyRound, Lock, ShieldCheck } from 'lucide-react';

export default function PrivacySecurityPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
        <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-[#0f766e]">
          <ShieldCheck className="h-3.5 w-3.5" />
          <span>Privacy &amp; Security</span>
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#1c1917]">
          How We Protect Your Data &amp; Account
        </h1>
        <p className="mt-3 text-sm leading-relaxed text-stone-600">
          CareerNest safeguards account access, verification flows, and profile information across both job seeker
          and employer experiences.
        </p>

        <div className="mt-8 space-y-6">
          <div className="rounded-xl border border-stone-200 bg-[#faf9f6] p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1c1917]">
              <KeyRound className="h-4 w-4 text-[#0f766e]" />
              <span>Authentication &amp; Token Security</span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-stone-600">
              Passwords are hashed before storage, sessions rely on short-lived JWT access tokens paired with
              revocable refresh tokens, and signups support email and phone OTP verification.
            </p>
          </div>

          <div className="rounded-xl border border-stone-200 bg-[#faf9f6] p-5">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#1c1917]">
              <Lock className="h-4 w-4 text-[#0f766e]" />
              <span>Profile Visibility &amp; Application Data</span>
            </div>
            <p className="mt-2 text-sm leading-relaxed text-stone-600">
              Resume links, profile details, and application statuses are shared in support of job matching and
              hiring workflows. You can manage notification and visibility preferences in{' '}
              <Link to="/settings" className="font-medium text-[#0f766e] underline">
                Settings
              </Link>
              .
            </p>
          </div>
        </div>

        <div className="mt-8 border-t border-stone-200 pt-6 text-sm text-stone-600">
          Review our{' '}
          <Link to="/terms" className="font-medium text-[#0f766e] underline">
            Terms &amp; Conditions
          </Link>{' '}
          or{' '}
          <Link to="/contact" className="font-medium text-[#0f766e] underline">
            contact us
          </Link>{' '}
          with privacy questions.
        </div>
      </div>
    </div>
  );
}