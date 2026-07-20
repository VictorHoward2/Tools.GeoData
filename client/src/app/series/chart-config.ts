import * as am5 from "@amcharts/amcharts5";
import * as am5xy from "@amcharts/amcharts5/xy";
import i18n from "../../config/i18n";

export type USeriDataChartCategory =
  | "draDoseRate"
  | "draDose"
  | "neutron"
  | "actAlpha"
  | "actBeta"
  | "actGamma";

export interface ISeriDataConfig {
  label: am5.ILabelSettings;
  seri: Omit<am5xy.ILineSeriesSettings, "xAxis" | "yAxis" | "tooltip">;
}
export const SERI_DATA_CONFIG: Record<USeriDataChartCategory, ISeriDataConfig> =
  {
    actAlpha: {
      label: {
        text: i18n.t("chart.config.seri-data-line.actAlpha-y-axis-label"),
        textAlign: "center",
        y: am5.p50,
        fontSize: 20,
        rotation: -90,
        fill: am5.color(0x095256),
      },
      seri: {
        name: "ActAlpha Series",
        valueYField: "actAlpha",
        valueXField: "date",
      },
    },
    actBeta: {
      label: {
        text: i18n.t("chart.config.seri-data-line.actBeta-y-axis-label"),
        textAlign: "center",
        y: am5.p50,
        fontSize: 20,
        rotation: -90,
        fill: am5.color(0x095256),
      },
      seri: {
        name: "ActBeta Series",
        valueYField: "actBeta",
        valueXField: "date",
      },
    },
    actGamma: {
      label: {
        text: i18n.t("chart.config.seri-data-line.actGamma-y-axis-label"),
        textAlign: "center",
        y: am5.p50,
        fontSize: 20,
        rotation: -90,
        fill: am5.color(0x095256),
      },
      seri: {
        name: "ActGamma Series",
        valueYField: "actGamma",
        valueXField: "date",
      },
    },
    draDose: {
      label: {
        text: i18n.t("chart.config.seri-data-line.draDose-y-axis-label"),
        textAlign: "center",
        y: am5.p50,
        fontSize: 20,
        rotation: -90,
        fill: am5.color(0x095256),
      },
      seri: {
        name: "DraDose Series",
        valueYField: "draDose",
        valueXField: "date",
      },
    },
    draDoseRate: {
      label: {
        text: i18n.t("chart.config.seri-data-line.draDoseRate-y-axis-label"),
        textAlign: "center",
        y: am5.p50,
        fontSize: 20,
        rotation: -90,
        fill: am5.color(0x095256),
      },
      seri: {
        name: "DraDoseRate Series",
        valueYField: "draDoseRate",
        valueXField: "date",
      },
    },
    neutron: {
      label: {
        text: i18n.t("chart.config.seri-data-line.neutron-y-axis-label"),
        textAlign: "center",
        y: am5.p50,
        fontSize: 20,
        rotation: -90,
        fill: am5.color(0x095256),
      },
      seri: {
        name: "Neutron Series",
        valueYField: "neutron",
        valueXField: "date",
      },
    },
  } as const;
