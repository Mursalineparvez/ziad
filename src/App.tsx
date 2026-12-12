import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { Toaster } from 'sonner';
import { ErrorBoundary } from '@/src/components/ErrorBoundary';
import { ThemeProvider } from '@/src/contexts/ThemeContext';
import { AuthProvider, useAuth } from '@/src/contexts/AuthContext';
import { WorkspaceProvider, useWorkspace } from '@/src/contexts/WorkspaceContext';
import {
  EmailVerificationGate,
  ForgotPasswordPage,
  LoginPage,
  RegisterPage,
} from '@/src/pages/auth/AuthPages';
import { WorkspaceOnboarding } from '@/src/pages/auth/WorkspaceOnboarding';
import { DashboardPage } from '@/src/pages/DashboardPage';
import { ContactsPage } from '@/src/pages/ContactsPage';
import { ContactDetailPage } from '@/src/pages/ContactDetailPage';
import { CompaniesPage } from '@/src/pages/CompaniesPage';
import { CompanyDetailPage } from '@/src/pages/CompanyDetailPage';
import { ListsPage } from '@/src/pages/ListsPage';
import { ListDetailPage } from '@/src/pages/ListDetailPage';
import { DealsPage } from '@/src/pages/DealsPage';
import { DealDetailPage } from '@/src/pages/DealDetailPage';
import { TasksPage } from '@/src/pages/TasksPage';
import { CalendarPage } from '@/src/pages/CalendarPage';
import { ActivitiesPage } from '@/src/pages/ActivitiesPage';
import { ReportsPage } from '@/src/pages/ReportsPage';
import { AutomationsPage } from '@/src/pages/AutomationsPage';
import { IntegrationsPage } from '@/src/pages/IntegrationsPage';
import { SettingsPage } from '@/src/pages/SettingsPage';
import { ProjectGuidePage } from '@/src/pages/ProjectGuidePage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      staleTime: 30_000,
      retry: 1,
    },
  },
});

function LoadingScreen({ label = 'Loading workspace...' }: { label?: string }) {
  return (
    <div className="min-h-screen bg-slate-50 dark:bg-slate-950 flex flex-col items-center justify-center gap-3">
      <div className="w-9 h-9 rounded-xl bg-gradient-to-br from-indigo-600 via-blue-600 to-violet-600 text-white flex items-center justify-center font-display font-bold text-sm shadow-sm animate-pulse">
        K
      </div>
      <div className="text-sm text-slate-500 dark:text-slate-400">{label}</div>
    </div>
  );
}

function ProtectedRoute({ children }: { children: React.ReactNode }) {
  const { user, authReady } = useAuth();
  const { memberships, membershipsLoaded, activeWorkspaceId } = useWorkspace();

  if (!authReady) {
    return <LoadingScreen label="Checking authentication..." />;
  }

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (!user.emailVerified) {
    return <EmailVerificationGate />;
  }

  if (!membershipsLoaded) {
    return <LoadingScreen label="Loading workspaces..." />;
  }

  if (memberships.length === 0 || !activeWorkspaceId) {
    return <WorkspaceOnboarding />;
  }

  return <>{children}</>;
}

function PublicAuthRoute({ children }: { children: React.ReactNode }) {
  const { user, authReady } = useAuth();
  if (!authReady) {
    return <LoadingScreen label="Initializing..." />;
  }
  if (user && user.emailVerified) {
    return <Navigate to="/dashboard" replace />;
  }
  return <>{children}</>;
}

export default function App() {
  return (
    <ErrorBoundary>
      <QueryClientProvider client={queryClient}>
        <ThemeProvider>
          <AuthProvider>
            <WorkspaceProvider>
              <BrowserRouter>
                <Routes>
                  <Route
                    path="/login"
                    element={
                      <PublicAuthRoute>
                        <LoginPage />
                      </PublicAuthRoute>
                    }
                  />
                  <Route
                    path="/register"
                    element={
                      <PublicAuthRoute>
                        <RegisterPage />
                      </PublicAuthRoute>
                    }
                  />
                  <Route path="/signup" element={<Navigate to="/register" replace />} />
                  <Route path="/forgot-password" element={<ForgotPasswordPage />} />
                  <Route path="/project-guide" element={<ProjectGuidePage />} />

                  <Route
                    path="/dashboard"
                    element={
                      <ProtectedRoute>
                        <DashboardPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/contacts"
                    element={
                      <ProtectedRoute>
                        <ContactsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/contacts/:id"
                    element={
                      <ProtectedRoute>
                        <ContactDetailPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/companies"
                    element={
                      <ProtectedRoute>
                        <CompaniesPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/companies/:id"
                    element={
                      <ProtectedRoute>
                        <CompanyDetailPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/lists"
                    element={
                      <ProtectedRoute>
                        <ListsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/lists/:id"
                    element={
                      <ProtectedRoute>
                        <ListDetailPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/deals"
                    element={
                      <ProtectedRoute>
                        <DealsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/deals/:id"
                    element={
                      <ProtectedRoute>
                        <DealDetailPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/tasks"
                    element={
                      <ProtectedRoute>
                        <TasksPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/calendar"
                    element={
                      <ProtectedRoute>
                        <CalendarPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/activities"
                    element={
                      <ProtectedRoute>
                        <ActivitiesPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/reports"
                    element={
                      <ProtectedRoute>
                        <ReportsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/automations"
                    element={
                      <ProtectedRoute>
                        <AutomationsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/integrations"
                    element={
                      <ProtectedRoute>
                        <IntegrationsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/settings"
                    element={
                      <ProtectedRoute>
                        <SettingsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/settings/profile"
                    element={
                      <ProtectedRoute>
                        <SettingsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/settings/workspace"
                    element={
                      <ProtectedRoute>
                        <SettingsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/settings/team"
                    element={
                      <ProtectedRoute>
                        <SettingsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/settings/permissions"
                    element={
                      <ProtectedRoute>
                        <SettingsPage />
                      </ProtectedRoute>
                    }
                  />
                  <Route
                    path="/settings/custom-fields"
                    element={
                      <ProtectedRoute>
                        <SettingsPage />
                      </ProtectedRoute>
                    }
                  />

                  <Route path="/" element={<Navigate to="/dashboard" replace />} />
                  <Route path="*" element={<Navigate to="/dashboard" replace />} />
                </Routes>
              </BrowserRouter>
              <Toaster position="bottom-right" richColors closeButton />
            </WorkspaceProvider>
          </AuthProvider>
        </ThemeProvider>
      </QueryClientProvider>
    </ErrorBoundary>
  );
}
