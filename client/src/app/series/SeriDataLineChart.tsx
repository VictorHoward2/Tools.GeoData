import {
  useCallback,
  useEffect,
  useLayoutEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import * as am5 from "@amcharts/amcharts5";
import * as am5xy from "@amcharts/amcharts5/xy";
import { SERI_DATA_CONFIG, USeriDataChartCategory } from "./chart-config";
import {
  Autocomplete,
  Box,
  Checkbox,
  Chip,
  FormControl,
  InputLabel,
  MenuItem,
  Select,
  Stack,
  TextField,
} from "@mui/material";
import CheckBoxOutlineBlankIcon from "@mui/icons-material/CheckBoxOutlineBlank";
import CheckBoxIcon from "@mui/icons-material/CheckBox";
import { ISeriDataRow } from "./SeriDataTable";
import { useTranslation } from "react-i18next";
import { useResponsiveValue } from "../common/useResponsiveValue";

interface IProps {
  data: ISeriDataRow[];
  target?: number;
  onTargetChanged?: (val: number) => void;
}

export default function SeriDataLineChart({
  data,
  target,
  onTargetChanged,
}: IProps) {
  const { t } = useTranslation();

  const [categories, setCategories] = useState<USeriDataChartCategory[]>([
    "actAlpha",
    "actBeta",
    "actGamma",
  ]);

  const chartRef = useRef<am5xy.XYChart | null>(null);
  const rootRef = useRef<am5.Root | null>(null);
  const xAxisRef = useRef<am5xy.Axis<am5xy.AxisRenderer> | null>(null);
  const yAxesRecordDict = useRef<
    Record<string, am5xy.ValueAxis<am5xy.AxisRenderer>>
  >({});
  const seriesRecordDict = useRef<Record<string, am5xy.LineSeries>>({});

  const chartContainerRef = useRef<HTMLDivElement | null>(null);
  const [ready, setReady] = useState<boolean>(false);
  const [inView, setInView] = useState<boolean>(true);
  const [pageVisible, setPageVisible] = useState<boolean>(
    typeof document !== "undefined" ? !document.hidden : true
  );
  const isActive = inView && pageVisible;

  const sortedData = useMemo(() => {
    return [...data].sort((d1, d2) => d1.date - d2.date);
  }, [data]);
  const sortedDataRef = useRef<ISeriDataRow[]>(sortedData);
  const dirtyRef = useRef<boolean>(false);

  useEffect(() => {
    sortedDataRef.current = sortedData;
    dirtyRef.current = true;
  }, [sortedData]);

  // Pause chart updates when scrolled out of view or browser tab is hidden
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

  const onYAxesCategoriesChanged = useCallback(
    (newCategories: USeriDataChartCategory[], data: ISeriDataRow[]) => {
      const chart = chartRef.current;
      const root = rootRef.current;
      const xAxis = xAxisRef.current;
      if (chart == null || root == null || xAxis == null) return;

      const yAxesDict = yAxesRecordDict.current;
      const seriesDict = seriesRecordDict.current;

      const exists = Object.keys(yAxesDict) as USeriDataChartCategory[];

      const adds: USeriDataChartCategory[] = [];
      const removes: USeriDataChartCategory[] = [];
      for (const cate of newCategories) {
        if (!exists.includes(cate)) {
          adds.push(cate);
        }
      }
      for (const cate of exists) {
        if (!newCategories.includes(cate)) {
          removes.push(cate);
        }
      }

      // For added
      for (const cate of adds) {
        // Axis
        const yAxis = chart.yAxes.push(
          am5xy.ValueAxis.new(root, {
            renderer: am5xy.AxisRendererY.new(root, {}),
            tooltip: am5.Tooltip.new(root, {}),
          })
        );
        // Axis label
        const labelConfig = SERI_DATA_CONFIG[cate].label;
        const yLabel = am5.Label.new(root, labelConfig);
        yAxis.children.unshift(yLabel);

        // Update dict
        yAxesDict[cate] = yAxis;

        const seriConfig = SERI_DATA_CONFIG[cate].seri;
        const seri = chart.series.push(
          am5xy.LineSeries.new(root, {
            ...seriConfig,
            xAxis: xAxis,
            yAxis: yAxis,
            tooltip: am5.Tooltip.new(root, {
              labelText: "{valueY}",
            }),
          })
        );

        // Add data
        seri.data.setAll(data);

        // Update dict
        seriesDict[cate] = seri;
      }

      //   For removed
      for (const cate of removes) {
        const yAxis = yAxesDict[cate];
        chart.yAxes.removeValue(yAxis);
        delete yAxesDict[cate];

        const seri = seriesDict[cate];
        chart.series.removeValue(seri);
        delete seriesDict[cate];
      }

      chart.leftAxesContainer.set("layout", root.verticalLayout);
    },
    []
  );

  // Flush latest data only when chart is actively visible
  useEffect(() => {
    if (!ready || !isActive || !dirtyRef.current) return;
    const seriesDict = seriesRecordDict.current;
    const latest = sortedDataRef.current;
    for (const seri of Object.values(seriesDict)) {
      seri.data.setAll(latest);
    }
    dirtyRef.current = false;
  }, [ready, isActive, sortedData]);

  useLayoutEffect(() => {
    const root = am5.Root.new("chart-container");
    rootRef.current = root;

    // Config root without animation theme for faster, lighter rendering
    root.container.set("layout", root.verticalLayout);

    const chart = root.container.children.push(
      am5xy.XYChart.new(root, {
        panX: true,
        panY: false,
        wheelX: "panX",
        wheelY: "zoomX",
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

    // Cursor
    const cursor = chart.set(
      "cursor",
      am5xy.XYCursor.new(root, {
        behavior: "zoomX",
      })
    );
    cursor.lineY.set("visible", true);

    /**
     * X-axis (Time axis)
     */
    const xAxis = chart.xAxes.push(
      am5xy.DateAxis.new(root, {
        baseInterval: {
          timeUnit: "second",
          count: 1,
        },
        renderer: am5xy.AxisRendererX.new(root, {}),
        tooltip: am5.Tooltip.new(root, {}),
      })
    );
    xAxisRef.current = xAxis;

    xAxis.children.push(
      am5.Label.new(root, {
        text: t("page.seri-data-viewer.chart-component.x-axis-text"),
        textAlign: "center",
        x: am5.percent(50),
        centerX: am5.percent(50),
        fontSize: 20,
      })
    );

    /**
     * Y-axes and series
     */
    onYAxesCategoriesChanged(categories, sortedData);

    // Ready (initial data already passed to onYAxesCategoriesChanged)
    dirtyRef.current = false;
    setReady(true);

    return () => {
      root.dispose();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleChange = (_event: any, values: string[]) => {
    setCategories(values as USeriDataChartCategory[]);
    onYAxesCategoriesChanged(values as USeriDataChartCategory[], sortedData);
  };

  const exposedChipCount = useResponsiveValue({
    default: 1,
    xs: 1,
    sm: 2,
    md: 3,
    lg: 5,
    xl: 6,
  });

  return (
    <Box>
      <Stack direction={["column", "row"]} gap={1}>
        <Box flex={1}>
          {/* Select category */}
          <Autocomplete
            multiple
            disableCloseOnSelect
            options={[
              "actAlpha",
              "actBeta",
              "actGamma",
              "draDose",
              "draDoseRate",
              "neutron",
            ]}
            getOptionLabel={(option) => option}
            value={categories}
            onChange={handleChange}
            renderOption={(props, option, { selected }) => (
              <li {...props}>
                <Checkbox
                  icon={<CheckBoxOutlineBlankIcon fontSize="small" />}
                  checkedIcon={<CheckBoxIcon fontSize="small" />}
                  style={{ marginRight: 8 }}
                  checked={selected}
                />
                {option}
              </li>
            )}
            renderTags={(value, getTagProps) => {
              if (value.length === 0) return null;

              const chips = [];

              for (
                let i = 0;
                i < Math.min(exposedChipCount, value.length);
                ++i
              ) {
                chips.push(
                  <Chip
                    label={value[i]}
                    {...getTagProps({ index: i })}
                    key={value[i]}
                    // sx={{ height: 24, fontSize: 12, padding: "0 4px" }}
                  />
                );
              }

              if (value.length > exposedChipCount) {
                chips.push(
                  <Chip
                    key="more"
                    label={`+${value.length - exposedChipCount}`}
                    // sx={{ height: 24, fontSize: 12, padding: "0 4px" }}
                  />
                );
              }

              return chips;
            }}
            renderInput={(params) => (
              <TextField
                {...params}
                variant="outlined"
                label={t("page.seri-data-viewer.chart-component.select-label")}
                placeholder={t(
                  "page.seri-data-viewer.chart-component.select-placeholder"
                )}
              />
            )}
          />
        </Box>
        <Box>
          <FormControl sx={{ width: ["100%", "150px"] }}>
            <InputLabel id="seri-data-line-chart-target-data-select">
              {t(
                "page.seri-data-viewer.chart-component.select-target-data-label"
              )}
            </InputLabel>
            <Select
              labelId="seri-data-line-chart-target-data-select"
              label={t(
                "page.seri-data-viewer.chart-component.select-target-data-label"
              )}
              fullWidth
              type="text"
              value={target}
              onChange={(e) =>
                onTargetChanged && onTargetChanged(+e.target.value)
              }
            >
              <MenuItem value={2}>
                {t("page.seri-data-viewer.chart-component.target-data-real")}
              </MenuItem>
              <MenuItem value={1}>
                {t("page.seri-data-viewer.chart-component.target-data-table")}
              </MenuItem>
            </Select>
          </FormControl>
        </Box>
      </Stack>
      <div
        ref={chartContainerRef}
        id="chart-container"
        style={{ width: "100%", height: "600px" }}
      ></div>
    </Box>
  );
}
