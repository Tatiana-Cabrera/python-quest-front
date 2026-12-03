import { MetricsData } from './metrics.model';

/** Contrato de persistencia de métricas (igual que ProgressRepository: hoy local, mañana API). */
export abstract class MetricsRepository {
  abstract load(): Promise<MetricsData>;
  abstract save(data: MetricsData): Promise<void>;
  abstract clear(): Promise<void>;
}
