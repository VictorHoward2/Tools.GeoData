import { useCallback, useContext, useEffect, useRef } from "react";
import { LoadingContext } from "./LoadingContext";

export function useLoadingContext() {
  const context = useContext(LoadingContext);
  if (context === undefined) {
    throw new Error(
      "useLoadingContext must be used within a LoadingContextProvider"
    );
  }

  const counterRef = useRef<number>(0);

  const doLoad = useCallback(() => {
    counterRef.current++;
    context.increaseCounter();
  }, [context]);

  const unLoad = useCallback(() => {
    counterRef.current--;
    context.decreaseCounter();
  }, [context]);

  useEffect(() => {
    return () => {
      // eslint-disable-next-line react-hooks/exhaustive-deps
      context.decreaseCounter(counterRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return {
    doLoad,
    unLoad,
  };
}
