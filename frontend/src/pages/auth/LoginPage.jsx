import React, { useState } from 'react';
import { Card, Form, Input, Button, Typography, Alert } from 'antd';
import { UserOutlined, LockOutlined } from '@ant-design/icons';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';

export default function LoginPage() {
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');
  const navigate = useNavigate();

  if (localStorage.getItem('access_token')) {
    return <Navigate to="/dashboard" replace />;
  }

  const handleSubmit = async (values) => {
    setErrorMsg('');
    setLoading(true);
    try {
      const res = await axiosClient.post('/auth/login', {
        username: values.username.trim(),
        password: values.password,
      });
      const { accessToken, user } = res.data;
      localStorage.setItem('access_token', accessToken);
      localStorage.setItem('current_user', JSON.stringify(user));
      navigate('/dashboard', { replace: true });
    } catch (err) {
      const serverMessage = err?.response?.data?.message;
      setErrorMsg(serverMessage || 'Tên đăng nhập hoặc mật khẩu không chính xác');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div
      style={{
        minHeight: '100vh',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        background: 'linear-gradient(135deg, #0f172a 0%, #1e3a8a 100%)',
        padding: 16,
      }}
    >
      <Card style={{ width: '100%', maxWidth: 420, borderRadius: 12 }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <Typography.Title level={3} style={{ marginBottom: 4 }}>
            BlueMoon BQT
          </Typography.Title>
          <Typography.Text type="secondary">
            Đăng nhập Hệ thống Quản lý Thu phí Chung cư
          </Typography.Text>
        </div>

        {errorMsg && (
          <Alert
            type="error"
            message={errorMsg}
            showIcon
            style={{ marginBottom: 16 }}
          />
        )}

        <Form layout="vertical" onFinish={handleSubmit} autoComplete="off">
          <Form.Item
            label="Tên đăng nhập"
            name="username"
            rules={[{ required: true, message: 'Vui lòng nhập tên đăng nhập' }]}
          >
            <Input prefix={<UserOutlined />} placeholder="Ví dụ: admin" size="large" />
          </Form.Item>

          <Form.Item
            label="Mật khẩu"
            name="password"
            rules={[{ required: true, message: 'Vui lòng nhập mật khẩu' }]}
          >
            <Input.Password prefix={<LockOutlined />} placeholder="Nhập mật khẩu" size="large" />
          </Form.Item>

          <Form.Item style={{ marginBottom: 12 }}>
            <Button type="primary" htmlType="submit" size="large" block loading={loading}>
              Đăng nhập
            </Button>
          </Form.Item>
        </Form>

        <div style={{ textAlign: 'center' }}>
          <Typography.Text type="secondary">
            Chưa có tài khoản BQT? <Link to="/register">Đăng ký ngay</Link>
          </Typography.Text>
        </div>
      </Card>
    </div>
  );
}
