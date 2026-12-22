import { useEffect, useRef, useState } from "react";
import { EErrorCode, fetcher, IRequestError } from "../../../api";
import Main from "../../common/Main";
import { GridRowSelectionModel } from "@mui/x-data-grid";
import { SpeedDial, SpeedDialAction, SpeedDialIcon } from "@mui/material";
import { IBackupExposedDetail, IBackupExposedSimple } from "../../../api/data";
import { useAuthContext } from "../../../contexts/useAuthContext";
import { toast } from "react-toastify";
import {
  Add,
  Cancel,
  Delete,
  List,
  PendingOutlined,
  PlayArrow,
  Replay,
} from "@mui/icons-material";
import BackupDialog, { IBackupDialogRef } from "./BackupDialog";
import BackupTable, { IBackupTableRow } from "./BackupTable";
import useSocketBackupChange from "./useSocketBackupChange";
import { EBackupStatus } from "../../../data/constant";
import { useTranslation } from "react-i18next";
import BackupDetailsDialog, {
  IBackupDetailsDialogRef,
} from "./BackupDetailsDialog";
import ReloadRequiredToast, {
  IReloadToastCategory,
} from "../../common/ReloadRequiredToast";
import i18n from "../../../config/i18n";
import { showCommonToastError } from "../../common/toast";
import usePermissions from "./usePermissions";
import RemoveBackupDialog, {
  IRemoveBackupDialogRef,
} from "./RemoveBackupDialog";

const TOAST_ID = "all.backups";

