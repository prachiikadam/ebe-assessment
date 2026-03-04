/**
 * BarChart component types
 */

export interface BarChartDataPoint {
  name: string
  value: number
  maxValue?: number
  color?: string
}

export interface BarChartProps {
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
