import {
  Box,
  Button,
  Chip,
  CircularProgress,
  IconButton,
  Paper,
  Stack,
  Tooltip,
  Typography,
} from "@mui/material";
import Main from "../common/Main";
import SeriSearch from "../common/SeriSearch";
import { lazy, Suspense, useEffect, useMemo, useRef, useState } from "react";
import { ISeriDataExposed, ISeriExposedDetail } from "../../api/data";
import { EErrorCode, fetcher, IRequestError } from "../../api";
import { format } from "date-fns";
import { EDateFormat, EUserRole } from "../../data";
import { GridRowSelectionModel } from "@mui/x-data-grid";
import { toast } from "react-toastify";
import { useTranslation } from "react-i18next";
import {
  AccessTimeRounded,
  DatasetOutlined,
  DeleteOutlineRounded,
  ExpandLess,
  GridOnRounded,
  ShowChartOutlined,
} from "@mui/icons-material";
import useDynamicScroll from "../common/useDynamicScroll";
import SeriDurationPicker, { ISeriDurationPicked } from "./SeriDurationPicker";
import SeriTable from "../manage/manage-seri/SeriTable";
import { useLocation } from "react-router";
import {
  ENavigationPage,
  ISeriDataHeatmapParams,
  toSeriDataHeatmapParams,
} from "../navigate/validate";
import {
  EHeatMapDuration,
  EHeatMapOperation,
  THeatMapDataProp,
} from "./useSeriHeatMapData";
import SharePageButton from "../common/SharePageButton";
import SeriDataHeatMapViewerUtils from "./SeriDataHeatMapViewerUtils";
import { useAuthContext } from "../../contexts/useAuthContext";

const SeriDataHeatMapChart = lazy(() => import("./SeriDataHeatMapChart"));

const AUTO_SELECT_MAX_SERIES = 6;
const DAY_MS = 24 * 60 * 60 * 1000;

const DURATION_KEY_MAP: Record<EHeatMapDuration, string> = {
  [EHeatMapDuration.ONE_MINUTE]: "common.constant.duration.1m",
  [EHeatMapDuration.FIVE_MINUTES]: "common.constant.duration.5m",
  [EHeatMapDuration.TEN_MINUTES]: "common.constant.duration.10m",
  [EHeatMapDuration.THIRTY_MINUTES]: "common.constant.duration.30m",
  [EHeatMapDuration.ONE_HOUR]: "common.constant.duration.1h",
  [EHeatMapDuration.TWO_HOURS]: "common.constant.duration.2h",
  [EHeatMapDuration.TWELVE_HOURS]: "common.constant.duration.12h",
  [EHeatMapDuration.ONE_DAY]: "common.constant.duration.1d",
};

const OPERATION_KEY_MAP: Record<EHeatMapOperation, string> = {
  [EHeatMapOperation.SUM]: "common.constant.heatmap-operation.sum",
  [EHeatMapOperation.AVERAGE]: "common.constant.heatmap-operation.average",
  [EHeatMapOperation.MIN]: "common.constant.heatmap-operation.min",
  [EHeatMapOperation.MAX]: "common.constant.heatmap-operation.max",
};

