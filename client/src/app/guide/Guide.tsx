import { useMemo, useState } from "react";
import {
  Alert,
  Box,
  Button,
  Chip,
  Dialog,
  DialogContent,
  IconButton,
  InputAdornment,
  Paper,
  Stack,
  TextField,
  Typography,
} from "@mui/material";
import {
  AccountCircleOutlined,
  AddTaskOutlined,
  BackupOutlined,
  CloseRounded,
  DeleteSweepOutlined,
  DeviceThermostatOutlined,
  HistoryOutlined,
  LocationOnOutlined,
  LoginRounded,
  ManageAccountsOutlined,
  MenuBookRounded,
  OpenInNewRounded,
  PrintRounded,
  SearchRounded,
  StorageOutlined,
  TimelineOutlined,
  ZoomInRounded,
} from "@mui/icons-material";
import { Link } from "react-router-dom";
import Main from "../common/Main";
import { ERoutePath } from "../../config/route";
import { useAuthContext } from "../../contexts/useAuthContext";
import { EUserRole } from "../../data";

interface IGuideSection {
  id: string;
  group: "user" | "admin";
  title: string;
  route?: string;
  icon: React.ReactNode;
  summary: string;
  steps: string[];
  tip?: string;
  warning?: string;
  image?: {
    src: string;
    caption: string;
  };
}

