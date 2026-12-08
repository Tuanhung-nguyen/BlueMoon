import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Alert,
  Button,
  Card,
  Col,
  Progress,
  Row,
  Select,
  Space,
  Spin,
  Statistic,
  Table,
  Tag,
  Typography,
  message,
} from 'antd';
import {
  ArrowRightOutlined,
  CarOutlined,
  CheckCircleOutlined,
  DollarOutlined,
  ExclamationCircleOutlined,
  FileAddOutlined,
  HomeOutlined,
  ReloadOutlined,
  TeamOutlined,
  ThunderboltOutlined,
} from '@ant-design/icons';
import { useNavigate } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import PageHeader from '../../components/PageHeader';
import RevenueGroupChart from './RevenueGroupChart';
import {
  buildYearOptions,
  FEE_GROUP_COLORS,
  formatCurrency,
  MONTH_OPTIONS,
} from './statisticsUtils';

export default function DashboardPage() {
  const navigate = useNavigate();

  const [selectedYear, setSelectedYear] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(null);
  const [availableMonths, setAvailableMonths] = useState([]);
  const [availableYears, setAvailableYears] = useState([]);

  const [loading, setLoading] = useState(true);
  const [summary, setSummary] = useState(null);
  const [revenueByGroup, setRevenueByGroup] = useState([]);
  const [unpaidApartments, setUnpaidApartments] = useState([]);

  const thangNam = useMemo(() => {
    if (!selectedYear || !selectedMonth) return null;
    return `${selectedYear}-${selectedMonth}`;
  }, [selectedYear, selectedMonth]);

  const loadDashboardData = useCallback(async (period) => {
    if (!period) return;
    setLoading(true);
    try {
      const [summaryRes, revenueRes, unpaidRes] = await Promise.all([
        axiosClient.get('/dashboard/summary', { params: { thangNam: period } }),
        axiosClient.get('/statistics/revenue-by-group', { params: { thangNam: period } }),
        axiosClient.get('/statistics/unpaid-apartments', { params: { thangNam: period } }),
      ]);
      setSummary(summaryRes.data);
      setRevenueByGroup(revenueRes.data || []);
      setUnpaidApartments(unpaidRes.data || []);
    } catch (error) {
      message.error(error?.response?.data?.message || 'Không thể tải dữ liệu Dashboard');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    let mounted = true;
    async function initPeriods() {
      try {
        const res = await axiosClient.get('/statistics/periods');
        if (!mounted) return;
        const periods = res.data;
        const latest = periods?.latestThangNam || new Date().toISOString().slice(0, 7);
        const [y, m] = latest.split('-');
        setAvailableMonths(periods?.thangNams || []);
        setAvailableYears(periods?.nams || []);
        setSelectedYear(Number(y));
        setSelectedMonth(m);
      } catch {
        if (!mounted) return;
        const fallback = new Date().toISOString().slice(0, 7);
        const [y, m] = fallback.split('-');
        setSelectedYear(Number(y));
        setSelectedMonth(m);
      }
    }
    initPeriods();
    return () => {
      mounted = false;
    };
  }, []);

  useEffect(() => {
    if (thangNam) {
      loadDashboardData(thangNam);
    }
  }, [thangNam, loadDashboardData]);

  const yearOptions = useMemo(() => buildYearOptions(availableYears), [availableYears]);

  const occupancyRate = useMemo(() => {
    if (!summary || !summary.tongCanHo) return 0;
    return Math.round((summary.canHoDangO / summary.tongCanHo) * 100);
  }, [summary]);

  const feeBreakdown = useMemo(() => {
    const byGroup = Object.fromEntries(
      (revenueByGroup || []).map((item) => [item.nhomPhi, item])
    );
    const sumGroups = (groups) =>
      groups.reduce(
        (acc, g) => {
          const item = byGroup[g];
          return {
            phaiThu: acc.phaiThu + Number(item?.tongPhaiThu || 0),
            daThu: acc.daThu + Number(item?.tongDaThu || 0),
            conNo: acc.conNo + Number(item?.tongConNo || 0),
          };
        },
        { phaiThu: 0, daThu: 0, conNo: 0 }
      );

    return {
      v1: sumGroups(['DICH_VU', 'QUAN_LY', 'DONG_GOP']),
      parking: sumGroups(['GUI_XE']),
      utilities: sumGroups(['DIEN', 'NUOC', 'INTERNET']),
      dien: sumGroups(['DIEN']),
      nuoc: sumGroups(['NUOC']),
      internet: sumGroups(['INTERNET']),
    };
  }, [revenueByGroup]);

  const unpaidColumns = [
    {
      title: 'Căn hộ',
      dataIndex: 'maPhong',
      key: 'maPhong',
      render: (text, record) => (
        <Space direction="vertical" size={0}>
          <Typography.Text strong>{text}</Typography.Text>
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            Tầng {record.tang}
          </Typography.Text>
        </Space>
      ),
    },
    {
      title: 'Chủ hộ',
      dataIndex: 'tenChuHo',
      key: 'tenChuHo',
      render: (val) => val || <Typography.Text type="secondary">Chưa cập nhật</Typography.Text>,
    },
    {
      title: 'Khoản nợ',
      dataIndex: 'soKhoanChuaNop',
      key: 'soKhoanChuaNop',
      align: 'center',
      render: (count) => <Tag color="orange">{count} khoản</Tag>,
    },
    {
      title: 'Số tiền còn nợ',
      dataIndex: 'tongConNo',
      key: 'tongConNo',
      align: 'right',
      render: (val) => (
        <Typography.Text strong style={{ color: '#cf1322' }}>
          {formatCurrency(val)}
        </Typography.Text>
      ),
    },
  ];

  const revenueColumns = [
    {
      title: 'Nhóm phí',
      dataIndex: 'tenNhomPhi',
      key: 'nhomPhi',
      render: (text, record) => (
        <Space>
          <span
            style={{
              display: 'inline-block',
              width: 10,
              height: 10,
              borderRadius: '50%',
              backgroundColor: FEE_GROUP_COLORS[record.nhomPhi] || '#1677ff',
            }}
          />
          <Typography.Text strong>{text}</Typography.Text>
        </Space>
      ),
    },
    {
      title: 'Phải thu',
      dataIndex: 'tongPhaiThu',
      key: 'tongPhaiThu',
      align: 'right',
      render: (val) => formatCurrency(val),
    },
    {
      title: 'Đã thu',
      dataIndex: 'tongDaThu',
      key: 'tongDaThu',
      align: 'right',
      render: (val) => (
        <Typography.Text style={{ color: '#389e0d', fontWeight: 500 }}>
          {formatCurrency(val)}
        </Typography.Text>
      ),
    },
    {
      title: 'Còn nợ',
      dataIndex: 'tongConNo',
      key: 'tongConNo',
      align: 'right',
      render: (val) => (
        <Typography.Text style={{ color: Number(val) > 0 ? '#cf1322' : '#8c8c8c' }}>
          {formatCurrency(val)}
        </Typography.Text>
      ),
    },
    {
      title: 'Hoàn thành',
      dataIndex: 'tyLeHoanThanh',
      key: 'tyLeHoanThanh',
      width: 150,
      render: (rate, record) =>
        record.nhomPhi === 'DONG_GOP' ? (
          <Tag color="green">{record.soHoDaNop} hộ đóng góp</Tag>
        ) : (
          <Progress percent={Number(rate || 0)} size="small" />
        ),
    },
    {
      title: 'Thao tác',
      key: 'action',
      width: 145,
      align: 'right',
      render: (_, record) => {
        const feeTab =
          record.nhomPhi === 'GUI_XE'
            ? 'vehicles'
            : record.nhomPhi === 'DIEN' || record.nhomPhi === 'NUOC' || record.nhomPhi === 'INTERNET'
              ? 'utilities'
              : 'fees';
        return (
          <Space size={4}>
            <Button
              size="small"
              type="link"
              onClick={() => navigate(`/fees?tab=${feeTab}`)}
            >
              Quản lý
            </Button>
            <Button
              size="small"
              type="link"
              onClick={() => navigate(`/payments?nhomPhi=${record.nhomPhi}${thangNam ? `&thangNam=${thangNam}` : ''}`)}
            >
              Thu tiền
            </Button>
          </Space>
        );
      },
    },
  ];

  return (
    <div>
      <PageHeader
        title="Tổng quan hệ thống (Dashboard)"
        subtitle="Theo dõi KPI vận hành tòa nhà BlueMoon và tiến độ thu phí theo 7 nhóm"
        extra={
          <Space wrap>
            {availableMonths.length > 0 && (
              <Select
                style={{ width: 150 }}
                placeholder="Kỳ có dữ liệu"
                value={availableMonths.includes(thangNam) ? thangNam : undefined}
                options={availableMonths.map((m) => ({ value: m, label: `Kỳ ${m}` }))}
                onChange={(val) => {
                  const [y, m] = val.split('-');
                  setSelectedYear(Number(y));
                  setSelectedMonth(m);
                }}
              />
            )}
            <Select
              style={{ width: 115 }}
              value={selectedMonth}
              options={MONTH_OPTIONS}
              onChange={setSelectedMonth}
            />
            <Select
              style={{ width: 110 }}
              value={selectedYear}
              options={yearOptions}
              onChange={setSelectedYear}
            />
            <Button
              icon={<ReloadOutlined />}
              onClick={() => loadDashboardData(thangNam)}
              loading={loading}
            >
              Làm mới
            </Button>
          </Space>
        }
      />

      <Spin spinning={loading}>
        <Row gutter={[16, 16]}>
          <Col xs={24} sm={12} lg={6}>
            <Card hoverable style={{ height: '100%' }}>
              <Statistic
                title="Tổng số căn hộ"
                value={summary?.tongCanHo ?? 0}
                prefix={<HomeOutlined style={{ color: '#1677ff' }} />}
                suffix="căn"
              />
              <div style={{ marginTop: 12 }}>
                <Space size={8} wrap>
                  <Tag color="blue">Đang ở: {summary?.canHoDangO ?? 0}</Tag>
                  <Tag color="default">Trống: {summary?.canHoTrong ?? 0}</Tag>
                </Space>
                <Progress
                  percent={occupancyRate}
                  size="small"
                  style={{ marginTop: 8, marginBottom: 0 }}
                  format={(p) => `Lấp đầy ${p}%`}
                />
              </div>
            </Card>
          </Col>

          <Col xs={24} sm={12} lg={6}>
            <Card hoverable style={{ height: '100%' }}>
              <Statistic
                title="Tổng nhân khẩu đang cư trú"
                value={summary?.tongNhanKhau ?? 0}
                prefix={<TeamOutlined style={{ color: '#13c2c2' }} />}
                suffix="người"
              />
              <div style={{ marginTop: 12 }}>
                <Space size={[6, 6]} wrap>
                  <Tag color="cyan">Thường trú: {summary?.nhanKhauThuongTru ?? 0}</Tag>
                  <Tag color="geekblue">Tạm trú: {summary?.nhanKhauTamTru ?? 0}</Tag>
                  <Tag color="gold">Tạm vắng: {summary?.nhanKhauTamVang ?? 0}</Tag>
                </Space>
              </div>
            </Card>
          </Col>

          <Col xs={24} sm={12} lg={6}>
            <Card hoverable style={{ height: '100%' }} onClick={() => navigate('/fees?tab=vehicles')}>
              <Statistic
                title="Phương tiện đang gửi (v2)"
                value={summary?.tongPhuongTien ?? 0}
                prefix={<CarOutlined style={{ color: '#fa8c16' }} />}
                suffix="xe"
              />
              <div style={{ marginTop: 12 }}>
                <Space size={8} wrap>
                  <Tag color="orange">Xe máy: {summary?.soXeMay ?? 0}</Tag>
                  <Tag color="volcano">Ô tô: {summary?.soOTo ?? 0}</Tag>
                </Space>
              </div>
            </Card>
          </Col>

          <Col xs={24} sm={12} lg={6}>
            <Card hoverable style={{ height: '100%' }}>
              <Statistic
                title={`Tiến độ thu phí bắt buộc (${thangNam || '...'})`}
                value={summary?.tyLeHoanThanh ?? 0}
                precision={2}
                prefix={
                  (summary?.tyLeHoanThanh ?? 0) >= 80 ? (
                    <CheckCircleOutlined style={{ color: '#52c41a' }} />
                  ) : (
                    <DollarOutlined style={{ color: '#1677ff' }} />
                  )
                }
                suffix="%"
              />
              <div style={{ marginTop: 10 }}>
                <Typography.Text style={{ display: 'block', fontSize: 13 }}>
                  Đã thu: <strong style={{ color: '#389e0d' }}>{formatCurrency(summary?.tongDaThu)}</strong>
                </Typography.Text>
                <Typography.Text type="secondary" style={{ display: 'block', fontSize: 12 }}>
                  Phải thu: {formatCurrency(summary?.tongPhaiThu)}
                </Typography.Text>
                <Progress
                  percent={Math.min(Number(summary?.tyLeHoanThanh ?? 0), 100)}
                  size="small"
                  status={(summary?.soHoChuaNop ?? 0) === 0 ? 'success' : 'active'}
                  showInfo={false}
                  style={{ marginTop: 6 }}
                />
              </div>
            </Card>
          </Col>
        </Row>

        <Card
          size="small"
          style={{ marginTop: 16 }}
          title={`Trung tâm Thu phí & Dịch vụ gộp (v1.0 + v2.0 — Kỳ ${thangNam || '...'})`}
          extra={
            <Space>
              <Button size="small" onClick={() => navigate('/fees')}>
                Mở Khoản thu & Dịch vụ
              </Button>
              <Button size="small" type="primary" onClick={() => navigate('/payments')}>
                Thu phí & Gạch nợ
              </Button>
            </Space>
          }
        >
          <Row gutter={[12, 12]}>
            <Col xs={24} md={8}>
              <Card size="small" hoverable onClick={() => navigate('/fees?tab=fees')}>
                <Space direction="vertical" size={4} style={{ width: '100%' }}>
                  <Space style={{ justifyContent: 'space-between', width: '100%' }}>
                    <Typography.Text strong>
                      <FileAddOutlined style={{ color: '#1677ff', marginRight: 6 }} />
                      Phí định kỳ & Đóng góp
                    </Typography.Text>
                    <Tag color="blue">v1.0</Tag>
                  </Space>
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    Dịch vụ, Quản lý, Đóng góp tự nguyện
                  </Typography.Text>
                  <Typography.Text>
                    Phải thu: <strong>{formatCurrency(feeBreakdown.v1.phaiThu)}</strong> · Đã thu:{' '}
                    <strong style={{ color: '#389e0d' }}>{formatCurrency(feeBreakdown.v1.daThu)}</strong>
                  </Typography.Text>
                </Space>
              </Card>
            </Col>

            <Col xs={24} md={8}>
              <Card size="small" hoverable onClick={() => navigate('/fees?tab=vehicles')}>
                <Space direction="vertical" size={4} style={{ width: '100%' }}>
                  <Space style={{ justifyContent: 'space-between', width: '100%' }}>
                    <Typography.Text strong>
                      <CarOutlined style={{ color: '#fa8c16', marginRight: 6 }} />
                      Phí gửi xe (Xe máy & Ô tô)
                    </Typography.Text>
                    <Tag color="orange">Gửi xe</Tag>
                  </Space>
                  <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                    {summary?.soXeMay ?? 0} xe máy (70k) · {summary?.soOTo ?? 0} ô tô (1.2tr)
                  </Typography.Text>
                  <Typography.Text>
                    Phải thu: <strong>{formatCurrency(feeBreakdown.parking.phaiThu)}</strong> · Đã thu:{' '}
                    <strong style={{ color: '#389e0d' }}>{formatCurrency(feeBreakdown.parking.daThu)}</strong>
                  </Typography.Text>
                </Space>
              </Card>
            </Col>

            <Col xs={24} md={8}>
              <Card size="small" hoverable onClick={() => navigate('/fees?tab=utilities')}>
                <Space direction="vertical" size={4} style={{ width: '100%' }}>
                  <Space style={{ justifyContent: 'space-between', width: '100%' }}>
                    <Typography.Text strong>
                      <ThunderboltOutlined style={{ color: '#722ed1', marginRight: 6 }} />
                      Thu hộ Điện / Nước / Internet
                    </Typography.Text>
                    <Tag color="purple">Thu hộ</Tag>
                  </Space>
                  <Space size={4} wrap>
                    <Tag color="gold">Điện: {formatCurrency(feeBreakdown.dien.phaiThu)}</Tag>
                    <Tag color="blue">Nước: {formatCurrency(feeBreakdown.nuoc.phaiThu)}</Tag>
                    <Tag color="purple">Mạng: {formatCurrency(feeBreakdown.internet.phaiThu)}</Tag>
                  </Space>
                  <Typography.Text>
                    Tổng phải thu: <strong>{formatCurrency(feeBreakdown.utilities.phaiThu)}</strong> · Đã thu:{' '}
                    <strong style={{ color: '#389e0d' }}>{formatCurrency(feeBreakdown.utilities.daThu)}</strong>
                  </Typography.Text>
                </Space>
              </Card>
            </Col>
          </Row>
        </Card>

        {summary && Number(summary.tongConNo) > 0 && (
          <Alert
            style={{ marginTop: 16 }}
            type="warning"
            showIcon
            icon={<ExclamationCircleOutlined />}
            message={
              <span>
                Kỳ <strong>{thangNam}</strong> hiện còn{' '}
                <strong>{summary.soHoChuaNop} căn hộ</strong> chưa hoàn tất nghĩa vụ phí với tổng
                dư nợ <strong style={{ color: '#cf1322' }}>{formatCurrency(summary.tongConNo)}</strong>.
              </span>
            }
            action={
              <Button
                size="small"
                type="primary"
                ghost
                onClick={() => navigate('/statistics?tab=unpaid')}
              >
                Xem danh sách nợ phí
              </Button>
            }
          />
        )}

        <Row gutter={[16, 16]} style={{ marginTop: 16 }}>
          <Col xs={24} xl={15}>
            <Card
              title={`Biểu đồ Phải thu & Đã thu theo 7 nhóm phí (${thangNam || '...'})`}
              extra={
                <Button type="link" onClick={() => navigate('/statistics?tab=groups')}>
                  Chi tiết <ArrowRightOutlined />
                </Button>
              }
            >
              <RevenueGroupChart data={revenueByGroup} />
            </Card>
          </Col>

          <Col xs={24} xl={9}>
            <Card
              title={`Hộ còn nợ phí (${thangNam || '...'})`}
              extra={
                <Button type="link" onClick={() => navigate('/statistics?tab=unpaid')}>
                  Tất cả ({unpaidApartments.length}) <ArrowRightOutlined />
                </Button>
              }
            >
              <Table
                rowKey="canHoId"
                columns={unpaidColumns}
                dataSource={unpaidApartments.slice(0, 6)}
                pagination={false}
                size="small"
                locale={{ emptyText: 'Không có hộ nào còn nợ phí trong kỳ này' }}
              />
            </Card>
          </Col>
        </Row>

        <Card
          style={{ marginTop: 16 }}
          title={`Bảng tổng hợp 7 nhóm phí tháng ${thangNam || '...'}`}
          extra={
            <Button type="link" onClick={() => navigate('/statistics')}>
              Mở trang Báo cáo đầy đủ <ArrowRightOutlined />
            </Button>
          }
        >
          <Table
            rowKey="nhomPhi"
            columns={revenueColumns}
            dataSource={revenueByGroup}
            pagination={false}
            size="middle"
            scroll={{ x: 650 }}
          />
        </Card>
      </Spin>
    </div>
  );
}
