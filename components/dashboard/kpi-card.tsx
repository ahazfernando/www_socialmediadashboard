'use client';

import { Card, CardContent } from '@/components/ui/card';
import { LucideIcon, TrendingUp, TrendingDown, Minus } from 'lucide-react';
import { cn } from '@/lib/utils';

interface KPICardProps {
  title: string;
  value: number;
  previousValue?: number;
  formatValue?: (value: number) => string;
  icon: LucideIcon;
  color: 'blue' | 'pink' | 'green' | 'orange' | 'purple' | 'red';
}

const colorConfig = {
  blue: { hex: '#1877F2', bg: 'bg-blue-100', icon: 'text-blue-600' },
  pink: { hex: '#E4405F', bg: 'bg-pink-100', icon: 'text-pink-600' },
  green: { hex: '#10B981', bg: 'bg-green-100', icon: 'text-green-600' },
  orange: { hex: '#F59E0B', bg: 'bg-orange-100', icon: 'text-orange-600' },
  purple: { hex: '#8B5CF6', bg: 'bg-purple-100', icon: 'text-purple-600' },
  red: { hex: '#EF4444', bg: 'bg-red-100', icon: 'text-red-600' },
};

// Mini chart component for background
const MiniChart = ({ data, color }: { data: number[]; color: string }) => {
  if (data.length === 0) return null;

  const max = Math.max(...data);
  const min = Math.min(...data);
  const range = max - min || 1;

  const points = data
    .map((value, index) => {
      const x = (index / (data.length - 1)) * 100;
      const y = 100 - ((value - min) / range) * 100;
      return `${x},${y}`;
    })
    .join(' ');

  return (
    <svg className="w-full h-full" preserveAspectRatio="none" viewBox="0 0 100 100">
      <polyline fill="none" stroke={color} strokeWidth="2" points={points} vectorEffect="non-scaling-stroke" />
    </svg>
  );
};

export function KPICard({
  title,
  value,
  previousValue,
  formatValue = (v) => v.toLocaleString(),
  icon: Icon,
  color,
}: KPICardProps) {
  const change =
    previousValue !== undefined && previousValue !== 0
      ? ((value - previousValue) / previousValue) * 100
      : 0;

  const colors = colorConfig[color];

  const getChangeIcon = () => {
    if (change > 0) return TrendingUp;
    if (change < 0) return TrendingDown;
    return Minus;
  };

  const getChangeColor = () => {
    if (change > 0) return 'text-green-500';
    if (change < 0) return 'text-red-500';
    return 'text-gray-500';
  };

  const ChangeIcon = getChangeIcon();

  // Generate sample chart data
  const chartData = Array.from({ length: 7 }, (_, i) => {
    const variation = (Math.random() - 0.5) * 0.1;
    return Math.max(0, value * (1 + variation * (i / 6)));
  });

  return (
    <Card className="relative overflow-hidden bg-card backdrop-blur-sm border-border/50 hover:shadow-lg transition-all duration-300 aspect-square sm:aspect-auto sm:h-48 rounded-none">
      {/* Background Chart */}
      <div className="absolute inset-0 opacity-20 pointer-events-none mt-20">
        <MiniChart data={chartData} color={colors.hex} />
      </div>

      {/* Card Content */}
      <CardContent className="relative z-10 p-3 sm:p-4 h-full flex items-center justify-start">
        {/* Column aligned left but vertically centered */}
        <div className="flex flex-col items-start justify-center gap-1.5 sm:gap-2 w-full">
          {/* Change percentage */}
          <div className={cn('flex items-center gap-1 text-xs font-medium', getChangeColor())}>
            <ChangeIcon className="h-3 w-3" />
            {Math.abs(change).toFixed(0)}%
          </div>

          {/* Icon + Title */}
          <div className="flex items-center gap-2">
            <div className={cn('p-1.5 rounded-none', colors.bg)}>
              <Icon className={cn('h-4 w-4', colors.icon)} />
            </div>
            <p className="text-xs sm:text-sm font-medium text-foreground leading-tight">{title}</p>
          </div>

          {/* Value */}
          <p className="text-3xl sm:text-5xl font-bold text-foreground leading-tight">{formatValue(value)}</p>
        </div>
      </CardContent>
    </Card>
  );
}
