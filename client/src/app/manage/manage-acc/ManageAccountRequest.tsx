import { useEffect, useMemo, useRef, useState } from "react";
import { EErrorCode, fetcher, IRequestError } from "../../../api";
import Main from "../../common/Main";
import { EDateFormat, EUserAccountRequestStatus, EUserRole } from "../../../data";
import {
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  Paper,
  Stack,
  Typography,
  useMediaQuery,
} from "@mui/material";
import { useAuthContext } from "../../../contexts/useAuthContext";
import { toast } from "react-toastify";
import {
  AccessTimeRounded,
  BusinessRounded,
  CheckCircleOutlineRounded,
  DeleteOutlineRounded,
  EmailOutlined,
  PersonOutlineRounded,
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

const TOAST_ID = "update.delete.remove.users";

type TStatusFilter = "all" | EUserAccountRequestStatus;

export default function ManageAccountRequest() {
  const { t } = useTranslation();
  const auth = useAuthContext();
  const isDesktop = useMediaQuery("(min-width:900px)");

  const [requests, setRequests] = useState<IAccountRequestExposedDetail[]>([]);
  const [statusFilter, setStatusFilter] = useState<TStatusFilter>("all");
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
        setRequests([...data].sort((d1, d2) => d2.updatedAt - d1.updatedAt));
      })
      .finally(() => {
        setLoading(false);
      });
  };

  useEffect(() => {
    loadRequests();
  }, []);

  const handleDelete = (row: IAccountRequestTableRow) => {
    setConfirmMeta({
      title: "Xác nhận xóa yêu cầu",
      content: `Bạn có chắc muốn xóa yêu cầu đăng ký tài khoản "${row.username}"${row.fullname ? ` (${row.fullname})` : ""}?`,
    });
    confirmDialogRef.current?.openDialog((confirmed) => {
      if (!confirmed) return;
      setActionLoadingId(row._id);
      fetcher
        .removeAccountRequest(row._id)
        .then(() => {
          setRequests((prev) => prev.filter((item) => item._id !== row._id));
          toast.success(`Đã xóa yêu cầu "${row.username}".`, {
            position: "bottom-right",
            autoClose: 3500,
          });
        })
        .catch(() => {
          toast.error("Không thể xóa yêu cầu. Vui lòng thử lại.", {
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
      content: `Phê duyệt tài khoản "${row.username}"${row.fullname ? ` (${row.fullname})` : ""}? Người dùng sẽ có thể đăng nhập ngay sau khi duyệt.`,
    });
    confirmDialogRef.current?.openDialog((confirmed) => {
      if (!confirmed) return;
      setActionLoadingId(row._id);
      fetcher
        .confirmAccountRequest(row._id)
        .then((data) => {
          setRequests((prev) =>
            prev.map((request) =>
              request._id === data._id
                ? {
                    ...request,
                    ...data,
                    approvedBy: auth.user,
                    status: EUserAccountRequestStatus.APPROVED,
                  }
                : request
            )
          );
          toast.success(`Đã phê duyệt tài khoản "${row.username}".`, {
            position: "bottom-right",
            autoClose: 4000,
          });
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

  const counts = useMemo(() => {
    let pending = 0;
    let approved = 0;
    let rejected = 0;
    for (const r of requests) {
      if (r.status === EUserAccountRequestStatus.PENDING) pending++;
      else if (r.status === EUserAccountRequestStatus.APPROVED) approved++;
      else if (r.status === EUserAccountRequestStatus.REJECTED) rejected++;
    }
    return { total: requests.length, pending, approved, rejected };
  }, [requests]);

  const filteredRequests = useMemo(() => {
    if (statusFilter === "all") return requests;
    return requests.filter((r) => r.status === statusFilter);
  }, [requests, statusFilter]);

  const mobileRows = useMemo((): IAccountRequestTableRow[] => {
    return filteredRequests.map((request) => ({
      ...request,
      createdAtDate: format(new Date(request.createdAt), EDateFormat.FULL_DATE),
      approvedAtDate: request.approvedAt
        ? format(new Date(request.approvedAt), EDateFormat.FULL_DATE)
        : undefined,
      approvedByName: request.approvedBy?.fullname ?? undefined,
    }));
  }, [filteredRequests]);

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
      {/* Compact KPI Summary Strip */}
      <Box
        sx={{
          flexShrink: 0,
          display: "grid",
          gridTemplateColumns: "repeat(3, minmax(0, 1fr))",
          gap: [1, 1.25, 1.5],
        }}
      >
        {[
          {
            label: "Chờ duyệt",
            value: `${counts.pending}`,
            color: "#b45309",
            bg: counts.pending > 0 ? "#fffbeb" : "#ffffff",
            border: counts.pending > 0 ? "#fcd34d" : "#e2e8f0",
          },
          {
            label: "Đã duyệt",
            value: `${counts.approved}`,
            color: "#15803d",
            bg: "#ffffff",
            border: "#e2e8f0",
          },
          {
            label: "Tổng yêu cầu",
            value: `${counts.total}`,
            color: "#0284c7",
            bg: "#ffffff",
            border: "#e2e8f0",
          },
        ].map((item) => (
          <Paper
            key={item.label}
            elevation={0}
            sx={{
              borderRadius: "12px",
              border: `1px solid ${item.border}`,
              backgroundColor: item.bg,
              px: [1.5, 1.75, 2],
              py: [1.1, 1.25, 1.25],
              minWidth: 0,
            }}
          >
            <Typography
              variant="caption"
              color="#64748b"
              fontWeight={600}
              noWrap
              display="block"
            >
              {item.label}
            </Typography>
            <Typography
              variant="h6"
              fontWeight={700}
              sx={{ color: item.color, lineHeight: 1.25, mt: 0.25 }}
            >
              {item.value}
            </Typography>
          </Paper>
        ))}
      </Box>

      {/* Filter Toolbar Card */}
      <Paper
        elevation={0}
        sx={{
          flexShrink: 0,
          borderRadius: "12px",
          border: "1px solid #e2e8f0",
          backgroundColor: "#ffffff",
          px: [1.25, 1.5, 2],
          py: 1,
          display: "flex",
          flexWrap: "wrap",
          alignItems: "center",
          justifyContent: "space-between",
          gap: 1,
        }}
      >
        <Stack direction="row" gap={0.75} sx={{ flexWrap: "wrap" }}>
          {[
            { value: "all" as TStatusFilter, label: `Tất cả (${counts.total})` },
            {
              value: EUserAccountRequestStatus.PENDING as TStatusFilter,
              label: `Chờ duyệt (${counts.pending})`,
            },
            {
              value: EUserAccountRequestStatus.APPROVED as TStatusFilter,
              label: `Đã duyệt (${counts.approved})`,
            },
            ...(counts.rejected > 0
              ? [
                  {
                    value: EUserAccountRequestStatus.REJECTED as TStatusFilter,
                    label: `Từ chối (${counts.rejected})`,
                  },
                ]
              : []),
          ].map((tab) => {
            const active = statusFilter === tab.value;
            return (
              <Chip
                key={String(tab.value)}
                label={tab.label}
                size="small"
                clickable
                onClick={() => setStatusFilter(tab.value)}
                sx={{
                  fontWeight: 600,
                  borderRadius: "8px",
                  height: 30,
                  backgroundColor: active ? "#0284c7" : "#f1f5f9",
                  color: active ? "#ffffff" : "#334155",
                  "&:hover": {
                    backgroundColor: active ? "#0369a1" : "#e2e8f0",
                  },
                }}
              />
            );
          })}
        </Stack>
        {!isDesktop && reloadButton}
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
            requests={filteredRequests}
            loading={loading}
            onApprove={handleApprove}
            onDelete={handleDelete}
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
                Không có yêu cầu nào
              </Typography>
              <Typography variant="body2" color="#64748b" sx={{ mt: 0.5 }}>
                Hiện không có tài khoản nào trong mục này.
              </Typography>
            </Paper>
          ) : (
            mobileRows.map((row) => {
              const isPending = row.status === EUserAccountRequestStatus.PENDING;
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
                    border: isPending
                      ? "1px solid #fcd34d"
                      : "1px solid #e2e8f0",
                    backgroundColor: "#ffffff",
                    p: 1.75,
                    display: "flex",
                    flexDirection: "column",
                    gap: 1.25,
                  }}
                >
                  {/* Header: Avatar + Name + Status */}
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
                          bgcolor: isPending ? "#fef3c7" : "#e0f2fe",
                          color: isPending ? "#b45309" : "#0369a1",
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

                  {/* Details */}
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
                    {row.approvedAtDate && (
                      <Stack direction="row" alignItems="center" gap={0.75}>
                        <PersonOutlineRounded
                          sx={{ fontSize: 15, color: "#15803d" }}
                        />
                        <Typography variant="caption" color="#15803d">
                          Duyệt: {row.approvedAtDate}
                          {row.approvedByName ? ` • ${row.approvedByName}` : ""}
                        </Typography>
                      </Stack>
                    )}
                  </Stack>

                  {/* Explicit Touch-Friendly Action Buttons */}
                  <Stack
                    direction="row"
                    gap={1}
                    sx={{ pt: 0.75, borderTop: "1px solid #f1f5f9" }}
                  >
                    {isPending && (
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
                    )}
                    <Button
                      fullWidth={!isPending}
                      variant="outlined"
                      color="error"
                      disabled={busy}
                      startIcon={<DeleteOutlineRounded />}
                      onClick={() => handleDelete(row)}
                      sx={{
                        textTransform: "none",
                        fontWeight: 600,
                        borderRadius: "10px",
                        py: 0.85,
                        minWidth: isPending ? 104 : undefined,
                      }}
                    >
                      Xóa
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
