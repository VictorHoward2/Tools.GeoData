import { Navigate } from "react-router";
import { useAuthContext } from "../../contexts/useAuthContext";
import { EUserRole } from "../../data";
import { ERoutePath } from "../../config/route";
import useRoute from "../../contexts/useRoute";
import React from "react";
import AccessWrapper from "./AccessWrapper";

interface IProps {
  role?: EUserRole;
  children?: React.ReactNode;
}

export default function RequireAuth({ role, children }: IProps) {
  const { user, isLogin } = useAuthContext();
  const { location } = useRoute();
  if (!isLogin || user == null) {
    return (
      <Navigate to={ERoutePath.LOGIN} state={{ from: location.pathname }} />
    );
  }

  return (
    <AccessWrapper access={role == null || Boolean(user.role & role)}>
      {children}
    </AccessWrapper>
  );
}
