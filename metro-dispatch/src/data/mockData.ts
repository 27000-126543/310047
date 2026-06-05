import type {
  MetroLine, Station, TransferRelation, Train, DepotTrack,
  MaintenancePlan, WorkOrder, Technician, DispatchCommand,
  FaultEvent, PassengerFlow, PassengerFlowAlert, OperationStats,
  EnergySuggestion, TrainPosition, StationCongestion, TimetableEntry, DailyTimetable,
} from '../types';

export const mockLines: MetroLine[] = [
  { id: 'L1', lineNo: '1', name: '1号线', color: '#e74c3c', length: 31.2, stationCount: 23, depots: ['D1'] },
  { id: 'L2', lineNo: '2', name: '2号线', color: '#3498db', length: 27.8, stationCount: 20, depots: ['D2'] },
  { id: 'L3', lineNo: '3', name: '3号线', color: '#2ecc71', length: 35.6, stationCount: 26, depots: ['D3'] },
  { id: 'L4', lineNo: '4', name: '4号线', color: '#f39c12', length: 22.4, stationCount: 17, depots: ['D4'] },
  { id: 'L5', lineNo: '5', name: '5号线', color: '#9b59b6', length: 40.8, stationCount: 30, depots: ['D5'] },
];

const line1Stations = ['西单','天安门西','天安门东','王府井','东单','建国门','永安里','国贸','大望路','四惠','四惠东'];
const line2Stations = ['西直门','车公庄','阜成门','复兴门','长椿街','宣武门','和平门','前门','崇文门','北京站','建国门','朝阳门','东四十条','东直门','雍和宫','安定门','鼓楼大街','积水潭'];
const line3Stations = ['安河桥北','北宫门','西苑','海淀黄庄','知春路','西土城','牡丹园','安华桥','安贞门','芍药居','太阳宫','三元桥','亮马桥','农业展览馆','团结湖','呼家楼','金台夕照','国贸','双井','劲松','潘家园','十里河','分钟寺','刘家窑','蒲黄榆','天坛东门'];
const line4Stations = ['安河桥北','北宫门','西苑','海淀黄庄','人民大学','魏公村','国家图书馆','动物园','西直门','新街口','平安里','西四','灵境胡同','西单','宣武门','菜市口','陶然亭'];
const line5Stations = ['天通苑北','天通苑','天通苑南','立水桥','立水桥南','北苑路北','大屯路东','惠新西街北口','惠新西街南口','和平西桥','和平里北街','雍和宫','北新桥','张自忠路','东四','灯市口','东单','崇文门','磁器口','天坛东门','蒲黄榆','刘家窑','宋家庄'];

function makeStations(names: string[], lineId: string, platformLen = 120): Station[] {
  return names.map((name, i) => ({
    id: `${lineId}_S${i + 1}`,
    lineId,
    name,
    platformLength: platformLen + Math.round(Math.random() * 40 - 20),
    isTransfer: ['国贸','建国门','西直门','复兴门','宣武门','前门','崇文门','东单','雍和宫','西单','海淀黄庄','知春路','蒲黄榆','刘家窑','天坛东门','安河桥北','北宫门','西苑','惠新西街南口','立水桥','大屯路东','宋家庄','和平门'].includes(name),
    transferLines: [],
    order: i + 1,
  }));
}

export const mockStations: Station[] = [
  ...makeStations(line1Stations, 'L1'),
  ...makeStations(line2Stations, 'L2'),
  ...makeStations(line3Stations, 'L3'),
  ...makeStations(line4Stations, 'L4'),
  ...makeStations(line5Stations, 'L5'),
];

mockStations.forEach(s => {
  if (s.isTransfer) {
    const otherLines = mockLines.filter(l => l.id !== s.lineId).map(l => l.id);
    s.transferLines = otherLines.slice(0, Math.floor(Math.random() * 3) + 1);
  }
});

export const mockTransfers: TransferRelation[] = [
  { id: 'TR1', stationId: 'L1_S8', fromLineId: 'L1', toLineId: 'L2', walkTime: 3 },
  { id: 'TR2', stationId: 'L1_S8', fromLineId: 'L1', toLineId: 'L3', walkTime: 4 },
  { id: 'TR3', stationId: 'L1_S6', fromLineId: 'L1', toLineId: 'L2', walkTime: 3 },
  { id: 'TR4', stationId: 'L2_S9', fromLineId: 'L2', toLineId: 'L1', walkTime: 3 },
  { id: 'TR5', stationId: 'L2_S1', fromLineId: 'L2', toLineId: 'L4', walkTime: 2 },
  { id: 'TR6', stationId: 'L2_S14', fromLineId: 'L2', toLineId: 'L5', walkTime: 2 },
];

