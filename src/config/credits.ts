export const FEATURE_CREDIT_COSTS = {
  TEXT_TO_CAD_PREVIEW: 1,  // Initial preview
  TEXT_TO_CAD_REFINE: 2,   // Upgrade to high quality
  IMAGE_TO_CAD_LOW: 2,
  IMAGE_TO_CAD_HIGH: 5,
} as const;

export type FeatureKey = keyof typeof FEATURE_CREDIT_COSTS;
