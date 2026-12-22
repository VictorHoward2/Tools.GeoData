import { Box, IconButton, Stack, Tooltip, Typography } from "@mui/material";
import Main from "../common/Main";
import SeriSearch from "../common/SeriSearch";
import { useEffect, useMemo, useRef, useState } from "react";
import { ISeriDataExposed, ISeriExposedDetail } from "../../api/data";
import { EErrorCode, fetcher, IRequestError } from "../../api";
import { format } from "date-fns";
import { EDateFormat } from "../../data";
import { GridRowSelectionModel } from "@mui/x-data-grid";
import { toast } from "react-toastify";
import { useTranslation } from "react-i18next";
import {
  DatasetOutlined,
  Delete,
  ShowChartOutlined,
} from "@mui/icons-material";
import useDynamicScroll from "../common/useDynamicScroll";
import SeriDurationPicker, { ISeriDurationPicked } from "./SeriDurationPicker";
import SeriTable from "../manage/manage-seri/SeriTable";
import SeriDataHeapMapChart from "./SeriDataHeatMapChart";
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

export default function SeriDataHeatMapViewer() {
  const { t } = useTranslation();

  const [series, setSeries] = useState<ISeriExposedDetail[]>([]);
  const [selectedDuration, setSelectedDuration] = useState<ISeriDurationPicked>(
    {
      from: Date.now() - 24 * 60 * 60 * 1000,
      to: Date.now(),
    }
  );
  const [selectedSeri, setSelectedSeri] = useState<string | null>(null);
  const [dataMap, setDataMap] = useState<Record<string, ISeriDataExposed[]>>(
    {}
  );
  const dataMapRef = useRef<Record<string, ISeriDataExposed[]>>({});
  useEffect(() => {
    Object.assign(dataMapRef.current, dataMap);
  }, [dataMap]);

  const [duration, setDuration] = useState<EHeatMapDuration>(
    EHeatMapDuration.FIVE_MINUTES
  );
  const [operation, setOperation] = useState<EHeatMapOperation>(
    EHeatMapOperation.SUM
  );
  const [prop, setProp] = useState<THeatMapDataProp>("actAlpha");

  const scrollTo = useDynamicScroll();

  const onConfigChanged = (
    _prop: THeatMapDataProp,
    _duration: EHeatMapDuration,
    _operation: EHeatMapOperation
  ) => {
    if (prop !== _prop) {
      setProp(_prop);
    }
    if (_duration !== duration) {
      setDuration(_duration);
    }
    if (_operation !== operation) {
      setOperation(_operation);
    }
  };

  const fetchSeriData = async (
    seri: string,
    duration: ISeriDurationPicked,
    force?: boolean
  ) => {
    try {
      if (force || dataMapRef.current[seri] == null) {
        const data = await fetcher.getSeriDataList(seri, {
          seri: seri,
          skip: 0,
          limit: Number.MAX_SAFE_INTEGER,
          from: duration.from ?? undefined,
          to: duration.to ?? undefined,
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
          toast.error(t("error.request.no-seri-access", { seri: seri }), {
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
    series: ISeriExposedDetail[],
    duration: ISeriDurationPicked,
    force?: boolean
  ) => {
    /**
     * Handle refetch all seri data
     */
    const noPermissionSeriValues: string[] = [];
    const promises = series.map((s) => async () => {
      const data = await fetchSeriData(s.value, duration, force);
      if (data == null) {
        noPermissionSeriValues.push(s.value);
      }
      return data;
    });
    await Promise.all(promises.map((p) => p()));

    if (noPermissionSeriValues.length > 0) {
      const newSeries = series.filter(
        (s) => !noPermissionSeriValues.includes(s.value)
      );
      setSeries(newSeries);
    }
  };

  const onSeriSearched = async (value: ISeriExposedDetail | null) => {
    if (value != null && series.find((s) => s.value === value.value) == null) {
      const newSeries = [...series, value];
      setSeries(newSeries);

      fetchSeriesData([value], selectedDuration, false);
    }
  };

  const onSelectedDurationChanged = async (value: ISeriDurationPicked) => {
    const newDuration: ISeriDurationPicked = {
      from: value.from ? value.from : Date.now() - 24 * 60 * 60 * 1000,
      to: value.to,
    };
    setSelectedDuration(newDuration);
    fetchSeriesData(series, newDuration, true);
  };

  const onSelectedSeriChanged = (rows: GridRowSelectionModel) => {
    if (rows.length > 0) {
      const first = rows[0];
      setSelectedSeri(first as unknown as string);
    }
  };

  const removeSeri = () => {
    if (selectedSeri == null) return;
    const newSeries = series.filter((s) => s._id !== selectedSeri);
    setSeries(newSeries);
    setSelectedSeri(null);
  };

  /**
   * Restore state
   */
  const location = useLocation();
  useEffect(() => {
    const state = location.state as ISeriDataHeatmapParams | undefined;
    if (state && state.trusted) {
      const duration = state.duration;
      const newSelectedDuration: ISeriDurationPicked = {
        from: duration?.from ?? Date.now() - 24 * 60 * 60 * 1000,
        to: duration?.to ?? null,
      };
      setSelectedDuration(newSelectedDuration);
      if (state.series) {
        fetcher.searchSeri("").then((series) => {
          const stateSeriValueSet = new Set(state.series.map((s) => s.value));
          const fetchedSeries = series.filter((s) =>
            stateSeriValueSet.has(s.value)
          );
          setSeries(fetchedSeries);
          fetchSeriesData(fetchedSeries, newSelectedDuration);
        });
      }
      if (state?.trusted && state.operation) {
        setOperation(state.operation);
      }
      if (state?.trusted && state.prop) {
        setProp(state.prop);
      }
      if (state?.trusted && state.hDuration) {
        setDuration(state.hDuration);
      }
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const durationText = useMemo(() => {
    let text = "";
    if (selectedDuration.from != null) {
      text += format(new Date(selectedDuration.from), EDateFormat.FULL_DATE);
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
          height: ["auto", "auto", "55px"],
          minHeight: "55px",
          flexWrap: ["wrap", "wrap", "nowrap"],
          alignItems: "center",
          position: "sticky",
          top: 0,
          zIndex: 100,
          backgroundColor: "white",
          boxShadow: 1,
          px: [1, 1, 0],
          py: [0.75, 0.75, 0],
        }}
        gap={[1, 1, 2]}
      >
        <Box sx={{ width: ["auto", "220px", "250px"], flex: ["1 1 150px", "0 0 auto", "0 0 auto"], minWidth: 0 }}>
          <SeriSearch onChange={onSeriSearched} sx={{ height: "20px" }} />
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
          gap={1}
          sx={{
            flex: 1,
            alignItems: "center",
            justifyContent: "center",
          }}
        >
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
            <IconButton color="primary" onClick={() => scrollTo("#seri-chart")}>
              <ShowChartOutlined />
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
              display: ["none", "none", "block", "block"],
            }}
          />
          <SeriDataHeatMapViewerUtils
            sharePageProps={{
              series: series,
              selectedDuration: selectedDuration,
              prop: prop,
              duration: duration,
              operation: operation,
            }}
            color="secondary"
            sx={{
              display: ["block", "block", "none", "none"],
            }}
          />
        </Stack>
      </Stack>
      <Stack
        direction={"row"}
        gap={1}
        sx={{ height: "300px" }}
        id={"seri-table"}
      >
        <Box boxShadow={1} sx={{ flex: 1, width: 0, position: "relative" }}>
          <SeriTable
            series={series}
            hideColumns={["createdByName", "updatedByName"]}
            onRowSelectionModelChange={onSelectedSeriChanged}
          />
          {selectedSeri && (
            <Box
              sx={{
                position: "absolute",
                bottom: "86px",
                right: "12px",
                zIndex: 1,
                backgroundColor: "whitesmoke",
                borderRadius: "50%",
                padding: 0.5,
              }}
              boxShadow={1}
            >
              <Tooltip title="Delete">
                <IconButton color="error" onClick={removeSeri}>
                  <Delete />
                </IconButton>
              </Tooltip>
            </Box>
          )}
        </Box>
      </Stack>
      <Stack id={"seri-chart"} sx={{ mt: 1 }}>
        <SeriDataHeapMapChart
          series={series}
          dataMap={dataMap}
          duration={duration}
          operation={operation}
          prop={prop}
          onConfigChanged={onConfigChanged}
        />
      </Stack>
    </Main>
  );
}
