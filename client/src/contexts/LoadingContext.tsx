import React, { createContext, useCallback, useRef } from "react";

interface ILoadingProviderProps {
  children?: React.ReactNode;
}

interface ILoadingContext {
  increaseCounter: () => void;
  decreaseCounter: (value?: number) => void;
}

// eslint-disable-next-line react-refresh/only-export-components
export const LoadingContext = createContext<ILoadingContext>({
  decreaseCounter: () => {},
  increaseCounter: () => {},
});

export default function LoadingContextProvider({
  children,
}: ILoadingProviderProps) {
  const counterRef = useRef<number>(0);

  const onCounterChanged = useCallback(() => {
    const loader = document.getElementById("app-loading");
    if (loader) {
      if (counterRef.current <= 0) {
        counterRef.current = 0;
        loader.style.display = "block";
      } else {
        loader.style.display = "none";
      }
    }
  }, []);
  const increaseCounter = useCallback(() => {
    counterRef.current++;
    onCounterChanged();
  }, [onCounterChanged]);
  const decreaseCounter = useCallback(
    (value: number = 1) => {
      counterRef.current -= value;
      onCounterChanged();
    },
    [onCounterChanged]
  );

  return (
    <LoadingContext.Provider value={{ increaseCounter, decreaseCounter }}>
      {children}
      <div id="app-loading" style={{ display: "none" }}></div>
    </LoadingContext.Provider>
  );
}
