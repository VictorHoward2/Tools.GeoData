import { IAuthContext } from "../../../contexts/AuthContext";
import { EBackupStatus } from "../../../data/constant";
import { IBackupTableRow } from "./BackupTable";

export default function usePermissions(
  _auth: IAuthContext,
  row: IBackupTableRow | null
) {
  const runnable =
    row != null &&
    Boolean(
      row.status &
        (EBackupStatus.PENDING | EBackupStatus.CANCEL | EBackupStatus.ERROR)
    );

  const cancelable = row != null && Boolean(row.status & EBackupStatus.PENDING);

  const pendingable = row != null && Boolean(row.status & EBackupStatus.CANCEL);

  const removable = row != null && row.status !== EBackupStatus.RUNNING;

  return {
    runnable,
    cancelable,
    pendingable,
    removable,
  };
}
