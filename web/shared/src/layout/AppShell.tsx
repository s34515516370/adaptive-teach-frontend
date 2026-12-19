import { useEffect, useMemo, useState, type ReactNode } from 'react';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from 'react-oidc-context';
import { Avatar, Badge, Button, Dropdown, Grid, Layout, List, Menu, Popover, Select, Space, Tag, Typography } from 'antd';
import type { MenuProps } from 'antd';
import {
  BellOutlined,
  BookOutlined,
  CloudUploadOutlined,
  LogoutOutlined,
  MenuFoldOutlined,
  MenuUnfoldOutlined,
  MessageOutlined,
  SearchOutlined,
  SettingOutlined,
  ThunderboltOutlined,
  UserOutlined,
} from '@ant-design/icons';
import { usePrincipal } from '../auth/principal';
import { useTenant } from '../app/TenantProvider';
import { useRuntimeConfig } from '../app/RuntimeProvider';
import { useStats } from '../api/hooks';
import { DataSourceBadge, CommandPalette, usePaletteState, type PaletteAction } from '../ui-kit';
import { roleLabel } from '../utils';

const { Header, Sider, Content } = Layout;

export interface NavItem {
  key: string;
  label: string;
  icon?: ReactNode;
  path: string;
  roles?: string[];
}

