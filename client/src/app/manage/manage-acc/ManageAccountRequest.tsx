import { useEffect, useMemo, useRef, useState } from "react";
import { EErrorCode, fetcher, IRequestError } from "../../../api";
import Main from "../../common/Main";
import { EDateFormat, EUserAccountRequestStatus, EUserRole } from "../../../data";
import {
  Avatar,
  Box,
  Button,
  CircularProgress,
  Paper,
  Stack,
  Typography,
  useMediaQuery,
} from "@mui/material";
import { Link } from "react-router-dom";
import { toast } from "react-toastify";
import {
  AccessTimeRounded,
  BusinessRounded,
  CheckCircleOutlineRounded,
  CloseRounded,
  EmailOutlined,
  HistoryOutlined,
  ManageAccountsOutlined,
  PhoneOutlined,
  RefreshRounded,
} from "@mui/icons-material";
import ConfirmDialog, { IConfirmDialogRef } from "../../common/ConfirmDialog";
import AccountRequestTable, {
  IAccountRequestTableRow,
  renderRequestStatusChip,
} from "./AccountRequestTable";
import { useTranslation } from "react-i18next";
import useSocketAccChange from "./useSocketAccChange";
import { IAccountRequestExposedDetail } from "../../../api/data";
import ReloadRequiredToast, {
  IReloadToastCategory,
} from "../../common/ReloadRequiredToast";
import i18n from "../../../config/i18n";
import { format } from "date-fns";
import { ERoutePath } from "../../../config/route";

const TOAST_ID = "update.delete.remove.users";

