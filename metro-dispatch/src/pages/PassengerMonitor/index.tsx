import React, { useState, useEffect } from 'react';
import {
  Card, Table, Button, Tag, Space, Row, Col, Statistic,
  Select, Progress, Alert, message, Divider,
} from 'antd';
import {
  TeamOutlined, RiseOutlined, FallOutlined, WarningOutlined,
  ReloadOutlined, DashboardOutlined,
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import { useAppStore } from '../../store/useAppStore';
import type { PassengerFlow, PassengerFlowAlert } from '../../types';

const alertTypeLabels: Record<PassengerFlowAlert['type'], string> = {
  section_overload: '断面满载超限',
  station_crowding: '车站拥挤',
  flow_anomaly: '客流异常',
};

const congestionConfig: Record<PassengerFlow['congestionLevel'], { color: string; text: string }> = {
  low: { color: 'green', text: '畅通' },
  medium: { color: 'blue', text: '正常' },
  high: { color: 'orange', text: '拥挤' },
  critical: { color: 'red', text: '严重' },
};

const PassengerMonitor: React.FC = () => {
  const store = useAppStore();
  const [activeTab, setActiveTab] = useState<'flow' | 'loadRate'>('flow');
  const [selectedLineId, setSelectedLineId] = useState<string>(store.lines[0]?.id ?? '');

  const getStationName = (id: string) => store.stations.find(s => s.id === id)?.name ?? id;
  const getLineName = (id: string) => store.lines.find(l => l.id === id)?.name ?? id;

  const totalInbound = store.passengerFlows.reduce((sum, f) => sum + f.inboundCount, 0);
  const totalOutbound = store.passengerFlows.reduce((sum, f) => sum + f.outboundCount, 0);
  const avgLoadRate = store.passengerFlows.length > 0
    ? store.passengerFlows.reduce((sum, f) => sum + f.sectionLoadRate, 0) / store.passengerFlows.length
    : 0;
  const activeAlerts = store.flowAlerts.filter(a => a.status === 'active');

  const filteredFlows = store.passengerFlows.filter(f => f.lineId === selectedLineId);

  const columns = [
    {
      title: '车站名称',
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
      title: '进站人数',
      dataIndex: 'inboundCount',
      key: 'inboundCount',
    },
    {
      title: '出站人数',
      dataIndex: 'outboundCount',
      key: 'outboundCount',
    },
    {
      title: '断面满载率',
      dataIndex: 'sectionLoadRate',
      key: 'sectionLoadRate',
      render: (rate: number) => {
        const percent = Math.round(rate * 100);
        let color: 'success' | 'normal' | 'exception' = 'success';
        if (rate >= 0.85) color = 'exception';
        else if (rate >= 0.6) color = 'normal';
        return <Progress percent={percent} status={color} size="small" />;
      },
    },
    {
      title: '拥挤度',
      dataIndex: 'congestionLevel',
      key: 'congestionLevel',
      render: (level: PassengerFlow['congestionLevel']) => (
        <Tag color={congestionConfig[level].color}>{congestionConfig[level].text}</Tag>
      ),
    },
  ];

  const getChartOption = () => {
    const stationNames = filteredFlows.map(f => getStationName(f.stationId));
    const loadRates = filteredFlows.map(f => Math.round(f.sectionLoadRate * 100));
    const barColors = loadRates.map(r => {
      if (r >= 85) return '#f5222d';
      if (r >= 60) return '#fa8c16';
      return '#52c41a';
    });

    return {
      title: {
        text: `${getLineName(selectedLineId)}断面满载率`,
        left: 'center',
      },
      tooltip: {
        trigger: 'axis' as const,
        formatter: (params: Array<{ name: string; value: number }>) => {
          const p = params[0];
          return `${p.name}<br/>满载率: ${p.value}%`;
        },
      },
      grid: {
        left: '3%',
        right: '4%',
        bottom: '3%',
        containLabel: true,
      },
      xAxis: {
        type: 'category' as const,
        data: stationNames,
        axisLabel: {
          rotate: 30,
          interval: 0,
        },
      },
      yAxis: {
        type: 'value' as const,
        max: 100,
        axisLabel: {
          formatter: '{value}%',
        },
      },
      series: [
        {
          type: 'bar' as const,
          data: loadRates.map((value, index) => ({
            value,
            itemStyle: { color: barColors[index] },
          })),
          barMaxWidth: 40,
        },
      ],
      markLine: {
        silent: true,
        data: [
          {
            yAxis: 85,
            lineStyle: {
              color: '#f5222d',
              type: 'dashed' as const,
              width: 2,
            },
            label: {
              formatter: '预警线 85%',
              position: 'insideEndTop' as const,
            },
          },
        ],
      },
    };
  };

  useEffect(() => {
    const timer = setInterval(() => {
      store.refreshPassengerFlows();
    }, 30000);
    return () => clearInterval(timer);
  }, [store]);

  return (
    <div style={{ padding: 24 }}>
      <Row gutter={16} style={{ marginBottom: 24 }}>
        <Col span={6}>
          <Card>
            <Statistic
              title="总进站人数"
              value={totalInbound}
              prefix={<RiseOutlined />}
              valueStyle={{ color: '#1890ff' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="总出站人数"
              value={totalOutbound}
              prefix={<FallOutlined />}
              valueStyle={{ color: '#52c41a' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="平均断面满载率"
              value={(avgLoadRate * 100).toFixed(1)}
              suffix="%"
              prefix={<DashboardOutlined />}
              valueStyle={{ color: avgLoadRate > 0.85 ? '#f5222d' : avgLoadRate > 0.6 ? '#fa8c16' : '#52c41a' }}
            />
          </Card>
        </Col>
        <Col span={6}>
          <Card>
            <Statistic
              title="活跃预警数"
              value={activeAlerts.length}
              prefix={<WarningOutlined />}
              valueStyle={{ color: activeAlerts.length > 0 ? '#f5222d' : '#52c41a' }}
            />
          </Card>
        </Col>
      </Row>

      {activeAlerts.length > 0 && (
        <div style={{ marginBottom: 24 }}>
          {activeAlerts.map(alert => (
            <Alert
              key={alert.id}
              type="warning"
              showIcon
              icon={<WarningOutlined />}
              style={{ marginBottom: 8 }}
              message={
                <Space>
                  <Tag color="red">{alertTypeLabels[alert.type]}</Tag>
                  <span>{getStationName(alert.stationId)}</span>
                  <span>当前值: {alert.value}</span>
                  <span>阈值: {alert.threshold}</span>
                  <Divider type="vertical" />
                  <span>{alert.suggestion}</span>
                </Space>
              }
              action={
                <Space>
                  <Button size="small" type="primary" onClick={() => { store.acknowledgeAlert(alert.id); message.success('预警已确认'); }}>
                    确认
                  </Button>
                  <Button size="small" danger onClick={() => { store.resolveAlert(alert.id); message.success('预警已处置'); }}>
                    处置
                  </Button>
                </Space>
              }
            />
          ))}
        </div>
      )}

      <Card>
        <div style={{ marginBottom: 16, display: 'flex', gap: 8 }}>
          <Button
            type={activeTab === 'flow' ? 'primary' : 'default'}
            onClick={() => setActiveTab('flow')}
            icon={<TeamOutlined />}
          >
            客流数据
          </Button>
          <Button
            type={activeTab === 'loadRate' ? 'primary' : 'default'}
            onClick={() => setActiveTab('loadRate')}
            icon={<DashboardOutlined />}
          >
            断面满载率
          </Button>
        </div>

        <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
          <Space>
            <span>线路:</span>
            <Select
              value={selectedLineId}
              onChange={setSelectedLineId}
              style={{ width: 200 }}
            >
              {store.lines.map(l => (
                <Select.Option key={l.id} value={l.id}>{l.name}</Select.Option>
              ))}
            </Select>
          </Space>
          {activeTab === 'flow' && (
            <Button
              icon={<ReloadOutlined />}
              onClick={() => { store.refreshPassengerFlows(); message.success('数据已刷新'); }}
            >
              刷新数据
            </Button>
          )}
        </div>

        {activeTab === 'flow' && (
          <Table
            rowKey="stationId"
            columns={columns}
            dataSource={filteredFlows}
            pagination={{ pageSize: 10 }}
          />
        )}

        {activeTab === 'loadRate' && (
          <ReactECharts option={getChartOption()} style={{ height: 400 }} />
        )}
      </Card>
    </div>
  );
};

export default PassengerMonitor;