export default function ManageBackup() {
  const { t } = useTranslation();

  const [backups, setBackups] = useState<IBackupExposedDetail[]>([]);

  const editDialogRef = useRef<IBackupDialogRef | null>(null);
  const detailsDialogRef = useRef<IBackupDetailsDialogRef | null>(null);
  const removeDialogRef = useRef<IRemoveBackupDialogRef | null>(null);

  const auth = useAuthContext();

  const [loading, setLoading] = useState<boolean>(false);
  const [speedDialOpen, setSpeedDialOpen] = useState<boolean>(false);
  const [selectedRow, setSelectedRow] = useState<IBackupTableRow | null>(null);

  const { addeds, cancels, errors, runnings, successes, pendings, removeds } =
    useSocketBackupChange(backups);
  useEffect(() => {
    const has =
      addeds.length ||
      cancels.length ||
      errors.length ||
      runnings.length ||
      successes.length ||
      pendings.length ||
      removeds.length;

    const categories: IReloadToastCategory[] = [
      {
        title: i18n.t("common.component.reload-content.added"),
        values: addeds,
      },
      {
        title: i18n.t("common.component.reload-content.canceled"),
        values: cancels,
      },
      {
        title: i18n.t("common.component.reload-content.running"),
        values: runnings,
      },
      {
        title: i18n.t("common.component.reload-content.error"),
        values: errors,
      },
      {
        title: i18n.t("common.component.reload-content.success"),
        values: successes,
      },
      {
        title: i18n.t("common.component.reload-content.pending"),
        values: pendings,
      },
      {
        title: i18n.t("common.component.reload-content.removed"),
        values: removeds,
      },
    ];

    const component = <ReloadRequiredToast categories={categories} />;

    const timeOut = setTimeout(() => {
      if (!toast.isActive(TOAST_ID) && has) {
        toast(component, {
          toastId: TOAST_ID,
          type: "info",
          autoClose: false,
          position: "bottom-left",
          closeOnClick: false,
        });
      } else if (toast.isActive(TOAST_ID) && has) {
        toast.update(TOAST_ID, {
          render: component,
          type: "info",
          isLoading: false,
          autoClose: false,
          closeOnClick: false,
        });
      } else if (toast.isActive(TOAST_ID) && !has) {
        toast.dismiss(TOAST_ID);
      }
    }, 1000);
    return () => {
      clearTimeout(timeOut);
    };
  }, [addeds, cancels, errors, pendings, removeds, runnings, successes]);

  useEffect(() => {
    setLoading(true);
    fetcher
      .getAllBackups()
      .then((data) => {
        setBackups(data.sort((d1, d2) => d2.updatedAt - d1.updatedAt));
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const handleBackupUpdated = (
    backup: IBackupExposedSimple | IBackupExposedSimple[]
  ) => {
    const newBackups: IBackupExposedDetail[] = (
      Array.isArray(backup) ? backup : [backup]
    ).map((b): IBackupExposedDetail => {
      return {
        ...b,
        createdBy: auth.user,
        updatedBy: auth.user,
      };
    });

    setBackups([...newBackups, ...backups]);
  };

  const onSelectedDataChange = (rows: GridRowSelectionModel) => {
    const dialog = editDialogRef.current;
    if (dialog == null) return;
    if (rows.length > 0) {
      const first = rows[0];
      const data = backups.find((s) => s._id === first);
      if (data) {
        setSelectedRow(data as unknown as IBackupTableRow);
      }
    }
  };

  const reload = () => {
    setLoading(true);
    setBackups([]);
    fetcher
      .getAllBackups()
      .then((data) => {
        setBackups(data.sort((d1, d2) => d2.updatedAt - d1.updatedAt));
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const createBackup = () => {
    editDialogRef.current?.openDialog();
  };

  const runBackup = () => {
    if (selectedRow == null) return;
    fetcher
      .runBackup(selectedRow._id)
      .then(() => {
        setBackups((backups) =>
          backups.map((backup): IBackupExposedDetail => {
            if (backup._id === selectedRow._id) {
              return {
                ...backup,
                status: EBackupStatus.RUNNING,
                updatedBy: auth.user ?? null,
                updatedAt: Date.now(),
              };
            }
            return backup;
          })
        );
      })
      .catch((error) => {
        const resError = error as IRequestError;
        switch (resError.code) {
          case EErrorCode.NOT_FOUND: {
            showCommonToastError("error.request.no-backup-found");
            break;
          }
          case EErrorCode.BACKUP_ALREADY_RUNNING: {
            showCommonToastError("error.request.backup-already-running");
            break;
          }
          case EErrorCode.BACKUP_IS_SUCCESS: {
            showCommonToastError("error.request.backup-is-success");
            break;
          }
        }
      });
  };

  const cancelBackup = () => {
    if (selectedRow == null) return;
    fetcher
      .cancelBackup(selectedRow._id)
      .then(() => {
        setBackups((backups) =>
          backups.map((backup): IBackupExposedDetail => {
            if (backup._id === selectedRow._id) {
              return {
                ...backup,
                status: EBackupStatus.CANCEL,
                updatedBy: auth.user ?? null,
                updatedAt: Date.now(),
              };
            }
            return backup;
          })
        );
        setSelectedRow({ ...selectedRow, status: EBackupStatus.CANCEL });
      })
      .catch((error) => {
        const resError = error as IRequestError;
        switch (resError.code) {
          case EErrorCode.NOT_FOUND: {
            showCommonToastError("error.request.no-backup-found");
            break;
          }
          case EErrorCode.BACKUP_ALREADY_CANCEL: {
            showCommonToastError("error.request.backup-already-cancel");
            break;
          }
          case EErrorCode.BACKUP_IS_RUNNING: {
            showCommonToastError("error.request.backup-is-running");
            break;
          }
          case EErrorCode.BACKUP_IS_SUCCESS: {
            showCommonToastError("error.request.backup-is-success");
            break;
          }
          case EErrorCode.BACKUP_IS_ERROR: {
            showCommonToastError("error.request.backup-is-error");
            break;
          }
        }
      });
  };

  const pendingBackup = () => {
    if (selectedRow == null) return;
    fetcher
      .pendingBackup(selectedRow._id)
      .then(() => {
        setBackups((backups) =>
          backups.map((backup): IBackupExposedDetail => {
            if (backup._id === selectedRow._id) {
              return {
                ...backup,
                status: EBackupStatus.PENDING,
                updatedBy: auth.user ?? null,
                updatedAt: Date.now(),
              };
            }
            return backup;
          })
        );
        setSelectedRow({ ...selectedRow, status: EBackupStatus.PENDING });
      })
      .catch((error) => {
        const resError = error as IRequestError;
        switch (resError.code) {
          case EErrorCode.NOT_FOUND: {
            showCommonToastError("error.request.no-backup-found");
            break;
          }
          case EErrorCode.BACKUP_ALREADY_PENDING: {
            showCommonToastError("error.request.backup-already-pending");
            break;
          }
          case EErrorCode.BACKUP_IS_NOT_CANCEL: {
            showCommonToastError("error.request.backup-is-not-cancel");
            break;
          }
        }
      });
  };

  const removeBackup = (removeFile: boolean) => {
    if (selectedRow == null) return;
    fetcher
      .removeBackup(selectedRow._id, removeFile)
      .then(() => {
        setBackups((backups) =>
          backups.filter((backup) => {
            return backup._id !== selectedRow._id;
          })
        );
        setSelectedRow(null);
      })
      .catch((error) => {
        const resError = error as IRequestError;
        switch (resError.code) {
          case EErrorCode.NOT_FOUND: {
            showCommonToastError("error.request.no-backup-found");
            break;
          }
          case EErrorCode.BACKUP_IS_RUNNING: {
            showCommonToastError("error.request.backup-is-running");
            break;
          }
        }
      });
  };

  const openDetails = () => {
    detailsDialogRef.current?.openDialog();
  };

  const { cancelable, pendingable, removable, runnable } = usePermissions(
    auth,
    selectedRow
  );

  return (
    <Main>
      <BackupTable
        backups={backups}
        onRowSelectionModelChange={onSelectedDataChange}
        loading={loading}
      />

      <SpeedDial
        ariaLabel="Create new backup"
        sx={{ position: "absolute", bottom: 64, right: 16 }}
        icon={<SpeedDialIcon />}
        open={speedDialOpen}
        onOpen={() => setSpeedDialOpen(true)}
        onClose={() => setSpeedDialOpen(false)}
      >
        <SpeedDialAction
          icon={<Replay color="action" />}
          tooltipTitle={t("page.manage-backup.main.action-reload")}
          onClick={reload}
        />

        <SpeedDialAction
          icon={<Add color="info" />}
          tooltipTitle={t("page.manage-backup.main.action-new-backup")}
          onClick={createBackup}
        />

        {runnable && (
          <SpeedDialAction
            icon={<PlayArrow color="secondary" />}
            tooltipTitle={t("page.manage-backup.main.action-run-backup")}
            onClick={runBackup}
          />
        )}

        {cancelable && (
          <SpeedDialAction
            icon={<Cancel color="warning" />}
            tooltipTitle={t("page.manage-backup.main.action-cancel-backup")}
            onClick={cancelBackup}
          />
        )}

        {pendingable && (
          <SpeedDialAction
            icon={<PendingOutlined color="info" />}
            tooltipTitle={t("page.manage-backup.main.action-pending-backup")}
            onClick={pendingBackup}
          />
        )}

        {removable && (
          <SpeedDialAction
            icon={<Delete color="error" />}
            tooltipTitle={t("page.manage-backup.main.action-remove-backup")}
            onClick={() => removeDialogRef.current?.openDialog()}
          />
        )}

        {selectedRow != null && (
          <SpeedDialAction
            icon={<List color="success" />}
            tooltipTitle={t("page.manage-backup.main.action-see-details")}
            onClick={openDetails}
          />
        )}
      </SpeedDial>

      {/* Dialogs */}

      {/* Create backup dialog */}
      <BackupDialog ref={editDialogRef} onUpdated={handleBackupUpdated} />

      {/* Backup details */}
      <BackupDetailsDialog ref={detailsDialogRef} backup={selectedRow} />

      <RemoveBackupDialog ref={removeDialogRef} onRemoved={removeBackup} />
    </Main>
  );
}
