import { lazy, Suspense } from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider } from './context/AuthContext';
import { useAuth } from './context/auth-context';
import Navbar from './components/layout/Navbar';
import Footer from './components/layout/Footer';
import ProtectedRoute from './components/ProtectedRoute';
import JobsPage from './pages/JobsPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import SkeletonCard from './components/ui/SkeletonCard';

const JobDetailsPage = lazy(() => import('./pages/JobDetailsPage'));
const RecommendationsPage = lazy(() => import('./pages/RecommendationsPage'));
const PostJobPage = lazy(() => import('./pages/PostJobPage'));
const MyApplicationsPage = lazy(() => import('./pages/MyApplicationsPage'));
const ProfilePage = lazy(() => import('./pages/ProfilePage'));
const EmployerProfilePage = lazy(() => import('./pages/EmployerProfilePage'));
const AboutPage = lazy(() => import('./pages/AboutPage'));
const HelpPage = lazy(() => import('./pages/HelpPage'));
const PrivacySecurityPage = lazy(() => import('./pages/PrivacySecurityPage'));
const TermsPage = lazy(() => import('./pages/TermsPage'));
const ContactPage = lazy(() => import('./pages/ContactPage'));
const PlatformQueryPage = lazy(() => import('./pages/PlatformQueryPage'));
const RecruiterQueryPage = lazy(() => import('./pages/RecruiterQueryPage'));
const SettingsPage = lazy(() => import('./pages/SettingsPage'));

function RouteFallback() {
  return (
    <div className="max-w-4xl mx-auto px-4 py-8">
      <SkeletonCard />
    </div>
  );
}

function RoleBasedProfileRoute() {
  const { user } = useAuth();
  if (user?.role === 'EMPLOYER') {
    return <EmployerProfilePage />;
  }
  return <ProfilePage />;
}

export default function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <div className="min-h-screen flex flex-col bg-[#faf9f6] text-[#1c1917]">
          <Navbar />
          <main className="flex-1">
            <Suspense fallback={<RouteFallback />}>
              <Routes>
                <Route path="/" element={<Navigate to="/jobs" replace />} />
                <Route path="/jobs" element={<JobsPage />} />
                <Route path="/jobs/:id" element={<JobDetailsPage />} />
                <Route path="/recommendations" element={<RecommendationsPage />} />
                <Route path="/login" element={<LoginPage />} />
                <Route path="/register" element={<RegisterPage />} />

                <Route path="/about" element={<AboutPage />} />
                <Route path="/help" element={<HelpPage />} />
                <Route path="/privacy-security" element={<PrivacySecurityPage />} />
                <Route path="/terms" element={<TermsPage />} />
                <Route path="/contact" element={<ContactPage />} />
                <Route path="/support/platform-query" element={<PlatformQueryPage />} />
                <Route path="/support/recruiter-query" element={<RecruiterQueryPage />} />
                <Route path="/settings" element={<SettingsPage />} />

                <Route
                  path="/post-job"
                  element={
                    <ProtectedRoute allowedRoles={['EMPLOYER']}>
                      <PostJobPage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/my-applications"
                  element={
                    <ProtectedRoute allowedRoles={['JOB_SEEKER']}>
                      <MyApplicationsPage />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/profile"
                  element={
                    <ProtectedRoute allowedRoles={['JOB_SEEKER', 'EMPLOYER']}>
                      <RoleBasedProfileRoute />
                    </ProtectedRoute>
                  }
                />

                <Route
                  path="/employer/profile"
                  element={
                    <ProtectedRoute allowedRoles={['EMPLOYER']}>
                      <EmployerProfilePage />
                    </ProtectedRoute>
                  }
                />

                <Route path="*" element={<Navigate to="/jobs" replace />} />
              </Routes>
            </Suspense>
          </main>
          <Footer />
        </div>
      </BrowserRouter>
    </AuthProvider>
  );
}