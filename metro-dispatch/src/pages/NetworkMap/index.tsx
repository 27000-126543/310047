import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  Card, Row, Col, Statistic, Tag, Button, Space, message, Table, Progress,
} from 'antd';
import {
  DashboardOutlined, CarOutlined, TeamOutlined, AlertOutlined,
  ReloadOutlined, ClockCircleOutlined, WarningOutlined,
} from '@ant-design/icons';
import { useAppStore } from '../../store/useAppStore';
import type { TrainPosition, StationCongestion } from '../../types';

const LINE_BAND_HEIGHT = 100;
const LINE_GAP = 20;
const SVG_WIDTH = 1200;
const SVG_PADDING_TOP = 60;
const SVG_PADDING_LEFT = 120;
const SVG_PADDING_RIGHT = 80;
const STATION_RADIUS = 8;
const TRANSFER_RADIUS = 13;
const TRAIN_WIDTH = 30;
const TRAIN_HEIGHT = 14;

const congestionColor = (level: number) => {
  if (level < 0.3) return '#52c41a';
  if (level < 0.6) return '#1890ff';
  if (level < 0.85) return '#faad14';
  return '#ff4d4f';
};

const congestionLabel = (level: number) => {
  if (level < 0.3) return '畅通';
  if (level < 0.6) return '正常';
  if (level < 0.85) return '拥挤';
  return '严重';
};

const statusTag = (status: TrainPosition['status']) => {
  const map: Record<TrainPosition['status'], { color: string; text: string }> = {
    running: { color: 'green', text: '运行中' },
    stopped: { color: 'blue', text: '停站' },
    delayed: { color: 'red', text: '延误' },
  };
  const c = map[status];
  return <Tag color={c.color}>{c.text}</Tag>;
};

