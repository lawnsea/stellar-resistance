export interface RegionConfig {
  readonly productionRate: number;
}

export const defaultRegionConfig: RegionConfig = {
  productionRate: 1.05,
};
