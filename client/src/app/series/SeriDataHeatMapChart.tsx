import { useEffect, useLayoutEffect, useRef, useState } from "react";
import * as am5 from "@amcharts/amcharts5";
import * as am5xy from "@amcharts/amcharts5/xy";
import {
  Box,
  Chip,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  Typography,
} from "@mui/material";
import { GridOnRounded } from "@mui/icons-material";
import { ISeriDataExposed, ISeriExposedDetail } from "../../api/data";
import useSeriHeatMapData, {
  EHeatMapDuration,
  EHeatMapOperation,
  THeatMapDataProp,
} from "./useSeriHeatMapData";
import { useTranslation } from "react-i18next";

interface IProps {
  series: ISeriExposedDetail[];
  dataMap: Record<string, ISeriDataExposed[]>;
  duration: EHeatMapDuration;
  operation: EHeatMapOperation;
  prop: THeatMapDataProp;
  onConfigChanged: (
    prop: THeatMapDataProp,
    duration: EHeatMapDuration,
    operation: EHeatMapOperation
  ) => void;
}

export default function SeriDataHeapMapChart({
  dataMap,
  series,
  duration,
  onConfigChanged,
  operation,
  prop,
}: IProps) {
  const { t } = useTranslation();

  const chartContainerRef = useRef<HTMLDivElement | null>(null);
  const seriesRef = useRef<am5xy.ColumnSeries | null>(null);
  const xAxisRef = useRef<am5xy.CategoryAxis<am5xy.AxisRenderer> | null>(null);
  const yAxisRef = useRef<am5xy.CategoryAxis<am5xy.AxisRenderer> | null>(null);

  const [ready, setReady] = useState<boolean>(false);
  const [inView, setInView] = useState<boolean>(true);
  const [pageVisible, setPageVisible] = useState<boolean>(
    typeof document !== "undefined" ? !document.hidden : true
  );
  const isActive = inView && pageVisible;

  const { data, xCates, yCates } = useSeriHeatMapData(
    series,
    dataMap,
    duration,
    operation,
    prop
  );

  const latestRef = useRef({ data, xCates, yCates });
  const dirtyRef = useRef<boolean>(true);

  useEffect(() => {
    latestRef.current = { data, xCates, yCates };
    dirtyRef.current = true;
  }, [data, xCates, yCates]);

  // Auto-pause chart updates when scrolled out of view or tab is hidden
  useEffect(() => {
    const onVisibilityChange = () => setPageVisible(!document.hidden);
    document.addEventListener("visibilitychange", onVisibilityChange);

    const el = chartContainerRef.current;
    let observer: IntersectionObserver | null = null;
    if (el && typeof IntersectionObserver !== "undefined") {
      observer = new IntersectionObserver(
        (entries) => {
          setInView(entries.some((entry) => entry.isIntersecting));
        },
        { rootMargin: "100px" }
      );
      observer.observe(el);
    }

    return () => {
      document.removeEventListener("visibilitychange", onVisibilityChange);
      observer?.disconnect();
    };
  }, []);

  useLayoutEffect(() => {
    const el = chartContainerRef.current;
    if (!el) return;

    // Initialize amCharts without animation theme for instant, lightweight rendering
    const root = am5.Root.new(el);
    root.container.set("layout", root.verticalLayout);

    const chart = root.container.children.push(
      am5xy.XYChart.new(root, {
        panX: false,
        panY: false,
        wheelX: "none",
        wheelY: "none",
        paddingLeft: 0,
        paddingBottom: 28,
        layout: root.verticalLayout,
      })
    );

    const scrollbar = am5xy.XYChartScrollbar.new(root, {
      orientation: "horizontal",
      height: 44,
    });
    chart.set("scrollbarX", scrollbar);

    const yRenderer = am5xy.AxisRendererY.new(root, {
      visible: false,
      minGridDistance: 20,
      inversed: true,
      minorGridEnabled: true,
    });
    yRenderer.grid.template.set("visible", false);

    const yAxis = chart.yAxes.push(
      am5xy.CategoryAxis.new(root, {
        maxDeviation: 0,
        renderer: yRenderer,
        categoryField: "yCate",
      })
    );
    yAxisRef.current = yAxis;

    const xRenderer = am5xy.AxisRendererX.new(root, {
      visible: false,
      minGridDistance: 90,
      opposite: true,
      minorGridEnabled: true,
    });
    xRenderer.grid.template.set("visible", false);

    const xAxis = chart.xAxes.push(
      am5xy.CategoryAxis.new(root, {
        renderer: xRenderer,
        categoryField: "xCate",
        tooltip: am5.Tooltip.new(root, {}),
      })
    );
    xAxisRef.current = xAxis;

    const heatSeries = chart.series.push(
      am5xy.ColumnSeries.new(root, {
        calculateAggregates: true,
        stroke: am5.color(0xffffff),
        clustered: false,
        xAxis: xAxis,
        yAxis: yAxis,
        categoryXField: "xCate",
        categoryYField: "yCate",
        valueField: "value",
        tooltip: am5.Tooltip.new(root, {
          labelText: "{tooltip}",
        }),
      })
    );
    seriesRef.current = heatSeries;

    heatSeries.columns.template.setAll({
      tooltipText: "{value}",
      strokeOpacity: 1,
      strokeWidth: 2,
      cornerRadiusTL: 3,
      cornerRadiusTR: 3,
      cornerRadiusBL: 3,
      cornerRadiusBR: 3,
      width: am5.percent(100),
      height: am5.percent(100),
    });

    const heatLegend = chart.bottomAxesContainer.children.push(
      am5.HeatLegend.new(root, {
        orientation: "horizontal",
        endColor: am5.color(0xfde047),
        startColor: am5.color(0xef4444),
      })
    );

    heatSeries.columns.template.events.on("pointerover", (event) => {
      const di = event.target.dataItem as any;
      if (di) {
        heatLegend.showValue(di.get("value", 0));
      }
    });

    heatSeries.events.on("datavalidated", () => {
      const high = heatSeries.getPrivate("valueHigh");
      const low = heatSeries.getPrivate("valueLow");
      if (high != null && low != null) {
        heatLegend.set("startValue", high);
        heatLegend.set("endValue", low);
      }
    });

    heatSeries.set("heatRules", [
      {
        target: heatSeries.columns.template,
        min: am5.color(0xfde047),
        max: am5.color(0xef4444),
        dataField: "value",
        key: "fill",
      },
    ]);

    setReady(true);

    return () => {
      setReady(false);
      seriesRef.current = null;
      xAxisRef.current = null;
      yAxisRef.current = null;
      root.dispose();
    };
  }, []);

  // Flush chart data only when actively visible and dirty
  useEffect(() => {
    if (!ready || !isActive || !dirtyRef.current) return;
    const { data: d, xCates: xc, yCates: yc } = latestRef.current;
    xAxisRef.current?.data.setAll(xc.map((i) => ({ xCate: i })));
    yAxisRef.current?.data.setAll(yc.map((i) => ({ yCate: i })));
    seriesRef.current?.data.setAll(d);
    dirtyRef.current = false;
  }, [ready, isActive, data, xCates, yCates]);

  const hasData = series.length > 0 && data.length > 0;

  return (
    <Box>
      <Stack
        direction={["column", "column", "row"]}
        alignItems={["stretch", "stretch", "center"]}
        justifyContent="space-between"
        gap={1.5}
        sx={{ mb: 1.75 }}
      >
        <Stack direction="row" alignItems="center" gap={1} sx={{ flexWrap: "wrap" }}>
          <Chip
            label={`${xCates.length} khung giờ`}
            size="small"
            sx={{
              height: 24,
              fontWeight: 600,
              backgroundColor: "#e0f2fe",
              color: "#0369a1",
            }}
          />
          <Chip
            label={`${data.length} ô dữ liệu`}
            size="small"
            sx={{
              height: 24,
              fontWeight: 600,
              backgroundColor: "#f1f5f9",
              color: "#334155",
            }}
          />
          <Stack direction="row" alignItems="center" gap={0.75} sx={{ ml: [0, 0, 0.5] }}>
            <Typography variant="caption" color="#64748b" fontWeight={600}>
              Thấp
            </Typography>
            <Box
              sx={{
                width: 64,
                height: 8,
                borderRadius: 4,
                background: "linear-gradient(90deg, #fde047 0%, #ef4444 100%)",
              }}
            />
            <Typography variant="caption" color="#64748b" fontWeight={600}>
              Cao
            </Typography>
          </Stack>
        </Stack>

        <Box
          sx={{
            display: "grid",
            gridTemplateColumns: ["1fr", "repeat(3, minmax(0, 1fr))", "repeat(3, 155px)"],
            gap: 1.25,
          }}
        >
          <FormControl size="small" fullWidth>
            <InputLabel id="seri-heatmap-prop-select">
              {t("page.seri-data-heatmap-viewer.heatmap-component.prop")}
            </InputLabel>
            <Select
              labelId="seri-heatmap-prop-select"
              label={t("page.seri-data-heatmap-viewer.heatmap-component.prop")}
              value={prop}
              onChange={(e) =>
                onConfigChanged(e.target.value as THeatMapDataProp, duration, operation)
              }
            >
              <MenuItem value={"draDoseRate"}>
                {t("common.constant.seri-data-prop.draDoseRate")}
              </MenuItem>
              <MenuItem value={"draDose"}>
                {t("common.constant.seri-data-prop.draDose")}
              </MenuItem>
              <MenuItem value={"neutron"}>
                {t("common.constant.seri-data-prop.neutron")}
              </MenuItem>
              <MenuItem value={"actAlpha"}>
                {t("common.constant.seri-data-prop.actAlpha")}
              </MenuItem>
              <MenuItem value={"actBeta"}>
                {t("common.constant.seri-data-prop.actBeta")}
              </MenuItem>
              <MenuItem value={"actGamma"}>
                {t("common.constant.seri-data-prop.actGamma")}
              </MenuItem>
            </Select>
          </FormControl>

          <FormControl size="small" fullWidth>
            <InputLabel id="seri-heatmap-duration-select">
              {t("page.seri-data-heatmap-viewer.heatmap-component.duration")}
            </InputLabel>
            <Select
              labelId="seri-heatmap-duration-select"
              label={t(
                "page.seri-data-heatmap-viewer.heatmap-component.duration"
              )}
              value={duration}
              onChange={(e) =>
                onConfigChanged(prop, e.target.value as EHeatMapDuration, operation)
              }
            >
              <MenuItem value={EHeatMapDuration.ONE_MINUTE}>
                {t("common.constant.duration.1m")}
              </MenuItem>
              <MenuItem value={EHeatMapDuration.FIVE_MINUTES}>
                {t("common.constant.duration.5m")}
              </MenuItem>
              <MenuItem value={EHeatMapDuration.TEN_MINUTES}>
                {t("common.constant.duration.10m")}
              </MenuItem>
              <MenuItem value={EHeatMapDuration.THIRTY_MINUTES}>
                {t("common.constant.duration.30m")}
              </MenuItem>
              <MenuItem value={EHeatMapDuration.ONE_HOUR}>
                {t("common.constant.duration.1h")}
              </MenuItem>
              <MenuItem value={EHeatMapDuration.TWO_HOURS}>
                {t("common.constant.duration.2h")}
              </MenuItem>
              <MenuItem value={EHeatMapDuration.TWELVE_HOURS}>
                {t("common.constant.duration.12h")}
              </MenuItem>
              <MenuItem value={EHeatMapDuration.ONE_DAY}>
                {t("common.constant.duration.1d")}
              </MenuItem>
            </Select>
          </FormControl>

          <FormControl size="small" fullWidth>
            <InputLabel id="seri-heatmap-operation-select">
              {t("page.seri-data-heatmap-viewer.heatmap-component.operation")}
            </InputLabel>
            <Select
              labelId="seri-heatmap-operation-select"
              label={t(
                "page.seri-data-heatmap-viewer.heatmap-component.operation"
              )}
              value={operation}
              onChange={(e) =>
                onConfigChanged(prop, duration, e.target.value as EHeatMapOperation)
              }
            >
              <MenuItem value={EHeatMapOperation.SUM}>
                {t("common.constant.heatmap-operation.sum")}
              </MenuItem>
              <MenuItem value={EHeatMapOperation.AVERAGE}>
                {t("common.constant.heatmap-operation.average")}
              </MenuItem>
              <MenuItem value={EHeatMapOperation.MIN}>
                {t("common.constant.heatmap-operation.min")}
              </MenuItem>
              <MenuItem value={EHeatMapOperation.MAX}>
                {t("common.constant.heatmap-operation.max")}
              </MenuItem>
            </Select>
          </FormControl>
        </Box>
      </Stack>

      <Box
        sx={{
          position: "relative",
          width: "100%",
          height: [360, 440, 520],
          borderRadius: "10px",
          border: "1px solid #f1f5f9",
          backgroundColor: "#ffffff",
          overflow: "hidden",
        }}
      >
        <div
          ref={chartContainerRef}
          style={{
            width: "100%",
            height: "100%",
            visibility: hasData ? "visible" : "hidden",
          }}
        />
        {!hasData && (
          <Stack
            alignItems="center"
            justifyContent="center"
            gap={1}
            sx={{
              position: "absolute",
              inset: 0,
              px: 2,
              textAlign: "center",
              backgroundColor: "#fafbfc",
            }}
          >
            <GridOnRounded sx={{ fontSize: 38, color: "#94a3b8" }} />
            <Typography variant="subtitle2" fontWeight={700} color="#334155">
              Chưa có dữ liệu để hiển thị biểu đồ nhiệt
            </Typography>
            <Typography variant="body2" color="#64748b" sx={{ maxWidth: 380 }}>
              {series.length === 0
                ? "Hãy chọn ít nhất một thiết bị ở thanh tìm kiếm phía trên."
                : "Khoảng thời gian đang chọn chưa có bản ghi nào. Hãy thử chọn 7 ngày, 30 ngày hoặc Tất cả."}
            </Typography>
          </Stack>
        )}
      </Box>
    </Box>
  );
}
