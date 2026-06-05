import React, { useState } from 'react';
import {
  Card, Select, Button, Table, Tag, Space, Modal, Descriptions,
  DatePicker, message, Row, Col, Statistic, Alert, Tabs, Tooltip,
} from 'antd';
import {
  CheckCircleOutlined, ClockCircleOutlined, SendOutlined,
  ThunderboltOutlined, CalendarOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useAppStore } from '../../store/useAppStore';
import type { DailyTimetable, TimetableEntry } from '../../types';

function parseTimeToMinutes(timeStr: string): number {
  const [h, m] = timeStr.split(':').map(Number);
  return h * 60 + m;
}

function formatMinutesToTime(totalMinutes: number): string {
  const hours = Math.floor(totalMinutes / 60);
  const minutes = Math.floor(totalMinutes % 60);
  return `${String(hours).padStart(2, '0')}:${String(minutes).padStart(2, '0')}`;
}

function generateTimetableEntries(
  lineId: string,
  lineNo: string,
  lineStations: { id: string; name: string; order: number }[],
): TimetableEntry[] {
  const entries: TimetableEntry[] = [];
  const startHour = 5;
  const endHour = 23;
  const runTime = 2.5;
  const dwellTime = 0.75;
  const turnaroundTime = 5;
  const stationCount = lineStations.length;
  const oneWayTripTime = (stationCount - 1) * (runTime + dwellTime);

  let upTime = startHour * 60;
  let upIdx = 0;

  while (upTime + oneWayTripTime < endHour * 60) {
    const isPeak =
      (upTime >= 7 * 60 && upTime <= 9 * 60) ||
      (upTime >= 17 * 60 && upTime <= 19 * 60);
    const headway = isPeak ? 3 + Math.random() * 1 : 5 + Math.random() * 3;

    const trainNo = `${lineNo}U${String(upIdx + 1).padStart(2, '0')}`;
    let t = upTime;

    for (let i = 0; i < stationCount; i++) {
      const arrival = formatMinutesToTime(t);
      t += dwellTime;
      const departure = formatMinutesToTime(t);
      t += i < stationCount - 1 ? runTime : 0;

      entries.push({
        id: `TE_${lineId}_U${upIdx}_${i}`,
        trainNo,
        lineId,
        direction: 'up',
        stationId: lineStations[i].id,
        arrivalTime: arrival,
        departureTime: departure,
        isOrigin: i === 0,
        isTerminal: i === stationCount - 1,
      });
    }

    upTime += headway;
    upIdx++;
  }

  let downTime = startHour * 60 + oneWayTripTime + turnaroundTime;
  let downIdx = 0;

  while (downTime + oneWayTripTime < endHour * 60) {
    const isPeak =
      (downTime >= 7 * 60 && downTime <= 9 * 60) ||
      (downTime >= 17 * 60 && downTime <= 19 * 60);
    const headway = isPeak ? 3 + Math.random() * 1 : 5 + Math.random() * 3;

    const trainNo = `${lineNo}D${String(downIdx + 1).padStart(2, '0')}`;
    let t = downTime;

    for (let i = stationCount - 1; i >= 0; i--) {
      const arrival = formatMinutesToTime(t);
      t += dwellTime;
      const departure = formatMinutesToTime(t);
      t += i > 0 ? runTime : 0;

      entries.push({
        id: `TE_${lineId}_D${downIdx}_${stationCount - 1 - i}`,
        trainNo,
        lineId,
        direction: 'down',
        stationId: lineStations[i].id,
        arrivalTime: arrival,
        departureTime: departure,
        isOrigin: i === stationCount - 1,
        isTerminal: i === 0,
      });
    }

    downTime += headway;
    downIdx++;
  }

  return entries;
}

