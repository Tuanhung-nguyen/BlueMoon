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

function buildAutoFeeName(nhomPhi, thangNamDayjs) {
  const displayPeriod = thangNamDayjs ? thangNamDayjs.format('MM/YYYY') : 'MM/YYYY';
  switch (nhomPhi) {
    case 'DICH_VU':
      return `Phí dịch vụ chung cư tháng ${displayPeriod}`;
    case 'QUAN_LY':
      return `Phí quản lý chung cư tháng ${displayPeriod}`;
    case 'GUI_XE':
      return `Phí gửi xe tháng ${displayPeriod}`;
    case 'DIEN':
      return `Thu hộ tiền điện tháng ${displayPeriod}`;
    case 'NUOC':
      return `Thu hộ tiền nước tháng ${displayPeriod}`;
    case 'INTERNET':
      return `Thu hộ tiền Internet tháng ${displayPeriod}`;
    default:
      return '';
  }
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
  const selectedGroup = Form.useWatch('nhomPhi', form);
  const selectedMonth = Form.useWatch('thangNam', form);
  const derivedCategory = selectedGroup === 'DONG_GOP' ? 'TU_NGUYEN' : 'BAT_BUOC';
  const autoFeeName = buildAutoFeeName(selectedGroup, selectedMonth);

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
    const defaultMonth = dayjs();
    form.setFieldsValue({
      nhomPhi: 'DICH_VU',
      tenKhoanThu: buildAutoFeeName('DICH_VU', defaultMonth),
      donGia: 5000,
      thangNam: defaultMonth,
    });
    setModalOpen(true);
  };

  const openEditModal = (record) => {
    setEditingFee(record);
    form.setFieldsValue({
      tenKhoanThu: record.tenKhoanThu,
      nhomPhi: record.nhomPhi,
      donGia: Number(record.donGia || 0),
      thangNam: record.thangNam ? dayjs(record.thangNam, 'YYYY-MM') : null,
      hanNop: record.hanNop ? dayjs(record.hanNop) : null,
    });
    setModalOpen(true);
  };

  const handleSubmit = async (values) => {
    setSubmitting(true);
    try {
      const loaiKhoanThu = values.nhomPhi === 'DONG_GOP' ? 'TU_NGUYEN' : 'BAT_BUOC';
      const trimmedName = values.tenKhoanThu ? values.tenKhoanThu.trim() : '';
      const tenKhoanThu =
        trimmedName || buildAutoFeeName(values.nhomPhi, values.thangNam);
      const payload = {
        tenKhoanThu,
        loaiKhoanThu,
        nhomPhi: values.nhomPhi,
        donGia: loaiKhoanThu === 'TU_NGUYEN' ? 0 : Number(values.donGia || 0),
        thangNam: values.thangNam ? values.thangNam.format('YYYY-MM') : '',
        hanNop: values.hanNop ? values.hanNop.format('YYYY-MM-DD') : null,
      };

      if (editingFee) {
        await axiosClient.put(`/fees/${editingFee.id}`, payload);
        message.success('Cập nhật khoản thu thành công');
      } else {
        await axiosClient.post('/fees', payload);
        message.success(
          loaiKhoanThu === 'TU_NGUYEN'
            ? 'Tạo quỹ đóng góp tự nguyện thành công'
            : 'Tạo khoản thu và sinh công nợ thành công'
        );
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
      title: 'Tiến độ / Đã thu',
      width: 145,
      render: (_, record) =>
        record.loaiKhoanThu === 'TU_NGUYEN' ? (
          <Tag color="purple">
            {formatCurrency(record.tongTienDaThu)}
          </Tag>
        ) : (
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
          <DatePicker
            picker="month"
            format="YYYY-MM"
            placeholder="Chọn tháng/năm"
            value={filters.thangNam ? dayjs(filters.thangNam, 'YYYY-MM') : null}
            onChange={(date) =>
              setFilters((prev) => ({
                ...prev,
                thangNam: date ? date.format('YYYY-MM') : '',
              }))
            }
            style={{ width: 165 }}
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
          onValuesChange={(changed, allValues) => {
            if (changed.nhomPhi === 'DONG_GOP') {
              form.setFieldsValue({ donGia: 0, tenKhoanThu: editingFee ? allValues.tenKhoanThu : '' });
            } else if (!editingFee && (changed.nhomPhi || changed.thangNam)) {
              const nextGroup = allValues.nhomPhi;
              if (nextGroup && nextGroup !== 'DONG_GOP') {
                form.setFieldsValue({
                  tenKhoanThu: buildAutoFeeName(nextGroup, allValues.thangNam),
                });
              }
            }
          }}
        >
          <Form.Item
            label="Nhóm phí"
            name="nhomPhi"
            rules={[{ required: true, message: 'Chọn nhóm phí' }]}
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
                      { value: 'DICH_VU', label: 'Phí dịch vụ (Bắt buộc)' },
                      { value: 'QUAN_LY', label: 'Phí quản lý (Bắt buộc)' },
                      { value: 'DONG_GOP', label: 'Đóng góp quỹ (Tự nguyện)' },
                    ]
              }
            />
          </Form.Item>

          <Form.Item
            label={derivedCategory === 'TU_NGUYEN' ? 'Tên quỹ đóng góp' : 'Tên khoản thu (có thể tự sửa)'}
            name="tenKhoanThu"
            rules={
              derivedCategory === 'TU_NGUYEN'
                ? [{ required: true, message: 'Vui lòng nhập tên quỹ đóng góp' }]
                : []
            }
          >
            <Input
              placeholder={
                derivedCategory === 'TU_NGUYEN'
                  ? 'Ví dụ: Quỹ vì người nghèo năm 2026'
                  : autoFeeName || 'Nhập tên khoản thu hoặc để trống để tự sinh'
              }
            />
          </Form.Item>

          <Form.Item
            label="Đơn giá (VNĐ / m²)"
            name="donGia"
            rules={[
              {
                validator: (_, val) => {
                  if (derivedCategory === 'TU_NGUYEN' || V2_GROUPS.has(selectedGroup)) {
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
              disabled={derivedCategory === 'TU_NGUYEN' || V2_GROUPS.has(selectedGroup)}
              formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
              parser={(v) => v?.replace(/,/g, '')}
            />
          </Form.Item>

          <Space style={{ width: '100%' }} size="middle">
            <Form.Item
              label="Tháng/Năm"
              name="thangNam"
              rules={[{ required: true, message: 'Vui lòng chọn tháng/năm' }]}
              style={{ width: 220 }}
            >
              <DatePicker picker="month" format="YYYY-MM" style={{ width: '100%' }} placeholder="Chọn tháng/năm" />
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
