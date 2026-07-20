import React from "react";
import { Stack, Typography } from "@mui/material";

interface DataRowProps {
  header: string;
  data?: unknown;
  unit?: string;
  headerWidth?: number;
  dataWidth?: number;
}

const DataRow: React.FC<DataRowProps> = ({
  header,
  data,
  unit,
  dataWidth,
  headerWidth,
}) => {
  return (
    <Stack direction="row" spacing={2} alignItems="center">
      <Typography
        variant="subtitle2"
        color="text.secondary"
        sx={{ width: `${headerWidth ?? 100}px`, textAlign: "left" }}
      >
        {header}
      </Typography>
      <span>:</span>
      <Typography
        variant="subtitle2"
        sx={{ width: `${dataWidth ?? 100}px`, textAlign: "left" }}
      >
        {String(data) ?? ""}
      </Typography>
      <Typography variant="body2" color="text.secondary">
        {unit}
      </Typography>
    </Stack>
  );
};

export default DataRow;
