import {
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Paper,
  Stack,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip,
  Typography,
  useMediaQuery,
} from "@mui/material";
import Main from "../common/Main";
import SeriDataTable from "./SeriDataTable";
import SeriSearch from "../common/SeriSearch";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import {
  ISeriDataExposed,
  ISeriExposedDetail,
  ISeriExposedSimple,
} from "../../api/data";
import { EErrorCode, fetcher, IRequestError } from "../../api";
import { type ISeriDataRow } from "./SeriDataTable";
import { format } from "date-fns";
import { EDateFormat, ESocketEventServer, EUserRole, SOCKET_CHANNEL } from "../../data";
import { GridRowSelectionModel } from "@mui/x-data-grid";
const SeriDataLineChart = lazy(() => import("./SeriDataLineChart"));
import { useSocketContext } from "../../contexts/useSocketContext";
import { useAuthContext } from "../../contexts/useAuthContext";
import { toast } from "react-toastify";
import DownloadSeriDataButton from "../common/DownloadSeriDataButton";
import { useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import {
  AccessTimeRounded,
  DatasetOutlined,
  ExpandLess,
  LocationOffRounded,
  LocationOnRounded,
  MapOutlined,
  ShowChartOutlined,
} from "@mui/icons-material";
import useDynamicScroll from "../common/useDynamicScroll";
import { LINE_CHART_MAX_POINTs } from "../../env";
import SeriDurationPicker, { ISeriDurationPicked } from "./SeriDurationPicker";
import {
  ENavigationPage,
  ISeriDataViewerParams,
  toSeriDataViewerParams,
} from "../navigate/validate";
import SharePageButton from "../common/SharePageButton";
import { ISeriDataMapRef } from "./map-config";
import SeriDataViewerUtils from "./SeriDataViewerUtils";
import { ETargetChartData } from "./data";
import SeriDataMapBoxMap from "./SeriDataMapBoxMap";

export default function SeriDataViewer() {
  const { t } = useTranslation();
  const { user } = useAuthContext();

  const [selectedSeri, setSelectedSeri] = useState<ISeriExposedSimple | null>(
    null
  );
  const [selectedDuration, setSelectedDuration] = useState<ISeriDurationPicked>(
    {
      from: Date.now() - 24 * 60 * 60 * 1000,
      to: null,
    }
  );

  const realTimeRef = useRef<boolean>(true);
  useEffect(() => {
    realTimeRef.current = selectedDuration.to == null;
  }, [selectedDuration]);

  const [tableSeriData, setTableSeriData] = useState<ISeriDataRow[]>([]);
  const [chartSeriData, setChartSeriData] = useState<ISeriDataRow[]>([]);
  const [targetChartData, setTargetChartData] = useState<ETargetChartData>(
    ETargetChartData.REALTIME
  );
  const chartData = useMemo(() => {
    return targetChartData === ETargetChartData.REALTIME
      ? chartSeriData
      : tableSeriData;
  }, [chartSeriData, tableSeriData, targetChartData]);

  const mapRef = useRef<ISeriDataMapRef | null>(null);

  const [loading, setLoading] = useState<boolean>(false);
  const [hasPermission, setHasPermission] = useState<boolean>(true);
  const [showChart, setShowChart] = useState<boolean>(false);
  const [mobileView, setMobileView] = useState<"table" | "map">("table");
  const isDesktop = useMediaQuery("(min-width:900px)");

  const openAndScrollToChart = () => {
    setShowChart(true);
    setTimeout(() => scrollTo("#seri-chart"), 60);
  };

  const socketContext = useSocketContext();

  const scrollTo = useDynamicScroll();

  useEffect(() => {
    const seriId = selectedSeri?._id;
    const socket = socketContext.socket;
    if (socket == null || loading || !hasPermission || !seriId) return;

    socketContext.joinChannel(SOCKET_CHANNEL.SERI_DATA_ONE(seriId));

    const newDataEvent = (data: ISeriDataExposed) => {
      const date = new Date(data.time);
      const day = format(date, EDateFormat.YEAR_MONTH_DAY);
      const hour = format(date, EDateFormat.HOUR_MINUTE_SECOND);
      const row: ISeriDataRow = {
        ...data,
        day: day,
        hour: hour,
        hourDay: hour + " " + day,
        date: date.getTime(),
      };
      // Update data (max 200)
      if (realTimeRef.current) {
        setTableSeriData((datum) => {
          return [row, ...datum];
        });
      }
      setChartSeriData((datum) => {
        return [row, ...datum.slice(0, LINE_CHART_MAX_POINTs - 1)];
      });
    };

    socket.on(ESocketEventServer.NEW_SERI_DATA, newDataEvent);

    return () => {
      socketContext.leaveChannel(SOCKET_CHANNEL.SERI_DATA_ONE(seriId));
      socket.off(ESocketEventServer.NEW_SERI_DATA, newDataEvent);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    loading,
    hasPermission,
    selectedSeri?._id,
    socketContext.joinChannel,
    socketContext.leaveChannel,
    socketContext.socket,
  ]);

  const toRows = (data: ISeriDataExposed[]): ISeriDataRow[] =>
    data.map((d): ISeriDataRow => {
      const date = new Date(d.time);
      const day = format(date, EDateFormat.YEAR_MONTH_DAY);
      const hour = format(date, EDateFormat.HOUR_MINUTE_SECOND);
      return {
        ...d,
        day: day,
        hour: hour,
        hourDay: hour + " " + day,
        date: date.getTime(),
      };
    });

  const fetchSeriData = async (
    seri: string,
    duration: ISeriDurationPicked,
    realtime?: boolean,
    fallbackToLatest?: boolean
  ) => {
    try {
      setLoading(true);
      setTableSeriData([]);

      let loadedTableRows: ISeriDataRow[] = [];
      let loadedChartRows: ISeriDataRow[] = [];

      const promises: Promise<unknown>[] = [];
      const tablePromise = fetcher
        .getSeriDataList(seri, {
          seri: seri,
          skip: 0,
          limit: Number.MAX_SAFE_INTEGER,
          from: duration.from ?? undefined,
          to: duration.to ?? undefined,
        })
        .then((data) => {
          loadedTableRows = toRows(data);
          setTableSeriData(loadedTableRows);
          setHasPermission(true);
          return true;
        });

      promises.push(tablePromise);
      if (realtime !== false) {
        const chartRealtimePromise = fetcher
          .getSeriDataList(seri, {
            seri: seri,
            skip: 0,
            limit: LINE_CHART_MAX_POINTs,
          })
          .then((data) => {
            loadedChartRows = toRows(data);
            setChartSeriData(loadedChartRows);
            setHasPermission(true);
            return true;
          });
        promises.push(chartRealtimePromise);
      }

      let failed = false;
      await Promise.all(promises).catch((error: any) => {
        failed = true;
        const resError = error as IRequestError;
        switch (resError.code) {
          case EErrorCode.NO_PERMISSION: {
            toast.error(t("error.request.no-seri-access", { seri: seri }), {
              autoClose: false,
              position: "top-right",
            });
            setHasPermission(false);
            break;
          }
        }
      });

      // Reuse already-fetched latest records when default 24h window has no rows
      if (
        !failed &&
        fallbackToLatest &&
        loadedTableRows.length === 0 &&
        loadedChartRows.length > 0
      ) {
        const latestMs = Math.max(...loadedChartRows.map((d) => d.date));
        const fallbackFrom = latestMs - 24 * 60 * 60 * 1000;
        const fallbackDuration: ISeriDurationPicked = {
          from: fallbackFrom,
          to: latestMs,
        };
        setSelectedDuration(fallbackDuration);
        const slicedRows = loadedChartRows.filter(
          (d) => d.date >= fallbackFrom && d.date <= latestMs
        );
        setTableSeriData(
          slicedRows.length > 0 ? slicedRows : loadedChartRows
        );
        toast.info(
          "Chưa có dữ liệu 24h gần nhất — đang hiển thị 24h gần mốc dữ liệu mới nhất.",
          { toastId: "seri-data-latest-fallback", autoClose: 4000 }
        );
      }
    } catch (error) {
      console.log(error);
    } finally {
      setLoading(false);
    }
  };

  /**
   * Restore state or auto-select the most recently updated device
   */
  const location = useLocation();
  useEffect(() => {
    const state = location.state as ISeriDataViewerParams | undefined;
    if (state && state.trusted && state.seri) {
      const duration = state.duration;
      const newSelectedDuration: ISeriDurationPicked = {
        from: duration?.from ?? Date.now() - 24 * 60 * 60 * 1000,
        to: duration?.to ?? null,
      };
      setSelectedDuration(newSelectedDuration);
      if (state.targetChartData) {
        setTargetChartData(state.targetChartData);
      }
      setSelectedSeri(state.seri as unknown as ISeriExposedSimple);
      fetchSeriData(
        state.seri.value,
        newSelectedDuration,
        true,
        duration == null
      );
      return;
    }

    if (user == null) return;
    let cancelled = false;
    (async () => {
      try {
        const [seriesList, latestList] = await Promise.all([
          user.role === EUserRole.ADMIN || user.allowAllSeries
            ? fetcher.searchSeri()
            : fetcher.getUserSeries(user._id),
          fetcher.getLatestSeriDataList().catch(() => [] as ISeriDataExposed[]),
        ]);
        if (cancelled || !seriesList.length) return;

        const latestTimeBySeriId: Record<string, number> = {};
        latestList.forEach((d) => {
          const ms = new Date(d.time).getTime();
          if (!Number.isNaN(ms)) {
            latestTimeBySeriId[d.seri] = Math.max(
              latestTimeBySeriId[d.seri] ?? 0,
              ms
            );
          }
        });

        let target = seriesList[0];
        let bestTime = latestTimeBySeriId[target._id] ?? -1;
        for (const s of seriesList) {
          const tMs = latestTimeBySeriId[s._id] ?? -1;
          if (tMs > bestTime) {
            bestTime = tMs;
            target = s;
          }
        }

        if (cancelled) return;
        setSelectedSeri(target);
        fetchSeriData(target.value, selectedDuration, true, true);
      } catch (error) {
        console.log(error);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?._id]);

  const onSelectedSeriChanged = (value: ISeriExposedDetail | null) => {
    if (value != null) {
      const defaultDuration: ISeriDurationPicked = {
        from: Date.now() - 24 * 60 * 60 * 1000,
        to: null,
      };
      setSelectedSeri(value);
      setSelectedDuration(defaultDuration);
      fetchSeriData(value.value, defaultDuration, true, true);
      mapRef.current?.setCenterData(null);
    }
  };

  const onSelectedDurationChanged = (value: ISeriDurationPicked) => {
    const from = value.from;
    const to = value.to;

    setSelectedDuration({
      from,
      to,
    });

    if (selectedSeri != null) {
      fetchSeriData(
        selectedSeri.value,
        {
          from,
          to,
        },
        true,
        false
      );
      mapRef.current?.setCenterData(null);
    }
  };

  const onSelectedDataChange = (rows: GridRowSelectionModel) => {
    if (rows.length > 0) {
      const first = rows[0];
      const data = tableSeriData.find((s) => s._id === first);
      if (data) {
        mapRef.current?.setCenterData(data);
      } else {
        mapRef.current?.setCenterData(null);
      }
    } else {
      mapRef.current?.setCenterData(null);
    }
  };

  const durationText = useMemo(() => {
    let text = "";
    if (selectedDuration.from != null) {
      text += format(new Date(selectedDuration.from), EDateFormat.FULL_DATE);
    } else {
      text += "Tất cả";
    }
    text += " - ";
    if (selectedDuration.to != null) {
      text += format(new Date(selectedDuration.to), EDateFormat.FULL_DATE);
    } else {
      text += t("common.other.now");
    }
    return text;
  }, [selectedDuration.from, selectedDuration.to, t]);

  const latestRecord = tableSeriData[0] ?? chartSeriData[0] ?? null;
  const hasGps = Boolean(
    latestRecord &&
      latestRecord.latitude != null &&
      latestRecord.longitude != null &&
      !(latestRecord.latitude === 0 && latestRecord.longitude === 0)
  );
  const formatNum = (val?: number | null, suffix = "") =>
    val == null ? "—" : `${val}${suffix}`;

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
      {/* Balanced sticky Toolbar Card */}
      <Paper
        elevation={0}
        component="section"
        sx={{
          position: "sticky",
          top: [4, 8, 8],
          zIndex: 100,
          borderRadius: "12px",
          border: "1px solid #e2e8f0",
          backgroundColor: "rgba(255, 255, 255, 0.96)",
          backdropFilter: "blur(6px)",
          boxShadow: "0 2px 10px rgba(15, 23, 42, 0.05)",
          px: [1.25, 1.5, 2],
          py: [1, 1, 1],
          display: "grid",
          gridTemplateColumns: ["1fr auto", "1fr auto", "1fr auto 1fr"],
          alignItems: "center",
          gap: [1, 1.25, 2],
        }}
      >
        {/* Left: Search + Time Picker (desktop) */}
        <Stack
          direction="row"
          alignItems="center"
          gap={1}
          sx={{ minWidth: 0, gridColumn: ["1 / 2", "1 / 2", "1 / 2"] }}
        >
          <Box sx={{ flex: [1, 1, "0 0 240px"], minWidth: 0 }}>
            <SeriSearch onChange={onSelectedSeriChanged} />
          </Box>
          <Box sx={{ display: ["none", "none", "flex"], flexShrink: 0 }}>
            <SeriDurationPicker
              duration={selectedDuration}
              onChanged={onSelectedDurationChanged}
              color="warning"
            />
          </Box>
        </Stack>

        {/* Right: Action buttons (desktop) / Utils (mobile) */}
        <Stack
          direction="row"
          sx={{
            justifyContent: "flex-end",
            alignItems: "center",
            gridColumn: ["2 / 3", "2 / 3", "3 / 4"],
            gridRow: ["1 / 2", "1 / 2", "1 / 2"],
          }}
          gap={0.5}
        >
          <Tooltip
            title={t("page.seri-data-viewer.main.move-to-table")}
            sx={{ display: ["none", "none", "inline-flex"] }}
          >
            <IconButton
              color="secondary"
              size="small"
              onClick={() => scrollTo("#seri-table")}
              sx={{ border: "1px solid #e2e8f0", borderRadius: "8px", p: 0.75 }}
            >
              <DatasetOutlined fontSize="small" />
            </IconButton>
          </Tooltip>
          <Tooltip
            title={t("page.seri-data-viewer.main.move-to-line-chart")}
            sx={{ display: ["none", "none", "inline-flex"] }}
          >
            <IconButton
              color="primary"
              size="small"
              onClick={openAndScrollToChart}
              sx={{ border: "1px solid #e2e8f0", borderRadius: "8px", p: 0.75 }}
            >
              <ShowChartOutlined fontSize="small" />
            </IconButton>
          </Tooltip>
          <DownloadSeriDataButton
            seriValue={selectedSeri?.value}
            color="info"
            disabled={selectedSeri == null || !hasPermission}
            sx={{
              display: ["none", "none", "inline-flex"],
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              p: 0.75,
            }}
          />
          <SharePageButton
            target={ENavigationPage.SERI_DATA_VIEWER}
            params={toSeriDataViewerParams(
              selectedSeri,
              selectedDuration,
              targetChartData
            )}
            color="success"
            sx={{
              display: ["none", "none", "inline-flex"],
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              p: 0.75,
            }}
          />
          <SeriDataViewerUtils
            onGoToChart={openAndScrollToChart}
            downloadSeriDataProps={{
              hasPermission: hasPermission,
              selectedSeri: selectedSeri,
            }}
            sharePageProps={{
              selectedDuration: selectedDuration,
              selectedSeri: selectedSeri,
              targetChartData: targetChartData,
            }}
            color="secondary"
            sx={{
              display: ["inline-flex", "inline-flex", "none"],
            }}
          />
        </Stack>

        {/* Center: Device badge + Duration (dead center on desktop, neat row 2 on mobile) */}
        <Stack
          direction="column"
          alignItems={["stretch", "stretch", "center"]}
          justifyContent="center"
          gap={0.5}
          sx={{
            gridColumn: ["1 / 3", "1 / 3", "2 / 3"],
            gridRow: ["2 / 3", "2 / 3", "1 / 2"],
            minWidth: 0,
            borderTop: ["1px solid #f1f5f9", "1px solid #f1f5f9", "none"],
            pt: [0.75, 0.75, 0],
          }}
        >
          <Stack
            direction="row"
            alignItems="center"
            justifyContent={["space-between", "space-between", "center"]}
            gap={1}
            sx={{ minWidth: 0 }}
          >
            <Chip
              label={
                selectedSeri
                  ? `Thiết bị ${selectedSeri.value}`
                  : t("page.seri-data-viewer.main.select-seri")
              }
              color="primary"
              size="small"
              sx={{
                fontWeight: 700,
                fontSize: ["0.8rem", "0.85rem", "0.9rem"],
                height: 28,
                borderRadius: "8px",
                flexShrink: 0,
              }}
            />
            <Stack
              direction="row"
              alignItems="center"
              gap={0.5}
              sx={{
                display: ["flex", "flex", "none"],
                minWidth: 0,
                flex: 1,
                justifyContent: "flex-end",
              }}
            >
              <SeriDurationPicker
                duration={selectedDuration}
                onChanged={onSelectedDurationChanged}
                color="warning"
                size="small"
                sx={{ flexShrink: 0, p: 0.5 }}
              />
              <Typography
                variant="caption"
                fontWeight={600}
                color="#475569"
                noWrap
                sx={{ fontSize: "0.72rem", minWidth: 0 }}
              >
                {durationText}
              </Typography>
            </Stack>
          </Stack>
          <Stack
            direction="row"
            alignItems="center"
            gap={0.5}
            sx={{ display: ["none", "none", "flex"], minWidth: 0 }}
          >
            <AccessTimeRounded sx={{ fontSize: 14, color: "#64748b" }} />
            <Typography
              variant="caption"
              fontWeight={600}
              color="#475569"
              noWrap
              sx={{ fontSize: "0.8rem" }}
            >
              {durationText}
            </Typography>
          </Stack>
        </Stack>
      </Paper>

      {/* Compact KPI Summary Strip */}
      <Box
        sx={{
          display: "grid",
          gridTemplateColumns: [
            "repeat(2, minmax(0, 1fr))",
            "repeat(3, minmax(0, 1fr))",
            "repeat(5, minmax(0, 1fr))",
          ],
          gap: [1, 1.25, 1.5],
        }}
      >
        {[
          {
            label: "Suất liều (draDoseRate)",
            value: formatNum(latestRecord?.draDoseRate, " µSv/h"),
            color: "#0284c7",
          },
          {
            label: "Tổng liều (draDose)",
            value: formatNum(latestRecord?.draDose, " µSv"),
            color: "#7c3aed",
          },
          {
            label: "Alpha / Beta / Gamma",
            value: latestRecord
              ? `${formatNum(latestRecord.actAlpha)} / ${formatNum(latestRecord.actBeta)} / ${formatNum(latestRecord.actGamma)}`
              : "—",
            color: "#0f766e",
          },
          {
            label: "Đo gần nhất",
            value: latestRecord ? `${latestRecord.hour} ${latestRecord.day}` : "—",
            color: "#334155",
          },
        ].map((item) => (
          <Paper
            key={item.label}
            elevation={0}
            sx={{
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
              backgroundColor: "#ffffff",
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
              variant="subtitle1"
              fontWeight={700}
              noWrap
              sx={{
                color: item.color,
                fontSize: ["0.9rem", "0.95rem", "1rem"],
                mt: 0.25,
              }}
            >
              {item.value}
            </Typography>
          </Paper>
        ))}

        {/* GPS status KPI card */}
        <Paper
          elevation={0}
          sx={{
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            backgroundColor: "#ffffff",
            px: [1.5, 1.75, 2],
            py: [1.1, 1.25, 1.25],
            minWidth: 0,
            gridColumn: ["span 2", "auto", "auto"],
          }}
        >
          <Typography
            variant="caption"
            color="#64748b"
            fontWeight={600}
            noWrap
            display="block"
          >
            Trạng thái GPS
          </Typography>
          <Box sx={{ mt: 0.5 }}>
            {latestRecord == null ? (
              <Typography variant="subtitle2" fontWeight={700} color="#64748b">
                —
              </Typography>
            ) : hasGps ? (
              <Chip
                icon={<LocationOnRounded sx={{ fontSize: 16 }} />}
                label={`${latestRecord.latitude}, ${latestRecord.longitude}`}
                size="small"
                sx={{
                  height: 24,
                  fontWeight: 600,
                  backgroundColor: "#dcfce7",
                  color: "#166534",
                  "& .MuiChip-icon": { color: "#16a34a" },
                  maxWidth: "100%",
                }}
              />
            ) : (
              <Chip
                icon={<LocationOffRounded sx={{ fontSize: 16 }} />}
                label="Chưa có GPS"
                size="small"
                sx={{
                  height: 24,
                  fontWeight: 600,
                  backgroundColor: "#fef3c7",
                  color: "#92400e",
                  "& .MuiChip-icon": { color: "#d97706" },
                }}
              />
            )}
          </Box>
        </Paper>
      </Box>

      {/* Mobile Table / Map switcher */}
      <Box sx={{ display: ["flex", "flex", "none"], justifyContent: "center" }}>
        <ToggleButtonGroup
          value={mobileView}
          exclusive
          size="small"
          onChange={(_e, next) => next && setMobileView(next)}
          sx={{
            backgroundColor: "#ffffff",
            borderRadius: "10px",
            border: "1px solid #e2e8f0",
            width: "100%",
            "& .MuiToggleButton-root": {
              flex: 1,
              border: "none",
              textTransform: "none",
              fontWeight: 600,
              py: 0.75,
              borderRadius: "9px !important",
            },
            "& .Mui-selected": {
              backgroundColor: "#e0f2fe !important",
              color: "#0369a1 !important",
            },
          }}
        >
          <ToggleButton value="table">
            <DatasetOutlined fontSize="small" sx={{ mr: 0.75 }} />
            Bảng dữ liệu
          </ToggleButton>
          <ToggleButton value="map">
            <MapOutlined fontSize="small" sx={{ mr: 0.75 }} />
            Bản đồ
          </ToggleButton>
        </ToggleButtonGroup>
      </Box>

      {/* Main split: Table + Mapbox Card (conditional on mobile so both mount at full height) */}
      <Box
        id={"seri-table"}
        sx={{
          display: "flex",
          flexDirection: ["column", "column", "row"],
          gap: 1.5,
          height: ["auto", "auto", "460px"],
        }}
      >
        {(isDesktop || mobileView === "table") && (
          <Paper
            elevation={0}
            sx={{
              display: "flex",
              flexDirection: "column",
              position: "relative",
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
              overflow: "hidden",
              height: ["420px", "440px", "100%"],
              width: ["100%", "100%", "58%"],
              minWidth: 0,
              backgroundColor: "#ffffff",
            }}
          >
            <SeriDataTable
              title="Dữ liệu đo"
              data={tableSeriData}
              onRowSelectionModelChange={onSelectedDataChange}
              loading={loading}
            />
          </Paper>
        )}
        {(isDesktop || mobileView === "map") && (
          <Paper
            elevation={0}
            sx={{
              display: "block",
              borderRadius: "12px",
              border: "1px solid #e2e8f0",
              overflow: "hidden",
              height: ["420px", "440px", "100%"],
              width: ["100%", "100%", "auto"],
              flex: ["0 0 auto", "0 0 auto", 1],
              minWidth: 0,
              backgroundColor: "#ffffff",
            }}
          >
            <SeriDataMapBoxMap
              ref={mapRef}
              seri={selectedSeri}
              latestData={latestRecord}
            />
          </Paper>
        )}
      </Box>

      {/* Modern Chart Card (lazy-loaded + auto-pausing) */}
      <Paper
        id={"seri-chart"}
        elevation={0}
        sx={{
          borderRadius: "12px",
          border: "1px solid #e2e8f0",
          backgroundColor: "#ffffff",
          p: [1.75, 2, 2.25],
        }}
      >
        <Stack
          direction={["column", "row"]}
          alignItems={["stretch", "center"]}
          justifyContent="space-between"
          gap={1.5}
        >
          <Stack direction="row" alignItems="center" gap={1.5} sx={{ minWidth: 0 }}>
            <Box
              sx={{
                width: 42,
                height: 42,
                borderRadius: "10px",
                backgroundColor: "#e0f2fe",
                color: "#0284c7",
                display: "flex",
                alignItems: "center",
                justifyContent: "center",
                flexShrink: 0,
              }}
            >
              <ShowChartOutlined />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle1" fontWeight={700} color="#0f172a">
                Biểu đồ xu hướng bức xạ
              </Typography>
              <Typography variant="body2" color="#64748b" sx={{ fontSize: "0.8rem" }}>
                actAlpha • actBeta • actGamma • draDose • draDoseRate • neutron
              </Typography>
            </Box>
          </Stack>
          <Button
            variant={showChart ? "outlined" : "contained"}
            color="primary"
            startIcon={showChart ? <ExpandLess /> : <ShowChartOutlined />}
            onClick={() => setShowChart((prev) => !prev)}
            sx={{
              borderRadius: "10px",
              textTransform: "none",
              fontWeight: 600,
              px: 2.25,
              py: 0.9,
              whiteSpace: "nowrap",
              flexShrink: 0,
              boxShadow: "none",
              "&:hover": { boxShadow: "none" },
            }}
          >
            {showChart ? "Ẩn biểu đồ" : "Xem biểu đồ"}
          </Button>
        </Stack>
        {showChart && (
          <Box sx={{ mt: 2, pt: 2, borderTop: "1px solid #f1f5f9" }}>
            <Suspense
              fallback={
                <Stack
                  alignItems="center"
                  justifyContent="center"
                  sx={{ height: 240 }}
                  gap={1}
                >
                  <CircularProgress size={28} />
                  <Typography variant="body2" color="text.secondary">
                    Đang tải biểu đồ...
                  </Typography>
                </Stack>
              }
            >
              <SeriDataLineChart
                data={chartData}
                target={targetChartData}
                onTargetChanged={(val) => setTargetChartData(val)}
              />
            </Suspense>
          </Box>
        )}
      </Paper>
    </Main>
  );
}