export const mockTrains: Train[] = Array.from({ length: 60 }, (_, i) => ({
  id: `T${i + 1}`,
  trainNo: `${String(i + 1).padStart(3, '0')}号车`,
  lineId: mockLines[i % 5].id,
  depotId: `D${(i % 5) + 1}`,
  status: (['available', 'running', 'maintenance', 'washing'] as const)[i % 4 === 0 ? 0 : i % 4 === 1 ? 1 : i % 4 === 2 ? 2 : 3],
  formation: 6,
}));

export const mockDepotTracks: DepotTrack[] = Array.from({ length: 40 }, (_, i) => ({
  id: `DT${i + 1}`,
  depotId: `D${(Math.floor(i / 8)) + 1}`,
  trackNo: `G${i + 1}`,
  type: (['parking', 'maintenance', 'wash', 'storage'] as const)[i % 4],
  status: i % 3 === 0 ? 'occupied' : 'available',
  currentTrainId: i % 3 === 0 ? `T${i + 1}` : undefined,
  capacity: 1,
}));

export const mockMaintenancePlans: MaintenancePlan[] = [
  { id: 'MP1', trainNo: '001号车', type: 'daily_check', scheduledDate: '2026-06-04', estimatedHours: 2, status: 'planned', bayId: 'DT2' },
  { id: 'MP2', trainNo: '005号车', type: 'weekly_check', scheduledDate: '2026-06-04', estimatedHours: 6, status: 'in_progress', bayId: 'DT10' },
  { id: 'MP3', trainNo: '012号车', type: 'monthly_check', scheduledDate: '2026-06-05', estimatedHours: 12, status: 'planned', bayId: 'DT18' },
  { id: 'MP4', trainNo: '020号车', type: 'wheel_turning', scheduledDate: '2026-06-06', estimatedHours: 8, status: 'planned', bayId: 'DT26' },
  { id: 'MP5', trainNo: '030号车', type: 'annual_overhaul', scheduledDate: '2026-06-07', estimatedHours: 48, status: 'planned', bayId: 'DT34' },
];

export const mockWorkOrders: WorkOrder[] = [
  { id: 'WO1', type: 'signal', stationId: 'L1_S3', lineId: 'L1', title: '信号机灯丝断丝告警', description: '天安门东站S03信号机红灯灯丝断丝，需更换灯泡', urgency: 'critical', status: 'assigned', assignee: '张工', assigneeSkill: ['信号'], createdAt: '2026-06-04 08:30', dueDate: '2026-06-04 10:30', source: 'monitor' },
  { id: 'WO2', type: 'power', stationId: 'L2_S5', lineId: 'L2', title: '牵引变电所电压波动', description: '长椿街站牵引变电所直流电压波动超出允许范围', urgency: 'high', status: 'pending', createdAt: '2026-06-04 09:15', dueDate: '2026-06-04 14:00', source: 'monitor', assigneeSkill: ['供电'] },
  { id: 'WO3', type: 'track', stationId: 'L3_S10', lineId: 'L3', title: '钢轨磨耗超限', description: '安贞门-芍药居区间钢轨侧面磨耗达到更换标准', urgency: 'medium', status: 'pending', createdAt: '2026-06-04 07:00', dueDate: '2026-06-06 18:00', source: 'schedule', assigneeSkill: ['轨道'] },
  { id: 'WO4', type: 'platform_door', stationId: 'L1_S8', lineId: 'L1', title: '屏蔽门无法关闭', description: '国贸站3号屏蔽门关门不到位，安全回路断开', urgency: 'critical', status: 'in_progress', assignee: '李工', assigneeSkill: ['屏蔽门'], createdAt: '2026-06-04 08:00', dueDate: '2026-06-04 09:00', source: 'monitor' },
  { id: 'WO5', type: 'escalator', stationId: 'L4_S8', lineId: 'L4', title: '自动扶梯异响', description: '西直门站B口上行扶梯运行异响，需检修', urgency: 'medium', status: 'assigned', assignee: '王工', assigneeSkill: ['机电'], createdAt: '2026-06-04 10:00', dueDate: '2026-06-05 12:00', source: 'manual' },
  { id: 'WO6', type: 'ventilation', stationId: 'L5_S7', lineId: 'L5', title: '环控风机振动超标', description: '北苑路北站隧道风机振动值超出报警阈值', urgency: 'low', status: 'pending', createdAt: '2026-06-04 11:00', dueDate: '2026-06-07 18:00', source: 'schedule', assigneeSkill: ['机电'] },
];

