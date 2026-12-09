import React, { useEffect, useMemo, useState } from 'react';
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
  DeleteOutlined,
  ImportOutlined,
  PlusOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import PageHeader from '../../components/PageHeader';
import axiosClient from '../../api/axiosClient';

const UTILITY_GROUP_LABELS = {
  DIEN: 'Tiền Điện',
  NUOC: 'Tiền Nước',
  INTERNET: 'Tiền Internet',
};

const UTILITY_GROUP_COLORS = {
  DIEN: 'gold',
  NUOC: 'blue',
  INTERNET: 'purple',
};

const formatCurrency = (value) =>
  new Intl.NumberFormat('vi-VN', { style: 'currency', currency: 'VND' }).format(Number(value || 0));

const getCurrentMonth = () => {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  return `${y}-${m}`;
};

export default function UtilityImportPage({ embedded = false, onFeeUpdated } = {}) {
  const [bills, setBills] = useState([]);
  const [apartments, setApartments] = useState([]);
  const [loading, setLoading] = useState(false);

  // Filters
  const [thangNam, setThangNam] = useState('2026-11');
  const [nhomPhi, setNhomPhi] = useState('DIEN');

  // Import modal
  const [importModalOpen, setImportModalOpen] = useState(false);
  const [importing, setImporting] = useState(false);
  const [bulkText, setBulkText] = useState('');
  const [importForm] = Form.useForm();

  const fetchUtilities = async (monthParam = thangNam, groupParam = nhomPhi) => {
    if (!monthParam) return;
    setLoading(true);
    try {
      const params = { thangNam: monthParam };
      if (groupParam) params.nhomPhi = groupParam;
      const res = await axiosClient.get('/utilities', { params });
      setBills(res.data || []);
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể tải danh sách hóa đơn thu hộ');
    } finally {
      setLoading(false);
    }
  };

  const fetchApartments = async () => {
    try {
      const res = await axiosClient.get('/vehicles/apartments');
      setApartments(res.data || []);
    } catch {
      // Ignore if backend is offline
    }
  };

  useEffect(() => {
    fetchUtilities();
    fetchApartments();
  }, []);

  const summary = useMemo(() => {
    const totalDue = bills.reduce((sum, item) => sum + Number(item.soTienPhaiNop || 0), 0);
    const totalPaid = bills.reduce((sum, item) => sum + Number(item.soTienDaNop || 0), 0);
    const paidCount = bills.filter((b) => b.trangThai === 'DA_NOP').length;
    return {
      count: bills.length,
      paidCount,
      totalDue,
      totalPaid,
    };
  }, [bills]);

  const openImportModal = () => {
    setBulkText('');
    importForm.setFieldsValue({
      nhomPhi: nhomPhi || 'DIEN',
      thangNam: thangNam || getCurrentMonth(),
      hanNop: '',
      items: [{ maPhong: undefined, soTien: undefined }],
    });
    setImportModalOpen(true);
  };

  const handleParseBulkText = () => {
    const lines = bulkText
      .split(/\r?\n/)
      .map((line) => line.trim())
      .filter(Boolean);

    if (lines.length === 0) {
      message.warning('Vui lòng nhập dữ liệu theo dạng: MaPhong, SoTien');
      return;
    }

    const parsed = [];
    for (const line of lines) {
      const parts = line.split(/[,;\t]+/).map((p) => p.trim());
      if (parts.length < 2) {
        message.error(`Dòng không hợp lệ: "${line}". Định dạng đúng: P0601, 450000`);
        return;
      }
      const amount = Number(parts[1].replace(/[._\s]/g, ''));
      if (Number.isNaN(amount) || amount < 0) {
        message.error(`Số tiền không hợp lệ ở dòng: "${line}"`);
        return;
      }
      parsed.push({ maPhong: parts[0], soTien: amount });
    }

    importForm.setFieldValue('items', parsed);
    message.success(`Đã phân tích ${parsed.length} dòng vào bảng kê`);
  };

  const handleImportSubmit = async () => {
    try {
      const values = await importForm.validateFields();
      setImporting(true);
      const payload = {
        nhomPhi: values.nhomPhi,
        thangNam: values.thangNam,
        hanNop: values.hanNop ? values.hanNop : null,
        items: values.items,
      };
      const res = await axiosClient.post('/utilities/import', payload);
      message.success(res.message || 'Import bảng kê thu hộ thành công');
      setImportModalOpen(false);
      setThangNam(values.thangNam);
      setNhomPhi(values.nhomPhi);
      fetchUtilities(values.thangNam, values.nhomPhi);
      if (onFeeUpdated) onFeeUpdated();
    } catch (err) {
      if (err?.errorFields) return;
      message.error(err.response?.data?.message || 'Import bảng kê thất bại');
    } finally {
      setImporting(false);
    }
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
      title: 'Tên khoản thu',
      dataIndex: 'tenKhoanThu',
      key: 'tenKhoanThu',
    },
    {
      title: 'Nhóm phí',
      dataIndex: 'nhomPhi',
      key: 'nhomPhi',
      width: 130,
      render: (group) => (
        <Tag color={UTILITY_GROUP_COLORS[group] || 'default'}>
          {UTILITY_GROUP_LABELS[group] || group}
        </Tag>
      ),
    },
    {
      title: 'Tháng',
      dataIndex: 'thangNam',
      key: 'thangNam',
      width: 100,
    },
    {
      title: 'Hạn nộp',
      dataIndex: 'hanNop',
      key: 'hanNop',
      width: 120,
      render: (d) => d || '—',
    },
    {
      title: 'Số tiền phải nộp',
      dataIndex: 'soTienPhaiNop',
      key: 'soTienPhaiNop',
      width: 160,
      render: (val) => <Typography.Text strong>{formatCurrency(val)}</Typography.Text>,
    },
    {
      title: 'Đã nộp',
      dataIndex: 'soTienDaNop',
      key: 'soTienDaNop',
      width: 150,
      render: (val) => formatCurrency(val),
    },
    {
      title: 'Trạng thái',
      dataIndex: 'trangThai',
      key: 'trangThai',
      width: 120,
      render: (status) => (
        <Tag color={status === 'DA_NOP' ? 'green' : 'orange'}>
          {status === 'DA_NOP' ? 'Đã nộp' : 'Chưa nộp'}
        </Tag>
      ),
    },
  ];

  return (
    <div>
      {!embedded ? (
        <PageHeader
          title="Nhập / Import Thu hộ Điện, Nước, Internet (v2.0)"
          subtitle="Phân hệ TV5 (servicesv2) — Nhập bảng kê thu hộ theo tháng vào công nợ căn hộ"
          extra={
            <Button type="primary" icon={<ImportOutlined />} onClick={openImportModal}>
              Nhập / Import bảng kê
            </Button>
          }
        />
      ) : (
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 16, flexWrap: 'wrap', gap: 8 }}>
          <Typography.Text type="secondary">
            Quản lý & import bảng kê thu hộ hàng tháng: <Tag color="gold">Điện</Tag> <Tag color="blue">Nước</Tag> <Tag color="purple">Internet</Tag>
          </Typography.Text>
          <Button type="primary" icon={<ImportOutlined />} onClick={openImportModal}>
            Nhập / Import bảng kê
          </Button>
        </div>
      )}

      <Row gutter={16} style={{ marginBottom: 16 }}>
        <Col xs={24} sm={6}>
          <Card size="small">
            <Statistic title="Số hóa đơn" value={summary.count} />
          </Card>
        </Col>
        <Col xs={24} sm={6}>
          <Card size="small">
            <Statistic title="Đã thanh toán" value={`${summary.paidCount} / ${summary.count}`} />
          </Card>
        </Col>
        <Col xs={24} sm={6}>
          <Card size="small">
            <Statistic title="Tổng phải thu" value={formatCurrency(summary.totalDue)} />
          </Card>
        </Col>
        <Col xs={24} sm={6}>
          <Card size="small">
            <Statistic title="Tổng đã thu" value={formatCurrency(summary.totalPaid)} />
          </Card>
        </Col>
      </Row>

      <Card size="small" style={{ marginBottom: 16 }}>
        <Space wrap>
          <Input
            type="month"
            value={thangNam}
            onChange={(e) => setThangNam(e.target.value)}
            style={{ width: 170 }}
          />
          <Select
            placeholder="Nhóm phí (Tất cả)"
            value={nhomPhi}
            onChange={(val) => setNhomPhi(val)}
            style={{ width: 190 }}
            allowClear
            options={[
              { value: 'DIEN', label: UTILITY_GROUP_LABELS.DIEN },
              { value: 'NUOC', label: UTILITY_GROUP_LABELS.NUOC },
              { value: 'INTERNET', label: UTILITY_GROUP_LABELS.INTERNET },
            ]}
          />
          <Button
            type="primary"
            icon={<SearchOutlined />}
            onClick={() => fetchUtilities(thangNam, nhomPhi)}
          >
            Xem bảng kê
          </Button>
          <Button
            icon={<ReloadOutlined />}
            onClick={() => {
              setNhomPhi(undefined);
              fetchUtilities(thangNam, undefined);
            }}
          >
            Xem tất cả nhóm
          </Button>
        </Space>
      </Card>

      <Card>
        <Table
          rowKey="id"
          columns={columns}
          dataSource={bills}
          loading={loading}
          pagination={{ pageSize: 10, showSizeChanger: true }}
        />
      </Card>

      <Modal
        title="Import bảng kê thu hộ (Điện / Nước / Internet)"
        open={importModalOpen}
        onOk={handleImportSubmit}
        onCancel={() => setImportModalOpen(false)}
        confirmLoading={importing}
        okText="Lưu bảng kê"
        cancelText="Hủy"
        width={760}
      >
        <Form form={importForm} layout="vertical">
          <Row gutter={12}>
            <Col span={8}>
              <Form.Item
                label="Nhóm phí"
                name="nhomPhi"
                rules={[{ required: true, message: 'Chọn nhóm phí' }]}
              >
                <Select
                  options={[
                    { value: 'DIEN', label: UTILITY_GROUP_LABELS.DIEN },
                    { value: 'NUOC', label: UTILITY_GROUP_LABELS.NUOC },
                    { value: 'INTERNET', label: UTILITY_GROUP_LABELS.INTERNET },
                  ]}
                />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item
                label="Tháng/Năm"
                name="thangNam"
                rules={[{ required: true, message: 'Chọn tháng/năm' }]}
              >
                <Input type="month" />
              </Form.Item>
            </Col>
            <Col span={8}>
              <Form.Item label="Hạn nộp" name="hanNop">
                <Input type="date" />
              </Form.Item>
            </Col>
          </Row>

          <Card size="small" title="Dán nhanh từ Excel / CSV (tùy chọn)" style={{ marginBottom: 16 }}>
            <Input.TextArea
              rows={3}
              value={bulkText}
              onChange={(e) => setBulkText(e.target.value)}
              placeholder={'Mỗi dòng 1 hộ: MaPhong, SoTien\nVí dụ:\nP0601, 520000\nP1001, 410000'}
            />
            <Button size="small" style={{ marginTop: 8 }} onClick={handleParseBulkText}>
              Phân tích dữ liệu vào danh sách bên dưới
            </Button>
          </Card>

          <Divider orientation="left" style={{ marginTop: 0 }}>
            Chi tiết từng căn hộ
          </Divider>

          <Form.List name="items">
            {(fields, { add, remove }) => (
              <>
                {fields.map(({ key, name, ...restField }) => (
                  <Row gutter={8} key={key} align="middle" style={{ marginBottom: 8 }}>
                    <Col span={11}>
                      <Form.Item
                        {...restField}
                        name={[name, 'maPhong']}
                        rules={[{ required: true, message: 'Chọn mã phòng' }]}
                        style={{ marginBottom: 0 }}
                      >
                        {apartments.length > 0 ? (
                          <Select
                            showSearch
                            placeholder="Chọn mã phòng"
                            optionFilterProp="label"
                            options={apartments.map((a) => ({
                              value: a.maPhong,
                              label: `${a.maPhong} (Tầng ${a.tang})`,
                            }))}
                          />
                        ) : (
                          <Input placeholder="Mã phòng (VD: P0601)" />
                        )}
                      </Form.Item>
                    </Col>
                    <Col span={10}>
                      <Form.Item
                        {...restField}
                        name={[name, 'soTien']}
                        rules={[{ required: true, message: 'Nhập số tiền' }]}
                        style={{ marginBottom: 0 }}
                      >
                        <InputNumber
                          min={0}
                          step={10000}
                          style={{ width: '100%' }}
                          placeholder="Số tiền (VNĐ)"
                        />
                      </Form.Item>
                    </Col>
                    <Col span={3}>
                      <Button
                        danger
                        icon={<DeleteOutlined />}
                        disabled={fields.length <= 1}
                        onClick={() => remove(name)}
                      />
                    </Col>
                  </Row>
                ))}
                <Button
                  type="dashed"
                  onClick={() => add()}
                  block
                  icon={<PlusOutlined />}
                  style={{ marginTop: 4 }}
                >
                  Thêm dòng căn hộ
                </Button>
              </>
            )}
          </Form.List>
        </Form>
      </Modal>
    </div>
  );
}
