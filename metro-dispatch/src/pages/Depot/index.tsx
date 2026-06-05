import React, { useState } from 'react';
import {
  Card, Table, Button, Modal, Select, Tag, Space,
  Row, Col, Statistic, Badge, Descriptions, Tabs, Tooltip, Progress,
  message, Timeline, Alert,
} from 'antd';
import {
  HomeOutlined, CarOutlined, ToolOutlined, ReloadOutlined,
  CalendarOutlined, SwapOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useAppStore } from '../../store/useAppStore';
import type { DepotTrack, MaintenancePlan } from '../../types';

const trackTypeColors: Record<DepotTrack['type'], string> = {
  parking: 'blue',
  maintenance: 'purple',
  wash: 'cyan',
  storage: 'default',
};

const trackTypeLabels: Record<DepotTrack['type'], string> = {
  parking: '停车线',
  maintenance: '检修线',
  wash: '洗车线',
  storage: '存车线',
};

const maintenanceTypeLabels: Record<MaintenancePlan['type'], string> = {
  daily_check: '日常检查',
  weekly_check: '周检',
  monthly_check: '月检',
  annual_overhaul: '年修',
  wheel_turning: '旋轮',
};

const maintenanceStatusColors: Record<MaintenancePlan['status'], string> = {
  planned: 'blue',
  in_progress: 'orange',
  completed: 'green',
};

const maintenanceStatusLabels: Record<MaintenancePlan['status'], string> = {
  planned: '已计划',
  in_progress: '进行中',
  completed: '已完成',
};

interface TimelineEntry {
  time: string;
  label: string;
  color: string;
  detail: string;
}

