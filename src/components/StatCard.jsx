import React from 'react';
import { TrendingUp, TrendingDown, Minus } from 'lucide-react';

const StatCard = ({ 
  title, 
  value, 
  subtitle,
  icon: Icon, 
  trend, 
  trendValue,
  color = 'primary',
  onClick 
}) => {
  const colorClasses = {
    primary: 'bg-primary-100 text-primary-600',
    success: 'bg-success-100 text-success-600',
    warning: 'bg-warning-100 text-warning-600',
    danger: 'bg-danger-100 text-danger-600',
    purple: 'bg-purple-100 text-purple-600',
    blue: 'bg-blue-100 text-blue-600',
  };

  const trendIcons = {
    up: { icon: TrendingUp, color: 'text-success-600' },
    down: { icon: TrendingDown, color: 'text-danger-600' },
    neutral: { icon: Minus, color: 'text-secondary-400' },
  };

  const TrendIcon = trend ? trendIcons[trend]?.icon : null;
  const trendColor = trend ? trendIcons[trend]?.color : '';

  return (
    <div 
      className={`card group ${onClick ? 'cursor-pointer hover:shadow-lg transition-all' : ''}`}
      onClick={onClick}
    >
      <div className="card-body">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-sm font-medium text-secondary-500 mb-1">{title}</p>
            <p className="text-3xl font-bold text-secondary-900 group-hover:text-primary-600 transition-colors">
              {typeof value === 'number' ? value.toLocaleString() : value}
            </p>
            {subtitle && (
              <p className="text-sm text-secondary-400 mt-1">{subtitle}</p>
            )}
            {trend && trendValue && (
              <div className={`flex items-center gap-1 mt-2 ${trendColor}`}>
                {TrendIcon && <TrendIcon className="w-4 h-4" />}
                <span className="text-sm font-medium">{trendValue}</span>
              </div>
            )}
          </div>
          {Icon && (
            <div className={`p-3 rounded-xl ${colorClasses[color]}`}>
              <Icon className="w-6 h-6" />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};

export default StatCard;
