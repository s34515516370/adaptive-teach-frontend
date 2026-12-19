import { lazy, Suspense } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import {
  AppBootstrap,
  AppShell,
  CallbackPage,
  FullPageSpin,
  LoginPage,
  NotFoundPage,
  RequireAuth,
  RequireRole,
  SettingsPage,
  type NavItem,
} from '@edu-kb/shared';
import {
  ApiOutlined,
  ApartmentOutlined,
  AuditOutlined,
  BarChartOutlined,
  CloudServerOutlined,
  DashboardOutlined,
  FileTextOutlined,
  ScheduleOutlined,
  SettingOutlined,
  TeamOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';

const AdminDashboardPage = lazy(() => import('./pages/AdminDashboardPage'));
const AdminTenantsPage = lazy(() => import('./pages/AdminTenantsPage'));
const AdminUsersPage = lazy(() => import('./pages/AdminUsersPage'));
const AdminModelsPage = lazy(() => import('./pages/AdminModelsPage'));
const AdminQuotasPage = lazy(() => import('./pages/AdminQuotasPage'));
const AdminAuditPage = lazy(() => import('./pages/AdminAuditPage'));
const AdminTasksPage = lazy(() => import('./pages/AdminTasksPage'));
const AdminDocumentsPage = lazy(() => import('./pages/AdminDocumentsPage'));
const AdminOpenPlatformPage = lazy(() => import('./pages/AdminOpenPlatformPage'));
const AdminSkillsPage = lazy(() => import('./pages/AdminSkillsPage'));

const nav: NavItem[] = [
  { key: 'dashboard', label: '概览', path: '/', icon: <DashboardOutlined /> },
  { key: 'tenants', label: '租户', path: '/tenants', icon: <ApartmentOutlined />, roles: ['platform-admin'] },
  {
    key: 'users',
    label: '用户与角色',
    path: '/users',
    icon: <TeamOutlined />,
    roles: ['platform-admin', 'tenant-admin'],
  },
  {
    key: 'models',
    label: '模型与槽位',
    path: '/models',
    icon: <CloudServerOutlined />,
    roles: ['platform-admin', 'tenant-admin'],
  },
  {
    key: 'quotas',
    label: '配额',
    path: '/quotas',
    icon: <BarChartOutlined />,
    roles: ['platform-admin', 'tenant-admin'],
  },
  {
    key: 'audit',
    label: '审计',
    path: '/audit',
    icon: <AuditOutlined />,
    roles: ['platform-admin', 'tenant-admin', 'auditor'],
  },
  {
    key: 'documents',
    label: '文档与版本',
    path: '/documents',
    icon: <FileTextOutlined />,
    roles: ['platform-admin', 'tenant-admin', 'content-admin', 'auditor'],
  },
  {
    key: 'tasks',
    label: '摄取任务',
    path: '/tasks',
    icon: <ScheduleOutlined />,
    roles: ['platform-admin', 'tenant-admin', 'content-admin', 'auditor'],
  },
  {
    key: 'skills',
    label: '教学能力',
    path: '/skills',
    icon: <ThunderboltOutlined />,
    roles: ['platform-admin', 'tenant-admin', 'content-admin'],
  },
  { key: 'open', label: '开放平台', path: '/open', icon: <ApiOutlined />, roles: ['platform-admin', 'tenant-admin'] },
  { key: 'settings', label: '设置', path: '/settings', icon: <SettingOutlined /> },
];

const gatewayURL = import.meta.env.VITE_GATEWAY_URL ?? 'http://localhost:8080';

export default function App() {
  return (
    <AppBootstrap clientId="admin-web" gatewayURL={gatewayURL}>
      <BrowserRouter>
        <Suspense fallback={<FullPageSpin />}>
          <Routes>
            <Route path="/login" element={<LoginPage title="edu-kb 管理后台" subtitle="租户、模型、配额与审计" />} />
            <Route path="/callback" element={<CallbackPage />} />
            <Route element={<RequireAuth />}>
              <Route
                element={
                  <RequireRole roles={['platform-admin', 'tenant-admin', 'content-admin', 'auditor']}>
                    <AppShell app="admin" nav={nav} title="管理后台" />
                  </RequireRole>
                }
              >
                <Route index element={<AdminDashboardPage />} />
                <Route
                  path="tenants"
                  element={
                    <RequireRole roles={['platform-admin']}>
                      <AdminTenantsPage />
                    </RequireRole>
                  }
                />
                <Route
                  path="users"
                  element={
                    <RequireRole roles={['platform-admin', 'tenant-admin']}>
                      <AdminUsersPage />
                    </RequireRole>
                  }
                />
                <Route
                  path="models"
                  element={
                    <RequireRole roles={['platform-admin', 'tenant-admin']}>
                      <AdminModelsPage />
                    </RequireRole>
                  }
                />
                <Route
                  path="quotas"
                  element={
                    <RequireRole roles={['platform-admin', 'tenant-admin']}>
                      <AdminQuotasPage />
                    </RequireRole>
                  }
                />
                <Route
                  path="audit"
                  element={
                    <RequireRole roles={['platform-admin', 'tenant-admin', 'auditor']}>
                      <AdminAuditPage />
                    </RequireRole>
                  }
                />
                <Route
                  path="documents"
                  element={
                    <RequireRole roles={['platform-admin', 'tenant-admin', 'content-admin', 'auditor']}>
                      <AdminDocumentsPage />
                    </RequireRole>
                  }
                />
                <Route
                  path="tasks"
                  element={
                    <RequireRole roles={['platform-admin', 'tenant-admin', 'content-admin', 'auditor']}>
                      <AdminTasksPage />
                    </RequireRole>
                  }
                />
                <Route
                  path="skills"
                  element={
                    <RequireRole roles={['platform-admin', 'tenant-admin', 'content-admin']}>
                      <AdminSkillsPage />
                    </RequireRole>
                  }
                />
                <Route
                  path="open"
                  element={
                    <RequireRole roles={['platform-admin', 'tenant-admin']}>
                      <AdminOpenPlatformPage />
                    </RequireRole>
                  }
                />
                <Route path="settings" element={<SettingsPage kbURL="http://localhost:5173" />} />
              </Route>
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AppBootstrap>
  );
}
