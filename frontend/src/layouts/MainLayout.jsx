import React, { useState } from 'react';
import { Layout, Menu, Button, Typography } from 'antd';
import {
  DashboardOutlined,
  BarChartOutlined,
  HomeOutlined,
  TeamOutlined,
  HistoryOutlined,
  FileAddOutlined,
  DollarOutlined,
  CarOutlined,
  ThunderboltOutlined,
  UserOutlined,
  LogoutOutlined,
} from '@ant-design/icons';
import { Outlet, useLocation, useNavigate } from 'react-router-dom';

const { Header, Sider, Content } = Layout;

const menuItems = [
  { key: '/dashboard', icon: <DashboardOutlined />, label: 'Tổng quan' },
  { key: '/apartments', icon: <HomeOutlined />, label: 'Căn hộ' },
  { key: '/residents', icon: <TeamOutlined />, label: 'Nhân khẩu' },
  { key: '/movements', icon: <HistoryOutlined />, label: 'Biến động cư trú' },
  { key: '/fees', icon: <FileAddOutlined />, label: 'Khoản thu' },
  { key: '/payments', icon: <DollarOutlined />, label: 'Thu phí & Công nợ' },
  { key: '/vehicles', icon: <CarOutlined />, label: 'Phương tiện (v2)' },
  { key: '/utilities', icon: <ThunderboltOutlined />, label: 'Thu hộ Điện/Nước (v2)' },
  { key: '/statistics', icon: <BarChartOutlined />, label: 'Thống kê & Báo cáo' },
  { key: '/profile', icon: <UserOutlined />, label: 'Tài khoản cá nhân' },
];

export default function MainLayout() {
  const [collapsed, setCollapsed] = useState(false);
  const navigate = useNavigate();
  const location = useLocation();

  const handleLogout = () => {
    localStorage.removeItem('access_token');
    localStorage.removeItem('current_user');
    navigate('/login');
  };

  return (
    <Layout style={{ minHeight: '100vh' }}>
      <Sider collapsible collapsed={collapsed} onCollapse={setCollapsed} width={230}>
        <div
          style={{
            height: 64,
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            color: '#fff',
            fontWeight: 700,
            fontSize: collapsed ? 16 : 18,
          }}
        >
          {collapsed ? 'BM' : 'BlueMoon BQT'}
        </div>
        <Menu
          theme="dark"
          mode="inline"
          selectedKeys={[location.pathname]}
          items={menuItems}
          onClick={({ key }) => navigate(key)}
        />
      </Sider>

      <Layout>
        <Header
          style={{
            background: '#fff',
            padding: '0 24px',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            borderBottom: '1px solid #f0f0f0',
          }}
        >
          <Typography.Title level={5} style={{ margin: 0 }}>
            Hệ thống Quản lý Thu phí Chung cư BlueMoon
          </Typography.Title>
          <Button icon={<LogoutOutlined />} onClick={handleLogout}>
            Đăng xuất
          </Button>
        </Header>

        <Content style={{ margin: 24, padding: 24, background: '#fff', borderRadius: 8 }}>
          <Outlet />
        </Content>
      </Layout>
    </Layout>
  );
}
