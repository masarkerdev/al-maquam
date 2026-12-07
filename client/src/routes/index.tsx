import { createBrowserRouter, Navigate } from 'react-router-dom';
import { ProtectedRoute } from './ProtectedRoute';
import { Layout }         from '@/components/layout/Layout';

// Auth pages
import { LandingPage }         from '@/pages/LandingPage';
import { LoginPage }           from '@/pages/auth/LoginPage';
import { RegisterPage }        from '@/pages/auth/RegisterPage';
import { ForgotPasswordPage }  from '@/pages/auth/ForgotPasswordPage';
import { ResetPasswordPage }   from '@/pages/auth/ResetPasswordPage';

// App pages (lazy placeholders — swap for real pages as you build them)
import { DashboardPage }       from '@/pages/dashboard/DashboardPage';
import { ReportsPage }         from '@/pages/reports/ReportsPage';
import { MembersPage }         from '@/pages/members/MembersPage';
import { ContributionsPage }   from '@/pages/contributions/ContributionsPage';
import { PaymentRequestsPage } from '@/pages/contributions/PaymentRequestsPage';
import { ExpensesPage }        from '@/pages/expenses/ExpensesPage';
import { DonationsPage }       from '@/pages/donations/DonationsPage';
import { NoticesPage }         from '@/pages/notices/NoticesPage';
import { MeetingsPage }        from '@/pages/meetings/MeetingsPage';
import { UsersPage }           from '@/pages/users/UsersPage';
import { SettingsPage }        from '@/pages/settings/SettingsPage';
import { InvestmentsPage }     from '@/pages/investments/InvestmentsPage';
import { ShareProjectsPage }   from '@/pages/share-projects/ShareProjectsPage';

// Placeholder for unbuilt pages
function ComingSoon({ name }: { name: string }) {
  return (
    <div className="flex h-96 flex-col items-center justify-center gap-2">
      <p className="text-3xl font-bold text-slate-200">{name}</p>
      <p className="text-muted-foreground">Module coming soon</p>
    </div>
  );
}

export const router = createBrowserRouter([
  // ── Public routes ──────────────────────────────────────────────────────────
  { path: '/almf-info',        element: <LandingPage /> },
  { path: '/login',            element: <LoginPage /> },
  { path: '/register',         element: <RegisterPage /> },
  { path: '/forgot-password',  element: <ForgotPasswordPage /> },
  { path: '/reset-password',   element: <ResetPasswordPage /> },

  // ── Protected routes (all roles) ──────────────────────────────────────────
  {
    element: <ProtectedRoute />,
    children: [
      {
        element: <Layout />,
        children: [
          { index: true, element: <Navigate to="/dashboard" replace /> },
          { path: '/dashboard',    element: <DashboardPage /> },
          { path: '/notices',      element: <NoticesPage /> },
          { path: '/meetings',     element: <MeetingsPage /> },
        ],
      },
    ],
  },

  // ── Staff-only routes (SUPER_ADMIN | ADMIN | ACCOUNTANT) ──────────────────
  {
    element: <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN', 'ACCOUNTANT']} />,
    children: [
      {
        element: <Layout />,
        children: [
          { path: '/members',          element: <MembersPage /> },
          { path: '/members/:id',      element: <ComingSoon name="Member Profile" /> },
          { path: '/contributions',    element: <ContributionsPage /> },
          { path: '/payment-requests', element: <PaymentRequestsPage /> },
          { path: '/expenses',         element: <ExpensesPage /> },
          { path: '/donations',        element: <DonationsPage /> },
          { path: '/reports',          element: <ReportsPage /> },
        ],
      },
    ],
  },

  // ── Admin-only routes (SUPER_ADMIN | ADMIN) ───────────────────────────────
  {
    element: <ProtectedRoute allowedRoles={['SUPER_ADMIN', 'ADMIN']} />,
    children: [
      {
        element: <Layout />,
        children: [
          { path: '/settings', element: <SettingsPage /> },
          { path: '/investments', element: <InvestmentsPage /> },
          { path: '/share-projects', element: <ShareProjectsPage /> },
        ],
      },
    ],
  },

  // ── Super-admin only ──────────────────────────────────────────────────────
  {
    element: <ProtectedRoute allowedRoles={['SUPER_ADMIN']} />,
    children: [
      {
        element: <Layout />,
        children: [
          { path: '/users', element: <UsersPage /> },
        ],
      },
    ],
  },

  // ── Fallback ──────────────────────────────────────────────────────────────
  { path: '*', element: <Navigate to="/dashboard" replace /> },
]);