export default function ManageAccountRequest() {
  const { t } = useTranslation();
  const isDesktop = useMediaQuery("(min-width:900px)");

  const [requests, setRequests] = useState<IAccountRequestExposedDetail[]>([]);
  const [loading, setLoading] = useState<boolean>(false);
  const [actionLoadingId, setActionLoadingId] = useState<string | null>(null);
  const [confirmMeta, setConfirmMeta] = useState<{
    title: string;
    content: string;
  }>({
    title: t("page.manage-request.remove-request-dialog.title"),
    content: t("page.manage-request.remove-request-dialog.content"),
  });
  const confirmDialogRef = useRef<IConfirmDialogRef | null>(null);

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
        position: "bottom-right",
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

  const loadRequests = () => {
    setLoading(true);
    fetcher
      .getAccountRequestList({})
      .then((data) => {
        const pendingOnly = data
          .filter((d) => d.status === EUserAccountRequestStatus.PENDING)
          .sort((d1, d2) => d2.updatedAt - d1.updatedAt);
        setRequests(pendingOnly);
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const handleReject = (row: IAccountRequestTableRow) => {
    setConfirmMeta({
      title: "Xác nhận từ chối yêu cầu",
      content: `Từ chối và hủy yêu cầu đăng ký "${row.username}"${row.fullname ? ` (${row.fullname})` : ""}? Tài khoản này chưa được tạo nên không ảnh hưởng tới người dùng đã duyệt.`,
    });
    confirmDialogRef.current?.openDialog((confirmed) => {
      if (!confirmed) return;
      setActionLoadingId(row._id);
      fetcher
        .removeAccountRequest(row._id)
        .then(() => {
          setRequests((prev) => prev.filter((item) => item._id !== row._id));
          toast.success(`Đã từ chối yêu cầu đăng ký "${row.username}".`, {
            position: "bottom-right",
            autoClose: 3500,
          });
        })
        .catch(() => {
          toast.error("Không thể từ chối yêu cầu. Vui lòng thử lại.", {
            position: "bottom-right",
            autoClose: 4500,
          });
        })
        .finally(() => {
          setActionLoadingId(null);
        });
    });
  };

  const handleApprove = (row: IAccountRequestTableRow) => {
    setConfirmMeta({
      title: "Xác nhận phê duyệt tài khoản",
      content: `Phê duyệt tài khoản "${row.username}"${row.fullname ? ` (${row.fullname})` : ""}? Tài khoản sẽ chuyển sang Quản lý người dùng và rời khỏi danh sách chờ.`,
    });
    confirmDialogRef.current?.openDialog((confirmed) => {
      if (!confirmed) return;
      setActionLoadingId(row._id);
      fetcher
        .confirmAccountRequest(row._id)
        .then((data) => {
          setRequests((prev) => prev.filter((request) => request._id !== data._id));
          toast.success(
            `Đã phê duyệt "${row.username}" và chuyển sang Quản lý người dùng.`,
            {
              position: "bottom-right",
              autoClose: 4000,
            }
          );
        })
        .catch((error) => {
          const resError = error as IRequestError;
          let message = "Không thể phê duyệt tài khoản. Vui lòng thử lại.";
          switch (resError.code) {
            case EErrorCode.NO_ACCOUNT_REQUEST_ID_FOUND:
              message = t("error.request.no-request-id-found");
              break;
            case EErrorCode.ACCOUNT_REQUEST_ALREADY_APPROVED:
              message = t("error.request.account-request-already-approved");
              break;
            case EErrorCode.REGISTER_PHONE_EXISTED:
              message = t("error.request.phone-existed");
              break;
            case EErrorCode.REGISTER_EMAIL_EXISTED:
              message = t("error.request.email-existed");
              break;
          }
          toast.error(message, {
            position: "bottom-right",
            autoClose: false,
          });
        })
        .finally(() => {
          setActionLoadingId(null);
        });
    });
  };

  const mobileRows = useMemo((): IAccountRequestTableRow[] => {
    return requests.map((request) => ({
      ...request,
      createdAtDate: format(new Date(request.createdAt), EDateFormat.FULL_DATE),
    }));
  }, [requests]);

  const reloadButton = (
    <Button
      size="small"
      variant="outlined"
      startIcon={
        loading ? (
          <CircularProgress size={14} color="inherit" />
        ) : (
          <RefreshRounded fontSize="small" />
        )
      }
      disabled={loading}
      onClick={loadRequests}
      sx={{
        textTransform: "none",
        fontWeight: 600,
        borderRadius: "8px",
        whiteSpace: "nowrap",
      }}
    >
      Tải lại
    </Button>
  );

  return (
    <Main
      sx={{
        backgroundColor: "#f4f6f8",
        px: [1, 1.5, 2],
        py: [1, 1.5, 1.5],
        display: "flex",
        flexDirection: "column",
        gap: 1.5,
      }}
    >
      {/* Summary & Quick Links Card */}
      <Paper
        elevation={0}
        sx={{
          flexShrink: 0,
          borderRadius: "12px",
          border: requests.length > 0 ? "1px solid #fcd34d" : "1px solid #e2e8f0",
          backgroundColor: requests.length > 0 ? "#fffbeb" : "#ffffff",
          px: [1.5, 2],
          py: [1.25, 1.5],
          display: "flex",
          flexDirection: ["column", "row"],
          alignItems: ["stretch", "center"],
          justifyContent: "space-between",
          gap: 1.25,
        }}
      >
        <Box sx={{ minWidth: 0 }}>
          <Typography
            variant="subtitle1"
            fontWeight={700}
            color={requests.length > 0 ? "#92400e" : "#0f172a"}
          >
            {requests.length > 0
              ? `Có ${requests.length} yêu cầu đăng ký đang chờ phê duyệt`
              : "Không có yêu cầu đăng ký nào đang chờ"}
          </Typography>
          <Typography variant="caption" color="#64748b">
            Sau khi duyệt, tài khoản sẽ tự chuyển sang Quản lý người dùng và lưu vết tại Nhật ký hoạt động.
          </Typography>
        </Box>
        <Stack direction="row" gap={0.75} sx={{ flexWrap: "wrap", flexShrink: 0 }}>
          <Button
            component={Link}
            to={ERoutePath.MANAGE_USER}
            size="small"
            variant="outlined"
            startIcon={<ManageAccountsOutlined fontSize="small" />}
            sx={{
              textTransform: "none",
              fontWeight: 600,
              borderRadius: "8px",
              bgcolor: "#ffffff",
              whiteSpace: "nowrap",
            }}
          >
            Quản lý người dùng
          </Button>
          <Button
            component={Link}
            to={ERoutePath.MANAGE_LOGS}
            size="small"
            variant="outlined"
            color="secondary"
            startIcon={<HistoryOutlined fontSize="small" />}
            sx={{
              textTransform: "none",
              fontWeight: 600,
              borderRadius: "8px",
              bgcolor: "#ffffff",
              whiteSpace: "nowrap",
            }}
          >
            Nhật ký duyệt
          </Button>
          {!isDesktop && reloadButton}
        </Stack>
      </Paper>

      {/* Desktop DataGrid Card / Mobile Action Cards */}
      {isDesktop ? (
        <Paper
          elevation={0}
          sx={{
            flex: 1,
            minHeight: 420,
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            backgroundColor: "#ffffff",
            overflow: "hidden",
          }}
        >
          <AccountRequestTable
            requests={requests}
            loading={loading}
            onApprove={handleApprove}
            onDelete={handleReject}
            actionLoadingId={actionLoadingId}
            headerExtra={reloadButton}
          />
        </Paper>
      ) : (
        <Stack gap={1.25} sx={{ flexShrink: 0, pb: 2 }}>
          {loading && mobileRows.length === 0 ? (
            <Paper
              elevation={0}
              sx={{
                borderRadius: "12px",
                border: "1px solid #e2e8f0",
                p: 4,
                textAlign: "center",
              }}
            >
              <CircularProgress size={28} />
              <Typography variant="body2" color="#64748b" sx={{ mt: 1 }}>
                Đang tải danh sách yêu cầu...
              </Typography>
            </Paper>
          ) : mobileRows.length === 0 ? (
            <Paper
              elevation={0}
              sx={{
                borderRadius: "12px",
                border: "1px solid #e2e8f0",
                p: 4,
                textAlign: "center",
              }}
            >
              <Typography variant="subtitle2" fontWeight={700} color="#334155">
                Tất cả yêu cầu đã được xử lý
              </Typography>
              <Typography variant="body2" color="#64748b" sx={{ mt: 0.5 }}>
                Hiện không có tài khoản nào đang chờ phê duyệt.
              </Typography>
            </Paper>
          ) : (
            mobileRows.map((row) => {
              const busy = actionLoadingId === row._id;
              const initial = (row.fullname || row.username || "?")
                .trim()
                .charAt(0)
                .toUpperCase();
              const roleLabel =
                row.role === EUserRole.ADMIN
                  ? t("common.constant.user.admin")
                  : t("common.constant.user.user");

              return (
                <Paper
                  key={row._id}
                  elevation={0}
                  sx={{
                    borderRadius: "12px",
                    border: "1px solid #fcd34d",
                    backgroundColor: "#ffffff",
                    p: 1.75,
                    display: "flex",
                    flexDirection: "column",
                    gap: 1.25,
                  }}
                >
                  <Stack
                    direction="row"
                    alignItems="center"
                    justifyContent="space-between"
                    gap={1}
                  >
                    <Stack
                      direction="row"
                      alignItems="center"
                      gap={1.25}
                      sx={{ minWidth: 0 }}
                    >
                      <Avatar
                        sx={{
                          width: 38,
                          height: 38,
                          bgcolor: "#fef3c7",
                          color: "#b45309",
                          fontWeight: 700,
                          fontSize: "0.95rem",
                          flexShrink: 0,
                        }}
                      >
                        {initial}
                      </Avatar>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography
                          variant="subtitle2"
                          fontWeight={700}
                          color="#0f172a"
                          noWrap
                        >
                          {row.fullname || row.username}
                        </Typography>
                        <Typography
                          variant="caption"
                          color="#64748b"
                          noWrap
                          display="block"
                        >
                          @{row.username} • {roleLabel}
                        </Typography>
                      </Box>
                    </Stack>
                    <Box sx={{ flexShrink: 0 }}>
                      {renderRequestStatusChip(row.status)}
                    </Box>
                  </Stack>

                  <Stack gap={0.6} sx={{ pl: 0.25 }}>
                    {row.email && (
                      <Stack direction="row" alignItems="center" gap={0.75}>
                        <EmailOutlined sx={{ fontSize: 15, color: "#64748b" }} />
                        <Typography variant="body2" color="#334155" noWrap>
                          {row.email}
                        </Typography>
                      </Stack>
                    )}
                    {row.phone && (
                      <Stack direction="row" alignItems="center" gap={0.75}>
                        <PhoneOutlined sx={{ fontSize: 15, color: "#64748b" }} />
                        <Typography variant="body2" color="#334155">
                          {row.phone}
                        </Typography>
                      </Stack>
                    )}
                    {row.unit && (
                      <Stack direction="row" alignItems="center" gap={0.75}>
                        <BusinessRounded
                          sx={{ fontSize: 15, color: "#64748b" }}
                        />
                        <Typography variant="body2" color="#334155" noWrap>
                          {row.unit}
                        </Typography>
                      </Stack>
                    )}
                    <Stack direction="row" alignItems="center" gap={0.75}>
                      <AccessTimeRounded
                        sx={{ fontSize: 15, color: "#64748b" }}
                      />
                      <Typography variant="caption" color="#64748b">
                        Tạo: {row.createdAtDate}
                      </Typography>
                    </Stack>
                  </Stack>

                  <Stack
                    direction="row"
                    gap={1}
                    sx={{ pt: 0.75, borderTop: "1px solid #f1f5f9" }}
                  >
                    <Button
                      fullWidth
                      variant="contained"
                      color="success"
                      disabled={busy}
                      startIcon={
                        busy ? (
                          <CircularProgress size={16} color="inherit" />
                        ) : (
                          <CheckCircleOutlineRounded />
                        )
                      }
                      onClick={() => handleApprove(row)}
                      sx={{
                        textTransform: "none",
                        fontWeight: 700,
                        borderRadius: "10px",
                        py: 0.85,
                        boxShadow: "none",
                        "&:hover": { boxShadow: "none" },
                      }}
                    >
                      Phê duyệt
                    </Button>
                    <Button
                      variant="outlined"
                      color="error"
                      disabled={busy}
                      startIcon={<CloseRounded />}
                      onClick={() => handleReject(row)}
                      sx={{
                        textTransform: "none",
                        fontWeight: 600,
                        borderRadius: "10px",
                        py: 0.85,
                        minWidth: 112,
                        whiteSpace: "nowrap",
                      }}
                    >
                      Từ chối
                    </Button>
                  </Stack>
                </Paper>
              );
            })
          )}
        </Stack>
      )}

      <ConfirmDialog
        title={confirmMeta.title}
        content={confirmMeta.content}
        ref={confirmDialogRef}
      />
    </Main>
  );
}
