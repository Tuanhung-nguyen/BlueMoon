import React, { useEffect, useState } from 'react';
import { Table, Button, Space, Tag, Input, Select, message } from 'antd';
import { ReloadOutlined, SearchOutlined, PrinterOutlined } from '@ant-design/icons';
import axiosClient from '../../api/axiosClient';
import PageHeader from '../../components/PageHeader';

const MOVEMENT_TYPE_META = {
  CHUYEN_DEN: { label: 'Chuyển đến', color: 'green' },
  TAM_TRU: { label: 'Tạm trú', color: 'blue' },
  TAM_VANG: { label: 'Tạm vắng', color: 'orange' },
  CHUYEN_DI: { label: 'Chuyển đi', color: 'red' },
};

export default function MovementHistoryPage() {
  const [movements, setMovements] = useState([]);
  const [loading, setLoading] = useState(false);

  const [filters, setFilters] = useState({
    keyword: '',
    loaiBienDong: undefined,
    fromDate: '',
    toDate: '',
  });

  const fetchMovements = async (customFilters = filters) => {
    setLoading(true);
    try {
      const params = {};
      if (customFilters.keyword?.trim()) params.keyword = customFilters.keyword.trim();
      if (customFilters.loaiBienDong) params.loaiBienDong = customFilters.loaiBienDong;
      if (customFilters.fromDate) params.fromDate = customFilters.fromDate;
      if (customFilters.toDate) params.toDate = customFilters.toDate;

      const res = await axiosClient.get('/residents/movements', { params });
      setMovements(res.data || []);
    } catch (err) {
      message.error(err.response?.data?.message || 'Không thể tải lịch sử biến động');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchMovements();
  }, []);

  const handleReset = () => {
    const empty = { keyword: '', loaiBienDong: undefined, fromDate: '', toDate: '' };
    setFilters(empty);
    fetchMovements(empty);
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
      title: 'CCCD',
      dataIndex: 'cccd',
      key: 'cccd',
      width: 135,
      render: (v) => v || '—',
    },
    {
      title: 'Loại biến động',
      dataIndex: 'loaiBienDong',
      key: 'loaiBienDong',
      width: 130,
      render: (type) => {
        const meta = MOVEMENT_TYPE_META[type] || { label: type, color: 'default' };
        return <Tag color={meta.color}>{meta.label}</Tag>;
      },
    },
    {
      title: 'Ngày bắt đầu',
      dataIndex: 'ngayBatDau',
      key: 'ngayBatDau',
      width: 120,
    },
    {
      title: 'Ngày kết thúc',
      dataIndex: 'ngayKetThuc',
      key: 'ngayKetThuc',
      width: 120,
      render: (v) => v || '—',
    },
    {
      title: 'Ghi chú',
      dataIndex: 'ghiChu',
      key: 'ghiChu',
      render: (v) => v || '—',
    },
  ];

  return (
    <div>
      <PageHeader
        title="Lịch sử Biến động cư trú"
        subtitle="Nhật ký chuyển đến, chuyển đi, tạm trú, tạm vắng phục vụ báo cáo cơ quan chức năng"
        extra={
          <Button icon={<PrinterOutlined />} onClick={() => window.print()}>
            In danh sách
          </Button>
        }
      />

      {/* Bộ lọc */}
      <Space wrap style={{ marginBottom: 16 }}>
        <Input
          placeholder="Tìm theo họ tên hoặc mã phòng..."
          value={filters.keyword}
          onChange={(e) => setFilters({ ...filters, keyword: e.target.value })}
          onPressEnter={() => fetchMovements()}
          style={{ width: 240 }}
          allowClear
        />
        <Select
          placeholder="Loại biến động"
          value={filters.loaiBienDong}
          onChange={(val) => setFilters({ ...filters, loaiBienDong: val })}
          style={{ width: 160 }}
          allowClear
          options={Object.entries(MOVEMENT_TYPE_META).map(([value, meta]) => ({
            value,
            label: meta.label,
          }))}
        />
        <Input
          type="date"
          value={filters.fromDate}
          onChange={(e) => setFilters({ ...filters, fromDate: e.target.value })}
          style={{ width: 155 }}
          title="Từ ngày"
        />
        <Input
          type="date"
          value={filters.toDate}
          onChange={(e) => setFilters({ ...filters, toDate: e.target.value })}
          style={{ width: 155 }}
          title="Đến ngày"
        />
        <Button type="primary" icon={<SearchOutlined />} onClick={() => fetchMovements()}>
          Lọc
        </Button>
        <Button icon={<ReloadOutlined />} onClick={handleReset}>
          Làm mới
        </Button>
      </Space>

      {/* Bảng lịch sử biến động */}
      <Table
        rowKey="id"
        loading={loading}
        columns={columns}
        dataSource={movements}
        pagination={{ pageSize: 10 }}
      />
    </div>
  );
}
