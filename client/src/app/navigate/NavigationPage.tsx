import { useEffect, useState } from "react";
import Main from "../common/Main";
import PageNotFound from "../common/PageNotFound";
import { Backdrop, Box } from "@mui/material";
import GradientCircularProgress from "../common/GradientCircularProgress";
import { useLocation, useNavigate } from "react-router";
import {
  ENavigationPage,
  ISeriDataHeatmapParams,
  ISeriDataViewerParams,
} from "./validate";
import { ERoutePath } from "../../config/route";
import {
  EHeatMapDuration,
  EHeatMapOperation,
} from "../series/useSeriHeatMapData";

export default function NavigationPage() {
  const [validating, setValidating] = useState<boolean>(true);
  const [invalid, setInvalid] = useState<boolean>(false);

  const location = useLocation();
  const navigate = useNavigate();
  useEffect(() => {
    const params = new URLSearchParams(location.search);
    const target = params.get("target");
    if (target) {
      switch (+target as ENavigationPage) {
        case ENavigationPage.SERI_DATA_VIEWER: {
          const seri = params.get("seri");
          const from = +(params.get("from") ?? "NaN");
          const to = +(params.get("to") ?? "NaN");
          const targetChartData = +(params.get("type") ?? "NaN");
          const stateParams: ISeriDataViewerParams = {
            trusted: true,
            seri: seri
              ? {
                  value: seri,
                }
              : undefined,
            duration: {
              from: null,
              to: null,
            },
          };
          stateParams.duration!.from = !isNaN(from) ? from : null;
          stateParams.duration!.to = !isNaN(to) ? to : null;
          stateParams.targetChartData =
            !isNaN(targetChartData) &&
            (targetChartData === 1 || targetChartData === 2)
              ? targetChartData
              : undefined;
          navigate(ERoutePath.SERI_VIEWER, {
            state: stateParams,
            replace: true,
          });
          break;
        }
        case ENavigationPage.SERI_DATA_HEATMAP: {
          const series = params.get("series");
          const from = +(params.get("from") ?? "NaN");
          const to = +(params.get("to") ?? "NaN");
          const duration = +(params.get("duration") ?? "NaN");
          const operation = +(params.get("operation") ?? "NaN");
          const prop = params.get("prop") ?? "";
          if (series) {
            const stateParams: ISeriDataHeatmapParams = {
              trusted: true,
              series: series.split(",").map((s) => ({ value: s })),
              duration: {
                from: null,
                to: null,
              },
            };
            stateParams.duration!.from = !isNaN(from) ? from : null;
            stateParams.duration!.to = !isNaN(to) ? to : null;

            if (Object.values(EHeatMapDuration).includes(duration)) {
              stateParams.hDuration = duration;
            }
            if (Object.values(EHeatMapOperation).includes(operation)) {
              stateParams.operation = operation;
            }
            if (
              [
                "draDoseRate",
                "draDose",
                "neutron",
                "actAlpha",
                "actBeta",
                "actGamma",
              ].includes(prop)
            ) {
              stateParams.prop = prop as any;
            }
            navigate(ERoutePath.SERI_HEATMAP_VIEWER, {
              state: stateParams,
              replace: true,
            });
          } else {
            setInvalid(true);
          }
          break;
        }
        default: {
          setInvalid(true);
        }
      }
    } else {
      setInvalid(true);
    }
    setValidating(false);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return (
    <Main>
      {validating && (
        <Backdrop
          sx={{ color: "#fff", zIndex: (theme) => theme.zIndex.drawer + 1 }}
          open={validating}
        >
          <Box
            display="flex"
            flexDirection="column"
            alignItems="center"
            gap={2}
          >
            <GradientCircularProgress />
          </Box>
        </Backdrop>
      )}
      {invalid && <PageNotFound />}
    </Main>
  );
}
