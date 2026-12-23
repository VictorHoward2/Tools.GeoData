import { useEffect, useMemo, useState } from "react";
import {
  Alert,
  Autocomplete,
  Box,
  Button,
  Chip,
  CircularProgress,
  Dialog,
  DialogActions,
  DialogContent,
  DialogTitle,
  Divider,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import {
  DeleteForeverRounded,
  DownloadRounded,
  LockOpenRounded,
  LockRounded,
  SearchRounded,
  ShieldOutlined,
  VisibilityOffOutlined,
  VisibilityOutlined,
  WarningAmberRounded,
} from "@mui/icons-material";
import { DateTimePicker, LocalizationProvider } from "@mui/x-date-pickers";
import { AdapterDayjs } from "@mui/x-date-pickers/AdapterDayjs";
import dayjs, { Dayjs } from "dayjs";
import { format } from "date-fns";
import { toast } from "react-toastify";
import Main from "../../common/Main";
import { EErrorCode, fetcher, IRequestError } from "../../../api";
import { ISeriExposedDetail } from "../../../api/data";
import { EDateFormat } from "../../../data";
import { EBackupStatus } from "../../../data/constant";

const DAY_MS = 24 * 60 * 60 * 1000;

interface IPreviewResult {
  seri: string;
  count: number;
  from: number | null;
  to: number | null;
}

interface ISessionDeleteLog {
  seri: string;
  deletedCount: number;
  rangeLabel: string;
  at: string;
}

const formatRangeText = (from: number | null, to: number | null) => {
  if (from == null && to == null) return "Toàn bộ dữ liệu";
  const fromStr = from != null ? format(new Date(from), EDateFormat.FULL_DATE) : "Từ đầu";
  const toStr = to != null ? format(new Date(to), EDateFormat.FULL_DATE) : "Hiện tại";
  return `${fromStr} → ${toStr}`;
};

export default function ManageData() {
  // Security gate (kept strictly in memory; never persisted to localStorage)
  const [reauthToken, setReauthToken] = useState<string | null>(null);
  const [expiresAt, setExpiresAt] = useState<number | null>(null);
  const [remainingSec, setRemainingSec] = useState<number>(0);

  const [password, setPassword] = useState<string>("");
  const [showPassword, setShowPassword] = useState<boolean>(false);
  const [verifying, setVerifying] = useState<boolean>(false);
  const [authError, setAuthError] = useState<string>("");

  // Management console state
  const [seriesList, setSeriesList] = useState<ISeriExposedDetail[]>([]);
  const [selectedSeri, setSelectedSeri] = useState<ISeriExposedDetail | null>(null);
  const [from, setFrom] = useState<Dayjs | null>(dayjs(Date.now() - 7 * DAY_MS));
  const [to, setTo] = useState<Dayjs | null>(null);
  const [rangeError, setRangeError] = useState<string>("");

  const [preview, setPreview] = useState<IPreviewResult | null>(null);
  const [counting, setCounting] = useState<boolean>(false);
  const [downloading, setDownloading] = useState<boolean>(false);
  const [lastBackupDate, setLastBackupDate] = useState<string | null>(null);

  // Double-confirmation dialog state
  const [confirmOpen, setConfirmOpen] = useState<boolean>(false);
  const [confirmInput, setConfirmInput] = useState<string>("");
  const [deleting, setDeleting] = useState<boolean>(false);
  const [sessionLogs, setSessionLogs] = useState<ISessionDeleteLog[]>([]);

  const isUnlocked = reauthToken != null && expiresAt != null && remainingSec > 0;

  // Countdown timer that auto-locks the page when the 10-minute session expires
  useEffect(() => {
    if (!expiresAt) {
      setRemainingSec(0);
      return;
    }

    const tick = () => {
      const left = Math.max(0, Math.ceil((expiresAt - Date.now()) / 1000));
      setRemainingSec(left);
      if (left <= 0) {
        setReauthToken(null);
        setExpiresAt(null);
        setConfirmOpen(false);
        setConfirmInput("");
        toast.info("Phiên xác thực đã hết hạn. Vui lòng nhập lại mật khẩu.", {
          toastId: "manage-data-session-expired",
          position: "bottom-right",
        });
      }
    };

    tick();
    const timer = window.setInterval(tick, 1000);
    return () => window.clearInterval(timer);
  }, [expiresAt]);

  // Load device list & latest successful backup info once unlocked
  useEffect(() => {
    if (!isUnlocked) return;
    let cancelled = false;

    fetcher
      .searchSeri()
      .then((list) => {
        if (!cancelled) setSeriesList(list);
      })
      .catch(() => {
        if (!cancelled) {
          toast.error("Không thể tải danh sách thiết bị.", {
            position: "bottom-right",
          });
        }
      });

    fetcher
      .getAllBackups()
      .then((backups) => {
        if (cancelled) return;
        const ok = backups
          .filter((b) => b.status === EBackupStatus.SUCCESS)
          .sort((a, b) => b.updatedAt - a.updatedAt);
        if (ok.length > 0) {
          setLastBackupDate(format(new Date(ok[0].updatedAt), EDateFormat.FULL_DATE));
        }
      })
      .catch(() => {
        // Non-critical reassurance metadata
      });

    return () => {
      cancelled = true;
    };
  }, [isUnlocked]);

  const lockNow = () => {
    setReauthToken(null);
    setExpiresAt(null);
    setRemainingSec(0);
    setPassword("");
    setAuthError("");
    setPreview(null);
    setConfirmOpen(false);
    setConfirmInput("");
  };

  const handleUnlock = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!password) {
      setAuthError("Vui lòng nhập mật khẩu quản trị viên.");
      return;
    }

    setVerifying(true);
    setAuthError("");
    try {
      const res = await fetcher.verifyDeleteReauth(password);
      setReauthToken(res.reauthToken);
      setExpiresAt(res.expiresAt);
      setRemainingSec(Math.max(1, Math.ceil((res.expiresAt - Date.now()) / 1000)));
      setPassword("");
    } catch (error) {
      const err = error as IRequestError;
      if (err?.code === EErrorCode.LOGIN_PASSWORD_INCORRECT) {
        setAuthError("Mật khẩu không chính xác. Vui lòng thử lại.");
      } else if ((err as unknown as { status?: number })?.status === 429) {
        setAuthError("Bạn đã thử quá nhiều lần. Vui lòng đợi 1 phút rồi thử lại.");
      } else {
        setAuthError("Không thể xác thực lúc này. Vui lòng thử lại.");
      }
    } finally {
      setVerifying(false);
    }
  };

  const clearPreview = () => {
    setPreview(null);
    setRangeError("");
  };

  const applyPreset = (preset: "24h" | "7d" | "30d" | "all") => {
    const now = Date.now();
    if (preset === "all") {
      setFrom(null);
      setTo(null);
    } else if (preset === "24h") {
      setFrom(dayjs(now - DAY_MS));
      setTo(null);
    } else if (preset === "7d") {
      setFrom(dayjs(now - 7 * DAY_MS));
      setTo(null);
    } else {
      setFrom(dayjs(now - 30 * DAY_MS));
      setTo(null);
    }
    clearPreview();
  };

  const handlePreviewCount = async () => {
    if (!selectedSeri) {
      setRangeError("Vui lòng chọn thiết bị cần kiểm tra.");
      return;
    }
    if (from && to && from.isAfter(to)) {
      setRangeError("Thời gian bắt đầu không được lớn hơn thời gian kết thúc.");
      return;
    }

    setCounting(true);
    setRangeError("");
    setPreview(null);
    try {
      const res = await fetcher.countSeriData(selectedSeri.value, {
        from: from ? from.valueOf() : null,
        to: to ? to.valueOf() : null,
      });
      setPreview(res);
    } catch {
      toast.error("Không thể kiểm tra số lượng bản ghi. Vui lòng thử lại.", {
        position: "bottom-right",
      });
    } finally {
      setCounting(false);
    }
  };

  const handleDownloadBackupCsv = async () => {
    if (!preview || preview.count === 0) return;
    setDownloading(true);
    try {
      const rows = await fetcher.getSeriDataList(preview.seri, {
        seri: preview.seri,
        skip: 0,
        limit: Number.MAX_SAFE_INTEGER,
        from: preview.from ?? undefined,
        to: preview.to ?? undefined,
      });
      const headers = [
        "time",
        "longitude",
        "latitude",
        "mode",
        "draDoseRate",
        "draDose",
        "neutron",
        "actAlpha",
        "actBeta",
        "actGamma",
      ];
      const lines = [
        headers.join(","),
        ...rows.map((r) =>
          [
            new Date(r.time).toISOString(),
            r.longitude ?? "",
            r.latitude ?? "",
            r.mode ?? "",
            r.draDoseRate ?? "",
            r.draDose ?? "",
            r.neutron ?? "",
            r.actAlpha ?? "",
            r.actBeta ?? "",
            r.actGamma ?? "",
          ].join(",")
        ),
      ];
      const blob = new Blob([lines.join("\n")], {
        type: "text/csv;charset=utf-8;",
      });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = `backup-${preview.seri}-${format(new Date(), "yyyyMMdd-HHmmss")}.csv`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      URL.revokeObjectURL(url);
      toast.success(`Đã tải file dự phòng (${rows.length.toLocaleString("vi-VN")} bản ghi).`, {
        position: "bottom-right",
      });
    } catch {
      toast.error("Không thể tải dữ liệu dự phòng.", {
        position: "bottom-right",
      });
    } finally {
      setDownloading(false);
    }
  };

  const handleConfirmDelete = async () => {
    if (!preview || !reauthToken || confirmInput.trim() !== preview.seri) return;
    setDeleting(true);
    try {
      const res = await fetcher.deleteSeriData(
        preview.seri,
        {
          from: preview.from,
          to: preview.to,
          confirmText: confirmInput.trim(),
        },
        reauthToken
      );

      setSessionLogs((prev) => [
        {
          seri: res.seri,
          deletedCount: res.deletedCount,
          rangeLabel: formatRangeText(res.from, res.to),
          at: format(new Date(), EDateFormat.FULL_DATE),
        },
        ...prev,
      ]);

      toast.success(
        `Đã xóa vĩnh viễn ${res.deletedCount.toLocaleString("vi-VN")} bản ghi của thiết bị ${res.seri}.`,
        { position: "bottom-right", autoClose: 5000 }
      );
      setConfirmOpen(false);
      setConfirmInput("");
      setPreview({
        ...preview,
        count: 0,
      });
    } catch (error) {
      const err = error as IRequestError;
      if (
        err?.code === EErrorCode.TOKEN_INVALID ||
        err?.code === EErrorCode.TOKEN_EXPIRED ||
        err?.code === EErrorCode.TOKEN_MISSING
      ) {
        toast.error("Phiên xác thực đã hết hạn. Vui lòng nhập lại mật khẩu.", {
          position: "bottom-right",
        });
        lockNow();
      } else {
        toast.error("Không thể xóa dữ liệu. Vui lòng kiểm tra lại và thử lại.", {
          position: "bottom-right",
        });
      }
    } finally {
      setDeleting(false);
    }
  };

  const countdownLabel = useMemo(() => {
    const mins = String(Math.floor(remainingSec / 60)).padStart(2, "0");
    const secs = String(remainingSec % 60).padStart(2, "0");
    return `${mins}:${secs}`;
  }, [remainingSec]);

  // Locked Gate View
  if (!isUnlocked) {
    return (
      <Main
        sx={{
          backgroundColor: "#f4f6f8",
          px: [1.5, 2],
          py: [3, 5],
          display: "flex",
          alignItems: "center",
          justifyContent: "center",
        }}
      >
        <Paper
          elevation={0}
          component="form"
          onSubmit={handleUnlock}
          sx={{
            width: "100%",
            maxWidth: 460,
            borderRadius: "16px",
            border: "1px solid #fecaca",
            backgroundColor: "#ffffff",
            boxShadow: "0 8px 30px rgba(15, 23, 42, 0.06)",
            p: [2.5, 3.5],
          }}
        >
          <Stack alignItems="center" textAlign="center" gap={1.5}>
            <Box
              sx={{
                width: 56,
                height: 56,
                borderRadius: "14px",
                backgroundColor: "#fee2e2",
                color: "#dc2626",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
              }}
            >
              <ShieldOutlined sx={{ fontSize: 30 }} />
            </Box>
            <Box>
              <Typography variant="h6" fontWeight={700} color="#0f172a">
                Xác thực quản trị viên
              </Typography>
              <Typography variant="body2" color="#64748b" sx={{ mt: 0.5 }}>
                Trang xóa dữ liệu đo là thao tác <strong>không thể hoàn tác</strong>.
                Vui lòng nhập lại mật khẩu của bạn để mở khóa trong <strong>10 phút</strong>.
              </Typography>
            </Box>
          </Stack>

          <Stack gap={2} sx={{ mt: 3 }}>
            <TextField
              fullWidth
              label="Mật khẩu quản trị viên"
              type={showPassword ? "text" : "password"}
              value={password}
              onChange={(e) => {
                setPassword(e.target.value);
                if (authError) setAuthError("");
              }}
              autoFocus
              autoComplete="current-password"
              error={Boolean(authError)}
              helperText={authError || undefined}
              InputProps={{
                endAdornment: (
                  <InputAdornment position="end">
                    <IconButton
                      onClick={() => setShowPassword((prev) => !prev)}
                      edge="end"
                      aria-label="Hiện/ẩn mật khẩu"
                    >
                      {showPassword ? <VisibilityOffOutlined /> : <VisibilityOutlined />}
                    </IconButton>
                  </InputAdornment>
                ),
              }}
            />
            <Button
              type="submit"
              fullWidth
              variant="contained"
              color="error"
              disabled={verifying}
              startIcon={
                verifying ? (
                  <CircularProgress size={18} color="inherit" />
                ) : (
                  <LockOpenRounded />
                )
              }
              sx={{
                borderRadius: "10px",
                py: 1.15,
                textTransform: "none",
                fontWeight: 700,
                boxShadow: "none",
                "&:hover": { boxShadow: "none" },
              }}
            >
              {verifying ? "Đang xác thực..." : "Xác thực & Mở khóa"}
            </Button>
          </Stack>
        </Paper>
      </Main>
    );
  }

  // Unlocked Data Management Console
  return (
    <Main
      sx={{
        backgroundColor: "#f4f6f8",
        px: [1, 1.5, 2],
        py: [1.25, 1.5, 2],
        display: "flex",
        flexDirection: "column",
        gap: 1.5,
      }}
    >
      {/* Security Session Bar */}
      <Paper
        elevation={0}
        sx={{
          flexShrink: 0,
          borderRadius: "12px",
          border: "1px solid #fecaca",
          backgroundColor: "#fef2f2",
          px: [1.5, 2],
          py: 1.25,
          display: "flex",
          flexDirection: ["column", "row"],
          alignItems: ["stretch", "center"],
          justifyContent: "space-between",
          gap: 1,
        }}
      >
        <Stack direction="row" alignItems="center" gap={1} sx={{ flexWrap: "wrap" }}>
          <LockOpenRounded sx={{ color: "#dc2626", fontSize: 20 }} />
          <Typography variant="subtitle2" fontWeight={700} color="#991b1b">
            Đã mở khóa khu vực xóa dữ liệu
          </Typography>
          <Chip
            label={`Tự khóa sau ${countdownLabel}`}
            size="small"
            sx={{
              height: 24,
              fontWeight: 700,
              backgroundColor: "#ffffff",
              color: "#dc2626",
              border: "1px solid #fca5a5",
            }}
          />
          {lastBackupDate && (
            <Typography variant="caption" color="#7f1d1d">
              Sao lưu gần nhất: <strong>{lastBackupDate}</strong>
            </Typography>
          )}
        </Stack>
        <Button
          size="small"
          variant="outlined"
          color="error"
          startIcon={<LockRounded fontSize="small" />}
          onClick={lockNow}
          sx={{
            textTransform: "none",
            fontWeight: 600,
            borderRadius: "8px",
            backgroundColor: "#ffffff",
            whiteSpace: "nowrap",
            flexShrink: 0,
          }}
        >
          Khóa lại ngay
        </Button>
      </Paper>

      {/* Main Selection & Preview Card */}
      <Paper
        elevation={0}
        sx={{
          flexShrink: 0,
          borderRadius: "12px",
          border: "1px solid #e2e8f0",
          backgroundColor: "#ffffff",
          p: [1.75, 2.25, 2.5],
          display: "flex",
          flexDirection: "column",
          gap: 2,
        }}
      >
        <Stack direction="row" alignItems="center" gap={1.25}>
          <Box
            sx={{
              width: 40,
              height: 40,
              borderRadius: "10px",
              backgroundColor: "#fee2e2",
              color: "#dc2626",
              display: "flex",
              alignItems: "center",
              justifyContent: "center",
              flexShrink: 0,
            }}
          >
            <DeleteForeverRounded />
          </Box>
          <Box>
            <Typography variant="subtitle1" fontWeight={700} color="#0f172a">
              Xóa dữ liệu đo theo thiết bị & thời gian
            </Typography>
            <Typography variant="body2" color="#64748b" sx={{ fontSize: "0.85rem" }}>
              Chọn thiết bị và khoảng thời gian, kiểm tra chính xác số bản ghi trước khi xóa.
            </Typography>
          </Box>
        </Stack>

        <Divider />

        {/* Step 1: Device selector */}
        <Box>
          <Typography variant="caption" fontWeight={700} color="#334155" sx={{ mb: 0.75, display: "block" }}>
            1. Chọn thiết bị
          </Typography>
          <Autocomplete
            options={seriesList}
            value={selectedSeri}
            onChange={(_e, val) => {
              setSelectedSeri(val);
              clearPreview();
            }}
            getOptionLabel={(opt) =>
              opt.unit ? `${opt.value} — ${opt.unit}` : opt.value
            }
            isOptionEqualToValue={(opt, val) => opt._id === val._id}
            sx={{ maxWidth: 420 }}
            renderInput={(params) => (
              <TextField
                {...params}
                size="small"
                placeholder="Chọn mã thiết bị..."
              />
            )}
          />
        </Box>

        {/* Step 2: Time range */}
        <Box>
          <Typography variant="caption" fontWeight={700} color="#334155" sx={{ mb: 0.75, display: "block" }}>
            2. Chọn khoảng thời gian
          </Typography>
          <Stack direction="row" gap={0.75} sx={{ flexWrap: "wrap", mb: 1.5 }}>
            {[
              { key: "24h" as const, label: "24 giờ qua" },
              { key: "7d" as const, label: "7 ngày qua" },
              { key: "30d" as const, label: "30 ngày qua" },
              { key: "all" as const, label: "Tất cả dữ liệu" },
            ].map((p) => (
              <Chip
                key={p.key}
                label={p.label}
                size="small"
                clickable
                onClick={() => applyPreset(p.key)}
                sx={{
                  fontWeight: 600,
                  borderRadius: "8px",
                  backgroundColor: p.key === "all" ? "#fef3c7" : "#f1f5f9",
                  color: p.key === "all" ? "#92400e" : "#334155",
                  "&:hover": {
                    backgroundColor: p.key === "all" ? "#fde68a" : "#e2e8f0",
                  },
                }}
              />
            ))}
          </Stack>

          <LocalizationProvider dateAdapter={AdapterDayjs}>
            <Stack
              direction={["column", "row"]}
              gap={1.5}
              sx={{ maxWidth: 640 }}
            >
              <DateTimePicker
                label="Từ ngày giờ (bỏ trống = từ đầu)"
                value={from}
                onChange={(v) => {
                  setFrom(v);
                  clearPreview();
                }}
                ampm={false}
                format="YYYY/MM/DD HH:mm"
                slotProps={{ textField: { size: "small", fullWidth: true } }}
              />
              <DateTimePicker
                label="Đến ngày giờ (bỏ trống = hiện tại)"
                value={to}
                onChange={(v) => {
                  setTo(v);
                  clearPreview();
                }}
                ampm={false}
                format="YYYY/MM/DD HH:mm"
                slotProps={{ textField: { size: "small", fullWidth: true } }}
              />
            </Stack>
          </LocalizationProvider>

          {rangeError && (
            <Alert severity="error" sx={{ mt: 1.5, borderRadius: "10px", maxWidth: 640 }}>
              {rangeError}
            </Alert>
          )}
        </Box>

        {/* Step 3: Preview button */}
        <Box>
          <Button
            variant="contained"
            color="primary"
            disabled={!selectedSeri || counting}
            startIcon={
              counting ? (
                <CircularProgress size={16} color="inherit" />
              ) : (
                <SearchRounded />
              )
            }
            onClick={handlePreviewCount}
            sx={{
              textTransform: "none",
              fontWeight: 700,
              borderRadius: "10px",
              px: 2.5,
              py: 0.95,
              boxShadow: "none",
              "&:hover": { boxShadow: "none" },
            }}
          >
            {counting ? "Đang đếm bản ghi..." : "Kiểm tra số bản ghi"}
          </Button>
        </Box>

        {/* Preview Result Card */}
        {preview && (
          <Paper
            elevation={0}
            sx={{
              borderRadius: "12px",
              border:
                preview.count > 0 ? "1px solid #fca5a5" : "1px solid #bbf7d0",
              backgroundColor: preview.count > 0 ? "#fef2f2" : "#f0fdf4",
              p: [1.75, 2],
              display: "flex",
              flexDirection: "column",
              gap: 1.5,
            }}
          >
            <Stack direction="row" alignItems="flex-start" gap={1.25}>
              <WarningAmberRounded
                sx={{
                  color: preview.count > 0 ? "#dc2626" : "#16a34a",
                  mt: 0.2,
                }}
              />
              <Box sx={{ minWidth: 0 }}>
                <Typography
                  variant="subtitle2"
                  fontWeight={700}
                  color={preview.count > 0 ? "#991b1b" : "#166534"}
                >
                  {preview.count > 0
                    ? `Sẽ xóa vĩnh viễn ${preview.count.toLocaleString("vi-VN")} bản ghi của thiết bị ${preview.seri}`
                    : `Không có bản ghi nào của thiết bị ${preview.seri} trong khoảng thời gian này`}
                </Typography>
                <Typography
                  variant="caption"
                  color={preview.count > 0 ? "#7f1d1d" : "#15803d"}
                >
                  Phạm vi: {formatRangeText(preview.from, preview.to)}
                </Typography>
              </Box>
            </Stack>

            {preview.count > 0 && (
              <Stack direction={["column", "row"]} gap={1}>
                <Button
                  variant="outlined"
                  color="primary"
                  disabled={downloading}
                  startIcon={
                    downloading ? (
                      <CircularProgress size={16} color="inherit" />
                    ) : (
                      <DownloadRounded />
                    )
                  }
                  onClick={handleDownloadBackupCsv}
                  sx={{
                    textTransform: "none",
                    fontWeight: 600,
                    borderRadius: "10px",
                    backgroundColor: "#ffffff",
                  }}
                >
                  Tải dự phòng CSV
                </Button>
                <Button
                  variant="contained"
                  color="error"
                  startIcon={<DeleteForeverRounded />}
                  onClick={() => {
                    setConfirmInput("");
                    setConfirmOpen(true);
                  }}
                  sx={{
                    textTransform: "none",
                    fontWeight: 700,
                    borderRadius: "10px",
                    boxShadow: "none",
                    "&:hover": { boxShadow: "none" },
                  }}
                >
                  Xóa {preview.count.toLocaleString("vi-VN")} bản ghi
                </Button>
              </Stack>
            )}
          </Paper>
        )}
      </Paper>

      {/* Session deletion log */}
      {sessionLogs.length > 0 && (
        <Paper
          elevation={0}
          sx={{
            flexShrink: 0,
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            backgroundColor: "#ffffff",
            p: [1.5, 2],
          }}
        >
          <Typography variant="subtitle2" fontWeight={700} color="#0f172a" sx={{ mb: 1 }}>
            Thao tác xóa trong phiên này
          </Typography>
          <Stack gap={0.75}>
            {sessionLogs.map((log, i) => (
              <Typography key={`${log.at}-${i}`} variant="body2" color="#475569">
                • <strong>{log.at}</strong> — Thiết bị <strong>{log.seri}</strong>: đã xóa{" "}
                <strong>{log.deletedCount.toLocaleString("vi-VN")}</strong> bản ghi ({log.rangeLabel})
              </Typography>
            ))}
          </Stack>
        </Paper>
      )}

      {/* Double-Confirmation Dialog */}
      <Dialog
        open={confirmOpen}
        onClose={() => !deleting && setConfirmOpen(false)}
        fullWidth
        maxWidth={false}
        PaperProps={{ sx: { width: "100%", maxWidth: 420 } }}
      >
        <DialogTitle sx={{ fontWeight: 700, color: "#991b1b" }}>
          Xác nhận xóa vĩnh viễn
        </DialogTitle>
        <DialogContent>
          <Typography variant="body2" color="#334155" sx={{ mb: 1.5 }}>
            Hành động này sẽ xóa vĩnh viễn{" "}
            <strong>{preview?.count.toLocaleString("vi-VN")} bản ghi</strong> của thiết bị{" "}
            <strong>{preview?.seri}</strong> ({preview ? formatRangeText(preview.from, preview.to) : ""})
            và <strong>không thể hoàn tác</strong>.
          </Typography>
          <Typography variant="body2" color="#475569" sx={{ mb: 1 }}>
            Nhập chính xác mã thiết bị <strong>{preview?.seri}</strong> để xác nhận:
          </Typography>
          <TextField
            fullWidth
            size="small"
            autoFocus
            value={confirmInput}
            onChange={(e) => setConfirmInput(e.target.value)}
            placeholder={preview?.seri ?? ""}
            disabled={deleting}
          />
        </DialogContent>
        <DialogActions sx={{ px: 3, pb: 2 }}>
          <Button
            onClick={() => setConfirmOpen(false)}
            disabled={deleting}
            sx={{ textTransform: "none", fontWeight: 600 }}
          >
            Hủy
          </Button>
          <Button
            variant="contained"
            color="error"
            disabled={deleting || confirmInput.trim() !== preview?.seri}
            startIcon={
              deleting ? (
                <CircularProgress size={16} color="inherit" />
              ) : (
                <DeleteForeverRounded />
              )
            }
            onClick={handleConfirmDelete}
            sx={{
              textTransform: "none",
              fontWeight: 700,
              borderRadius: "8px",
              boxShadow: "none",
            }}
          >
            {deleting ? "Đang xóa..." : "Xác nhận xóa"}
          </Button>
        </DialogActions>
      </Dialog>
    </Main>
  );
}