const GUIDE_SECTIONS: IGuideSection[] = [
  {
    id: "auth",
    group: "user",
    title: "Đăng nhập & Đăng ký tài khoản",
    route: ERoutePath.LOGIN,
    icon: <LoginRounded fontSize="small" />,
    summary:
      "Truy cập hệ thống SVG-2M nhanh chóng trên máy tính và điện thoại. Trang đăng nhập đã được tối ưu ảnh nền siêu nhẹ (~240 KB) và hỗ trợ tự động điền mật khẩu.",
    steps: [
      "Mở trang đăng nhập, nhập Tên đăng nhập và Mật khẩu (bấm biểu tượng con mắt để kiểm tra mật khẩu trước khi gửi).",
      "Nếu chưa có tài khoản, bấm Đăng ký và điền đầy đủ Họ tên, Tên đăng nhập, Mật khẩu mạnh (chữ hoa, chữ thường, số, ký tự đặc biệt), Email và Số điện thoại.",
      "Sau khi gửi yêu cầu đăng ký, chờ quản trị viên phê duyệt để có thể đăng nhập.",
    ],
    tip: "Hệ thống sẽ hiển thị rõ thông báo nếu mất kết nối mạng hoặc thử sai quá nhiều lần.",
  },
  {
    id: "home-map",
    group: "user",
    title: "Bản đồ thiết bị trực tiếp",
    route: ERoutePath.HOME,
    icon: <LocationOnOutlined fontSize="small" />,
    summary:
      "Theo dõi vị trí GPS mới nhất và trạng thái kết nối của toàn bộ thiết bị được phân quyền.",
    steps: [
      "Bấm vào mã thiết bị trong Danh sách thiết bị bên trái (hoặc phía trên đối với điện thoại).",
      "Bản đồ sẽ tự động di chuyển mượt (flyTo) và zoom vào đúng vị trí thiết bị, đồng thời mở popup thông số đo gần nhất.",
      "Bấm chip Bỏ ghim màu cam ở góc trái trên bản đồ nếu muốn bản đồ tự theo dõi thiết bị có dữ liệu mới nhất.",
      "Bấm Đến trang xem dữ liệu trong popup để chuyển thẳng sang bảng dữ liệu chi tiết của thiết bị đó.",
    ],
    tip: "Nếu thiết bị chưa có tọa độ GPS hợp lệ (0, 0), bản đồ sẽ giữ nguyên vị trí hiện tại và hiện chip cảnh báo màu vàng thay vì nhảy ra ngoài biển.",
    image: {
      src: "/images/guide/home.webp",
      caption: "Giao diện bản đồ tự động phóng tới thiết bị 24000 kèm nút Bỏ ghim",
    },
  },
  {
    id: "seri-data",
    group: "user",
    title: "Dữ liệu thiết bị & Biểu đồ đường",
    route: ERoutePath.SERI_VIEWER,
    icon: <TimelineOutlined fontSize="small" />,
    summary:
      "Xem bảng dữ liệu đo chi tiết, 5 thẻ KPI nhanh, bản đồ GPS theo bản ghi và biểu đồ xu hướng bức xạ tải theo nhu cầu.",
    steps: [
      "Khi mở trang, hệ thống tự chọn thiết bị có dữ liệu mới nhất (nếu 24h qua chưa có mẫu, tự hiển thị 24h gần mốc dữ liệu mới nhất).",
      "Bấm biểu tượng đồng hồ để chọn nhanh khoảng thời gian: 24h, 7 ngày, 30 ngày, Tất cả hoặc tùy chỉnh ngày giờ.",
      "Trên điện thoại, dùng nút chuyển Bảng dữ liệu | Bản đồ để xem thoải mái mà không bị chật.",
      "Khi cần phân tích biểu đồ, bấm Xem biểu đồ (biểu đồ chỉ tải khi bạn mở giúp trang load rất nhanh và tự tạm dừng khi ẩn tab hoặc cuộn qua).",
    ],
    image: {
      src: "/images/guide/seri-data.webp",
      caption: "Trang xem dữ liệu thiết bị với 5 thẻ KPI, thanh công cụ gọn và biểu đồ tải theo nhu cầu",
    },
  },
  {
    id: "seri-trend",
    group: "user",
    title: "Biểu đồ nhiệt so sánh (Heatmap)",
    route: ERoutePath.SERI_HEATMAP_VIEWER,
    icon: <StorageOutlined fontSize="small" />,
    summary:
      "So sánh cường độ bức xạ giữa nhiều thiết bị theo từng khung thời gian bằng thang màu trực quan từ vàng (thấp) đến đỏ (cao).",
    steps: [
      "Trang tự nạp các thiết bị đang hoạt động gần nhất và hiển thị tổng số mẫu ở thanh KPI.",
      "Dùng ô Tìm kiếm để thêm thiết bị, hoặc chọn 1 dòng trong bảng rồi bấm Bỏ khỏi danh sách để loại bớt.",
      "Bấm Xem biểu đồ nhiệt để nạp biểu đồ (tiết kiệm băng thông khi chưa cần xem).",
      "Điều chỉnh 3 bộ lọc ngay phía trên biểu đồ: Chỉ số (actAlpha, actBeta, draDoseRate...), Thời gian (1 phút → 1 ngày) và Phép tính (Tổng, Trung bình, Nhỏ nhất, Lớn nhất).",
    ],
    image: {
      src: "/images/guide/seri-trend.webp",
      caption: "Trang Heatmap tự nạp thiết bị kèm 4 thẻ KPI và biểu đồ nhiệt tải theo nhu cầu",
    },
  },
  {
    id: "account",
    group: "user",
    title: "Hồ sơ cá nhân & Đổi mật khẩu",
    route: ERoutePath.USER_VIEWER,
    icon: <AccountCircleOutlined fontSize="small" />,
    summary:
      "Cập nhật thông tin liên hệ và thay đổi mật khẩu định kỳ để đảm bảo an toàn tài khoản.",
    steps: [
      "Mở menu bên trái và chọn Người dùng.",
      "Cập nhật họ tên, email, số điện thoại, đơn vị hoặc dùng mục Đổi mật khẩu.",
      "Sau khi đổi mật khẩu thành công, hãy ghi nhớ mật khẩu mới cho lần đăng nhập tiếp theo.",
    ],
  },
  {
    id: "manage-user",
    group: "admin",
    title: "Quản lý người dùng & Phân quyền",
    route: ERoutePath.MANAGE_USER,
    icon: <ManageAccountsOutlined fontSize="small" />,
    summary:
      "Tạo tài khoản trực tiếp, khóa/mở tài khoản, đổi vai trò (User / Admin) và phân quyền thiết bị được phép xem.",
    steps: [
      "Mở menu Quản trị viên → Quản lý người dùng.",
      "Chọn dòng người dùng cần thao tác rồi mở nút + ở góc phải dưới để sửa thông tin, phân quyền thiết bị, đổi mật khẩu hoặc xóa tài khoản.",
      "Bật/tắt quyền xem tất cả thiết bị (allowAllSeries) hoặc chỉ định danh sách thiết bị cụ thể cho từng người dùng.",
    ],
  },
  {
    id: "manage-seri",
    group: "admin",
    title: "Quản lý thiết bị",
    route: ERoutePath.MANAGE_SERI,
    icon: <DeviceThermostatOutlined fontSize="small" />,
    summary:
      "Thêm mới, chỉnh sửa thông tin đơn vị / số điện thoại hoặc xóa thiết bị trong hệ thống.",
    steps: [
      "Mở menu Quản trị viên → Quản lý thiết bị.",
      "Chọn thiết bị cần chỉnh sửa và thao tác qua nút + góc phải dưới (Thêm mới, Sửa, Xóa, Tải lại).",
    ],
    warning:
      "Xóa thiết bị sẽ xóa kèm toàn bộ dữ liệu đo của thiết bị đó. Nếu chỉ muốn xóa một khoảng thời gian dữ liệu đo, hãy dùng trang Quản lý dữ liệu (/manage-data).",
    image: {
      src: "/images/guide/manage-seri.webp",
      caption: "Bảng quản lý thiết bị với thanh đếm số lượng và bộ lọc gọn gàng",
    },
  },
  {
    id: "manage-account",
    group: "admin",
    title: "Phê duyệt tài khoản đăng ký",
    route: ERoutePath.MANAGE_ACCOUNT_REQUEST,
    icon: <AddTaskOutlined fontSize="small" />,
    summary:
      "Duyệt hoặc từ chối các yêu cầu đăng ký tài khoản mới trực tiếp trên máy tính lẫn điện thoại.",
    steps: [
      "Mở menu Quản trị viên → Quản lý tài khoản (chỉ hiển thị các yêu cầu đang chờ duyệt).",
      "Trên máy tính và điện thoại đều có nút Duyệt / Phê duyệt (màu xanh) và Từ chối (màu đỏ) rõ ràng ngay trên từng dòng hoặc thẻ.",
      "Sau khi duyệt, yêu cầu sẽ tự chuyển sang Quản lý người dùng và biến mất khỏi danh sách chờ; lịch sử duyệt được lưu tại Nhật ký hoạt động.",
      "Nút Từ chối chỉ hủy yêu cầu đăng ký chưa duyệt, không ảnh hưởng tới tài khoản đã duyệt.",
    ],
    image: {
      src: "/images/guide/manage-account.webp",
      caption: "Danh sách yêu cầu chờ duyệt với nút Duyệt và Từ chối rõ ràng trên cả máy tính và điện thoại",
    },
  },
  {
    id: "manage-backup",
    group: "admin",
    title: "Quản lý sao lưu & Khôi phục dữ liệu",
    route: ERoutePath.MANAGE_BACKUP,
    icon: <BackupOutlined fontSize="small" />,
    summary:
      "Theo dõi lịch sao lưu tự động, chạy sao lưu thủ công, tải file backup về máy hoặc khôi phục dữ liệu.",
    steps: [
      "Mở menu Quản trị viên → Quản lý sao lưu để xem trạng thái các bản sao lưu (Chờ chạy, Đang chạy, Thành công, Đã hủy, Lỗi).",
      "Chọn một bản sao lưu để xem chi tiết, chạy thủ công, hủy hoặc tải file dữ liệu về máy.",
      "Dùng mục Khôi phục dữ liệu trong menu Quản trị viên để import lại danh sách thiết bị hoặc dữ liệu đo từ file đã sao lưu.",
    ],
  },
  {
    id: "manage-data",
    group: "admin",
    title: "Quản lý / Xóa dữ liệu đo (Bảo mật 2 lớp)",
    route: ERoutePath.MANAGE_DATA,
    icon: <DeleteSweepOutlined fontSize="small" />,
    summary:
      "Xóa vĩnh viễn dữ liệu đo theo thiết bị và khoảng thời gian một cách an toàn với cơ chế xác thực lại mật khẩu ở backend.",
    steps: [
      "Mở menu Quản trị viên → Quản lý dữ liệu. Nhập lại mật khẩu quản trị viên để mở khóa phiên làm việc trong 10 phút.",
      "Chọn thiết bị và khoảng thời gian (24 giờ, 7 ngày, 30 ngày, Tất cả hoặc tùy chỉnh ngày giờ).",
      "Bấm Kiểm tra số bản ghi để xem trước chính xác số lượng sẽ bị xóa.",
      "Khuyến nghị bấm Tải dự phòng CSV để lưu lại file dữ liệu trước khi xóa.",
      "Bấm Xóa, sau đó nhập chính xác mã thiết bị vào hộp thoại xác nhận để thực thi.",
    ],
    warning:
      "Thao tác xóa không thể hoàn tác. Phiên xác thực sẽ tự động khóa sau 10 phút (hoặc bấm Khóa lại ngay khi làm xong).",
    image: {
      src: "/images/guide/manage-data-gate.webp",
      caption: "Màn hình xác thực lại mật khẩu quản trị viên trước khi mở khóa khu vực xóa dữ liệu",
    },
  },
  {
    id: "manage-logs",
    group: "admin",
    title: "Nhật ký hoạt động (Chỉ đọc)",
    route: ERoutePath.MANAGE_LOGS,
    icon: <HistoryOutlined fontSize="small" />,
    summary:
      "Theo dõi minh bạch các thao tác quan trọng của tất cả quản trị viên và sự kiện đăng nhập.",
    steps: [
      "Mở menu Quản trị viên → Nhật ký hoạt động.",
      "Dùng chip nhóm (Dữ liệu, Thiết bị, Tài khoản, Sao lưu, Đăng nhập), chip mức độ (Bình thường, Lưu ý, Quan trọng) hoặc ô tìm kiếm theo tên admin / mã thiết bị.",
      "Bấm Xem thêm ở cuối danh sách để tải thêm các hoạt động cũ hơn.",
    ],
    tip: "Nhật ký chỉ cho phép đọc (không ai sửa hoặc xóa được) và tuân thủ quyền riêng tư: tuyệt đối không lưu địa chỉ IP, mật khẩu hay token.",
    image: {
      src: "/images/guide/manage-logs.webp",
      caption: "Trang Nhật ký hoạt động hiển thị rõ người thực hiện, nhóm, mức độ và nội dung thao tác",
    },
  },
];

