import {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useState,
} from "react";
import {
  Dialog,
  DialogTitle,
  DialogContent,
  DialogActions,
  Button,
  Typography,
  IconButton,
} from "@mui/material";
import {
  Timeline,
  TimelineItem,
  TimelineSeparator,
  TimelineConnector,
  TimelineContent,
  TimelineDot,
  TimelineOppositeContent,
} from "@mui/lab";
import {
  IBackupDetail,
  IBackupDetailDataCancel,
  IBackupDetailDataCreated,
  IBackupDetailDataError,
  IBackupDetailDataPending,
  IBackupDetailDataSuccess,
  IBackupDetailDataTrigger,
  IBackupExposedSimple,
} from "../../../api/data";
import {
  EBackupCategory,
  EBackupDetailReason,
  EBackupDetailType,
  EDateFormat,
  ESocketEventServer,
  SOCKET_CHANNEL,
} from "../../../data/constant";
import { fetcher } from "../../../api";
import { useSocketContext } from "../../../contexts/useSocketContext";
import { IBackupTableRow } from "./BackupTable";
import { format } from "date-fns";
import {
  AddOutlined,
  CloseOutlined,
  DirectionsRunOutlined,
  DoneOutlined,
  Download,
  MoreHorizOutlined,
  PriorityHighOutlined,
} from "@mui/icons-material";
import { useTranslation } from "react-i18next";

interface IProps {
  backup?: IBackupExposedSimple | IBackupTableRow | null;
}

interface IBackupDetailParsed {
  type: EBackupDetailType;
  time: string;
  title: string;
  message: string;
  file?: {
    backupId: string;
    uuid: string;
  };
  error?: string;
}

export interface IBackupDetailsDialogRef {
  openDialog: () => void;
}

