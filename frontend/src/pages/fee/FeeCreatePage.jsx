import React, { useCallback, useEffect, useState } from 'react';
import {
  Button,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Select,
  Space,
  Table,
  Tabs,
  Tag,
  Tooltip,
  message,
} from 'antd';
import {
  CarOutlined,
  DeleteOutlined,
  DollarOutlined,
  EditOutlined,
  FileAddOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useNavigate, useSearchParams } from 'react-router-dom';
import PageHeader from '../../components/PageHeader';
import axiosClient from '../../api/axiosClient';
import VehicleManagementPage from '../servicesv2/VehicleManagementPage';
import UtilityImportPage from '../servicesv2/UtilityImportPage';

const FEE_CATEGORY_META = {
  BAT_BUOC: { label: 'Bắt buộc', color: 'blue' },
  TU_NGUYEN: { label: 'Tự nguyện', color: 'green' },
};

const FEE_GROUP_META = {
  DICH_VU: { label: 'Phí dịch vụ', color: 'cyan' },
  QUAN_LY: { label: 'Phí quản lý', color: 'geekblue' },
  DONG_GOP: { label: 'Đóng góp', color: 'purple' },
  GUI_XE: { label: 'Gửi xe', color: 'orange' },
  DIEN: { label: 'Điện', color: 'gold' },
  NUOC: { label: 'Nước', color: 'blue' },
  INTERNET: { label: 'Internet', color: 'magenta' },
};

const V2_GROUPS = new Set(['GUI_XE', 'DIEN', 'NUOC', 'INTERNET']);
const VALID_TABS = new Set(['fees', 'vehicles', 'utilities']);

function formatCurrency(value) {
  if (value == null) return '0 đ';
  return `${Number(value).toLocaleString('vi-VN')} đ`;
}

