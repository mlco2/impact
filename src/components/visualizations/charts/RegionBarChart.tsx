import type { BarDatum } from '../types';
import { HardwareBarChart } from './HardwareBarChart';
export function RegionBarChart({ data }: { data: BarDatum[] }) { return <HardwareBarChart data={data} />; }
