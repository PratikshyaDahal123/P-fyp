import React from 'react';
import { TrendingUp, TrendingDown } from 'lucide-react';

const ModernChart = ({ 
  data = [], 
  title = '', 
  color = '#3B82F6', 
  unit = '',
  type = 'bar',
  showTrend = true,
  goal = null
}) => {
  if (!data || data.length === 0) return null;

  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
  const totalValue = data.reduce((sum, val) => sum + val, 0);
  const avgValue = Math.round(totalValue / data.length);
  const maxDataValue = Math.max(...data);
  
  // Use the actual max data value for scaling, with minimum of 100 for calories, 10 for others
  const max = maxDataValue > 0 ? maxDataValue * 1.2 : (unit.includes('glass') ? 10 : (unit.includes('min') ? 60 : 500));
  
  const trend = data[data.length - 1] - data[0];
  const trendPositive = trend >= 0;

  return (
    <div className="bg-card rounded-2xl border border-border p-6 hover:shadow-lg transition-all duration-300">
      {/* Header */}
      <div className="flex items-center justify-between mb-4">
        <div>
          <h3 className="text-lg font-semibold text-foreground">{title}</h3>
          <p className="text-sm text-muted-foreground">Last 7 days</p>
        </div>
        {showTrend && (
          <div className={`flex items-center gap-1 px-3 py-1.5 rounded-full text-xs font-medium ${
            trendPositive ? 'bg-green-100 text-green-700' : 'bg-red-100 text-red-700'
          }`}>
            {trendPositive ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
            {trendPositive ? '+' : ''}{trend}{unit}
          </div>
        )}
      </div>

      {/* Bar Chart */}
      {type === 'bar' && (
        <div className="h-56 flex items-end gap-3 pt-8 pb-2">
          {data.map((value, index) => {
            // Calculate height percentage - ensure minimum visibility
            const heightPercent = max > 0 ? Math.max((value / max) * 100, value > 0 ? 8 : 2) : 2;
            
            return (
              <div key={index} className="flex-1 flex flex-col items-center group relative">
                {/* Value label - always visible above bar */}
                <div className="absolute -top-6 left-1/2 transform -translate-x-1/2 text-xs font-semibold text-foreground whitespace-nowrap">
                  {value > 0 ? value : '—'}
                </div>
                
                {/* Bar container */}
                <div className="w-full h-40 flex items-end justify-center">
                  <div 
                    className="w-full max-w-12 rounded-t-lg transition-all duration-500 ease-out group-hover:opacity-80 relative overflow-hidden"
                    style={{ 
                      height: `${heightPercent}%`,
                      backgroundColor: color,
                      minHeight: value > 0 ? '12px' : '4px',
                      boxShadow: value > 0 ? `0 4px 12px ${color}40` : 'none'
                    }}
                  >
                    {/* Gradient overlay */}
                    <div 
                      className="absolute inset-0 bg-gradient-to-t from-black/10 to-white/20" 
                    />
                  </div>
                </div>
                
                {/* Day label */}
                <span className="text-xs text-muted-foreground mt-3 font-medium">
                  {days[index]}
                </span>
              </div>
            );
          })}
        </div>
      )}

      {/* Line Chart */}
      {type === 'line' && (
        <div className="h-48 relative">
          {/* Chart container */}
          <div className="flex items-end justify-between h-36 px-2 border-b border-gray-200">
            {data.map((value, i) => {
              const heightPercent = max > 0 ? Math.max((value / max) * 100, value > 0 ? 10 : 2) : 2;
              return (
                <div key={i} className="flex-1 flex flex-col items-center mx-1 group">
                  {/* Value label */}
                  <span className="text-xs font-bold text-foreground mb-1">
                    {value}
                  </span>
                  {/* Bar */}
                  <div 
                    className="w-full max-w-8 rounded-t transition-all duration-300 group-hover:opacity-80"
                    style={{ 
                      height: `${heightPercent}%`,
                      backgroundColor: color,
                      minHeight: '4px'
                    }}
                  />
                </div>
              );
            })}
          </div>
          
          {/* Day labels */}
          <div className="flex justify-between px-2 mt-2">
            {days.map((day, i) => (
              <span key={i} className="flex-1 text-center text-xs text-muted-foreground font-medium">
                {day}
              </span>
            ))}
          </div>
          
          {/* Goal indicator */}
          {goal && (
            <div className="absolute left-0 right-0 flex items-center gap-2 px-4" style={{ bottom: `${Math.min((goal / max) * 100, 90) + 20}%` }}>
              <div className="flex-1 border-t-2 border-dashed border-amber-400"></div>
              <span className="text-xs text-amber-600 font-medium">Goal: {goal}{unit}</span>
            </div>
          )}
        </div>
      )}

      {/* Stats Footer */}
      <div className="grid grid-cols-2 gap-4 pt-4 mt-4 border-t border-border">
        <div className="text-center">
          <div className="text-2xl font-bold" style={{ color }}>
            {avgValue}
          </div>
          <div className="text-xs text-muted-foreground">Daily Avg</div>
        </div>
        <div className="text-center">
          <div className="text-2xl font-bold text-foreground">
            {totalValue}
          </div>
          <div className="text-xs text-muted-foreground">Weekly Total</div>
        </div>
      </div>
    </div>
  );
};

export default ModernChart;