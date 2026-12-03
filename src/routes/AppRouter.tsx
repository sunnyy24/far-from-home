import { lazy, Suspense } from 'react'
import { BrowserRouter, Route, Routes } from 'react-router-dom'
import { LoadingState } from '@/components/common/LoadingState'
import { AdminRoute } from '@/components/layout/AdminRoute'
import { ProtectedRoute, PublicOnlyRoute } from '@/components/layout/ProtectedRoute'
import { ForgotPasswordPage } from '@/pages/auth/ForgotPasswordPage'
import { LoginPage } from '@/pages/auth/LoginPage'
import { RegisterPage } from '@/pages/auth/RegisterPage'
import { ResetPasswordPage } from '@/pages/auth/ResetPasswordPage'
import { DashboardPage } from '@/pages/dashboard/DashboardPage'
import { OnboardingPage } from '@/pages/dashboard/OnboardingPage'
import { ProfileSettingsPage } from '@/pages/dashboard/ProfileSettingsPage'
import { LandingPage } from '@/pages/public/LandingPage'
import { NotFoundPage } from '@/pages/public/NotFoundPage'

const WelcomeHubPage = lazy(() =>
  import('@/pages/dashboard/WelcomeHubPage').then((m) => ({ default: m.WelcomeHubPage })),
)
const FoodCulturePage = lazy(() =>
  import('@/pages/dashboard/FoodCulturePage').then((m) => ({ default: m.FoodCulturePage })),
)
const EssentialServicesPage = lazy(() =>
  import('@/pages/dashboard/EssentialServicesPage').then((m) => ({
    default: m.EssentialServicesPage,
  })),
)
const CommunityPage = lazy(() =>
  import('@/pages/dashboard/CommunityPage').then((m) => ({ default: m.CommunityPage })),
)
const LanguagePage = lazy(() =>
  import('@/pages/dashboard/LanguagePage').then((m) => ({ default: m.LanguagePage })),
)
const SupportPage = lazy(() =>
  import('@/pages/dashboard/SupportPage').then((m) => ({ default: m.SupportPage })),
)
const NotificationsPage = lazy(() =>
  import('@/pages/dashboard/NotificationsPage').then((m) => ({
    default: m.NotificationsPage,
  })),
)
const AdminDashboardPage = lazy(() =>
  import('@/pages/admin/AdminDashboardPage').then((m) => ({
    default: m.AdminDashboardPage,
  })),
)
const AdminStudentsPage = lazy(() =>
  import('@/pages/admin/AdminStudentsPage').then((m) => ({
    default: m.AdminStudentsPage,
  })),
)
const AdminContentPage = lazy(() =>
  import('@/pages/admin/AdminContentPage').then((m) => ({
    default: m.AdminContentPage,
  })),
)
const AdminModerationPage = lazy(() =>
  import('@/pages/admin/AdminModerationPage').then((m) => ({
    default: m.AdminModerationPage,
  })),
)
const AdminSupportPage = lazy(() =>
  import('@/pages/admin/AdminSupportPage').then((m) => ({
    default: m.AdminSupportPage,
  })),
)
const AdminCommunitiesPage = lazy(() =>
  import('@/pages/admin/AdminCommunitiesPage').then((m) => ({
    default: m.AdminCommunitiesPage,
  })),
)
const AdminNotificationsPage = lazy(() =>
  import('@/pages/admin/AdminNotificationsPage').then((m) => ({
    default: m.AdminNotificationsPage,
  })),
)
const AdminAnalyticsPage = lazy(() =>
  import('@/pages/admin/AdminAnalyticsPage').then((m) => ({
    default: m.AdminAnalyticsPage,
  })),
)
const AdminAuditLogsPage = lazy(() =>
  import('@/pages/admin/AdminAuditLogsPage').then((m) => ({
    default: m.AdminAuditLogsPage,
  })),
)

export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<LoadingState fullScreen label="Loading page..." />}>
        <Routes>
          {/* Public Routes */}
          <Route path="/" element={<LandingPage />} />

          {/* Auth Routes (redirect away if already authenticated) */}
          <Route
            path="/login"
            element={
              <PublicOnlyRoute>
                <LoginPage />
              </PublicOnlyRoute>
            }
          />
          <Route
            path="/register"
            element={
              <PublicOnlyRoute>
                <RegisterPage />
              </PublicOnlyRoute>
            }
          />
          <Route path="/forgot-password" element={<ForgotPasswordPage />} />
          <Route path="/reset-password" element={<ResetPasswordPage />} />

          {/* Protected Onboarding Route */}
          <Route
            path="/onboarding"
            element={
              <ProtectedRoute requireOnboarding={false}>
                <OnboardingPage />
              </ProtectedRoute>
            }
          />

          {/* Protected Student Routes */}
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute requireOnboarding>
                <DashboardPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/welcome-hub"
            element={
              <ProtectedRoute requireOnboarding>
                <WelcomeHubPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/food-culture"
            element={
              <ProtectedRoute requireOnboarding>
                <FoodCulturePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/essential-services"
            element={
              <ProtectedRoute requireOnboarding>
                <EssentialServicesPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/community"
            element={
              <ProtectedRoute requireOnboarding>
                <CommunityPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/language"
            element={
              <ProtectedRoute requireOnboarding>
                <LanguagePage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/support"
            element={
              <ProtectedRoute requireOnboarding>
                <SupportPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/notifications"
            element={
              <ProtectedRoute requireOnboarding>
                <NotificationsPage />
              </ProtectedRoute>
            }
          />
          <Route
            path="/settings"
            element={
              <ProtectedRoute requireOnboarding>
                <ProfileSettingsPage />
              </ProtectedRoute>
            }
          />

          {/* Protected Role-Based Admin Routes */}
          <Route
            path="/admin"
            element={
              <AdminRoute allowedRoles={['moderator', 'support_staff', 'admin', 'super_admin']}>
                <AdminDashboardPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/students"
            element={
              <AdminRoute allowedRoles={['admin', 'super_admin']}>
                <AdminStudentsPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/content"
            element={
              <AdminRoute allowedRoles={['admin', 'super_admin']}>
                <AdminContentPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/moderation"
            element={
              <AdminRoute allowedRoles={['moderator', 'admin', 'super_admin']}>
                <AdminModerationPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/support"
            element={
              <AdminRoute allowedRoles={['support_staff', 'admin', 'super_admin']}>
                <AdminSupportPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/communities"
            element={
              <AdminRoute allowedRoles={['admin', 'super_admin']}>
                <AdminCommunitiesPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/notifications"
            element={
              <AdminRoute allowedRoles={['admin', 'super_admin']}>
                <AdminNotificationsPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/analytics"
            element={
              <AdminRoute allowedRoles={['admin', 'super_admin']}>
                <AdminAnalyticsPage />
              </AdminRoute>
            }
          />
          <Route
            path="/admin/audit-logs"
            element={
              <AdminRoute allowedRoles={['admin', 'super_admin']}>
                <AdminAuditLogsPage />
              </AdminRoute>
            }
          />

          <Route path="*" element={<NotFoundPage />} />
        </Routes>
      </Suspense>
    </BrowserRouter>
  )
}
