import {
  Card,
  CardContent,
  SpeedDial,
  SpeedDialAction,
  SpeedDialIcon,
  Stack,
  Typography,
} from "@mui/material";
import { useAuthContext } from "../../contexts/useAuthContext";
import { EDateFormat, ESocketEventClient, EUserRole } from "../../data";
import AccessWrapper from "../common/AccessWrapper";
import Main from "../common/Main";
import { useLocation } from "react-router";
import { useEffect, useRef, useState } from "react";
import { IUserExposedDetail, IUserExposedSimple } from "../../api/data";
import PageNotFound from "../common/PageNotFound";
import { EErrorCode, fetcher, IRequestError } from "../../api";
import { format } from "date-fns";
import usePermissions from "../manage/manage-user/usePermissions";
import {
  Replay,
  Delete,
  Edit,
  LockOpen,
  VpnKey,
  Lock,
  Dataset,
} from "@mui/icons-material";
import ConfirmDialog, { IConfirmDialogRef } from "../common/ConfirmDialog";
import ManageSeriesDialog, {
  IManageSeriesDialogRef,
} from "../manage/manage-user/ManageSeriesDialog";
import ChangePasswordDialog, {
  IChangePasswordDialogRef,
} from "../manage/manage-user/PasswordChangeDialog";
import UserDialog, { IUserDialogRef } from "../manage/manage-user/UserDialog";
import { useSocketContext } from "../../contexts/useSocketContext";
import { useTranslation } from "react-i18next";

export default function AccountViewer() {
  const auth = useAuthContext();
  const { user } = auth;
  const location = useLocation();

  const editDialogRef = useRef<IUserDialogRef | null>(null);
  const confirmRemoveDialogRef = useRef<IConfirmDialogRef | null>(null);
  const changePasswordDialogRef = useRef<IChangePasswordDialogRef | null>(null);
  const manageSeriesDialogRef = useRef<IManageSeriesDialogRef | null>(null);

  const [data, setData] = useState<IUserExposedDetail | null>(null);

  const [found, setFound] = useState<boolean>(true);
  const [loading, setLoading] = useState<boolean>(true);
  const [error, setError] = useState<boolean>(false);
  const [speedDialOpen, setSpeedDialOpen] = useState<boolean>(false);

  const socketContext = useSocketContext();

  const loadUser = () => {
    const targetId = location.state?.user?._id ?? user?._id;
    if (!targetId) {
      setLoading(false);
      setFound(false);
    } else {
      setLoading(true);
      fetcher
        .getUser(targetId)
        .then((data) => {
          setData(data);
          setFound(true);
        })
        .catch((error) => {
          const resError = error as IRequestError;
          switch (resError.code) {
            case EErrorCode.NOT_FOUND: {
              setFound(false);
              break;
            }
            default: {
              setError(true);
              break;
            }
          }
        })
        .finally(() => {
          setLoading(false);
        });
    }
  };
  useEffect(() => {
    loadUser();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleUserUpdated = (user: IUserExposedSimple) => {
    setData({
      ...data,
      ...user,
      updatedBy: auth.user ?? null,
      createdBy: data?.createdBy ?? null,
    });
  };

  const updateUser = () => {
    editDialogRef.current?.openDialog(data ?? undefined, false);
  };

  const deleteUser = () => {
    if (data == null) return;
    confirmRemoveDialogRef.current?.openDialog((confirmed) => {
      if (confirmed) {
        fetcher.deleteUser(data._id).then(() => {
          setFound(false);
        });
      }
    });
  };

  const activeUser = async () => {
    if (data != null) {
      const newActive = !data.active;
      const user = await fetcher.changeUserInfo(data._id, {
        active: newActive,
      });
      handleUserUpdated(user);
      if (!newActive) {
        logoutUser();
      }
    }
  };

  const logoutUser = () => {
    if (data != null && socketContext.socket != null) {
      socketContext.socket.emit(ESocketEventClient.REQ_LOGOUT_USER, data._id);
    }
  };

  const changePassword = () => {
    const changePasswordDialog = changePasswordDialogRef.current;
    if (changePasswordDialog && data) {
      changePasswordDialog.openDialog(data._id);
    }
  };

  const changeSeries = () => {
    const manageSeriesDialog = manageSeriesDialogRef.current;
    if (manageSeriesDialog && data) {
      manageSeriesDialog.openDialog(data);
    }
  };

  const { canChangePassword, canChangeSeries, deletable, editable, lockable } =
    usePermissions(auth, data, {});
  const { t } = useTranslation();

  if (!found) return <PageNotFound />;

  const userInfo = [
    { label: t("page.acc-viewer.fullname"), value: data?.fullname },
    { label: t("page.acc-viewer.username"), value: data?.username },
    {
      label: t("page.acc-viewer.status"),
      value: data?.active
        ? t("page.acc-viewer.active")
        : t("page.acc-viewer.inactive"),
    },
    { label: t("page.acc-viewer.email"), value: data?.email },
    { label: t("page.acc-viewer.phone"), value: data?.phone },
    { label: t("page.acc-viewer.unit"), value: data?.unit },
    {
      label: t("page.acc-viewer.role"),
      value:
        data?.role === EUserRole.ADMIN
          ? t("common.constant.user.admin")
          : t("common.constant.user.user"),
    },
    {
      label: t("page.acc-viewer.created-at"),
      value: data?.createdAt
        ? format(new Date(data.createdAt), EDateFormat.FULL_DATE)
        : "",
    },
  ];

  return (
    <AccessWrapper
      access={
        loading ||
        error ||
        (data != null &&
          (data.role === EUserRole.USER || data._id === user?._id))
      }
    >
      <Main>
        <Card
          elevation={3}
          sx={{ width: "100%", borderRadius: 2, height: "100%" }}
        >
          <CardContent>
            <Typography variant="h6" gutterBottom fontWeight="bold">
              {t("page.acc-viewer.info")}
            </Typography>
            <Stack spacing={1.5} sx={{ pl: [0.5, 2], mt: [2, 3] }}>
              {userInfo.map(({ label, value }) => (
                <Stack key={label} direction="row" alignItems="flex-start" gap={1}>
                  <Typography
                    variant="subtitle2"
                    fontWeight="bold"
                    sx={{ width: [105, 120], flexShrink: 0 }}
                  >
                    {label}:
                  </Typography>
                  <Typography
                    variant="body1"
                    color="text.secondary"
                    sx={{
                      flexGrow: 1,
                      minWidth: 0,
                      wordBreak: "break-word",
                    }}
                  >
                    {value ?? "—"}
                  </Typography>
                </Stack>
              ))}
            </Stack>
          </CardContent>
        </Card>

        {/* {data?._id === user?._id && <Button onClick={logout}>Logout</Button>} */}

        <SpeedDial
          ariaLabel="Account actions"
          sx={{ position: "absolute", bottom: 16, right: 16 }}
          icon={<SpeedDialIcon />}
          open={speedDialOpen}
          onOpen={() => setSpeedDialOpen(true)}
          onClose={() => setSpeedDialOpen(false)}
        >
          <SpeedDialAction
            icon={<Replay color="action" />}
            tooltipTitle={t("page.manage-user.main.action-reload")}
            onClick={loadUser}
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
                data?.active ? (
                  <Lock color="warning" />
                ) : (
                  <LockOpen color="warning" />
                )
              }
              tooltipTitle={
                data?.active
                  ? t("page.manage-user.main.action-lock-user")
                  : t("page.manage-user.main.action-unlock-user")
              }
              onClick={activeUser}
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
    </AccessWrapper>
  );
}
