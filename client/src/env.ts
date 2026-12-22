const env = import.meta.env;

export const BACKEND_URL = env.VITE_BACKEND_URL as string;
export const SOCKET_PORT = +env.VITE_SOCKET_PORT as number;
export const GOOGLE_MAP_API_KEY = env.VITE_GOOGLE_MAP_API_KEY as string;
export const LINE_CHART_MAX_POINTs = +(
  env.VITE_LINE_CHART_MAX_POINTs || "200"
) as number;
export const MAP_BOX_ACCESS_TOKEN = env.VITE_MAP_BOX_ACCESS_TOKEN as string;
