import { Link } from 'react-router-dom';
import { Briefcase, ShieldCheck, Sparkles, Users } from 'lucide-react';

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
        <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-[#0f766e]">
          <Sparkles className="h-3.5 w-3.5" />
          <span>About CareerNest</span>
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#1c1917]">
          Built for Transparent Hiring &amp; Meaningful Careers
        </h1>
        <p className="mt-3 text-base leading-relaxed text-stone-600">
          CareerNest connects job seekers and employers through structured profiles, skill-aligned job discovery,
          application and resume visibility tracking, and direct communication channels.
        </p>

        <div className="mt-8 grid gap-6 sm:grid-cols-3">
          <div className="rounded-xl border border-stone-200 bg-[#faf9f6] p-5">
            <Users className="h-5 w-5 text-[#0f766e]" />
            <h2 className="mt-3 text-sm font-semibold text-[#1c1917]">Dual-Role Clarity</h2>
            <p className="mt-1.5 text-sm text-stone-600">
              Dedicated workspaces for job seekers and employers with role-aware dashboards and profile management.
            </p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-[#faf9f6] p-5">
            <Briefcase className="h-5 w-5 text-[#0f766e]" />
            <h2 className="mt-3 text-sm font-semibold text-[#1c1917]">Smart Matching</h2>
            <p className="mt-1.5 text-sm text-stone-600">
              Search, filter, and discover relevant openings tailored to skills, preferred locations, and job types.
            </p>
          </div>
          <div className="rounded-xl border border-stone-200 bg-[#faf9f6] p-5">
            <ShieldCheck className="h-5 w-5 text-[#0f766e]" />
            <h2 className="mt-3 text-sm font-semibold text-[#1c1917]">Trust &amp; Accountability</h2>
            <p className="mt-1.5 text-sm text-stone-600">
              Application status tracking, rejection feedback loops, issue reporting, and verified signups.
            </p>
          </div>
        </div>

        <div className="mt-8 flex flex-wrap gap-3 border-t border-stone-200 pt-6">
          <Link
            to="/jobs"
            className="rounded-lg bg-[#0f766e] px-4 py-2.5 text-sm font-medium text-white transition hover:bg-teal-800"
          >
            Explore Jobs
          </Link>
          <Link
            to="/contact"
            className="rounded-lg border border-stone-300 bg-white px-4 py-2.5 text-sm font-medium text-[#1c1917] transition hover:bg-stone-50"
          >
            Contact Us
          </Link>
        </div>
      </div>
    </div>
  );
}