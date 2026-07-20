import { Navigate } from "react-router";
import { useAuthContext } from "../../contexts/useAuthContext";
import { ERoutePath } from "../../config/route";
import useRoute from "../../contexts/useRoute";
import React from "react";

interface IProps {
  children?: React.ReactNode;
}

export default function RequireNotAuth({ children }: IProps) {
  const { user, isLogin } = useAuthContext();
  const { location } = useRoute();
  if (isLogin && user != null) {
    return <Navigate to={location.state?.from ?? ERoutePath.HOME} />;
  }

  return <>{children}</>;
}
