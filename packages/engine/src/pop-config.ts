export interface PopConfig {
  readonly maxSize: number;
  readonly expectationAdjustmentRate: number;
  readonly baseBirthRate: number;
  readonly baseDeathRate: number;
  readonly prosperityResponse: number;
  readonly prosperityCurvature: number;
  readonly deprivationResponse: number;
  readonly deprivationCurvature: number;
}

export const defaultPopConfig: PopConfig = {
  maxSize: 5000,
  expectationAdjustmentRate: 0.1,
  baseBirthRate: 0.01,
  baseDeathRate: 0.01,
  prosperityResponse: 1.4,
  prosperityCurvature: 1,
  deprivationResponse: 4,
  deprivationCurvature: 4,
};