export default function FeeCreatePage() {
  const navigate = useNavigate();
  const [searchParams, setSearchParams] = useSearchParams();
  const tabParam = searchParams.get('tab');
  const activeTab = VALID_TABS.has(tabParam) ? tabParam : 'fees';

  const [fees, setFees] = useState([]);
  const [loading, setLoading] = useState(false);
  const [modalOpen, setModalOpen] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [editingFee, setEditingFee] = useState(null);

  const [filters, setFilters] = useState({
    thangNam: '',
    loaiKhoanThu: undefined,
    nhomPhi: undefined,
  });

  const [form] = Form.useForm();
  const selectedCategory = Form.useWatch('loaiKhoanThu', form);
  const selectedGroup = Form.useWatch('nhomPhi', form);

  const handleTabChange = (key) => {
    if (key === 'fees') {
      setSearchParams({});
    } else {
      setSearchParams({ tab: key });
    }
  };

  const fetchFees = useCallback(async (overrideFilters) => {
    const active = overrideFilters || filters;
    setLoading(true);
    try {
      const params = {};
      if (active.thangNam?.trim()) params.thangNam = active.thangNam.trim();
      if (active.loaiKhoanThu) params.loaiKhoanThu = active.loaiKhoanThu;
      if (active.nhomPhi) params.nhomPhi = active.nhomPhi;
      const res = await axiosClient.get('/fees', { params });
      setFees(res.data || []);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không thể tải danh sách khoản thu');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchFees();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const openCreateModal = () => {
    setEditingFee(null);
    form.resetFields();
    form.setFieldsValue({
      loaiKhoanThu: 'BAT_BUOC',
      nhomPhi: 'DICH_VU',
      donGia: 5000,
      thangNam: dayjs().format('YYYY-MM'),
    });
    setModalOpen(true);
  };

  const openEditModal = (record) => {
    setEditingFee(record);
    form.setFieldsValue({
      tenKhoanThu: record.tenKhoanThu,
      loaiKhoanThu: record.loaiKhoanThu,
      nhomPhi: record.nhomPhi,
      donGia: Number(record.donGia || 0),
      thangNam: record.thangNam,
      hanNop: record.hanNop ? dayjs(record.hanNop) : null,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (values) => {
    setSubmitting(true);
    try {
      const payload = {
        tenKhoanThu: values.tenKhoanThu.trim(),
        loaiKhoanThu: values.loaiKhoanThu,
        nhomPhi: values.nhomPhi,
        donGia: values.loaiKhoanThu === 'TU_NGUYEN' ? 0 : Number(values.donGia || 0),
        thangNam: values.thangNam.trim(),
        hanNop: values.hanNop ? values.hanNop.format('YYYY-MM-DD') : null,
      };

      if (editingFee) {
        await axiosClient.put(`/fees/${editingFee.id}`, payload);
        message.success('Cập nhật khoản thu thành công');
      } else {
        await axiosClient.post('/fees', payload);
        message.success('Tạo khoản thu và sinh công nợ thành công');
      }

      setModalOpen(false);
      fetchFees();
    } catch (err) {
      const apiData = err?.response?.data;
      const detail = apiData?.data && typeof apiData.data === 'object' ? Object.values(apiData.data)[0] : null;
      message.error(detail || apiData?.message || 'Thao tác thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleDelete = async (id) => {
    try {
      await axiosClient.delete(`/fees/${id}`);
      message.success('Xóa khoản thu thành công');
      fetchFees();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không thể xóa khoản thu');
    }
  };

  const handleResetFilters = () => {
    const empty = { thangNam: '', loaiKhoanThu: undefined, nhomPhi: undefined };
    setFilters(empty);
    fetchFees(empty);
  };

  const renderUnitPrice = (val, record) => {
    if (record.loaiKhoanThu === 'TU_NGUYEN') return 'Tự nguyện';
    if (record.nhomPhi === 'GUI_XE') return '70k / 1.2tr (theo xe)';
    if (record.nhomPhi === 'DIEN' || record.nhomPhi === 'NUOC' || record.nhomPhi === 'INTERNET') {
      return 'Thu hộ theo bảng kê';
    }
    return `${formatCurrency(val)} / m²`;
  };

  const columns = [
    { title: 'ID', dataIndex: 'id', width: 65 },
    { title: 'Tên khoản thu', dataIndex: 'tenKhoanThu' },
    {
      title: 'Loại',
      dataIndex: 'loaiKhoanThu',
      width: 115,
      render: (val) => {
        const meta = FEE_CATEGORY_META[val] || { label: val, color: 'default' };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: 'Nhóm phí',
      dataIndex: 'nhomPhi',
      width: 120,
      render: (val) => {
        const meta = FEE_GROUP_META[val] || { label: val, color: 'default' };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: 'Đơn giá / Cách tính',
      dataIndex: 'donGia',
      align: 'right',
      render: renderUnitPrice,
    },
    { title: 'Tháng/Năm', dataIndex: 'thangNam', width: 105 },
    {
      title: 'Hạn nộp',
      dataIndex: 'hanNop',
      width: 115,
      render: (val) => (val ? dayjs(val).format('DD/MM/YYYY') : '—'),
    },
    {
      title: 'Tiến độ nộp',
      width: 120,
      render: (_, record) => (
        <Tag color={record.soHoDaNop === record.soHoPhaiNop && record.soHoPhaiNop > 0 ? 'green' : 'default'}>
          {record.soHoDaNop} / {record.soHoPhaiNop} hộ
        </Tag>
      ),
    },
    {
      title: 'Thao tác',
      width: 155,
      render: (_, record) => {
        const hasPaid = record.soHoDaNop > 0;
        return (
          <Space>
            <Tooltip title="Thu tiền / Xem công nợ">
              <Button
                size="small"
                type="primary"
                ghost
                icon={<DollarOutlined />}
                onClick={() => navigate(`/payments?khoanThuId=${record.id}`)}
              />
            </Tooltip>
            <Tooltip title="Sửa khoản thu">
              <Button
                size="small"
                icon={<EditOutlined />}
                onClick={() => openEditModal(record)}
              />
            </Tooltip>
            <Tooltip title={hasPaid ? 'Không thể xóa khi đã có hộ nộp tiền' : 'Xóa khoản thu'}>
              <Popconfirm
                title="Xác nhận xóa khoản thu này?"
                description="Toàn bộ công nợ chưa nộp của khoản thu này sẽ bị xóa."
                onConfirm={() => handleDelete(record.id)}
                okText="Xóa"
                cancelText="Hủy"
                disabled={hasPaid}
              >
                <Button
                  size="small"
                  danger
                  icon={<DeleteOutlined />}
                  disabled={hasPaid}
                />
              </Popconfirm>
            </Tooltip>
          </Space>
        );
      },
    },
  ];

  const isEditingV2 = Boolean(editingFee && V2_GROUPS.has(selectedGroup));

  const feeListContent = (
    <>
      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 12 }}>
        <Space wrap>
          <Input
            placeholder="Tháng năm (VD: 2026-11)"
            value={filters.thangNam}
            onChange={(e) => setFilters((prev) => ({ ...prev, thangNam: e.target.value }))}
            style={{ width: 180 }}
            allowClear
          />
          <Select
            placeholder="Loại khoản thu"
            value={filters.loaiKhoanThu}
            onChange={(val) => setFilters((prev) => ({ ...prev, loaiKhoanThu: val }))}
            style={{ width: 160 }}
            allowClear
            options={[
              { value: 'BAT_BUOC', label: 'Bắt buộc' },
              { value: 'TU_NGUYEN', label: 'Tự nguyện' },
            ]}
          />
          <Select
            placeholder="Nhóm phí"
            value={filters.nhomPhi}
            onChange={(val) => setFilters((prev) => ({ ...prev, nhomPhi: val }))}
            style={{ width: 160 }}
            allowClear
            options={Object.entries(FEE_GROUP_META).map(([value, meta]) => ({
              value,
              label: meta.label,
            }))}
          />
          <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchFees()}>
            Lọc
          </Button>
          <Button icon={<ReloadOutlined />} onClick={handleResetFilters}>
            Đặt lại
          </Button>
        </Space>

        <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal}>
          Tạo khoản thu mới
        </Button>
      </div>

      <Table
        rowKey="id"
        loading={loading}
        dataSource={fees}
        columns={columns}
        pagination={{ pageSize: 10 }}
      />
    </>
  );

  return (
    <div>
      <PageHeader
        title="Quản lý Khoản thu & Dịch vụ (v1.0 + v2.0)"
        subtitle="Gộp toàn bộ phí dịch vụ, quản lý, đóng góp (TV3) cùng phí gửi xe máy/ô tô và thu hộ điện/nước/internet (TV5)"
        extra={
          <Button icon={<DollarOutlined />} onClick={() => navigate('/payments')}>
            Đi tới Thu phí & Công nợ
          </Button>
        }
      />

      <Tabs
        activeKey={activeTab}
        onChange={handleTabChange}
        items={[
          {
            key: 'fees',
            label: (
              <span>
                <FileAddOutlined /> Khoản thu tổng hợp (7 nhóm phí)
              </span>
            ),
            children: feeListContent,
          },
          {
            key: 'vehicles',
            label: (
              <span>
                <CarOutlined /> Phương tiện & Phí gửi xe (Xe máy / Ô tô)
              </span>
            ),
            children: <VehicleManagementPage embedded onFeeUpdated={fetchFees} />,
          },
          {
            key: 'utilities',
            label: (
              <span>
                <ThunderboltOutlined /> Thu hộ Điện / Nước / Internet
              </span>
            ),
            children: <UtilityImportPage embedded onFeeUpdated={fetchFees} />,
          },
        ]}
      />

      <Modal
        title={editingFee ? 'Cập nhật khoản thu' : 'Tạo khoản thu mới'}
        open={modalOpen}
        onCancel={() => setModalOpen(false)}
        footer={null}
        destroyOnClose
      >
        <Form
          form={form}
          layout="vertical"
          onFinish={handleSubmit}
          onValuesChange={(changed) => {
            if (changed.nhomPhi === 'DONG_GOP') {
              form.setFieldsValue({ loaiKhoanThu: 'TU_NGUYEN', donGia: 0 });
            } else if (changed.nhomPhi === 'DICH_VU' || changed.nhomPhi === 'QUAN_LY') {
              form.setFieldsValue({ loaiKhoanThu: 'BAT_BUOC' });
            }
          }}
        >
          <Form.Item
            label="Tên khoản thu"
            name="tenKhoanThu"
            rules={[{ required: true, message: 'Vui lòng nhập tên khoản thu' }]}
          >
            <Input placeholder="Ví dụ: Phí dịch vụ chung cư tháng 12/2026" />
          </Form.Item>

          <Space style={{ width: '100%' }} size="middle">
            <Form.Item
              label="Nhóm phí"
              name="nhomPhi"
              rules={[{ required: true, message: 'Chọn nhóm phí' }]}
              style={{ width: 220 }}
            >
              <Select
                disabled={isEditingV2}
                options={
                  isEditingV2
                    ? Object.entries(FEE_GROUP_META).map(([value, meta]) => ({
                        value,
                        label: `${meta.label} (${value})`,
                      }))
                    : [
                        { value: 'DICH_VU', label: 'Phí dịch vụ (DICH_VU)' },
                        { value: 'QUAN_LY', label: 'Phí quản lý (QUAN_LY)' },
                        { value: 'DONG_GOP', label: 'Đóng góp (DONG_GOP)' },
                      ]
                }
              />
            </Form.Item>

            <Form.Item
              label="Loại khoản thu"
              name="loaiKhoanThu"
              rules={[{ required: true, message: 'Chọn loại khoản thu' }]}
              style={{ width: 220 }}
            >
              <Select
                disabled={isEditingV2}
                options={[
                  { value: 'BAT_BUOC', label: 'Bắt buộc' },
                  { value: 'TU_NGUYEN', label: 'Tự nguyện' },
                ]}
              />
            </Form.Item>
          </Space>

          <Form.Item
            label="Đơn giá (VNĐ / m²)"
            name="donGia"
            rules={[
              {
                validator: (_, val) => {
                  if (selectedCategory === 'TU_NGUYEN' || V2_GROUPS.has(selectedGroup)) {
                    return Promise.resolve();
                  }
                  if (val == null || Number(val) <= 0) {
                    return Promise.reject(new Error('Đơn giá phải lớn hơn 0'));
                  }
                  return Promise.resolve();
                },
              },
            ]}
          >
            <InputNumber
              style={{ width: '100%' }}
              min={0}
              step={1000}
              disabled={selectedCategory === 'TU_NGUYEN' || V2_GROUPS.has(selectedGroup)}
              formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
              parser={(v) => v?.replace(/,/g, '')}
            />
          </Form.Item>

          <Space style={{ width: '100%' }} size="middle">
            <Form.Item
              label="Tháng/Năm (YYYY-MM)"
              name="thangNam"
              rules={[
                { required: true, message: 'Nhập tháng năm' },
                { pattern: /^\d{4}-\d{2}$/, message: 'Định dạng YYYY-MM (VD: 2026-11)' },
              ]}
              style={{ width: 220 }}
            >
              <Input placeholder="2026-11" />
            </Form.Item>

            <Form.Item label="Hạn nộp" name="hanNop" style={{ width: 220 }}>
              <DatePicker style={{ width: '100%' }} format="DD/MM/YYYY" />
            </Form.Item>
          </Space>

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button onClick={() => setModalOpen(false)}>Hủy</Button>
              <Button type="primary" htmlType="submit" loading={submitting}>
                {editingFee ? 'Lưu thay đổi' : 'Tạo khoản thu'}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
