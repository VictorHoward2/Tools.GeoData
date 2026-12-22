import { useEffect, useRef, useState } from "react";
import { fetcher } from "../../../api";
import Main from "../../common/Main";
import { ESocketEventClient } from "../../../data";
import { GridRowSelectionModel } from "@mui/x-data-grid";
import { SpeedDial, SpeedDialAction, SpeedDialIcon } from "@mui/material";
import { IUserExposedDetail, IUserExposedSimple } from "../../../api/data";
import { useAuthContext } from "../../../contexts/useAuthContext";
import { useSocketContext } from "../../../contexts/useSocketContext";
import { toast } from "react-toastify";
import {
  Add,
  Dataset,
  Delete,
  Edit,
  Lock,
  LockOpen,
  Logout,
  Replay,
  VpnKey,
} from "@mui/icons-material";
import ConfirmDialog, { IConfirmDialogRef } from "../../common/ConfirmDialog";
import UserTable, { IUserTableRow } from "./UserTable";
import UserDialog, { IUserDialogRef } from "./UserDialog";
import useSocketUserMap from "./useSocketUserMap";
import usePermissions from "./usePermissions";
import ChangePasswordDialog, {
  IChangePasswordDialogRef,
} from "./PasswordChangeDialog";
import ManageSeriesDialog, {
  IManageSeriesDialogRef,
} from "./ManageSeriesDialog";
import useSocketUserChange from "./useSocketUserChange";
import { useTranslation } from "react-i18next";
import i18n from "../../../config/i18n";
import ReloadRequiredToast, {
  IReloadToastCategory,
} from "../../common/ReloadRequiredToast";

const TOAST_ID = "update.delete.remove.users";

