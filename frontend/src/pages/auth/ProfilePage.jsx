import React, { useEffect, useState, useCallback } from 'react';
import {
  Card,
  Tabs,
  Form,
  Input,
  Button,
  Descriptions,
  Tag,
  Table,
  Spin,
  message,
  Space,
} from 'antd';
import { ReloadOutlined } from '@ant-design/icons';
import PageHeader from '../../components/PageHeader';
import axiosClient from '../../api/axiosClient';

const ROLE_LABELS = {
  ADMIN: { text: 'Quản trị viên (ADMIN)', color: 'red' },
  BAN_QUAN_TRI: { text: 'Ban Quản Trị', color: 'blue' },
};

function formatDateTime(value) {
  if (!value) return '—';
  return new Date(value).toLocaleString('vi-VN');
}

export default function ProfilePage() {
  const [user, setUser] = useState(null);
  const [loadingUser, setLoadingUser] = useState(true);
  const [savingProfile, setSavingProfile] = useState(false);
  const [changingPassword, setChangingPassword] = useState(false);
  const [usersList, setUsersList] = useState([]);
  const [loadingUsers, setLoadingUsers] = useState(false);

  const [profileForm] = Form.useForm();
  const [passwordForm] = Form.useForm();

  const fetchCurrentUser = useCallback(async () => {
    setLoadingUser(true);
    try {
      const res = await axiosClient.get('/users/me');
      const currentUser = res.data;
      setUser(currentUser);
      localStorage.setItem('current_user', JSON.stringify(currentUser));
      profileForm.setFieldsValue({
        fullName: currentUser.fullName,
        email: currentUser.email,
        phone: currentUser.phone,
      });
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không thể tải thông tin tài khoản');
    } finally {
      setLoadingUser(false);
    }
  }, [profileForm]);

  const fetchUsersList = useCallback(async () => {
    setLoadingUsers(true);
    try {
      const res = await axiosClient.get('/users');
      setUsersList(res.data || []);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không thể tải danh sách tài khoản');
    } finally {
      setLoadingUsers(false);
    }
  }, []);

  useEffect(() => {
    fetchCurrentUser();
  }, [fetchCurrentUser]);

  useEffect(() => {
    if (user?.role === 'ADMIN') {
      fetchUsersList();
    }
  }, [user?.role, fetchUsersList]);

  const handleUpdateProfile = async (values) => {
    setSavingProfile(true);
    try {
      const res = await axiosClient.put('/users/me', {
        fullName: values.fullName.trim(),
        email: values.email?.trim() || null,
        phone: values.phone?.trim() || null,
      });
      setUser(res.data);
      localStorage.setItem('current_user', JSON.stringify(res.data));
      message.success('Cập nhật thông tin cá nhân thành công');
    } catch (err) {
      const apiData = err?.response?.data;
      const detail = apiData?.data && typeof apiData.data === 'object' ? Object.values(apiData.data)[0] : null;
      message.error(detail || apiData?.message || 'Cập nhật thất bại');
    } finally {
      setSavingProfile(false);
    }
  };

  const handleChangePassword = async (values) => {
    setChangingPassword(true);
    try {
      await axiosClient.put('/users/me/password', {
        oldPassword: values.oldPassword,
        newPassword: values.newPassword,
      });
      passwordForm.resetFields();
      message.success('Đổi mật khẩu thành công');
    } catch (err) {
      const apiData = err?.response?.data;
      const detail = apiData?.data && typeof apiData.data === 'object' ? Object.values(apiData.data)[0] : null;
      message.error(detail || apiData?.message || 'Đổi mật khẩu thất bại');
    } finally {
      setChangingPassword(false);
    }
  };

  const roleMeta = ROLE_LABELS[user?.role] || { text: user?.role || '—', color: 'default' };

  const tabItems = [
    {
      key: 'profile',
      label: 'Cập nhật hồ sơ',
      children: (
        <Form
          form={profileForm}
          layout="vertical"
          onFinish={handleUpdateProfile}
          style={{ maxWidth: 480 }}
        >
          <Form.Item
            label="Họ và tên"
            name="fullName"
            rules={[
              { required: true, message: 'Vui lòng nhập họ và tên' },
              { max: 100, message: 'Tối đa 100 ký tự' },
            ]}
          >
            <Input placeholder="Nhập họ và tên" />
          </Form.Item>

          <Form.Item
            label="Email"
            name="email"
            rules={[
              { type: 'email', message: 'Email không đúng định dạng' },
              { max: 100, message: 'Tối đa 100 ký tự' },
            ]}
          >
            <Input placeholder="Nhập email" />
          </Form.Item>

          <Form.Item
            label="Số điện thoại"
            name="phone"
            rules={[{ max: 20, message: 'Tối đa 20 ký tự' }]}
          >
            <Input placeholder="Nhập số điện thoại" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={savingProfile}>
              Lưu thay đổi
            </Button>
          </Form.Item>
        </Form>
      ),
    },
    {
      key: 'password',
      label: 'Đổi mật khẩu',
      children: (
        <Form
          form={passwordForm}
          layout="vertical"
          onFinish={handleChangePassword}
          style={{ maxWidth: 480 }}
        >
          <Form.Item
            label="Mật khẩu hiện tại"
            name="oldPassword"
            rules={[{ required: true, message: 'Vui lòng nhập mật khẩu hiện tại' }]}
          >
            <Input.Password placeholder="Nhập mật khẩu hiện tại" />
          </Form.Item>

          <Form.Item
            label="Mật khẩu mới"
            name="newPassword"
            rules={[
              { required: true, message: 'Vui lòng nhập mật khẩu mới' },
              { min: 6, message: 'Mật khẩu mới tối thiểu 6 ký tự' },
            ]}
          >
            <Input.Password placeholder="Tối thiểu 6 ký tự" />
          </Form.Item>

          <Form.Item
            label="Xác nhận mật khẩu mới"
            name="confirmPassword"
            dependencies={['newPassword']}
            rules={[
              { required: true, message: 'Vui lòng xác nhận mật khẩu mới' },
              ({ getFieldValue }) => ({
                validator(_, value) {
                  if (!value || getFieldValue('newPassword') === value) {
                    return Promise.resolve();
                  }
                  return Promise.reject(new Error('Mật khẩu xác nhận không khớp'));
                },
              }),
            ]}
          >
            <Input.Password placeholder="Nhập lại mật khẩu mới" />
          </Form.Item>

          <Form.Item>
            <Button type="primary" htmlType="submit" loading={changingPassword}>
              Cập nhật mật khẩu
            </Button>
          </Form.Item>
        </Form>
      ),
    },
  ];

  if (user?.role === 'ADMIN') {
    tabItems.push({
      key: 'users',
      label: 'Danh sách tài khoản BQT',
      children: (
        <Space direction="vertical" style={{ width: '100%' }} size="middle">
          <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
            <Button icon={<ReloadOutlined />} onClick={fetchUsersList} loading={loadingUsers}>
              Làm mới
            </Button>
          </div>
          <Table
            rowKey="id"
            loading={loadingUsers}
            dataSource={usersList}
            pagination={{ pageSize: 10 }}
            columns={[
              { title: 'ID', dataIndex: 'id', width: 70 },
              { title: 'Tên đăng nhập', dataIndex: 'username' },
              { title: 'Họ và tên', dataIndex: 'fullName' },
              { title: 'Email', dataIndex: 'email', render: (v) => v || '—' },
              { title: 'Số điện thoại', dataIndex: 'phone', render: (v) => v || '—' },
              {
                title: 'Vai trò',
                dataIndex: 'role',
                render: (role) => {
                  const meta = ROLE_LABELS[role] || { text: role, color: 'default' };
                  return <Tag color={meta.color}>{meta.text}</Tag>;
                },
              },
              {
                title: 'Ngày tạo',
                dataIndex: 'createdAt',
                render: formatDateTime,
              },
            ]}
          />
        </Space>
      ),
    });
  }

  return (
    <div>
      <PageHeader
        title="Thông tin cá nhân & Đổi mật khẩu"
        subtitle="Quản lý tài khoản Ban Quản Trị (TV1 - auth)"
      />

      {loadingUser ? (
        <div style={{ textAlign: 'center', padding: 48 }}>
          <Spin size="large" />
        </div>
      ) : (
        <Space direction="vertical" size="large" style={{ width: '100%' }}>
          <Card size="small">
            <Descriptions column={{ xs: 1, sm: 2, md: 3 }} size="small">
              <Descriptions.Item label="Tên đăng nhập">
                <strong>{user?.username}</strong>
              </Descriptions.Item>
              <Descriptions.Item label="Vai trò">
                <Tag color={roleMeta.color}>{roleMeta.text}</Tag>
              </Descriptions.Item>
              <Descriptions.Item label="Ngày tạo">
                {formatDateTime(user?.createdAt)}
              </Descriptions.Item>
            </Descriptions>
          </Card>

          <Card>
            <Tabs items={tabItems} />
          </Card>
        </Space>
      )}
    </div>
  );
}
