import React, { useEffect, useMemo, useState } from 'react';
import {
  Button,
  Card,
  Col,
  Form,
  Input,
  Modal,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Typography,
  message,
} from 'antd';
import {
  CalculatorOutlined,
  CarOutlined,
  EditOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import PageHeader from '../../components/PageHeader';
import axiosClient from '../../api/axiosClient';

const VEHICLE_TYPE_LABELS = {
  XE_MAY: 'Xe máy (70.000đ/tháng)',
  O_TO: 'Ô tô (1.200.000đ/tháng)',
};

const VEHICLE_STATUS_LABELS = {
  DANG_SU_DUNG: 'Đang sử dụng',
  NGUNG_SU_DUNG: 'Ngừng sử dụng',
};

const formatCurrency = (value) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(value || 0));

const getCurrentMonth = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
};

const getToday = () => new Date().toISOString().slice(0, 10);

export default function VehicleManagementPage({ embedded = false, onFeeUpdated } = {}) {
  const [vehicles, setVehicles] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(false);

  // Filters
  const [filterMaPhong, setFilterMaPhong] = useState('');
  const [filterLoaiXe, setFilterLoaiXe] = useState(undefined);
  const [filterTrangThai, setFilterTrangThai] = useState(undefined);

  // Add / Edit modal
  const [vehicleModalOpen, setVehicleModalOpen] = useState(false);
  const [editingVehicle, setEditingVehicle] = useState(null);
  const [submittingVehicle, setSubmittingVehicle] = useState(false);
  const [vehicleForm] = Form.useForm();

  // Generate parking fee modal
  const [feeModalOpen, setFeeModalOpen] = useState(false);
  const [generatingFee, setGeneratingFee] = useState(false);
  const [feeResult, setFeeResult] = useState(null);
  const [feeForm] = Form.useForm();

  const fetchVehicles = async (overrides = {}) => {
    setLoading(true);
    try {
      const maPhong = overrides.maPhong !== undefined ? overrides.maPhong : filterMaPhong;
      const loaiXe = overrides.loaiXe !== undefined ? overrides.loaiXe : filterLoaiXe;
      const trangThai = overrides.trangThai !== undefined ? overrides.trangThai : filterTrangThai;

      const params = {};
      if (maPhong && maPhong.trim()) params.maPhong = maPhong.trim();
      if (loaiXe) params.loaiXe = loaiXe;
      if (trangThai) params.trangThai = trangThai;

      const res = await axiosClient.get('/vehicles', { params });
      setVehicles(res.data || []);
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể tải danh sách phương tiện');
    } finally {
      setLoading(false);
    }
  };

  const fetchApartments = async () => {
    try {
      const res = await axiosClient.get('/vehicles/apartments');
      setApartments(res.data || []);
    } catch {
      // Ignore if backend is offline during initial render
    }
  };

  useEffect(() => {
    fetchVehicles();
    fetchApartments();
  }, []);

  const summary = useMemo(() => {
    const active = vehicles.filter((v) => v.trangThai === 'DANG_SU_DUNG');
    const motorbikes = active.filter((v) => v.loaiXe === 'XE_MAY').length;
    const cars = active.filter((v) => v.loaiXe === 'O_TO').length;
    const estimatedFee = motorbikes * 70000 + cars * 1200000;
    return {
      totalActive: active.length,
      motorbikes,
      cars,
      estimatedFee,
    };
  }, [vehicles]);

  const openCreateModal = () => {
    setEditingVehicle(null);
    vehicleForm.resetFields();
    vehicleForm.setFieldsValue({
      loaiXe: 'XE_MAY',
      trangThai: 'DANG_SU_DUNG',
      ngayDangKy: getToday(),
    });
    setVehicleModalOpen(true);
  };

  const openEditModal = (record) => {
    setEditingVehicle(record);
    vehicleForm.setFieldsValue({
      maPhong: record.maPhong,
      bienSo: record.bienSo,
      loaiXe: record.loaiXe,
      tenXe: record.tenXe,
      ngayDangKy: record.ngayDangKy,
      trangThai: record.trangThai,
    });
    setVehicleModalOpen(true);
  };

  const handleSaveVehicle = async () => {
    try {
      const values = await vehicleForm.validateFields();
      setSubmittingVehicle(true);

      if (editingVehicle) {
        const res = await axiosClient.put(`/vehicles/${editingVehicle.id}`, values);
        message.success(res.message || 'Cập nhật phương tiện thành công');
      } else {
        const res = await axiosClient.post('/vehicles', values);
        message.success(res.message || 'Thêm phương tiện thành công');
      }
      setVehicleModalOpen(false);
      fetchVehicles();
    } catch (err) {
      if (err?.errorFields) return;
      message.error(err.response?.data?.message || 'Lưu phương tiện thất bại');
    } finally {
      setSubmittingVehicle(false);
    }
  };

  const openFeeModal = () => {
    setFeeResult(null);
    feeForm.setFieldsValue({
      thangNam: getCurrentMonth(),
      hanNop: '',
    });
    setFeeModalOpen(true);
  };

  const handleGenerateFee = async () => {
    try {
      const values = await feeForm.validateFields();
      setGeneratingFee(true);
      const payload = {
        thangNam: values.thangNam,
        hanNop: values.hanNop ? values.hanNop : null,
      };
      const res = await axiosClient.post('/vehicles/generate-fee', payload);
      setFeeResult(res.data);
      message.success(res.message || 'Chốt phí gửi xe thành công');
      if (onFeeUpdated) onFeeUpdated();
    } catch (err) {
      if (err?.errorFields) return;
      message.error(err.response?.data?.message || 'Chốt phí gửi xe thất bại');
    } finally {
      setGeneratingFee(false);
    }
  };

  const handleResetFilters = () => {
    setFilterMaPhong('');
    setFilterLoaiXe(undefined);
    setFilterTrangThai(undefined);
    fetchVehicles({ maPhong: '', loaiXe: undefined, trangThai: undefined });
  };

  const columns = [
    {
      title: 'Mã phòng',
      dataIndex: 'maPhong',
      key: 'maPhong',
      width: 110,
      render: (text) => <Tag color="blue">{text}</Tag>,
    },
    {
      title: 'Tầng',
      dataIndex: 'tang',
      key: 'tang',
      width: 80,
    },
    {
      title: 'Biển số',
      dataIndex: 'bienSo',
      key: 'bienSo',
      width: 150,
      render: (text) => <Typography.Text strong>{text}</Typography.Text>,
    },
    {
      title: 'Loại xe',
      dataIndex: 'loaiXe',
      key: 'loaiXe',
      width: 200,
      render: (type) => (
        <Tag color={type === 'O_TO' ? 'purple' : 'cyan'}>
          {type === 'O_TO' ? 'Ô tô (1.200.000đ)' : 'Xe máy (70.000đ)'}
        </Tag>
      ),
    },
    {
      title: 'Tên / Mô tả xe',
      dataIndex: 'tenXe',
      key: 'tenXe',
      render: (text) => text || '—',
    },
    {
      title: 'Ngày đăng ký',
      dataIndex: 'ngayDangKy',
      key: 'ngayDangKy',
      width: 130,
    },
    {
      title: 'Trạng thái',
      dataIndex: 'trangThai',
      key: 'trangThai',
      width: 150,
      render: (status) => (
        <Tag color={status === 'DANG_SU_DUNG' ? 'green' : 'default'}>
          {VEHICLE_STATUS_LABELS[status] || status}
        </Tag>
      ),
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 110,
      render: (_, record) => (
        <Button
          size="small"
          icon={<EditOutlined />}
          onClick={() => openEditModal(record)}
        >
          Sửa
        </Button>
      ),
    },
  ];

  const feeDetailColumns = [
    { title: 'Mã phòng', dataIndex: 'maPhong', key: 'maPhong' },
    { title: 'Xe máy', dataIndex: 'soXeMay', key: 'soXeMay' },
    { title: 'Ô tô', dataIndex: 'soOTo', key: 'soOTo' },
    {
      title: 'Phí gửi xe',
      dataIndex: 'soTienPhaiNop',
      key: 'soTienPhaiNop',
      render: (v) => formatCurrency(v),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'trangThai',
      key: 'trangThai',
      render: (s) => <Tag color={s === 'DA_NOP' ? 'green' : 'orange'}>{s}</Tag>,
    },
  ];

  return (
    <div>
      {!embedded ? (
        <PageHeader
          title="Quản lý Phương tiện & Tính phí gửi xe (v2.0)"
          subtitle="Phân hệ TV5 (servicesv2) — Xe máy 70.000đ/tháng, Ô tô 1.200.000đ/tháng"
          extra={
            <>
              <Button icon={<CalculatorOutlined />} onClick={openFeeModal}>
                Chốt phí gửi xe tháng
              </Button>
              <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal}>
                Thêm phương tiện
              </Button>
            </>
          }
        />
      ) : (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
          <Typography.Text type="secondary">
            Đơn giá mặc định: <Tag color="cyan">Xe máy: 70.000đ/tháng</Tag> <Tag color="purple">Ô tô: 1.200.000đ/tháng</Tag>
          </Typography.Text>
          <Space>
            <Button icon={<CalculatorOutlined />} onClick={openFeeModal}>
              Chốt phí gửi xe tháng
            </Button>
            <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal}>
              Thêm phương tiện
            </Button>
          </Space>
        </div>
      )}

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={6}>
          <Card size="small">
            <Statistic title="Xe đang sử dụng" value={summary.totalActive} prefix={<CarOutlined />} />
          </Card>
        </Col>
        <Col xs={24} sm={6}>
          <Card size="small">
            <Statistic title="Số xe máy" value={summary.motorbikes} />
          </Card>
        </Col>
        <Col xs={24} sm={6}>
          <Card size="small">
            <Statistic title="Số ô tô" value={summary.cars} />
          </Card>
        </Col>
        <Col xs={24} sm={6}>
          <Card size="small">
            <Statistic title="Ước tính phí / tháng" value={formatCurrency(summary.estimatedFee)} />
          </Card>
        </Col>
      </Row>

      <Card size="small" style={{ marginBottom: 16 }}>
        <Space wrap>
          <Input
            placeholder="Tìm theo mã phòng (VD: P0601)"
            value={filterMaPhong}
            onChange={(e) => setFilterMaPhong(e.target.value)}
            onPressEnter={() => fetchVehicles()}
            style={{ width: 220 }}
            allowClear
          />
          <Select
            placeholder="Loại xe"
            value={filterLoaiXe}
            onChange={(val) => setFilterLoaiXe(val)}
            style={{ width: 210 }}
            allowClear
            options={[
              { value: 'XE_MAY', label: VEHICLE_TYPE_LABELS.XE_MAY },
              { value: 'O_TO', label: VEHICLE_TYPE_LABELS.O_TO },
            ]}
          />
          <Select
            placeholder="Trạng thái"
            value={filterTrangThai}
            onChange={(val) => setFilterTrangThai(val)}
            style={{ width: 170 }}
            allowClear
            options={[
              { value: 'DANG_SU_DUNG', label: VEHICLE_STATUS_LABELS.DANG_SU_DUNG },
              { value: 'NGUNG_SU_DUNG', label: VEHICLE_STATUS_LABELS.NGUNG_SU_DUNG },
            ]}
          />
          <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchVehicles()}>
            Lọc
          </Button>
          <Button icon={<ReloadOutlined />} onClick={handleResetFilters}>
            Làm mới
          </Button>
        </Space>
      </Card>

      <Card>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={vehicles}
          loading={loading}
          pagination={{ pageSize: 10, showSizeChanger: true }}
        />
      </Card>

      {/* Modal Thêm / Sửa phương tiện */}
      <Modal
        title={editingVehicle ? 'Cập nhật phương tiện' : 'Thêm phương tiện mới'}
        open={vehicleModalOpen}
        onOk={handleSaveVehicle}
        onCancel={() => setVehicleModalOpen(false)}
        confirmLoading={submittingVehicle}
        okText={editingVehicle ? 'Cập nhật' : 'Thêm mới'}
        cancelText="Hủy"
      >
        <Form form={vehicleForm} layout="vertical">
          <Form.Item
            label="Căn hộ (Mã phòng)"
            name="maPhong"
            rules={[{ required: true, message: 'Vui lòng chọn hoặc nhập mã phòng' }]}
          >
            {apartments.length > 0 ? (
              <Select
                showSearch
                placeholder="Chọn căn hộ"
                optionFilterProp="label"
                options={apartments.map((a) => ({
                  value: a.maPhong,
                  label: `${a.maPhong} (Tầng ${a.tang})`,
                }))}
              />
            ) : (
              <Input placeholder="Ví dụ: P0601" />
            )}
          </Form.Item>

          <Form.Item
            label="Biển số xe"
            name="bienSo"
            rules={[{ required: true, message: 'Vui lòng nhập biển số xe' }]}
          >
            <Input placeholder="Ví dụ: 29E2-123.45" />
          </Form.Item>

          <Form.Item
            label="Loại xe"
            name="loaiXe"
            rules={[{ required: true, message: 'Vui lòng chọn loại xe' }]}
          >
            <Select
              options={[
                { value: 'XE_MAY', label: VEHICLE_TYPE_LABELS.XE_MAY },
                { value: 'O_TO', label: VEHICLE_TYPE_LABELS.O_TO },
              ]}
            />
          </Form.Item>

          <Form.Item label="Tên / Dòng xe" name="tenXe">
            <Input placeholder="Ví dụ: Honda SH 125i" />
          </Form.Item>

          <Row gutter={12}>
            <Col span={12}>
              <Form.Item label="Ngày đăng ký" name="ngayDangKy">
                <Input type="date" />
              </Form.Item>
            </Col>
            <Col span={12}>
              <Form.Item label="Trạng thái" name="trangThai">
                <Select
                  options={[
                    { value: 'DANG_SU_DUNG', label: VEHICLE_STATUS_LABELS.DANG_SU_DUNG },
                    { value: 'NGUNG_SU_DUNG', label: VEHICLE_STATUS_LABELS.NGUNG_SU_DUNG },
                  ]}
                />
              </Form.Item>
            </Col>
          </Row>
        </Form>
      </Modal>

      {/* Modal Chốt phí gửi xe tháng */}
      <Modal
        title="Chốt phí gửi xe hàng tháng"
        open={feeModalOpen}
        onOk={handleGenerateFee}
        onCancel={() => setFeeModalOpen(false)}
        confirmLoading={generatingFee}
        okText="Chốt phí vào bảng công nợ"
        cancelText="Đóng"
        width={720}
      >
        <Form form={feeForm} layout="inline" style={{ marginBottom: 16 }}>
          <Form.Item
            label="Tháng/Năm"
            name="thangNam"
            rules={[{ required: true, message: 'Chọn tháng cần chốt phí' }]}
          >
            <Input type="month" />
          </Form.Item>
          <Form.Item label="Hạn nộp" name="hanNop">
            <Input type="date" />
          </Form.Item>
        </Form>

        {feeResult && (
          <div>
            <Typography.Paragraph>
              Đã chốt khoản thu <Typography.Text strong>{feeResult.tenKhoanThu}</Typography.Text> cho{' '}
              <Typography.Text strong>{feeResult.soCanHoDuocTinhPhi}</Typography.Text> căn hộ — Tổng tiền:{' '}
              <Typography.Text strong type="success">
                {formatCurrency(feeResult.tongTienPhatSinh)}
              </Typography.Text>
            </Typography.Paragraph>
            <Table
              rowKey="canHoId"
              size="small"
              columns={feeDetailColumns}
              dataSource={feeResult.chiTiet || []}
              pagination={{ pageSize: 5 }}
            />
          </div>
        )}
      </Modal>
    </div>
  );
}