export default function ManageUser() {
  const { t } = useTranslation();

  const [users, setUsers] = useState<IUserExposedDetail[]>([]);
  const [speedDialOpen, setSpeedDialOpen] = useState<boolean>(false);

  const editDialogRef = useRef<IUserDialogRef | null>(null);
  const confirmRemoveDialogRef = useRef<IConfirmDialogRef | null>(null);
  const changePasswordDialogRef = useRef<IChangePasswordDialogRef | null>(null);
  const manageSeriesDialogRef = useRef<IManageSeriesDialogRef | null>(null);

  const { socketUserMap } = useSocketUserMap();

  const auth = useAuthContext();
  const socketContext = useSocketContext();

  const [loading, setLoading] = useState<boolean>(false);
  const [selectedRow, setSelectedRow] = useState<IUserTableRow | null>(null);

  const { addeds, removeds, updateds } = useSocketUserChange(users);
  useEffect(() => {
    const has = addeds.length || removeds.length || updateds.length;

    const categories: IReloadToastCategory[] = [
      {
        title: i18n.t("common.component.reload-content.added"),
        values: addeds,
      },
      {
        title: i18n.t("common.component.reload-content.updated"),
        values: updateds,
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
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [addeds, removeds, updateds]);

  useEffect(() => {
    setLoading(true);
    fetcher
      .searchUsers({})
      .then((data) => {
        setUsers(data.sort((d1, d2) => d2.updatedAt - d1.updatedAt));
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const handleUserUpdated = (user: IUserExposedSimple, isUpdated: boolean) => {
    if (isUpdated) {
      setUsers(
        users.map((s) => {
          if (s._id === user._id) {
            return {
              ...s,
              ...user,
              updatedBy: auth.user,
            };
          }
          return s;
        })
      );
      if (selectedRow != null && selectedRow._id === user._id) {
        setSelectedRow({ ...selectedRow, ...user });
      }
    } else {
      const newUser: IUserExposedDetail = {
        ...user,
        createdBy: auth.user,
        updatedBy: auth.user,
      };
      setUsers([newUser, ...users]);
    }
  };

  const createUser = () => {
    editDialogRef.current?.openDialog();
  };

  const updateUser = () => {
    editDialogRef.current?.openDialog(selectedRow ?? undefined, false);
  };

  const deleteUser = () => {
    if (selectedRow == null) return;
    confirmRemoveDialogRef.current?.openDialog((confirmed) => {
      if (confirmed) {
        fetcher.deleteUser(selectedRow._id).then(() => {
          setUsers((series) => series.filter((s) => s._id !== selectedRow._id));
          setSelectedRow(null);
        });
      }
    });
  };

  const onSelectedDataChange = (rows: GridRowSelectionModel) => {
    const dialog = editDialogRef.current;
    if (dialog == null) return;
    if (rows.length > 0) {
      const first = rows[0];
      const data = users.find((s) => s._id === first);
      if (data) {
        setSelectedRow(data as IUserTableRow);
      }
    }
  };

  const activeUser = async () => {
    if (selectedRow != null) {
      const newActive = !selectedRow.active;
      const user = await fetcher.changeUserInfo(selectedRow._id, {
        active: newActive,
      });
      handleUserUpdated(user, true);
      if (!newActive) {
        logoutUser();
      }
    }
  };

  const logoutUser = () => {
    if (selectedRow != null && socketContext.socket != null) {
      socketContext.socket.emit(
        ESocketEventClient.REQ_LOGOUT_USER,
        selectedRow._id
      );
    }
  };

  const changePassword = () => {
    const changePasswordDialog = changePasswordDialogRef.current;
    if (changePasswordDialog && selectedRow) {
      changePasswordDialog.openDialog(selectedRow._id);
    }
  };

  const changeSeries = () => {
    const manageSeriesDialog = manageSeriesDialogRef.current;
    if (manageSeriesDialog && selectedRow) {
      manageSeriesDialog.openDialog(selectedRow);
    }
  };

  const reload = () => {
    setLoading(true);
    setUsers([]);
    fetcher
      .searchUsers({})
      .then((data) => {
        setUsers(data.sort((d1, d2) => d2.updatedAt - d1.updatedAt));
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const {
    canChangePassword,
    canChangeSeries,
    deletable,
    editable,
    lockable,
    logoutable,
  } = usePermissions(auth, selectedRow, socketUserMap);

  return (
    <Main>
      <UserTable
        users={users}
        socketUserMap={socketUserMap}
        onRowSelectionModelChange={onSelectedDataChange}
        loading={loading}
      />

      <SpeedDial
        ariaLabel="User Actions"
        sx={{ position: "absolute", bottom: 64, right: 16 }}
        icon={<SpeedDialIcon />}
        open={speedDialOpen}
        onOpen={() => setSpeedDialOpen(true)}
        onClose={() => setSpeedDialOpen(false)}
      >
        <SpeedDialAction
          icon={<Replay color="action" />}
          tooltipTitle={t("page.manage-user.main.action-reload")}
          onClick={reload}
        />

        <SpeedDialAction
          icon={<Add color="info" />}
          tooltipTitle={t("page.manage-user.main.action-new-user")}
          onClick={createUser}
        />

        {deletable && (
          <SpeedDialAction
            icon={<Delete color="error" />}
            tooltipTitle={t("page.manage-user.main.action-delete-user")}
            onClick={deleteUser}
          />
        )}
        {editable && (
          <SpeedDialAction
            icon={<Edit color="secondary" />}
            tooltipTitle={t("page.manage-user.main.action-edit-user")}
            onClick={updateUser}
          />
        )}
        {lockable && (
          <SpeedDialAction
            icon={
              selectedRow?.active ? (
                <Lock color="warning" />
              ) : (
                <LockOpen color="warning" />
              )
            }
            tooltipTitle={
              selectedRow?.active
                ? t("page.manage-user.main.action-lock-user")
                : t("page.manage-user.main.action-unlock-user")
            }
            onClick={activeUser}
          />
        )}
        {logoutable && (
          <SpeedDialAction
            icon={<Logout color="primary" />}
            tooltipTitle={t("page.manage-user.main.action-logout-user")}
            onClick={logoutUser}
          />
        )}
        {canChangePassword && (
          <SpeedDialAction
            icon={<VpnKey color="primary" />}
            tooltipTitle={t("page.manage-user.main.action-change-password")}
            onClick={changePassword}
          />
        )}
        {canChangeSeries && (
          <SpeedDialAction
            icon={<Dataset color="success" />}
            tooltipTitle={t("page.manage-user.main.action-change-series")}
            onClick={changeSeries}
          />
        )}
      </SpeedDial>

      {/* Dialogs */}

      {/* Edit/create user dialog */}
      <UserDialog ref={editDialogRef} onUpdated={handleUserUpdated} />

      {/* Change password dialog */}
      <ChangePasswordDialog
        ref={changePasswordDialogRef}
        onUpdated={handleUserUpdated}
        forceLogout={logoutUser}
        auth={auth.user}
      />

      {/* Confirm remove user dialog */}
      <ConfirmDialog
        title={t("page.manage-user.remove-user-dialog.title")}
        content={t("page.manage-user.remove-user-dialog.content")}
        ref={confirmRemoveDialogRef}
      />

      {/* Manage series dialog */}
      <ManageSeriesDialog
        onUpdated={handleUserUpdated}
        ref={manageSeriesDialogRef}
      />
    </Main>
  );
}
