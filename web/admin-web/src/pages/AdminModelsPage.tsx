import { useState } from 'react';
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import {
  Alert,
  App,
  Button,
  Card,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Switch,
  Table,
  Tag,
  Typography,
  type TableColumnsType,
} from 'antd';
import { PlusOutlined } from '@ant-design/icons';
import {
  ErrorState,
  PageHeader,
  useAdminModels,
  useApi,
  usePrincipal,
  useTenant,
} from '@edu-kb/shared';
import type { ModelConfig, ModelSlotConfig } from '@edu-kb/shared';

interface ModelFormValues {
  provider: string;
  protocol: string;
  base_url: string;
  credential_ref?: string;
  models: string;
  slots: string;
  capabilities: string;
  egress: 'local' | 'cloud';
  max_concurrency: number;
  enabled: boolean;
}

interface SlotFormValues {
  name: string;
  providers: string;
  tier: 'fast' | 'standard' | 'deep' | 'vision';
  context_tokens: number;
  max_output_tokens: number;
  thinking: 'off' | 'auto' | 'on';
  level: 'low' | 'medium' | 'high' | 'max';
  temperature: number;
}

function splitCSV(value: string): string[] {
  return value
    .split(',')
    .map((item) => item.trim())
    .filter(Boolean);
}

export default function AdminModelsPage() {
  const api = useApi();
  const principal = usePrincipal();
  const { isPlatformAdmin } = useTenant();
  const queryClient = useQueryClient();
  const { message } = App.useApp();
  const modelsQuery = useAdminModels();
  const slotsQuery = useQuery({
    queryKey: ['admin', 'model-slots'],
    queryFn: ({ signal }) => api.adminModelSlots(signal),
    staleTime: 30_000,
  });
  const [slotOpen, setSlotOpen] = useState(false);
  const [slotEditing, setSlotEditing] = useState<ModelSlotConfig | null>(null);
  const [slotForm] = Form.useForm<SlotFormValues>();
  const [open, setOpen] = useState(false);
  const [editing, setEditing] = useState<ModelConfig | null>(null);
  const [form] = Form.useForm<ModelFormValues>();
  const [ioOpen, setIoOpen] = useState(false);
  const [ioMode, setIoMode] = useState<'export' | 'import'>('export');
  const [ioText, setIoText] = useState('');

  const invalidate = () => {
    void queryClient.invalidateQueries({ queryKey: ['admin', 'models'] });
  };

  const saveMutation = useMutation({
    mutationFn: (values: ModelFormValues) =>
      api.adminUpsertModel({
        id: editing?.id,
        provider: values.provider,
        protocol: values.protocol,
        base_url: values.base_url,
        credential_ref: values.credential_ref ?? '',
        models: splitCSV(values.models),
        slots: splitCSV(values.slots),
        capabilities: splitCSV(values.capabilities),
        egress: values.egress,
        max_concurrency: values.max_concurrency,
        enabled: values.enabled,
      }),
    onSuccess: () => {
      message.success(editing ? '模型配置已更新' : '模型已创建');
      setOpen(false);
      invalidate();
    },
    onError: (error) => message.error((error as Error).message),
  });

  const toggleMutation = useMutation({
    mutationFn: (model: ModelConfig) => api.adminUpsertModel({ ...model, enabled: !model.enabled }),
    onSuccess: () => {
      message.success('模型状态已更新');
      invalidate();
    },
    onError: (error) => message.error((error as Error).message),
  });

  const openCreate = () => {
    setEditing(null);
    setOpen(true);
  };

  const exportConfig = async () => {
    try {
      const result = await api.adminModelExport();
      setIoMode('export');
      setIoText(JSON.stringify(result.providers ?? [], null, 2));
      setIoOpen(true);
    } catch (error) {
      message.error((error as Error).message);
    }
  };

  const importConfig = async () => {
    try {
      const parsed = JSON.parse(ioText) as unknown;
      if (!Array.isArray(parsed)) throw new Error('需要 JSON 数组');
      await api.adminModelImport(parsed);
      message.success('已导入模型配置');
      setIoOpen(false);
      invalidate();
    } catch (error) {
      message.error((error as Error).message);
    }
  };

  const testMutation = useMutation({
    mutationFn: (id: string) => api.adminTestModel(id),
    onSuccess: (result) => {
      if (result.ok) message.success(`${result.provider} 连接正常`);
      else message.warning(`${result.provider} 连接失败：${result.error ?? result.http_status ?? 'unknown'}`);
    },
    onError: (error) => message.error((error as Error).message),
  });

  const deleteMutation = useMutation({
    mutationFn: (id: string) => api.adminDeleteModel(id),
    onSuccess: () => {
      message.success('模型 provider 已删除');
      invalidate();
      void queryClient.invalidateQueries({ queryKey: ['admin', 'model-slots'] });
    },
    onError: (error) => message.error((error as Error).message),
  });

  const openEdit = (model: ModelConfig) => {
    setEditing(model);
    setOpen(true);
  };

  const slotSaveMutation = useMutation({
    mutationFn: (values: SlotFormValues) =>
      api.adminUpdateModelSlot({
        name: values.name,
        providers: splitCSV(values.providers),
        tier: values.tier,
        context_tokens: values.context_tokens,
        max_output_tokens: values.max_output_tokens,
        thinking: values.thinking,
        level: values.level,
        temperature: values.temperature,
      }),
    onSuccess: () => {
      message.success('槽位已更新');
      setSlotOpen(false);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'model-slots'] });
      invalidate();
    },
    onError: (error) => message.error((error as Error).message),
  });

  const cloudMutation = useMutation({
    mutationFn: (enabled: boolean) => api.adminSetCloudOptIn(principal.tenantId, enabled),
    onSuccess: (result) => {
      message.success(`本租户云端 egress ${result.cloud_optin ? '已开启' : '已关闭'}`);
      void queryClient.invalidateQueries({ queryKey: ['admin', 'model-slots'] });
    },
    onError: (error) => message.error((error as Error).message),
  });

  const openSlotEdit = (slot: ModelSlotConfig) => {
    setSlotEditing(slot);
    setSlotOpen(true);
  };

  const slotColumns: TableColumnsType<ModelSlotConfig> = [
    {
      title: '槽位',
      dataIndex: 'name',
      width: 150,
      render: (value: string) => <Typography.Text code>{value}</Typography.Text>,
    },
    {
      title: 'Tier',
      dataIndex: 'tier',
      width: 90,
      render: (value: string) => <Tag color={value === 'deep' ? 'purple' : value === 'fast' ? 'cyan' : 'blue'}>{value}</Tag>,
    },
    {
      title: 'Provider 链',
      dataIndex: 'providers',
      width: 180,
      render: (value: string[]) => <Space wrap>{value.map((item) => <Tag key={item}>{item}</Tag>)}</Space>,
    },
    { title: '上下文', dataIndex: 'context_tokens', width: 90, align: 'right' },
    { title: '输出上限', dataIndex: 'max_output_tokens', width: 100, align: 'right' },
    { title: 'Thinking', dataIndex: 'thinking', width: 90 },
    { title: 'Level', dataIndex: 'level', width: 90 },
    {
      title: '温度',
      dataIndex: 'temperature',
      width: 80,
      render: (value: number | null | undefined) => value ?? '—',
    },
    {
      title: '操作',
      key: 'actions',
      width: 90,
      render: (_, slot) => (
        <Button type="link" onClick={() => openSlotEdit(slot)}>
          编辑
        </Button>
      ),
    },
  ];

  const slotInitialValues: SlotFormValues | null = slotEditing
    ? {
        name: slotEditing.name,
        providers: slotEditing.providers.join(', '),
        tier: (slotEditing.tier as SlotFormValues['tier']) ?? 'standard',
        context_tokens: slotEditing.context_tokens,
        max_output_tokens: slotEditing.max_output_tokens,
        thinking: (slotEditing.thinking as SlotFormValues['thinking']) ?? 'off',
        level: (slotEditing.level as SlotFormValues['level']) ?? 'medium',
        temperature: slotEditing.temperature ?? 0.2,
      }
    : null;

  const cloudOptIn = Boolean(slotsQuery.data?.cloud_optin?.[principal.tenantId]);
  const allowlist = slotsQuery.data?.allowlist ?? [];

  const columns: TableColumnsType<ModelConfig> = [
    {
      title: 'Provider',
      dataIndex: 'provider',
      width: 180,
      render: (_, model) => (
        <Space direction="vertical" size={0}>
          <Typography.Text strong>{model.provider}</Typography.Text>
          <Typography.Text type="secondary">{model.id}</Typography.Text>
        </Space>
      ),
    },
    {
      title: '模型',
      dataIndex: 'models',
      width: 220,
      render: (value: string[]) => <Space wrap>{value.map((item) => <Tag key={item}>{item}</Tag>)}</Space>,
    },
    {
      title: '槽位',
      dataIndex: 'slots',
      width: 200,
      render: (value: string[]) => <Space wrap>{value.map((item) => <Tag color="blue" key={item}>{item}</Tag>)}</Space>,
    },
    {
      title: 'Egress',
      dataIndex: 'egress',
      width: 100,
      render: (value: string) => (
        <Tag color={value === 'cloud' ? 'orange' : 'green'}>{value === 'cloud' ? '云端' : '本地'}</Tag>
      ),
    },
    {
      title: '凭据引用',
      dataIndex: 'credential_ref',
      width: 220,
      render: (value: string) => (value ? <Typography.Text code>{value}</Typography.Text> : '—'),
    },
    {
      title: '并发',
      dataIndex: 'max_concurrency',
      width: 80,
      align: 'right',
    },
    {
      title: '启用',
      dataIndex: 'enabled',
      width: 80,
      render: (_, model) => (
        <Switch
          checked={model.enabled}
          loading={toggleMutation.isPending}
          onChange={() => toggleMutation.mutate(model)}
        />
      ),
    },
    {
      title: '操作',
      key: 'actions',
      width: 150,
      render: (_, model) => (
        <Space size="small">
          {isPlatformAdmin ? (
            <Button type="link" onClick={() => openEdit(model)}>
              编辑
            </Button>
          ) : null}
          <Button type="link" loading={testMutation.isPending} onClick={() => testMutation.mutate(model.id)}>
            测试
          </Button>
          {isPlatformAdmin ? (
            <Popconfirm
              title="删除该 provider？"
              description="槽位中的引用会跳过它；该操作不可撤销。"
              okText="删除"
              cancelText="取消"
              onConfirm={() => deleteMutation.mutate(model.id)}
            >
              <Button type="link" danger loading={deleteMutation.isPending}>
                删除
              </Button>
            </Popconfirm>
          ) : null}
        </Space>
      ),
    },
  ];

  const initialValues: ModelFormValues = editing
    ? {
        provider: editing.provider,
        protocol: editing.protocol,
        base_url: editing.base_url,
        credential_ref: editing.credential_ref,
        models: editing.models.join(', '),
        slots: editing.slots.join(', '),
        capabilities: editing.capabilities.join(', '),
        egress: editing.egress === 'cloud' ? 'cloud' : 'local',
        max_concurrency: editing.max_concurrency,
        enabled: editing.enabled,
      }
    : {
        provider: '',
        protocol: 'openai',
        base_url: '',
        credential_ref: '',
        models: '',
        slots: '',
        capabilities: 'text',
        egress: 'local',
        max_concurrency: 4,
        enabled: true,
      };

  return (
    <div>
      <PageHeader
        title="模型与槽位"
        subtitle="Provider、槽位、thinking、并发与 egress"
        extra={
          isPlatformAdmin ? (
            <Space wrap>
              <Button onClick={() => void exportConfig()}>导出 cc-switch</Button>
              <Button
                onClick={() => {
                  setIoMode('import');
                  setIoText('');
                  setIoOpen(true);
                }}
              >
                导入 cc-switch
              </Button>
              <Button type="primary" icon={<PlusOutlined />} onClick={openCreate}>
                新增模型
              </Button>
            </Space>
          ) : null
        }
      />

      <Alert
        className="mock-banner"
        type="warning"
        showIcon
        message="云端 egress 默认关闭"
        description="启用云端模型前必须配置 credentialRef、allowlist 与审计；不得在配置中写入明文密钥。"
      />

      {modelsQuery.isError ? (
        <ErrorState error={modelsQuery.error} onRetry={() => void modelsQuery.refetch()} />
      ) : (
        <Table<ModelConfig>
          rowKey="id"
          columns={columns}
          dataSource={modelsQuery.data?.items ?? []}
          loading={modelsQuery.isFetching}
          scroll={{ x: 1200 }}
          pagination={false}
        />
      )}

      <Card
        title="槽位与云端策略"
        style={{ marginTop: 16 }}
        loading={slotsQuery.isFetching}
        extra={
          <Tag color={cloudOptIn ? 'orange' : 'green'}>
            本租户云端 egress：{cloudOptIn ? '已开启' : '关闭'}
          </Tag>
        }
      >
        {slotsQuery.isError ? (
          <ErrorState error={slotsQuery.error} onRetry={() => void slotsQuery.refetch()} />
        ) : (
          <Space direction="vertical" size={12} style={{ width: '100%' }}>
            <Table<ModelSlotConfig>
              rowKey="name"
              size="small"
              columns={slotColumns}
              dataSource={Object.values(slotsQuery.data?.slots ?? {}).sort((a, b) => a.name.localeCompare(b.name))}
              pagination={false}
            />
            <Space wrap>
              <Typography.Text>本租户允许云端 egress（{principal.tenantId}）</Typography.Text>
              <Switch
                checked={cloudOptIn}
                loading={cloudMutation.isPending}
                onChange={(enabled) => cloudMutation.mutate(enabled)}
              />
              <Typography.Text type="secondary">
                即使开启，模型网关仍只允许 allowlist 中的域名；每次调用写审计。
              </Typography.Text>
            </Space>
            <Space wrap size={4}>
              <Typography.Text type="secondary">Allowlist：</Typography.Text>
              {allowlist.length ? (
                allowlist.map((host) => <Tag key={host}>{host}</Tag>)
              ) : (
                <Tag color="red">未配置（云端调用会 fail closed）</Tag>
              )}
            </Space>
          </Space>
        )}
      </Card>

      <Modal
        title={slotEditing ? `编辑槽位 · ${slotEditing.name}` : '新增槽位'}
        open={slotOpen}
        onCancel={() => setSlotOpen(false)}
        onOk={() => slotForm.submit()}
        confirmLoading={slotSaveMutation.isPending}
        okText="保存"
        destroyOnClose
      >
        {slotInitialValues && (
          <Form
            key={slotEditing?.name}
            form={slotForm}
            layout="vertical"
            initialValues={slotInitialValues}
            onFinish={(values) => slotSaveMutation.mutate(values)}
          >
            <Form.Item name="name" label="槽位名" rules={[{ required: true }]}>
              <Input placeholder="chat.fast / chat.default / chat.reasoning" />
            </Form.Item>
            <Form.Item name="providers" label="Provider 链（逗号分隔，按 fallback 顺序）" rules={[{ required: true }]}>
              <Input placeholder="local, cloud-backup" />
            </Form.Item>
            <Space size="large" style={{ display: 'flex' }}>
              <Form.Item name="tier" label="Tier" style={{ flex: 1 }}>
                <Select
                  options={[
                    { value: 'fast', label: 'fast' },
                    { value: 'standard', label: 'standard' },
                    { value: 'deep', label: 'deep' },
                    { value: 'vision', label: 'vision' },
                  ]}
                />
              </Form.Item>
              <Form.Item name="thinking" label="Thinking" style={{ flex: 1 }}>
                <Select options={[{ value: 'off' }, { value: 'auto' }, { value: 'on' }]} />
              </Form.Item>
              <Form.Item name="level" label="Level" style={{ flex: 1 }}>
                <Select options={[{ value: 'low' }, { value: 'medium' }, { value: 'high' }, { value: 'max' }]} />
              </Form.Item>
            </Space>
            <Space size="large" style={{ display: 'flex' }}>
              <Form.Item name="context_tokens" label="上下文 tokens" style={{ flex: 1 }}>
                <InputNumber min={512} max={131072} step={512} style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item name="max_output_tokens" label="输出上限 tokens" style={{ flex: 1 }}>
                <InputNumber min={128} max={16384} step={128} style={{ width: '100%' }} />
              </Form.Item>
              <Form.Item name="temperature" label="温度" style={{ flex: 1 }}>
                <InputNumber min={0} max={2} step={0.1} style={{ width: '100%' }} />
              </Form.Item>
            </Space>
          </Form>
        )}
      </Modal>

      <Modal
        title={editing ? `编辑模型 · ${editing.id}` : '新增模型'}
        open={open}
        onCancel={() => setOpen(false)}
        onOk={() => form.submit()}
        confirmLoading={saveMutation.isPending}
        okText="保存"
        width={640}
        destroyOnClose
      >
        <Form
          key={editing?.id ?? 'new'}
          form={form}
          layout="vertical"
          initialValues={initialValues}
          onFinish={(values) => saveMutation.mutate(values)}
        >
          <Form.Item name="provider" label="Provider" rules={[{ required: true, message: '请输入 provider' }]}>
            <Input placeholder="例如：vllm-local / tei-local / cloud-backup" />
          </Form.Item>
          <Form.Item name="protocol" label="协议" rules={[{ required: true }]}>
            <Select
              options={[
                { value: 'openai', label: 'OpenAI-compatible' },
                { value: 'anthropic', label: 'Anthropic' },
                { value: 'local', label: 'Local vLLM' },
                { value: 'ollama', label: 'Ollama' },
                { value: 'tei', label: 'TEI / Embedding' },
                { value: 'custom', label: 'Custom' },
              ]}
            />
          </Form.Item>
          <Form.Item name="base_url" label="Base URL" rules={[{ required: true, message: '请输入 Base URL' }]}>
            <Input placeholder="http://vllm.kb-data:8000/v1" />
          </Form.Item>
          <Form.Item
            name="credential_ref"
            label="凭据引用"
            extra="只允许 env:/vault:/file:/age: 引用，不得填写明文密钥。"
          >
            <Input placeholder="env:VLLM_API_KEY 或 vault:kb/model/cloud-backup" />
          </Form.Item>
          <Form.Item name="models" label="模型（逗号分隔）" rules={[{ required: true, message: '至少一个模型' }]}>
            <Input placeholder="qwen2.5-32b-instruct" />
          </Form.Item>
          <Form.Item name="slots" label="槽位（逗号分隔）">
            <Input placeholder="chat.default, chat.reasoning" />
          </Form.Item>
          <Form.Item name="capabilities" label="能力（逗号分隔）">
            <Input placeholder="text, tools, json, thinking" />
          </Form.Item>
          <Space size="large" style={{ display: 'flex' }}>
            <Form.Item name="egress" label="Egress" style={{ flex: 1 }}>
              <Select
                options={[
                  { value: 'local', label: '本地' },
                  { value: 'cloud', label: '云端（需 opt-in）' },
                ]}
              />
            </Form.Item>
            <Form.Item name="max_concurrency" label="最大并发" style={{ flex: 1 }}>
              <InputNumber min={1} max={256} style={{ width: '100%' }} />
            </Form.Item>
            <Form.Item name="enabled" label="启用" valuePropName="checked">
              <Switch />
            </Form.Item>
          </Space>
        </Form>
      </Modal>

      <Modal
        title={ioMode === 'export' ? '导出 cc-switch 配置（密钥为 ${ENV} 占位）' : '导入 cc-switch 配置'}
        open={ioOpen}
        onCancel={() => setIoOpen(false)}
        onOk={ioMode === 'export' ? () => setIoOpen(false) : () => void importConfig()}
        okText={ioMode === 'export' ? '关闭' : '导入'}
        width={680}
      >
        <Input.TextArea
          rows={14}
          value={ioText}
          readOnly={ioMode === 'export'}
          onChange={(event) => setIoText(event.target.value)}
          placeholder='[{"name":"cloud","baseURL":"https://api.example.com/v1","apiKey":"env:KEY","model":"gpt"}]'
        />
      </Modal>
    </div>
  );
}
