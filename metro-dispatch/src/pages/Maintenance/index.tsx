import React, { useState } from 'react';
import {
  Card, Table, Button, Modal, Form, Select, Input, Tag, Space, Row, Col,
  Statistic, Badge, Descriptions, Tabs, message, Alert,
} from 'antd';
import {
  ToolOutlined, AlertOutlined, CheckCircleOutlined, ClockCircleOutlined,
  PlusOutlined, ThunderboltOutlined,
} from '@ant-design/icons';
import { useAppStore } from '../../store/useAppStore';
import type { WorkOrder, Technician } from '../../types';

const typeLabels: Record<WorkOrder['type'], string> = {
  signal: '信号', power: '供电', track: '轨道', platform_door: '屏蔽门',
  escalator: '电扶梯', ventilation: '通风空调', drainage: '排水',
};

const typeColors: Record<WorkOrder['type'], string> = {
  signal: 'blue', power: 'red', track: 'orange', platform_door: 'purple',
  escalator: 'cyan', ventilation: 'green', drainage: 'geekblue',
};

const urgencyLabels: Record<WorkOrder['urgency'], string> = {
  critical: '紧急', high: '高', medium: '中', low: '低',
};

const urgencyColors: Record<WorkOrder['urgency'], string> = {
  critical: 'red', high: 'orange', medium: 'blue', low: 'gray',
};

const statusLabels: Record<WorkOrder['status'], string> = {
  pending: '待处理', assigned: '已指派', in_progress: '进行中', completed: '已完成', closed: '已关闭',
};

const statusColors: Record<WorkOrder['status'], string> = {
  pending: 'orange', assigned: 'blue', in_progress: 'cyan', completed: 'green', closed: 'gray',
};

const sourceLabels: Record<WorkOrder['source'], string> = {
  monitor: '在线监测', schedule: '保养周期', manual: '人工上报',
};

const urgencyPriority: Record<WorkOrder['urgency'], number> = {
  critical: 4, high: 3, medium: 2, low: 1,
};

const skillMap: Record<WorkOrder['type'], string> = {
  signal: '信号', power: '供电', track: '轨道', platform_door: '屏蔽门',
  escalator: '电扶梯', ventilation: '通风空调', drainage: '排水',
};

const technicianStatusMap: Record<Technician['status'], { badge: 'success' | 'processing' | 'default'; text: string }> = {
  available: { badge: 'success', text: '空闲' },
  busy: { badge: 'processing', text: '忙碌' },
  off_duty: { badge: 'default', text: '休息' },
};

