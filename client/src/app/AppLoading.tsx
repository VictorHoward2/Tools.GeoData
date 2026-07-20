import { useEffect, useState } from "react";
import { axiosEmitter, loadingContext } from "../api/axios";
import { Backdrop, Box, LinearProgress } from "@mui/material";
import GradientCircularProgress from "./common/GradientCircularProgress";

export default function AppLoading() {
  const [freezeCount, setFreezeCount] = useState<number>(
    loadingContext.freezeCount
  );
  const [loadingCount, setLoadingCount] = useState<number>(
    loadingContext.loaderCount
  );

  useEffect(() => {
    const listener = () => {
      setFreezeCount(loadingContext.freezeCount);
      setLoadingCount(loadingContext.loaderCount);
    };
    axiosEmitter.addEventListener("loading-context-updated", listener);
    return () => {
      axiosEmitter.removeEventListener("loading-context-updated", listener);
    };
  }, []);

  return (
    <Box sx={{ width: "100%", height: "2px" }}>
      {loadingCount > 0 && <LinearProgress color="secondary" />}
      <Backdrop
        sx={{ color: "#fff", zIndex: (theme) => theme.zIndex.drawer + 1 }}
        open={freezeCount > 0}
      >
        <Box display="flex" flexDirection="column" alignItems="center" gap={2}>
          <GradientCircularProgress />
        </Box>
      </Backdrop>
    </Box>
  );
}
