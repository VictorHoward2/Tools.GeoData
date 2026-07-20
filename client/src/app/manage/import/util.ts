import { ISeri, ISeriData } from "../../../api/data";

export const toMappedRows = <T>(
  data: unknown[],
  mapper: Record<string, string>
): T[] => {
  const result: T[] = [];
  for (const d of data) {
    if (typeof d !== "object") {
      result.push(d as T);
    } else {
      const cpy = JSON.parse(JSON.stringify(d));
      for (const key of Object.keys(mapper)) {
        if (cpy[key] !== undefined) {
          cpy[mapper[key]] = cpy[key];
          delete cpy[key];
        }
      }
      result.push(cpy);
    }
  }
  return result;
};

export const analyzeSeriDataRows = (data: ISeriData[]) => {
  const result: {
    valid: ISeriData[];
    invalid: (ISeriData & { reasons: string[] })[];
    duplicate: ISeriData[];
  } = {
    invalid: [],
    valid: [],
    duplicate: [],
  };

  const seriAndTimeToCount: Record<string, number> = {};
  const toSeriAndTimeKey = (seri: string, time: number | string) => {
    return `${seri}__${time}`;
  };

  for (const d of data) {
    const reasons: string[] = [];

    if (!d.seri || d.seri.length < 5 || d.seri.length > 20) {
      reasons.push("import.seri-data.reason.invalid-seri");
    }

    if (!d.longitude) {
      reasons.push("import.seri-data.reason.missing-longitude");
    } else {
      const longitudeVal = +d.longitude;
      if (isNaN(longitudeVal) || longitudeVal < 0 || longitudeVal > 180) {
        reasons.push("import.seri-data.reason.invalid-longitude");
      }
    }

    if (!d.latitude) {
      reasons.push("import.seri-data.reason.missing-latitude");
    } else {
      const latitudeVal = +d.latitude;
      if (isNaN(latitudeVal) || latitudeVal < 0 || latitudeVal > 180) {
        reasons.push("import.seri-data.reason.invalid-latitude");
      }
    }

    if (!d.mode) {
      reasons.push("import.seri-data.reason.missing-mode");
    } else {
      const modeVal = +d.mode;
      if (isNaN(modeVal)) {
        reasons.push("import.seri-data.reason.invalid-mode");
      }
    }

    if (!d.draDoseRate) {
      reasons.push("import.seri-data.reason.missing-draDoseRate");
    } else {
      const draDoseRateVal = +d.draDoseRate;
      if (isNaN(draDoseRateVal)) {
        reasons.push("import.seri-data.reason.invalid-draDoseRate");
      }
    }

    if (!d.draDose) {
      reasons.push("import.seri-data.reason.missing-draDose");
    } else {
      const draDoseVal = +d.draDose;
      if (isNaN(draDoseVal)) {
        reasons.push("import.seri-data.reason.invalid-draDose");
      }
    }

    if (!d.neutron) {
      reasons.push("import.seri-data.reason.missing-neutron");
    } else {
      const neutronVal = +d.neutron;
      if (isNaN(neutronVal)) {
        reasons.push("import.seri-data.reason.invalid-neutron");
      }
    }

    if (!d.actAlpha) {
      reasons.push("import.seri-data.reason.missing-actAlpha");
    } else {
      const actAlphaVal = +d.actAlpha;
      if (isNaN(actAlphaVal)) {
        reasons.push("import.seri-data.reason.invalid-actAlpha");
      }
    }

    if (!d.actBeta) {
      reasons.push("import.seri-data.reason.missing-actBeta");
    } else {
      const actBetaVal = +d.actBeta;
      if (isNaN(actBetaVal)) {
        reasons.push("import.seri-data.reason.invalid-actBeta");
      }
    }

    if (!d.actGamma) {
      reasons.push("import.seri-data.reason.missing-actGamma");
    } else {
      const actGammaVal = +d.actGamma;
      if (isNaN(actGammaVal)) {
        reasons.push("import.seri-data.reason.invalid-actGamma");
      }
    }

    if (reasons.length > 0) {
      result.invalid.push({
        ...d,
        reasons: reasons,
      });
    } else {
      const key = toSeriAndTimeKey(d.seri, d.time);
      seriAndTimeToCount[key] ??= 0;
      seriAndTimeToCount[key] += 0;

      result.valid.push({
        actAlpha: +d.actAlpha!,
        actBeta: +d.actBeta!,
        actGamma: +d.actGamma!,
        draDose: +d.draDose!,
        draDoseRate: +d.draDoseRate!,
        latitude: +d.latitude!,
        longitude: +d.longitude!,
        mode: +d.mode!,
        neutron: +d.neutron!,
        seri: d.seri,
        time: d.time,
      });
    }
  }

  result.valid.sort((r1, r2) => {
    const seriCompare = r1.seri.localeCompare(r2.seri);
    if (seriCompare === 0) {
      return String(r1.time).localeCompare(String(r2.time));
    }
    return seriCompare;
  });

  const realValid: ISeriData[] = [];
  const realDuplicate: ISeriData[] = [];
  for (const data of result.valid) {
    const key = toSeriAndTimeKey(data.seri, data.time);
    if (seriAndTimeToCount[key] > 1) {
      realDuplicate.push(data);
    } else {
      realValid.push(data);
    }
  }

  result.duplicate = realDuplicate;
  result.valid = realValid;

  return result;
};

export const analyzeSeriRows = (data: ISeri[]) => {
  const result: {
    valid: ISeri[];
    invalid: (ISeri & { reasons: string[] })[];
    duplicate: ISeri[];
  } = {
    invalid: [],
    valid: [],
    duplicate: [],
  };

  const valueToCount: Record<string, number> = {};
  for (const d of data) {
    const reasons: string[] = [];

    if (!d.value || d.value.length < 5 || d.value.length > 20) {
      reasons.push("import.seri.reason.invalid-seri");
    }
    if (reasons.length > 0) {
      result.invalid.push({
        ...d,
        reasons: reasons,
      });
    } else {
      valueToCount[d.value] ??= 0;
      valueToCount[d.value] += 1;
      result.valid.push({
        value: d.value,
        phone: d.phone,
        unit: d.unit,
      });
    }
  }

  result.valid.sort((r1, r2) => r1.value.localeCompare(r2.value));
  const realValid: ISeri[] = [];
  const realDuplicate: ISeri[] = [];
  for (const seri of result.valid) {
    if (valueToCount[seri.value] > 1) {
      realDuplicate.push(seri);
    } else {
      realValid.push(seri);
    }
  }

  result.duplicate = realDuplicate;
  result.valid = realValid;

  return result;
};

export const requireSeriHeader = ["value", "unit", "phone"] as const;
export const checkMissingSeriHeader = (data: ISeri[]): string[] => {
  const fields = Object.keys(data[0] ?? {});
  const result: string[] = [];

  for (const header of requireSeriHeader) {
    if (!fields.includes(header)) {
      result.push(header);
    }
  }
  return result;
};

export const requireSeriDataHeader = [
  "seri",
  "time",
  "longitude",
  "latitude",
  "mode",
  "draDoseRate",
  "draDose",
  "neutron",
  "actAlpha",
  "actBeta",
  "actGamma",
] as const;
export const checkMissingSeriDataHeader = (data: ISeriData[]): string[] => {
  const fields = Object.keys(data[0] ?? {});
  const result: string[] = [];

  for (const header of requireSeriDataHeader) {
    if (!fields.includes(header)) {
      result.push(header);
    }
  }
  return result;
};
