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
        p: 1,
        pt: 0,
        flex: 1,
        overflowY: "auto",
        height: ["unset", "unset", 0],
      }}
    >
      <Box
        sx={{ position: "sticky", top: 0, backgroundColor: "white", zIndex: 1 }}
      >
        <Box component={"h2"} sx={{ marginTop: 0, paddingTop: 1 }}>
          {t("page.home.seri-list")}
        </Box>
        <Divider />
      </Box>
      <List>
        {series.map((seri) => {
          return (
            <Button
              key={seri._id}
              variant="text"
              className={isNewData(seriIdToData[seri._id]) ? "blink" : ""}
              sx={{ display: "block", textAlign: "left", width: "100%" }}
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
