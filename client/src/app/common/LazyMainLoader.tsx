import React, { Suspense } from "react";
import MainSkeleton from "./MainSkeleton";

interface IProps {
  children?: React.ReactNode;
}
const LazyMainLoader = ({ children }: IProps) => {
  return <Suspense fallback={<MainSkeleton />}>{children}</Suspense>;
};

export default LazyMainLoader;
