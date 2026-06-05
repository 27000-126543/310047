import * as XLSX from 'xlsx';
import dayjs from 'dayjs';
import type { OperationStats } from '../types';

export function exportMonthlyReport(stats: OperationStats[], lineNameMap: Record<string, string>) {
  const header = ['日期', '线路', '客运量(人次)', '准点率(%)', '牵引电耗(kWh)', '设备故障率(%)', '列车走行公里(km)'];
  const rows = stats.map(s => [
    s.date,
    lineNameMap[s.lineId] || s.lineId,
    s.passengerVolume,
    (s.onTimeRate * 100).toFixed(1),
    s.tractionEnergy,
    (s.equipmentFaultRate * 100).toFixed(2),
    s.trainKilometers,
  ]);
  const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);
  ws['!cols'] = [{ wch: 12 }, { wch: 10 }, { wch: 14 }, { wch: 10 }, { wch: 16 }, { wch: 14 }, { wch: 18 }];
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '运营数据');
  XLSX.writeFile(wb, `月度运营报告_${dayjs().format('YYYYMM')}.xlsx`);
}

export function exportWorkOrders(orders: any[]) {
  const header = ['工单编号', '类型', '车站', '标题', '紧急度', '状态', '负责人', '创建时间', '截止时间'];
  const rows = orders.map(o => [o.id, o.type, o.stationId, o.title, o.urgency, o.status, o.assignee || '-', o.createdAt, o.dueDate]);
  const ws = XLSX.utils.aoa_to_sheet([header, ...rows]);
  const wb = XLSX.utils.book_new();
  XLSX.utils.book_append_sheet(wb, ws, '维修工单');
  XLSX.writeFile(wb, `维修工单_${dayjs().format('YYYYMMDD')}.xlsx`);
}
