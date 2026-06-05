import React from 'react';
import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ConfigProvider } from 'antd';
import zhCN from 'antd/locale/zh_CN';
import AppLayout from './components/AppLayout';
import NetworkMap from './pages/NetworkMap';
import LineManage from './pages/LineManage';
import Timetable from './pages/Timetable';
import Dispatch from './pages/Dispatch';
import Depot from './pages/Depot';
import Maintenance from './pages/Maintenance';
import FaultLinkage from './pages/FaultLinkage';
import PassengerMonitor from './pages/PassengerMonitor';
import Statistics from './pages/Statistics';

const App: React.FC = () => (
  <ConfigProvider
    locale={zhCN}
    theme={{
      token: {
        colorPrimary: '#1890ff',
        borderRadius: 6,
      },
    }}
  >
    <BrowserRouter>
      <AppLayout>
        <Routes>
          <Route path="/network-map" element={<NetworkMap />} />
          <Route path="/line-manage" element={<LineManage />} />
          <Route path="/timetable" element={<Timetable />} />
          <Route path="/dispatch" element={<Dispatch />} />
          <Route path="/depot" element={<Depot />} />
          <Route path="/maintenance" element={<Maintenance />} />
          <Route path="/fault-linkage" element={<FaultLinkage />} />
          <Route path="/passenger-monitor" element={<PassengerMonitor />} />
          <Route path="/statistics" element={<Statistics />} />
          <Route path="*" element={<Navigate to="/network-map" replace />} />
        </Routes>
      </AppLayout>
    </BrowserRouter>
  </ConfigProvider>
);

export default App;