const NetworkMap: React.FC = () => {
  const store = useAppStore();
  const [lastRefresh, setLastRefresh] = useState<string>(new Date().toLocaleTimeString());
  const [hoveredStation, setHoveredStation] = useState<string | null>(null);
  const intervalRef = useRef<ReturnType<typeof setInterval> | null>(null);

  const runningTrains = store.trains.filter(t => t.status === 'running').length;
  const activeFaults = store.faultEvents.filter(e => e.status === 'active').length;
  const activeAlerts = store.flowAlerts.filter(a => a.status === 'active').length;
  const transferCount = store.stations.filter(s => s.isTransfer).length;

  const getStationName = useCallback((id: string) => store.stations.find(s => s.id === id)?.name ?? id, [store.stations]);
  const getLineName = useCallback((id: string) => store.lines.find(l => l.id === id)?.name ?? id, [store.lines]);
  const getLineColor = useCallback((id: string) => store.lines.find(l => l.id === id)?.color ?? '#999', [store.lines]);

  const getCongestionForStation = useCallback((stationId: string): StationCongestion | undefined => {
    return store.stationCongestions.find(c => c.stationId === stationId);
  }, [store.stationCongestions]);

  const handleRefresh = useCallback(() => {
    store.refreshTrainPositions();
    store.refreshPassengerFlows();
    setLastRefresh(new Date().toLocaleTimeString());
    message.success('数据已刷新');
  }, [store]);

  useEffect(() => {
    intervalRef.current = setInterval(() => {
      store.refreshTrainPositions();
      store.refreshPassengerFlows();
      setLastRefresh(new Date().toLocaleTimeString());
    }, 10000);
    return () => {
      if (intervalRef.current) clearInterval(intervalRef.current);
    };
  }, [store]);

  const linesWithStations = store.lines.map(line => ({
    line,
    stations: store.stations.filter(s => s.lineId === line.id).sort((a, b) => a.order - b.order),
  }));

  const svgHeight = SVG_PADDING_TOP + linesWithStations.length * (LINE_BAND_HEIGHT + LINE_GAP) + 80;

  const getLineY = (index: number) => SVG_PADDING_TOP + index * (LINE_BAND_HEIGHT + LINE_GAP) + LINE_BAND_HEIGHT / 2;

  const lineUsableWidth = SVG_WIDTH - SVG_PADDING_LEFT - SVG_PADDING_RIGHT;

  const trainColumns = [
    {
      title: '车次号',
      dataIndex: 'trainNo',
      key: 'trainNo',
      width: 100,
    },
    {
      title: '线路',
      dataIndex: 'lineId',
      key: 'lineId',
      width: 80,
      render: (id: string) => (
        <Tag color={getLineColor(id)}>{getLineName(id)}</Tag>
      ),
    },
    {
      title: '方向',
      dataIndex: 'direction',
      key: 'direction',
      width: 70,
      render: (dir: 'up' | 'down') => dir === 'up' ? '上行' : '下行',
    },
    {
      title: '当前车站',
      dataIndex: 'currentStationId',
      key: 'currentStationId',
      width: 100,
      render: (id: string) => getStationName(id),
    },
    {
      title: '下一站',
      dataIndex: 'nextStationId',
      key: 'nextStationId',
      width: 100,
      render: (id: string) => getStationName(id),
    },
    {
      title: '运行状态',
      dataIndex: 'status',
      key: 'status',
      width: 80,
      render: (s: TrainPosition['status']) => statusTag(s),
    },
  ];

  const topCongestedStations = [...store.stationCongestions]
    .sort((a, b) => b.level - a.level)
    .slice(0, 10);

  return (
    <div style={{ padding: 24 }}>
      <Row gutter={[16, 16]} style={{ marginBottom: 24 }}>
        <Col span={4}>
          <Card size="small">
            <Statistic title="运营线路数" value={store.lines.length} prefix={<DashboardOutlined />} valueStyle={{ color: '#1890ff' }} />
          </Card>
        </Col>
        <Col span={4}>
          <Card size="small">
            <Statistic title="在线列车数" value={runningTrains} prefix={<CarOutlined />} valueStyle={{ color: '#52c41a' }} />
          </Card>
        </Col>
        <Col span={4}>
          <Card size="small">
            <Statistic title="车站总数" value={store.stations.length} prefix={<TeamOutlined />} valueStyle={{ color: '#722ed1' }} />
          </Card>
        </Col>
        <Col span={4}>
          <Card size="small">
            <Statistic title="换乘站数" value={transferCount} prefix={<DashboardOutlined />} valueStyle={{ color: '#fa8c16' }} />
          </Card>
        </Col>
        <Col span={4}>
          <Card size="small">
            <Statistic title="活跃故障数" value={activeFaults} prefix={<AlertOutlined />} valueStyle={{ color: activeFaults > 0 ? '#ff4d4f' : '#52c41a' }} />
          </Card>
        </Col>
        <Col span={4}>
          <Card size="small">
            <Statistic title="客流预警数" value={activeAlerts} prefix={<WarningOutlined />} valueStyle={{ color: activeAlerts > 0 ? '#ff4d4f' : '#52c41a' }} />
          </Card>
        </Col>
      </Row>

      <Card
        title="线网总览图"
        extra={
          <Space>
            <ClockCircleOutlined />
            <span style={{ fontSize: 12, color: '#999' }}>上次刷新: {lastRefresh}</span>
            <Button size="small" icon={<ReloadOutlined />} onClick={handleRefresh}>刷新</Button>
          </Space>
        }
        style={{ marginBottom: 24 }}
      >
        <div style={{ overflowX: 'auto', overflowY: 'hidden' }}>
          <svg width={SVG_WIDTH} height={svgHeight} viewBox={`0 0 ${SVG_WIDTH} ${svgHeight}`}>
            <defs>
              <filter id="glow">
                <feGaussianBlur stdDeviation="2" result="blur" />
                <feMerge>
                  <feMergeNode in="blur" />
                  <feMergeNode in="SourceGraphic" />
                </feMerge>
              </filter>
              <filter id="shadow">
                <feDropShadow dx="0" dy="1" stdDeviation="2" floodOpacity="0.2" />
              </filter>
            </defs>

            <text x={SVG_WIDTH / 2} y={30} textAnchor="middle" fontSize={18} fontWeight="bold" fill="#333">
              城市轨道交通线网运行图
            </text>

            {linesWithStations.map((item, lineIdx) => {
              const { line, stations } = item;
              const y = getLineY(lineIdx);
              const xStart = SVG_PADDING_LEFT;
              const xEnd = SVG_WIDTH - SVG_PADDING_RIGHT;

              return (
                <g key={line.id}>
                  <rect
                    x={0}
                    y={y - LINE_BAND_HEIGHT / 2}
                    width={SVG_WIDTH}
                    height={LINE_BAND_HEIGHT}
                    fill={lineIdx % 2 === 0 ? '#fafafa' : '#fff'}
                  />

                  <g>
                    <rect
                      x={8}
                      y={y - 16}
                      width={100}
                      height={32}
                      rx={4}
                      fill={line.color}
                      filter="url(#shadow)"
                    />
                    <text x={58} y={y + 1} textAnchor="middle" fill="#fff" fontSize={13} fontWeight="bold" dominantBaseline="middle">
                      {line.name}
                    </text>
                  </g>

                  <line
                    x1={xStart}
                    y1={y}
                    x2={xEnd}
                    y2={y}
                    stroke={line.color}
                    strokeWidth={4}
                    strokeLinecap="round"
                  />

                  {stations.map((station, sIdx) => {
                    const stationCount = stations.length;
                    const spacing = stationCount > 1 ? lineUsableWidth / (stationCount - 1) : 0;
                    const sx = xStart + sIdx * spacing;
                    const isTransfer = station.isTransfer;
                    const r = isTransfer ? TRANSFER_RADIUS : STATION_RADIUS;
                    const congestion = getCongestionForStation(station.id);
                    const level = congestion?.level ?? 0;
                    const fillColor = congestionColor(level);
                    const isHovered = hoveredStation === station.id;

                    const tooltipContent = `${station.name}\n线路: ${line.name}\n客流: ${congestion?.passengerCount ?? '-'}人\n拥挤度: ${(level * 100).toFixed(0)}% (${congestionLabel(level)})`;

                    return (
                      <g key={station.id}>
                        <title>{tooltipContent}</title>
                        {isTransfer && (
                          <rect
                            x={sx - TRANSFER_RADIUS - 3}
                            y={y - TRANSFER_RADIUS - 3}
                            width={(TRANSFER_RADIUS + 3) * 2}
                            height={(TRANSFER_RADIUS + 3) * 2}
                            rx={4}
                            fill="#fff"
                            stroke={line.color}
                            strokeWidth={2}
                            strokeDasharray="4 2"
                            style={{ cursor: 'pointer' }}
                          />
                        )}
                        <circle
                          cx={sx}
                          cy={y}
                          r={isHovered ? r + 3 : r}
                          fill={fillColor}
                          stroke="#fff"
                          strokeWidth={2}
                          filter={isHovered ? 'url(#glow)' : undefined}
                          style={{ cursor: 'pointer', transition: 'r 0.2s' }}
                          onMouseEnter={() => setHoveredStation(station.id)}
                          onMouseLeave={() => setHoveredStation(null)}
                        />
                        {isTransfer && (
                          <text
                            x={sx}
                            y={y + 1}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            fill="#fff"
                            fontSize={9}
                            fontWeight="bold"
                            style={{ pointerEvents: 'none' }}
                          >
                            换
                          </text>
                        )}
                        <text
                          x={sx}
                          y={sIdx % 2 === 0 ? y + r + 14 : y - r - 6}
                          textAnchor="middle"
                          fontSize={10}
                          fill={isHovered ? line.color : '#666'}
                          fontWeight={isHovered ? 'bold' : 'normal'}
                          style={{ pointerEvents: 'none' }}
                        >
                          {station.name}
                        </text>
                      </g>
                    );
                  })}

                  {store.trainPositions
                    .filter(tp => tp.lineId === line.id)
                    .map((tp) => {
                      const curIdx = stations.findIndex(s => s.id === tp.currentStationId);
                      const nextIdx = stations.findIndex(s => s.id === tp.nextStationId);
                      if (curIdx < 0) return null;

                      const stationCount = stations.length;
                      const spacing = stationCount > 1 ? lineUsableWidth / (stationCount - 1) : 0;
                      const curX = xStart + curIdx * spacing;
                      const nextX = nextIdx >= 0 ? xStart + nextIdx * spacing : curX + spacing;
                      const trainX = curX + (nextX - curX) * tp.progress;
                      const trainY = y + (tp.direction === 'up' ? -12 : 12);
                      const isUp = tp.direction === 'up';

                      return (
                        <g key={tp.trainNo} style={{ cursor: 'pointer' }}>
                          <title>{`车次: ${tp.trainNo}\n方向: ${isUp ? '上行' : '下行'}\n状态: ${tp.status === 'running' ? '运行中' : tp.status === 'stopped' ? '停站' : '延误'}`}</title>
                          <polygon
                            points={
                              isUp
                                ? `${trainX - TRAIN_WIDTH / 2},${trainY + TRAIN_HEIGHT / 2} ${trainX + TRAIN_WIDTH / 2},${trainY + TRAIN_HEIGHT / 2} ${trainX + TRAIN_WIDTH / 2 - 6},${trainY - TRAIN_HEIGHT / 2} ${trainX - TRAIN_WIDTH / 2 + 6},${trainY - TRAIN_HEIGHT / 2}`
                                : `${trainX - TRAIN_WIDTH / 2},${trainY - TRAIN_HEIGHT / 2} ${trainX + TRAIN_WIDTH / 2},${trainY - TRAIN_HEIGHT / 2} ${trainX + TRAIN_WIDTH / 2 - 6},${trainY + TRAIN_HEIGHT / 2} ${trainX - TRAIN_WIDTH / 2 + 6},${trainY + TRAIN_HEIGHT / 2}`
                            }
                            fill={line.color}
                            stroke="#fff"
                            strokeWidth={1}
                            opacity={0.9}
                            filter="url(#shadow)"
                          />
                          {tp.direction === 'up' ? (
                            <polygon
                              points={`${trainX},${trainY - TRAIN_HEIGHT / 2 - 4} ${trainX - 4},${trainY - TRAIN_HEIGHT / 2 + 1} ${trainX + 4},${trainY - TRAIN_HEIGHT / 2 + 1}`}
                              fill={line.color}
                            />
                          ) : (
                            <polygon
                              points={`${trainX},${trainY + TRAIN_HEIGHT / 2 + 4} ${trainX - 4},${trainY + TRAIN_HEIGHT / 2 - 1} ${trainX + 4},${trainY + TRAIN_HEIGHT / 2 - 1}`}
                              fill={line.color}
                            />
                          )}
                          <text
                            x={trainX}
                            y={trainY + 1}
                            textAnchor="middle"
                            dominantBaseline="middle"
                            fill="#fff"
                            fontSize={7}
                            fontWeight="bold"
                            style={{ pointerEvents: 'none' }}
                          >
                            {tp.trainNo}
                          </text>
                        </g>
                      );
                    })}
                </g>
              );
            })}

            <g transform={`translate(${SVG_PADDING_LEFT}, ${svgHeight - 50})`}>
              <text x={0} y={0} fontSize={12} fontWeight="bold" fill="#333">图例:</text>

              <circle cx={60} cy={-3} r={6} fill="#52c41a" stroke="#fff" strokeWidth={1} />
              <text x={70} y={0} fontSize={10} fill="#666" dominantBaseline="middle">畅通</text>

              <circle cx={120} cy={-3} r={6} fill="#1890ff" stroke="#fff" strokeWidth={1} />
              <text x={130} y={0} fontSize={10} fill="#666" dominantBaseline="middle">正常</text>

              <circle cx={180} cy={-3} r={6} fill="#faad14" stroke="#fff" strokeWidth={1} />
              <text x={190} y={0} fontSize={10} fill="#666" dominantBaseline="middle">拥挤</text>

              <circle cx={240} cy={-3} r={6} fill="#ff4d4f" stroke="#fff" strokeWidth={1} />
              <text x={250} y={0} fontSize={10} fill="#666" dominantBaseline="middle">严重</text>

              <rect x={310} y={-9} width={20} height={12} rx={2} fill="#999" stroke="#fff" strokeWidth={1} />
              <polygon points={`${310 + 10},${-9 - 4} ${310 + 6},${-9 + 1} ${310 + 14},${-9 + 1}`} fill="#999" />
              <text x={335} y={0} fontSize={10} fill="#666" dominantBaseline="middle">上行列车</text>

              <rect x={410} y={-3} width={20} height={12} rx={2} fill="#999" stroke="#fff" strokeWidth={1} />
              <polygon points={`${410 + 10},${9 + 4} ${410 + 6},${9 - 1} ${410 + 14},${9 - 1}`} fill="#999" />
              <text x={435} y={0} fontSize={10} fill="#666" dominantBaseline="middle">下行列车</text>

              <rect x={510} y={-9} width={22} height={22} rx={4} fill="none" stroke="#999" strokeWidth={2} strokeDasharray="4 2" />
              <circle cx={521} cy={2} r={8} fill="#faad14" stroke="#fff" strokeWidth={1} />
              <text x={521} y={3} textAnchor="middle" dominantBaseline="middle" fill="#fff" fontSize={7} fontWeight="bold">换</text>
              <text x={540} y={0} fontSize={10} fill="#666" dominantBaseline="middle">换乘站</text>
            </g>
          </svg>
        </div>
      </Card>

      <Row gutter={16}>
        <Col span={14}>
          <Card title="列车运行动态" size="small">
            <Table
              rowKey="trainNo"
              columns={trainColumns}
              dataSource={store.trainPositions}
              pagination={{ pageSize: 8, size: 'small' }}
              size="small"
              scroll={{ y: 380 }}
            />
          </Card>
        </Col>
        <Col span={10}>
          <Card title="车站拥挤度排行" size="small">
            {topCongestedStations.map((c, idx) => {
              const station = store.stations.find(s => s.id === c.stationId);
              const line = store.lines.find(l => l.id === c.lineId);
              const levelPercent = Math.round(c.level * 100);
              let status: 'success' | 'normal' | 'exception' = 'success';
              if (c.level >= 0.85) status = 'exception';
              else if (c.level >= 0.6) status = 'normal';

              return (
                <div key={c.stationId} style={{ marginBottom: 12, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <span style={{ width: 24, textAlign: 'center', fontWeight: idx < 3 ? 'bold' : 'normal', color: idx < 3 ? '#ff4d4f' : '#666' }}>
                    {idx + 1}
                  </span>
                  <Tag color={line?.color} style={{ minWidth: 52, textAlign: 'center' }}>{line?.name}</Tag>
                  <span style={{ width: 72, flexShrink: 0, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>
                    {station?.name ?? c.stationId}
                  </span>
                  <Progress
                    percent={levelPercent}
                    status={status}
                    strokeColor={congestionColor(c.level)}
                    size="small"
                    style={{ flex: 1 }}
                  />
                  <span style={{ width: 50, textAlign: 'right', fontSize: 12, color: congestionColor(c.level) }}>
                    {levelPercent}%
                  </span>
                </div>
              );
            })}
          </Card>
        </Col>
      </Row>
    </div>
  );
};

export default NetworkMap;
