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

    const result: IHeatMapDataParsed[] = [];
    const timeToXCate: Record<string, string> = {};
    for (const [seri, data] of Object.entries(seriToData)) {
      const xCateToData: Record<string, IHeatMapDataParsed[]> = {};
      for (const d of data) {
        const value = d[prop] ?? 0;
        const cachedXCate = timeToXCate[d.time];
        if (cachedXCate != null) {
          xCateToData[cachedXCate] ??= [];
          xCateToData[cachedXCate].push({
            value: value,
            xCate: cachedXCate,
            yCate: seri,
          });
        } else {
          const ith = Math.floor(new Date(d.time).getTime() / 60000 / duration);
          const xCate = convertMinutesToLocalDateTime(ith, duration);
          timeToXCate[d.time] = xCate;
          xCateToData[xCate] ??= [];
          xCateToData[xCate].push({
            value: value,
            xCate: xCate,
            yCate: seri,
          });
        }
      }
      for (const [xCate, gd] of Object.entries(xCateToData)) {
        switch (operation) {
          case EHeatMapOperation.SUM: {
            let sum = 0;
            for (const d of gd) {
              sum += d.value;
            }
            result.push({
              xCate: xCate,
              yCate: seri,
              value: sum,
              tooltip: toTooltip(
                xCate,
                seri,
                sum,
                gd,
                duration,
                operation,
                prop
              ),
            });
            break;
          }
          case EHeatMapOperation.AVERAGE: {
            let sum = 0;
            for (const d of gd) {
              sum += d.value;
            }
            const aver = sum / gd.length;
            result.push({
              xCate: xCate,
              yCate: seri,
              value: aver,
              tooltip: toTooltip(
                xCate,
                seri,
                aver,
                gd,
                duration,
                operation,
                prop
              ),
            });
            break;
          }
          case EHeatMapOperation.MIN: {
            const min = Math.min(...gd.map((d) => d.value));
            result.push({
              xCate: xCate,
              yCate: seri,
              value: min,
              tooltip: toTooltip(
                xCate,
                seri,
                min,
                gd,
                duration,
                operation,
                prop
              ),
            });
            break;
          }
          case EHeatMapOperation.MAX: {
            const max = Math.max(...gd.map((d) => d.value));
            result.push({
              xCate: xCate,
              yCate: seri,
              value: max,
              tooltip: toTooltip(
                xCate,
                seri,
                max,
                gd,
                duration,
                operation,
                prop
              ),
            });
            break;
          }
        }
      }
    }

    const xCateSet: Set<string> = new Set();
    const xCateToTime: Record<string, string> = {};
    Object.entries(timeToXCate).forEach(([time, xCate]) => {
      xCateSet.add(xCate);
      xCateToTime[xCate] = time;
    });
    return {
      data: result,
      yCates: Object.keys(seriToData),
      xCates: [...xCateSet].sort((s1, s2) => {
        return xCateToTime[s1].localeCompare(xCateToTime[s2]);
      }),
    };
  }, [dataMap, duration, operation, prop, series]);

  return {
    data,
    xCates,
    yCates,
  };
}
