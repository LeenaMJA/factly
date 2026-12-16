export const appearanceChoices = {
  paper: ["ivory", "white", "pink", "mint", "sky", "night"],
  ink: ["poppy", "blue", "green", "berry", "violet", "ochre"],
  type: ["editorial", "sans", "mono"],
  size: ["normal", "large", "small"],
  spacing: ["comfy", "compact"],
  pictures: ["full", "small", "hidden"],
  pattern: ["plain", "dots", "grid"],
} as const;

type Choices = typeof appearanceChoices;
export type Appearance = {
  -readonly [K in keyof Choices]: Choices[K][number];
};

export const defaultAppearance: Appearance = {
  paper: appearanceChoices.paper[0],
  ink: appearanceChoices.ink[0],
  type: appearanceChoices.type[0],
  size: appearanceChoices.size[0],
  spacing: appearanceChoices.spacing[0],
  pictures: appearanceChoices.pictures[0],
  pattern: appearanceChoices.pattern[0],
};

const choices = Object.entries(appearanceChoices);
export function isAppearance(value: unknown): value is Appearance {
  if (!value || typeof value !== "object" || Array.isArray(value)) return false;
  const fields = value as Record<string, unknown>;
  return (
    Object.keys(fields).length === choices.length &&
    choices.every(
      ([key, values]) =>
        Object.hasOwn(fields, key) && values.some((v) => v === fields[key]),
    )
  );
}
