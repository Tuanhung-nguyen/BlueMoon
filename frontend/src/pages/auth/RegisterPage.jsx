import React, { useState } from 'react';
import { Card, Form, Input, Button, Typography, Alert, message } from 'antd';
import { UserOutlined, LockOutlined, MailOutlined, PhoneOutlined, IdcardOutlined } from '@ant-design/icons';
import { Link, Navigate, useNavigate } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';

export default function RegisterPage() {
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
      await axiosClient.post('/auth/register', {
        username: values.username.trim(),
        password: values.password,
        fullName: values.fullName.trim(),
        email: values.email?.trim() || null,
        phone: values.phone?.trim() || null,
      });
      message.success('Đăng ký tài khoản thành công! Vui lòng đăng nhập.');
      navigate('/login');
    } catch (err) {
      const apiData = err?.response?.data;
      if (apiData?.data && typeof apiData.data === 'object') {
        const firstFieldError = Object.values(apiData.data)[0];
        setErrorMsg(firstFieldError || apiData.message || 'Đăng ký thất bại');
      } else {
        setErrorMsg(apiData?.message || 'Đăng ký tài khoản thất bại');
      }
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
      <Card style={{ width: '100%', maxWidth: 460, borderRadius: 12 }}>
        <div style={{ textAlign: 'center', marginBottom: 24 }}>
          <Typography.Title level={3} style={{ marginBottom: 4 }}>
            Đăng ký tài khoản BQT
          </Typography.Title>
          <Typography.Text type="secondary">
            Tạo tài khoản mới cho thành viên Ban Quản Trị BlueMoon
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
            rules={[
              { required: true, message: 'Vui lòng nhập tên đăng nhập' },
              { min: 3, max: 50, message: 'Tên đăng nhập từ 3 đến 50 ký tự' },
            ]}
          >
            <Input prefix={<UserOutlined />} placeholder="Nhập tên đăng nhập" size="large" />
          </Form.Item>

          <Form.Item
            label="Họ và tên"
            name="fullName"
            rules={[
              { required: true, message: 'Vui lòng nhập họ và tên' },
              { max: 100, message: 'Họ và tên tối đa 100 ký tự' },
            ]}
          >
            <Input prefix={<IdcardOutlined />} placeholder="Ví dụ: Nguyễn Văn A" size="large" />
          </Form.Item>

          <Form.Item
            label="Email"
            name="email"
            rules={[
              { type: 'email', message: 'Email không đúng định dạng' },
              { max: 100, message: 'Email tối đa 100 ký tự' },
            ]}
          >
            <Input prefix={<MailOutlined />} placeholder="email@bluemoon.vn (không bắt buộc)" size="large" />
          </Form.Item>

          <Form.Item
            label="Số điện thoại"
            name="phone"
            rules={[{ max: 20, message: 'Số điện thoại tối đa 20 ký tự' }]}
          >
            <Input prefix={<PhoneOutlined />} placeholder="09xxxxxxxx (không bắt buộc)" size="large" />
          </Form.Item>

          <Form.Item
            label="Mật khẩu"
            name="password"
            rules={[
              { required: true, message: 'Vui lòng nhập mật khẩu' },
              { min: 6, message: 'Mật khẩu tối thiểu 6 ký tự' },
            ]}
          >
            <Input.Password prefix={<LockOutlined />} placeholder="Tối thiểu 6 ký tự" size="large" />
          </Form.Item>

          <Form.Item
            label="Xác nhận mật khẩu"
            name="confirmPassword"
            dependencies={['password']}
            rules={[
              { required: true, message: 'Vui lòng xác nhận mật khẩu' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('password') === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error('Mật khẩu xác nhận không khớp'));
                },
              }),
            ]}
          >
            <Input.Password prefix={<LockOutlined />} placeholder="Nhập lại mật khẩu" size="large" />
          </Form.Item>

          <Form.Item style={{ marginBottom: 12 }}>
            <Button type="primary" htmlType="submit" size="large" block loading={loading}>
              Đăng ký
            </Button>
          </Form.Item>
        </Form>

        <div style={{ textAlign: 'center' }}>
          <Typography.Text type="secondary">
            Đã có tài khoản? <Link to="/login">Đăng nhập</Link>
          </Typography.Text>
        </div>
      </Card>
    </div>
  );
}
