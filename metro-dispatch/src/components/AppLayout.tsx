import React from 'react';
import { Layout, Menu, Typography, Badge, Avatar, Dropdown, Space } from 'antd';
import {
  MenuFoldOutlined, MenuUnfoldOutlined, DashboardOutlined,
  ApartmentOutlined, ScheduleOutlined, ControlOutlined,
  HomeOutlined, ToolOutlined, AlertOutlined,
  TeamOutlined, BarChartOutlined, AimOutlined,
  BellOutlined, UserOutlined,
} from '@ant-design/icons';
import { useNavigate, useLocation } from 'react-router-dom';
import type { MenuProps } from 'antd';

const { Header, Sider, Content } = Layout;
const { Title } = Typography;

const menuItems: MenuProps['items'] = [
  { key: '/network-map', icon: <DashboardOutlined />, label: '线网总览' },
  { type: 'divider' },
  { key: 'grp1', label: '运营管理', type: 'group', children: [
    { key: '/line-manage', icon: <ApartmentOutlined />, label: '线路车站管理' },
    { key: '/timetable', icon: <ScheduleOutlined />, label: '列车运行图' },
    { key: '/dispatch', icon: <ControlOutlined />, label: '调度指挥' },
  ]},
  { key: 'grp2', label: '车辆与设备', type: 'group', children: [
    { key: '/depot', icon: <HomeOutlined />, label: '车辆段调度' },
    { key: '/maintenance', icon: <ToolOutlined />, label: '设备巡检维修' },
    { key: '/fault-linkage', icon: <AlertOutlined />, label: '故障联动' },
  ]},
  { key: 'grp3', label: '监控与统计', type: 'group', children: [
    { key: '/passenger-monitor', icon: <TeamOutlined />, label: '客流监控' },
    { key: '/statistics', icon: <BarChartOutlined />, label: '统计报表' },
  ]},
];

const AppLayout: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [collapsed, setCollapsed] = React.useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider
        trigger={null}
        collapsible
        collapsed={collapsed}
        width={220}
        style={{ background: '#001529' }}
        theme="dark"
      >
        <div style={{ height: 64, display: 'flex', alignItems: 'center', justifyContent: 'center', borderBottom: '1px solid rgba(255,255,255,0.1)' }}>
          <AimOutlined style={{ fontSize: 24, color: '#1890ff', marginRight: collapsed ? 0 : 10 }} />
          {!collapsed && <span style={{ color: '#fff', fontSize: 15, fontWeight: 600, whiteSpace: 'nowrap' }}>城市轨道交通调度系统</span>}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
          style={{ borderRight: 0 }}
        />
      </Sider>
      <Layout>
        <Header style={{ padding: '0 24px', background: '#fff', display: 'flex', alignItems: 'center', justifyContent: 'space-between', boxShadow: '0 1px 4px rgba(0,0,0,0.08)', zIndex: 10 }}>
          <div style={{ display: 'flex', alignItems: 'center' }}>
            {React.createElement(collapsed ? MenuUnfoldOutlined : MenuFoldOutlined, {
              style: { fontSize: 18, cursor: 'pointer' },
              onClick: () => setCollapsed(!collapsed),
            })}
            <Title level={4} style={{ margin: '0 0 0 16px', fontSize: 16 }}>
              {menuItemsFlat.find(m => m?.key === location.pathname)?.label || '城市轨道交通线网运营调度与设备维护系统'}
            </Title>
          </div>
          <Space size={16}>
            <Badge count={3} size="small">
              <BellOutlined style={{ fontSize: 18, cursor: 'pointer' }} />
            </Badge>
            <Dropdown menu={{ items: [{ key: 'profile', label: '个人信息' }, { key: 'logout', label: '退出登录' }] }}>
              <Space style={{ cursor: 'pointer' }}>
                <Avatar icon={<UserOutlined />} size="small" />
                <span>值班主任 王刚</span>
              </Space>
            </Dropdown>
          </Space>
        </Header>
        <Content style={{ margin: 16, padding: 20, background: '#f5f5f5', minHeight: 'calc(100vh - 64px - 32px)', overflow: 'auto' }}>
          {children}
        </Content>
      </Layout>
    </Layout>
  );
};

const menuItemsFlat = [
  { key: '/network-map', label: '线网总览' },
  { key: '/line-manage', label: '线路车站管理' },
  { key: '/timetable', label: '列车运行图' },
  { key: '/dispatch', label: '调度指挥' },
  { key: '/depot', label: '车辆段调度' },
  { key: '/maintenance', label: '设备巡检维修' },
  { key: '/fault-linkage', label: '故障联动' },
  { key: '/passenger-monitor', label: '客流监控' },
  { key: '/statistics', label: '统计报表' },
];

export default AppLayout;
