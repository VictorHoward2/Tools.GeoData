import React, { useEffect, useState } from "react";
import { Typography } from "@mui/material";

const Timer: React.FC = () => {
  const [currentTime, setCurrentTime] = useState<string>("");

  const formatTime = (date: Date): string => {
    const options: Intl.DateTimeFormatOptions = {
      hour: "2-digit",
      minute: "2-digit",
      second: "2-digit",
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
      timeZone: "Asia/Bangkok",
      timeZoneName: "short",
    };

    // Format thành chuỗi theo locale
    const formatted = new Intl.DateTimeFormat("en-US", options).format(date);
    const [time, day] = formatted.split(", ");
    return `${day} ${time} `;
  };

  useEffect(() => {
    const intervalId = setInterval(() => {
      const now = new Date();
      setCurrentTime(formatTime(now));
    }, 1000);

    return () => clearInterval(intervalId); // Clear interval khi unmount
  }, []);

  return <Typography component="div">{currentTime}</Typography>;
};

export default Timer;
