import { Box, Button, Divider, List } from "@mui/material";
import { ISeriDataExposed, ISeriExposedSimple } from "../../api/data";
import "../../styles/SeriList.scss";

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
  return (
    <Box
      className="seri-wrapper"
      sx={{
        p: 1,
        flex: 1,
        overflowY: "auto",
        height: 0,
      }}
    >
      <Box
        component={"h2"}
        sx={{ position: "sticky", top: 0, backgroundColor: "white", zIndex: 1 }}
      >
        Danh sách thiết bị
      </Box>
      <Divider />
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
