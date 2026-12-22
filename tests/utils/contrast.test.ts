import { describe, it, expect } from "vitest";
import config from "../../tailwind.config";

const colors = config.theme?.extend?.colors as Record<
  string,
  string | Record<string, string>
>;

function hex(name: string): string {
  const direct = colors[name];
  if (typeof direct === "string") return direct;
  const [ramp, step] = name.split("-");
  return (colors[ramp] as Record<string, string>)[step];
}

/** WCAG 2 relative luminance. */
function luminance(name: string): number {
  const [r, g, b] = [1, 3, 5]
    .map((i) => parseInt(hex(name).slice(i, i + 2), 16) / 255)
    .map((c) => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4));
  return 0.2126 * r + 0.7152 * g + 0.0722 * b;
}

function contrast(a: string, b: string): number {
  const [light, dark] = [luminance(a), luminance(b)].sort((x, y) => y - x);
  return (light + 0.05) / (dark + 0.05);
}

const GROUNDS = [
  "aura-bg",
  "aura-surface",
  "aura-surface-elevated",
  "aura-accent-light",
];

describe("palette contrast", () => {
  const text = ["aura-text-primary", "aura-text-secondary", "aura-text-tertiary"];
  const pairs = text.flatMap((ink) => GROUNDS.map((ground) => [ink, ground]));

  // Status colours sit on the page, on a card, or on their own light ground.
  const statuses = ["aura-success", "aura-warning"].flatMap((status) =>
    ["aura-bg", "aura-surface", "aura-surface-elevated", `${status}-light`].map(
      (ground) => [status, ground],
    ),
  );

  it.each([...pairs, ...statuses, ["timber-700", "aura-error-light"]])(
    "%s is readable as small text on %s",
    (ink, ground) => {
      expect(contrast(ink, ground)).toBeGreaterThanOrEqual(4.5);
    },
  );

  it.each(["aura-text-primary", "aura-error"])(
    "a %s focus ring stands out from the page",
    (ring) => {
      expect(contrast(ring, "aura-bg")).toBeGreaterThanOrEqual(3);
    },
  );
});
