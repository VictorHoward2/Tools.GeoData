import { Navigate, useParams } from "react-router";
import { ERoutePath } from "../../config/route";

export default function AccountViewerNavigate() {
  const { userId } = useParams();
  return (
    <Navigate
      to={ERoutePath.USER_VIEWER}
      replace
      state={{ user: userId ? { _id: userId } : undefined }}
    />
  );
}
