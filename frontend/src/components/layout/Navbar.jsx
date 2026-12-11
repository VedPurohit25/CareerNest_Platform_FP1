import { useEffect, useRef, useState } from 'react';
import { Link, NavLink, useNavigate } from 'react-router-dom';
import {
  Briefcase,
  Sparkles,
  FileText,
  User,
  PlusCircle,
  LogOut,
  Mail,
  Phone,
  Pencil,
  ChevronDown,
  Menu,
  X,
} from 'lucide-react';
import { useAuth } from '../../context/auth-context';
import axiosClient from '../../api/axiosClient';

export default function Navbar() {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const [menuOpen, setMenuOpen] = useState(false);
  const [mobileNavOpen, setMobileNavOpen] = useState(false);
  const [accountDetails, setAccountDetails] = useState({
    name: '',
    email: '',
    phone: '',
    avatarUrl: '',
  });
  const menuRef = useRef(null);

  useEffect(() => {
    let active = true;

    async function fetchAccountDetails() {
      if (!isAuthenticated) {
        setAccountDetails({ name: '', email: '', phone: '', avatarUrl: '' });
        return;
      }

      if (user?.role === 'JOB_SEEKER') {
        try {
          const { data } = await axiosClient.get('/profile');
          if (!active) return;
          setAccountDetails({
            name: data?.name || user?.name || '',
            email: data?.email || user?.email || '',
            phone: data?.phone || user?.phone || '',
            avatarUrl: data?.profile?.avatarUrl || '',
          });
          return;
        } catch {
          // Fall back to auth context fields if /profile fails
        }
      }

      if (user?.role === 'EMPLOYER') {
        try {
          const { data } = await axiosClient.get('/employer/profile');
          if (!active) return;
          setAccountDetails({
            name: data?.name || user?.name || '',
            email: data?.email || user?.email || '',
            phone: data?.phone || user?.phone || '',
            avatarUrl: data?.employerProfile?.avatarUrl || '',
          });
          return;
        } catch {
          // Fall back to auth context fields if /employer/profile fails
        }
      }

      if (active) {
        setAccountDetails({
          name: user?.name || '',
          email: user?.email || '',
          phone: user?.phone || '',
          avatarUrl: user?.avatarUrl || '',
        });
      }
    }

    fetchAccountDetails();

    const handleProfileUpdated = (event) => {
      const updated = event.detail;
      if (updated) {
        setAccountDetails((prev) => ({
          ...prev,
          name: updated.name ?? prev.name,
          email: updated.email ?? prev.email,
          phone: updated.phone ?? prev.phone,
          avatarUrl: updated.avatarUrl ?? prev.avatarUrl,
        }));
      } else {
        fetchAccountDetails();
      }
    };

    window.addEventListener('profile-updated', handleProfileUpdated);
    return () => {
      active = false;
      window.removeEventListener('profile-updated', handleProfileUpdated);
    };
  }, [
    isAuthenticated,
    user?.role,
    user?.name,
    user?.email,
    user?.phone,
    user?.avatarUrl,
  ]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (menuRef.current && !menuRef.current.contains(e.target)) {
        setMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  const handleLogout = async () => {
    setMenuOpen(false);
    setMobileNavOpen(false);
    await logout();
    navigate('/login');
  };

  const handleGoToProfile = () => {
    setMenuOpen(false);
    setMobileNavOpen(false);
    navigate('/profile');
  };

  const displayName =
    accountDetails.name?.trim() ||
    accountDetails.email?.split('@')[0] ||
    (user?.role === 'EMPLOYER' ? 'Employer' : 'User');

  const initials = displayName
    .split(' ')
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join('');

  const desktopNavLinkClass = ({ isActive }) =>
    `inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-sm font-medium whitespace-nowrap shrink-0 transition-colors ${
      isActive
        ? 'bg-teal-50 text-teal-800'
        : 'text-stone-600 hover:text-stone-900 hover:bg-stone-100'
    }`;

  const verticalNavLinkClass = ({ isActive }) =>
    `flex items-center gap-2.5 w-full px-3.5 py-2.5 rounded-lg text-sm font-medium transition-colors ${
      isActive
        ? 'bg-teal-50 text-teal-800'
        : 'text-stone-700 hover:text-stone-900 hover:bg-stone-100'
    }`;

  const renderNavLinks = (linkClass, closeOnClick = false) => {
    const onSelect = closeOnClick ? () => setMobileNavOpen(false) : undefined;
    return (
      <>
        <NavLink to="/jobs" className={linkClass} onClick={onSelect}>
          <Briefcase className="w-4 h-4 shrink-0" />
          <span>Explore Jobs</span>
        </NavLink>

        <NavLink to="/recommendations" className={linkClass} onClick={onSelect}>
          <Sparkles className="w-4 h-4 shrink-0" />
          <span>For You</span>
        </NavLink>

        {isAuthenticated && user?.role === 'JOB_SEEKER' && (
          <>
            <NavLink to="/my-applications" className={linkClass} onClick={onSelect}>
              <FileText className="w-4 h-4 shrink-0" />
              <span>My Applications</span>
            </NavLink>

            <NavLink to="/profile" className={linkClass} onClick={onSelect}>
              <User className="w-4 h-4 shrink-0" />
              <span>Profile</span>
            </NavLink>
          </>
        )}

        {isAuthenticated && user?.role === 'EMPLOYER' && (
          <>
            <NavLink to="/post-job" className={linkClass} onClick={onSelect}>
              <PlusCircle className="w-4 h-4 shrink-0" />
              <span>Post Job</span>
            </NavLink>

            <NavLink to="/profile" className={linkClass} onClick={onSelect}>
              <User className="w-4 h-4 shrink-0" />
              <span>Profile</span>
            </NavLink>
          </>
        )}
      </>
    );
  };

  return (
    <header className="sticky top-0 z-40 bg-white/95 backdrop-blur-xs border-b border-stone-200">
      <div className="max-w-6xl mx-auto px-3 sm:px-6 h-14 sm:h-16 flex items-center justify-between gap-2 sm:gap-4">
        <div className="flex items-center gap-2 shrink-0">
          {/* Vertical menu toggle shown whenever desktop horizontal nav is hidden */}
          <button
            type="button"
            onClick={() => setMobileNavOpen((prev) => !prev)}
            aria-expanded={mobileNavOpen}
            aria-label={mobileNavOpen ? 'Close navigation menu' : 'Open navigation menu'}
            className="inline-flex md:hidden items-center justify-center w-9 h-9 rounded-lg border border-stone-200 bg-stone-50 text-stone-700 hover:bg-stone-100 transition-colors cursor-pointer"
          >
            {mobileNavOpen ? <X className="w-4 h-4" /> : <Menu className="w-4 h-4" />}
          </button>

          <Link
            to="/jobs"
            onClick={() => setMobileNavOpen(false)}
            className="flex items-center gap-2 text-stone-900 font-bold text-base sm:text-lg tracking-tight shrink-0 whitespace-nowrap"
          >
            <span className="w-8 h-8 rounded-lg bg-teal-700 text-white flex items-center justify-center shrink-0">
              <Briefcase className="w-4 h-4" />
            </span>
            <span>CareerNest</span>
          </Link>
        </div>

        {/* Horizontal navigation on desktop */}
        <nav
          aria-label="Primary navigation"
          className="hidden md:flex items-center gap-1 lg:gap-2 min-w-0"
        >
          {renderNavLinks(desktopNavLinkClass, false)}
        </nav>

        <div className="flex items-center gap-1.5 sm:gap-2 shrink-0">
          {isAuthenticated ? (
            <>
              <div className="relative" ref={menuRef}>
                <button
                  type="button"
                  onClick={() => setMenuOpen((prev) => !prev)}
                  aria-label="Account and contact details"
                  className="inline-flex items-center gap-1.5 sm:gap-2 pl-1.5 pr-2 sm:pr-2.5 py-1 rounded-full border border-stone-200 bg-stone-50 hover:bg-stone-100 text-stone-800 transition-colors cursor-pointer"
                  title="View account & contact details"
                >
                  <span className="w-7 h-7 rounded-full bg-teal-700 text-white text-xs font-semibold overflow-hidden flex items-center justify-center shrink-0">
                    {accountDetails.avatarUrl ? (
                      <img
                        src={accountDetails.avatarUrl}
                        alt={displayName}
                        className="w-full h-full object-cover"
                      />
                    ) : (
                      initials || <User className="w-3.5 h-3.5" />
                    )}
                  </span>
                  <span className="hidden lg:inline text-xs font-semibold max-w-36 truncate">
                    {displayName}
                  </span>
                  <ChevronDown className="w-3.5 h-3.5 text-stone-500 shrink-0" />
                </button>

                {menuOpen && (
                  <div className="absolute right-0 mt-2 w-72 max-w-[calc(100vw-1.5rem)] rounded-xl bg-white border border-stone-200 shadow-lg p-4 z-50 space-y-3">
                    <div className="flex items-center gap-3 pb-3 border-b border-stone-100">
                      <div className="w-11 h-11 rounded-full bg-teal-700 text-white text-sm font-bold overflow-hidden flex items-center justify-center shrink-0">
                        {accountDetails.avatarUrl ? (
                          <img
                            src={accountDetails.avatarUrl}
                            alt={displayName}
                            className="w-full h-full object-cover"
                          />
                        ) : (
                          initials || <User className="w-5 h-5" />
                        )}
                      </div>
                      <div className="min-w-0">
                        <p className="text-sm font-semibold text-stone-900 truncate">
                          {displayName}
                        </p>
                        <span className="inline-block text-[11px] font-medium text-teal-800 bg-teal-50 px-2 py-0.5 rounded-full">
                          {user.role === 'EMPLOYER' ? 'Employer' : 'Job Seeker'}
                        </span>
                      </div>
                    </div>

                    <div className="space-y-2 text-xs text-stone-600">
                      <div className="flex items-center gap-2">
                        <Mail className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                        <span className="truncate">{accountDetails.email || 'No email added'}</span>
                      </div>
                      <div className="flex items-center gap-2">
                        <Phone className="w-3.5 h-3.5 text-stone-400 shrink-0" />
                        <span>{accountDetails.phone || 'No phone added'}</span>
                      </div>
                    </div>

                    <button
                      type="button"
                      onClick={handleGoToProfile}
                      className="w-full inline-flex items-center justify-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold bg-teal-700 text-white hover:bg-teal-800 transition-colors cursor-pointer"
                    >
                      <Pencil className="w-3.5 h-3.5" />
                      Change Profile Details
                    </button>
                  </div>
                )}
              </div>

              <button
                type="button"
                onClick={handleLogout}
                aria-label="Logout"
                className="inline-flex items-center gap-1.5 px-2.5 sm:px-3 py-2 rounded-lg text-sm font-medium text-stone-600 hover:text-red-700 hover:bg-red-50 transition-colors cursor-pointer whitespace-nowrap"
              >
                <LogOut className="w-4 h-4 shrink-0" />
                <span className="hidden sm:inline">Logout</span>
              </button>
            </>
          ) : (
            <>
              <Link
                to="/login"
                className="btn-secondary min-h-9! px-2.5! sm:px-3! whitespace-nowrap text-xs sm:text-sm"
              >
                Sign In
              </Link>
              <Link
                to="/register"
                className="btn-primary min-h-9! px-2.5! sm:px-3! whitespace-nowrap text-xs sm:text-sm"
              >
                Join
              </Link>
            </>
          )}
        </div>
      </div>

      {/* Vertical navigation stack when horizontal desktop navbar is hidden */}
      {mobileNavOpen && (
        <nav
          aria-label="Mobile vertical navigation"
          className="flex md:hidden flex-col gap-1 px-3 py-3 border-t border-stone-200 bg-white shadow-sm"
        >
          {renderNavLinks(verticalNavLinkClass, true)}
        </nav>
      )}
    </header>
  );
}