export const mockTechnicians: Technician[] = [
  { id: 'TC1', name: '张工', skills: ['信号', '联锁'], status: 'busy', currentOrderId: 'WO1' },
  { id: 'TC2', name: '李工', skills: ['屏蔽门', '机电'], status: 'busy', currentOrderId: 'WO4' },
  { id: 'TC3', name: '王工', skills: ['机电', '供电'], status: 'busy', currentOrderId: 'WO5' },
  { id: 'TC4', name: '赵工', skills: ['轨道', '信号'], status: 'available' },
  { id: 'TC5', name: '孙工', skills: ['供电', '轨道'], status: 'available' },
  { id: 'TC6', name: '周工', skills: ['机电', '屏蔽门'], status: 'off_duty' },
];

export const mockDispatchCommands: DispatchCommand[] = [
  { id: 'DC1', type: 'hold', trainNo: '015号车', stationId: 'L1_S8', lineId: 'L1', reason: '前方区间客流积压', issuer: '行调李明', issuerRole: 'dispatcher', approvalStatus: 'approved', approver: '值班主任王刚', createdAt: '2026-06-04 08:25', approvedAt: '2026-06-04 08:26' },
  { id: 'DC2', type: 'skip', trainNo: '022号车', stationId: 'L2_S5', lineId: 'L2', reason: '站台设施故障暂未修复', issuer: '行调赵亮', issuerRole: 'dispatcher', approvalStatus: 'pending', approver: '', createdAt: '2026-06-04 09:10' },
  { id: 'DC3', type: 'add', trainNo: '备车01', stationId: 'L3_S1', lineId: 'L3', reason: '早高峰客流超出预测', issuer: '行调陈伟', issuerRole: 'dispatcher', approvalStatus: 'approved', approver: '值班主任王刚', createdAt: '2026-06-04 07:50', approvedAt: '2026-06-04 07:51' },
];

export const mockFaultEvents: FaultEvent[] = [
  { id: 'FE1', type: 'interlocking', stationId: 'L1_S3', lineId: 'L1', description: '天安门东站联锁系统通信中断', severity: 'critical', triggeredAt: '2026-06-04 08:15', contingencyPlan: '启动电话闭塞法，降级运行', timetableAdjusted: true, status: 'active' },
  { id: 'FE2', type: 'platform_door', stationId: 'L1_S8', lineId: 'L1', description: '国贸站3号屏蔽门关门故障', severity: 'major', triggeredAt: '2026-06-04 08:00', contingencyPlan: '隔离故障门，列车限速通过', timetableAdjusted: true, status: 'active' },
];

export function generatePassengerFlow(): PassengerFlow[] {
  const flows: PassengerFlow[] = [];
  mockStations.forEach(s => {
    const base = 500 + Math.random() * 2000;
    const hour = new Date().getHours();
    const peakFactor = (hour >= 7 && hour <= 9) || (hour >= 17 && hour <= 19) ? 2.5 : 1;
    flows.push({
      stationId: s.id,
      lineId: s.lineId,
      timestamp: new Date().toISOString(),
      inboundCount: Math.round(base * peakFactor * (0.8 + Math.random() * 0.4)),
      outboundCount: Math.round(base * peakFactor * (0.8 + Math.random() * 0.4)),
      sectionLoadRate: Math.min(1, (0.3 + Math.random() * 0.7) * peakFactor),
      congestionLevel: (['low', 'medium', 'high', 'critical'] as const)[Math.min(3, Math.floor(Math.random() * peakFactor * 2))],
    });
  });
  return flows;
}

export const mockFlowAlerts: PassengerFlowAlert[] = [
  { id: 'FA1', stationId: 'L1_S8', lineId: 'L1', type: 'section_overload', value: 0.95, threshold: 0.85, suggestion: '建议加开备用列车，缩短行车间隔至3分钟', createdAt: '2026-06-04 08:20', status: 'active' },
  { id: 'FA2', stationId: 'L2_S1', lineId: 'L2', type: 'station_crowding', value: 2800, threshold: 2000, suggestion: '建议实施限流措施，引导乘客换乘', createdAt: '2026-06-04 08:35', status: 'active' },
];

export const mockStats: OperationStats[] = [
  { lineId: 'L1', date: '2026-06-03', passengerVolume: 1250000, onTimeRate: 0.982, tractionEnergy: 45200, equipmentFaultRate: 0.003, trainKilometers: 28500 },
  { lineId: 'L2', date: '2026-06-03', passengerVolume: 980000, onTimeRate: 0.975, tractionEnergy: 38600, equipmentFaultRate: 0.005, trainKilometers: 23400 },
  { lineId: 'L3', date: '2026-06-03', passengerVolume: 1100000, onTimeRate: 0.988, tractionEnergy: 42100, equipmentFaultRate: 0.002, trainKilometers: 26800 },
  { lineId: 'L4', date: '2026-06-03', passengerVolume: 720000, onTimeRate: 0.991, tractionEnergy: 28900, equipmentFaultRate: 0.001, trainKilometers: 18200 },
  { lineId: 'L5', date: '2026-06-03', passengerVolume: 890000, onTimeRate: 0.978, tractionEnergy: 36700, equipmentFaultRate: 0.004, trainKilometers: 22100 },
];

