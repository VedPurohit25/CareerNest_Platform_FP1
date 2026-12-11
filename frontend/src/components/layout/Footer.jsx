import { Link } from 'react-router-dom';
import {
  ShieldCheck,
  HelpCircle,
  Info,
  Mail,
  MessageSquarePlus,
  Briefcase,
  Settings,
  Scale,
} from 'lucide-react';

export default function Footer() {
  const currentYear = new Date().getFullYear();

  return (
    <footer className="mt-16 border-t border-stone-200 bg-[#faf9f6] text-stone-700">
      <div className="mx-auto max-w-7xl px-4 py-12 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 gap-8 sm:grid-cols-2 lg:grid-cols-4">
          {/* Brand & Platform Rights */}
          <div className="space-y-3">
            <div className="flex items-center gap-2 text-lg font-bold text-[#1c1917]">
              <span className="inline-flex h-8 w-8 items-center justify-center rounded-lg bg-[#0f766e] text-sm font-semibold text-white">
                CN
              </span>
              <span>CareerNest</span>
            </div>
            <p className="text-sm leading-relaxed text-stone-600">
              Connecting job seekers and employers with transparent workflows, verified profiles, and direct support.
            </p>
            <div className="flex items-center gap-1.5 pt-1 text-xs font-medium text-stone-500">
              <Scale className="h-3.5 w-3.5 text-[#0f766e]" />
              <span>&copy; {currentYear} CareerNest. All platform rights reserved.</span>
            </div>
          </div>

          {/* Platform & Policies */}
          <div>
            <h3 className="text-xs font-semibold tracking-wider text-[#1c1917] uppercase">
              Platform &amp; Policies
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  to="/about"
                  className="inline-flex items-center gap-2 text-stone-600 transition hover:text-[#0f766e]"
                >
                  <Info className="h-4 w-4 text-[#0f766e]" />
                  <span>About Us</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/help"
                  className="inline-flex items-center gap-2 text-stone-600 transition hover:text-[#0f766e]"
                >
                  <HelpCircle className="h-4 w-4 text-[#0f766e]" />
                  <span>Help</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/privacy-security"
                  className="inline-flex items-center gap-2 text-stone-600 transition hover:text-[#0f766e]"
                >
                  <ShieldCheck className="h-4 w-4 text-[#0f766e]" />
                  <span>Privacy &amp; Security</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/terms"
                  className="inline-flex items-center gap-2 text-stone-600 transition hover:text-[#0f766e]"
                >
                  <Scale className="h-4 w-4 text-[#0f766e]" />
                  <span>Terms &amp; Conditions</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Support & Queries */}
          <div>
            <h3 className="text-xs font-semibold tracking-wider text-[#1c1917] uppercase">
              Support &amp; Queries
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  to="/contact"
                  className="inline-flex items-center gap-2 text-stone-600 transition hover:text-[#0f766e]"
                >
                  <Mail className="h-4 w-4 text-[#0f766e]" />
                  <span>Contact Us</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/support/platform-query"
                  className="inline-flex items-center gap-2 text-stone-600 transition hover:text-[#0f766e]"
                >
                  <MessageSquarePlus className="h-4 w-4 text-[#0f766e]" />
                  <span>Ask Query to Platform</span>
                </Link>
              </li>
              <li>
                <Link
                  to="/support/recruiter-query"
                  className="inline-flex items-center gap-2 text-stone-600 transition hover:text-[#0f766e]"
                >
                  <Briefcase className="h-4 w-4 text-[#0f766e]" />
                  <span>Ask Query to Recruiter</span>
                </Link>
              </li>
            </ul>
          </div>

          {/* Account */}
          <div>
            <h3 className="text-xs font-semibold tracking-wider text-[#1c1917] uppercase">
              Account
            </h3>
            <ul className="mt-4 space-y-2.5 text-sm">
              <li>
                <Link
                  to="/settings"
                  className="inline-flex items-center gap-2 text-stone-600 transition hover:text-[#0f766e]"
                >
                  <Settings className="h-4 w-4 text-[#0f766e]" />
                  <span>Settings</span>
                </Link>
              </li>
            </ul>
          </div>
        </div>

        {/* Bottom Legal Bar */}
        <div className="mt-10 flex flex-col items-center justify-between gap-4 border-t border-stone-200 pt-6 text-xs text-stone-500 sm:flex-row">
          <p>&copy; {currentYear} CareerNest Platform. Platform rights &amp; trademarks reserved.</p>
          <div className="flex flex-wrap items-center gap-4">
            <Link to="/terms" className="hover:text-[#0f766e]">
              Terms &amp; Conditions
            </Link>
            <Link to="/privacy-security" className="hover:text-[#0f766e]">
              Privacy &amp; Security
            </Link>
            <Link to="/contact" className="hover:text-[#0f766e]">
              Contact Us
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}