export function AppShell({ app, nav, title }: { app: 'kb' | 'admin'; nav: NavItem[]; title: string }) {
  const navigate = useNavigate();
  const location = useLocation();
  const auth = useAuth();
  const runtime = useRuntimeConfig();
  const { name, roles } = usePrincipal();
  const { tenants, tenantId, setTenantId, isPlatformAdmin, isLoading } = useTenant();
  const [collapsed, setCollapsed] = useState(false);
  const screens = Grid.useBreakpoint();
  const { open: paletteOpen, setOpen: setPaletteOpen } = usePaletteState();
  const statsQuery = useStats(tenantId);

  useEffect(() => {
    if (screens.lg === false) setCollapsed(true);
  }, [screens.lg]);

  const visibleNav = useMemo(
    () => nav.filter((item) => !item.roles || item.roles.some((role) => roles.includes(role))),
    [nav, roles],
  );

  const selected = useMemo(() => {
    let best = '';
    for (const item of visibleNav) {
      if (location.pathname === item.path || location.pathname.startsWith(`${item.path}/`)) {
        if (item.path.length > best.length) best = item.path;
      }
    }
    return best || visibleNav[0]?.path || '';
  }, [location.pathname, visibleNav]);

  const menuItems: MenuProps['items'] = visibleNav.map((item) => ({
    key: item.path,
    icon: item.icon,
    label: item.label,
  }));

  const allowAll = app === 'admin' && isPlatformAdmin;
  const tenantOptions = [
    ...(allowAll ? [{ value: '', label: '全部租户' }] : []),
    ...tenants.map((tenant) => ({ value: tenant.id, label: tenant.name })),
  ];

  const failedTasks = statsQuery.data?.failed_tasks ?? [];
  const failedCount = statsQuery.data?.tasks_failed ?? 0;

  const paletteActions = useMemo<PaletteAction[]>(() => {
    const pages: PaletteAction[] = visibleNav.map((item) => ({
      id: `nav-${item.key}`,
      label: item.label,
      group: '页面',
      keywords: item.path,
      icon: item.icon,
      onSelect: () => navigate(item.path),
    }));
    const actions: PaletteAction[] =
      app === 'kb'
        ? [
            {
              id: 'act-upload',
              label: '上传文档',
              group: '动作',
              keywords: 'upload 新增 文件',
              icon: <CloudUploadOutlined />,
              onSelect: () => navigate('/documents?upload=1'),
            },
            {
              id: 'act-search',
              label: '检索知识库',
              group: '动作',
              keywords: 'search 搜索',
              icon: <SearchOutlined />,
              onSelect: () => navigate('/search'),
            },
            {
              id: 'act-chat',
              label: '发起问答',
              group: '动作',
              keywords: 'chat 对话 提问',
              icon: <MessageOutlined />,
              onSelect: () => navigate('/chat'),
            },
          ]
        : [
            {
              id: 'act-users',
              label: '用户与角色',
              group: '动作',
              keywords: 'users 成员 邀请',
              icon: <UserOutlined />,
              onSelect: () => navigate('/users'),
            },
            {
              id: 'act-tasks',
              label: '摄取任务',
              group: '动作',
              keywords: 'tasks ingest 失败',
              icon: <ThunderboltOutlined />,
              onSelect: () => navigate('/tasks'),
            },
          ];
    if (failedCount > 0) {
      actions.push({
        id: 'act-failed',
        label: `查看失败任务（${failedCount}）`,
        group: '待处理',
        keywords: 'failed error 失败',
        icon: <ThunderboltOutlined />,
        onSelect: () => navigate(app === 'admin' ? '/tasks' : '/documents'),
      });
    }
    actions.push({
      id: 'act-settings',
      label: '设置',
      group: '动作',
      keywords: 'settings 偏好 主题',
      icon: <SettingOutlined />,
      onSelect: () => navigate('/settings'),
    });
    return [...pages, ...actions];
  }, [app, failedCount, navigate, visibleNav]);

  const userMenu: MenuProps = {
    items: [
      {
        key: 'profile',
        disabled: true,
        label: (
          <div className="user-menu-card">
            <div className="user-menu-name">{name}</div>
            <div className="user-menu-roles">{roles.map(roleLabel).join(' · ') || '无角色'}</div>
          </div>
        ),
      },
      { type: 'divider' },
      { key: 'settings', icon: <SettingOutlined />, label: '设置' },
      { key: 'logout', icon: <LogoutOutlined />, label: '退出登录', danger: true },
    ],
    onClick: ({ key }) => {
      if (key === 'settings') navigate('/settings');
      if (key === 'logout') void auth.signoutRedirect();
    },
  };

  const notificationContent = (
    <div className="notification-panel">
      <div className="notification-panel-title">需要处理</div>
      {failedTasks.length === 0 ? (
        <div className="notification-empty">没有失败任务，知识库运行正常。</div>
      ) : (
        <List
          size="small"
          dataSource={failedTasks}
          renderItem={(task) => (
            <List.Item
              className="notification-item"
              onClick={() => navigate(app === 'admin' ? '/tasks' : `/documents/${task.document_id}`)}
            >
              <List.Item.Meta
                title={`${task.document_id} · ${task.stage}`}
                description={task.error_code ?? '未知错误'}
              />
            </List.Item>
          )}
        />
      )}
      {failedTasks.length > 0 ? (
        <Button type="link" size="small" onClick={() => navigate(app === 'admin' ? '/tasks' : '/documents')}>
          查看全部任务
        </Button>
      ) : null}
    </div>
  );

  return (
    <Layout className="app-shell">
      <Sider
        className="app-sider"
        theme="light"
        width={240}
        collapsedWidth={64}
        collapsible
        collapsed={collapsed}
        trigger={null}
        breakpoint="lg"
        onBreakpoint={(broken) => setCollapsed(broken)}
      >
        <div className="brand">
          <div className="brand-logo">
            <BookOutlined />
          </div>
          {!collapsed && (
            <div>
              <div className="brand-name">edu-kb</div>
              <div className="brand-sub">{app === 'kb' ? '知识库' : '管理后台'}</div>
            </div>
          )}
        </div>

        {!collapsed && (
          <div className="tenant-switch">
            <div className="tenant-switch-label">当前租户</div>
            <Select
              value={tenantId}
              options={tenantOptions}
              onChange={setTenantId}
              loading={isLoading}
              style={{ width: '100%' }}
              placeholder="选择租户"
              showSearch
              optionFilterProp="label"
            />
          </div>
        )}

        <Menu
          mode="inline"
          selectedKeys={[selected]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          className="app-menu"
        />

        {!collapsed && (
          <div className="sider-footer">
            <DataSourceBadge mock={runtime.mock} />
            <span className="sider-version">{runtime.version}</span>
          </div>
        )}
      </Sider>

      <Layout>
        <Header className="app-header">
          <Space size="middle">
            <Button
              type="text"
              aria-label="切换导航"
              icon={collapsed ? <MenuUnfoldOutlined /> : <MenuFoldOutlined />}
              onClick={() => setCollapsed((value) => !value)}
            />
            <Typography.Text strong className="app-header-title">
              {title}
            </Typography.Text>
            {app === 'admin' ? <Tag color="blue">管理后台</Tag> : null}
          </Space>

          <Space size="middle">
            <Button
              className="global-search-trigger"
              icon={<SearchOutlined />}
              onClick={() => setPaletteOpen(true)}
              aria-label="打开命令面板"
            >
              <span className="global-search-text">搜索或跳转</span>
              <kbd className="global-search-kbd">⌘K</kbd>
            </Button>
            <Popover content={notificationContent} trigger="click" placement="bottomRight" title={null}>
              <Badge count={failedCount} size="small" offset={[-2, 2]}>
                <Button type="text" aria-label={failedCount ? `${failedCount} 个失败任务` : '通知'} icon={<BellOutlined />} />
              </Badge>
            </Popover>
            <Dropdown menu={userMenu} trigger={['click']}>
              <Space className="user-menu" size={8}>
                <Avatar size="small" icon={<UserOutlined />} />
                <span className="user-name">{name}</span>
              </Space>
            </Dropdown>
          </Space>
        </Header>

        <Content className="app-content">
          <Outlet />
        </Content>
      </Layout>

      <CommandPalette open={paletteOpen} onOpenChange={setPaletteOpen} actions={paletteActions} />
    </Layout>
  );
}
