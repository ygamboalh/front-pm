import { formatCup } from '@/shared/lib/formatters';

function compactMoney(value) {
  const number = Number(value) || 0;
  if (number >= 1000000) return `$${(number / 1000000).toFixed(1)}M`;
  if (number >= 1000) return `$${Math.round(number / 1000)}k`;
  return `$${Math.round(number)}`;
}

function smoothPath(points) {
  if (points.length === 0) return '';
  if (points.length === 1) return `M ${points[0].x} ${points[0].y}`;

  let path = `M ${points[0].x} ${points[0].y}`;

  for (let index = 0; index < points.length - 1; index += 1) {
    const p0 = points[index - 1] ?? points[index];
    const p1 = points[index];
    const p2 = points[index + 1];
    const p3 = points[index + 2] ?? p2;

    const cp1x = p1.x + (p2.x - p0.x) / 6;
    const cp1y = p1.y + (p2.y - p0.y) / 6;
    const cp2x = p2.x - (p3.x - p1.x) / 6;
    const cp2y = p2.y - (p3.y - p1.y) / 6;

    path += ` C ${cp1x} ${cp1y}, ${cp2x} ${cp2y}, ${p2.x} ${p2.y}`;
  }

  return path;
}

export default function SalesChart({ data }) {
  const width = 720;
  const height = 260;
  const padLeft = 52;
  const padRight = 16;
  const padTop = 24;
  const padBottom = 30;
  const chartWidth = width - padLeft - padRight;
  const chartHeight = height - padTop - padBottom;

  const maxValue = data.reduce((max, item) => Math.max(max, item.amount), 0);
  const axisMax = maxValue > 0 ? maxValue * 1.15 : 1000;
  const bottom = padTop + chartHeight;

  const points = data.map((item, index) => ({
    ...item,
    x:
      data.length <= 1
        ? padLeft + chartWidth / 2
        : padLeft + (index * chartWidth) / (data.length - 1),
    y: padTop + chartHeight - (item.amount / axisMax) * chartHeight,
  }));

  const line = smoothPath(points);
  const first = points[0];
  const lastWithData = [...points].reverse().find((point) => point.amount > 0);
  const last = lastWithData ?? points[points.length - 1];
  const area =
    points.length > 0
      ? `${line} L ${last.x} ${bottom} L ${first.x} ${bottom} Z`
      : '';

  const gridTicks = [0, 0.25, 0.5, 0.75, 1];
  const labelCount = Math.min(5, data.length);
  const labelStep = labelCount > 1 ? (data.length - 1) / (labelCount - 1) : 1;
  const labelIndexes = new Set(
    Array.from({ length: labelCount }, (_, index) =>
      Math.round(index * labelStep),
    ),
  );

  const tooltipWidth = 132;
  const tooltipX = last
    ? Math.min(Math.max(last.x - tooltipWidth / 2, padLeft), width - padRight - tooltipWidth)
    : 0;
  const tooltipY = last ? Math.max(last.y - 64, padTop) : 0;

  return (
    <div className="w-full">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Evolución de las ventas"
        className="h-64 w-full"
      >
        <defs>
          <linearGradient id="salesAreaGradient" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#3b82f6" stopOpacity="0.32" />
            <stop offset="100%" stopColor="#3b82f6" stopOpacity="0" />
          </linearGradient>
        </defs>

        {gridTicks.map((tick) => {
          const y = padTop + chartHeight * tick;
          return (
            <g key={`grid-${tick}`}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={y}
                y2={y}
                stroke="#1F2B45"
                strokeDasharray={tick === 1 ? '0' : '4 6'}
                strokeWidth="1"
              />
              <text
                x={padLeft - 10}
                y={y + 3}
                textAnchor="end"
                fontSize="10"
                fill="#64748B"
              >
                {compactMoney(axisMax * (1 - tick))}
              </text>
            </g>
          );
        })}

        {area ? <path d={area} fill="url(#salesAreaGradient)" /> : null}
        {line ? (
          <path
            d={line}
            fill="none"
            stroke="#3b82f6"
            strokeWidth="2.5"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        ) : null}

        {points.map((point, index) =>
          labelIndexes.has(index) ? (
            <text
              key={`xlabel-${point.label}-${index}`}
              x={point.x}
              y={height - 8}
              textAnchor={index === 0 ? 'start' : index === data.length - 1 ? 'end' : 'middle'}
              fontSize="10"
              fill="#64748B"
            >
              {point.label}
            </text>
          ) : null,
        )}

        {last ? (
          <g>
            <line
              x1={last.x}
              x2={last.x}
              y1={last.y}
              y2={bottom}
              stroke="#3b82f6"
              strokeOpacity="0.4"
              strokeDasharray="4 5"
            />
            <circle cx={last.x} cy={last.y} r="5" fill="#3b82f6" stroke="#0E1521" strokeWidth="3" />
            <g transform={`translate(${tooltipX}, ${tooltipY})`}>
              <rect
                width={tooltipWidth}
                height="44"
                rx="8"
                fill="#121B2B"
                stroke="#243247"
              />
              <text x="10" y="17" fontSize="10" fill="#8FA1BE">
                {last.label}
              </text>
              <text x="10" y="33" fontSize="12" fontWeight="600" fill="#E8EEF9">
                {formatCup(last.amount)}
              </text>
            </g>
          </g>
        ) : null}
      </svg>
    </div>
  );
}
