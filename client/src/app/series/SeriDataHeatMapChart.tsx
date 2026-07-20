import { useEffect, useLayoutEffect, useRef } from "react";
import * as am5 from "@amcharts/amcharts5";
import * as am5xy from "@amcharts/amcharts5/xy";
import am5themes_Animated from "@amcharts/amcharts5/themes/Animated";
import {
  Box,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
} from "@mui/material";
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

  const chartRef = useRef<am5xy.XYChart | null>(null);
  const seriesRef = useRef<am5xy.ColumnSeries | null>(null);
  const xAxisRef = useRef<am5xy.CategoryAxis<am5xy.AxisRenderer> | null>(null);
  const yAxisRef = useRef<am5xy.CategoryAxis<am5xy.AxisRenderer> | null>(null);

  const { data, xCates, yCates } = useSeriHeatMapData(
    series,
    dataMap,
    duration,
    operation,
    prop
  );

  useLayoutEffect(() => {
    const root = am5.Root.new("chart-container");
    root.container.set("layout", root.verticalLayout);
    root.setThemes([am5themes_Animated.new(root)]);

    const chart = root.container.children.push(
      am5xy.XYChart.new(root, {
        panX: false,
        panY: false,
        wheelX: "none",
        wheelY: "none",
        paddingLeft: 0,
        layout: root.verticalLayout,
      })
    );
    chartRef.current = chart;

    // Scroll chart
    const scrollbar = am5xy.XYChartScrollbar.new(root, {
      orientation: "horizontal",
      height: 50,
    });
    chart.set("scrollbarX", scrollbar);

    // Create axes and their renderers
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
      minGridDistance: 100,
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

    // Create series
    // https://www.amcharts.com/docs/v5/charts/xy-chart/#Adding_series
    const series = chart.series.push(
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
    seriesRef.current = series;

    series.columns.template.setAll({
      tooltipText: "{value}",
      strokeOpacity: 1,
      strokeWidth: 2,
      width: am5.percent(100),
      height: am5.percent(100),
    });

    series.columns.template.events.on("pointerover", function (event) {
      const di = event.target.dataItem as any;
      if (di) {
        heatLegend.showValue(di.get("value", 0));
      }
    });

    series.events.on("datavalidated", function () {
      heatLegend.set("startValue", series.getPrivate("valueHigh"));
      heatLegend.set("endValue", series.getPrivate("valueLow"));
    });

    // Set up heat rules
    // https://www.amcharts.com/docs/v5/concepts/settings/heat-rules/
    series.set("heatRules", [
      {
        target: series.columns.template,
        min: am5.color(0xfffb77),
        max: am5.color(0xfe131a),
        dataField: "value",
        key: "fill",
      },
    ]);

    // Add heat legend
    // https://www.amcharts.com/docs/v5/concepts/legend/heat-legend/
    const heatLegend = chart.bottomAxesContainer.children.push(
      am5.HeatLegend.new(root, {
        orientation: "horizontal",
        endColor: am5.color(0xfffb77),
        startColor: am5.color(0xfe131a),
      })
    );

    return () => {
      root.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    xAxisRef.current?.data.setAll(
      xCates.map((i) => ({
        xCate: i,
      }))
    );
    yAxisRef.current?.data.setAll(yCates.map((i) => ({ yCate: i })));
    seriesRef.current?.data.setAll(data);
  }, [data, xCates, yCates]);

  return (
    <Box>
      <Stack direction={"row"} gap={1} justifyContent={"end"}>
        <FormControl sx={{ width: "150px" }}>
          <InputLabel id="seri-heatmap-prop-select">
            {t("page.seri-data-heatmap-viewer.heatmap-component.prop")}
          </InputLabel>
          <Select
            labelId="seri-heatmap-prop-select"
            label={t("page.seri-data-heatmap-viewer.heatmap-component.prop")}
            fullWidth
            type="text"
            value={prop}
            onChange={(e) =>
              onConfigChanged(e.target.value as any, duration, operation)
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
        <FormControl sx={{ width: "150px" }}>
          <InputLabel id="seri-heatmap-duration-select">
            {t("page.seri-data-heatmap-viewer.heatmap-component.duration")}
          </InputLabel>
          <Select
            labelId="seri-heatmap-duration-select"
            label={t(
              "page.seri-data-heatmap-viewer.heatmap-component.duration"
            )}
            fullWidth
            type="text"
            value={duration}
            onChange={(e) =>
              onConfigChanged(prop, e.target.value as any, operation)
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
        <FormControl sx={{ width: "150px" }}>
          <InputLabel id="seri-heatmap-operation-select" sx={{ zIndex: 1 }}>
            {t("page.seri-data-heatmap-viewer.heatmap-component.operation")}
          </InputLabel>
          <Select
            labelId="seri-heatmap-operation-select"
            label={t(
              "page.seri-data-heatmap-viewer.heatmap-component.operation"
            )}
            fullWidth
            type="text"
            value={operation}
            onChange={(e) =>
              onConfigChanged(prop, duration, e.target.value as any)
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
      </Stack>
      <div
        id="chart-container"
        style={{ width: "100%", height: "600px" }}
      ></div>
    </Box>
  );
}
