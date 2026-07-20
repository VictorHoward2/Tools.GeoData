import NoAccess from "./NoAcess";
import React from "react";

interface IProps {
  access: boolean;
  children?: React.ReactNode;
}

export default function AccessWrapper({ access, children }: IProps) {
  if (!access) {
    return <NoAccess />;
  }
  return <>{children}</>;
}
