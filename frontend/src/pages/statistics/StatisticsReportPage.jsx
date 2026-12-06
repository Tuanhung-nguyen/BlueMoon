import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  Button,
  Card,
  Col,
  Empty,
  Input,
  Progress,
  Row,
  Select,
  Space,
  Statistic,
  Switch,
  Table,
  Tabs,
  Tag,
  Typography,
  message,
} from 'antd';
import {
  DownloadOutlined,
  ExclamationCircleOutlined,
  HeartOutlined,
  PieChartOutlined,
  ReloadOutlined,
  SearchOutlined,
} from '@ant-design/icons';
import { useSearchParams } from 'react-router-dom';
import axiosClient from '../../api/axiosClient';
import PageHeader from '../../components/PageHeader';
import RevenueGroupChart from './RevenueGroupChart';
import {
  APARTMENT_TYPE_LABELS,
  buildYearOptions,
  exportCsv,
  FEE_GROUP_COLORS,
  formatCurrency,
  MONTH_OPTIONS,
} from './statisticsUtils';

export default function StatisticsReportPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const initialTab = searchParams.get('tab') || 'contributions';
  const [activeTab, setActiveTab] = useState(
    ['contributions', 'unpaid', 'groups'].includes(initialTab) ? initialTab : 'contributions'
  );

  const [availableMonths, setAvailableMonths] = useState([]);
  const [availableYears, setAvailableYears] = useState([]);

  // Tab 1: Contributions (by year)
  const [contributionYear, setContributionYear] = useState(null);
  const [contributionLoading, setContributionLoading] = useState(false);
  const [contributionReport, setContributionReport] = useState(null);
  const [contribSearch, setContribSearch] = useState('');
  const [onlyDonated, setOnlyDonated] = useState(false);

  // Tab 2 & 3: Unpaid apartments & 7 groups (by month)
  const [selectedYear, setSelectedYear] = useState(null);
  const [selectedMonth, setSelectedMonth] = useState(null);
  const [monthlyLoading, setMonthlyLoading] = useState(false);
  const [unpaidList, setUnpaidList] = useState([]);
  const [revenueByGroup, setRevenueByGroup] = useState([]);
  const [unpaidSearch, setUnpaidSearch] = useState('');
  const [apartmentTypeFilter, setApartmentTypeFilter] = useState('ALL');

  const thangNam = useMemo(() => {
    if (!selectedYear || !selectedMonth) return null;
    return `${selectedYear}-${selectedMonth}`;
  }, [selectedYear, selectedMonth]);

  useEffect(() => {
    const tabParam = searchParams.get('tab');
    if (tabParam && ['contributions', 'unpaid', 'groups'].includes(tabParam)) {
      setActiveTab(tabParam);
    }
  }, [searchParams]);

  useEffect(() => {
    let mounted = true;
    async function initPeriods() {
      try {
        const res = await axiosClient.get('/statistics/periods');
        if (!mounted) return;
        const periods = res.data;
        const latestMonth = periods?.latestThangNam || new Date().toISOString().slice(0, 7);
        const [y, m] = latestMonth.split('-');
        setAvailableMonths(periods?.thangNams || []);
        setAvailableYears(periods?.nams || []);
        setContributionYear(periods?.latestNam || Number(y));
        setSelectedYear(Number(y));
        setSelectedMonth(m);
      } catch {
        if (!mounted) return;
        const now = new Date();
        setContributionYear(now.getFullYear());
        setSelectedYear(now.getFullYear());
        setSelectedMonth(String(now.getMonth() + 1).padStart(2, '0'));
      }
    }
    initPeriods();
    return () => {
      mounted = false;
    };
  }, []);

  const loadContributions = useCallback(async (year) => {
    if (!year) return;
    setContributionLoading(true);
    try {
      const res = await axiosClient.get('/statistics/contributions', { params: { nam: year } });
      setContributionReport(res.data);
    } catch (error) {
      message.error(error?.response?.data?.message || 'Không thể tải báo cáo đóng góp tự nguyện');
    } finally {
      setContributionLoading(false);
    }
  }, []);

  const loadMonthlyReports = useCallback(async (period) => {
    if (!period) return;
    setMonthlyLoading(true);
    try {
      const [unpaidRes, groupRes] = await Promise.all([
        axiosClient.get('/statistics/unpaid-apartments', { params: { thangNam: period } }),
        axiosClient.get('/statistics/revenue-by-group', { params: { thangNam: period } }),
      ]);
      setUnpaidList(unpaidRes.data || []);
      setRevenueByGroup(groupRes.data || []);
    } catch (error) {
      message.error(error?.response?.data?.message || 'Không thể tải báo cáo công nợ và nhóm phí');
    } finally {
      setMonthlyLoading(false);
    }
  }, []);

  useEffect(() => {
    if (contributionYear) {
      loadContributions(contributionYear);
    }
  }, [contributionYear, loadContributions]);

  useEffect(() => {
    if (thangNam) {
      loadMonthlyReports(thangNam);
    }
  }, [thangNam, loadMonthlyReports]);

  const yearOptions = useMemo(() => buildYearOptions(availableYears), [availableYears]);

  // Filtered contributions
  const filteredHouseholds = useMemo(() => {
    const list = contributionReport?.households || [];
    const keyword = contribSearch.trim().toLowerCase();
    return list.filter((item) => {
      if (onlyDonated && Number(item.tongDongGop || 0) <= 0) {
        return false;
      }
      if (!keyword) return true;
      return (
        item.maPhong?.toLowerCase().includes(keyword) ||
        item.tenChuHo?.toLowerCase().includes(keyword)
      );
    });
  }, [contributionReport, contribSearch, onlyDonated]);

  const contributionColumns = useMemo(() => {
    const funds = contributionReport?.funds || [];
    const baseLeft = [
      {
        title: 'STT',
        key: 'stt',
        width: 60,
        fixed: 'left',
        align: 'center',
        render: (_, __, index) => index + 1,
      },
      {
        title: 'Mã phòng',
        dataIndex: 'maPhong',
        key: 'maPhong',
        width: 105,
        fixed: 'left',
        render: (text, record) => (
          <Space direction="vertical" size={0}>
            <Typography.Text strong>{text}</Typography.Text>
            <Typography.Text type="secondary" style={{ fontSize: 11 }}>
              Tầng {record.tang}
            </Typography.Text>
          </Space>
        ),
      },
      {
        title: 'Chủ hộ',
        dataIndex: 'tenChuHo',
        key: 'tenChuHo',
        width: 175,
        fixed: 'left',
        render: (val) => val || <Typography.Text type="secondary">Chưa cập nhật</Typography.Text>,
      },
    ];

    const fundColumns = funds.map((fund) => ({
      title: (
        <div>
          <div>{fund.tenKhoanThu}</div>
          <Typography.Text type="secondary" style={{ fontSize: 11, fontWeight: 400 }}>
            Kỳ {fund.thangNam}
          </Typography.Text>
        </div>
      ),
      key: `fund_${fund.khoanThuId}`,
      align: 'right',
      width: 170,
      render: (_, record) => {
        const val = Number(record.contributions?.[fund.khoanThuId] || 0);
        return val > 0 ? (
          <Typography.Text style={{ color: '#389e0d', fontWeight: 500 }}>
            {formatCurrency(val)}
          </Typography.Text>
        ) : (
          <Typography.Text type="secondary">—</Typography.Text>
        );
      },
    }));

    const totalColumn = {
      title: 'Tổng đóng góp',
      dataIndex: 'tongDongGop',
      key: 'tongDongGop',
      width: 150,
      fixed: 'right',
      align: 'right',
      render: (val) => (
        <Typography.Text strong style={{ color: Number(val) > 0 ? '#1677ff' : '#8c8c8c' }}>
          {formatCurrency(val)}
        </Typography.Text>
      ),
    };

    return [...baseLeft, ...fundColumns, totalColumn];
  }, [contributionReport]);

  const handleExportContributionsCsv = () => {
    const funds = contributionReport?.funds || [];
    const headers = [
      'STT',
      'Mã phòng',
      'Tầng',
      'Chủ hộ',
      ...funds.map((f) => `${f.tenKhoanThu} (${f.thangNam})`),
      'Tổng đóng góp (VND)',
    ];
    const rows = filteredHouseholds.map((h, idx) => [
      idx + 1,
      h.maPhong,
      h.tang,
      h.tenChuHo || '',
      ...funds.map((f) => Number(h.contributions?.[f.khoanThuId] || 0)),
      Number(h.tongDongGop || 0),
    ]);
    exportCsv(`so-dong-gop-tu-nguyen-${contributionYear}.csv`, headers, rows);
  };

  // Filtered unpaid apartments
  const filteredUnpaid = useMemo(() => {
    const keyword = unpaidSearch.trim().toLowerCase();
    return unpaidList.filter((item) => {
      if (apartmentTypeFilter !== 'ALL' && item.loaiCanHo !== apartmentTypeFilter) {
        return false;
      }
      if (!keyword) return true;
      return (
        item.maPhong?.toLowerCase().includes(keyword) ||
        item.tenChuHo?.toLowerCase().includes(keyword) ||
        item.soDienThoai?.toLowerCase().includes(keyword)
      );
    });
  }, [unpaidList, unpaidSearch, apartmentTypeFilter]);

  const totalFilteredDebt = useMemo(
    () => filteredUnpaid.reduce((sum, item) => sum + Number(item.tongConNo || 0), 0),
    [filteredUnpaid]
  );

  const unpaidColumns = [
    {
      title: 'STT',
      key: 'stt',
      width: 60,
      align: 'center',
      render: (_, __, index) => index + 1,
    },
    {
      title: 'Mã phòng',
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
      title: 'Loại căn hộ',
      dataIndex: 'loaiCanHo',
      key: 'loaiCanHo',
      render: (type) => <Tag>{APARTMENT_TYPE_LABELS[type] || type}</Tag>,
    },
    {
      title: 'Chủ hộ',
      dataIndex: 'tenChuHo',
      key: 'tenChuHo',
      render: (val) => val || <Typography.Text type="secondary">Chưa cập nhật</Typography.Text>,
    },
    {
      title: 'Số điện thoại',
      dataIndex: 'soDienThoai',
      key: 'soDienThoai',
      render: (val) => val || <Typography.Text type="secondary">—</Typography.Text>,
    },
    {
      title: 'Số khoản nợ',
      dataIndex: 'soKhoanChuaNop',
      key: 'soKhoanChuaNop',
      align: 'center',
      render: (val) => <Tag color="red">{val} khoản</Tag>,
    },
    {
      title: 'Phải nộp',
      dataIndex: 'tongPhaiNop',
      key: 'tongPhaiNop',
      align: 'right',
      render: (val) => formatCurrency(val),
    },
    {
      title: 'Đã nộp',
      dataIndex: 'tongDaNop',
      key: 'tongDaNop',
      align: 'right',
      render: (val) => formatCurrency(val),
    },
    {
      title: 'Tổng còn nợ',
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

  const handleExportUnpaidCsv = () => {
    const headers = [
      'STT',
      'Mã phòng',
      'Tầng',
      'Loại căn hộ',
      'Chủ hộ',
      'Số điện thoại',
      'Số khoản chưa nộp',
      'Phải nộp (VND)',
      'Đã nộp (VND)',
      'Còn nợ (VND)',
      'Chi tiết khoản nợ',
    ];
    const rows = filteredUnpaid.map((item, idx) => [
      idx + 1,
      item.maPhong,
      item.tang,
      APARTMENT_TYPE_LABELS[item.loaiCanHo] || item.loaiCanHo,
      item.tenChuHo || '',
      item.soDienThoai || '',
      item.soKhoanChuaNop,
      Number(item.tongPhaiNop || 0),
      Number(item.tongDaNop || 0),
      Number(item.tongConNo || 0),
      (item.chiTietKhoanNo || [])
        .map((d) => `${d.tenKhoanThu}: ${Number(d.conNo || 0)}`)
        .join('; '),
    ]);
    exportCsv(`cong-no-can-ho-${thangNam}.csv`, headers, rows);
  };

  const groupColumns = [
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
          <Tag>{record.nhomPhi}</Tag>
        </Space>
      ),
    },
    {
      title: 'Hộ đã nộp',
      dataIndex: 'soHoDaNop',
      key: 'soHoDaNop',
      align: 'center',
      render: (v) => <Tag color="green">{v}</Tag>,
    },
    {
      title: 'Hộ chưa nộp',
      dataIndex: 'soHoChuaNop',
      key: 'soHoChuaNop',
      align: 'center',
      render: (v) => <Tag color={v > 0 ? 'red' : 'default'}>{v}</Tag>,
    },
    {
      title: 'Tổng phải thu',
      dataIndex: 'tongPhaiThu',
      key: 'tongPhaiThu',
      align: 'right',
      render: (val) => formatCurrency(val),
    },
    {
      title: 'Tổng đã thu',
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
      title: 'Tỷ lệ hoàn thành',
      dataIndex: 'tyLeHoanThanh',
      key: 'tyLeHoanThanh',
      width: 170,
      render: (rate, record) =>
        record.nhomPhi === 'DONG_GOP' ? (
          <Typography.Text type="secondary">Tự nguyện</Typography.Text>
        ) : (
          <Progress percent={Number(rate || 0)} size="small" />
        ),
    },
  ];

  const handleExportGroupCsv = () => {
    const headers = [
      'Mã nhóm',
      'Tên nhóm phí',
      'Số hộ đã nộp',
      'Số hộ chưa nộp',
      'Tổng phải thu (VND)',
      'Tổng đã thu (VND)',
      'Còn nợ (VND)',
      'Tỷ lệ hoàn thành (%)',
    ];
    const rows = revenueByGroup.map((g) => [
      g.nhomPhi,
      g.tenNhomPhi,
      g.soHoDaNop,
      g.soHoChuaNop,
      Number(g.tongPhaiThu || 0),
      Number(g.tongDaThu || 0),
      Number(g.tongConNo || 0),
      g.tyLeHoanThanh,
    ]);
    exportCsv(`bao-cao-7-nhom-phi-${thangNam}.csv`, headers, rows);
  };

  const monthFilterBar = (onExport, exportLabel) => (
    <Space wrap style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}>
      <Space wrap>
        {availableMonths.length > 0 && (
          <Select
            style={{ width: 145 }}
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
          onClick={() => loadMonthlyReports(thangNam)}
          loading={monthlyLoading}
        >
          Làm mới
        </Button>
      </Space>

      <Button icon={<DownloadOutlined />} onClick={onExport}>
        {exportLabel}
      </Button>
    </Space>
  );

  const tabItems = [
    {
      key: 'contributions',
      label: (
        <span>
          <HeartOutlined /> Sổ tổng hợp đóng góp tự nguyện (Hình 1-1)
        </span>
      ),
      children: (
        <div>
          <Space
            wrap
            style={{ marginBottom: 16, width: '100%', justifyContent: 'space-between' }}
          >
            <Space wrap>
              <Select
                style={{ width: 120 }}
                value={contributionYear}
                options={yearOptions}
                onChange={setContributionYear}
              />
              <Input
                allowClear
                style={{ width: 230 }}
                prefix={<SearchOutlined />}
                placeholder="Tìm mã phòng, chủ hộ..."
                value={contribSearch}
                onChange={(e) => setContribSearch(e.target.value)}
              />
              <Space>
                <Switch checked={onlyDonated} onChange={setOnlyDonated} />
                <Typography.Text>Chỉ hiện hộ đã đóng góp</Typography.Text>
              </Space>
              <Button
                icon={<ReloadOutlined />}
                onClick={() => loadContributions(contributionYear)}
                loading={contributionLoading}
              >
                Làm mới
              </Button>
            </Space>
            <Button
              icon={<DownloadOutlined />}
              onClick={handleExportContributionsCsv}
              disabled={!contributionReport}
            >
              Xuất CSV sổ đóng góp
            </Button>
          </Space>

          <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
            <Col xs={24} sm={8}>
              <Card size="small">
                <Statistic
                  title={`Số quỹ tự nguyện năm ${contributionYear || ''}`}
                  value={contributionReport?.funds?.length ?? 0}
                  suffix="quỹ"
                />
              </Card>
            </Col>
            <Col xs={24} sm={8}>
              <Card size="small">
                <Statistic
                  title="Tổng số hộ đang theo dõi"
                  value={contributionReport?.households?.length ?? 0}
                  suffix="hộ"
                />
              </Card>
            </Col>
            <Col xs={24} sm={8}>
              <Card size="small">
                <Statistic
                  title="Tổng tiền đã quyên góp"
                  value={Number(contributionReport?.tongCong || 0)}
                  formatter={(v) => formatCurrency(v)}
                  valueStyle={{ color: '#389e0d' }}
                />
              </Card>
            </Col>
          </Row>

          {contributionReport?.funds?.length > 0 && (
            <Row gutter={[12, 12]} style={{ marginBottom: 16 }}>
              {contributionReport.funds.map((fund) => (
                <Col xs={24} sm={12} lg={8} key={fund.khoanThuId}>
                  <Card size="small" style={{ background: '#fafafa' }}>
                    <Typography.Text strong style={{ display: 'block' }}>
                      {fund.tenKhoanThu}
                    </Typography.Text>
                    <Typography.Text type="secondary" style={{ fontSize: 12 }}>
                      Kỳ: {fund.thangNam} {fund.hanNop ? `| Hạn: ${fund.hanNop}` : ''}
                    </Typography.Text>
                    <div
                      style={{
                        marginTop: 8,
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                      }}
                    >
                      <Tag color="green">{fund.soHoDaDong} hộ đóng</Tag>
                      <Typography.Text strong style={{ color: '#1677ff' }}>
                        {formatCurrency(fund.tongTienQuyenGop)}
                      </Typography.Text>
                    </div>
                  </Card>
                </Col>
              ))}
            </Row>
          )}

          <Table
            rowKey="canHoId"
            loading={contributionLoading}
            columns={contributionColumns}
            dataSource={filteredHouseholds}
            scroll={{ x: 'max-content' }}
            pagination={{ pageSize: 15, showSizeChanger: true }}
            bordered
            size="middle"
            locale={{
              emptyText: (
                <Empty
                  description={`Chưa có dữ liệu đóng góp tự nguyện trong năm ${contributionYear || ''}`}
                />
              ),
            }}
            summary={() => {
              const funds = contributionReport?.funds || [];
              if (filteredHouseholds.length === 0) return null;
              const filteredTotal = filteredHouseholds.reduce(
                (sum, h) => sum + Number(h.tongDongGop || 0),
                0
              );
              return (
                <Table.Summary fixed>
                  <Table.Summary.Row>
                    <Table.Summary.Cell index={0} colSpan={3} align="right">
                      <Typography.Text strong>Tổng cộng (theo bộ lọc)</Typography.Text>
                    </Table.Summary.Cell>
                    {funds.map((fund, idx) => {
                      const fundSum = filteredHouseholds.reduce(
                        (s, h) => s + Number(h.contributions?.[fund.khoanThuId] || 0),
                        0
                      );
                      return (
                        <Table.Summary.Cell key={fund.khoanThuId} index={3 + idx} align="right">
                          <Typography.Text strong style={{ color: '#389e0d' }}>
                            {formatCurrency(fundSum)}
                          </Typography.Text>
                        </Table.Summary.Cell>
                      );
                    })}
                    <Table.Summary.Cell index={3 + funds.length} align="right">
                      <Typography.Text strong style={{ color: '#1677ff' }}>
                        {formatCurrency(filteredTotal)}
                      </Typography.Text>
                    </Table.Summary.Cell>
                  </Table.Summary.Row>
                </Table.Summary>
              );
            }}
          />
        </div>
      ),
    },
    {
      key: 'unpaid',
      label: (
        <span>
          <ExclamationCircleOutlined /> Danh sách căn hộ còn nợ phí ({unpaidList.length})
        </span>
      ),
      children: (
        <div>
          {monthFilterBar(handleExportUnpaidCsv, 'Xuất CSV công nợ')}

          <Space wrap style={{ marginBottom: 16 }}>
            <Input
              allowClear
              style={{ width: 260 }}
              prefix={<SearchOutlined />}
              placeholder="Tìm mã phòng, chủ hộ, SĐT..."
              value={unpaidSearch}
              onChange={(e) => setUnpaidSearch(e.target.value)}
            />
            <Select
              style={{ width: 190 }}
              value={apartmentTypeFilter}
              onChange={setApartmentTypeFilter}
              options={[
                { value: 'ALL', label: 'Tất cả loại căn hộ' },
                ...Object.entries(APARTMENT_TYPE_LABELS).map(([value, label]) => ({
                  value,
                  label,
                })),
              ]}
            />
          </Space>

          <Row gutter={[16, 16]} style={{ marginBottom: 16 }}>
            <Col xs={24} sm={8}>
              <Card size="small">
                <Statistic
                  title={`Số căn hộ nợ phí (${thangNam || ''})`}
                  value={filteredUnpaid.length}
                  suffix="căn"
                  valueStyle={{ color: filteredUnpaid.length > 0 ? '#cf1322' : '#389e0d' }}
                />
              </Card>
            </Col>
            <Col xs={24} sm={8}>
              <Card size="small">
                <Statistic
                  title="Tổng số khoản chưa đóng"
                  value={filteredUnpaid.reduce(
                    (sum, item) => sum + Number(item.soKhoanChuaNop || 0),
                    0
                  )}
                  suffix="khoản"
                />
              </Card>
            </Col>
            <Col xs={24} sm={8}>
              <Card size="small">
                <Statistic
                  title="Tổng dư nợ phải thu"
                  value={totalFilteredDebt}
                  formatter={(v) => formatCurrency(v)}
                  valueStyle={{ color: '#cf1322' }}
                />
              </Card>
            </Col>
          </Row>

          <Table
            rowKey="canHoId"
            loading={monthlyLoading}
            columns={unpaidColumns}
            dataSource={filteredUnpaid}
            pagination={{ pageSize: 15, showSizeChanger: true }}
            scroll={{ x: 850 }}
            expandable={{
              expandedRowRender: (record) => (
                <Table
                  rowKey="nopTienId"
                  size="small"
                  pagination={false}
                  dataSource={record.chiTietKhoanNo || []}
                  columns={[
                    { title: 'Khoản thu', dataIndex: 'tenKhoanThu', key: 'tenKhoanThu' },
                    {
                      title: 'Nhóm phí',
                      dataIndex: 'tenNhomPhi',
                      key: 'tenNhomPhi',
                      render: (text, detail) => (
                        <Tag color={FEE_GROUP_COLORS[detail.nhomPhi] || 'blue'}>{text}</Tag>
                      ),
                    },
                    {
                      title: 'Hạn nộp',
                      dataIndex: 'hanNop',
                      key: 'hanNop',
                      render: (val) => val || '—',
                    },
                    {
                      title: 'Phải nộp',
                      dataIndex: 'soTienPhaiNop',
                      key: 'soTienPhaiNop',
                      align: 'right',
                      render: (val) => formatCurrency(val),
                    },
                    {
                      title: 'Đã nộp',
                      dataIndex: 'soTienDaNop',
                      key: 'soTienDaNop',
                      align: 'right',
                      render: (val) => formatCurrency(val),
                    },
                    {
                      title: 'Còn nợ',
                      dataIndex: 'conNo',
                      key: 'conNo',
                      align: 'right',
                      render: (val) => (
                        <Typography.Text strong style={{ color: '#cf1322' }}>
                          {formatCurrency(val)}
                        </Typography.Text>
                      ),
                    },
                  ]}
                />
              ),
            }}
            locale={{
              emptyText: `Không có căn hộ nào còn nợ phí trong tháng ${thangNam || ''}`,
            }}
          />
        </div>
      ),
    },
    {
      key: 'groups',
      label: (
        <span>
          <PieChartOutlined /> Thu phí theo 7 nhóm phí
        </span>
      ),
      children: (
        <div>
          {monthFilterBar(handleExportGroupCsv, 'Xuất CSV 7 nhóm phí')}

          <Card style={{ marginBottom: 16 }}>
            <RevenueGroupChart data={revenueByGroup} />
          </Card>

          <Table
            rowKey="nhomPhi"
            loading={monthlyLoading}
            columns={groupColumns}
            dataSource={revenueByGroup}
            pagination={false}
            scroll={{ x: 800 }}
            summary={() => {
              if (revenueByGroup.length === 0) return null;
              const sumPhaiThu = revenueByGroup.reduce(
                (s, g) => s + Number(g.tongPhaiThu || 0),
                0
              );
              const sumDaThu = revenueByGroup.reduce((s, g) => s + Number(g.tongDaThu || 0), 0);
              const sumConNo = revenueByGroup.reduce((s, g) => s + Number(g.tongConNo || 0), 0);
              return (
                <Table.Summary fixed>
                  <Table.Summary.Row>
                    <Table.Summary.Cell index={0} colSpan={3}>
                      <Typography.Text strong>Tổng cộng 7 nhóm phí</Typography.Text>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={3} align="right">
                      <Typography.Text strong>{formatCurrency(sumPhaiThu)}</Typography.Text>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={4} align="right">
                      <Typography.Text strong style={{ color: '#389e0d' }}>
                        {formatCurrency(sumDaThu)}
                      </Typography.Text>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={5} align="right">
                      <Typography.Text strong style={{ color: '#cf1322' }}>
                        {formatCurrency(sumConNo)}
                      </Typography.Text>
                    </Table.Summary.Cell>
                    <Table.Summary.Cell index={6} />
                  </Table.Summary.Row>
                </Table.Summary>
              );
            }}
          />
        </div>
      ),
    },
  ];

  return (
    <div>
      <PageHeader
        title="Thống kê Đóng góp & Báo cáo Công nợ"
        subtitle="Tổng hợp quỹ đóng góp tự nguyện theo năm, danh sách công nợ và cơ cấu 7 nhóm phí"
      />

      <Tabs
        activeKey={activeTab}
        onChange={(key) => {
          setActiveTab(key);
          setSearchParams({ tab: key });
        }}
        items={tabItems}
      />
    </div>
  );
}
