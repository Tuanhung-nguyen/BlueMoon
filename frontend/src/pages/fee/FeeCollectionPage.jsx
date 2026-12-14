import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Button,
  Card,
  Col,
  DatePicker,
  Form,
  Input,
  InputNumber,
  Modal,
  Popconfirm,
  Row,
  Select,
  Space,
  Statistic,
  Table,
  Tag,
  Tooltip,
  Typography,
  message,
} from 'antd';
import {
  DeleteOutlined,
  DollarOutlined,
  EditOutlined,
  HeartOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import dayjs from 'dayjs';
import { useSearchParams } from 'react-router-dom';
import PageHeader from '../../components/PageHeader';
import axiosClient from '../../api/axiosClient';

const PAYMENT_STATUS_META = {
  CHUA_NOP: { label: 'Chưa nộp', color: 'volcano' },
  DA_NOP: { label: 'Đã nộp', color: 'green' },
};

const FEE_GROUP_META = {
  DICH_VU: { label: 'Dịch vụ', color: 'cyan' },
  QUAN_LY: { label: 'Quản lý', color: 'geekblue' },
  DONG_GOP: { label: 'Đóng góp', color: 'purple' },
  GUI_XE: { label: 'Gửi xe', color: 'orange' },
  DIEN: { label: 'Điện', color: 'gold' },
  NUOC: { label: 'Nước', color: 'blue' },
  INTERNET: { label: 'Internet', color: 'magenta' },
};

function formatCurrency(value) {
  if (value == null) return '0 đ';
  return `${Number(value).toLocaleString('vi-VN')} đ`;
}

export default function FeeCollectionPage() {
  const [searchParams] = useSearchParams();
  const initialKhoanThuId = searchParams.get('khoanThuId');
  const initialNhomPhi = searchParams.get('nhomPhi');
  const initialThangNam = searchParams.get('thangNam');

  const [payments, setPayments] = useState([]);
  const [feeOptions, setFeeOptions] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(false);

  const [filters, setFilters] = useState({
    thangNam: initialThangNam || '',
    khoanThuId: initialKhoanThuId ? Number(initialKhoanThuId) : undefined,
    nhomPhi: initialNhomPhi || undefined,
    maPhong: '',
    trangThai: undefined,
  });

  // Quick pay modal (CHUA_NOP -> DA_NOP)
  const [payModalOpen, setPayModalOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  // Quick voluntary contribution modal (accumulates donations)
  const [voluntaryModalOpen, setVoluntaryModalOpen] = useState(false);
  const [voluntarySubmitting, setVoluntarySubmitting] = useState(false);

  // Unified Create / Edit payment modal (ALL fee types)
  const [upsertModalOpen, setUpsertModalOpen] = useState(false);
  const [editingPayment, setEditingPayment] = useState(null);
  const [upsertSubmitting, setUpsertSubmitting] = useState(false);

  const [form] = Form.useForm();
  const [voluntaryForm] = Form.useForm();
  const [upsertForm] = Form.useForm();

  const watchedUpsertKhoanThuId = Form.useWatch('khoanThuId', upsertForm);
  const watchedUpsertTrangThai = Form.useWatch('trangThai', upsertForm);
  const watchedUpsertRequired = Form.useWatch('soTienPhaiNop', upsertForm);

  const selectedUpsertFee = useMemo(
    () => feeOptions.find((f) => f.id === watchedUpsertKhoanThuId),
    [feeOptions, watchedUpsertKhoanThuId]
  );

  const isUpsertVoluntary = useMemo(() => {
    if (editingPayment) return editingPayment.loaiKhoanThu === 'TU_NGUYEN';
    return selectedUpsertFee?.loaiKhoanThu === 'TU_NGUYEN';
  }, [editingPayment, selectedUpsertFee]);

  const fetchFeeOptions = useCallback(async () => {
    try {
      const [feesRes, aptsRes] = await Promise.all([
        axiosClient.get('/fees'),
        axiosClient.get('/apartments'),
      ]);
      setFeeOptions(feesRes.data || []);
      setApartments(aptsRes.data || []);
    } catch {
      // Ignore optional dropdown error
    }
  }, []);

  const voluntaryFeeOptions = useMemo(
    () => feeOptions.filter((f) => f.loaiKhoanThu === 'TU_NGUYEN'),
    [feeOptions]
  );

  const fetchPayments = useCallback(async (overrideFilters) => {
    const active = overrideFilters || filters;
    setLoading(true);
    try {
      const params = {};
      if (active.thangNam?.trim()) params.thangNam = active.thangNam.trim();
      if (active.khoanThuId) params.khoanThuId = active.khoanThuId;
      if (active.nhomPhi) params.nhomPhi = active.nhomPhi;
      if (active.maPhong?.trim()) params.maPhong = active.maPhong.trim();
      if (active.trangThai) params.trangThai = active.trangThai;

      const res = await axiosClient.get('/payments', { params });
      setPayments(res.data || []);
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không thể tải danh sách công nợ');
    } finally {
      setLoading(false);
    }
  }, [filters]);

  useEffect(() => {
    fetchFeeOptions();
    fetchPayments();
  }, []); // eslint-disable-line react-hooks/exhaustive-deps

  const summary = useMemo(() => {
    const total = payments.length;
    const paid = payments.filter((p) => p.trangThai === 'DA_NOP').length;
    const unpaid = total - paid;
    const totalCollected = payments.reduce((sum, p) => sum + Number(p.soTienDaNop || 0), 0);
    return { total, paid, unpaid, totalCollected };
  }, [payments]);

  // --- Quick Pay ---
  const openPayModal = (record) => {
    setSelectedPayment(record);
    const defaultAmount =
      record.loaiKhoanThu === 'BAT_BUOC' ? Number(record.soTienPhaiNop || 0) : 100000;
    form.setFieldsValue({
      soTienDaNop: defaultAmount,
      nguoiNop: '',
    });
    setPayModalOpen(true);
  };

  const handleConfirmPay = async (values) => {
    if (!selectedPayment) return;
    setSubmitting(true);
    try {
      await axiosClient.put(`/payments/${selectedPayment.id}/pay`, {
        soTienDaNop: Number(values.soTienDaNop),
        nguoiNop: values.nguoiNop.trim(),
      });
      message.success(`Đã xác nhận thu tiền căn hộ ${selectedPayment.maPhong}`);
      setPayModalOpen(false);
      fetchPayments();
      fetchFeeOptions();
    } catch (err) {
      const apiData = err?.response?.data;
      const detail = apiData?.data && typeof apiData.data === 'object' ? Object.values(apiData.data)[0] : null;
      message.error(detail || apiData?.message || 'Xác nhận thu tiền thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  // --- Quick Voluntary Donation ---
  const openVoluntaryModal = () => {
    voluntaryForm.resetFields();
    const defaultFund = voluntaryFeeOptions.find((f) => f.id === filters.khoanThuId) || voluntaryFeeOptions[0];
    voluntaryForm.setFieldsValue({
      khoanThuId: defaultFund?.id,
      soTienDaNop: 100000,
    });
    setVoluntaryModalOpen(true);
  };

  const handleConfirmVoluntary = async (values) => {
    setVoluntarySubmitting(true);
    try {
      await axiosClient.post('/payments/voluntary', {
        khoanThuId: values.khoanThuId,
        canHoId: values.canHoId,
        soTienDaNop: Number(values.soTienDaNop),
        nguoiNop: values.nguoiNop.trim(),
      });
      message.success('Ghi nhận đóng góp tự nguyện thành công');
      setVoluntaryModalOpen(false);
      fetchPayments();
      fetchFeeOptions();
    } catch (err) {
      const apiData = err?.response?.data;
      const detail = apiData?.data && typeof apiData.data === 'object' ? Object.values(apiData.data)[0] : null;
      message.error(detail || apiData?.message || 'Ghi nhận đóng góp thất bại');
    } finally {
      setVoluntarySubmitting(false);
    }
  };

  // --- Unified Create / Edit / Delete (ALL fee types) ---
  const openCreatePaymentModal = () => {
    setEditingPayment(null);
    upsertForm.resetFields();
    const defaultFee = feeOptions.find((f) => f.id === filters.khoanThuId) || feeOptions[0];
    const isVol = defaultFee?.loaiKhoanThu === 'TU_NGUYEN';
    upsertForm.setFieldsValue({
      khoanThuId: defaultFee?.id,
      canHoId: undefined,
      soTienPhaiNop: 0,
      trangThai: isVol ? 'DA_NOP' : 'CHUA_NOP',
      soTienDaNop: isVol ? 100000 : 0,
      nguoiNop: '',
    });
    setUpsertModalOpen(true);
  };

  const openEditPaymentModal = (record) => {
    setEditingPayment(record);
    upsertForm.setFieldsValue({
      khoanThuId: record.khoanThuId,
      canHoId: record.canHoId,
      soTienPhaiNop: Number(record.soTienPhaiNop || 0),
      trangThai: record.trangThai,
      soTienDaNop: Number(record.soTienDaNop || 0),
      nguoiNop: record.nguoiNop || '',
    });
    setUpsertModalOpen(true);
  };

  const handleUpsertValuesChange = (changed, allValues) => {
    if (!editingPayment && (changed.khoanThuId !== undefined || changed.canHoId !== undefined)) {
      const fee = feeOptions.find((f) => f.id === allValues.khoanThuId);
      const apt = apartments.find((a) => a.id === allValues.canHoId);
      if (fee) {
        if (fee.loaiKhoanThu === 'TU_NGUYEN') {
          upsertForm.setFieldsValue({
            soTienPhaiNop: 0,
            trangThai: 'DA_NOP',
            soTienDaNop: allValues.soTienDaNop > 0 ? allValues.soTienDaNop : 100000,
          });
        } else {
          const computed =
            apt && Number(fee.donGia || 0) > 0
              ? Math.round(Number(apt.dienTich || 0) * Number(fee.donGia || 0))
              : Number(allValues.soTienPhaiNop || 0);
          const nextFields = { soTienPhaiNop: computed };
          if (changed.khoanThuId !== undefined) {
            nextFields.trangThai = 'CHUA_NOP';
            nextFields.soTienDaNop = 0;
            nextFields.nguoiNop = '';
          }
          upsertForm.setFieldsValue(nextFields);
        }
      }
    }

    if (changed.soTienPhaiNop !== undefined && !isUpsertVoluntary && allValues.trangThai === 'DA_NOP') {
      upsertForm.setFieldsValue({ soTienDaNop: Number(changed.soTienPhaiNop || 0) });
    }

    if (changed.trangThai === 'DA_NOP') {
      if (!isUpsertVoluntary) {
        upsertForm.setFieldsValue({ soTienDaNop: Number(allValues.soTienPhaiNop || 0) });
      } else {
        const currentPaid = Number(allValues.soTienDaNop || 0);
        if (currentPaid <= 0) {
          upsertForm.setFieldsValue({ soTienDaNop: 100000 });
        }
      }
    } else if (changed.trangThai === 'CHUA_NOP') {
      upsertForm.setFieldsValue({ soTienDaNop: 0, nguoiNop: '' });
    }
  };

  const handleConfirmUpsert = async (values) => {
    setUpsertSubmitting(true);
    try {
      const isPaid = values.trangThai === 'DA_NOP';
      const payload = {
        khoanThuId: values.khoanThuId,
        canHoId: values.canHoId,
        soTienPhaiNop: isUpsertVoluntary ? 0 : Number(values.soTienPhaiNop || 0),
        trangThai: values.trangThai,
        soTienDaNop: isPaid ? Number(values.soTienDaNop || 0) : 0,
        nguoiNop: isPaid ? (values.nguoiNop || '').trim() : null,
      };

      if (editingPayment) {
        await axiosClient.put(`/payments/${editingPayment.id}`, payload);
        message.success(`Đã cập nhật bản ghi phòng ${editingPayment.maPhong}`);
      } else {
        await axiosClient.post('/payments', payload);
        message.success('Tạo bản ghi thu phí / công nợ thành công');
      }

      setUpsertModalOpen(false);
      setEditingPayment(null);
      fetchPayments();
      fetchFeeOptions();
    } catch (err) {
      const apiData = err?.response?.data;
      const detail = apiData?.data && typeof apiData.data === 'object' ? Object.values(apiData.data)[0] : null;
      message.error(detail || apiData?.message || 'Lưu bản ghi thất bại');
    } finally {
      setUpsertSubmitting(false);
    }
  };

  const handleDeletePayment = async (record) => {
    try {
      await axiosClient.delete(`/payments/${record.id}`);
      message.success(`Đã xóa bản ghi của phòng ${record.maPhong}`);
      fetchPayments();
      fetchFeeOptions();
    } catch (err) {
      message.error(err?.response?.data?.message || 'Không thể xóa bản ghi');
    }
  };

  const handleResetFilters = () => {
    const empty = { thangNam: '', khoanThuId: undefined, nhomPhi: undefined, maPhong: '', trangThai: undefined };
    setFilters(empty);
    fetchPayments(empty);
  };

  const columns = [
    { title: 'Phòng', dataIndex: 'maPhong', width: 90, render: (v) => <strong>{v}</strong> },
    { title: 'Khoản thu', dataIndex: 'tenKhoanThu' },
    {
      title: 'Nhóm',
      dataIndex: 'nhomPhi',
      width: 110,
      render: (val) => {
        const meta = FEE_GROUP_META[val] || { label: val, color: 'default' };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    { title: 'Tháng', dataIndex: 'thangNam', width: 90 },
    {
      title: 'Phải nộp',
      dataIndex: 'soTienPhaiNop',
      align: 'right',
      render: (val, record) =>
        record.loaiKhoanThu === 'TU_NGUYEN' ? 'Tự nguyện' : formatCurrency(val),
    },
    {
      title: 'Đã nộp',
      dataIndex: 'soTienDaNop',
      align: 'right',
      render: (val) => formatCurrency(val),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'trangThai',
      width: 105,
      render: (val) => {
        const meta = PAYMENT_STATUS_META[val] || { label: val, color: 'default' };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: 'Người nộp',
      dataIndex: 'nguoiNop',
      render: (val) => val || '—',
    },
    {
      title: 'Ngày nộp',
      dataIndex: 'ngayNop',
      width: 145,
      render: (val) => (val ? dayjs(val).format('DD/MM/YYYY HH:mm') : '—'),
    },
    {
      title: 'Thao tác',
      width: 195,
      render: (_, record) => (
        <Space size={6}>
          {record.trangThai === 'CHUA_NOP' && (
            <Tooltip title="Xác nhận thu tiền">
              <Button
                type="primary"
                size="small"
                icon={<DollarOutlined />}
                onClick={() => openPayModal(record)}
              >
                Thu
              </Button>
            </Tooltip>
          )}
          <Tooltip title="Chỉnh sửa bản ghi">
            <Button
              size="small"
              icon={<EditOutlined />}
              onClick={() => openEditPaymentModal(record)}
            >
              Sửa
            </Button>
          </Tooltip>
          <Tooltip title="Xóa bản ghi">
            <Popconfirm
              title="Xác nhận xóa bản ghi này?"
              description={`Xóa khoản "${record.tenKhoanThu}" của phòng ${record.maPhong}?`}
              onConfirm={() => handleDeletePayment(record)}
              okText="Xóa"
              cancelText="Hủy"
            >
              <Button size="small" danger icon={<DeleteOutlined />} />
            </Popconfirm>
          </Tooltip>
        </Space>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Thu phí & Quản lý Công nợ hộ gia đình"
        subtitle="Tra cứu, tạo mới, chỉnh sửa, xóa và xác nhận thu tiền cho toàn bộ 7 nhóm phí"
        extra={
          <>
            <Button
              icon={<HeartOutlined />}
              onClick={openVoluntaryModal}
              disabled={voluntaryFeeOptions.length === 0}
            >
              Ghi nhận đóng góp
            </Button>
            <Button
              type="primary"
              icon={<PlusOutlined />}
              onClick={openCreatePaymentModal}
              disabled={feeOptions.length === 0}
            >
              Thêm bản ghi thu phí
            </Button>
          </>
        }
      />

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic title="Tổng bản ghi" value={summary.total} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic title="Đã nộp" value={summary.paid} valueStyle={{ color: '#3f8600' }} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic title="Chưa nộp" value={summary.unpaid} valueStyle={{ color: '#cf1322' }} />
          </Card>
        </Col>
        <Col xs={12} sm={6}>
          <Card size="small">
            <Statistic
              title="Tổng đã thu"
              value={summary.totalCollected}
              suffix="đ"
              formatter={(v) => Number(v).toLocaleString('vi-VN')}
            />
          </Card>
        </Col>
      </Row>

      <Space wrap style={{ marginBottom: 16 }}>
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
          placeholder="Nhóm phí"
          value={filters.nhomPhi}
          onChange={(val) => setFilters((prev) => ({ ...prev, nhomPhi: val }))}
          style={{ width: 150 }}
          allowClear
          options={Object.entries(FEE_GROUP_META).map(([value, meta]) => ({
            value,
            label: meta.label,
          }))}
        />
        <Input
          placeholder="Mã phòng (VD: P0601)"
          value={filters.maPhong}
          onChange={(e) => setFilters((prev) => ({ ...prev, maPhong: e.target.value }))}
          style={{ width: 160 }}
          allowClear
        />
        <Select
          placeholder="Trạng thái"
          value={filters.trangThai}
          onChange={(val) => setFilters((prev) => ({ ...prev, trangThai: val }))}
          style={{ width: 140 }}
          allowClear
          options={[
            { value: 'CHUA_NOP', label: 'Chưa nộp' },
            { value: 'DA_NOP', label: 'Đã nộp' },
          ]}
        />
        <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchPayments()}>
          Tra cứu
        </Button>
        <Button icon={<ReloadOutlined />} onClick={handleResetFilters}>
          Đặt lại
        </Button>
      </Space>

      <Table
        rowKey="id"
        loading={loading}
        dataSource={payments}
        columns={columns}
        pagination={{ pageSize: 10 }}
      />

      {/* Modal xác nhận thu tiền nhanh */}
      <Modal
        title={`Xác nhận thu tiền — Phòng ${selectedPayment?.maPhong || ''}`}
        open={payModalOpen}
        onCancel={() => setPayModalOpen(false)}
        footer={null}
        width={480}
        destroyOnClose
      >
        {selectedPayment && (
          <div>
            <Typography.Paragraph style={{ marginBottom: 12 }}>
              <strong>Khoản thu:</strong> {selectedPayment.tenKhoanThu} ({selectedPayment.thangNam})
              <br />
              <strong>Loại:</strong>{' '}
              {selectedPayment.loaiKhoanThu === 'BAT_BUOC'
                ? `Bắt buộc — Phải nộp ${formatCurrency(selectedPayment.soTienPhaiNop)}`
                : 'Đóng góp tự nguyện'}
            </Typography.Paragraph>

            <Form form={form} layout="vertical" onFinish={handleConfirmPay}>
              <Form.Item
                label={
                  selectedPayment.loaiKhoanThu === 'BAT_BUOC'
                    ? 'Số tiền thu (VNĐ — cố định theo công nợ)'
                    : 'Số tiền thu (VNĐ)'
                }
                name="soTienDaNop"
                rules={[
                  { required: true, message: 'Vui lòng nhập số tiền thu' },
                  {
                    validator: (_, val) => {
                      if (val == null || Number(val) <= 0) {
                        return Promise.reject(new Error('Số tiền phải lớn hơn 0'));
                      }
                      if (
                        selectedPayment.loaiKhoanThu === 'BAT_BUOC' &&
                        Number(val) !== Number(selectedPayment.soTienPhaiNop)
                      ) {
                        return Promise.reject(new Error('Khoản bắt buộc phải nộp đúng số tiền phải nộp'));
                      }
                      return Promise.resolve();
                    },
                  },
                ]}
              >
                <InputNumber
                  style={{ width: '100%' }}
                  min={1000}
                  step={10000}
                  disabled={selectedPayment.loaiKhoanThu === 'BAT_BUOC'}
                  formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  parser={(v) => v?.replace(/,/g, '')}
                />
              </Form.Item>

              <Form.Item
                label="Họ tên người nộp"
                name="nguoiNop"
                rules={[{ required: true, message: 'Vui lòng nhập tên người nộp' }]}
              >
                <Input placeholder="Ví dụ: Trần Văn Minh" />
              </Form.Item>

              <Form.Item style={{ marginBottom: 0 }}>
                <Space>
                  <Button onClick={() => setPayModalOpen(false)}>Hủy</Button>
                  <Button type="primary" htmlType="submit" loading={submitting}>
                    Xác nhận đã thu
                  </Button>
                </Space>
              </Form.Item>
            </Form>
          </div>
        )}
      </Modal>

      {/* Modal tạo mới / chỉnh sửa cho TOÀN BỘ bản ghi thu phí & công nợ */}
      <Modal
        title={
          editingPayment
            ? `Chỉnh sửa bản ghi — Phòng ${editingPayment.maPhong}`
            : 'Thêm bản ghi thu phí / công nợ mới'
        }
        open={upsertModalOpen}
        onCancel={() => {
          setUpsertModalOpen(false);
          setEditingPayment(null);
        }}
        footer={null}
        width={520}
        destroyOnClose
      >
        <Form
          form={upsertForm}
          layout="vertical"
          onFinish={handleConfirmUpsert}
          onValuesChange={handleUpsertValuesChange}
        >
          <Form.Item
            label="Khoản thu"
            name="khoanThuId"
            rules={[{ required: true, message: 'Vui lòng chọn khoản thu' }]}
          >
            <Select
              disabled={Boolean(editingPayment)}
              placeholder="Chọn khoản thu"
              showSearch
              optionFilterProp="label"
              options={feeOptions.map((f) => ({
                value: f.id,
                label: `${f.tenKhoanThu} (${f.thangNam}) — ${FEE_GROUP_META[f.nhomPhi]?.label || f.nhomPhi}`,
              }))}
            />
          </Form.Item>

          <Form.Item
            label="Căn hộ"
            name="canHoId"
            rules={[{ required: true, message: 'Vui lòng chọn căn hộ' }]}
          >
            <Select
              disabled={Boolean(editingPayment)}
              placeholder="Chọn mã phòng (VD: P0601)"
              showSearch
              optionFilterProp="label"
              options={apartments.map((a) => ({
                value: a.id,
                label: `${a.maPhong}${a.chuHo ? ` — ${a.chuHo}` : ''} (Tầng ${a.tang}, ${a.dienTich} m²)`,
              }))}
            />
          </Form.Item>

          <Row gutter={12}>
            <Col span={12}>
              <Form.Item
                label="Số tiền phải nộp (VNĐ)"
                name="soTienPhaiNop"
                rules={[
                  {
                    validator: (_, val) => {
                      if (isUpsertVoluntary) return Promise.resolve();
                      if (val == null || Number(val) < 0) {
                        return Promise.reject(new Error('Số tiền không được âm'));
                      }
                      return Promise.resolve();
                    },
                  },
                ]}
              >
                <InputNumber
                  style={{ width: '100%' }}
                  min={0}
                  step={10000}
                  disabled={isUpsertVoluntary || Boolean(editingPayment)}
                  formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  parser={(v) => v?.replace(/,/g, '')}
                />
              </Form.Item>
            </Col>

            <Col span={12}>
              <Form.Item
                label="Trạng thái"
                name="trangThai"
                rules={[{ required: true, message: 'Chọn trạng thái' }]}
              >
                <Select
                  options={
                    isUpsertVoluntary
                      ? [{ value: 'DA_NOP', label: 'Đã nộp' }]
                      : [
                          { value: 'CHUA_NOP', label: 'Chưa nộp' },
                          { value: 'DA_NOP', label: 'Đã nộp' },
                        ]
                  }
                />
              </Form.Item>
            </Col>
          </Row>

          {watchedUpsertTrangThai === 'DA_NOP' && (
            <>
              <Form.Item
                label={
                  !isUpsertVoluntary
                    ? 'Số tiền đã nộp (VNĐ — cố định bằng số phải nộp)'
                    : 'Số tiền đã nộp (VNĐ)'
                }
                name="soTienDaNop"
                rules={[
                  { required: true, message: 'Vui lòng nhập số tiền đã nộp' },
                  {
                    validator: (_, val) => {
                      if (val == null || Number(val) <= 0) {
                        return Promise.reject(new Error('Số tiền phải lớn hơn 0'));
                      }
                      if (
                        !isUpsertVoluntary &&
                        Number(watchedUpsertRequired || 0) > 0 &&
                        Number(val) !== Number(watchedUpsertRequired || 0)
                      ) {
                        return Promise.reject(new Error('Khoản bắt buộc phải nộp đúng bằng số tiền phải nộp'));
                      }
                      return Promise.resolve();
                    },
                  },
                ]}
              >
                <InputNumber
                  style={{ width: '100%' }}
                  min={1000}
                  step={10000}
                  disabled={!isUpsertVoluntary}
                  formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
                  parser={(v) => v?.replace(/,/g, '')}
                />
              </Form.Item>

              <Form.Item
                label="Họ tên người nộp"
                name="nguoiNop"
                rules={[{ required: true, message: 'Vui lòng nhập họ tên người nộp' }]}
              >
                <Input placeholder="Ví dụ: Trần Văn Minh" />
              </Form.Item>
            </>
          )}

          <Form.Item style={{ marginBottom: 0, textAlign: 'right' }}>
            <Space>
              <Button
                onClick={() => {
                  setUpsertModalOpen(false);
                  setEditingPayment(null);
                }}
              >
                Hủy
              </Button>
              <Button type="primary" htmlType="submit" loading={upsertSubmitting}>
                {editingPayment ? 'Lưu chỉnh sửa' : 'Tạo bản ghi'}
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>

      {/* Modal ghi nhận nhanh đóng góp tự nguyện (cộng dồn nhiều lần ủng hộ) */}
      <Modal
        title="Ghi nhận đóng góp quỹ tự nguyện"
        open={voluntaryModalOpen}
        onCancel={() => setVoluntaryModalOpen(false)}
        footer={null}
        destroyOnClose
      >
        <Form form={voluntaryForm} layout="vertical" onFinish={handleConfirmVoluntary}>
          <Form.Item
            label="Quỹ đóng góp"
            name="khoanThuId"
            rules={[{ required: true, message: 'Vui lòng chọn quỹ đóng góp' }]}
          >
            <Select
              placeholder="Chọn quỹ tự nguyện"
              showSearch
              optionFilterProp="label"
              options={voluntaryFeeOptions.map((f) => ({
                value: f.id,
                label: `${f.tenKhoanThu} (${f.thangNam})`,
              }))}
            />
          </Form.Item>

          <Form.Item
            label="Căn hộ đóng góp"
            name="canHoId"
            rules={[{ required: true, message: 'Vui lòng chọn căn hộ' }]}
          >
            <Select
              placeholder="Chọn mã phòng (VD: P0601)"
              showSearch
              optionFilterProp="label"
              options={apartments.map((a) => ({
                value: a.id,
                label: `${a.maPhong}${a.chuHo ? ` — ${a.chuHo}` : ''} (Tầng ${a.tang})`,
              }))}
            />
          </Form.Item>

          <Form.Item
            label="Số tiền đóng góp (VNĐ)"
            name="soTienDaNop"
            rules={[
              { required: true, message: 'Vui lòng nhập số tiền đóng góp' },
              {
                validator: (_, val) =>
                  val != null && Number(val) > 0
                    ? Promise.resolve()
                    : Promise.reject(new Error('Số tiền phải lớn hơn 0')),
              },
            ]}
          >
            <InputNumber
              style={{ width: '100%' }}
              min={1000}
              step={10000}
              formatter={(v) => `${v}`.replace(/\B(?=(\d{3})+(?!\d))/g, ',')}
              parser={(v) => v?.replace(/,/g, '')}
            />
          </Form.Item>

          <Form.Item
            label="Họ tên người nộp"
            name="nguoiNop"
            rules={[{ required: true, message: 'Vui lòng nhập tên người nộp' }]}
          >
            <Input placeholder="Ví dụ: Lê Thị Hoa" />
          </Form.Item>

          <Form.Item style={{ marginBottom: 0 }}>
            <Space>
              <Button onClick={() => setVoluntaryModalOpen(false)}>Hủy</Button>
              <Button type="primary" htmlType="submit" loading={voluntarySubmitting}>
                Lưu đóng góp
              </Button>
            </Space>
          </Form.Item>
        </Form>
      </Modal>
    </div>
  );
}
