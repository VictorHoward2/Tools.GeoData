import React, { useEffect } from "react";
import useRoute from "../../contexts/useRoute";
import { useTranslation } from "react-i18next";
import { Box, BoxProps } from "@mui/material";

interface IProps extends BoxProps {}
const Main = React.forwardRef<HTMLDivElement, IProps>((props, ref) => {
  const { config } = useRoute();
  const { t } = useTranslation();

  useEffect(() => {
    if (config == null) {
      document.title = t("common.title.app");
    } else {
      document.title = t(config.meta.title);
    }
  }, [config, t]);
  return (
    <Box
      ref={ref}
      {...props}
      sx={{
        width: "100%",
        flex: 1,
        overflowX: "hidden",
        overflowY: "auto",
        boxSizing: "border-box",
        position: "relative",
        ...(props.sx ?? {}),
      }}
    />
  );
});

export default Main;
