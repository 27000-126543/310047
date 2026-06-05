import React, { useState } from 'react';
import {
  Card, Table, Button, Modal, Form, Select, Input, Tag, Space,
  Steps, Descriptions, Badge, Row, Col, Statistic, message,
  Result, Divider,
} from 'antd';
import {
  CheckCircleOutlined, CloseCircleOutlined, ClockCircleOutlined,
  SendOutlined, ExclamationCircleOutlined, ForwardOutlined, PlusCircleOutlined,
} from '@ant-design/icons';
import { useAppStore } from '../../store/useAppStore';
import type { DispatchCommand } from '../../types';

const typeLabels: Record<DispatchCommand['type'], string> = {
  hold: '扣车', skip: '跳停', add: '加开', delay: '延误', reroute: '交路变更',
};

const typeColors: Record<DispatchCommand['type'], string> = {
  hold: 'red', skip: 'orange', add: 'green', delay: 'blue', reroute: 'purple',
};

const statusBadge: Record<DispatchCommand['approvalStatus'], { status: 'processing' | 'success' | 'error'; text: string }> = {
  pending: { status: 'processing', text: '待审批' },
  approved: { status: 'success', text: '已审批' },
  rejected: { status: 'error', text: '已驳回' },
};

const Dispatch: React.FC = () => {
  const store = useAppStore();
  const [activeTab, setActiveTab] = useState<'command' | 'approval'>('command');
  const [modalOpen, setModalOpen] = useState(false);
  const [detailCmd, setDetailCmd] = useState<DispatchCommand | null>(null);
  const [form] = Form.useForm();

  const commands = store.dispatchCommands;
  const pendingCount = commands.filter(c => c.approvalStatus === 'pending').length;
  const approvedCount = commands.filter(c => c.approvalStatus === 'approved').length;
  const rejectedCount = commands.filter(c => c.approvalStatus === 'rejected').length;
  const pendingCommands = commands.filter(c => c.approvalStatus === 'pending');

  const getStationName = (id: string) => store.stations.find(s => s.id === id)?.name ?? id;
  const getLineName = (id: string) => store.lines.find(l => l.id === id)?.name ?? id;

  const handleCreate = () => {
    form.validateFields().then(values => {
      const cmd: DispatchCommand = {
        id: `dc-${Date.now()}`,
        type: values.type,
        trainNo: values.trainNo,
        stationId: values.stationId,
        lineId: values.lineId,
        reason: values.reason,
        issuer: '行调李明',
        issuerRole: 'dispatcher',
        approvalStatus: 'pending',
        approver: '',
        createdAt: new Date().toLocaleString(),
      };
      store.addDispatchCommand(cmd);
      message.success('调度命令已下发，等待审批');
      setModalOpen(false);
      form.resetFields();
    });
  };

  const handleApprove = (id: string) => {
    store.approveDispatchCommand(id, '值班主任王刚');
    message.success('命令已批准');
  };

  const handleReject = (id: string) => {
    store.rejectDispatchCommand(id, '值班主任王刚');
    message.error('命令已驳回');
  };

  const columns = [
    {
      title: '命令类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: DispatchCommand['type']) => (
        <Tag color={typeColors[type]}>{typeLabels[type]}</Tag>
      ),
    },
    { title: '车次号', dataIndex: 'trainNo', key: 'trainNo' },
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
    { title: '原因', dataIndex: 'reason', key: 'reason', ellipsis: true },
    { title: '下达人', dataIndex: 'issuer', key: 'issuer' },
    {
      title: '审批状态',
      dataIndex: 'approvalStatus',
      key: 'approvalStatus',
      render: (status: DispatchCommand['approvalStatus']) => (
        <Badge status={statusBadge[status].status} text={statusBadge[status].text} />
      ),
    },
    { title: '审批人', dataIndex: 'approver', key: 'approver' },
    { title: '下发时间', dataIndex: 'createdAt', key: 'createdAt' },
    {
      title: '操作',
      key: 'action',
      render: (_: unknown, record: DispatchCommand) => (
        <Button type="link" size="small" onClick={() => setDetailCmd(record)}>
          查看详情
        </Button>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={8}>
          <Card>
            <Statistic
              title="待审批命令"
              value={pendingCount}
              valueStyle={{ color: '#fa8c16' }}
              prefix={<ClockCircleOutlined />}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic
              title="已审批命令"
              value={approvedCount}
              valueStyle={{ color: '#52c41a' }}
              prefix={<CheckCircleOutlined />}
            />
          </Card>
        </Col>
        <Col span={8}>
          <Card>
            <Statistic
              title="已驳回命令"
              value={rejectedCount}
              valueStyle={{ color: '#f5222d' }}
              prefix={<CloseCircleOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Card>
        <div style={{ marginBottom: 16, display: 'flex', gap: 8 }}>
          <Button
            type={activeTab === 'command' ? 'primary' : 'default'}
            onClick={() => setActiveTab('command')}
            icon={<SendOutlined />}
          >
            调度命令
          </Button>
          <Button
            type={activeTab === 'approval' ? 'primary' : 'default'}
            onClick={() => setActiveTab('approval')}
            icon={<ExclamationCircleOutlined />}
          >
            审批中心
          </Button>
        </div>

        {activeTab === 'command' && (
          <>
            <div style={{ marginBottom: 16 }}>
              <Button
                type="primary"
                icon={<PlusCircleOutlined />}
                onClick={() => setModalOpen(true)}
              >
                下发调度命令
              </Button>
            </div>
            <Table
              rowKey="id"
              columns={columns}
              dataSource={commands}
              pagination={{ pageSize: 10 }}
            />
          </>
        )}

        {activeTab === 'approval' && (
          <>
            {pendingCommands.length === 0 ? (
              <Result
                status="success"
                title="暂无待审批命令"
                subTitle="所有调度命令均已处理完毕"
              />
            ) : (
              <Row gutter={[16, 16]}>
                {pendingCommands.map(cmd => (
                  <Col span={12} key={cmd.id}>
                    <Card
                      title={
                        <Space>
                          <Tag color={typeColors[cmd.type]}>{typeLabels[cmd.type]}</Tag>
                          <span>车次 {cmd.trainNo}</span>
                          <Badge status="processing" text="待审批" />
                        </Space>
                      }
                      extra={
                        <Space>
                          <Button
                            type="primary"
                            icon={<CheckCircleOutlined />}
                            onClick={() => handleApprove(cmd.id)}
                            style={{ background: '#52c41a', borderColor: '#52c41a' }}
                          >
                            批准
                          </Button>
                          <Button
                            danger
                            icon={<CloseCircleOutlined />}
                            onClick={() => handleReject(cmd.id)}
                          >
                            驳回
                          </Button>
                        </Space>
                      }
                    >
                      <Descriptions column={2} size="small">
                        <Descriptions.Item label="车次号">{cmd.trainNo}</Descriptions.Item>
                        <Descriptions.Item label="命令类型">{typeLabels[cmd.type]}</Descriptions.Item>
                        <Descriptions.Item label="车站">{getStationName(cmd.stationId)}</Descriptions.Item>
                        <Descriptions.Item label="线路">{getLineName(cmd.lineId)}</Descriptions.Item>
                        <Descriptions.Item label="下达人">{cmd.issuer}</Descriptions.Item>
                        <Descriptions.Item label="下发时间">{cmd.createdAt}</Descriptions.Item>
                        <Descriptions.Item label="原因" span={2}>{cmd.reason}</Descriptions.Item>
                      </Descriptions>
                      <Divider style={{ margin: '12px 0' }} />
                      <Steps
                        size="small"
                        current={1}
                        items={[
                          { title: '下发命令', icon: <SendOutlined /> },
                          { title: '值班主任审批', icon: <ExclamationCircleOutlined /> },
                          { title: '执行', icon: <ForwardOutlined /> },
                        ]}
                      />
                    </Card>
                  </Col>
                ))}
              </Row>
            )}
          </>
        )}
      </Card>

      <Modal
        title="下发调度命令"
        open={modalOpen}
        onOk={handleCreate}
        onCancel={() => { setModalOpen(false); form.resetFields(); }}
        okText="下发"
        cancelText="取消"
        width={600}
      >
        <Form form={form} layout="vertical">
          <Form.Item name="type" label="命令类型" rules={[{ required: true, message: '请选择命令类型' }]}>
            <Select placeholder="请选择命令类型">
              <Select.Option value="hold">扣车</Select.Option>
              <Select.Option value="skip">跳停</Select.Option>
              <Select.Option value="add">加开</Select.Option>
              <Select.Option value="delay">延误</Select.Option>
              <Select.Option value="reroute">交路变更</Select.Option>
            </Select>
          </Form.Item>
          <Form.Item name="trainNo" label="车次号" rules={[{ required: true, message: '请输入车次号' }]}>
            <Input placeholder="请输入车次号" />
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
          <Form.Item name="reason" label="原因" rules={[{ required: true, message: '请输入原因' }]}>
            <Input.TextArea rows={3} placeholder="请输入下发原因" />
          </Form.Item>
        </Form>
      </Modal>

      <Modal
        title="命令详情"
        open={!!detailCmd}
        onCancel={() => setDetailCmd(null)}
        footer={null}
        width={700}
      >
        {detailCmd && (
          <>
            <Descriptions bordered column={2} size="small">
              <Descriptions.Item label="命令类型">
                <Tag color={typeColors[detailCmd.type]}>{typeLabels[detailCmd.type]}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="车次号">{detailCmd.trainNo}</Descriptions.Item>
              <Descriptions.Item label="车站">{getStationName(detailCmd.stationId)}</Descriptions.Item>
              <Descriptions.Item label="线路">{getLineName(detailCmd.lineId)}</Descriptions.Item>
              <Descriptions.Item label="下达人">{detailCmd.issuer}</Descriptions.Item>
              <Descriptions.Item label="审批状态">
                <Badge
                  status={statusBadge[detailCmd.approvalStatus].status}
                  text={statusBadge[detailCmd.approvalStatus].text}
                />
              </Descriptions.Item>
              <Descriptions.Item label="审批人">{detailCmd.approver || '-'}</Descriptions.Item>
              <Descriptions.Item label="下发时间">{detailCmd.createdAt}</Descriptions.Item>
              <Descriptions.Item label="审批时间">{detailCmd.approvedAt || '-'}</Descriptions.Item>
              <Descriptions.Item label="原因" span={2}>{detailCmd.reason}</Descriptions.Item>
            </Descriptions>
            <Divider />
            <Steps
              current={
                detailCmd.approvalStatus === 'pending' ? 0
                  : detailCmd.approvalStatus === 'approved' ? 2
                    : 1
              }
              status={
                detailCmd.approvalStatus === 'rejected' ? 'error' : 'process'
              }
              items={[
                { title: '下发命令', icon: <SendOutlined /> },
                {
                  title: detailCmd.approvalStatus === 'rejected' ? '审批驳回' : '值班主任审批',
                  icon: detailCmd.approvalStatus === 'rejected'
                    ? <CloseCircleOutlined />
                    : <ExclamationCircleOutlined />,
                },
                { title: '执行', icon: <ForwardOutlined /> },
              ]}
            />
          </>
        )}
      </Modal>
    </div>
  );
};

export default Dispatch;
