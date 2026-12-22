import { Box, Stack } from "@mui/material";
import { ISeriDataExposed, ISeriExposedSimple } from "../../api/data";
import DataRow from "./DataRow";
import { format } from "date-fns";
import { EDateFormat } from "../../data";
import { Link } from "react-router-dom";
import { ERoutePath } from "../../config/route";
import { useTranslation } from "react-i18next";

interface IProps {
  seri: ISeriExposedSimple;
  data: ISeriDataExposed;
  showNavigate?: boolean;
}

export default function SeriDataInfo({ seri, data, showNavigate }: IProps) {
  const { t } = useTranslation();

  return (
    <Box sx={{ width: "fit-content", color: "black" }}>
      <Box
        component={"h1"}
        sx={{ my: 0, mb: 1, fontWeight: 700, textAlign: "center" }}
      >
        {seri.value}
      </Box>
      <Stack direction={"column"} sx={{ mb: 1 }}>
        <DataRow
          header={t("common.component.seri-data-info.time")}
          data={format(data.time, EDateFormat.FULL_DATE)}
          unit=""
          dataWidth={140}
          headerWidth={120}
        />
        <DataRow
          header={t("common.component.seri-data-info.draDoseRate")}
          data={data.draDoseRate}
          unit="(µSv/h)"
          dataWidth={40}
          headerWidth={120}
        />
        <DataRow
          header={t("common.component.seri-data-info.draDose")}
          data={data.draDose}
          unit="(µSv)"
          dataWidth={40}
          headerWidth={120}
        />
        <DataRow
          header={t("common.component.seri-data-info.actAlpha")}
          data={data.actAlpha}
          unit="(CPS)"
          dataWidth={40}
          headerWidth={120}
        />
        <DataRow
          header={t("common.component.seri-data-info.actBeta")}
          data={data.actBeta}
          unit="(CPS)"
          dataWidth={40}
          headerWidth={120}
        />
        <DataRow
          header={t("common.component.seri-data-info.actGamma")}
          data={data.actGamma}
          unit="(µSv/h)"
          dataWidth={40}
          headerWidth={120}
        />
      </Stack>
      {showNavigate && (
        <Link to={ERoutePath.SERI_VIEWER} state={{ seri: seri, trusted: true }}>
          {t("common.component.seri-data-info.go-to-data-page")}
        </Link>
      )}
    </Box>
  );
}
