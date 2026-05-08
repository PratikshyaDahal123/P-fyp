import React from 'react';

const BarChart = ({ 
  data = [], 
  title = '', 
  color = '#3B82F6', 
  unit = '',
  height = 120,
  maxValue = null 
}) => {
  if (!data || data.length === 0) return null;

  const max = maxValue || Math.max(...data, 1);
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  return (
    <div className="w-full">
      {title && (
        <h4 className="text-sm font-medium text-gray-600 mb-3">{title}</h4>
      )}
      <div className="relative" style={{ height: `${height}px` }}>
        <svg width="100%" height="100%" className="overflow-visible">
          {/* Grid lines */}
          <defs>
            <pattern id={`grid-${title?.replace(/\s+/g, '')}`} width="100%" height="20%" patternUnits="objectBoundingBox">
              <line x1="0" y1="100%" x2="100%" y2="100%" stroke="#f3f4f6" strokeWidth="1"/>
            </pattern>
          </defs>
          <rect width="100%" height="100%" fill={`url(#grid-${title?.replace(/\s+/g, '')})`} opacity="0.5"/>
          
          {/* Bars */}
          {data.map((value, index) => {
            const barHeight = (value / max) * (height - 30);
            const barWidth = `${100 / 7 - 2}%`;
            const x = `${(index / 7) * 100 + 1}%`;
            const y = height - barHeight - 15;
            
            return (
              <g key={index}>
                {/* Bar */}
                <rect
                  x={x}
                  y={y}
                  width={barWidth}
                  height={barHeight}
                  fill={color}
                  rx="2"
                  className="transition-all duration-300 hover:opacity-80"
                />
                
                {/* Value label */}
                <text
                  x={`${(index / 7) * 100 + (100 / 7) / 2}%`}
                  y={y - 5}
                  textAnchor="middle"
                  className="text-xs fill-gray-600 font-medium"
                >
                  {value}{unit}
                </text>
                
                {/* Day label */}
                <text
                  x={`${(index / 7) * 100 + (100 / 7) / 2}%`}
                  y={height - 2}
                  textAnchor="middle"
                  className="text-xs fill-gray-400"
                >
                  {days[index]}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
    </div>
  );
};

export default BarChart;