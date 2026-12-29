/** WCAG contrast against white, cut and not rounded: 4.48 must not read as 4.5. */
export function contrastWithWhite(hex: string) {
  const [r, g, b] = [1, 3, 5].map((start) => {
    const channel = parseInt(hex.slice(start, start + 2), 16) / 255;
    return channel <= 0.04045 ? channel / 12.92 : ((channel + 0.055) / 1.055) ** 2.4;
  });
  return Math.floor((1.05 / (0.2126 * r + 0.7152 * g + 0.0722 * b + 0.05)) * 10) / 10;
}

/** The ground behind a see-through color. */
export const checkered = (base: string, square: string) =>
  `repeating-conic-gradient(${square} 0 25%, ${base} 0 50%) 0 0 / var(--spacing-12) var(--spacing-12)`;
