import { ISeriExposedSimple } from "../../api/data";
import { ISeriDataRow } from "./SeriDataTable";

export interface ISeriDataMapProps {
  latestData: ISeriDataRow | null;
  seri: ISeriExposedSimple | null;
}

export enum ESeriDataMapDisplayTarget {
  SELECTED_DATA = 0,
  LATEST_DATA = 1,
}

export interface ISeriDataMapRef {
  setCenterData(data: ISeriDataRow | null): void;
}
