export const MEASUREMENT_KINDS = [
  "weight",
  "waist",
  "chest",
  "arm",
  "body_fat",
] as const;

export type MeasurementKind = (typeof MEASUREMENT_KINDS)[number];

export type BodyMeasurement = {
  id: string;
  date: string;
  kind: MeasurementKind;
  value: number;
};

/** Unit labels for display (values stored as kg / cm / %). */
export const KIND_META: Record<
  MeasurementKind,
  { label: string; unit: string; unitImperial: string }
> = {
  weight: { label: "Weight", unit: "kg", unitImperial: "lb" },
  waist: { label: "Waist", unit: "cm", unitImperial: "in" },
  chest: { label: "Chest", unit: "cm", unitImperial: "in" },
  arm: { label: "Arm", unit: "cm", unitImperial: "in" },
  body_fat: { label: "Body fat", unit: "%", unitImperial: "%" },
};
