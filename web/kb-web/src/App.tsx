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
  SettingsPage,
  type NavItem,
} from '@edu-kb/shared';
import {
  DashboardOutlined,
  FileTextOutlined,
  FolderOpenOutlined,
  MessageOutlined,
  SearchOutlined,
  SettingOutlined,
  ThunderboltOutlined,
  DeleteOutlined,
} from '@ant-design/icons';

const DashboardPage = lazy(() => import('./pages/DashboardPage'));
const DocumentsPage = lazy(() => import('./pages/DocumentsPage'));
const DocumentDetailPage = lazy(() => import('./pages/DocumentDetailPage'));
const SearchPage = lazy(() => import('./pages/SearchPage'));
const ChatPage = lazy(() => import('./pages/ChatPage'));
const SkillsPage = lazy(() => import('./pages/SkillsPage'));
const WorksPage = lazy(() => import('./pages/WorksPage'));
const TrashPage = lazy(() => import('./pages/TrashPage'));

const nav: NavItem[] = [
  { key: 'dashboard', label: '概览', path: '/', icon: <DashboardOutlined /> },
  { key: 'documents', label: '文档库', path: '/documents', icon: <FileTextOutlined /> },
  { key: 'search', label: '检索', path: '/search', icon: <SearchOutlined /> },
  { key: 'chat', label: '问答', path: '/chat', icon: <MessageOutlined /> },
  { key: 'skills', label: '教学能力', path: '/skills', icon: <ThunderboltOutlined /> },
  { key: 'works', label: '作品', path: '/works', icon: <FolderOpenOutlined /> },
  { key: 'settings', label: '设置', path: '/settings', icon: <SettingOutlined /> },
];

const gatewayURL = import.meta.env.VITE_GATEWAY_URL ?? 'http://localhost:8080';

export default function App() {
  return (
    <AppBootstrap clientId="kb-web" gatewayURL={gatewayURL}>
      <BrowserRouter>
        <Suspense fallback={<FullPageSpin />}>
          <Routes>
            <Route path="/login" element={<LoginPage />} />
            <Route path="/callback" element={<CallbackPage />} />
            <Route element={<RequireAuth />}>
              <Route element={<AppShell app="kb" nav={nav} title="知识库工作台" />}>
                <Route index element={<DashboardPage />} />
                <Route path="documents" element={<DocumentsPage />} />
                <Route path="documents/:id" element={<DocumentDetailPage />} />
                <Route path="documents/trash" element={<TrashPage />} />
                <Route path="search" element={<SearchPage />} />
                <Route path="chat" element={<ChatPage />} />
                <Route path="chat/:id" element={<ChatPage />} />
                <Route path="skills" element={<SkillsPage />} />
                <Route path="works" element={<WorksPage />} />
                <Route path="works/:id" element={<WorksPage />} />
                <Route path="settings" element={<SettingsPage adminURL="http://localhost:5174" />} />
              </Route>
            </Route>
            <Route path="*" element={<NotFoundPage />} />
          </Routes>
        </Suspense>
      </BrowserRouter>
    </AppBootstrap>
  );
}