export default function Guide() {
  const { user } = useAuthContext();
  const isAdmin = user?.role === EUserRole.ADMIN;

  const [groupFilter, setGroupFilter] = useState<"all" | "user" | "admin">("all");
  const [search, setSearch] = useState("");
  const [zoomImg, setZoomImg] = useState<{ src: string; caption: string } | null>(
    null
  );

  const visibleSections = useMemo(() => {
    const q = search.trim().toLowerCase();
    return GUIDE_SECTIONS.filter((sec) => {
      if (sec.group === "admin" && !isAdmin) return false;
      if (groupFilter !== "all" && sec.group !== groupFilter) return false;
      if (!q) return true;
      return (
        sec.title.toLowerCase().includes(q) ||
        sec.summary.toLowerCase().includes(q) ||
        sec.steps.some((st) => st.toLowerCase().includes(q)) ||
        (sec.tip && sec.tip.toLowerCase().includes(q)) ||
        (sec.warning && sec.warning.toLowerCase().includes(q))
      );
    });
  }, [groupFilter, isAdmin, search]);

  const scrollToSection = (id: string) => {
    const el = document.getElementById(`guide-${id}`);
    if (el) {
      el.scrollIntoView({ behavior: "smooth", block: "start" });
    }
  };

  return (
    <Main
      sx={{
        backgroundColor: "#f4f6f8",
        px: [1, 1.5, 2],
        py: [1.25, 1.5, 2],
        display: "flex",
        flexDirection: "column",
        gap: 1.5,
        "@media print": {
          backgroundColor: "#ffffff",
          overflow: "visible",
          height: "auto",
          p: 0,
        },
      }}
    >
      {/* Hero / Search / Print Card */}
      <Paper
        elevation={0}
        sx={{
          flexShrink: 0,
          borderRadius: "12px",
          border: "1px solid #e2e8f0",
          backgroundColor: "#ffffff",
          p: [1.75, 2.25, 2.5],
          "@media print": { border: "none", px: 0, pt: 0 },
        }}
      >
        <Stack
          direction={["column", "column", "row"]}
          alignItems={["stretch", "stretch", "center"]}
          justifyContent="space-between"
          gap={1.5}
        >
          <Stack direction="row" alignItems="center" gap={1.5}>
            <Box
              sx={{
                width: 44,
                height: 44,
                borderRadius: "12px",
                backgroundColor: "#e0f2fe",
                color: "#0284c7",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <MenuBookRounded />
            </Box>
            <Box>
              <Typography variant="h6" fontWeight={700} color="#0f172a">
                Hướng dẫn sử dụng SVG-2M
              </Typography>
              <Typography variant="body2" color="#64748b">
                Cập nhật theo giao diện mới nhất •{" "}
                {isAdmin
                  ? "Bao gồm cả hướng dẫn Người dùng & Quản trị viên"
                  : "Dành cho Người dùng"}
              </Typography>
            </Box>
          </Stack>

          <Stack
            direction={["column", "row"]}
            gap={1}
            alignItems={["stretch", "center"]}
            sx={{ "@media print": { display: "none" } }}
          >
            <TextField
              size="small"
              placeholder="Tìm tính năng, hướng dẫn..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              sx={{ minWidth: [0, 240] }}
              InputProps={{
                startAdornment: (
                  <InputAdornment position="start">
                    <SearchRounded sx={{ fontSize: 18, color: "#64748b" }} />
                  </InputAdornment>
                ),
              }}
            />
            <Button
              variant="outlined"
              color="primary"
              startIcon={<PrintRounded fontSize="small" />}
              onClick={() => window.print()}
              sx={{
                textTransform: "none",
                fontWeight: 600,
                borderRadius: "8px",
                whiteSpace: "nowrap",
                height: 40,
              }}
            >
              In / Lưu PDF
            </Button>
          </Stack>
        </Stack>

        {isAdmin && (
          <Stack
            direction="row"
            gap={0.75}
            sx={{ mt: 1.5, flexWrap: "wrap", "@media print": { display: "none" } }}
          >
            {[
              { key: "all" as const, label: "Tất cả mục" },
              { key: "user" as const, label: "Người dùng" },
              { key: "admin" as const, label: "Quản trị viên" },
            ].map((tab) => {
              const active = groupFilter === tab.key;
              return (
                <Chip
                  key={tab.key}
                  label={tab.label}
                  size="small"
                  clickable
                  onClick={() => setGroupFilter(tab.key)}
                  sx={{
                    fontWeight: 600,
                    borderRadius: "8px",
                    height: 28,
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
        )}
      </Paper>

      {/* Main Layout: Sticky TOC (desktop) + Sections */}
      <Box
        sx={{
          display: "flex",
          flexDirection: ["column", "column", "row"],
          alignItems: "flex-start",
          gap: 1.5,
          flexShrink: 0,
        }}
      >
        {/* Table of Contents */}
        <Paper
          elevation={0}
          sx={{
            width: ["100%", "100%", 285],
            flexShrink: 0,
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            backgroundColor: "#ffffff",
            overflow: "hidden",
            p: 1.5,
            position: ["static", "static", "sticky"],
            top: [0, 0, 12],
            "@media print": { display: "none" },
          }}
        >
          <Typography
            variant="caption"
            fontWeight={700}
            color="#64748b"
            sx={{ px: 0.75, mb: 0.75, display: "block", textTransform: "uppercase" }}
          >
            Mục lục nhanh ({visibleSections.length})
          </Typography>
          <Stack
            direction={["row", "row", "column"]}
            gap={0.5}
            sx={{
              overflowX: ["auto", "auto", "visible"],
              pb: [0.5, 0.5, 0],
            }}
          >
            {visibleSections.map((sec) => (
              <Button
                key={sec.id}
                size="small"
                onClick={() => scrollToSection(sec.id)}
                startIcon={sec.icon}
                sx={{
                  justifyContent: "flex-start",
                  alignItems: ["center", "center", "flex-start"],
                  textAlign: "left",
                  textTransform: "none",
                  fontWeight: 600,
                  fontSize: "0.82rem",
                  lineHeight: 1.35,
                  borderRadius: "8px",
                  whiteSpace: ["nowrap", "nowrap", "normal"],
                  color: sec.group === "admin" ? "#9a3412" : "#334155",
                  px: 1,
                  py: 0.65,
                  flexShrink: 0,
                  width: ["auto", "auto", "100%"],
                  "& .MuiButton-startIcon": {
                    mt: [0, 0, "1px"],
                    flexShrink: 0,
                  },
                  "&:hover": { backgroundColor: "#f1f5f9" },
                }}
              >
                {sec.title}
              </Button>
            ))}
          </Stack>
        </Paper>

        {/* Guide Cards */}
        <Stack gap={1.5} sx={{ flex: 1, width: "100%", minWidth: 0, pb: 2 }}>
          {visibleSections.length === 0 ? (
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
                Không tìm thấy nội dung phù hợp
              </Typography>
              <Typography variant="body2" color="#64748b" sx={{ mt: 0.5 }}>
                Hãy thử từ khóa khác như &quot;bản đồ&quot;, &quot;biểu đồ&quot;, &quot;xóa&quot; hoặc &quot;phê duyệt&quot;.
              </Typography>
            </Paper>
          ) : (
            visibleSections.map((sec, idx) => (
              <Paper
                key={sec.id}
                id={`guide-${sec.id}`}
                elevation={0}
                sx={{
                  borderRadius: "12px",
                  border: "1px solid #e2e8f0",
                  backgroundColor: "#ffffff",
                  p: [1.75, 2.25, 2.5],
                  scrollMarginTop: 16,
                  "@media print": {
                    breakInside: "avoid",
                    border: "1px solid #cbd5e1",
                  },
                }}
              >
                {/* Section Header */}
                <Stack
                  direction={["column", "row"]}
                  alignItems={["flex-start", "center"]}
                  justifyContent="space-between"
                  gap={1}
                  sx={{ mb: 1.25 }}
                >
                  <Stack direction="row" alignItems="center" gap={1.25} sx={{ minWidth: 0 }}>
                    <Box
                      sx={{
                        width: 34,
                        height: 34,
                        borderRadius: "10px",
                        backgroundColor:
                          sec.group === "admin" ? "#ffedd5" : "#e0f2fe",
                        color: sec.group === "admin" ? "#c2410c" : "#0284c7",
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        flexShrink: 0,
                      }}
                    >
                      {sec.icon}
                    </Box>
                    <Box sx={{ minWidth: 0 }}>
                      <Stack direction="row" alignItems="center" gap={0.75} sx={{ flexWrap: "wrap" }}>
                        <Typography variant="subtitle1" fontWeight={700} color="#0f172a">
                          {idx + 1}. {sec.title}
                        </Typography>
                        <Chip
                          label={sec.group === "admin" ? "Quản trị viên" : "Người dùng"}
                          size="small"
                          sx={{
                            height: 20,
                            fontSize: "0.7rem",
                            fontWeight: 700,
                            backgroundColor:
                              sec.group === "admin" ? "#ffedd5" : "#f1f5f9",
                            color: sec.group === "admin" ? "#c2410c" : "#475569",
                          }}
                        />
                      </Stack>
                    </Box>
                  </Stack>

                  {sec.route && (
                    <Button
                      component={Link}
                      to={sec.route}
                      size="small"
                      variant="outlined"
                      endIcon={<OpenInNewRounded sx={{ fontSize: 15 }} />}
                      sx={{
                        textTransform: "none",
                        fontWeight: 600,
                        borderRadius: "8px",
                        whiteSpace: "nowrap",
                        flexShrink: 0,
                        "@media print": { display: "none" },
                      }}
                    >
                      Mở trang
                    </Button>
                  )}
                </Stack>

                <Typography variant="body2" color="#475569" sx={{ mb: 1.5 }}>
                  {sec.summary}
                </Typography>

                {/* Numbered Steps */}
                <Stack gap={0.9} sx={{ mb: sec.tip || sec.warning || sec.image ? 1.5 : 0 }}>
                  {sec.steps.map((step, sIdx) => (
                    <Stack key={sIdx} direction="row" alignItems="flex-start" gap={1.1}>
                      <Box
                        sx={{
                          width: 22,
                          height: 22,
                          borderRadius: "50%",
                          backgroundColor: "#f1f5f9",
                          color: "#334155",
                          fontSize: "0.75rem",
                          fontWeight: 700,
                          display: "flex",
                          alignItems: "center",
                          justifyContent: "center",
                          flexShrink: 0,
                          mt: "1px",
                        }}
                      >
                        {sIdx + 1}
                      </Box>
                      <Typography variant="body2" color="#1e293b" sx={{ lineHeight: 1.55 }}>
                        {step}
                      </Typography>
                    </Stack>
                  ))}
                </Stack>

                {sec.tip && (
                  <Alert
                    severity="info"
                    sx={{ borderRadius: "10px", mb: sec.warning || sec.image ? 1.5 : 0 }}
                  >
                    {sec.tip}
                  </Alert>
                )}

                {sec.warning && (
                  <Alert
                    severity="warning"
                    sx={{ borderRadius: "10px", mb: sec.image ? 1.5 : 0 }}
                  >
                    {sec.warning}
                  </Alert>
                )}

                {sec.image && (
                  <Box
                    onClick={() => setZoomImg(sec.image!)}
                    sx={{
                      borderRadius: "10px",
                      border: "1px solid #e2e8f0",
                      overflow: "hidden",
                      cursor: "zoom-in",
                      position: "relative",
                      backgroundColor: "#fafbfc",
                      "&:hover .zoom-hint": { opacity: 1 },
                    }}
                  >
                    <Box
                      component="img"
                      src={sec.image.src}
                      alt={sec.image.caption}
                      loading="lazy"
                      sx={{
                        width: "100%",
                        display: "block",
                        maxHeight: 420,
                        objectFit: "cover",
                        objectPosition: "top",
                      }}
                    />
                    <Stack
                      direction="row"
                      alignItems="center"
                      justifyContent="space-between"
                      sx={{
                        px: 1.5,
                        py: 0.75,
                        borderTop: "1px solid #e2e8f0",
                        backgroundColor: "#fafbfc",
                      }}
                    >
                      <Typography variant="caption" color="#64748b" fontWeight={600}>
                        {sec.image.caption}
                      </Typography>
                      <ZoomInRounded
                        className="zoom-hint"
                        sx={{
                          fontSize: 17,
                          color: "#0284c7",
                          opacity: 0.65,
                          transition: "opacity 0.2s",
                          flexShrink: 0,
                          "@media print": { display: "none" },
                        }}
                      />
                    </Stack>
                  </Box>
                )}
              </Paper>
            ))
          )}
        </Stack>
      </Box>

      {/* Lightbox Image Preview */}
      <Dialog
        open={Boolean(zoomImg)}
        onClose={() => setZoomImg(null)}
        maxWidth={false}
        PaperProps={{
          sx: {
            maxWidth: "min(1160px, calc(100vw - 24px))",
            width: "100%",
            borderRadius: "12px",
            overflow: "hidden",
          },
        }}
      >
        <IconButton
          onClick={() => setZoomImg(null)}
          aria-label="Đóng ảnh phóng to"
          sx={{
            position: "absolute",
            top: 8,
            right: 8,
            bgcolor: "rgba(255,255,255,0.92)",
            zIndex: 1,
            "&:hover": { bgcolor: "#ffffff" },
          }}
        >
          <CloseRounded />
        </IconButton>
        <DialogContent sx={{ p: 0 }}>
          {zoomImg && (
            <>
              <Box
                component="img"
                src={zoomImg.src}
                alt={zoomImg.caption}
                sx={{ width: "100%", display: "block" }}
              />
              <Typography
                variant="caption"
                color="#475569"
                fontWeight={600}
                sx={{ display: "block", px: 2, py: 1, bgcolor: "#f8fafc" }}
              >
                {zoomImg.caption}
              </Typography>
            </>
          )}
        </DialogContent>
      </Dialog>
    </Main>
  );
}
