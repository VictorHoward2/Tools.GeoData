import { ISocketUserData, IUserExposedSimple } from "../../../api/data";
import { IAuthContext } from "../../../contexts/AuthContext";
import { EUserRole } from "../../../data";

export default function usePermissions(
  auth: IAuthContext,
  row: IUserExposedSimple | null,
  socketUserMap: Record<string, ISocketUserData>
) {
  const deletable =
    row != null && row._id !== auth.user?._id && row.role !== EUserRole.ADMIN;

  const editable =
    row != null && (row.role === EUserRole.USER || row._id === auth.user?._id);

  const lockable =
    row != null && row.role === EUserRole.USER && row._id !== auth.user?._id;

  const logoutable =
    row != null &&
    row.role !== EUserRole.ADMIN &&
    (row.role === EUserRole.USER || row._id !== auth.user?._id) &&
    socketUserMap[row._id]?.socketIds.length;

  const canChangePassword =
    row != null && (row.role === EUserRole.USER || row._id === auth.user?._id);

  const canChangeSeries =
    row != null &&
    row.role === EUserRole.USER &&
    auth.user?.role === EUserRole.ADMIN;

  return {
    deletable,
    editable,
    lockable,
    logoutable,
    canChangePassword,
    canChangeSeries,
  };
}
