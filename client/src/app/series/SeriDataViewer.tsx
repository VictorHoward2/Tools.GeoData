import { Box, Button, CircularProgress, IconButton, Stack, Tooltip, Typography } from "@mui/material";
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
import { DatasetOutlined, ExpandLess, ShowChartOutlined } from "@mui/icons-material";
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

  return (
    <Main>
      {/* Header */}
      <Stack
        direction={"row"}
        component="section"
        boxShadow={1}
        sx={{
          minHeight: "55px",
          flexWrap: ["wrap", "wrap", "nowrap"],
          alignItems: "center",
          position: "sticky",
          top: 0,
          zIndex: 100,
          backgroundColor: "white",
          boxShadow: 1,
          px: [1, 1, 1],
          py: [0.75, 0.75, 0.75],
        }}
        gap={[1, 1, 2]}
      >
        <Box sx={{ width: ["auto", "220px", "250px"], flex: ["1 1 150px", "0 0 auto", "0 0 auto"], minWidth: 0 }}>
          <SeriSearch onChange={onSelectedSeriChanged} />
        </Box>
        <Stack direction={"column"} sx={{ justifyContent: "center", flexShrink: 0 }}>
          <SeriDurationPicker
            duration={selectedDuration}
            onChanged={onSelectedDurationChanged}
            color="warning"
          />
        </Stack>
        <Stack
          direction={"column"}
          sx={{
            flex: ["1 1 100px", "1 1 auto", 1],
            minWidth: 0,
            alignItems: ["flex-start", "center", "center"],
            justifyItems: "center",
            justifyContent: "center",
          }}
        >
          <Typography
            variant="h5"
            fontWeight="bold"
            color="primary"
            gutterBottom
            margin={0}
            padding={0}
            sx={{
              fontSize: [
                selectedSeri ? "1.1em" : "0.95em",
                selectedSeri ? "1.3em" : "1em",
                selectedSeri ? "1.5em" : "1.1em",
              ],
              whiteSpace: "nowrap",
              overflow: "hidden",
              textOverflow: "ellipsis",
              maxWidth: "100%",
            }}
          >
            {selectedSeri
              ? selectedSeri.value
              : t("page.seri-data-viewer.main.select-seri")}
          </Typography>

          <Typography
            fontWeight="bold"
            color={"#333333"}
            sx={{ display: ["none", "none", "block"] }}
          >
            {durationText}
          </Typography>
        </Stack>
        <Stack
          direction={"row"}
          sx={{ ml: "auto", alignItems: "center" }}
          gap={0.5}
        >
          <Tooltip
            title={t("page.seri-data-viewer.main.move-to-table")}
            sx={{
              display: ["none", "none", "block", "block"],
            }}
          >
            <IconButton
              color="secondary"
              onClick={() => scrollTo("#seri-table")}
            >
              <DatasetOutlined />
            </IconButton>
          </Tooltip>
          <Tooltip
            title={t("page.seri-data-viewer.main.move-to-line-chart")}
            sx={{
              display: ["none", "none", "block", "block"],
            }}
          >
            <IconButton color="primary" onClick={openAndScrollToChart}>
              <ShowChartOutlined />
            </IconButton>
          </Tooltip>
          <DownloadSeriDataButton
            seriValue={selectedSeri?.value}
            color="info"
            disabled={selectedSeri == null || !hasPermission}
            sx={{
              display: ["none", "none", "block", "block"],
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
              display: ["none", "none", "block", "block"],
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
              display: ["block", "block", "none", "none"],
            }}
          />
        </Stack>
      </Stack>
      {/* Content */}
      <Stack
        direction={"row"}
        gap={1}
        sx={{
          height: ["unset", "unset", "500px"],
          display: ["flex", "flex", "flex"],
          flexDirection: ["column", "column", "row"],
        }}
        id={"seri-table"}
      >
        <Box
          boxShadow={1}
          sx={{
            position: "relative",
            height: ["500px", "500px", "unset"],
            width: ["100%", "100%", "60%"],
            maxWidth: ["unset", "unset", "800px"],
          }}
        >
          <SeriDataTable
            data={tableSeriData}
            onRowSelectionModelChange={onSelectedDataChange}
            loading={loading}
          />
        </Box>
        <Box
          boxShadow={1}
          sx={{
            width: ["unset", "unset", "600px"],
            height: ["500px", "500px", "unset"],
            flex: 1,
          }}
        >
          {/* <SeriDataMap
            ref={mapRef}
            seri={selectedSeri}
            latestData={tableSeriData[0] ?? null}
          /> */}
          <SeriDataMapBoxMap
            ref={mapRef}
            seri={selectedSeri}
            latestData={tableSeriData[0] ?? null}
          />
        </Box>
      </Stack>
      <Stack id={"seri-chart"} sx={{ mt: 1, px: [1, 0], pb: 2 }} gap={1}>
        <Stack direction="row" alignItems="center" justifyContent="space-between">
          <Typography variant="subtitle1" fontWeight="bold" color="text.primary">
            Biểu đồ dữ liệu (actAlpha, actBeta, actGamma, ...)
          </Typography>
          <Button
            variant={showChart ? "outlined" : "contained"}
            color="primary"
            size="small"
            startIcon={showChart ? <ExpandLess /> : <ShowChartOutlined />}
            onClick={() => setShowChart((prev) => !prev)}
          >
            {showChart ? "Ẩn biểu đồ" : "Xem biểu đồ"}
          </Button>
        </Stack>
        {showChart && (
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
        )}
      </Stack>
    </Main>
  );
}