const Maintenance: React.FC = () => {
  const store = useAppStore();
  const [createOpen, setCreateOpen] = useState(false);
  const [detailOrder, setDetailOrder] = useState<WorkOrder | null>(null);
  const [assignModalOrder, setAssignModalOrder] = useState<WorkOrder | null>(null);
  const [selectedTechId, setSelectedTechId] = useState<string | undefined>(undefined);
  const [filterType, setFilterType] = useState<string | undefined>(undefined);
  const [filterUrgency, setFilterUrgency] = useState<string | undefined>(undefined);
  const [filterStatus, setFilterStatus] = useState<string | undefined>(undefined);
  const [form] = Form.useForm();

  const getStationName = (id: string) => store.stations.find(s => s.id === id)?.name ?? id;
  const getLineName = (id: string) => store.lines.find(l => l.id === id)?.name ?? id;

  const pendingCount = store.workOrders.filter(o => o.status === 'pending').length;
  const inProgressCount = store.workOrders.filter(o => o.status === 'in_progress').length;
  const completedCount = store.workOrders.filter(o => o.status === 'completed').length;
  const todayAlertCount = store.workOrders.filter(o => o.source === 'monitor').length;

  const filteredOrders = store.workOrders.filter(o => {
    if (filterType && o.type !== filterType) return false;
    if (filterUrgency && o.urgency !== filterUrgency) return false;
    if (filterStatus && o.status !== filterStatus) return false;
    return true;
  });

  const pendingOrders = store.workOrders.filter(o => o.status === 'pending');
  const availableTechnicians = store.technicians.filter(t => t.status === 'available');

  const handleCreate = () => {
    form.validateFields().then((values: any) => {
      const order: WorkOrder = {
        id: `wo-${Date.now()}`,
        type: values.type as WorkOrder['type'],
        stationId: values.stationId,
        lineId: values.lineId,
        title: values.title,
        description: values.description,
        urgency: values.urgency as WorkOrder['urgency'],
        status: 'pending',
        assigneeSkill: [skillMap[values.type as keyof typeof skillMap]],
        createdAt: new Date().toLocaleString(),
        dueDate: new Date(Date.now() + 24 * 60 * 60 * 1000).toLocaleString(),
        source: values.source as WorkOrder['source'],
      };
      store.addWorkOrder(order);
      message.success('工单已创建');
      setCreateOpen(false);
      form.resetFields();
    });
  };

  const handleAutoAssign = () => {
    const sorted = [...pendingOrders].sort((a, b) => urgencyPriority[b.urgency] - urgencyPriority[a.urgency]);
    let assigned = 0;
    for (const order of sorted) {
      const requiredSkill = skillMap[order.type];
      const tech = store.technicians.find(t =>
        t.status === 'available' && t.skills.includes(requiredSkill)
      );
      if (tech) {
        store.assignWorkOrder(order.id, tech.id);
        assigned++;
      }
    }
    if (assigned > 0) {
      message.success(`已自动派单 ${assigned} 个工单`);
    } else {
      message.info('没有可匹配的空闲维修人员');
    }
  };

  const handleManualAssign = () => {
    if (!assignModalOrder || !selectedTechId) return;
    store.assignWorkOrder(assignModalOrder.id, selectedTechId);
    message.success('派单成功');
    setAssignModalOrder(null);
    setSelectedTechId(undefined);
  };

  const orderColumns = [
    { title: '工单编号', dataIndex: 'id', key: 'id', width: 140 },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 100,
      render: (type: WorkOrder['type']) => <Tag color={typeColors[type]}>{typeLabels[type]}</Tag>,
    },
    { title: '标题', dataIndex: 'title', key: 'title', ellipsis: true },
    {
      title: '车站',
      dataIndex: 'stationId',
      key: 'stationId',
      width: 120,
      render: (id: string) => getStationName(id),
    },
    {
      title: '紧急度',
      dataIndex: 'urgency',
      key: 'urgency',
      width: 90,
      render: (u: WorkOrder['urgency']) => <Tag color={urgencyColors[u]}>{urgencyLabels[u]}</Tag>,
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 90,
      render: (s: WorkOrder['status']) => <Tag color={statusColors[s]}>{statusLabels[s]}</Tag>,
    },
    { title: '负责人', dataIndex: 'assignee', key: 'assignee', width: 100, render: (v: string) => v || '-' },
    {
      title: '来源',
      dataIndex: 'source',
      key: 'source',
      width: 110,
      render: (s: WorkOrder['source']) => sourceLabels[s],
    },
    { title: '创建时间', dataIndex: 'createdAt', key: 'createdAt', width: 170 },
    {
      title: '操作',
      key: 'action',
      width: 140,
      render: (_: unknown, record: WorkOrder) => (
        <Space>
          <Button type="link" size="small" onClick={() => setDetailOrder(record)}>查看</Button>
          {record.status === 'pending' && (
            <Button type="link" size="small" onClick={() => { setAssignModalOrder(record); setSelectedTechId(undefined); }}>派单</Button>
          )}
        </Space>
      ),
    },
  ];

  const techColumns = [
    { title: '姓名', dataIndex: 'name', key: 'name', width: 100 },
    {
      title: '技能',
      dataIndex: 'skills',
      key: 'skills',
      render: (skills: string[]) => skills.map(s => <Tag key={s}>{s}</Tag>),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      width: 90,
      render: (s: Technician['status']) => (
        <Badge status={technicianStatusMap[s].badge} text={technicianStatusMap[s].text} />
      ),
    },
    {
      title: '当前工单',
      dataIndex: 'currentOrderId',
      key: 'currentOrderId',
      width: 140,
      render: (v: string) => v || '-',
    },
  ];

  const pendingOrderColumns = [
    { title: '工单编号', dataIndex: 'id', key: 'id', width: 140 },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      width: 100,
      render: (type: WorkOrder['type']) => <Tag color={typeColors[type]}>{typeLabels[type]}</Tag>,
    },
    { title: '标题', dataIndex: 'title', key: 'title', ellipsis: true },
    {
      title: '紧急度',
      dataIndex: 'urgency',
      key: 'urgency',
      width: 90,
      render: (u: WorkOrder['urgency']) => <Tag color={urgencyColors[u]}>{urgencyLabels[u]}</Tag>,
    },
    {
      title: '操作',
      key: 'action',
      width: 120,
      render: (_: unknown, record: WorkOrder) => (
        <Button
          type="link"
          size="small"
          onClick={() => { setAssignModalOrder(record); setSelectedTechId(undefined); }}
        >
          手动派单
        </Button>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="待处理工单"
              value={pendingCount}
              valueStyle={{ color: '#fa8c16' }}
              prefix={<ClockCircleOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="进行中工单"
              value={inProgressCount}
              valueStyle={{ color: '#1890ff' }}
              prefix={<ToolOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="已完成工单"
              value={completedCount}
              valueStyle={{ color: '#52c41a' }}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="今日告警工单"
              value={todayAlertCount}
              valueStyle={{ color: '#f5222d' }}
              prefix={<AlertOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Card>
        <Tabs
          defaultActiveKey="orders"
          items={[
            {
              key: 'orders',
              label: '维修工单',
              children: (
                <>
                  <Row gutter={8} style={{ marginBottom: 16 }}>
                    <Col>
                      <Select
                        allowClear
                        placeholder="类型筛选"
                        style={{ width: 130 }}
                        value={filterType}
                        onChange={setFilterType}
                      >
                        {Object.entries(typeLabels).map(([k, v]) => (
                          <Select.Option key={k} value={k}>{v}</Select.Option>
                        ))}
                      </Select>
                    </Col>
                    <Col>
                      <Select
                        allowClear
                        placeholder="紧急度"
                        style={{ width: 110 }}
                        value={filterUrgency}
                        onChange={setFilterUrgency}
                      >
                        {Object.entries(urgencyLabels).map(([k, v]) => (
                          <Select.Option key={k} value={k}>{v}</Select.Option>
                        ))}
                      </Select>
                    </Col>
                    <Col>
                      <Select
                        allowClear
                        placeholder="状态"
                        style={{ width: 110 }}
                        value={filterStatus}
                        onChange={setFilterStatus}
                      >
                        {Object.entries(statusLabels).map(([k, v]) => (
                          <Select.Option key={k} value={k}>{v}</Select.Option>
                        ))}
                      </Select>
                    </Col>
                    <Col>
                      <Button
                        type="primary"
                        icon={<PlusOutlined />}
                        onClick={() => setCreateOpen(true)}
                      >
                        创建工单
                      </Button>
                    </Col>
                  </Row>
                  <Table
                    rowKey="id"
                    columns={orderColumns}
                    dataSource={filteredOrders}
                    pagination={{ pageSize: 10 }}
                  />
                </>
              ),
            },
            {
              key: 'dispatch',
              label: '人员与派单',
              children: (
                <>
                  <div style={{ marginBottom: 16 }}>
                    <Button
                      type="primary"
                      icon={<ThunderboltOutlined />}
                      onClick={handleAutoAssign}
                      disabled={pendingOrders.length === 0 || availableTechnicians.length === 0}
                    >
                      自动派单
                    </Button>
                  </div>
                  <Row gutter={16}>
                    <Col span={12}>
                      <Card title="维修人员列表" size="small">
                        <Table
                          rowKey="id"
                          columns={techColumns}
                          dataSource={store.technicians}
                          pagination={false}
                          size="small"
                        />
                      </Card>
                    </Col>
                    <Col span={12}>
                      <Card title="待派单工单" size="small">
                        <Table
                          rowKey="id"
                          columns={pendingOrderColumns}
                          dataSource={pendingOrders}
                          pagination={false}
                          size="small"
                        />
                      </Card>
                    </Col>
                  </Row>
                </>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title="创建工单"
        open={createOpen}
        onOk={handleCreate}
        onCancel={() => { setCreateOpen(false); form.resetFields(); }}
        okText="创建"
        cancelText="取消"
        width={600}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="type" label="类型" rules={[{ required: true, message: '请选择类型' }]}>
            <Select placeholder="请选择类型">
              {Object.entries(typeLabels).map(([k, v]) => (
                <Select.Option key={k} value={k}>{v}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="stationId" label="车站" rules={[{ required: true, message: '请选择车站' }]}>
            <Select placeholder="请选择车站" showSearch optionFilterProp="children">
              {store.stations.map(s => (
                <Select.Option key={s.id} value={s.id}>{s.name}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="lineId" label="线路" rules={[{ required: true, message: '请选择线路' }]}>
            <Select placeholder="请选择线路">
              {store.lines.map(l => (
                <Select.Option key={l.id} value={l.id}>{l.name}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="title" label="标题" rules={[{ required: true, message: '请输入标题' }]}>
            <Input placeholder="请输入标题" />
          </Form.Item>
          <Form.Item name="description" label="描述">
            <Input.TextArea rows={3} placeholder="请输入描述" />
          </Form.Item>
          <Form.Item name="urgency" label="紧急度" rules={[{ required: true, message: '请选择紧急度' }]}>
            <Select placeholder="请选择紧急度">
              {Object.entries(urgencyLabels).map(([k, v]) => (
                <Select.Option key={k} value={k}>{v}</Select.Option>
              ))}
            </Select>
          </Form.Item>
          <Form.Item name="source" label="来源" rules={[{ required: true, message: '请选择来源' }]}>
            <Select placeholder="请选择来源">
              {Object.entries(sourceLabels).map(([k, v]) => (
                <Select.Option key={k} value={k}>{v}</Select.Option>
              ))}
            </Select>
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="工单详情"
        open={!!detailOrder}
        onCancel={() => setDetailOrder(null)}
        footer={null}
        width={700}
      >
        {detailOrder && (
          <Descriptions bordered column={2} size="small">
            <Descriptions.Item label="工单编号">{detailOrder.id}</Descriptions.Item>
            <Descriptions.Item label="类型">
              <Tag color={typeColors[detailOrder.type]}>{typeLabels[detailOrder.type]}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="车站">{getStationName(detailOrder.stationId)}</Descriptions.Item>
            <Descriptions.Item label="线路">{getLineName(detailOrder.lineId)}</Descriptions.Item>
            <Descriptions.Item label="紧急度">
              <Tag color={urgencyColors[detailOrder.urgency]}>{urgencyLabels[detailOrder.urgency]}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="状态">
              <Tag color={statusColors[detailOrder.status]}>{statusLabels[detailOrder.status]}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="负责人">{detailOrder.assignee || '-'}</Descriptions.Item>
            <Descriptions.Item label="来源">{sourceLabels[detailOrder.source]}</Descriptions.Item>
            <Descriptions.Item label="标题" span={2}>{detailOrder.title}</Descriptions.Item>
            <Descriptions.Item label="描述" span={2}>{detailOrder.description || '-'}</Descriptions.Item>
            <Descriptions.Item label="创建时间">{detailOrder.createdAt}</Descriptions.Item>
            <Descriptions.Item label="截止时间">{detailOrder.dueDate}</Descriptions.Item>
          </Descriptions>
        )}
      </Modal>

      <Modal
        title={`手动派单 - ${assignModalOrder?.id ?? ''}`}
        open={!!assignModalOrder}
        onOk={handleManualAssign}
        onCancel={() => { setAssignModalOrder(null); setSelectedTechId(undefined); }}
        okText="确认派单"
        cancelText="取消"
      >
        {assignModalOrder && (
          <div>
            <Alert
              style={{ marginBottom: 16 }}
              message={`工单: ${assignModalOrder.title}`}
              description={`类型: ${typeLabels[assignModalOrder.type]} | 紧急度: ${urgencyLabels[assignModalOrder.urgency]}`}
              type="info"
            />
            <Form layout="vertical">
              <Form.Item label="选择维修人员">
                <Select
                  placeholder="请选择维修人员"
                  value={selectedTechId}
                  onChange={setSelectedTechId}
                >
                  {availableTechnicians.map(t => (
                    <Select.Option key={t.id} value={t.id}>
                      {t.name} - {t.skills.join('、')}
                    </Select.Option>
                  ))}
                </Select>
              </Form.Item>
            </Form>
          </div>
        )}
      </Modal>
    </div>
  );
};

export default Maintenance;
