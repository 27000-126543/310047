export interface MetroLine {
  id: string;
  lineNo: string;
  name: string;
  color: string;
  length: number;
  stationCount: number;
  depots: string[];
}

export interface Station {
  id: string;
  lineId: string;
  name: string;
  platformLength: number;
  isTransfer: boolean;
  transferLines: string[];
  order: number;
}

export interface TransferRelation {
  id: string;
  stationId: string;
  fromLineId: string;
  toLineId: string;
  walkTime: number;
}

export interface Train {
  id: string;
  trainNo: string;
  lineId: string;
  depotId: string;
  status: 'available' | 'running' | 'maintenance' | 'washing';
  formation: number;
}

export interface TimetableEntry {
  id: string;
  trainNo: string;
  lineId: string;
  direction: 'up' | 'down';
  stationId: string;
  arrivalTime: string;
  departureTime: string;
  isOrigin: boolean;
  isTerminal: boolean;
}

export interface DailyTimetable {
  id: string;
  date: string;
  lineId: string;
  entries: TimetableEntry[];
  status: 'draft' | 'confirmed' | 'active';
}

export interface DispatchCommand {
  id: string;
  type: 'hold' | 'skip' | 'add' | 'delay' | 'reroute';
  trainNo: string;
  stationId: string;
  lineId: string;
  reason: string;
  issuer: string;
  issuerRole: 'dispatcher' | 'depot';
  approvalStatus: 'pending' | 'approved' | 'rejected';
  approver: string;
  createdAt: string;
  approvedAt?: string;
}

export interface DepotTrack {
  id: string;
  depotId: string;
  trackNo: string;
  type: 'parking' | 'maintenance' | 'wash' | 'storage';
  status: 'occupied' | 'available';
  currentTrainId?: string;
  capacity: number;
}

export interface MaintenancePlan {
  id: string;
  trainNo: string;
  type: 'daily_check' | 'weekly_check' | 'monthly_check' | 'annual_overhaul' | 'wheel_turning';
  scheduledDate: string;
  estimatedHours: number;
  status: 'planned' | 'in_progress' | 'completed';
  bayId: string;
}

export interface WorkOrder {
  id: string;
  type: 'signal' | 'power' | 'track' | 'platform_door' | 'escalator' | 'ventilation' | 'drainage';
  stationId: string;
  lineId: string;
  title: string;
  description: string;
  urgency: 'critical' | 'high' | 'medium' | 'low';
  status: 'pending' | 'assigned' | 'in_progress' | 'completed' | 'closed';
  assignee?: string;
  assigneeSkill: string[];
  createdAt: string;
  dueDate: string;
  completedAt?: string;
  source: 'monitor' | 'schedule' | 'manual';
}

export interface Technician {
  id: string;
  name: string;
  skills: string[];
  status: 'available' | 'busy' | 'off_duty';
  currentOrderId?: string;
}

export interface FaultEvent {
  id: string;
  type: 'interlocking' | 'platform_door' | 'signal' | 'power' | 'track';
  stationId: string;
  lineId: string;
  description: string;
  severity: 'minor' | 'major' | 'critical';
  triggeredAt: string;
  resolvedAt?: string;
  contingencyPlan: string;
  timetableAdjusted: boolean;
  status: 'active' | 'resolved';
}

export interface ContingencyPlan {
  id: string;
  faultType: string;
  area: string;
  actions: string[];
  timetableAdjustment: string;
}

export interface PassengerFlow {
  stationId: string;
  lineId: string;
  timestamp: string;
  inboundCount: number;
  outboundCount: number;
  sectionLoadRate: number;
  congestionLevel: 'low' | 'medium' | 'high' | 'critical';
}

export interface PassengerFlowAlert {
  id: string;
  stationId: string;
  lineId: string;
  type: 'section_overload' | 'station_crowding' | 'flow_anomaly';
  value: number;
  threshold: number;
  suggestion: string;
  createdAt: string;
  status: 'active' | 'acknowledged' | 'resolved';
}

export interface OperationStats {
  lineId: string;
  date: string;
  passengerVolume: number;
  onTimeRate: number;
  tractionEnergy: number;
  equipmentFaultRate: number;
  trainKilometers: number;
}

export interface EnergySuggestion {
  id: string;
  lineId: string;
  category: string;
  suggestion: string;
  estimatedSaving: number;
  priority: 'high' | 'medium' | 'low';
}

export interface TrainPosition {
  trainNo: string;
  lineId: string;
  direction: 'up' | 'down';
  currentStationId: string;
  nextStationId: string;
  progress: number;
  status: 'running' | 'stopped' | 'delayed';
}

export interface StationCongestion {
  stationId: string;
  lineId: string;
  level: number;
  passengerCount: number;
}
