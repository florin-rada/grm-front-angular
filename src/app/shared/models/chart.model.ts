export interface ChartDataPoint {
  name: string;
  value: number;
}

export interface ChartSeries {
  name: string;
  series: ChartDataPoint[];
}

export interface Delta {
  value: number;
  percent: number;
  direction: 'up' | 'down' | 'flat';
}
