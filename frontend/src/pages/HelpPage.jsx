import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ChevronDown, HelpCircle, MessageSquarePlus } from 'lucide-react';

const FAQS = [
  {
    q: 'How do job seekers apply and track application views?',
    a: 'Complete your profile and resume details, open any job listing, review your 2-step application details, and submit. You can track status updates and view indicators from My Applications.',
  },
  {
    q: 'How do employers manage listings and candidate profiles?',
    a: 'Sign in with an EMPLOYER account to post jobs, manage applicants, update your Employer Profile, and review incoming queries or reports.',
  },
  {
    q: 'When should I ask a query to a recruiter vs. the platform?',
    a: 'Use Ask Query to Recruiter for role-specific or interview/application questions, and Ask Query to Platform for account, OTP, technical, or policy issues.',
  },
  {
    q: 'How do I report a suspicious job post or request for payment?',
    a: 'Use the issue reporting option on an application or submit a detailed ticket via Ask Query to Platform so our team can review it.',
  },
];

export default function HelpPage() {
  const [openIndex, setOpenIndex] = useState(0);

  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 lg:px-8">
      <div className="rounded-2xl border border-stone-200 bg-white p-8 shadow-sm">
        <div className="inline-flex items-center gap-2 rounded-full bg-teal-50 px-3 py-1 text-xs font-semibold text-[#0f766e]">
          <HelpCircle className="h-3.5 w-3.5" />
          <span>Help Center</span>
        </div>

        <h1 className="mt-4 text-3xl font-bold tracking-tight text-[#1c1917]">
          Frequently Asked Questions
        </h1>
        <p className="mt-2 text-sm text-stone-600">
          Quick answers for navigating CareerNest as a job seeker or employer.
        </p>

        <div className="mt-6 divide-y divide-stone-200 rounded-xl border border-stone-200 bg-[#faf9f6]">
          {FAQS.map((item, idx) => {
            const isOpen = openIndex === idx;
            return (
              <div key={item.q} className="p-5">
                <button
                  type="button"
                  onClick={() => setOpenIndex(isOpen ? -1 : idx)}
                  className="flex w-full items-center justify-between gap-4 text-left text-sm font-semibold text-[#1c1917]"
                >
                  <span>{item.q}</span>
                  <ChevronDown
                    className={`h-4 w-4 shrink-0 text-[#0f766e] transition-transform ${
                      isOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>
                {isOpen && <p className="mt-3 text-sm leading-relaxed text-stone-600">{item.a}</p>}
              </div>
            );
          })}
        </div>

        <div className="mt-8 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-teal-200 bg-teal-50/60 p-5">
          <div>
            <h2 className="text-sm font-semibold text-[#1c1917]">Still need assistance?</h2>
            <p className="text-xs text-stone-600">Send a direct ticket to the CareerNest support team.</p>
          </div>
          <Link
            to="/support/platform-query"
            className="inline-flex items-center gap-2 rounded-lg bg-[#0f766e] px-4 py-2 text-sm font-medium text-white hover:bg-teal-800"
          >
            <MessageSquarePlus className="h-4 w-4" />
            <span>Ask Query to Platform</span>
          </Link>
        </div>
      </div>
    </div>
  );
}