const Depot: React.FC = () => {
  const store = useAppStore();
  const [selectedDepot, setSelectedDepot] = useState<string>('D1');
  const [detailTrack, setDetailTrack] = useState<DepotTrack | null>(null);
  const [activeTab, setActiveTab] = useState<string>('tracks');
  const [timelineData, setTimelineData] = useState<TimelineEntry[]>([]);
  const [planGenerated, setPlanGenerated] = useState(false);

  const depotTracks = store.depotTracks.filter(t => t.depotId === selectedDepot);
  const availableCount = depotTracks.filter(t => t.status === 'available').length;
  const occupiedCount = depotTracks.filter(t => t.status === 'occupied').length;
  const maintenanceTracks = depotTracks.filter(t => t.type === 'maintenance');
  const maintenanceUtilization = maintenanceTracks.length > 0
    ? Math.round((maintenanceTracks.filter(t => t.status === 'occupied').length / maintenanceTracks.length) * 100)
    : 0;
  const todayPlans = store.maintenancePlans.filter(
    p => p.scheduledDate === dayjs().format('YYYY-MM-DD')
  );

  const getTrainNo = (trainId?: string) => {
    if (!trainId) return '-';
    return store.trains.find(t => t.id === trainId)?.trainNo ?? trainId;
  };

  const handleReleaseTrack = (track: DepotTrack) => {
    store.updateDepotTrack({ ...track, status: 'available', currentTrainId: undefined });
    message.success(`股道 ${track.trackNo} 已释放`);
    if (detailTrack?.id === track.id) {
      setDetailTrack({ ...track, status: 'available', currentTrainId: undefined });
    }
  };

  const handleGeneratePlan = () => {
    const entries: TimelineEntry[] = [];
    const sortedPlans = [...todayPlans].sort(
      (a, b) => a.scheduledDate.localeCompare(b.scheduledDate) || a.estimatedHours - b.estimatedHours
    );
    let currentTime = dayjs().hour(6).minute(0);

    sortedPlans.forEach((plan) => {
      const enterTime = currentTime.format('HH:mm');
      entries.push({
        time: enterTime,
        label: `${plan.trainNo} 进段`,
        color: 'blue',
        detail: `列车 ${plan.trainNo} 进入车辆段，前往 ${plan.bayId} 台位`,
      });

      currentTime = currentTime.add(30, 'minute');
      const workStartTime = currentTime.format('HH:mm');
      entries.push({
        time: workStartTime,
        label: `${plan.trainNo} 开始${maintenanceTypeLabels[plan.type]}`,
        color: 'orange',
        detail: `检修类型: ${maintenanceTypeLabels[plan.type]}，预计工时: ${plan.estimatedHours}h，台位: ${plan.bayId}`,
      });

      currentTime = currentTime.add(plan.estimatedHours, 'hour');
      const workEndTime = currentTime.format('HH:mm');
      entries.push({
        time: workEndTime,
        label: `${plan.trainNo} 检修完成`,
        color: 'green',
        detail: `${maintenanceTypeLabels[plan.type]}完成，准备出段`,
      });

      currentTime = currentTime.add(30, 'minute');
      const exitTime = currentTime.format('HH:mm');
      entries.push({
        time: exitTime,
        label: `${plan.trainNo} 出段`,
        color: 'blue',
        detail: `列车 ${plan.trainNo} 驶离车辆段，投入运营`,
      });

      currentTime = currentTime.add(15, 'minute');
    });

    setTimelineData(entries);
    setPlanGenerated(true);
    message.success('进出段计划已自动排定');
  };

  const trackColumns = [
    { title: '股道编号', dataIndex: 'trackNo', key: 'trackNo' },
    {
      title: '类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: DepotTrack['type']) => (
        <Tag color={trackTypeColors[type]}>{trackTypeLabels[type]}</Tag>
      ),
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: DepotTrack['status']) => (
        <Badge
          status={status === 'available' ? 'success' : 'error'}
          text={status === 'available' ? '空闲' : '占用'}
        />
      ),
    },
    {
      title: '占用列车',
      dataIndex: 'currentTrainId',
      key: 'currentTrainId',
      render: (trainId?: string) => getTrainNo(trainId),
    },
    {
      title: '操作',
      key: 'action',
      render: (_: unknown, record: DepotTrack) =>
        record.status === 'occupied' ? (
          <Button type="link" size="small" danger onClick={() => handleReleaseTrack(record)}>
            释放股道
          </Button>
        ) : (
          <span style={{ color: '#999' }}>-</span>
        ),
    },
  ];

  const planColumns = [
    { title: '车次号', dataIndex: 'trainNo', key: 'trainNo' },
    {
      title: '检修类型',
      dataIndex: 'type',
      key: 'type',
      render: (type: MaintenancePlan['type']) => maintenanceTypeLabels[type],
    },
    { title: '计划日期', dataIndex: 'scheduledDate', key: 'scheduledDate' },
    {
      title: '预计工时(h)',
      dataIndex: 'estimatedHours',
      key: 'estimatedHours',
    },
    {
      title: '状态',
      dataIndex: 'status',
      key: 'status',
      render: (status: MaintenancePlan['status']) => (
        <Tag color={maintenanceStatusColors[status]}>{maintenanceStatusLabels[status]}</Tag>
      ),
    },
    { title: '检修台位', dataIndex: 'bayId', key: 'bayId' },
  ];

  return (
    <div style={{ padding: 24 }}>
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="可用股道数"
              value={availableCount}
              valueStyle={{ color: '#52c41a' }}
              prefix={<HomeOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="占用股道数"
              value={occupiedCount}
              valueStyle={{ color: '#f5222d' }}
              prefix={<CarOutlined />}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="检修台位利用率"
              value={maintenanceUtilization}
              suffix="%"
              valueStyle={{ color: '#fa8c16' }}
              prefix={<ToolOutlined />}
            />
            <Progress percent={maintenanceUtilization} showInfo={false} strokeColor="#fa8c16" size="small" />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="今日检修计划数"
              value={todayPlans.length}
              valueStyle={{ color: '#1890ff' }}
              prefix={<CalendarOutlined />}
            />
          </Card>
        </Col>
      </Row>

      <Card>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={[
            {
              key: 'tracks',
              label: '股道管理',
              children: (
                <>
                  <div style={{ marginBottom: 16, display: 'flex', alignItems: 'center', gap: 12 }}>
                    <span>选择车辆段：</span>
                    <Select
                      value={selectedDepot}
                      onChange={setSelectedDepot}
                      style={{ width: 200 }}
                      options={[
                        { value: 'D1', label: 'D1 车辆段' },
                        { value: 'D2', label: 'D2 车辆段' },
                        { value: 'D3', label: 'D3 车辆段' },
                        { value: 'D4', label: 'D4 车辆段' },
                        { value: 'D5', label: 'D5 车辆段' },
                      ]}
                    />
                  </div>

                  <Row gutter={[12, 12]} style={{ marginBottom: 24 }}>
                    {depotTracks.map(track => (
                      <Col key={track.id} span={4}>
                        <Tooltip
                          title={
                            track.status === 'occupied'
                              ? `${track.trackNo} | ${trackTypeLabels[track.type]} | 列车: ${getTrainNo(track.currentTrainId)}`
                              : `${track.trackNo} | ${trackTypeLabels[track.type]} | 空闲`
                          }
                        >
                          <Card
                            size="small"
                            onClick={() => setDetailTrack(track)}
                            style={{
                              cursor: 'pointer',
                              borderColor: track.status === 'available' ? '#52c41a' : '#f5222d',
                              background: track.status === 'available' ? '#f6ffed' : '#fff2f0',
                              textAlign: 'center',
                            }}
                          >
                            <div style={{ fontWeight: 600, marginBottom: 4 }}>{track.trackNo}</div>
                            <Tag color={trackTypeColors[track.type]} style={{ fontSize: 11 }}>
                              {trackTypeLabels[track.type]}
                            </Tag>
                            {track.status === 'occupied' && track.currentTrainId && (
                              <div style={{ fontSize: 12, marginTop: 4, color: '#f5222d' }}>
                                {getTrainNo(track.currentTrainId)}
                              </div>
                            )}
                          </Card>
                        </Tooltip>
                      </Col>
                    ))}
                  </Row>

                  <Table
                    rowKey="id"
                    columns={trackColumns}
                    dataSource={depotTracks}
                    pagination={{ pageSize: 10 }}
                    size="small"
                  />
                </>
              ),
            },
            {
              key: 'maintenance',
              label: '检修与进出段计划',
              children: (
                <>
                  <div style={{ marginBottom: 16, display: 'flex', gap: 8 }}>
                    <Button
                      type="primary"
                      icon={<SwapOutlined />}
                      onClick={handleGeneratePlan}
                    >
                      自动排定进出段计划
                    </Button>
                    <Button icon={<ReloadOutlined />} onClick={() => { setPlanGenerated(false); setTimelineData([]); }}>
                      重置
                    </Button>
                  </div>

                  <Table
                    rowKey="id"
                    columns={planColumns}
                    dataSource={store.maintenancePlans}
                    pagination={{ pageSize: 10 }}
                    size="small"
                    style={{ marginBottom: 24 }}
                  />

                  {planGenerated && timelineData.length > 0 && (
                    <>
                      <Alert
                        message="进出段计划时间线"
                        description={`已为 ${todayPlans.length} 项检修计划自动排定进出段时间`}
                        type="info"
                        showIcon
                        style={{ marginBottom: 16 }}
                      />
                      <Card title="进出段时间线" size="small">
                        <Timeline
                          items={timelineData.map(entry => ({
                            color: entry.color,
                            children: (
                              <div>
                                <div style={{ fontWeight: 600 }}>
                                  <Tag color={entry.color}>{entry.time}</Tag>
                                  {entry.label}
                                </div>
                                <div style={{ color: '#666', fontSize: 13, marginTop: 2 }}>
                                  {entry.detail}
                                </div>
                              </div>
                            ),
                          }))}
                        />
                      </Card>
                    </>
                  )}

                  {planGenerated && timelineData.length === 0 && (
                    <Alert
                      message="今日无检修计划"
                      description="当前日期没有需要排定的检修计划"
                      type="warning"
                      showIcon
                    />
                  )}
                </>
              ),
            },
          ]}
        />
      </Card>

      <Modal
        title="股道详情"
        open={!!detailTrack}
        onCancel={() => setDetailTrack(null)}
        footer={
          detailTrack?.status === 'occupied' ? (
            <Space>
              <Button onClick={() => setDetailTrack(null)}>关闭</Button>
              <Button
                type="primary"
                danger
                onClick={() => {
                  if (detailTrack) handleReleaseTrack(detailTrack);
                  setDetailTrack(null);
                }}
              >
                释放股道
              </Button>
            </Space>
          ) : null
        }
        width={500}
      >
        {detailTrack && (
          <Descriptions bordered column={1} size="small">
            <Descriptions.Item label="股道编号">{detailTrack.trackNo}</Descriptions.Item>
            <Descriptions.Item label="类型">
              <Tag color={trackTypeColors[detailTrack.type]}>{trackTypeLabels[detailTrack.type]}</Tag>
            </Descriptions.Item>
            <Descriptions.Item label="状态">
              <Badge
                status={detailTrack.status === 'available' ? 'success' : 'error'}
                text={detailTrack.status === 'available' ? '空闲' : '占用'}
              />
            </Descriptions.Item>
            <Descriptions.Item label="占用列车">
              {detailTrack.currentTrainId ? getTrainNo(detailTrack.currentTrainId) : '-'}
            </Descriptions.Item>
            <Descriptions.Item label="容量">{detailTrack.capacity}</Descriptions.Item>
            <Descriptions.Item label="所属车辆段">{detailTrack.depotId}</Descriptions.Item>
          </Descriptions>
        )}
      </Modal>
    </div>
  );
};

export default Depot;
