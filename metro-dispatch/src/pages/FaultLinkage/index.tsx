import React, { useState } from 'react';
import {
  Card, Table, Button, Modal, Form, Select, Input, Tag, Space,
  Row, Col, Statistic, Badge, Descriptions, Alert, Timeline,
  message,
} from 'antd';
import {
  AlertOutlined, CheckCircleOutlined, ExclamationCircleOutlined,
  ThunderboltOutlined, SafetyCertificateOutlined, ReloadOutlined,
} from '@ant-design/icons';
import { useAppStore } from '../../store/useAppStore';
import type { FaultEvent } from '../../types';

const typeLabels: Record<FaultEvent['type'], string> = {
  interlocking: '联锁', platform_door: '屏蔽门', signal: '信号', power: '供电', track: '轨道',
};

const typeColors: Record<FaultEvent['type'], string> = {
  interlocking: 'purple', platform_door: 'cyan', signal: 'blue', power: 'orange', track: 'geekblue',
};

const severityLabels: Record<FaultEvent['severity'], string> = {
  critical: '紧急', major: '重大', minor: '一般',
};

const severityColors: Record<FaultEvent['severity'], string> = {
  critical: 'red', major: 'orange', minor: 'blue',
};

const contingencyMap: Record<FaultEvent['type'], string> = {
  interlocking: '联锁故障预案',
  platform_door: '屏蔽门故障预案',
  signal: '信号故障预案',
  power: '供电故障预案',
  track: '轨道故障预案',
};

const contingencyPlanMap: Record<FaultEvent['type'], string> = {
  interlocking: '启动电话闭塞法，降级运行',
  platform_door: '隔离故障门，列车限速通过',
  signal: '降级为自动站间闭塞',
  power: '启动备用电源',
  track: '限速运行或封锁区间',
};

const predefinedPlans: {
  name: string;
  faultType: FaultEvent['type'];
  trigger: string;
  actions: string[];
  timetableAdjustment: string;
}[] = [
  {
    name: '联锁故障预案',
    faultType: 'interlocking',
    trigger: '联锁系统通信中断',
    actions: ['启动电话闭塞法，降级运行', '调整运行图，增加行车间隔', '通知司机手动驾驶模式'],
    timetableAdjustment: '增加行车间隔至8分钟，降低线路通过能力',
  },
  {
    name: '屏蔽门故障预案',
    faultType: 'platform_door',
    trigger: '屏蔽门无法正常关闭',
    actions: ['隔离故障门，安排专人值守', '列车限速通过该站', '必要时跳停该站'],
    timetableAdjustment: '列车限速通过故障站，必要时跳停',
  },
  {
    name: '信号故障预案',
    faultType: 'signal',
    trigger: '信号系统异常',
    actions: ['降级为自动站间闭塞', '降低列车运行速度', '调整行车间隔至8分钟'],
    timetableAdjustment: '行车间隔调整为8分钟，降低列车运行速度',
  },
  {
    name: '供电故障预案',
    faultType: 'power',
    trigger: '牵引供电中断',
    actions: ['启动备用电源', '组织区间疏散', '调整相关线路运行图'],
    timetableAdjustment: '受影响区段停运，相关线路调整运行图',
  },
  {
    name: '轨道故障预案',
    faultType: 'track',
    trigger: '钢轨损伤超限',
    actions: ['限速运行或封锁区间', '安排轨道抢修', '组织列车交路变更'],
    timetableAdjustment: '故障区间限速或封锁，列车交路变更',
  },
];

