import { Box, Button, Divider, List } from "@mui/material";
import { ISeriDataExposed, ISeriExposedSimple } from "../../api/data";
import "../../styles/SeriList.scss";
import { useTranslation } from "react-i18next";

interface IProps {
  series: ISeriExposedSimple[];
  seriIdToData: Record<string, ISeriDataExposed>;
  onSeriClick?: (seri: ISeriExposedSimple) => void;
}

const isNewData = (data?: ISeriDataExposed): boolean => {
  if (data == null) {
    return false;
  }
  return Date.now() - new Date(data.time).getTime() < 10000;
};

export default function SeriesList({
  seriIdToData,
  series,
  onSeriClick,
}: IProps) {
  const { t } = useTranslation();

  return (
    <Box
      className="seri-wrapper"
      sx={{
        p: [0.75, 1],
        pt: 0,
        flex: ["0 0 auto", "0 0 auto", 1],
        overflowY: "auto",
        maxHeight: ["130px", "140px", "unset"],
        height: ["auto", "auto", 0],
      }}
    >
      <Box
        sx={{ position: "sticky", top: 0, backgroundColor: "white", zIndex: 1 }}
      >
        <Box
          component={"h2"}
          sx={{
            marginTop: 0,
            marginBottom: [0.5, 0.5, 1],
            paddingTop: [0.75, 1],
            fontSize: ["0.95rem", "1.05rem", "1.25rem"],
          }}
        >
          {t("page.home.seri-list")}
        </Box>
        <Divider />
      </Box>
      <List
        sx={{
          display: ["flex", "flex", "block"],
          flexWrap: "wrap",
          gap: [0.5, 0.5, 0],
          py: [0.5, 0.5, 1],
        }}
      >
        {series.map((seri) => {
          return (
            <Button
              key={seri._id}
              variant="text"
              size="small"
              className={isNewData(seriIdToData[seri._id]) ? "blink" : ""}
              sx={{
                display: ["inline-flex", "inline-flex", "block"],
                textAlign: ["center", "center", "left"],
                width: ["auto", "auto", "100%"],
                minWidth: ["unset", "unset", "64px"],
                px: [1, 1.5, 1],
              }}
              onClick={() => onSeriClick && onSeriClick(seri)}
              disabled={seriIdToData[seri._id] == null}
            >
              {seri.value}
            </Button>
          );
        })}
      </List>
    </Box>
  );
}
