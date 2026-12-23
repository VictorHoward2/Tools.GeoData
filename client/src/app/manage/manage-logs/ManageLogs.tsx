import { useCallback, useEffect, useState } from "react";
import {
  Avatar,
  Box,
  Button,
  Chip,
  CircularProgress,
  InputAdornment,
  Paper,
  Stack,
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableRow,
  TextField,
  Typography,
  useMediaQuery,
} from "@mui/material";
import {
  AccessTimeRounded,
  HistoryOutlined,
  RefreshRounded,
  SearchRounded,
} from "@mui/icons-material";
import { format } from "date-fns";
import { toast } from "react-toastify";
import Main from "../../common/Main";
import { fetcher } from "../../../api";
import { EDateFormat } from "../../../data";

type TCategory = "ALL" | "DATA" | "SERI" | "ACCOUNT" | "BACKUP" | "AUTH";
type TSeverity = "ALL" | "INFO" | "WARNING" | "DANGER";

interface IActivityLogItem {
  _id: string;
  action: string;
  category: "DATA" | "SERI" | "ACCOUNT" | "BACKUP" | "AUTH";
  severity: "INFO" | "WARNING" | "DANGER";
  actorId: string | null;
  actorUsername: string;
  actorFullname: string | null;
  target: string | null;
  summary: string;
  metadata: Record<string, unknown> | null;
  createdAt: number;
}

const PAGE_SIZE = 30;

const CATEGORY_META: Record<
  IActivityLogItem["category"],
  { label: string; bg: string; color: string }
> = {
  DATA: { label: "Dữ liệu", bg: "#fee2e2", color: "#991b1b" },
  SERI: { label: "Thiết bị", bg: "#e0f2fe", color: "#0369a1" },
  ACCOUNT: { label: "Tài khoản", bg: "#ede9fe", color: "#6d28d9" },
  BACKUP: { label: "Sao lưu", bg: "#dcfce7", color: "#166534" },
  AUTH: { label: "Đăng nhập", bg: "#f1f5f9", color: "#334155" },
};

const SEVERITY_META: Record<
  IActivityLogItem["severity"],
  { label: string; bg: string; color: string }
> = {
  INFO: { label: "Bình thường", bg: "#f1f5f9", color: "#475569" },
  WARNING: { label: "Lưu ý", bg: "#fef3c7", color: "#92400e" },
  DANGER: { label: "Quan trọng", bg: "#fee2e2", color: "#b91c1c" },
};

