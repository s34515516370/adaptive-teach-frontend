import { useMemo, useState } from 'react';
import { App, Input, Select, Space, Switch, Table, Tag, Typography } from 'antd';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  ErrorState,
  PageHeader,
  SectionCard,
  useApi,
  useTenant,
} from '@edu-kb/shared';
import type { TeachingSkill } from '@edu-kb/shared';

const MODE_LABEL: Record<string, string> = { llm: '模型', rag: '检索', local: '本地引擎', client: '客户端' };

export default function AdminSkillsPage() {
  const api = useApi();
  const { tenantId, tenant } = useTenant();
  const queryClient = useQueryClient();
  const { message } = App.useApp();
  const [category, setCategory] = useState('');
  const [keyword, setKeyword] = useState('');

  const skillsQuery = useQuery({
    queryKey: ['admin', 'skills', tenantId],
    queryFn: ({ signal }) => api.listSkills(signal),
    staleTime: 30_000,
  });

  const toggle = useMutation({
    mutationFn: ({ id, enabled }: { id: string; enabled: boolean }) => api.setSkillEnabled(id, enabled),
    onSuccess: (_data, variables) => {
      message.success(`已${variables.enabled ? '启用' : '停用'} ${variables.id}`);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'skills'] });
      void queryClient.invalidateQueries({ queryKey: ['skills'] });
    },
    onError: (error) => message.error((error as Error).message),
  });

  const skills = skillsQuery.data?.skills ?? [];
  const categories = useMemo(() => [...new Set(skills.map((skill) => skill.category))], [skills]);
  const filtered = useMemo(
    () =>
      skills.filter((skill) => {
        if (category && skill.category !== category) return false;
        if (!keyword.trim()) return true;
        const q = keyword.trim().toLowerCase();
        return skill.name.toLowerCase().includes(q) || skill.id.toLowerCase().includes(q) || skill.summary.toLowerCase().includes(q);
      }),
    [category, keyword, skills],
  );

  if (skillsQuery.isError) {
    return <ErrorState error={skillsQuery.error} onRetry={() => void skillsQuery.refetch()} />;
  }

  return (
    <div>
      <PageHeader
        title="教学能力管理"
        subtitle={`${tenant?.name ?? '当前租户'} · ${skills.length} 项能力 · 启停对全租户即时生效`}
        extra={
          <Space wrap>
            <Select
              value={category || undefined}
              placeholder="全部分类"
              allowClear
              style={{ width: 160 }}
              options={categories.map((value) => ({ value, label: value }))}
              onChange={(value) => setCategory(value ?? '')}
            />
            <Input.Search
              allowClear
              placeholder="搜索能力名称或 ID"
              style={{ width: 240 }}
              onChange={(event) => setKeyword(event.target.value)}
            />
          </Space>
        }
      />

      <SectionCard title="能力清单" extra={<Typography.Text type="secondary">停用后入口隐藏，历史运行与产物保留</Typography.Text>}>
        <Table<TeachingSkill>
          rowKey="id"
          loading={skillsQuery.isLoading}
          dataSource={filtered}
          pagination={{ pageSize: 13, showSizeChanger: false }}
          columns={[
            {
              title: '能力',
              dataIndex: 'name',
              render: (_value, skill) => (
                <Space direction="vertical" size={0}>
                  <Typography.Text strong>{skill.name}</Typography.Text>
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    {skill.id} · {skill.fr}
                  </Typography.Text>
                </Space>
              ),
            },
            { title: '分类', dataIndex: 'category', width: 120 },
            {
              title: '运行方式',
              dataIndex: 'mode',
              width: 120,
              render: (mode: string) => <Tag color={mode === 'client' ? 'purple' : 'blue'}>{MODE_LABEL[mode] ?? mode}</Tag>,
            },
            {
              title: '产物',
              dataIndex: 'artifact_name',
              width: 180,
              render: (value: string, skill) => (
                <Space size={4} wrap>
                  <span>{value}</span>
                  <Tag>{skill.artifact_kind}</Tag>
                </Space>
              ),
            },
            {
              title: '状态',
              dataIndex: 'enabled',
              width: 110,
              render: (enabled: boolean, skill) => (
                <Switch
                  size="small"
                  checked={enabled}
                  loading={toggle.isPending && toggle.variables?.id === skill.id}
                  onChange={(next) => toggle.mutate({ id: skill.id, enabled: next })}
                  checkedChildren="启用"
                  unCheckedChildren="停用"
                />
              ),
            },
          ]}
        />
      </SectionCard>
    </div>
  );
}
