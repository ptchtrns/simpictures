export type WatermarkVariant = 'dark' | 'white';

export type WatermarkConfig = {
  x: number;
  y: number;
  scale: number;
  opacity: number;
  variant: WatermarkVariant;
};
