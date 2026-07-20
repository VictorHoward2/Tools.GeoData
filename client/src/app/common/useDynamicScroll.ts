import { useCallback } from "react";

export default function useDynamicScroll() {
  const moveTo = useCallback((id: string) => {
    const element = document.querySelector(id);
    if (element) {
      element.scrollIntoView({ behavior: "smooth", block: "center" });
    }
  }, []);
  return moveTo;
}
