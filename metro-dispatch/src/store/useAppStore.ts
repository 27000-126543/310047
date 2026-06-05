import { create } from 'zustand';
import type {
  MetroLine, Station, Train, DepotTrack, MaintenancePlan,
  WorkOrder, Technician, DispatchCommand, FaultEvent,
  PassengerFlow, PassengerFlowAlert, OperationStats, EnergySuggestion,
  TrainPosition, StationCongestion, DailyTimetable,
} from '../types';
import {
  mockLines, mockStations, mockTrains, mockDepotTracks,
  mockMaintenancePlans, mockWorkOrders, mockTechnicians,
  mockDispatchCommands, mockFaultEvents, generatePassengerFlow,
  mockFlowAlerts, mockStats, mockEnergySuggestions,
  generateTrainPositions, generateStationCongestion,
  mockAllTimetables,
} from '../data/mockData';

interface AppState {
  lines: MetroLine[];
  stations: Station[];
  trains: Train[];
  depotTracks: DepotTrack[];
  maintenancePlans: MaintenancePlan[];
  workOrders: WorkOrder[];
  technicians: Technician[];
  dispatchCommands: DispatchCommand[];
  faultEvents: FaultEvent[];
  passengerFlows: PassengerFlow[];
  flowAlerts: PassengerFlowAlert[];
  stats: OperationStats[];
  energySuggestions: EnergySuggestion[];
  trainPositions: TrainPosition[];
  stationCongestions: StationCongestion[];
  timetables: DailyTimetable[];

  addLine: (line: MetroLine) => void;
  updateLine: (line: MetroLine) => void;
  deleteLine: (id: string) => void;
  addStation: (station: Station) => void;
  updateStation: (station: Station) => void;
  deleteStation: (id: string) => void;
  addWorkOrder: (order: WorkOrder) => void;
  updateWorkOrder: (order: WorkOrder) => void;
  addDispatchCommand: (cmd: DispatchCommand) => void;
  approveDispatchCommand: (id: string, approver: string) => void;
  rejectDispatchCommand: (id: string, approver: string) => void;
  addFaultEvent: (event: FaultEvent) => void;
  resolveFaultEvent: (id: string) => void;
  acknowledgeAlert: (id: string) => void;
  resolveAlert: (id: string) => void;
  refreshPassengerFlows: () => void;
  refreshTrainPositions: () => void;
  confirmTimetable: (id: string) => void;
  assignWorkOrder: (orderId: string, technicianId: string) => void;
  updateDepotTrack: (track: DepotTrack) => void;
}

export const useAppStore = create<AppState>((set) => ({
  lines: mockLines,
  stations: mockStations,
  trains: mockTrains,
  depotTracks: mockDepotTracks,
  maintenancePlans: mockMaintenancePlans,
  workOrders: mockWorkOrders,
  technicians: mockTechnicians,
  dispatchCommands: mockDispatchCommands,
  faultEvents: mockFaultEvents,
  passengerFlows: generatePassengerFlow(),
  flowAlerts: mockFlowAlerts,
  stats: mockStats,
  energySuggestions: mockEnergySuggestions,
  trainPositions: generateTrainPositions(),
  stationCongestions: generateStationCongestion(),
  timetables: mockAllTimetables,

  addLine: (line) => set(s => ({ lines: [...s.lines, line] })),
  updateLine: (line) => set(s => ({ lines: s.lines.map(l => l.id === line.id ? line : l) })),
  deleteLine: (id) => set(s => ({ lines: s.lines.filter(l => l.id !== id) })),
  addStation: (station) => set(s => ({ stations: [...s.stations, station] })),
  updateStation: (station) => set(s => ({ stations: s.stations.map(st => st.id === station.id ? station : st) })),
  deleteStation: (id) => set(s => ({ stations: s.stations.filter(st => st.id !== id) })),
  addWorkOrder: (order) => set(s => ({ workOrders: [...s.workOrders, order] })),
  updateWorkOrder: (order) => set(s => ({ workOrders: s.workOrders.map(o => o.id === order.id ? order : o) })),
  addDispatchCommand: (cmd) => set(s => ({ dispatchCommands: [...s.dispatchCommands, cmd] })),
  approveDispatchCommand: (id, approver) => set(s => ({
    dispatchCommands: s.dispatchCommands.map(c =>
      c.id === id ? { ...c, approvalStatus: 'approved' as const, approver, approvedAt: new Date().toLocaleString() } : c
    ),
  })),
  rejectDispatchCommand: (id, approver) => set(s => ({
    dispatchCommands: s.dispatchCommands.map(c =>
      c.id === id ? { ...c, approvalStatus: 'rejected' as const, approver, approvedAt: new Date().toLocaleString() } : c
    ),
  })),
  addFaultEvent: (event) => set(s => ({ faultEvents: [...s.faultEvents, event] })),
  resolveFaultEvent: (id) => set(s => ({
    faultEvents: s.faultEvents.map(e =>
      e.id === id ? { ...e, status: 'resolved' as const, resolvedAt: new Date().toLocaleString() } : e
    ),
  })),
  acknowledgeAlert: (id) => set(s => ({
    flowAlerts: s.flowAlerts.map(a =>
      a.id === id ? { ...a, status: 'acknowledged' as const } : a
    ),
  })),
  resolveAlert: (id) => set(s => ({
    flowAlerts: s.flowAlerts.map(a =>
      a.id === id ? { ...a, status: 'resolved' as const } : a
    ),
  })),
  refreshPassengerFlows: () => set({ passengerFlows: generatePassengerFlow(), stationCongestions: generateStationCongestion() }),
  refreshTrainPositions: () => set({ trainPositions: generateTrainPositions() }),
  confirmTimetable: (id) => set(s => ({
    timetables: s.timetables.map(t => t.id === id ? { ...t, status: 'confirmed' as const } : t),
  })),
  assignWorkOrder: (orderId, technicianId) => set(s => {
    const tech = s.technicians.find(t => t.id === technicianId);
    return {
      workOrders: s.workOrders.map(o =>
        o.id === orderId ? { ...o, assignee: tech?.name, status: 'assigned' as const } : o
      ),
      technicians: s.technicians.map(t =>
        t.id === technicianId ? { ...t, status: 'busy' as const, currentOrderId: orderId } : t
      ),
    };
  }),
  updateDepotTrack: (track) => set(s => ({
    depotTracks: s.depotTracks.map(t => t.id === track.id ? track : t),
  })),
}));
