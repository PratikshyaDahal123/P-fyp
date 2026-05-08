import React from 'react';

const LineChart = ({ 
  data = [], 
  title = '', 
  color = '#10B981', 
  unit = '',
  height = 120,
  maxValue = null 
}) => {
  if (!data || data.length === 0) return null;

  const max = maxValue || Math.max(...data, 1);
  const days = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];

  // Calculate points for the line
  const points = data.map((value, index) => {
    const x = data.length > 1 ? (index / (data.length - 1)) * 100 : 50;
    const y = 100 - ((value / max) * 70); // Leave 30% margin for labels
    return { x, y, value };
  }).filter(point => !isNaN(point.y));

  const pathData = points.length > 1 
    ? `M ${points[0].x} ${points[0].y} ` + 
      points.slice(1).map(point => `L ${point.x} ${point.y}`).join(' ')
    : '';

  return (
    <div className="w-full">
      {title && (
        <h4 className="text-sm font-medium text-gray-600 mb-3">{title}</h4>
      )}
      <div className="relative" style={{ height: `${height}px` }}>
        <svg width="100%" height="100%" viewBox="0 0 100 100" preserveAspectRatio="none" className="overflow-visible">
          {/* Grid lines */}
          <defs>
            <pattern id={`grid-line-${title?.replace(/\s+/g, '')}`} width="100" height="20" patternUnits="userSpaceOnUse">
              <line x1="0" y1="20" x2="100" y2="20" stroke="#f3f4f6" strokeWidth="0.5"/>
            </pattern>
          </defs>
          <rect width="100" height="100" fill={`url(#grid-line-${title?.replace(/\s+/g, '')})`} opacity="0.5"/>
          
          {/* Area under the line */}
          {pathData && (
            <path
              d={`${pathData} L 100 100 L 0 100 Z`}
              fill={color}
              opacity="0.1"
              className="transition-all duration-300"
            />
          )}
          
          {/* Main line */}
          {pathData && (
            <path
              d={pathData}
              fill="none"
              stroke={color}
              strokeWidth="2"
              strokeLinecap="round"
              strokeLinejoin="round"
              className="transition-all duration-300"
            />
          )}
          
          {/* Data points */}
          {points.map((point, index) => (
            <g key={index}>
              <circle
                cx={point.x}
                cy={point.y}
                r="3"
                fill={color}
                stroke="white"
                strokeWidth="2"
                className="transition-all duration-300 hover:r-4"
              />
            </g>
          ))}
        </svg>
        
        {/* Value labels and day labels (positioned absolutely) */}
        <div className="absolute inset-0 pointer-events-none">
          {points.map((point, index) => (
            <div key={index} className="absolute" style={{ 
              left: `${point.x}%`, 
              top: `${point.y * (height / 100) - 25}px`,
              transform: 'translateX(-50%)'
            }}>
              <div className="text-xs font-medium text-gray-600 bg-white px-1 rounded shadow-sm">
                {point.value}{unit}
              </div>
            </div>
          ))}
          {points.map((point, index) => (
            <div key={`day-${index}`} className="absolute" style={{ 
              left: `${point.x}%`, 
              bottom: '2px',
              transform: 'translateX(-50%)'
            }}>
              <div className="text-xs text-gray-400">
                {days[index]}
              </div>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default LineChart;