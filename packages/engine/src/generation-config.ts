import type { RegionType } from "./region";

// Inclusive bounds.
export interface Range {
  readonly min: number;
  readonly max: number;
}

export interface GenerationConfig {
  readonly regionsPerPlanet: Range;
  readonly urbanShare: number;
  readonly productionCap: Readonly<Record<RegionType, Range>>;
  readonly populationShare: Range;
  readonly expectedStandardOfLiving: Range;
}

export const defaultGenerationConfig: GenerationConfig = {
  regionsPerPlanet: { min: 5, max: 10 },
  urbanShare: 0.4,
  productionCap: {
    urban: { min: 5000, max: 15000 },
    rural: { min: 500, max: 2000 },
  },
  populationShare: { min: 0.6, max: 1.1 },
  expectedStandardOfLiving: { min: 1, max: 1.3 },
};