const BackupDetailsDialog = forwardRef<IBackupDetailsDialogRef, IProps>(
  ({ backup }, ref) => {
    const { t } = useTranslation();

    const [open, setOpen] = useState(false);
    const [details, setDetails] = useState<IBackupDetail[]>([]);
    const { socket, connected, joinChannel, leaveChannel } = useSocketContext();

    const parseds = useMemo((): IBackupDetailParsed[] => {
      const result: IBackupDetailParsed[] = [];
      for (const detail of details) {
        const exposedDate = format(
          new Date(detail.date),
          EDateFormat.FULL_DATE
        );
        switch (detail.type) {
          case EBackupDetailType.CREATED: {
            const data = detail.data as IBackupDetailDataCreated;
            result.push({
              type: detail.type,
              title: "common.constant.backup-detail.create",
              time: exposedDate,
              message: data.userId
                ? t("page.manage-backup.details-dialog.msg-user-create-backup")
                : t(
                    "page.manage-backup.details-dialog.msg-system-create-backup"
                  ),
            });
            break;
          }
          case EBackupDetailType.RUNNING: {
            const data = detail.data as IBackupDetailDataTrigger;
            if (data.userId) {
              result.push({
                type: detail.type,
                title: "common.constant.backup-detail.run",
                time: exposedDate,
                message: t(
                  "page.manage-backup.details-dialog.msg-user-run-backup"
                ),
              });
            } else {
              result.push({
                type: detail.type,
                title: "common.constant.backup-detail.run",
                time: exposedDate,
                message: t(
                  "page.manage-backup.details-dialog.msg-system-run-backup"
                ),
              });
            }
            break;
          }
          case EBackupDetailType.CANCEL: {
            const data = detail.data as IBackupDetailDataCancel;
            let message: string = "";
            switch (data.reason) {
              case EBackupDetailReason.OUT_OF_DATE: {
                message = t(
                  "page.manage-backup.details-dialog.msg-cancel-out-of-run-date"
                );
                break;
              }
              case EBackupDetailReason.OUT_OF_SESSION: {
                message = t(
                  "page.manage-backup.details-dialog.msg-cancel-out-of-run-date"
                );
                break;
              }
              case EBackupDetailReason.USER_CANCEL: {
                if (data.userId) {
                  message = t(
                    "page.manage-backup.details-dialog.msg-user-cancel-backup"
                  );
                } else {
                  message = t(
                    "page.manage-backup.details-dialog.msg-user-cancel-backup"
                  );
                }
                break;
              }
            }
            result.push({
              type: detail.type,
              title: "common.constant.backup-detail.cancel",
              time: exposedDate,
              message,
            });
            break;
          }
          case EBackupDetailType.ERROR: {
            const data = detail.data as IBackupDetailDataError;
            result.push({
              type: detail.type,
              title: "common.constant.backup-detail.error",
              time: exposedDate,
              message: t("page.manage-backup.details-dialog.msg-backup-error"),
              error: JSON.parse(data.error),
            });
            break;
          }
          case EBackupDetailType.SUCCESS: {
            const data = detail.data as IBackupDetailDataSuccess;
            result.push({
              type: detail.type,
              title: "common.constant.backup-detail.success",
              time: exposedDate,
              message: t(
                "page.manage-backup.details-dialog.msg-backup-success",
                {
                  count: data.count,
                }
              ),
              file: {
                backupId: data.backupId,
                uuid: data.uuid,
              },
            });
            break;
          }
          case EBackupDetailType.PENDING: {
            const data = detail.data as IBackupDetailDataPending;
            let message = "";
            if (data.userId) {
              message = t(
                "page.manage-backup.details-dialog.msg-backup-pending"
              );
            } else {
              message = t(
                "page.manage-backup.details-dialog.msg-backup-pending"
              );
            }
            result.push({
              type: detail.type,
              title: "common.constant.backup-detail.pending",
              time: exposedDate,
              message: message,
            });
            break;
          }
        }
      }
      return result;
      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [details]);

    useImperativeHandle(ref, () => ({
      openDialog: () => {
        setDetails([]);
        setOpen(true);
        if (backup != null) {
          fetcher.getBackupDetails(backup._id).then((data) => {
            try {
              setDetails(data.map((d) => JSON.parse(d)));
            } catch (error) {
              // Do nothing
            }
          });
        }
      },
    }));

    useEffect(() => {
      if (socket == null || !connected || !open || backup == null) return;

      joinChannel(SOCKET_CHANNEL.MANAGE_BACKUP_ONE_DETAILS(backup._id));
      const detailEvent = (data: IBackupDetail) => {
        setDetails((details) => [...details, data]);
      };
      socket.on(ESocketEventServer.A_BACKUP_DETAIL, detailEvent);

      return () => {
        leaveChannel(SOCKET_CHANNEL.MANAGE_BACKUP_ONE_DETAILS(backup._id));
        socket.off(ESocketEventServer.A_BACKUP_DETAIL, detailEvent);
      };

      // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [connected, open]);
    const handleClose = () => {
      setOpen(false);
    };

    const download = async (backupId: string, uuid: string) => {
      if (backup == null) return;
      const data = await fetcher.downloadBackupFile(backupId, uuid);
      const text = await data.text();
      const utf8Blob = new Blob([new TextEncoder().encode("\uFEFF" + text)], {
        type: "text/csv;charset=utf-8",
      });
      const url = window.URL.createObjectURL(utf8Blob);
      const a = document.createElement("a");
      a.href = url;
      let fileName: string = "";
      switch (backup.category) {
        case EBackupCategory.SERI: {
          fileName = "seri-list_" + backup.date + ".csv";
          break;
        }
        case EBackupCategory.SERI_DATA: {
          fileName = "seri-data_" + backup.date + ".csv";
          break;
        }
        case EBackupCategory.LOGS: {
          fileName = "logs-data_" + backup.date + ".csv";
          break;
        }
      }
      a.download = fileName;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      window.URL.revokeObjectURL(url);
    };

    const getIcon = (type: EBackupDetailType) => {
      switch (type) {
        case EBackupDetailType.CREATED:
          return (
            <TimelineDot color="primary">
              <AddOutlined />
            </TimelineDot>
          );
        case EBackupDetailType.RUNNING:
          return (
            <TimelineDot color="secondary">
              <DirectionsRunOutlined />
            </TimelineDot>
          );
        case EBackupDetailType.CANCEL:
          return (
            <TimelineDot color="warning">
              <CloseOutlined />
            </TimelineDot>
          );
        case EBackupDetailType.ERROR:
          return (
            <TimelineDot color="error">
              <PriorityHighOutlined />
            </TimelineDot>
          );
        case EBackupDetailType.SUCCESS:
          return (
            <TimelineDot color="success">
              <DoneOutlined />
            </TimelineDot>
          );
        case EBackupDetailType.PENDING:
          return (
            <TimelineDot color="info">
              <MoreHorizOutlined />
            </TimelineDot>
          );
      }
    };

    return (
      <Dialog open={open} onClose={handleClose} fullWidth>
        <DialogTitle>
          {t("page.manage-backup.details-dialog.title")}
        </DialogTitle>
        <DialogContent
          sx={{
            height: "500px",
            maxHeight: "80vh",
            overflowY: "auto",
            // alignContent: "center",
          }}
        >
          <Timeline position="alternate">
            {parseds.map((event, index) => (
              <TimelineItem key={index}>
                <TimelineOppositeContent>
                  <Typography variant="body2" color="textSecondary">
                    {event.time}
                  </Typography>
                </TimelineOppositeContent>

                <TimelineSeparator>
                  {getIcon(event.type)}
                  <TimelineConnector />
                </TimelineSeparator>

                <TimelineContent>
                  <Typography variant="h6">{t(event.title)}</Typography>
                  <Typography variant="body2">
                    {event.message}{" "}
                    {event.file && (
                      <IconButton
                        onClick={() =>
                          download(event.file!.backupId, event.file!.uuid)
                        }
                      >
                        <Download color="secondary" />
                      </IconButton>
                    )}
                  </Typography>
                </TimelineContent>
              </TimelineItem>
            ))}
          </Timeline>
        </DialogContent>
        <DialogActions>
          <Button onClick={handleClose} color="secondary">
            {t("common.button.close")}
          </Button>
        </DialogActions>
      </Dialog>
    );
  }
);

export default BackupDetailsDialog;
