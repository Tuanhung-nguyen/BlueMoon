import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Button,
  Card,
  Col,
  Divider,
  Form,
  Input,
  InputNumber,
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
  CheckCircleOutlined,
  DollarOutlined,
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
  const [loading, setLoading] = useState(false);

  const [filters, setFilters] = useState({
    thangNam: initialThangNam || '',
    khoanThuId: initialKhoanThuId ? Number(initialKhoanThuId) : undefined,
    nhomPhi: initialNhomPhi || undefined,
    maPhong: '',
    trangThai: undefined,
  });

  const [payModalOpen, setPayModalOpen] = useState(false);
  const [selectedPayment, setSelectedPayment] = useState(null);
  const [submitting, setSubmitting] = useState(false);

  const [form] = Form.useForm();
  const watchedAmount = Form.useWatch('soTienDaNop', form);

  const fetchFeeOptions = useCallback(async () => {
    try {
      const res = await axiosClient.get('/fees');
      setFeeOptions(res.data || []);
    } catch {
      // Ignore optional dropdown error
    }
  }, []);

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
    } catch (err) {
      const apiData = err?.response?.data;
      const detail = apiData?.data && typeof apiData.data === 'object' ? Object.values(apiData.data)[0] : null;
      message.error(detail || apiData?.message || 'Xác nhận thu tiền thất bại');
    } finally {
      setSubmitting(false);
    }
  };

  const handleResetFilters = () => {
    const empty = { thangNam: '', khoanThuId: undefined, nhomPhi: undefined, maPhong: '', trangThai: undefined };
    setFilters(empty);
    fetchPayments(empty);
  };

  const qrAmount = Math.max(0, Math.round(Number(watchedAmount || 0)));
  const qrInfo = selectedPayment
    ? encodeURIComponent(`BM ${selectedPayment.maPhong} ${selectedPayment.thangNam}`)
    : '';
  const vietQrUrl = selectedPayment
    ? `https://img.vietqr.io/image/MB-0901234567-compact2.png?amount=${qrAmount}&addInfo=${qrInfo}`
    : '';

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
      width: 110,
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
      width: 110,
      render: (_, record) =>
        record.trangThai === 'CHUA_NOP' ? (
          <Button
            type="primary"
            size="small"
            icon={<DollarOutlined />}
            onClick={() => openPayModal(record)}
          >
            Thu tiền
          </Button>
        ) : (
          <Tag icon={<CheckCircleOutlined />} color="success">
            Hoàn tất
          </Tag>
        ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Thu phí & Quản lý Công nợ hộ gia đình"
        subtitle="Tra cứu công nợ theo tháng / căn hộ và xác nhận thu tiền (TV3 - fee)"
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
        <Input
          placeholder="Tháng năm (VD: 2026-11)"
          value={filters.thangNam}
          onChange={(e) => setFilters((prev) => ({ ...prev, thangNam: e.target.value }))}
          style={{ width: 170 }}
          allowClear
        />
        <Select
          placeholder="Chọn khoản thu"
          value={filters.khoanThuId}
          onChange={(val) => setFilters((prev) => ({ ...prev, khoanThuId: val }))}
          style={{ width: 250 }}
          allowClear
          showSearch
          optionFilterProp="label"
          options={feeOptions.map((f) => ({
            value: f.id,
            label: `${f.tenKhoanThu} (${f.thangNam})`,
          }))}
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

      <Modal
        title={`Xác nhận thu tiền — Phòng ${selectedPayment?.maPhong || ''}`}
        open={payModalOpen}
        onCancel={() => setPayModalOpen(false)}
        footer={null}
        width={640}
        destroyOnClose
      >
        {selectedPayment && (
          <Row gutter={24} align="middle">
            <Col xs={24} md={14}>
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
                  label="Số tiền thu (VNĐ)"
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
                          Number(val) < Number(selectedPayment.soTienPhaiNop)
                        ) {
                          return Promise.reject(new Error('Không được nhỏ hơn số tiền phải nộp'));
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
            </Col>

            <Col xs={24} md={10} style={{ textAlign: 'center' }}>
              <Divider style={{ margin: '8px 0' }}>Mã QR VietQR</Divider>
              <img
                src={vietQrUrl}
                alt="VietQR Payment"
                style={{ width: '100%', maxWidth: 210, borderRadius: 8, border: '1px solid #f0f0f0' }}
              />
              <Typography.Text type="secondary" style={{ display: 'block', fontSize: 12, marginTop: 6 }}>
                Quét mã để chuyển khoản {formatCurrency(qrAmount)}
              </Typography.Text>
            </Col>
          </Row>
        )}
      </Modal>
    </div>
  );
}
