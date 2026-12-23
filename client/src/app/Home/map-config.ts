import { ISeriDataExposed, ISeriExposedSimple } from "../../api/data";

export interface ISeriMapProps {
  series: ISeriExposedSimple[];
  seriIdToData: Record<string, ISeriDataExposed>;
  latestId: string | null;
  onSelectSeri?: (seriId: string) => void;
}

export interface ISeriMapRef {
  setCenterData(data: ISeriDataExposed, pin?: boolean): void;
  setPin(pin: boolean): void;
}
