import { Link } from 'react-router-dom';
import { Scale } from 'lucide-react';

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
        <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-[#0f766e]">
          <Scale className="h-3.5 w-3.5" />
          <span>Terms &amp; Conditions (v1.0)</span>
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#1c1917]">
          CareerNest Terms &amp; Conditions
        </h1>
        <p className="mt-2 text-xs text-stone-500">Effective Version 1.0 • Applies to Job Seekers and Employers</p>

        <div className="mt-6 space-y-5 text-sm leading-relaxed text-stone-700">
          <section>
            <h2 className="font-semibold text-[#1c1917]">1. Account Registration &amp; Roles</h2>
            <p className="mt-1 text-stone-600">
              By registering on CareerNest as a <strong>JOB_SEEKER</strong> or <strong>EMPLOYER</strong>, you agree to
              provide accurate registration details, complete required verifications, and keep your credentials secure.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-[#1c1917]">2. Job Seekers</h2>
            <p className="mt-1 text-stone-600">
              You are responsible for the accuracy of your profile, skills, experience, and resume links/files
              submitted with applications, and for communicating respectfully with recruiters.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-[#1c1917]">3. Employers &amp; Recruiters</h2>
            <p className="mt-1 text-stone-600">
              Employers must post authentic job opportunities, avoid misleading listings or unauthorized fee demands,
              and handle applicant information responsibly.
            </p>
          </section>

          <section>
            <h2 className="font-semibold text-[#1c1917]">4. Platform Rights &amp; Enforcement</h2>
            <p className="mt-1 text-stone-600">
              CareerNest retains all platform, brand, and software rights and may suspend accounts or remove content
              that violates these terms or harms platform safety.
            </p>
          </section>
        </div>

        <div className="mt-8 flex flex-wrap gap-3 border-t border-stone-200 pt-6">
          <Link
            to="/register"
            className="rounded-lg bg-[#0f766e] px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
          >
            Go to Registration
          </Link>
          <Link
            to="/privacy-security"
            className="rounded-lg border border-stone-300 px-4 py-2 text-sm font-medium text-[#1c1917] hover:bg-stone-50"
          >
            Privacy &amp; Security
          </Link>
        </div>
      </div>
    </div>
  );
}