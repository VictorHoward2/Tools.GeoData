import { useMediaQuery } from "@mui/material";
import { useMemo } from "react";

type BreakpointConfig<T> = {
  xs?: T; // <600px
  sm?: T; // 600–899px
  md?: T; // 900–1199px
  lg?: T; // 1200–1535px
  xl?: T; // ≥1536px
  default: T; // fallback
};

export function useResponsiveValue<T>(config: BreakpointConfig<T>): T {
  const isXs = useMediaQuery("(max-width:599px)");
  const isSm = useMediaQuery("(min-width:600px) and (max-width:899px)");
  const isMd = useMediaQuery("(min-width:900px) and (max-width:1199px)");
  const isLg = useMediaQuery("(min-width:1200px) and (max-width:1535px)");
  const isXl = useMediaQuery("(min-width:1536px)");

  return useMemo(() => {
    if (isXs && config.xs !== undefined) return config.xs;
    if (isSm && config.sm !== undefined) return config.sm;
    if (isMd && config.md !== undefined) return config.md;
    if (isLg && config.lg !== undefined) return config.lg;
    if (isXl && config.xl !== undefined) return config.xl;
    return config.default;
  }, [isXs, isSm, isMd, isLg, isXl, config]);
}
