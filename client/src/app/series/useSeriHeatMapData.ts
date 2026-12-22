import { useMemo } from "react";
import { ISeriDataExposed, ISeriExposedSimple } from "../../api/data";
import i18n from "../../config/i18n";

export interface IHeatMapDataParsed {
  value: number;
  xCate: string;
  yCate: string;
  tooltip?: string;
}

export enum EHeatMapDuration {
  ONE_MINUTE = 1,
  FIVE_MINUTES = 5,
  TEN_MINUTES = 10,
  THIRTY_MINUTES = 30,
  ONE_HOUR = 60,
  TWO_HOURS = 120,
  TWELVE_HOURS = 720,
  ONE_DAY = 1440,
}

export enum EHeatMapOperation {
  SUM = 1,
  AVERAGE = 2,
  MIN = 3,
  MAX = 4,
}

export type THeatMapDataProp =
  | "draDoseRate"
  | "draDose"
  | "neutron"
  | "actAlpha"
  | "actBeta"
  | "actGamma";

const convertMinutesToLocalDateTime = (
  minutes: number,
  duration: EHeatMapDuration
): string => {
  const date = new Date(minutes * duration * 60 * 1000);
  const hours = String(date.getHours()).padStart(2, "0");
  const mins = String(date.getMinutes()).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  const month = String(date.getMonth() + 1).padStart(2, "0");

  return `${hours}:${mins} ${day}/${month}`;
};

const toTooltip = (
  xCate: string,
  yCate: string,
  value: number,
  datum: IHeatMapDataParsed[],
  duration: EHeatMapDuration,
  operation: EHeatMapOperation,
  prop: THeatMapDataProp
): string => {
  let ope = "";
  switch (operation) {
    case EHeatMapOperation.SUM:
      ope = i18n.t("common.constant.heatmap-operation.sum");
      break;
    case EHeatMapOperation.AVERAGE:
      ope = i18n.t("common.constant.heatmap-operation.average");
      break;
    case EHeatMapOperation.MIN:
      ope = i18n.t("common.constant.heatmap-operation.min");
      break;
    case EHeatMapOperation.MAX:
      ope = i18n.t("common.constant.heatmap-operation.max");
      break;
  }
  return (
    `${i18n.t("common.other.device")}: ${yCate} (${i18n.t(
      "common.constant.seri-data-prop." + prop
    )})` +
    "\n" +
    `${i18n.t("common.other.duration")}: ${xCate} + ${duration} ${i18n.t(
      "common.other.minute"
    )}` +
    "\n" +
    `${ope}: ${value.toFixed(2)} (${datum.length} ${i18n.t(
      "common.other.data"
    )})`
  );
};

export default function useSeriHeatMapData(
  series: ISeriExposedSimple[],
  dataMap: Record<string, ISeriDataExposed[]>,
  duration: EHeatMapDuration,
  operation: EHeatMapOperation,
  prop: THeatMapDataProp
) {
  const { data, xCates, yCates } = useMemo(() => {
    const seriToData: Record<string, ISeriDataExposed[]> = {};
    for (const seri of series) {
      seriToData[seri.value] = dataMap[seri.value] ?? [];
    }

    const bucketMs = duration * 60000;
    const result: IHeatMapDataParsed[] = [];
    const ithToXCate = new Map<number, string>();
    const xCateToTime = new Map<string, number>();

    for (const [seri, rows] of Object.entries(seriToData)) {
      const xCateToData: Record<string, IHeatMapDataParsed[]> = {};
      for (const d of rows) {
        const ms = new Date(d.time).getTime();
        if (Number.isNaN(ms)) continue;

        const value = d[prop] ?? 0;
        const ith = Math.floor(ms / bucketMs);
        let xCate = ithToXCate.get(ith);
        if (xCate == null) {
          xCate = convertMinutesToLocalDateTime(ith, duration);
          ithToXCate.set(ith, xCate);
          xCateToTime.set(xCate, ith * bucketMs);
        }

        if (xCateToData[xCate] == null) {
          xCateToData[xCate] = [];
        }
        xCateToData[xCate].push({
          value,
          xCate,
          yCate: seri,
        });
      }

      for (const [xCate, gd] of Object.entries(xCateToData)) {
        if (gd.length === 0) continue;

        let computed = 0;
        switch (operation) {
          case EHeatMapOperation.SUM: {
            for (const item of gd) {
              computed += item.value;
            }
            break;
          }
          case EHeatMapOperation.AVERAGE: {
            for (const item of gd) {
              computed += item.value;
            }
            computed /= gd.length;
            break;
          }
          case EHeatMapOperation.MIN: {
            computed = gd[0].value;
            for (let i = 1; i < gd.length; i++) {
              if (gd[i].value < computed) computed = gd[i].value;
            }
            break;
          }
          case EHeatMapOperation.MAX: {
            computed = gd[0].value;
            for (let i = 1; i < gd.length; i++) {
              if (gd[i].value > computed) computed = gd[i].value;
            }
            break;
          }
        }

        result.push({
          xCate,
          yCate: seri,
          value: computed,
          tooltip: toTooltip(
            xCate,
            seri,
            computed,
            gd,
            duration,
            operation,
            prop
          ),
        });
      }
    }

    const xCates = [...xCateToTime.keys()].sort(
      (a, b) => (xCateToTime.get(a) ?? 0) - (xCateToTime.get(b) ?? 0)
    );

    return {
      data: result,
      yCates: Object.keys(seriToData),
      xCates,
    };
  }, [dataMap, duration, operation, prop, series]);

  return {
    data,
    xCates,
    yCates,
  };
}
