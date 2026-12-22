import { Stack, Tooltip, Typography } from "@mui/material";
import MenuButton from "./common/MenuButton";
import { useTranslation } from "react-i18next";
import useRoute from "../contexts/useRoute";
import { useEffect } from "react";

export default function Header() {
  const { t } = useTranslation();

  const { config } = useRoute();

  useEffect(() => {
    if (config == null) {
      document.title = t("common.title.app");
    } else {
      document.title = t(config.meta.title);
    }
  }, [config, t]);
  return (
    <Stack
      direction="row"
      gap={5}
      id="header"
      component="header"
      boxShadow={1}
      sx={{ marginBottom: "1px" }}
      p={1}
    >
      <MenuButton />
      <Tooltip title={t("common.header.app-header-tooltip")} arrow>
        <Typography
          variant="h5"
          fontWeight="bold"
          color="secondary"
          gutterBottom
          fontSize={"1.8em"}
          margin={0}
          padding={0}
        >
          {t("common.header.app-header")}
        </Typography>
      </Tooltip>

      <div className="logo">
        <img src="/images/logo-bchh.png" alt="SVG-2M" />
      </div>
    </Stack>
  );
}
