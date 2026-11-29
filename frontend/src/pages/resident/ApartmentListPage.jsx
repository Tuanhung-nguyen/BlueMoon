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
  InputNumber,
  Drawer,
  Descriptions,
  message,
} from 'antd';
import {
  PlusOutlined,
  EditOutlined,
  EyeOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import PageHeader from '../../components/PageHeader';

const APARTMENT_TYPE_META = {
  KIOT: { label: 'Kiot (Tầng 1)', color: 'purple' },
  TANG_DE: { label: 'Tầng đế (Tầng 2–5)', color: 'geekblue' },
  NHA_O: { label: 'Nhà ở (Tầng 6–29)', color: 'blue' },
  PENTHOUSE: { label: 'Penthouse (Tầng 30)', color: 'gold' },
};

const APARTMENT_STATUS_META = {
  DANG_O: { label: 'Đang ở', color: 'green' },
  TRONG: { label: 'Trống', color: 'default' },
};

const RESIDENT_STATUS_META = {
  THUONG_TRU: { label: 'Thường trú', color: 'green' },
  TAM_TRU: { label: 'Tạm trú', color: 'blue' },
  TAM_VANG: { label: 'Tạm vắng', color: 'orange' },
  DA_CHUYEN_DI: { label: 'Đã chuyển đi', color: 'default' },
};

function getApartmentTypeByFloor(tang) {
  if (!tang) return undefined;
  if (tang === 1) return 'KIOT';
  if (tang >= 2 && tang <= 5) return 'TANG_DE';
  if (tang >= 6 && tang <= 29) return 'NHA_O';
  return 'PENTHOUSE';
}

export default function ApartmentListPage() {
  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(false);

  // Bộ lọc tìm kiếm
  const [filters, setFilters] = useState({
    maPhong: '',
    tang: undefined,
    loaiCanHo: undefined,
    trangThai: undefined,
  });

  // Modal Thêm / Sửa
  const [modalOpen, setModalOpen] = useState(false);
  const [editingApt, setEditingApt] = useState(null);
  const [submitting, setSubmitting] = useState(false);
  const [form] = Form.useForm();

  // Drawer Xem chi tiết
  const [detailOpen, setDetailOpen] = useState(false);
  const [detailLoading, setDetailLoading] = useState(false);
  const [aptDetail, setAptDetail] = useState(null);

  const fetchApartments = async (customFilters = filters) => {
    setLoading(true);
    try {
      const params = {};
      if (customFilters.maPhong?.trim()) params.maPhong = customFilters.maPhong.trim();
      if (customFilters.tang) params.tang = customFilters.tang;
      if (customFilters.loaiCanHo) params.loaiCanHo = customFilters.loaiCanHo;
      if (customFilters.trangThai) params.trangThai = customFilters.trangThai;

      const res = await axiosClient.get('/apartments', { params });
      setApartments(res.data || []);
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể tải danh sách căn hộ');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchApartments();
  }, []);

  const handleResetFilters = () => {
    const empty = { maPhong: '', tang: undefined, loaiCanHo: undefined, trangThai: undefined };
    setFilters(empty);
    fetchApartments(empty);
  };

  const openCreateModal = () => {
    setEditingApt(null);
    form.resetFields();
    form.setFieldsValue({ trangThai: 'TRONG' });
    setModalOpen(true);
  };

  const openEditModal = (record) => {
    setEditingApt(record);
    form.setFieldsValue({
      maPhong: record.maPhong,
      tang: record.tang,
      dienTich: record.dienTich,
      loaiCanHo: record.loaiCanHo,
      trangThai: record.trangThai,
    });
    setModalOpen(true);
  };

  const handleSubmit = async () => {
    try {
      const values = await form.validateFields();
      setSubmitting(true);
      if (editingApt) {
        await axiosClient.put(`/apartments/${editingApt.id}`, values);
        message.success('Cập nhật căn hộ thành công');
      } else {
        await axiosClient.post('/apartments', values);
        message.success('Thêm căn hộ mới thành công');
      }
      setModalOpen(false);
      fetchApartments();
    } catch (err) {
      if (err.response) {
        message.error(err.response.data?.message || 'Có lỗi xảy ra khi lưu căn hộ');
      }
    } finally {
      setSubmitting(false);
    }
  };

  const openDetailDrawer = async (id) => {
    setDetailOpen(true);
    setDetailLoading(true);
    try {
      const res = await axiosClient.get(`/apartments/${id}`);
      setAptDetail(res.data);
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể tải chi tiết căn hộ');
    } finally {
      setDetailLoading(false);
    }
  };

  const columns = [
    {
      title: 'Mã phòng',
      dataIndex: 'maPhong',
      key: 'maPhong',
      render: (text) => <strong>{text}</strong>,
    },
    {
      title: 'Tầng',
      dataIndex: 'tang',
      key: 'tang',
      width: 90,
      render: (tang) => `Tầng ${tang}`,
    },
    {
      title: 'Diện tích (m²)',
      dataIndex: 'dienTich',
      key: 'dienTich',
      width: 130,
      render: (val) => `${val} m²`,
    },
    {
      title: 'Loại căn hộ',
      dataIndex: 'loaiCanHo',
      key: 'loaiCanHo',
      render: (type) => {
        const meta = APARTMENT_TYPE_META[type] || { label: type, color: 'default' };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: 'Chủ hộ',
      dataIndex: 'chuHo',
      key: 'chuHo',
      render: (text) => text || <span style={{ color: '#999' }}>Chưa có</span>,
    },
    {
      title: 'Số nhân khẩu',
      dataIndex: 'soNhanKhau',
      key: 'soNhanKhau',
      width: 120,
      align: 'center',
    },
    {
      title: 'Trạng thái',
      dataIndex: 'trangThai',
      key: 'trangThai',
      width: 110,
      render: (status) => {
        const meta = APARTMENT_STATUS_META[status] || { label: status, color: 'default' };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: 'Thao tác',
      key: 'actions',
      width: 170,
      render: (_, record) => (
        <Space>
          <Button size="small" icon={<EyeOutlined />} onClick={() => openDetailDrawer(record.id)}>
            Chi tiết
          </Button>
          <Button size="small" icon={<EditOutlined />} onClick={() => openEditModal(record)}>
            Sửa
          </Button>
        </Space>
      ),
    },
  ];

  const residentColumns = [
    { title: 'Họ tên', dataIndex: 'hoTen', key: 'hoTen' },
    { title: 'Quan hệ', dataIndex: 'quanHeChuHo', key: 'quanHeChuHo' },
    { title: 'CCCD', dataIndex: 'cccd', key: 'cccd', render: (v) => v || '—' },
    { title: 'SĐT', dataIndex: 'soDienThoai', key: 'soDienThoai', render: (v) => v || '—' },
    {
      title: 'Cư trú',
      dataIndex: 'trangThaiCuTru',
      key: 'trangThaiCuTru',
      render: (st) => {
        const meta = RESIDENT_STATUS_META[st] || { label: st, color: 'default' };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title="Quản lý Căn hộ (Chung cư BlueMoon — 30 tầng)"
        subtitle="Theo dõi thông tin phòng, diện tích, loại căn hộ và danh sách thành viên trong hộ"
        extra={
          <Button type="primary" icon={<PlusOutlined />} onClick={openCreateModal}>
            Thêm căn hộ
          </Button>
        }
      />

      {/* Thanh bộ lọc */}
      <Space wrap style={{ marginBottom: 16 }}>
        <Input
          placeholder="Tìm theo mã phòng (VD: P0601)"
          value={filters.maPhong}
          onChange={(e) => setFilters({ ...filters, maPhong: e.target.value })}
          onPressEnter={() => fetchApartments()}
          style={{ width: 220 }}
          allowClear
        />
        <Select
          placeholder="Chọn tầng"
          value={filters.tang}
          onChange={(val) => setFilters({ ...filters, tang: val })}
          style={{ width: 130 }}
          allowClear
          options={Array.from({ length: 30 }, (_, i) => ({
            value: i + 1,
            label: `Tầng ${i + 1}`,
          }))}
        />
        <Select
          placeholder="Loại căn hộ"
          value={filters.loaiCanHo}
          onChange={(val) => setFilters({ ...filters, loaiCanHo: val })}
          style={{ width: 190 }}
          allowClear
          options={Object.entries(APARTMENT_TYPE_META).map(([value, meta]) => ({
            value,
            label: meta.label,
          }))}
        />
        <Select
          placeholder="Trạng thái"
          value={filters.trangThai}
          onChange={(val) => setFilters({ ...filters, trangThai: val })}
          style={{ width: 140 }}
          allowClear
          options={Object.entries(APARTMENT_STATUS_META).map(([value, meta]) => ({
            value,
            label: meta.label,
          }))}
        />
        <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchApartments()}>
          Tìm kiếm
        </Button>
        <Button icon={<ReloadOutlined />} onClick={handleResetFilters}>
          Làm mới
        </Button>
      </Space>

      {/* Bảng danh sách căn hộ */}
      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={apartments}
        pagination={{ pageSize: 10 }}
      />

      {/* Modal Thêm / Sửa căn hộ */}
      <Modal
        title={editingApt ? `Cập nhật căn hộ ${editingApt.maPhong}` : 'Thêm căn hộ mới'}
        open={modalOpen}
        onOk={handleSubmit}
        onCancel={() => setModalOpen(false)}
        confirmLoading={submitting}
        okText={editingApt ? 'Lưu thay đổi' : 'Tạo mới'}
        cancelText="Hủy"
      >
        <Form form={form} layout="vertical" style={{ marginTop: 12 }}>
          <Form.Item
            name="maPhong"
            label="Mã phòng"
            rules={[{ required: true, message: 'Vui lòng nhập mã phòng (VD: P1002)' }]}
          >
            <Input placeholder="VD: K0102, D0301, P1002, PH3002" />
          </Form.Item>

          <Form.Item
            name="tang"
            label="Tầng (1 – 30)"
            rules={[{ required: true, message: 'Vui lòng nhập số tầng từ 1 đến 30' }]}
          >
            <InputNumber
              min={1}
              max={30}
              style={{ width: '100%' }}
              onChange={(val) => {
                const suggestedType = getApartmentTypeByFloor(val);
                if (suggestedType) {
                  form.setFieldsValue({ loaiCanHo: suggestedType });
                }
              }}
            />
          </Form.Item>

          <Form.Item
            name="loaiCanHo"
            label="Loại căn hộ (tự gợi ý theo tầng BlueMoon)"
            rules={[{ required: true, message: 'Vui lòng chọn loại căn hộ' }]}
          >
            <Select
              options={Object.entries(APARTMENT_TYPE_META).map(([value, meta]) => ({
                value,
                label: meta.label,
              }))}
            />
          </Form.Item>

          <Form.Item
            name="dienTich"
            label="Diện tích (m²)"
            rules={[{ required: true, message: 'Vui lòng nhập diện tích căn hộ' }]}
          >
            <InputNumber min={1} step={0.5} style={{ width: '100%' }} addonAfter="m²" />
          </Form.Item>

          <Form.Item name="trangThai" label="Trạng thái">
            <Select
              options={Object.entries(APARTMENT_STATUS_META).map(([value, meta]) => ({
                value,
                label: meta.label,
              }))}
            />
          </Form.Item>
        </Form>
      </Modal>

      {/* Drawer Xem chi tiết căn hộ + thành viên trong hộ */}
      <Drawer
        title={aptDetail ? `Chi tiết căn hộ ${aptDetail.maPhong}` : 'Chi tiết căn hộ'}
        open={detailOpen}
        onClose={() => setDetailOpen(false)}
        width={640}
        loading={detailLoading}
      >
        {aptDetail && (
          <>
            <Descriptions bordered column={2} size="small" style={{ marginBottom: 20 }}>
              <Descriptions.Item label="Mã phòng">
                <strong>{aptDetail.maPhong}</strong>
              </Descriptions.Item>
              <Descriptions.Item label="Tầng">Tầng {aptDetail.tang}</Descriptions.Item>
              <Descriptions.Item label="Diện tích">{aptDetail.dienTich} m²</Descriptions.Item>
              <Descriptions.Item label="Loại căn hộ">
                {APARTMENT_TYPE_META[aptDetail.loaiCanHo]?.label || aptDetail.loaiCanHo}
              </Descriptions.Item>
              <Descriptions.Item label="Chủ hộ">
                {aptDetail.chuHo || 'Chưa có'}
              </Descriptions.Item>
              <Descriptions.Item label="Trạng thái">
                <Tag color={APARTMENT_STATUS_META[aptDetail.trangThai]?.color}>
                  {APARTMENT_STATUS_META[aptDetail.trangThai]?.label}
                </Tag>
              </Descriptions.Item>
            </Descriptions>

            <h4 style={{ marginBottom: 12 }}>
              Danh sách nhân khẩu đang cư trú ({aptDetail.soNhanKhau})
            </h4>
            <Table
              rowKey="id"
              size="small"
              columns={residentColumns}
              dataSource={aptDetail.danhSachNhanKhau || []}
              pagination={false}
              locale={{ emptyText: 'Căn hộ hiện chưa có nhân khẩu nào' }}
            />
          </>
        )}
      </Drawer>
    </div>
  );
}
