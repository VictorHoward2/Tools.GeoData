import { Box, IconButton, Stack, Tooltip } from "@mui/material";
import Main from "../common/Main";
import SeriDataTable from "./SeriDataTable";
import SeriSearch from "../common/SeriSearch";
import { useEffect, useMemo, useRef, useState } from "react";
import {
  ISeriDataExposed,
  ISeriExposedDetail,
  ISeriExposedSimple,
} from "../../api/data";
import { EErrorCode, fetcher, IRequestError } from "../../api";
import { type ISeriDataRow } from "./SeriDataTable";
import { format } from "date-fns";
import { EDateFormat, ESocketEventServer, SOCKET_CHANNEL } from "../../data";
import SeriDataMap from "./SeriDataMap";
import { GridRowSelectionModel } from "@mui/x-data-grid";
import SeriDataLineChart from "./SeriDataLineChart";
import { useSocketContext } from "../../contexts/useSocketContext";
import { toast } from "react-toastify";
import DownloadSeriDataButton from "../common/DownloadSeriDataButton";
import { useLocation } from "react-router";
import { useTranslation } from "react-i18next";
import { DatasetOutlined, ShowChartOutlined } from "@mui/icons-material";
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

enum ETargetChartData {
  TABLE = 1,
  REALTIME = 2,
}

export default function SeriDataViewer() {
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

  const socketContext = useSocketContext();
  const { t } = useTranslation();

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

  const fetchSeriData = async (
    seri: string,
    duration: ISeriDurationPicked,
    realtime?: boolean
  ) => {
    try {
      setLoading(true);
      setTableSeriData([]);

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
          setTableSeriData(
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
            })
          );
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
            setChartSeriData(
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
              })
            );
            setHasPermission(true);
            return true;
          });
        promises.push(chartRealtimePromise);
      }

      await Promise.all(promises)
        .catch((error: any) => {
          const resError = error as IRequestError;
          switch (resError.code) {
            case EErrorCode.NO_PERMISSION: {
              toast.error(
                "You have no permission. Contact admin or select other seri.",
                {
                  autoClose: false,
                  position: "top-right",
                }
              );
              setHasPermission(false);
              break;
            }
          }
        })
        .finally(() => {
          setLoading(false);
        });
    } catch (error) {
      console.log(error);
    }
  };

  /**
   * Restore state
   */
  const location = useLocation();
  useEffect(() => {
    const state = location.state as ISeriDataViewerParams | undefined;
    if (state && state.trusted) {
      const duration = state.duration;
      const newSelectedDuration: ISeriDurationPicked = {
        from: duration?.from ?? Date.now() - 24 * 60 * 60 * 1000,
        to: duration?.to ?? null,
      };
      setSelectedDuration(newSelectedDuration);
      if (state.targetChartData) {
        setTargetChartData(state.targetChartData);
      }
      if (state.seri) {
        setSelectedSeri(state.seri as unknown as ISeriExposedSimple);
        fetchSeriData(state.seri.value, newSelectedDuration);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const onSelectedSeriChanged = (value: ISeriExposedDetail | null) => {
    if (value != null) {
      setSelectedSeri(value);
      fetchSeriData(value.value, selectedDuration);
      mapRef.current?.setCenterData(null);
    }
  };

  const onSelectedDurationChanged = (value: ISeriDurationPicked) => {
    const from = value.from ? value.from : Date.now() - 24 * 60 * 60 * 1000;
    const to = value.to;

    setSelectedDuration({
      from,
      to,
    });

    if (selectedSeri != null) {
      fetchSeriData(selectedSeri.value, {
        from,
        to,
      });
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

  return (
    <Main>
      <Stack
        direction={"row"}
        component="section"
        boxShadow={1}
        sx={{
          height: "55px",
          position: "sticky",
          top: 0,
          zIndex: 100,
          backgroundColor: "white",
          boxShadow: 1,
        }}
        gap={2}
      >
        <Box sx={{ width: "250px" }}>
          <SeriSearch
            onChange={onSelectedSeriChanged}
            sx={{ height: "20px" }}
          />
        </Box>
        <Stack direction={"column"} sx={{ justifyContent: "center" }}>
          <SeriDurationPicker
            duration={selectedDuration}
            onChanged={onSelectedDurationChanged}
            color="warning"
          />
        </Stack>
        <Stack
          direction={"column"}
          gap={1}
          sx={{ flex: 1, alignItems: "center", justifyItems: "center" }}
        >
          {/* <span>{t("page.seri-data-viewer.main.seri")}:</span> */}
          <Box>
            {selectedSeri
              ? selectedSeri.value
              : t("page.seri-data-viewer.main.select-seri")}
          </Box>
          <Box>{`${
            selectedDuration.from
              ? format(new Date(selectedDuration.from), EDateFormat.FULL_DATE)
              : t("page.seri-data-viewer.main.past")
          } ~ ${
            selectedDuration.to
              ? format(new Date(selectedDuration.to), EDateFormat.FULL_DATE)
              : t("page.seri-data-viewer.main.current")
          }`}</Box>
        </Stack>
        <Stack
          direction={"row"}
          sx={{ ml: "auto", alignItems: "center" }}
          gap={0.5}
        >
          <Tooltip title={t("page.seri-data-viewer.main.move-to-table")}>
            <IconButton
              color="secondary"
              onClick={() => scrollTo("#seri-table")}
            >
              <DatasetOutlined />
            </IconButton>
          </Tooltip>
          <Tooltip title={t("page.seri-data-viewer.main.move-to-line-chart")}>
            <IconButton color="primary" onClick={() => scrollTo("#seri-chart")}>
              <ShowChartOutlined />
            </IconButton>
          </Tooltip>
          <DownloadSeriDataButton
            seriValue={selectedSeri?.value}
            color="info"
            disabled={selectedSeri == null || !hasPermission}
          />
          <SharePageButton
            target={ENavigationPage.SERI_DATA_VIEWER}
            params={toSeriDataViewerParams(
              selectedSeri,
              selectedDuration,
              targetChartData
            )}
            color="success"
          />
        </Stack>
      </Stack>
      <Stack
        direction={"row"}
        gap={1}
        sx={{ height: "500px" }}
        id={"seri-table"}
      >
        <Box boxShadow={1} sx={{ flex: 1, width: 0, position: "relative" }}>
          <SeriDataTable
            data={tableSeriData}
            onRowSelectionModelChange={onSelectedDataChange}
            loading={loading}
          />
        </Box>
        <Box boxShadow={1} sx={{ width: "600px" }}>
          <SeriDataMap
            ref={mapRef}
            seri={selectedSeri}
            latestData={tableSeriData[0] ?? null}
          />
        </Box>
      </Stack>
      <Stack id={"seri-chart"} sx={{ mt: 1 }}>
        <SeriDataLineChart
          data={chartData}
          target={targetChartData}
          onTargetChanged={(val) => setTargetChartData(val)}
        />
      </Stack>
    </Main>
  );
}