const Timetable: React.FC = () => {
  const { lines, stations, timetables, confirmTimetable } = useAppStore();

  const [selectedLineId, setSelectedLineId] = useState<string>(lines[0]?.id || '');
  const [selectedDate, setSelectedDate] = useState(dayjs());
  const [activeTab, setActiveTab] = useState('graph');
  const [selectedTrainNo, setSelectedTrainNo] = useState<string>('');

  const lineStations = stations
    .filter(s => s.lineId === selectedLineId)
    .sort((a, b) => a.order - b.order);

  const selectedLine = lines.find(l => l.id === selectedLineId);

  const currentDateStr = selectedDate.format('YYYY-MM-DD');

  const currentTimetable = timetables.find(
    t => t.lineId === selectedLineId && t.date === currentDateStr,
  );

  const allTrainNos = currentTimetable
    ? [...new Set(currentTimetable.entries.map(e => e.trainNo))].sort()
    : [];

  const trainEntries = currentTimetable
    ? currentTimetable.entries.filter(e => e.trainNo === selectedTrainNo)
    : [];

  const uniqueTrainCount = currentTimetable
    ? new Set(currentTimetable.entries.map(e => e.trainNo)).size
    : 0;

  const operationHours = (() => {
    if (!currentTimetable || currentTimetable.entries.length === 0) return 0;
    const allTimes = currentTimetable.entries.map(e => parseTimeToMinutes(e.departureTime));
    const firstTime = Math.min(...allTimes);
    const lastTime = Math.max(
      ...currentTimetable.entries.map(e => parseTimeToMinutes(e.arrivalTime)),
    );
    return ((lastTime - firstTime) / 60).toFixed(1);
  })();

  const minHeadway = (() => {
    if (!currentTimetable) return 0;
    const upEntries = currentTimetable.entries.filter(
      e => e.direction === 'up' && e.isOrigin,
    );
    if (upEntries.length < 2) return 0;
    const times = upEntries
      .map(e => parseTimeToMinutes(e.departureTime))
      .sort((a, b) => a - b);
    let min = Infinity;
    for (let i = 1; i < times.length; i++) {
      const diff = times[i] - times[i - 1];
      if (diff < min) min = diff;
    }
    return min === Infinity ? 0 : min;
  })();

  const handleAutoGenerate = () => {
    if (!selectedLine) return;
    Modal.confirm({
      title: '确认自动生成运行图',
      content: `将为${selectedLine.name}生成${currentDateStr}的运行图，是否继续？`,
      onOk: () => {
        const newEntries = generateTimetableEntries(
          selectedLineId,
          selectedLine.lineNo,
          lineStations,
        );
        const newTimetable: DailyTimetable = {
          id: `DT_${selectedLineId}_${currentDateStr}`,
          date: currentDateStr,
          lineId: selectedLineId,
          entries: newEntries,
          status: 'draft',
        };
        useAppStore.setState(s => ({
          timetables: [
            ...s.timetables.filter(
              t => !(t.lineId === selectedLineId && t.date === currentDateStr),
            ),
            newTimetable,
          ],
        }));
        setSelectedTrainNo('');
        message.success('运行图生成成功');
      },
    });
  };

  const handleConfirm = () => {
    if (!currentTimetable) return;
    confirmTimetable(currentTimetable.id);
    message.success('运行图已确认');
  };

  const handlePush = () => {
    Modal.confirm({
      title: '确认推送运行图至终端',
      content: '运行图将推送至所有车站及列车终端，是否继续？',
      onOk: () => {
        message.success('运行图已成功推送至终端');
      },
    });
  };

  const trainGraphSvg = (() => {
    if (!currentTimetable || currentTimetable.entries.length === 0 || lineStations.length === 0) {
      return (
        <div style={{ textAlign: 'center', padding: 40, color: '#999' }}>
          暂无运行图数据，请先自动生成运行图
        </div>
      );
    }

    const leftMargin = 90;
    const topMargin = 40;
    const rightMargin = 30;
    const bottomMargin = 30;
    const hourWidth = 100;
    const stationSpacing = 36;
    const startHour = 5;
    const endHour = 23;
    const hours = endHour - startHour;
    const chartWidth = hours * hourWidth;
    const chartHeight = (lineStations.length - 1) * stationSpacing;
    const svgWidth = leftMargin + chartWidth + rightMargin;
    const svgHeight = topMargin + chartHeight + bottomMargin;

    const timeToX = (timeStr: string) => {
      const minutes = parseTimeToMinutes(timeStr);
      return leftMargin + ((minutes - startHour * 60) / (hours * 60)) * chartWidth;
    };

    const stationToY = (stationId: string) => {
      const idx = lineStations.findIndex(s => s.id === stationId);
      return topMargin + idx * stationSpacing;
    };

    const trainGroups: Record<string, TimetableEntry[]> = {};
    currentTimetable.entries.forEach(e => {
      if (!trainGroups[e.trainNo]) trainGroups[e.trainNo] = [];
      trainGroups[e.trainNo].push(e);
    });

    Object.values(trainGroups).forEach(group => {
      group.sort((a, b) => {
        const idxA = lineStations.findIndex(s => s.id === a.stationId);
        const idxB = lineStations.findIndex(s => s.id === b.stationId);
        return a.direction === 'up' ? idxA - idxB : idxB - idxA;
      });
    });

    const trainPaths = Object.entries(trainGroups).map(([trainNo, groupEntries]) => {
      const points: string[] = [];
      groupEntries.forEach(e => {
        const ax = timeToX(e.arrivalTime);
        const dx = timeToX(e.departureTime);
        const y = stationToY(e.stationId);
        points.push(`${ax},${y}`);
        points.push(`${dx},${y}`);
      });
      return {
        trainNo,
        points: points.join(' '),
        isUp: groupEntries[0].direction === 'up',
      };
    });

    const lineColor = selectedLine?.color || '#1890ff';

    return (
      <div style={{ overflowX: 'auto', border: '1px solid #f0f0f0', borderRadius: 6 }}>
        <svg width={svgWidth} height={svgHeight} style={{ minWidth: svgWidth }}>
          <rect x={leftMargin} y={topMargin} width={chartWidth} height={chartHeight} fill="#fafafa" />
          {Array.from({ length: hours + 1 }, (_, i) => {
            const x = leftMargin + i * hourWidth;
            return (
              <g key={`h-${i}`}>
                <line x1={x} y1={topMargin} x2={x} y2={topMargin + chartHeight} stroke="#d9d9d9" strokeWidth={0.5} />
                <text x={x} y={topMargin - 12} textAnchor="middle" fontSize={11} fill="#666">
                  {String(startHour + i).padStart(2, '0')}:00
                </text>
              </g>
            );
          })}
          {Array.from({ length: hours }, (_, i) => {
            const x = leftMargin + (i + 0.5) * hourWidth;
            return (
              <line key={`hh-${i}`} x1={x} y1={topMargin} x2={x} y2={topMargin + chartHeight} stroke="#f0f0f0" strokeWidth={0.5} strokeDasharray="4,4" />
            );
          })}
          {lineStations.map((station, i) => {
            const y = topMargin + i * stationSpacing;
            return (
              <g key={station.id}>
                <line x1={leftMargin} y1={y} x2={leftMargin + chartWidth} y2={y} stroke="#d9d9d9" strokeWidth={0.5} />
                <text x={leftMargin - 8} y={y + 4} textAnchor="end" fontSize={11} fill="#333">
                  {station.name}
                </text>
              </g>
            );
          })}
          <rect x={leftMargin} y={topMargin} width={chartWidth} height={chartHeight} fill="none" stroke="#bbb" strokeWidth={1} />
          {trainPaths.map(({ trainNo, points, isUp }) => (
            <polyline
              key={trainNo}
              points={points}
              fill="none"
              stroke={lineColor}
              strokeWidth={1.5}
              strokeDasharray={isUp ? 'none' : '6,3'}
              opacity={0.75}
            >
              <title>{trainNo} ({isUp ? '上行' : '下行'})</title>
            </polyline>
          ))}
          <g transform={`translate(${leftMargin + chartWidth + 10}, ${topMargin})`}>
            <line x1="0" y1="0" x2="20" y2="0" stroke={lineColor} strokeWidth={2} />
            <text x="24" y="4" fontSize={10} fill="#666">上行</text>
            <line x1="0" y1="18" x2="20" y2="18" stroke={lineColor} strokeWidth={2} strokeDasharray="6,3" />
            <text x="24" y="22" fontSize={10} fill="#666">下行</text>
          </g>
        </svg>
      </div>
    );
  })();

  const detailColumns = [
    {
      title: '车站',
      dataIndex: 'stationId',
      key: 'station',
      render: (stationId: string) => {
        const st = stations.find(s => s.id === stationId);
        return st?.name || stationId;
      },
    },
    { title: '到达时间', dataIndex: 'arrivalTime', key: 'arrivalTime' },
    { title: '出发时间', dataIndex: 'departureTime', key: 'departureTime' },
    {
      title: '停站时间(s)',
      key: 'dwellSeconds',
      render: (_: unknown, record: TimetableEntry) => {
        const arr = parseTimeToMinutes(record.arrivalTime);
        const dep = parseTimeToMinutes(record.departureTime);
        return Math.round((dep - arr) * 60);
      },
    },
    {
      title: '是否始发站',
      dataIndex: 'isOrigin',
      key: 'isOrigin',
      render: (v: boolean) => v ? <Tag color="blue">是</Tag> : <Tag>否</Tag>,
    },
    {
      title: '是否终点站',
      dataIndex: 'isTerminal',
      key: 'isTerminal',
      render: (v: boolean) => v ? <Tag color="red">是</Tag> : <Tag>否</Tag>,
    },
  ];

  const turnaroundInfo = (() => {
    if (trainEntries.length === 0) return null;
    const terminalEntry = trainEntries.find(e => e.isTerminal);
    if (!terminalEntry) return null;
    const arr = parseTimeToMinutes(terminalEntry.arrivalTime);
    const dep = parseTimeToMinutes(terminalEntry.departureTime);
    const dwellMinutes = dep - arr;
    if (dwellMinutes > 2) {
      return { stationName: stations.find(s => s.id === terminalEntry.stationId)?.name, minutes: dwellMinutes };
    }
    return null;
  })();

  const statusTagMap: Record<string, { color: string; label: string }> = {
    draft: { color: 'default', label: '草稿' },
    confirmed: { color: 'blue', label: '已确认' },
    active: { color: 'green', label: '执行中' },
  };

  return (
    <Card>
      <Row gutter={16} align="middle" style={{ marginBottom: 16 }}>
        <Col>
          <Space>
            <CalendarOutlined />
            <span>线路：</span>
            <Select
              style={{ width: 180 }}
              value={selectedLineId || undefined}
              onChange={v => { setSelectedLineId(v); setSelectedTrainNo(''); }}
              options={lines.map(l => ({ label: l.name, value: l.id }))}
            />
          </Space>
        </Col>
        <Col>
          <Space>
            <CalendarOutlined />
            <span>日期：</span>
            <DatePicker
              value={selectedDate}
              onChange={v => { if (v) setSelectedDate(v); setSelectedTrainNo(''); }}
            />
          </Space>
        </Col>
        <Col>
          <Space>
            {currentTimetable && (
              <Tag color={statusTagMap[currentTimetable.status]?.color || 'default'}>
                {statusTagMap[currentTimetable.status]?.label || currentTimetable.status}
              </Tag>
            )}
          </Space>
        </Col>
        <Col flex="auto" />
        <Col>
          <Space>
            <Button
              type="primary"
              icon={<ThunderboltOutlined />}
              onClick={handleAutoGenerate}
            >
              自动生成运行图
            </Button>
            <Button
              icon={<CheckCircleOutlined />}
              onClick={handleConfirm}
              disabled={!currentTimetable || currentTimetable.status !== 'draft'}
            >
              确认运行图
            </Button>
            <Tooltip title={currentTimetable?.status !== 'confirmed' ? '运行图需先确认' : ''}>
              <Button
                icon={<SendOutlined />}
                onClick={handlePush}
                disabled={!currentTimetable || currentTimetable.status !== 'confirmed'}
              >
                推送至终端
              </Button>
            </Tooltip>
          </Space>
        </Col>
      </Row>

      {currentTimetable && currentTimetable.entries.length > 0 && (
        <Row gutter={16} style={{ marginBottom: 16 }}>
          <Col span={6}>
            <Card size="small" bordered={false} style={{ background: '#f6ffed' }}>
              <Statistic
                title="上线列车数"
                value={uniqueTrainCount}
                prefix={<ThunderboltOutlined />}
                suffix="列"
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card size="small" bordered={false} style={{ background: '#e6f7ff' }}>
              <Statistic
                title="运营时长"
                value={operationHours}
                prefix={<ClockCircleOutlined />}
                suffix="h"
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card size="small" bordered={false} style={{ background: '#fff7e6' }}>
              <Statistic
                title="最小行车间隔"
                value={minHeadway}
                prefix={<ClockCircleOutlined />}
                precision={1}
                suffix="min"
              />
            </Card>
          </Col>
          <Col span={6}>
            <Card size="small" bordered={false} style={{ background: '#f9f0ff' }}>
              <Statistic
                title="折返时间"
                value={5}
                prefix={<ClockCircleOutlined />}
                suffix="min"
              />
            </Card>
          </Col>
        </Row>
      )}

      <Tabs
        activeKey={activeTab}
        onChange={setActiveTab}
        items={[
          {
            key: 'graph',
            label: '运行图视图',
            children: trainGraphSvg,
          },
          {
            key: 'detail',
            label: '时刻表详情',
            children: (
              <>
                <Row style={{ marginBottom: 16 }} align="middle">
                  <Col>
                    <Space>
                      <span>选择车次：</span>
                      <Select
                        style={{ width: 200 }}
                        placeholder="请选择车次"
                        value={selectedTrainNo || undefined}
                        onChange={setSelectedTrainNo}
                        showSearch
                        options={allTrainNos.map(no => ({ label: no, value: no }))}
                      />
                    </Space>
                  </Col>
                </Row>
                {selectedTrainNo && trainEntries.length > 0 && (
                  <>
                    {turnaroundInfo && (
                      <Alert
                        style={{ marginBottom: 12 }}
                        type="info"
                        showIcon
                        message={`${turnaroundInfo.stationName}站折返时间：${turnaroundInfo.minutes}分钟`}
                      />
                    )}
                    <Descriptions size="small" bordered style={{ marginBottom: 12 }}>
                      <Descriptions.Item label="车次号">{selectedTrainNo}</Descriptions.Item>
                      <Descriptions.Item label="运行方向">
                        <Tag color={trainEntries[0].direction === 'up' ? 'blue' : 'orange'}>
                          {trainEntries[0].direction === 'up' ? '上行' : '下行'}
                        </Tag>
                      </Descriptions.Item>
                      <Descriptions.Item label="起始站">
                        {stations.find(s => s.id === trainEntries.find(e => e.isOrigin)?.stationId)?.name || '-'}
                      </Descriptions.Item>
                      <Descriptions.Item label="终点站">
                        {stations.find(s => s.id === trainEntries.find(e => e.isTerminal)?.stationId)?.name || '-'}
                      </Descriptions.Item>
                    </Descriptions>
                    <Table
                      rowKey="id"
                      columns={detailColumns}
                      dataSource={trainEntries}
                      pagination={false}
                      size="small"
                    />
                  </>
                )}
                {!selectedTrainNo && (
                  <div style={{ textAlign: 'center', padding: 40, color: '#999' }}>
                    请选择车次查看时刻表详情
                  </div>
                )}
              </>
            ),
          },
        ]}
      />
    </Card>
  );
};

export default Timetable;