export default function ManageLogs() {
  const isDesktop = useMediaQuery("(min-width:900px)");

  const [items, setItems] = useState<IActivityLogItem[]>([]);
  const [totalFiltered, setTotalFiltered] = useState<number>(0);
  const [counts, setCounts] = useState<{ total: number; today: number; danger: number }>({
    total: 0,
    today: 0,
    danger: 0,
  });

  const [category, setCategory] = useState<TCategory>("ALL");
  const [severity, setSeverity] = useState<TSeverity>("ALL");
  const [searchInput, setSearchInput] = useState<string>("");
  const [searchQuery, setSearchQuery] = useState<string>("");

  const [loading, setLoading] = useState<boolean>(false);
  const [loadingMore, setLoadingMore] = useState<boolean>(false);

  const fetchLogs = useCallback(
    async (opts?: { append?: boolean; skip?: number }) => {
      const append = opts?.append ?? false;
      const skip = opts?.skip ?? 0;

      if (append) setLoadingMore(true);
      else setLoading(true);

      try {
        const res = await fetcher.getActivityLogs({
          category: category === "ALL" ? undefined : category,
          severity: severity === "ALL" ? undefined : severity,
          search: searchQuery || undefined,
          skip,
          limit: PAGE_SIZE,
        });
        setItems((prev) => (append ? [...prev, ...res.items] : res.items));
        setTotalFiltered(res.totalFiltered);
        setCounts(res.counts);
      } catch {
        toast.error("Không thể tải nhật ký hoạt động.", {
          toastId: "manage-logs-load-err",
          position: "bottom-right",
        });
      } finally {
        setLoading(false);
        setLoadingMore(false);
      }
    },
    [category, severity, searchQuery]
  );

  useEffect(() => {
    fetchLogs({ append: false, skip: 0 });
  }, [fetchLogs]);

  // Simple debounce for search input
  useEffect(() => {
    const t = window.setTimeout(() => {
      setSearchQuery(searchInput.trim());
    }, 300);
    return () => window.clearTimeout(t);
  }, [searchInput]);

  const hasMore = items.length < totalFiltered;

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
            label: "Hôm nay",
            value: counts.today.toLocaleString("vi-VN"),
            color: "#0284c7",
            bg: "#ffffff",
            border: "#e2e8f0",
          },
          {
            label: "Cảnh báo / Xóa",
            value: counts.danger.toLocaleString("vi-VN"),
            color: "#b91c1c",
            bg: counts.danger > 0 ? "#fef2f2" : "#ffffff",
            border: counts.danger > 0 ? "#fecaca" : "#e2e8f0",
          },
          {
            label: "Tổng nhật ký",
            value: counts.total.toLocaleString("vi-VN"),
            color: "#334155",
            bg: "#ffffff",
            border: "#e2e8f0",
          },
        ].map((card) => (
          <Paper
            key={card.label}
            elevation={0}
            sx={{
              borderRadius: "12px",
              border: `1px solid ${card.border}`,
              backgroundColor: card.bg,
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
              {card.label}
            </Typography>
            <Typography
              variant="h6"
              fontWeight={700}
              sx={{ color: card.color, lineHeight: 1.25, mt: 0.25 }}
            >
              {card.value}
            </Typography>
          </Paper>
        ))}
      </Box>

      {/* Filter & Search Toolbar Card */}
      <Paper
        elevation={0}
        sx={{
          flexShrink: 0,
          borderRadius: "12px",
          border: "1px solid #e2e8f0",
          backgroundColor: "#ffffff",
          p: [1.25, 1.5, 1.75],
          display: "flex",
          flexDirection: "column",
          gap: 1.25,
        }}
      >
        <Stack
          direction={["column", "column", "row"]}
          alignItems={["stretch", "stretch", "center"]}
          justifyContent="space-between"
          gap={1.25}
        >
          <Stack direction="row" gap={0.75} sx={{ flexWrap: "wrap" }}>
            {(
              [
                { value: "ALL", label: "Tất cả" },
                { value: "DATA", label: "Dữ liệu" },
                { value: "SERI", label: "Thiết bị" },
                { value: "ACCOUNT", label: "Tài khoản" },
                { value: "BACKUP", label: "Sao lưu" },
                { value: "AUTH", label: "Đăng nhập" },
              ] as { value: TCategory; label: string }[]
            ).map((tab) => {
              const active = category === tab.value;
              return (
                <Chip
                  key={tab.value}
                  label={tab.label}
                  size="small"
                  clickable
                  onClick={() => setCategory(tab.value)}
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

          <Stack direction="row" gap={1} alignItems="center">
            <TextField
              size="small"
              placeholder="Tìm tên admin, mã thiết bị, nội dung..."
              value={searchInput}
              onChange={(e) => setSearchInput(e.target.value)}
              sx={{ flex: 1, minWidth: [0, 220, 260] }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRounded sx={{ fontSize: 18, color: "#64748b" }} />
                  </InputAdornment>
                ),
              }}
            />
            <Button
              size="small"
              variant="outlined"
              disabled={loading}
              startIcon={
                loading ? (
                  <CircularProgress size={14} color="inherit" />
                ) : (
                  <RefreshRounded fontSize="small" />
                )
              }
              onClick={() => fetchLogs({ append: false, skip: 0 })}
              sx={{
                textTransform: "none",
                fontWeight: 600,
                borderRadius: "8px",
                whiteSpace: "nowrap",
                flexShrink: 0,
                height: 40,
              }}
            >
              Tải lại
            </Button>
          </Stack>
        </Stack>

        {/* Secondary Severity Filter */}
        <Stack direction="row" alignItems="center" gap={0.75} sx={{ flexWrap: "wrap" }}>
          <Typography variant="caption" fontWeight={600} color="#64748b" sx={{ mr: 0.25 }}>
            Mức độ:
          </Typography>
          {(
            [
              { value: "ALL", label: "Tất cả" },
              { value: "INFO", label: "Bình thường" },
              { value: "WARNING", label: "Lưu ý" },
              { value: "DANGER", label: "Quan trọng" },
            ] as { value: TSeverity; label: string }[]
          ).map((s) => {
            const active = severity === s.value;
            return (
              <Chip
                key={s.value}
                label={s.label}
                size="small"
                variant={active ? "filled" : "outlined"}
                clickable
                onClick={() => setSeverity(s.value)}
                sx={{
                  height: 24,
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  borderRadius: "6px",
                  backgroundColor: active
                    ? s.value === "DANGER"
                      ? "#dc2626"
                      : s.value === "WARNING"
                      ? "#d97706"
                      : "#334155"
                    : undefined,
                  color: active ? "#ffffff" : "#475569",
                  borderColor: "#cbd5e1",
                }}
              />
            );
          })}
          <Typography variant="caption" color="#64748b" sx={{ ml: "auto" }}>
            Chỉ đọc • Không lưu IP, mật khẩu hoặc token
          </Typography>
        </Stack>
      </Paper>

      {/* Desktop Table / Mobile Cards */}
      {isDesktop ? (
        <Paper
          elevation={0}
          sx={{
            flexShrink: 0,
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            backgroundColor: "#ffffff",
            overflow: "hidden",
          }}
        >
          <Stack
            direction="row"
            alignItems="center"
            justifyContent="space-between"
            sx={{
              px: 2,
              py: 1.15,
              borderBottom: "1px solid #e2e8f0",
              backgroundColor: "#fafbfc",
            }}
          >
            <Stack direction="row" alignItems="center" gap={1}>
              <HistoryOutlined sx={{ fontSize: 19, color: "#0284c7" }} />
              <Typography variant="subtitle2" fontWeight={700} color="#0f172a">
                Lịch sử hoạt động
              </Typography>
              <Chip
                label={`${totalFiltered.toLocaleString("vi-VN")} bản ghi`}
                size="small"
                sx={{
                  height: 22,
                  fontSize: "0.75rem",
                  fontWeight: 600,
                  backgroundColor: "#e0f2fe",
                  color: "#0369a1",
                }}
              />
            </Stack>
          </Stack>

          <TableContainer sx={{ maxHeight: "calc(100vh - 340px)", minHeight: 280 }}>
            <Table stickyHeader size="small">
              <TableHead>
                <TableRow>
                  <TableCell sx={{ fontWeight: 700, bgcolor: "#f8fafc", width: 170 }}>
                    Thời gian
                  </TableCell>
                  <TableCell sx={{ fontWeight: 700, bgcolor: "#f8fafc", width: 185 }}>
                    Người thực hiện
                  </TableCell>
                  <TableCell sx={{ fontWeight: 700, bgcolor: "#f8fafc", width: 115 }}>
                    Nhóm
                  </TableCell>
                  <TableCell sx={{ fontWeight: 700, bgcolor: "#f8fafc", width: 115 }}>
                    Mức độ
                  </TableCell>
                  <TableCell sx={{ fontWeight: 700, bgcolor: "#f8fafc", width: 130 }}>
                    Đối tượng
                  </TableCell>
                  <TableCell sx={{ fontWeight: 700, bgcolor: "#f8fafc" }}>
                    Nội dung hoạt động
                  </TableCell>
                </TableRow>
              </TableHead>
              <TableBody>
                {loading && items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                      <CircularProgress size={26} />
                      <Typography variant="body2" color="#64748b" sx={{ mt: 1 }}>
                        Đang tải nhật ký hoạt động...
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : items.length === 0 ? (
                  <TableRow>
                    <TableCell colSpan={6} align="center" sx={{ py: 6 }}>
                      <HistoryOutlined sx={{ fontSize: 36, color: "#94a3b8" }} />
                      <Typography variant="subtitle2" fontWeight={700} color="#334155" sx={{ mt: 0.5 }}>
                        Chưa có hoạt động nào được ghi nhận
                      </Typography>
                      <Typography variant="body2" color="#64748b" sx={{ mt: 0.25 }}>
                        Các thao tác đăng nhập, quản lý tài khoản, thiết bị, sao lưu và xóa dữ liệu sẽ hiển thị tại đây.
                      </Typography>
                    </TableCell>
                  </TableRow>
                ) : (
                  items.map((log) => {
                    const cat = CATEGORY_META[log.category];
                    const sev = SEVERITY_META[log.severity];
                    return (
                      <TableRow key={log._id} hover>
                        <TableCell sx={{ color: "#475569", whiteSpace: "nowrap", fontSize: "0.82rem" }}>
                          {format(new Date(log.createdAt), EDateFormat.FULL_DATE)}
                        </TableCell>
                        <TableCell>
                          <Typography variant="body2" fontWeight={600} color="#0f172a" noWrap>
                            {log.actorFullname || log.actorUsername}
                          </Typography>
                          {log.actorFullname && (
                            <Typography variant="caption" color="#64748b" display="block" noWrap>
                              @{log.actorUsername}
                            </Typography>
                          )}
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={cat.label}
                            size="small"
                            sx={{
                              height: 22,
                              fontWeight: 600,
                              fontSize: "0.75rem",
                              backgroundColor: cat.bg,
                              color: cat.color,
                            }}
                          />
                        </TableCell>
                        <TableCell>
                          <Chip
                            label={sev.label}
                            size="small"
                            sx={{
                              height: 22,
                              fontWeight: 600,
                              fontSize: "0.75rem",
                              backgroundColor: sev.bg,
                              color: sev.color,
                            }}
                          />
                        </TableCell>
                        <TableCell sx={{ color: "#334155", fontWeight: 600, fontSize: "0.82rem" }}>
                          {log.target || "—"}
                        </TableCell>
                        <TableCell sx={{ color: "#1e293b", fontSize: "0.85rem" }}>
                          {log.summary}
                        </TableCell>
                      </TableRow>
                    );
                  })
                )}
              </TableBody>
            </Table>
          </TableContainer>

          {hasMore && (
            <Box
              sx={{
                p: 1.5,
                textAlign: "center",
                borderTop: "1px solid #e2e8f0",
                backgroundColor: "#fafbfc",
              }}
            >
              <Button
                variant="outlined"
                size="small"
                disabled={loadingMore}
                onClick={() => fetchLogs({ append: true, skip: items.length })}
                sx={{ textTransform: "none", fontWeight: 600, borderRadius: "8px" }}
              >
                {loadingMore
                  ? "Đang tải thêm..."
                  : `Xem thêm (${(totalFiltered - items.length).toLocaleString("vi-VN")} còn lại)`}
              </Button>
            </Box>
          )}
        </Paper>
      ) : (
        <Stack gap={1.25} sx={{ flexShrink: 0, pb: 2 }}>
          {loading && items.length === 0 ? (
            <Paper
              elevation={0}
              sx={{ borderRadius: "12px", border: "1px solid #e2e8f0", p: 4, textAlign: "center" }}
            >
              <CircularProgress size={26} />
              <Typography variant="body2" color="#64748b" sx={{ mt: 1 }}>
                Đang tải nhật ký hoạt động...
              </Typography>
            </Paper>
          ) : items.length === 0 ? (
            <Paper
              elevation={0}
              sx={{ borderRadius: "12px", border: "1px solid #e2e8f0", p: 4, textAlign: "center" }}
            >
              <HistoryOutlined sx={{ fontSize: 36, color: "#94a3b8" }} />
              <Typography variant="subtitle2" fontWeight={700} color="#334155" sx={{ mt: 0.5 }}>
                Chưa có hoạt động nào
              </Typography>
              <Typography variant="body2" color="#64748b" sx={{ mt: 0.25 }}>
                Các thao tác mới của quản trị viên sẽ hiển thị tại đây.
              </Typography>
            </Paper>
          ) : (
            items.map((log) => {
              const cat = CATEGORY_META[log.category];
              const sev = SEVERITY_META[log.severity];
              const initial = (log.actorFullname || log.actorUsername || "?")
                .trim()
                .charAt(0)
                .toUpperCase();

              return (
                <Paper
                  key={log._id}
                  elevation={0}
                  sx={{
                    borderRadius: "12px",
                    border:
                      log.severity === "DANGER"
                        ? "1px solid #fca5a5"
                        : "1px solid #e2e8f0",
                    backgroundColor: "#ffffff",
                    p: 1.5,
                    display: "flex",
                    flexDirection: "column",
                    gap: 1,
                  }}
                >
                  <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1}>
                    <Stack direction="row" alignItems="center" gap={1} sx={{ minWidth: 0 }}>
                      <Avatar
                        sx={{
                          width: 32,
                          height: 32,
                          fontSize: "0.85rem",
                          fontWeight: 700,
                          bgcolor: cat.bg,
                          color: cat.color,
                          flexShrink: 0,
                        }}
                      >
                        {initial}
                      </Avatar>
                      <Box sx={{ minWidth: 0 }}>
                        <Typography variant="subtitle2" fontWeight={700} color="#0f172a" noWrap>
                          {log.actorFullname || log.actorUsername}
                        </Typography>
                        <Typography variant="caption" color="#64748b" noWrap display="block">
                          @{log.actorUsername}
                        </Typography>
                      </Box>
                    </Stack>
                    <Chip
                      label={cat.label}
                      size="small"
                      sx={{
                        height: 22,
                        fontWeight: 600,
                        fontSize: "0.72rem",
                        backgroundColor: cat.bg,
                        color: cat.color,
                        flexShrink: 0,
                      }}
                    />
                  </Stack>

                  <Typography variant="body2" color="#1e293b">
                    {log.summary}
                  </Typography>

                  <Stack direction="row" alignItems="center" justifyContent="space-between" gap={1} sx={{ flexWrap: "wrap" }}>
                    <Stack direction="row" alignItems="center" gap={0.5}>
                      <AccessTimeRounded sx={{ fontSize: 14, color: "#64748b" }} />
                      <Typography variant="caption" color="#64748b">
                        {format(new Date(log.createdAt), EDateFormat.FULL_DATE)}
                      </Typography>
                    </Stack>
                    <Chip
                      label={sev.label}
                      size="small"
                      sx={{
                        height: 20,
                        fontWeight: 600,
                        fontSize: "0.7rem",
                        backgroundColor: sev.bg,
                        color: sev.color,
                      }}
                    />
                  </Stack>
                </Paper>
              );
            })
          )}

          {hasMore && (
            <Button
              variant="outlined"
              fullWidth
              disabled={loadingMore}
              onClick={() => fetchLogs({ append: true, skip: items.length })}
              sx={{ textTransform: "none", fontWeight: 600, borderRadius: "10px", bgcolor: "#ffffff" }}
            >
              {loadingMore
                ? "Đang tải thêm..."
                : `Xem thêm (${(totalFiltered - items.length).toLocaleString("vi-VN")} còn lại)`}
            </Button>
          )}
        </Stack>
      )}
    </Main>
  );
}
