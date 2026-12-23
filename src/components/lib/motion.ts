export const pause = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

/** Asked at the moment it matters, so changing the setting works without a reload. */
export const prefersLessMotion = () => window.matchMedia("(prefers-reduced-motion: reduce)").matches;
