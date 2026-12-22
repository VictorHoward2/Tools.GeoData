import { useEffect, useRef, useState } from "react";
import { EErrorCode, fetcher, IRequestError } from "../../../api";
import Main from "../../common/Main";
import { EUserAccountRequestStatus } from "../../../data";
import { GridRowSelectionModel } from "@mui/x-data-grid";
import { SpeedDial, SpeedDialAction, SpeedDialIcon } from "@mui/material";
import { useAuthContext } from "../../../contexts/useAuthContext";
import { toast } from "react-toastify";
import { AddTask, Delete, Replay } from "@mui/icons-material";
import ConfirmDialog, { IConfirmDialogRef } from "../../common/ConfirmDialog";
import AccountRequestTable, {
  IAccountRequestTableRow,
} from "./AccountRequestTable";
import { useTranslation } from "react-i18next";
import useSocketAccChange from "./useSocketAccChange";
import { IAccountRequestExposedDetail } from "../../../api/data";
import ReloadRequiredToast, {
  IReloadToastCategory,
} from "../../common/ReloadRequiredToast";
import i18n from "../../../config/i18n";

const TOAST_ID = "update.delete.remove.users";

export default function ManageUser() {
  const { t } = useTranslation();

  const [requests, setRequests] = useState<IAccountRequestExposedDetail[]>([]);
  const confirmRemoveDialogRef = useRef<IConfirmDialogRef | null>(null);

  const auth = useAuthContext();
  const [loading, setLoading] = useState<boolean>(false);
  const [speedDialOpen, setSpeedDialOpen] = useState<boolean>(false);

  const [selectedRow, setSelectedRow] =
    useState<IAccountRequestTableRow | null>(null);

  const { addeds, approveds, removeds } = useSocketAccChange(requests);
  useEffect(() => {
    const has = addeds.length || removeds.length || approveds.length;
    const categories: IReloadToastCategory[] = [
      {
        title: i18n.t("common.component.reload-content.added"),
        values: addeds,
      },
      {
        title: i18n.t("common.component.reload-content.approved"),
        values: approveds,
      },
      {
        title: i18n.t("common.component.reload-content.removed"),
        values: removeds,
      },
    ];

    const component = <ReloadRequiredToast categories={categories} />;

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
  }, [addeds, removeds, approveds]);

  useEffect(() => {
    setLoading(true);
    fetcher
      .getAccountRequestList({})
      .then((data) => {
        setRequests(data.sort((d1, d2) => d2.updatedAt - d1.updatedAt));
      })
      .finally(() => {
        setLoading(false);
      });
  }, []);

  const deleteRequest = () => {
    if (selectedRow == null) return;
    confirmRemoveDialogRef.current?.openDialog((confirmed) => {
      if (confirmed) {
        fetcher.removeAccountRequest(selectedRow._id).then(() => {
          setRequests((series) =>
            series.filter((s) => s._id !== selectedRow._id)
          );
          setSelectedRow(null);
        });
      }
    });
  };

  const onSelectedDataChange = (rows: GridRowSelectionModel) => {
    if (rows.length > 0) {
      const first = rows[0];
      const data = requests.find((s) => s._id === first);
      if (data) {
        setSelectedRow(data as IAccountRequestTableRow);
      }
    }
  };

  const approveRequest = () => {
    if (selectedRow == null) return;
    fetcher
      .confirmAccountRequest(selectedRow._id)
      .then((data) => {
        setRequests((requests) => {
          return requests.map((request) => {
            if (request._id === data._id) {
              return {
                ...request,
                ...data,
                approvedBy: auth.user,
                status: EUserAccountRequestStatus.APPROVED,
              };
            }
            return request;
          });
        });
      })
      .catch((error) => {
        const resError = error as IRequestError;
        switch (resError.code) {
          case EErrorCode.NO_ACCOUNT_REQUEST_ID_FOUND: {
            toast.error(t("error.request.no-request-id-found"), {
              position: "top-right",
              autoClose: false,
            });
            break;
          }
          case EErrorCode.ACCOUNT_REQUEST_ALREADY_APPROVED: {
            toast.error(t("error.request.account-request-already-approved"), {
              position: "top-right",
              autoClose: false,
            });
            break;
          }
          case EErrorCode.REGISTER_PHONE_EXISTED: {
            toast.error(t("error.request.phone-existed"), {
              position: "top-right",
              autoClose: false,
            });
            break;
          }
          case EErrorCode.REGISTER_EMAIL_EXISTED: {
            toast.error(t("error.request.email-existed"), {
              position: "top-right",
              autoClose: false,
            });
            break;
          }
          default: {
            break;
          }
        }
      });
  };

  const reload = () => {
    setRequests([]);
    setLoading(true);
    fetcher
      .getAccountRequestList({})
      .then((data) => {
        setRequests(data.sort((d1, d2) => d2.updatedAt - d1.updatedAt));
      })
      .finally(() => {
        setLoading(false);
      });
  };

  const deletable = selectedRow != null;
  const approval =
    selectedRow != null &&
    selectedRow.status === EUserAccountRequestStatus.PENDING;

  return (
    <Main>
      <AccountRequestTable
        requests={requests}
        onRowSelectionModelChange={onSelectedDataChange}
        loading={loading}
      />
      <SpeedDial
        ariaLabel="SpeedDialAccountRequestManage"
        sx={{ position: "absolute", bottom: 64, right: 16 }}
        icon={<SpeedDialIcon />}
        open={speedDialOpen}
        onOpen={() => setSpeedDialOpen(true)}
        onClose={() => setSpeedDialOpen(false)}
      >
        <SpeedDialAction
          icon={<Replay color="action" />}
          tooltipTitle={t("page.manage-request.main.action-reload")}
          onClick={reload}
        />

        {deletable && (
          <SpeedDialAction
            icon={<Delete color="error" />}
            tooltipTitle={t("page.manage-request.main.action-delete-request")}
            onClick={deleteRequest}
          />
        )}
        {approval && (
          <SpeedDialAction
            icon={<AddTask color="secondary" />}
            tooltipTitle={t("page.manage-request.main.action-approve-request")}
            onClick={approveRequest}
          />
        )}
      </SpeedDial>
      <ConfirmDialog
        title={t("page.manage-request.remove-request-dialog.title")}
        content={t("page.manage-request.remove-request-dialog.content")}
        ref={confirmRemoveDialogRef}
      />
    </Main>
  );
}