export default function SeriDataHeatMapViewer() {
  const { t } = useTranslation();
  const { user } = useAuthContext();

  const [series, setSeries] = useState<ISeriExposedDetail[]>([]);
  const [selectedDuration, setSelectedDuration] = useState<ISeriDurationPicked>(
    {
      from: Date.now() - DAY_MS,
      to: null,
    }
  );
  const [selectedSeri, setSelectedSeri] = useState<string | null>(null);
  const [dataMap, setDataMap] = useState<Record<string, ISeriDataExposed[]>>(
    {}
  );
  const dataMapRef = useRef<Record<string, ISeriDataExposed[]>>({});
  useEffect(() => {
    dataMapRef.current = dataMap;
  }, [dataMap]);

  const [loading, setLoading] = useState<boolean>(false);
  const [showChart, setShowChart] = useState<boolean>(false);

  const [duration, setDuration] = useState<EHeatMapDuration>(
    EHeatMapDuration.FIVE_MINUTES
  );
  const [operation, setOperation] = useState<EHeatMapOperation>(
    EHeatMapOperation.SUM
  );
  const [prop, setProp] = useState<THeatMapDataProp>("actAlpha");

  const scrollTo = useDynamicScroll();

  const openAndScrollToChart = () => {
    setShowChart(true);
    setTimeout(() => scrollTo("#seri-chart"), 60);
  };

  const onConfigChanged = (
    _prop: THeatMapDataProp,
    _duration: EHeatMapDuration,
    _operation: EHeatMapOperation
  ) => {
    if (prop !== _prop) setProp(_prop);
    if (_duration !== duration) setDuration(_duration);
    if (_operation !== operation) setOperation(_operation);
  };

  const fetchSeriData = async (
    seri: string,
    targetDuration: ISeriDurationPicked,
    force?: boolean
  ) => {
    try {
      if (force || dataMapRef.current[seri] == null) {
        const data = await fetcher.getSeriDataList(seri, {
          seri,
          skip: 0,
          limit: Number.MAX_SAFE_INTEGER,
          from: targetDuration.from ?? undefined,
          to: targetDuration.to ?? undefined,
        });
        setDataMap((map) => ({
          ...map,
          [seri]: data,
        }));
        return data;
      }
      return dataMapRef.current[seri];
    } catch (error) {
      const resError = error as IRequestError;
      switch (resError.code) {
        case EErrorCode.NO_PERMISSION: {
          toast.error(t("error.request.no-seri-access", { seri }), {
            toastId: `no-seri-access-${seri}`,
            autoClose: false,
            position: "top-right",
          });
          break;
        }
      }
      return null;
    }
  };

  const fetchSeriesData = async (
    targetSeries: ISeriExposedDetail[],
    targetDuration: ISeriDurationPicked,
    force?: boolean
  ) => {
    if (targetSeries.length === 0) return;
    setLoading(true);
    try {
      const noPermissionSeriValues: string[] = [];
      await Promise.all(
        targetSeries.map(async (s) => {
          const data = await fetchSeriData(s.value, targetDuration, force);
          if (data == null) {
            noPermissionSeriValues.push(s.value);
          }
        })
      );

      if (noPermissionSeriValues.length > 0) {
        setSeries((prev) =>
          prev.filter((s) => !noPermissionSeriValues.includes(s.value))
        );
      }
    } finally {
      setLoading(false);
    }
  };

  const onSeriSearched = async (value: ISeriExposedDetail | null) => {
    if (value != null && series.find((s) => s.value === value.value) == null) {
      setSeries((prev) => [...prev, value]);
      fetchSeriesData([value], selectedDuration, true);
    }
  };

  const onSelectedDurationChanged = async (value: ISeriDurationPicked) => {
    const newDuration: ISeriDurationPicked = {
      from: value.from,
      to: value.to,
    };
    setSelectedDuration(newDuration);
    if (series.length > 0) {
      fetchSeriesData(series, newDuration, true);
    }
  };

  const onSelectedSeriChanged = (rows: GridRowSelectionModel) => {
    if (rows.length > 0) {
      setSelectedSeri(String(rows[0]));
    } else {
      setSelectedSeri(null);
    }
  };

  const removeSeri = () => {
    if (selectedSeri == null) return;
    setSeries((prev) => prev.filter((s) => s._id !== selectedSeri));
    setSelectedSeri(null);
  };

  /**
   * Restore shared URL state or auto-load the most active permitted devices
   */
  const location = useLocation();
  useEffect(() => {
    const state = location.state as ISeriDataHeatmapParams | undefined;
    if (state && state.trusted) {
      const stateDuration = state.duration;
      const newSelectedDuration: ISeriDurationPicked = {
        from: stateDuration?.from ?? Date.now() - DAY_MS,
        to: stateDuration?.to ?? null,
      };
      setSelectedDuration(newSelectedDuration);
      if (state.operation) setOperation(state.operation);
      if (state.prop) setProp(state.prop);
      if (state.hDuration) setDuration(state.hDuration);

      if (state.series) {
        fetcher.searchSeri("").then((allSeries) => {
          const stateSeriValueSet = new Set(state.series.map((s) => s.value));
          const fetchedSeries = allSeries.filter((s) =>
            stateSeriValueSet.has(s.value)
          );
          setSeries(fetchedSeries);
          fetchSeriesData(fetchedSeries, newSelectedDuration, true);
        });
      }
      return;
    }

    if (user == null) return;
    let cancelled = false;
    (async () => {
      try {
        setLoading(true);
        const [rawSeriesList, latestList] = await Promise.all([
          user.role === EUserRole.ADMIN || user.allowAllSeries
            ? fetcher.searchSeri()
            : fetcher.getUserSeries(user._id),
          fetcher.getLatestSeriDataList().catch(() => [] as ISeriDataExposed[]),
        ]);
        const seriesList: ISeriExposedDetail[] = rawSeriesList.map((s) => ({
          ...s,
          createdBy: (s as Partial<ISeriExposedDetail>).createdBy ?? null,
          updatedBy: (s as Partial<ISeriExposedDetail>).updatedBy ?? null,
        }));
        if (cancelled || seriesList.length === 0) {
          setLoading(false);
          return;
        }

        const latestTimeBySeriId: Record<string, number> = {};
        let newestMs = 0;
        for (const d of latestList) {
          const ms = new Date(d.time).getTime();
          if (!Number.isNaN(ms)) {
            if (ms > (latestTimeBySeriId[d.seri] ?? 0)) {
              latestTimeBySeriId[d.seri] = ms;
            }
            if (ms > newestMs) {
              newestMs = ms;
            }
          }
        }

        const sortedSeries = [...seriesList].sort(
          (a, b) =>
            (latestTimeBySeriId[b._id] ?? -1) -
            (latestTimeBySeriId[a._id] ?? -1)
        );
        const initialSeries = sortedSeries.slice(0, AUTO_SELECT_MAX_SERIES);

        let initialDuration: ISeriDurationPicked = {
          from: Date.now() - DAY_MS,
          to: null,
        };
        if (newestMs > 0 && Date.now() - newestMs > DAY_MS) {
          initialDuration = {
            from: newestMs - 7 * DAY_MS,
            to: newestMs,
          };
          setDuration(EHeatMapDuration.ONE_HOUR);
          toast.info(
            "Chưa có dữ liệu 24h gần nhất — đang hiển thị 7 ngày gần mốc dữ liệu mới nhất.",
            {
              toastId: "seri-trend-latest-fallback",
              autoClose: 4000,
              position: "bottom-right",
            }
          );
        }

        if (cancelled) return;
        setSeries(initialSeries);
        setSelectedDuration(initialDuration);
        await fetchSeriesData(initialSeries, initialDuration, true);
      } catch (error) {
        console.log(error);
        setLoading(false);
      }
    })();

    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [user?._id]);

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

  const totalRecords = useMemo(() => {
    let total = 0;
    for (const s of series) {
      total += dataMap[s.value]?.length ?? 0;
    }
    return total;
  }, [series, dataMap]);

  const activeDevicesWithData = useMemo(() => {
    let count = 0;
    for (const s of series) {
      if ((dataMap[s.value]?.length ?? 0) > 0) count++;
    }
    return count;
  }, [series, dataMap]);

  const metricLabel = t(`common.constant.seri-data-prop.${prop}`);
  const intervalLabel = t(DURATION_KEY_MAP[duration]);
  const operationLabel = t(OPERATION_KEY_MAP[operation]);

  return (
    <Main
      sx={{
        backgroundColor: "#f4f6f8",
        px: [1, 1.5, 2],
        pt: 0,
        pb: [1.5, 2, 2],
        display: "flex",
        flexDirection: "column",
        gap: 1.5,
      }}
    >
      {/* Balanced sticky Toolbar Card (opaque backing prevents peeking on scroll) */}
      <Box
        sx={{
          position: "sticky",
          top: 0,
          zIndex: 100,
          flexShrink: 0,
          backgroundColor: "#f4f6f8",
          pt: [1, 1.5, 1.5],
          pb: 0.25,
          mx: [-1, -1.5, -2],
          px: [1, 1.5, 2],
        }}
      >
        <Paper
          elevation={0}
          component="section"
          sx={{
            borderRadius: "12px",
            border: "1px solid #e2e8f0",
            backgroundColor: "#ffffff",
            boxShadow: "0 2px 10px rgba(15, 23, 42, 0.05)",
            px: [1.25, 1.5, 2],
            py: 1,
            display: "grid",
            gridTemplateColumns: ["1fr auto", "1fr auto", "1fr auto 1fr"],
            alignItems: "center",
            gap: [1, 1.25, 2],
          }}
        >
        {/* Left: Add device search + Time Picker (desktop) */}
        <Stack
          direction="row"
          alignItems="center"
          gap={1}
          sx={{ minWidth: 0, gridColumn: ["1 / 2", "1 / 2", "1 / 2"] }}
        >
          <Box sx={{ flex: [1, 1, "0 0 240px"], minWidth: 0 }}>
            <SeriSearch onChange={onSeriSearched} />
          </Box>
          <Box sx={{ display: ["none", "none", "flex"], flexShrink: 0 }}>
            <SeriDurationPicker
              duration={selectedDuration}
              onChanged={onSelectedDurationChanged}
              color="warning"
            />
          </Box>
        </Stack>

        {/* Right: Action buttons (desktop) / Utils menu (mobile) */}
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
          <SharePageButton
            target={ENavigationPage.SERI_DATA_HEATMAP}
            params={toSeriDataHeatmapParams(
              series,
              selectedDuration,
              prop,
              duration,
              operation
            )}
            color="success"
            sx={{
              display: ["none", "none", "inline-flex"],
              border: "1px solid #e2e8f0",
              borderRadius: "8px",
              p: 0.75,
            }}
          />
          <SeriDataHeatMapViewerUtils
            onGoToChart={openAndScrollToChart}
            sharePageProps={{
              series,
              selectedDuration,
              prop,
              duration,
              operation,
            }}
            color="secondary"
            sx={{
              display: ["inline-flex", "inline-flex", "none"],
            }}
          />
        </Stack>

        {/* Center: Comparison badge + Duration */}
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
              label={`So sánh ${series.length} thiết bị`}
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
      </Box>

      {/* Compact KPI Summary Strip */}
      <Box
        sx={{
          flexShrink: 0,
          display: "grid",
          gridTemplateColumns: [
            "repeat(2, minmax(0, 1fr))",
            "repeat(2, minmax(0, 1fr))",
            "repeat(4, minmax(0, 1fr))",
          ],
          gap: [1, 1.25, 1.5],
        }}
      >
        {[
          {
            label: "Thiết bị có dữ liệu",
            value: `${activeDevicesWithData} / ${series.length} thiết bị`,
            color: "#0284c7",
          },
          {
            label: "Tổng bản ghi",
            value: `${totalRecords.toLocaleString("vi-VN")} mẫu`,
            color: "#7c3aed",
          },
          {
            label: "Chỉ số / Khung giờ",
            value: `${metricLabel} • ${intervalLabel}`,
            color: "#0f766e",
          },
          {
            label: "Phép tổng hợp",
            value: operationLabel,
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
      </Box>

      {/* Devices Table Card */}
      <Paper
        id={"seri-table"}
        elevation={0}
        sx={{
          flexShrink: 0,
          borderRadius: "12px",
          border: "1px solid #e2e8f0",
          backgroundColor: "#ffffff",
          overflow: "hidden",
          height: ["320px", "340px", "375px"],
          width: "100%",
          minWidth: 0,
        }}
      >
        <SeriTable
          title="Thiết bị đang so sánh"
          series={series}
          loading={loading}
          hideColumns={["createdByName", "updatedByName"]}
          rowSelectionModel={selectedSeri ? [selectedSeri] : []}
          onRowSelectionModelChange={onSelectedSeriChanged}
          headerExtra={
            selectedSeri ? (
              <Button
                size="small"
                color="error"
                variant="outlined"
                startIcon={<DeleteOutlineRounded fontSize="small" />}
                onClick={removeSeri}
                sx={{
                  textTransform: "none",
                  fontWeight: 600,
                  borderRadius: "8px",
                  py: 0.25,
                  px: 1.25,
                  whiteSpace: "nowrap",
                }}
              >
                Bỏ khỏi danh sách
              </Button>
            ) : undefined
          }
        />
      </Paper>

      {/* Modern Heatmap Card (lazy-loaded + auto-pausing) */}
      <Paper
        id={"seri-chart"}
        elevation={0}
        sx={{
          flexShrink: 0,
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
              <GridOnRounded />
            </Box>
            <Box sx={{ minWidth: 0 }}>
              <Typography variant="subtitle1" fontWeight={700} color="#0f172a">
                Biểu đồ nhiệt xu hướng bức xạ
              </Typography>
              <Typography
                variant="body2"
                color="#64748b"
                noWrap
                sx={{ fontSize: "0.8rem" }}
              >
                {metricLabel} • Khung {intervalLabel} • {operationLabel} • {series.length} thiết bị
              </Typography>
            </Box>
          </Stack>
          <Button
            variant={showChart ? "outlined" : "contained"}
            color="primary"
            startIcon={showChart ? <ExpandLess /> : <GridOnRounded />}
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
              transition: "none",
              color: showChart ? "primary.main" : "#ffffff",
              "&:hover": { boxShadow: "none" },
            }}
          >
            {showChart ? "Ẩn biểu đồ nhiệt" : "Xem biểu đồ nhiệt"}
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
                    Đang tải biểu đồ nhiệt...
                  </Typography>
                </Stack>
              }
            >
              <SeriDataHeatMapChart
                series={series}
                dataMap={dataMap}
                duration={duration}
                operation={operation}
                prop={prop}
                onConfigChanged={onConfigChanged}
              />
            </Suspense>
          </Box>
        )}
      </Paper>
    </Main>
  );
}
