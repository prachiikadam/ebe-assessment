import { 
  Radar, 
  RadarChart as RechartsRadarChart, 
  PolarGrid, 
  PolarAngleAxis, 
  PolarRadiusAxis, 
  ResponsiveContainer,
  Legend,
  Tooltip
} from 'recharts'
import './charts.css'

export interface RadarChartDataPoint {
  subject: string
  value: number
  fullMark: number
}

interface RadarChartProps {
  data: RadarChartDataPoint[]
  dataKey?: string
  fillColor?: string
  strokeColor?: string
  fillOpacity?: number
  title?: string
  height?: number
}

export default function RadarChart({
  data,
  dataKey = 'value',
  fillColor = '#3498db',
  strokeColor = '#2980b9',
  fillOpacity = 0.6,
  title,
  height = 400
}: RadarChartProps) {
  return (
    <div className="chart-container">
      {title && <h4 className="chart-title">{title}</h4>}
      <ResponsiveContainer width="100%" height={height}>
        <RechartsRadarChart data={data}>
          <PolarGrid stroke="#bdc3c7" />
          <PolarAngleAxis 
            dataKey="subject" 
            style={{ 
              fontSize: '0.9rem',
              fontWeight: 500,
              fill: '#2c3e50'
            }}
          />
          <PolarRadiusAxis 
            angle={90} 
            domain={[0, 100]}
            stroke="#7f8c8d"
            style={{ fontSize: '0.85rem' }}
          />
          <Radar
            name="Score (%)"
            dataKey={dataKey}
            stroke={strokeColor}
            fill={fillColor}
            fillOpacity={fillOpacity}
          />
          <Tooltip
            contentStyle={{
              backgroundColor: 'white',
              border: '1px solid #ddd',
              borderRadius: '4px',
              padding: '8px'
            }}
          />
          <Legend wrapperStyle={{ paddingTop: '20px' }} />
        </RechartsRadarChart>
      </ResponsiveContainer>
    </div>
  )
}
