import React, { useState } from 'react';
import {
  Card, Table, Button, Tag, Space, Row, Col, Statistic,
  Select, DatePicker, Tabs, message, Divider,
} from 'antd';
import {
  BarChartOutlined, DownloadOutlined, ThunderboltOutlined,
  FileExcelOutlined, LineChartOutlined,
} from '@ant-design/icons';
import ReactECharts from 'echarts-for-react';
import dayjs from 'dayjs';
import { useAppStore } from '../../store/useAppStore';
import { exportMonthlyReport, exportWorkOrders } from '../../utils/exportExcel';
import type { EnergySuggestion } from '../../types';

const Statistics: React.FC = () => {
  const store = useAppStore();
  const [selectedLineId, setSelectedLineId] = useState<string>('all');
  const [selectedMonth, setSelectedMonth] = useState<dayjs.Dayjs>(dayjs());
  const [activeTab, setActiveTab] = useState<string>('operation');

  const lineNameMap: Record<string, string> = {};
  store.lines.forEach(l => {
    lineNameMap[l.id] = l.name;
  });

  const lineColorMap: Record<string, string> = {};
  store.lines.forEach(l => {
    lineColorMap[l.id] = l.color;
  });

  const filteredStats = selectedLineId === 'all'
    ? store.stats
    : store.stats.filter(s => s.lineId === selectedLineId);

  const filteredSuggestions = selectedLineId === 'all'
    ? store.energySuggestions
    : store.energySuggestions.filter(s => s.lineId === selectedLineId);

  const handleExportReport = () => {
    exportMonthlyReport(filteredStats, lineNameMap);
    message.success('月度运营报告导出成功');
  };

  const passengerChartOption = {
    title: { text: '各线路客运量', left: 'center', textStyle: { fontSize: 14 } },
    tooltip: { trigger: 'axis' as const },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: {
      type: 'category' as const,
      data: filteredStats.map(s => lineNameMap[s.lineId] || s.lineId),
    },
    yAxis: {
      type: 'value' as const,
      axisLabel: { formatter: (val: number) => val >= 10000 ? `${(val / 10000).toFixed(0)}万` : `${val}` },
    },
    series: [{
      type: 'bar' as const,
      data: filteredStats.map(s => ({
        value: s.passengerVolume,
        itemStyle: { color: lineColorMap[s.lineId] },
      })),
      barMaxWidth: 50,
    }],
  };

  const onTimeRateChartOption = {
    title: { text: '各线路准点率', left: 'center', textStyle: { fontSize: 14 } },
    tooltip: {
      trigger: 'axis' as const,
      formatter: (params: Array<{ name: string; value: number }>) => {
        const p = params[0];
        return `${p.name}<br/>准点率: ${p.value}%`;
      },
    },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: {
      type: 'category' as const,
      data: filteredStats.map(s => lineNameMap[s.lineId] || s.lineId),
    },
    yAxis: {
      type: 'value' as const,
      min: 95,
      max: 100,
      axisLabel: { formatter: '{value}%' },
    },
    series: [{
      type: 'bar' as const,
      data: filteredStats.map(s => ({
        value: +(s.onTimeRate * 100).toFixed(1),
        itemStyle: { color: lineColorMap[s.lineId] },
      })),
      barMaxWidth: 50,
    }],
  };

  const tractionEnergyChartOption = {
    title: { text: '各线路牵引电耗', left: 'center', textStyle: { fontSize: 14 } },
    tooltip: { trigger: 'axis' as const },
    grid: { left: '3%', right: '4%', bottom: '3%', containLabel: true },
    xAxis: {
      type: 'category' as const,
      data: filteredStats.map(s => lineNameMap[s.lineId] || s.lineId),
    },
    yAxis: {
      type: 'value' as const,
      axisLabel: { formatter: '{value} kWh' },
    },
    series: [{
      type: 'line' as const,
      data: filteredStats.map(s => ({
        value: s.tractionEnergy,
        itemStyle: { color: lineColorMap[s.lineId] },
      })),
      smooth: true,
      symbolSize: 8,
      lineStyle: { width: 3 },
      areaStyle: { opacity: 0.15 },
    }],
  };

  const faultRatePieOption = {
    title: { text: '各线路设备故障率占比', left: 'center', textStyle: { fontSize: 14 } },
    tooltip: {
      trigger: 'item' as const,
      formatter: (params: { name: string; value: number; percent: number }) => {
        return `${params.name}<br/>故障率: ${(params.value * 100).toFixed(2)}%<br/>占比: ${params.percent}%`;
      },
    },
    legend: { bottom: 0 },
    series: [{
      type: 'pie' as const,
      radius: ['35%', '65%'],
      center: ['50%', '45%'],
      data: filteredStats.map(s => ({
        name: lineNameMap[s.lineId] || s.lineId,
        value: s.equipmentFaultRate,
        itemStyle: { color: lineColorMap[s.lineId] },
      })),
      label: {
        formatter: '{b}: {(params.value * 100).toFixed(2)}%',
      },
      emphasis: {
        itemStyle: {
          shadowBlur: 10,
          shadowOffsetX: 0,
          shadowColor: 'rgba(0, 0, 0, 0.5)',
        },
      },
    }],
  };

  const generateDailyTrendData = () => {
    const daysInMonth = selectedMonth.daysInMonth();
    const dates: string[] = [];
    for (let i = 1; i <= daysInMonth; i++) {
      dates.push(selectedMonth.date(i).format('YYYY-MM-DD'));
    }

    const linesToShow = selectedLineId === 'all'
      ? store.lines
      : store.lines.filter(l => l.id === selectedLineId);

    const series = linesToShow.map(line => {
      const stat = store.stats.find(s => s.lineId === line.id);
      if (!stat) return null;
      const dailyAvg = stat.tractionEnergy / daysInMonth;
      const data = dates.map((_, idx) => {
        const variation = (Math.random() - 0.5) * dailyAvg * 0.3;
        const weekendFactor = (idx % 7 === 5 || idx % 7 === 6) ? 0.7 : 1;
        return Math.round(dailyAvg * weekendFactor + variation);
      });
      return {
        name: lineNameMap[line.id] || line.id,
        type: 'line' as const,
        data,
        smooth: true,
        symbol: 'circle',
        symbolSize: 4,
        lineStyle: { color: lineColorMap[line.id], width: 2 },
        itemStyle: { color: lineColorMap[line.id] },
      };
    }).filter(Boolean);

    return {
      title: { text: '月度牵引电耗趋势', left: 'center', textStyle: { fontSize: 14 } },
      tooltip: { trigger: 'axis' as const },
      legend: { bottom: 0, data: linesToShow.map(l => lineNameMap[l.id] || l.id) },
      grid: { left: '3%', right: '4%', bottom: '12%', top: '12%', containLabel: true },
      xAxis: {
        type: 'category' as const,
        data: dates.map(d => dayjs(d).format('MM-DD')),
        axisLabel: { interval: 2 },
      },
      yAxis: {
        type: 'value' as const,
        axisLabel: { formatter: '{value}' },
      },
      series,
    };
  };

  const getEnergySummaryData = () => {
    const daysInMonth = selectedMonth.daysInMonth();
    return filteredStats.map(s => {
      const totalEnergy = s.tractionEnergy;
      const avgDaily = Math.round(totalEnergy / daysInMonth);
      const peakEnergy = Math.round(totalEnergy * 0.62);
      const offPeakEnergy = totalEnergy - peakEnergy;
      return {
        key: s.lineId,
        lineId: s.lineId,
        lineName: lineNameMap[s.lineId] || s.lineId,
        totalEnergy,
        avgDaily,
        peakEnergy,
        offPeakEnergy,
        peakRatio: `${(peakEnergy / totalEnergy * 100).toFixed(1)}% / ${(offPeakEnergy / totalEnergy * 100).toFixed(1)}%`,
      };
    });
  };

  const operationColumns = [
    {
      title: '线路',
      dataIndex: 'lineId',
      key: 'lineId',
      render: (id: string) => (
        <Space>
          <span style={{ display: 'inline-block', width: 10, height: 10, borderRadius: '50%', backgroundColor: lineColorMap[id] }} />
          {lineNameMap[id] || id}
        </Space>
      ),
    },
    { title: '日期', dataIndex: 'date', key: 'date' },
    {
      title: '客运量(人次)',
      dataIndex: 'passengerVolume',
      key: 'passengerVolume',
      render: (v: number) => v.toLocaleString(),
    },
    {
      title: '准点率(%)',
      dataIndex: 'onTimeRate',
      key: 'onTimeRate',
      render: (v: number) => {
        const percent = (v * 100).toFixed(1);
        const color = v >= 0.98 ? 'green' : v >= 0.95 ? 'orange' : 'red';
        return <Tag color={color}>{percent}%</Tag>;
      },
    },
    {
      title: '牵引电耗(kWh)',
      dataIndex: 'tractionEnergy',
      key: 'tractionEnergy',
      render: (v: number) => v.toLocaleString(),
    },
    {
      title: '设备故障率(%)',
      dataIndex: 'equipmentFaultRate',
      key: 'equipmentFaultRate',
      render: (v: number) => {
        const percent = (v * 100).toFixed(2);
        const color = v >= 0.005 ? 'red' : v >= 0.003 ? 'orange' : 'green';
        return <Tag color={color}>{percent}%</Tag>;
      },
    },
    {
      title: '列车走行公里(km)',
      dataIndex: 'trainKilometers',
      key: 'trainKilometers',
      render: (v: number) => v.toLocaleString(),
    },
  ];

  const energySummaryColumns = [
    {
      title: '线路',
      dataIndex: 'lineName',
      key: 'lineName',
    },
    {
      title: '月度总能耗(kWh)',
      dataIndex: 'totalEnergy',
      key: 'totalEnergy',
      render: (v: number) => v.toLocaleString(),
    },
    {
      title: '日均能耗(kWh)',
      dataIndex: 'avgDaily',
      key: 'avgDaily',
      render: (v: number) => v.toLocaleString(),
    },
    {
      title: '峰/谷比例',
      dataIndex: 'peakRatio',
      key: 'peakRatio',
    },
  ];

  const priorityConfig: Record<EnergySuggestion['priority'], { color: string; text: string }> = {
    high: { color: 'red', text: '高' },
    medium: { color: 'orange', text: '中' },
    low: { color: 'blue', text: '低' },
  };

  const tabItems = [
    {
      key: 'operation',
      label: (
        <Space>
          <BarChartOutlined />
          运营统计
        </Space>
      ),
      children: (
        <div>
          <Row gutter={[16, 16]}>
            <Col span={12}>
              <Card size="small">
                <ReactECharts option={passengerChartOption} style={{ height: 300 }} />
              </Card>
            </Col>
            <Col span={12}>
              <Card size="small">
                <ReactECharts option={onTimeRateChartOption} style={{ height: 300 }} />
              </Card>
            </Col>
            <Col span={12}>
              <Card size="small">
                <ReactECharts option={tractionEnergyChartOption} style={{ height: 300 }} />
              </Card>
            </Col>
            <Col span={12}>
              <Card size="small">
                <ReactECharts option={faultRatePieOption} style={{ height: 300 }} />
              </Card>
            </Col>
          </Row>
          <Card size="small" style={{ marginTop: 16 }} title="运营数据明细">
            <Table
              rowKey="lineId"
              columns={operationColumns}
              dataSource={filteredStats}
              pagination={false}
              size="small"
            />
          </Card>
        </div>
      ),
    },
    {
      key: 'energy',
      label: (
        <Space>
          <LineChartOutlined />
          能耗分析
        </Space>
      ),
      children: (
        <div>
          <Card size="small">
            <ReactECharts option={generateDailyTrendData()} style={{ height: 400 }} />
          </Card>
          <Card size="small" style={{ marginTop: 16 }} title="能耗汇总">
            <Table
              rowKey="key"
              columns={energySummaryColumns}
              dataSource={getEnergySummaryData()}
              pagination={false}
              size="small"
            />
          </Card>
        </div>
      ),
    },
    {
      key: 'suggestion',
      label: (
        <Space>
          <ThunderboltOutlined />
          节能建议
        </Space>
      ),
      children: (
        <div>
          <div style={{ marginBottom: 16, display: 'flex', justifyContent: 'flex-end' }}>
            <Button
              icon={<FileExcelOutlined />}
              onClick={() => {
                exportWorkOrders(filteredSuggestions.map(s => ({
                  id: s.id,
                  type: s.category,
                  stationId: '',
                  title: s.suggestion,
                  urgency: s.priority,
                  status: 'pending',
                  assignee: lineNameMap[s.lineId] || s.lineId,
                  createdAt: dayjs().format('YYYY-MM-DD'),
                  dueDate: dayjs().add(7, 'day').format('YYYY-MM-DD'),
                })));
                message.success('节能报告导出成功');
              }}
            >
              导出节能报告
            </Button>
          </div>
          <Row gutter={[16, 16]}>
            {filteredSuggestions.map(suggestion => (
              <Col span={12} key={suggestion.id}>
                <Card size="small">
                  <Space style={{ marginBottom: 8 }}>
                    <Tag color={priorityConfig[suggestion.priority].color}>
                      {priorityConfig[suggestion.priority].text}优先级
                    </Tag>
                    <Tag>{suggestion.category}</Tag>
                    <Tag color={lineColorMap[suggestion.lineId]}>
                      {lineNameMap[suggestion.lineId] || suggestion.lineId}
                    </Tag>
                  </Space>
                  <p style={{ margin: '8px 0', lineHeight: 1.6 }}>{suggestion.suggestion}</p>
                  <Divider style={{ margin: '8px 0' }} />
                  <Statistic
                    title="预计节省(kWh)"
                    value={suggestion.estimatedSaving}
                    valueStyle={{ color: '#52c41a', fontSize: 18 }}
                    prefix={<ThunderboltOutlined />}
                  />
                </Card>
              </Col>
            ))}
          </Row>
          {filteredSuggestions.length === 0 && (
            <Card>
              <div style={{ textAlign: 'center', padding: 40, color: '#999' }}>
                暂无节能建议
              </div>
            </Card>
          )}
        </div>
      ),
    },
  ];

  return (
    <div style={{ padding: 24 }}>
      <Card style={{ marginBottom: 16 }}>
        <Row gutter={16} align="middle">
          <Col>
            <Space>
              <span>线路:</span>
              <Select
                value={selectedLineId}
                onChange={setSelectedLineId}
                style={{ width: 160 }}
              >
                <Select.Option value="all">全部线路</Select.Option>
                {store.lines.map(l => (
                  <Select.Option key={l.id} value={l.id}>{l.name}</Select.Option>
                ))}
              </Select>
            </Space>
          </Col>
          <Col>
            <Space>
              <span>月份:</span>
              <DatePicker
                picker="month"
                value={selectedMonth}
                onChange={(date) => date && setSelectedMonth(date)}
                style={{ width: 160 }}
              />
            </Space>
          </Col>
          <Col flex="auto" />
          <Col>
            <Button
              type="primary"
              icon={<DownloadOutlined />}
              onClick={handleExportReport}
            >
              导出月度运营报告
            </Button>
          </Col>
        </Row>
      </Card>

      <Card>
        <Tabs
          activeKey={activeTab}
          onChange={setActiveTab}
          items={tabItems}
        />
      </Card>
    </div>
  );
};

export default Statistics;
