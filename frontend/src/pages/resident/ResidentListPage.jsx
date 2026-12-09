import React, { useEffect, useState } from 'react';
import {
  Table,
  Button,
  Space,
  Tag,
  Input,
  Select,
  Modal,
  Form,
  message,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  SwapOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import PageHeader from '../../components/PageHeader';

const RESIDENT_STATUS_META = {
  THUONG_TRU: { label: 'Thường trú', color: 'green' },
  TAM_TRU: { label: 'Tạm trú', color: 'blue' },
  TAM_VANG: { label: 'Tạm vắng', color: 'orange' },
  DA_CHUYEN_DI: { label: 'Đã chuyển đi', color: 'default' },
};

const MOVEMENT_TYPE_OPTIONS = [
  { value: 'TAM_TRU', label: 'Đăng ký Tạm trú' },
  { value: 'TAM_VANG', label: 'Khai báo Tạm vắng' },
  { value: 'CHUYEN_DI', label: 'Chuyển đi khỏi chung cư' },
  { value: 'CHUYEN_DEN', label: 'Chuyển đến / Quay lại thường trú' },
];

export default function ResidentListPage() {
  const [residents, setResidents] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(false);

  // Bộ lọc tìm kiếm
  const [filters, setFilters] = useState({
    hoTen: '',
    cccd: '',
    maPhong: '',
    trangThaiCuTru: undefined,
  });

  // Modal Thêm / Sửa nhân khẩu
  const [modalOpen, setModalOpen] = useState(false);
  const [editingResident, setEditingResident] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();

  // Modal Khai báo biến động
  const [movementModalOpen, setMovementModalOpen] = useState(false);
  const [selectedResident, setSelectedResident] = useState(null);
  const [movementSubmitting, setMovementSubmitting] = useState(false);
  const [movementForm] = Form.useForm();

  const fetchResidents = async (customFilters = filters) => {
    setLoading(true);
    try {
      const params = {};
      if (customFilters.hoTen?.trim()) params.hoTen = customFilters.hoTen.trim();
      if (customFilters.cccd?.trim()) params.cccd = customFilters.cccd.trim();
      if (customFilters.maPhong?.trim()) params.maPhong = customFilters.maPhong.trim();
      if (customFilters.trangThaiCuTru) params.trangThaiCuTru = customFilters.trangThaiCuTru;

      const res = await axiosClient.get('/residents', { params });
      setResidents(res.data || []);
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể tải danh sách nhân khẩu');
    } finally {
      setLoading(false);
    }
  };

  const fetchApartments = async () => {
    try {
      const res = await axiosClient.get('/apartments');
      setApartments(res.data || []);
    } catch {
      // Bỏ qua nếu chưa tải được danh sách căn hộ
    }
  };

  useEffect(() => {
    fetchResidents();
    fetchApartments();
  }, []);

  const handleResetFilters = () => {
    const empty = { hoTen: '', cccd: '', maPhong: '', trangThaiCuTru: undefined };
    setFilters(empty);
    fetchResidents(empty);
  };

  const openCreateModal = () => {
    setEditingResident(null);
    form.resetFields();
    form.setFieldsValue({ gioiTinh: 'Nam', trangThaiCuTru: 'THUONG_TRU' });
    setModalOpen(true);
  };

  const openEditModal = (record) => {
    setEditingResident(record);
    form.setFieldsValue({
      canHoId: record.canHoId,
      hoTen: record.hoTen,
      ngaySinh: record.ngaySinh || '',
      gioiTinh: record.gioiTinh || 'Nam',
      cccd: record.cccd || '',
      soDienThoai: record.soDienThoai || '',
      quanHeChuHo: record.quanHeChuHo,
      trangThaiCuTru: record.trangThaiCuTru,
    });
    setModalOpen(true);
  };

  const handleSubmitResident = async () => {
    try {
      const values = await form.validateFields();
      const payload = {
        ...values,
        ngaySinh: values.ngaySinh || null,
        cccd: values.cccd?.trim() || null,
        soDienThoai: values.soDienThoai?.trim() || null,
      };
      setSubmitting(true);
      if (editingResident) {
        await axiosClient.put(`/residents/${editingResident.id}`, payload);
        message.success('Cập nhật nhân khẩu thành công');
      } else {
        await axiosClient.post('/residents', payload);
        message.success('Thêm nhân khẩu thành công (đã tự động cập nhật căn hộ & lịch sử)');
      }
      setModalOpen(false);
      fetchResidents();
    } catch (err) {
      if (err.response) {
        message.error(err.response.data?.message || 'Có lỗi xảy ra khi lưu nhân khẩu');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const openMovementModal = (record) => {
    setSelectedResident(record);
    movementForm.resetFields();
    const today = new Date().toISOString().slice(0, 10);
    movementForm.setFieldsValue({
      loaiBienDong: 'TAM_VANG',
      ngayBatDau: today,
    });
    setMovementModalOpen(true);
  };

  const handleSubmitMovement = async () => {
    try {
      const values = await movementForm.validateFields();
      const payload = {
        ...values,
        ngayKetThuc: values.ngayKetThuc || null,
        ghiChu: values.ghiChu?.trim() || null,
      };
      setMovementSubmitting(true);
      await axiosClient.post(`/residents/${selectedResident.id}/movements`, payload);
      message.success('Khai báo biến động cư trú thành công');
      setMovementModalOpen(false);
      fetchResidents();
    } catch (err) {
      if (err.response) {
        message.error(err.response.data?.message || 'Không thể khai báo biến động');
      }
    } finally {
      setMovementSubmitting(false);
    }
  };

  const columns = [
    {
      title: 'Mã phòng',
      dataIndex: 'maPhong',
      key: 'maPhong',
      width: 100,
      render: (text) => <strong>{text}</strong>,
    },
    {
      title: 'Họ và tên',
      dataIndex: 'hoTen',
      key: 'hoTen',
    },
    {
      title: 'Ngày sinh',
      dataIndex: 'ngaySinh',
      key: 'ngaySinh',
      width: 115,
      render: (v) => v || '—',
    },
    {
      title: 'Giới tính',
      dataIndex: 'gioiTinh',
      key: 'gioiTinh',
      width: 90,
      render: (v) => v || '—',
    },
    {
      title: 'CCCD',
      dataIndex: 'cccd',
      key: 'cccd',
      width: 135,
      render: (v) => v || <span style={{ color: '#999' }}>Chưa có</span>,
    },
    {
      title: 'Số điện thoại',
      dataIndex: 'soDienThoai',
      key: 'soDienThoai',
      width: 120,
      render: (v) => v || '—',
    },
    {
      title: 'Quan hệ chủ hộ',
      dataIndex: 'quanHeChuHo',
      key: 'quanHeChuHo',
      width: 125,
    },
    {
      title: 'Trạng thái cư trú',
      dataIndex: 'trangThaiCuTru',
      key: 'trangThaiCuTru',
      width: 135,
      render: (status) => {
        const meta = RESIDENT_STATUS_META[status] || { label: status, color: 'default' };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 195,
      render: (_, record) => (
        <Space>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEditModal(record)}>
            Sửa
          </Button>
          <Button
            size="small"
            type="primary"
            ghost
            icon={<SwapOutlined />}
            onClick={() => openMovementModal(record)}
          >
            Biến động
          </Button>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Quản lý Nhân khẩu"
        subtitle="Tra cứu thông tin cư dân, thêm nhân khẩu mới và khai báo tạm trú / tạm vắng / chuyển đi"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal}>
            Thêm nhân khẩu
          </Button>
        }
      />

      {/* Thanh bộ lọc */}
      <Space wrap style={{ marginBottom: 16 }}>
        <Input
          placeholder="Tìm theo họ tên"
          value={filters.hoTen}
          onChange={(e) => setFilters({ ...filters, hoTen: e.target.value })}
          onPressEnter={() => fetchResidents()}
          style={{ width: 190 }}
          allowClear
        />
        <Input
          placeholder="Tìm theo CCCD"
          value={filters.cccd}
          onChange={(e) => setFilters({ ...filters, cccd: e.target.value })}
          onPressEnter={() => fetchResidents()}
          style={{ width: 160 }}
          allowClear
        />
        <Input
          placeholder="Mã phòng (VD: P0601)"
          value={filters.maPhong}
          onChange={(e) => setFilters({ ...filters, maPhong: e.target.value })}
          onPressEnter={() => fetchResidents()}
          style={{ width: 160 }}
          allowClear
        />
        <Select
          placeholder="Trạng thái cư trú"
          value={filters.trangThaiCuTru}
          onChange={(val) => setFilters({ ...filters, trangThaiCuTru: val })}
          style={{ width: 165 }}
          allowClear
          options={Object.entries(RESIDENT_STATUS_META).map(([value, meta]) => ({
            value,
            label: meta.label,
          }))}
        />
        <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchResidents()}>
          Tìm kiếm
        </Button>
        <Button icon={<ReloadOutlined />} onClick={handleResetFilters}>
          Làm mới
        </Button>
      </Space>

      {/* Bảng nhân khẩu */}
      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={residents}
        pagination={{ pageSize: 10 }}
        scroll={{ x: 1050 }}
      />

      {/* Modal Thêm / Sửa nhân khẩu */}
      <Modal
        title={editingResident ? `Cập nhật nhân khẩu: ${editingResident.hoTen}` : 'Thêm nhân khẩu mới'}
        open={modalOpen}
        onOk={handleSubmitResident}
        onCancel={() => setModalOpen(false)}
        confirmLoading={submitting}
        okText={editingResident ? 'Lưu thay đổi' : 'Thêm mới'}
        cancelText="Hủy"
      >
        <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
          <Form.Item
            name="canHoId"
            label="Căn hộ"
            rules={[{ required: true, message: 'Vui lòng chọn căn hộ' }]}
          >
            <Select
              showSearch
              optionFilterProp="label"
              placeholder="Chọn mã phòng"
              options={apartments.map((apt) => ({
                value: apt.id,
                label: `${apt.maPhong} — Tầng ${apt.tang} (${apt.dienTich} m²)`,
              }))}
            />
          </Form.Item>

          <Form.Item
            name="hoTen"
            label="Họ và tên"
            rules={[{ required: true, message: 'Vui lòng nhập họ tên' }]}
          >
            <Input placeholder="VD: Nguyễn Văn A" />
          </Form.Item>

          <Space style={{ display: 'flex' }} size={12}>
            <Form.Item name="ngaySinh" label="Ngày sinh" style={{ flex: 1 }}>
              <Input type="date" />
            </Form.Item>
            <Form.Item name="gioiTinh" label="Giới tính" style={{ width: 130 }}>
              <Select
                options={[
                  { value: 'Nam', label: 'Nam' },
                  { value: 'Nữ', label: 'Nữ' },
                  { value: 'Khác', label: 'Khác' },
                ]}
              />
            </Form.Item>
          </Space>

          <Space style={{ display: 'flex' }} size={12}>
            <Form.Item name="cccd" label="CCCD (để trống nếu là trẻ em)" style={{ flex: 1 }}>
              <Input placeholder="12 chữ số" />
            </Form.Item>
            <Form.Item name="soDienThoai" label="Số điện thoại" style={{ flex: 1 }}>
              <Input placeholder="VD: 0912345678" />
            </Form.Item>
          </Space>

          <Space style={{ display: 'flex' }} size={12}>
            <Form.Item
              name="quanHeChuHo"
              label="Quan hệ với chủ hộ"
              rules={[{ required: true, message: 'Vui lòng nhập quan hệ' }]}
              style={{ flex: 1 }}
            >
              <Input placeholder="VD: Chủ hộ, Vợ, Con..." />
            </Form.Item>
            <Form.Item name="trangThaiCuTru" label="Trạng thái cư trú" style={{ flex: 1 }}>
              <Select
                options={Object.entries(RESIDENT_STATUS_META).map(([value, meta]) => ({
                  value,
                  label: meta.label,
                }))}
              />
            </Form.Item>
          </Space>
        </Form>
      </Modal>

      {/* Modal Khai báo biến động cư trú */}
      <Modal
        title={
          selectedResident
            ? `Khai báo biến động: ${selectedResident.hoTen} (${selectedResident.maPhong})`
            : 'Khai báo biến động'
        }
        open={movementModalOpen}
        onOk={handleSubmitMovement}
        onCancel={() => setMovementModalOpen(false)}
        confirmLoading={movementSubmitting}
        okText="Lưu khai báo"
        cancelText="Hủy"
      >
        <Form form={movementForm} layout="vertical" style={{ marginTop: 12 }}>
          <Form.Item
            name="loaiBienDong"
            label="Loại biến động"
            rules={[{ required: true, message: 'Vui lòng chọn loại biến động' }]}
          >
            <Select options={MOVEMENT_TYPE_OPTIONS} />
          </Form.Item>

          <Space style={{ display: 'flex' }} size={12}>
            <Form.Item
              name="ngayBatDau"
              label="Ngày bắt đầu"
              rules={[{ required: true, message: 'Vui lòng chọn ngày bắt đầu' }]}
              style={{ flex: 1 }}
            >
              <Input type="date" />
            </Form.Item>
            <Form.Item name="ngayKetThuc" label="Ngày kết thúc (nếu có)" style={{ flex: 1 }}>
              <Input type="date" />
            </Form.Item>
          </Space>

          <Form.Item name="ghiChu" label="Ghi chú / Lý do">
            <Input.TextArea rows={3} placeholder="VD: Đi công tác, tạm trú ngắn hạn, chuyển nơi ở..." />
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