const FaultLinkage: React.FC = () => {
  const store = useAppStore();
  const [activeTab, setActiveTab] = useState<'faults' | 'plans'>('faults');
  const [modalOpen, setModalOpen] = useState(false);
  const [form] = Form.useForm();

  const faultEvents = store.faultEvents;
  const activeFaults = faultEvents.filter(e => e.status === 'active');
  const resolvedCount = faultEvents.filter(e => e.status === 'resolved').length;
  const criticalCount = activeFaults.filter(e => e.severity === 'critical').length;

  const getStationName = (id: string) => store.stations.find(s => s.id === id)?.name ?? id;
  const getLineName = (id: string) => store.lines.find(l => l.id === id)?.name ?? id;

  const activeFaultTypes = new Set(activeFaults.map(f => f.type));

  const handleCreate = () => {
    form.validateFields().then((values: any) => {
      const event: FaultEvent = {
        id: `FE-${Date.now()}`,
        type: values.type as FaultEvent['type'],
        stationId: values.stationId,
        lineId: store.stations.find(s => s.id === values.stationId)?.lineId ?? '',
        description: values.description,
        severity: values.severity as FaultEvent['severity'],
        triggeredAt: new Date().toLocaleString(),
        contingencyPlan: contingencyPlanMap[values.type as keyof typeof contingencyPlanMap],
        timetableAdjusted: true,
        status: 'active',
      };
      store.addFaultEvent(event);
      message.success('故障事件已创建，联动预案已自动触发');
      setModalOpen(false);
      form.resetFields();
    });
  };

  const handleResolve = (id: string) => {
    store.resolveFaultEvent(id);
    message.success('故障已解除');
  };

  const columns = [
    {
      title: '故障类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: FaultEvent['type']) => (
        <Tag color={typeColors[type]}>{typeLabels[type]}</Tag>
      ),
    },
    {
      title: '车站',
      dataIndex: 'stationId',
      key: 'stationId',
      render: (id: string) => getStationName(id),
    },
    {
      title: '线路',
      dataIndex: 'lineId',
      key: 'lineId',
      render: (id: string) => getLineName(id),
    },
    {
      title: '描述',
      dataIndex: 'description',
      key: 'description',
      ellipsis: true,
    },
    {
      title: '严重程度',
      dataIndex: 'severity',
      key: 'severity',
      render: (severity: FaultEvent['severity']) => (
        <Tag color={severityColors[severity]}>{severityLabels[severity]}</Tag>
      ),
    },
    {
      title: '触发时间',
      dataIndex: 'triggeredAt',
      key: 'triggeredAt',
    },
    {
      title: '联动预案',
      dataIndex: 'type',
      key: 'contingencyPlan',
      render: (type: FaultEvent['type']) => contingencyMap[type],
    },
    {
      title: '运行图调整',
      dataIndex: 'timetableAdjusted',
      key: 'timetableAdjusted',
      render: (adjusted: boolean) => adjusted ? <Tag color="orange">已调整</Tag> : <Tag>未调整</Tag>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: FaultEvent['status']) => (
        status === 'active'
          ? <Badge status="error" text="活跃" />
          : <Badge status="success" text="已解除" />
      ),
    },
    {
      title: '操作',
      key: 'action',
      render: (_: unknown, record: FaultEvent) => (
        record.status === 'active'
          ? <Button type="link" size="small" onClick={() => handleResolve(record.id)}>解除故障</Button>
          : <span style={{ color: '#999' }}>-</span>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      {activeFaults.length > 0 && (
        <div style={{ marginBottom: 16 }}>
          {activeFaults.map(fault => (
            <Alert
              key={fault.id}
              style={{ marginBottom: 8 }}
              type={fault.severity === 'critical' ? 'error' : fault.severity === 'major' ? 'warning' : 'info'}
              showIcon
              icon={<AlertOutlined />}
              message={
                <Space>
                  <Tag color={typeColors[fault.type]}>{typeLabels[fault.type]}</Tag>
                  <span>{fault.description}</span>
                  <Tag color={severityColors[fault.severity]}>{severityLabels[fault.severity]}</Tag>
                  <span style={{ color: '#999', fontSize: 12 }}>{fault.triggeredAt}</span>
                </Space>
              }
            />
          ))}
        </div>
      )}

      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic title="活跃故障" value={activeFaults.length} valueStyle={{ color: activeFaults.length > 0 ? '#cf1322' : '#3f8600' }} prefix={<AlertOutlined />} />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic title="紧急故障" value={criticalCount} valueStyle={{ color: criticalCount > 0 ? '#cf1322' : '#3f8600' }} prefix={<ExclamationCircleOutlined />} />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic title="已解除" value={resolvedCount} valueStyle={{ color: '#3f8600' }} prefix={<CheckCircleOutlined />} />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic title="联动预案数" value={predefinedPlans.length} prefix={<SafetyCertificateOutlined />} />
          </Card>
        </Col>
      </Row>

      <Card
        title="故障联动管理"
        extra={
          <Space>
            <Button
              type="primary"
              icon={<ThunderboltOutlined />}
              onClick={() => setModalOpen(true)}
            >
              模拟故障
            </Button>
            <Button icon={<ReloadOutlined />} onClick={() => message.info('数据已刷新')}>
              刷新
            </Button>
          </Space>
        }
      >
        <div style={{ marginBottom: 16, display: 'flex', gap: 8 }}>
          <Button
            type={activeTab === 'faults' ? 'primary' : 'default'}
            onClick={() => setActiveTab('faults')}
          >
            故障事件
          </Button>
          <Button
            type={activeTab === 'plans' ? 'primary' : 'default'}
            onClick={() => setActiveTab('plans')}
          >
            联动预案
          </Button>
        </div>

        {activeTab === 'faults' && (
          <Table
            rowKey="id"
            columns={columns}
            dataSource={faultEvents}
            pagination={{ pageSize: 10 }}
            size="small"
          />
        )}

        {activeTab === 'plans' && (
          <Row gutter={[16, 16]}>
            {predefinedPlans.map(plan => {
              const isActive = activeFaultTypes.has(plan.faultType);
              return (
                <Col span={12} key={plan.faultType}>
                  <Card
                    size="small"
                    title={
                      <Space>
                        <SafetyCertificateOutlined />
                        <span>{plan.name}</span>
                        {isActive && <Tag color="red">触发中</Tag>}
                      </Space>
                    }
                    style={{ borderColor: isActive ? '#ff4d4f' : undefined, borderWidth: isActive ? 2 : 1 }}
                  >
                    <Descriptions column={1} size="small">
                      <Descriptions.Item label="触发条件">{plan.trigger}</Descriptions.Item>
                      <Descriptions.Item label="应急措施">
                        <Timeline
                          items={plan.actions.map((action) => ({
                            children: action,
                            color: isActive ? 'red' : 'blue',
                          }))}
                        />
                      </Descriptions.Item>
                      <Descriptions.Item label="运行图调整">{plan.timetableAdjustment}</Descriptions.Item>
                    </Descriptions>
                  </Card>
                </Col>
              );
            })}
          </Row>
        )}
      </Card>

      <Modal
        title="模拟故障事件"
        open={modalOpen}
        onOk={handleCreate}
        onCancel={() => { setModalOpen(false); form.resetFields(); }}
        okText="创建"
        cancelText="取消"
        width={600}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="type" label="故障类型" rules={[{ required: true, message: '请选择故障类型' }]}>
            <Select placeholder="请选择故障类型">
              <Select.Option value="interlocking">联锁</Select.Option>
              <Select.Option value="platform_door">屏蔽门</Select.Option>
              <Select.Option value="signal">信号</Select.Option>
              <Select.Option value="power">供电</Select.Option>
              <Select.Option value="track">轨道</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="stationId" label="车站" rules={[{ required: true, message: '请选择车站' }]}>
            <Select placeholder="请选择车站" showSearch optionFilterProp="children">
              {store.stations.map(s => (
                <Select.Option key={s.id} value={s.id}>{s.name}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="severity" label="严重程度" rules={[{ required: true, message: '请选择严重程度' }]}>
            <Select placeholder="请选择严重程度">
              <Select.Option value="critical">紧急</Select.Option>
              <Select.Option value="major">重大</Select.Option>
              <Select.Option value="minor">一般</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="description" label="故障描述" rules={[{ required: true, message: '请输入故障描述' }]}>
            <Input.TextArea rows={3} placeholder="请输入故障描述" />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
};

export default FaultLinkage;