export const mockEnergySuggestions: EnergySuggestion[] = [
  { id: 'ES1', lineId: 'L1', category: '再生制动', suggestion: '优化1号线再生制动能量回收策略，预计可降低牵引能耗3.2%', estimatedSaving: 1446, priority: 'high' },
  { id: 'ES2', lineId: 'L2', category: '运行图优化', suggestion: '调整2号线平峰时段行车间隔，由5分钟延长至6分钟', estimatedSaving: 2310, priority: 'medium' },
  { id: 'ES3', lineId: 'L3', category: '空调控制', suggestion: '优化3号线车站空调启停策略，结合客流时段智能调节', estimatedSaving: 1890, priority: 'medium' },
  { id: 'ES4', lineId: 'L5', category: '惰行运行', suggestion: '5号线非高峰时段采用惰行运行模式，降低牵引能耗', estimatedSaving: 2930, priority: 'high' },
];

export function generateTrainPositions(): TrainPosition[] {
  const positions: TrainPosition[] = [];
  mockLines.forEach(line => {
    const lineStations = mockStations.filter(s => s.lineId === line.id);
    const trainCount = 4 + Math.floor(Math.random() * 4);
    for (let i = 0; i < trainCount; i++) {
      const idx = Math.floor(Math.random() * (lineStations.length - 1));
      const dir: 'up' | 'down' = i % 2 === 0 ? 'up' : 'down';
      positions.push({
        trainNo: `${line.lineNo}-${String(i + 1).padStart(2, '0')}`,
        lineId: line.id,
        direction: dir,
        currentStationId: lineStations[idx].id,
        nextStationId: lineStations[idx + 1].id,
        progress: Math.random(),
        status: Math.random() > 0.15 ? 'running' : 'stopped',
      });
    }
  });
  return positions;
}

export function generateStationCongestion(): StationCongestion[] {
  return mockStations.map(s => ({
    stationId: s.id,
    lineId: s.lineId,
    level: Math.random(),
    passengerCount: Math.round(200 + Math.random() * 3000),
  }));
}

function generateTimetableEntries(lineId: string): TimetableEntry[] {
  const lineStations = mockStations.filter(s => s.lineId === lineId);
  const entries: TimetableEntry[] = [];
  const trainCount = 8;
  const baseHour = 5;
  const baseMinute = 30;

  for (let t = 0; t < trainCount; t++) {
    const trainNo = `${mockLines.find(l => l.id === lineId)?.lineNo || '1'}-${String(t + 1).padStart(2, '0')}`;
    let currentTime = baseHour * 60 + baseMinute + t * 6;

    for (let i = 0; i < lineStations.length; i++) {
      const arrivalTime = `${String(Math.floor(currentTime / 60)).padStart(2, '0')}:${String(currentTime % 60).padStart(2, '0')}`;
      const dwellTime = 30 + Math.floor(Math.random() * 15);
      currentTime += Math.floor(dwellTime / 60) + (i < lineStations.length - 1 ? 2 + Math.floor(Math.random() * 2) : 0);
      const departureTime = `${String(Math.floor(currentTime / 60)).padStart(2, '0')}:${String(currentTime % 60).padStart(2, '0')}`;
      const runTime = i < lineStations.length - 1 ? 2 + Math.floor(Math.random() * 2) : 0;
      currentTime += runTime;

      entries.push({
        id: `TE_${lineId}_${t}_${i}`,
        trainNo,
        lineId,
        direction: t % 2 === 0 ? 'up' : 'down',
        stationId: lineStations[i].id,
        arrivalTime,
        departureTime,
        isOrigin: i === 0,
        isTerminal: i === lineStations.length - 1,
      });
    }
  }
  return entries;
}

export const mockDailyTimetable: DailyTimetable = {
  id: 'DT1',
  date: '2026-06-04',
  lineId: 'L1',
  entries: generateTimetableEntries('L1'),
  status: 'confirmed',
};

export const mockAllTimetables: DailyTimetable[] = mockLines.map(line => ({
  id: `DT_${line.id}`,
  date: '2026-06-04',
  lineId: line.id,
  entries: generateTimetableEntries(line.id),
  status: 'confirmed' as const,
}));
