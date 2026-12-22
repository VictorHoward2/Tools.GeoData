import {
  Box,
  BoxProps,
  Button,
  Collapse,
  Stack,
  Typography,
} from "@mui/material";
import RefreshIcon from "@mui/icons-material/Refresh";
import React, { forwardRef, useState } from "react";
import { useTranslation } from "react-i18next";
import { ExpandLess, ExpandMore } from "@mui/icons-material";

export interface IReloadToastCategory {
  title: string;
  values: unknown[];
  icon?: React.ReactNode;
  unit?: string;
}

interface IProps extends BoxProps {
  onReload?: () => void;
  categories?: Array<IReloadToastCategory>;
}

const ReloadRequiredToast = forwardRef<unknown, IProps>((props, ref) => {
  const { onReload, categories, ...rest } = props;

  const { t } = useTranslation();

  const [openDetails, setOpenDetails] = useState<boolean>(false);

  return (
    <Box
      sx={{
        display: "flex",
        flexDirection: "column",
        gap: 1,
        p: 1,
      }}
      {...rest}
      ref={ref}
    >
      <Typography variant="subtitle1" fontWeight="bold">
        {t("common.component.reload-content.title")}
      </Typography>

      <Stack
        direction={"row"}
        gap={2}
        alignContent={"center"}
        onClick={() => {
          setOpenDetails(!openDetails);
        }}
        sx={{ cursor: "pointer" }}
      >
        <span>{t("common.component.reload-content.see-details")}</span>
        <Box sx={{ marginLeft: "auto" }}>
          {openDetails ? <ExpandLess /> : <ExpandMore />}
        </Box>
      </Stack>

      <Collapse in={openDetails} timeout="auto" unmountOnExit>
        {(categories ?? []).map((cate) => {
          return (
            <>
              {cate.values.length > 0 ? (
                <Typography variant="body2" key={cate.title}>
                  {cate.icon ?? ""}
                  <Box
                    component={"span"}
                    sx={{ width: "100px", display: "inline-block" }}
                  >
                    {cate.title}
                  </Box>
                  :
                  <Box
                    component={"span"}
                    sx={{ width: "70px", display: "inline-block", ml: 1 }}
                  >
                    {cate.values.length} {cate.unit ? `(${cate.unit})` : ""}
                  </Box>
                </Typography>
              ) : (
                <Box key={cate.title}></Box>
              )}
            </>
          );
        })}
      </Collapse>

      {onReload && (
        <Button
          variant="contained"
          size="small"
          startIcon={<RefreshIcon />}
          sx={{
            alignSelf: "start",
            mt: 1,
            textTransform: "none",
            backgroundColor: "#007bff",
            "&:hover": { backgroundColor: "#0056b3" },
          }}
          onClick={onReload}
        ></Button>
      )}
    </Box>
  );
});

export default ReloadRequiredToast;
