import { Box, Stack } from "@mui/material";
import { ISeriDataExposed, ISeriExposedSimple } from "../../api/data";
import DataRow from "./DataRow";
import { format } from "date-fns";
import { EDateFormat } from "../../data";
import { Link } from "react-router-dom";
import { ERoutePath } from "../../config/route";

interface IProps {
  seri: ISeriExposedSimple;
  data: ISeriDataExposed;
  showNavigate?: boolean;
}

export default function SeriDataInfo({ seri, data, showNavigate }: IProps) {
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
          header="Thời điểm"
          data={format(data.time, EDateFormat.FULL_DATE)}
          unit=""
          dataWidth={140}
        />
        <DataRow
          header="DRA Dose Rate"
          data={data.draDoseRate}
          unit="(µSv/h)"
          dataWidth={40}
        />
        <DataRow
          header="DRA Dose"
          data={data.draDose}
          unit="(µSv)"
          dataWidth={40}
        />
        <DataRow
          header="Act Alpha"
          data={data.actAlpha}
          unit="(CPS)"
          dataWidth={40}
        />
        <DataRow
          header="Act Beta"
          data={data.actBeta}
          unit="(CPS)"
          dataWidth={40}
        />
        <DataRow
          header="Act Gamma"
          data={data.actGamma}
          unit="(µSv/h)"
          dataWidth={40}
        />
      </Stack>
      {showNavigate && (
        <Link to={ERoutePath.SERI_VIEWER} state={{ seri: seri, trusted: true }}>
          Đến trang xem dữ liệu
        </Link>
      )}
    </Box>
  );
}
