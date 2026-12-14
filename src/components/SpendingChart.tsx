import { useMemo, useState } from 'react';
import { CurrencyCode, Expense } from '../types/expense';
import { formatCurrency, offsetDateString } from '../utils/storage';

interface SpendingChartProps {
  expenses: Expense[];
  currency: CurrencyCode;
  dailyTarget: number;
  days?: 14 | 30;
}

interface DayBucket {
  date: string;
  shortLabel: string;
  fullLabel: string;
  total: number;
  count: number;
}

export default function SpendingChart({
  expenses,
  currency,
  dailyTarget,
  days = 14,
}: SpendingChartProps) {
  const [hoveredIndex, setHoveredIndex] = useState<number | null>(null);

  const buckets = useMemo<DayBucket[]>(() => {
    const totalsByDate = new Map<string, { total: number; count: number }>();
    for (const exp of expenses) {
      const prev = totalsByDate.get(exp.date) || { total: 0, count: 0 };
      totalsByDate.set(exp.date, {
        total: prev.total + exp.amount,
        count: prev.count + 1,
      });
    }

    const result: DayBucket[] = [];
    for (let i = days - 1; i >= 0; i--) {
      const dateStr = offsetDateString(i);
      const [y, m, d] = dateStr.split('-').map(Number);
      const dateObj = new Date(y, m - 1, d);
      const entry = totalsByDate.get(dateStr) || { total: 0, count: 0 };

      result.push({
        date: dateStr,
        shortLabel:
          i === 0
            ? 'Today'
            : dateObj.toLocaleDateString('en-US', { day: 'numeric', month: 'short' }),
        fullLabel: dateObj.toLocaleDateString('en-US', {
          weekday: 'short',
          month: 'short',
          day: 'numeric',
        }),
        total: entry.total,
        count: entry.count,
      });
    }
    return result;
  }, [expenses, days]);

  const maxSpend = useMemo(() => {
    const peak = Math.max(...buckets.map((b) => b.total), dailyTarget > 0 ? dailyTarget : 0, 100);
    return peak * 1.15;
  }, [buckets, dailyTarget]);

  const totalPeriodSpend = useMemo(
    () => buckets.reduce((acc, b) => acc + b.total, 0),
    [buckets]
  );

  const averageDaily = totalPeriodSpend / days;

  // SVG coordinate system
  const width = 680;
  const height = 220;
  const padLeft = 64;
  const padRight = 16;
  const padTop = 18;
  const padBottom = 32;
  const plotWidth = width - padLeft - padRight;
  const plotHeight = height - padTop - padBottom;

  const yForValue = (val: number) => padTop + plotHeight - (val / maxSpend) * plotHeight;
  const targetY = dailyTarget > 0 ? yForValue(dailyTarget) : null;

  const yTicks = [0, 0.5, 1].map((ratio) => {
    const val = maxSpend * ratio;
    return {
      val,
      y: yForValue(val),
    };
  });

  const stepWidth = plotWidth / buckets.length;
  const barWidth = Math.max(8, Math.min(28, stepWidth * 0.58));

  const hovered = hoveredIndex !== null ? buckets[hoveredIndex] : null;

  return (
    <div className="bg-white border border-slate-200 rounded-xl p-5 flex flex-col justify-between">
      <div className="flex flex-wrap items-baseline justify-between gap-4 mb-4">
        <div>
          <h3 className="text-base font-semibold text-slate-900">
            Daily Spending ({days} Days)
          </h3>
          <p className="text-xs text-slate-500 mt-0.5 flex items-center gap-2">
            <span>
              Avg{' '}
              <span className="font-mono tabular-nums text-slate-700 font-medium">
                {formatCurrency(Math.round(averageDaily), currency)}/day
              </span>
            </span>
            {dailyTarget > 0 && (
              <>
                <span aria-hidden="true">·</span>
                <span>
                  Target{' '}
                  <span className="font-mono tabular-nums text-slate-700 font-medium">
                    {formatCurrency(dailyTarget, currency)}/day
                  </span>
                </span>
              </>
            )}
          </p>
        </div>

        <div className="text-right min-h-[20px]">
          {hovered ? (
            <div className="text-xs text-slate-700 flex items-center gap-2">
              <span className="font-medium">{hovered.fullLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums font-semibold text-teal-700">
                {formatCurrency(hovered.total, currency)}
              </span>
              <span aria-hidden="true">·</span>
              <span className="text-slate-500">
                {hovered.count} {hovered.count === 1 ? 'entry' : 'entries'}
              </span>
            </div>
          ) : (
            <div className="text-xs text-slate-500">
              Period total:{' '}
              <span className="font-mono tabular-nums font-semibold text-slate-800">
                {formatCurrency(totalPeriodSpend, currency)}
              </span>
            </div>
          )}
        </div>
      </div>

      <div className="relative w-full">
        <svg
          viewBox={`0 0 ${width} ${height}`}
          className="w-full h-52 overflow-visible select-none"
          role="img"
          aria-label={`Bar chart showing daily expenses over the last ${days} days`}
        >
          {/* Horizontal gridlines and Y ticks */}
          {yTicks.map((tick, idx) => (
            <g key={idx}>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={tick.y}
                y2={tick.y}
                stroke="#E2E8F0"
                strokeWidth="1"
              />
              <text
                x={padLeft - 10}
                y={tick.y + 4}
                textAnchor="end"
                className="fill-slate-400 text-[10px] font-mono tabular-nums"
              >
                {tick.val >= 1000
                  ? `${(tick.val / 1000).toFixed(tick.val >= 10000 ? 0 : 1)}k`
                  : Math.round(tick.val)}
              </text>
            </g>
          ))}

          {/* Daily budget target line */}
          {targetY !== null && targetY >= padTop && targetY <= padTop + plotHeight && (
            <g>
              <line
                x1={padLeft}
                x2={width - padRight}
                y1={targetY}
                y2={targetY}
                stroke="#D97706"
                strokeWidth="1.25"
                strokeDasharray="4 4"
              />
            </g>
          )}

          {/* Bars */}
          {buckets.map((bucket, idx) => {
            const barHeight = Math.max(
              bucket.total > 0 ? 4 : 2,
              (bucket.total / maxSpend) * plotHeight
            );
            const x = padLeft + idx * stepWidth + (stepWidth - barWidth) / 2;
            const y = padTop + plotHeight - barHeight;
            const isOverTarget = dailyTarget > 0 && bucket.total > dailyTarget;
            const isHovered = hoveredIndex === idx;

            const fill =
              bucket.total === 0
                ? '#E2E8F0'
                : isOverTarget
                  ? isHovered
                    ? '#B91C1C'
                    : '#DC2626'
                  : isHovered
                    ? '#115E59'
                    : '#0F766E';

            const showXLabel =
              days === 14
                ? idx === 0 || idx === 4 || idx === 9 || idx === buckets.length - 1
                : idx === 0 || idx === 9 || idx === 19 || idx === buckets.length - 1;

            return (
              <g
                key={bucket.date}
                onMouseEnter={() => setHoveredIndex(idx)}
                onMouseLeave={() => setHoveredIndex(null)}
                className="cursor-pointer"
              >
                {/* Invisible hit zone for effortless hovering */}
                <rect
                  x={padLeft + idx * stepWidth}
                  y={padTop}
                  width={stepWidth}
                  height={plotHeight}
                  fill="transparent"
                />
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barHeight}
                  rx={3}
                  fill={fill}
                  className="transition-colors duration-150"
                />
                {showXLabel && (
                  <text
                    x={x + barWidth / 2}
                    y={height - 8}
                    textAnchor="middle"
                    className="fill-slate-500 text-[10px]"
                  >
                    {bucket.shortLabel}
                  </text>
                )}
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
}
