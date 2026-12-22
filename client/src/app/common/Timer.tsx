import React, { useEffect, useState } from "react";
import { Typography } from "@mui/material";
import { format } from "date-fns";
import { EDateFormat } from "../../data";

const Timer: React.FC = () => {
  const [currentTime, setCurrentTime] = useState<string>("");

  const formatTime = (date: Date): string => {
    return format(date, EDateFormat.FULL_DATE_REVERSE);
  };

  useEffect(() => {
    const intervalId = setInterval(() => {
      const now = new Date();
      setCurrentTime(formatTime(now));
    }, 1000);

    return () => clearInterval(intervalId);
  }, []);

  return (
    <Typography
      component="div"
      fontWeight={"bold"}
      color={"#333333"}
      textAlign={"center"}
      sx={{
        fontSize: ["0.9rem", "1.05rem", "1.6em"],
        whiteSpace: "nowrap",
      }}
    >
      {currentTime}
    </Typography>
  );
};

export default Timer;
