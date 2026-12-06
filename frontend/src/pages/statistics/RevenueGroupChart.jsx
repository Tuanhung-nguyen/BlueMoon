import React, { useState } from 'react';
import { Empty, Space, Tag, Typography } from 'antd';
import { formatCompactCurrency, formatCurrency, FEE_GROUP_COLORS } from './statisticsUtils';

export default function RevenueGroupChart({ data = [] }) {
  const [hoveredGroup, setHoveredGroup] = useState(null);

  if (!data || data.length === 0) {
    return <Empty description="Chưa có dữ liệu nhóm phí" />;
  }

  const maxValue = Math.max(
    ...data.flatMap((item) => [Number(item.tongPhaiThu || 0), Number(item.tongDaThu || 0)]),
    1
  );

  const chartWidth = 760;
  const chartHeight = 320;
  const padding = { top: 24, right: 20, bottom: 56, left: 68 };
  const plotWidth = chartWidth - padding.left - padding.right;
  const plotHeight = chartHeight - padding.top - padding.bottom;
  const groupWidth = plotWidth / data.length;
  const barWidth = Math.min(24, groupWidth * 0.3);
  const barGap = 6;

  const yTicks = [0, 0.25, 0.5, 0.75, 1].map((ratio) => ({
    value: maxValue * ratio,
    y: padding.top + plotHeight * (1 - ratio),
  }));

  const activeItem = data.find((item) => item.nhomPhi === hoveredGroup) || null;

  return (
    <div>
      <div
        style={{
          display: 'flex',
          justifyContent: 'space-between',
          alignItems: 'center',
          flexWrap: 'wrap',
          gap: 12,
          marginBottom: 12,
        }}
      >
        <Space size={16}>
          <Space size={6}>
            <span
              style={{
                display: 'inline-block',
                width: 12,
                height: 12,
                borderRadius: 2,
                background: '#91caff',
              }}
            />
            <Typography.Text type="secondary">Phải thu</Typography.Text>
          </Space>
          <Space size={6}>
            <span
              style={{
                display: 'inline-block',
                width: 12,
                height: 12,
                borderRadius: 2,
                background: '#1677ff',
              }}
            />
            <Typography.Text type="secondary">Đã thu</Typography.Text>
          </Space>
        </Space>

        {activeItem ? (
          <Space size={8} wrap>
            <Tag color={FEE_GROUP_COLORS[activeItem.nhomPhi] || 'blue'}>
              {activeItem.tenNhomPhi}
            </Tag>
            <Typography.Text style={{ fontSize: 13 }}>
              Phải thu: <strong>{formatCurrency(activeItem.tongPhaiThu)}</strong> | Đã thu:{' '}
              <strong style={{ color: '#389e0d' }}>{formatCurrency(activeItem.tongDaThu)}</strong> | Còn nợ:{' '}
              <strong style={{ color: '#cf1322' }}>{formatCurrency(activeItem.tongConNo)}</strong>
            </Typography.Text>
          </Space>
        ) : (
          <Typography.Text type="secondary" style={{ fontSize: 12 }}>
            Di chuột vào từng cột nhóm phí để xem chi tiết
          </Typography.Text>
        )}
      </div>

      <div style={{ width: '100%', overflowX: 'auto' }}>
        <svg
          viewBox={`0 0 ${chartWidth} ${chartHeight}`}
          style={{ width: '100%', minWidth: 540, height: 'auto', display: 'block' }}
          role="img"
          aria-label="Biểu đồ tổng tiền phải thu và đã thu theo 7 nhóm phí"
        >
          {yTicks.map((tick, index) => (
            <g key={index}>
              <line
                x1={padding.left}
                y1={tick.y}
                x2={chartWidth - padding.right}
                y2={tick.y}
                stroke={index === 0 ? '#d9d9d9' : '#f0f0f0'}
                strokeDasharray={index === 0 ? undefined : '4 4'}
              />
              <text
                x={padding.left - 10}
                y={tick.y + 4}
                textAnchor="end"
                fontSize="11"
                fill="#8c8c8c"
              >
                {formatCompactCurrency(tick.value)}
              </text>
            </g>
          ))}

          {data.map((item, idx) => {
            const centerX = padding.left + groupWidth * (idx + 0.5);
            const phaiThu = Number(item.tongPhaiThu || 0);
            const daThu = Number(item.tongDaThu || 0);

            const hPhaiThu = (phaiThu / maxValue) * plotHeight;
            const hDaThu = (daThu / maxValue) * plotHeight;
            const isHovered = hoveredGroup === item.nhomPhi;
            const groupColor = FEE_GROUP_COLORS[item.nhomPhi] || '#1677ff';

            return (
              <g
                key={item.nhomPhi}
                onMouseEnter={() => setHoveredGroup(item.nhomPhi)}
                onMouseLeave={() => setHoveredGroup(null)}
                style={{ cursor: 'pointer' }}
              >
                <rect
                  x={padding.left + groupWidth * idx + 4}
                  y={padding.top}
                  width={groupWidth - 8}
                  height={plotHeight}
                  rx={6}
                  fill={isHovered ? 'rgba(22, 119, 255, 0.05)' : 'transparent'}
                />

                <rect
                  x={centerX - barWidth - barGap / 2}
                  y={padding.top + plotHeight - hPhaiThu}
                  width={barWidth}
                  height={Math.max(hPhaiThu, phaiThu > 0 ? 3 : 0)}
                  rx={4}
                  fill="#91caff"
                  opacity={isHovered ? 1 : 0.85}
                />

                <rect
                  x={centerX + barGap / 2}
                  y={padding.top + plotHeight - hDaThu}
                  width={barWidth}
                  height={Math.max(hDaThu, daThu > 0 ? 3 : 0)}
                  rx={4}
                  fill={groupColor}
                  opacity={isHovered ? 1 : 0.9}
                />

                <text
                  x={centerX}
                  y={padding.top + plotHeight + 20}
                  textAnchor="middle"
                  fontSize="11.5"
                  fontWeight={isHovered ? 600 : 400}
                  fill={isHovered ? '#1f1f1f' : '#595959'}
                >
                  {item.tenNhomPhi.replace('Phí ', '').replace('Đóng góp tự nguyện', 'Đóng góp')}
                </text>
                <text
                  x={centerX}
                  y={padding.top + plotHeight + 36}
                  textAnchor="middle"
                  fontSize="10.5"
                  fill="#8c8c8c"
                >
                  {item.nhomPhi === 'DONG_GOP'
                    ? `${item.soHoDaNop} hộ`
                    : `${Number(item.tyLeHoanThanh || 0).toFixed(0)}%`}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
