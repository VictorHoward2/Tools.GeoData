import {
  EHeatMapDuration,
  EHeatMapOperation,
  THeatMapDataProp,
} from "../series/useSeriHeatMapData";

export enum ENavigationPage {
  SERI_DATA_VIEWER = 1,
  SERI_DATA_HEATMAP = 2,
}

export interface INavigationParams {
  trusted: boolean;
}

export interface ISeriDataViewerParams extends INavigationParams {
  seri?: {
    value: string;
  };
  duration?: {
    from: number | null;
    to: number | null;
  };
  targetChartData?: 1 | 2;
}

export interface ISeriDataHeatmapParams extends INavigationParams {
  series: { value: string }[];
  duration?: {
    from: number | null;
    to: number | null;
  };
  prop?: THeatMapDataProp;
  operation?: EHeatMapOperation;
  hDuration?: EHeatMapDuration;
}

export const toSeriDataViewerParams = (
  seri?:
    | string
    | {
        value: string;
      }
    | null,
  duration?: {
    from: number | null;
    to: number | null;
  },
  type?: 1 | 2
) => {
  const urlSearchParams = new URLSearchParams();
  if (seri) {
    urlSearchParams.set("seri", typeof seri === "string" ? seri : seri.value);
  }
  if (duration) {
    urlSearchParams.set("from", String(duration.from));
    if (duration.to) {
      urlSearchParams.set("to", String(duration.to));
    }
  }
  if (type) {
    urlSearchParams.set("type", String(type));
  }
  return urlSearchParams;
};

export const toSeriDataHeatmapParams = (
  series: (
    | string
    | {
        value: string;
      }
  )[],
  duration?: {
    from: number | null;
    to: number | null;
  },
  prop?: THeatMapDataProp,
  hDuration?: EHeatMapDuration,
  operation?: EHeatMapOperation
) => {
  const urlSearchParams = new URLSearchParams();
  const seriValues: string[] = [];
  series.forEach((seri) => {
    seriValues.push(typeof seri === "string" ? seri : seri.value);
  });
  urlSearchParams.set("series", seriValues.join(","));
  if (duration) {
    urlSearchParams.set("from", String(duration.from));
    if (duration.to) {
      urlSearchParams.set("to", String(duration.to));
    }
  }
  if (hDuration) {
    urlSearchParams.set("duration", String(hDuration));
  }
  if (prop) {
    urlSearchParams.set("prop", String(prop));
  }
  if (operation) {
    urlSearchParams.set("operation", String(operation));
  }
  return urlSearchParams;
};
