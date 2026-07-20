import { useMemo } from "react";
import { useLocation, matchPath } from "react-router-dom";
import { routes } from "../config/route";

export default function useRoute() {
  const location = useLocation();

  const config = useMemo(() => {
    const currentRoute = routes.find((route) =>
      matchPath(route.path, location.pathname)
    );
    return currentRoute ?? null;
  }, [location.pathname]);

  return {
    config,
    location,
  };
}
