import {
  BarChart as RechartsBarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell
} from 'recharts'
import './charts.css'

export interface BarChartDataPoint {
  name: string
  value: number
  maxValue?: number
  color?: string
}

interface BarChartProps {
  data: BarChartDataPoint[]
  dataKey?: string
  xAxisKey?: string
  fillColor?: string
  title?: string
  height?: number
  showGrid?: boolean
  yAxisLabel?: string
  maxValue?: number
}

export default function BarChart({
  data,
  dataKey = 'value',
  xAxisKey = 'name',
  title,
  height = 400,
  showGrid = true,
  yAxisLabel,
  maxValue = 100
}: BarChartProps) {
  const getColor = (percentage: number) => {
    if (percentage >= 80) return '#10b981'
    if (percentage >= 60) return '#f59e0b'
    return '#ef4444'
  }

  const CustomTooltip = ({ active, payload }: any) => {
    if (active && payload && payload.length) {
      const data = payload[0]
      return (
        <div className="custom-tooltip">
          <p className="tooltip-label">{data.payload.name}</p>
          <p className="tooltip-value">
            <span className="tooltip-score">{data.value}%</span>
          </p>
        </div>
      )
    }
    return null
  }

  return (
    <div className="chart-container">
      {title && <h4 className="chart-title">{title}</h4>}
      <ResponsiveContainer width="100%" height={height}>
        <RechartsBarChart 
          data={data}
          margin={{ top: 30, right: 40, left: 20, bottom: 70 }}
        >
          {showGrid && <CartesianGrid strokeDasharray="3 3" stroke="#e5e7eb" opacity={0.5} />}
          <XAxis 
            dataKey={xAxisKey}
            angle={-45}
            textAnchor="end"
            height={80}
            style={{ 
              fontSize: '0.875rem',
              fontWeight: 500,
              fill: '#6b7280'
            }}
            stroke="#d1d5db"
            tickLine={false}
          />
          <YAxis 
            domain={[0, maxValue]}
            label={yAxisLabel ? { 
              value: yAxisLabel, 
              angle: -90, 
              position: 'insideLeft',
              style: { 
                textAnchor: 'middle',
                fill: '#6b7280',
                fontSize: '0.875rem',
                fontWeight: 500
              } 
            } : undefined}
            style={{ 
              fontSize: '0.875rem',
              fill: '#6b7280'
            }}
            stroke="#d1d5db"
            tickLine={false}
            axisLine={false}
          />
          <Tooltip content={<CustomTooltip />} cursor={{ fill: 'rgba(0, 0, 0, 0.05)' }} />
          <Bar 
            dataKey={dataKey} 
            name="Score (%)" 
            radius={[6, 6, 0, 0]} 
            barSize={35}
            animationDuration={800}
            animationBegin={0}
          >
            {data.map((entry, index) => {
              const percentage = entry.value
              const color = entry.color || getColor(percentage)
              return <Cell key={`cell-${index}`} fill={color} />
            })}
          </Bar>
        </RechartsBarChart>
      </ResponsiveContainer>
    </div>
  )
}
