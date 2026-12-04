export interface BarDatum { id: string; label: string; value: number; valueLabel: string; user: boolean }
export interface ScatterDatum { id: string; label: string; x: number; y: number; xLabel: string; yLabel: string; user: boolean; pareto: boolean }
export interface ChartTable { columns: string[]; rows: string[][] }
