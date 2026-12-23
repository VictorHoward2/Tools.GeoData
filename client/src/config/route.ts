export enum ERoutePath {
  LOGIN = "/login",
  SIGNUP = "/signup",
  HOME = "/",
  SERI_VIEWER = "/seri-data",
  SERI_HEATMAP_VIEWER = "/seri-trend",
  MANAGE_USER = "/manage-user",
  MANAGE_SERI = "/manage-seri",
  MANAGE_ACCOUNT_REQUEST = "/manage-account",
  MANAGE_BACKUP = "/manage-backup",
  MANAGE_DATA = "/manage-data",
  MANAGE_LOGS = "/manage-logs",
  GUIDE = "/guide",
  USER_VIEWER = "/users/view",
  USER_VIEWER_NAVIGATE = "/users/view/:userId",
  NAVIGATE_PAGE = "/navigate",
}

export interface RouteConfig {
  path: ERoutePath;
  meta: {
    allowAnonymous: boolean;
    title: string;
  };
}

export const routes: readonly RouteConfig[] = [
  {
    path: ERoutePath.LOGIN,
    meta: {
      allowAnonymous: true,
      title: "common.title.login",
    },
  },
  {
    path: ERoutePath.SIGNUP,
    meta: {
      allowAnonymous: true,
      title: "common.title.signup",
    },
  },
  {
    path: ERoutePath.HOME,
    meta: {
      allowAnonymous: false,
      title: "common.title.home",
    },
  },
  {
    path: ERoutePath.SERI_VIEWER,
    meta: {
      allowAnonymous: false,
      title: "common.title.seri-viewer",
    },
  },
  {
    path: ERoutePath.SERI_HEATMAP_VIEWER,
    meta: {
      allowAnonymous: false,
      title: "common.title.seri-heatmap-viewer",
    },
  },
  {
    path: ERoutePath.MANAGE_USER,
    meta: {
      allowAnonymous: false,
      title: "common.title.manage-user",
    },
  },
  {
    path: ERoutePath.MANAGE_SERI,
    meta: {
      allowAnonymous: false,
      title: "common.title.manage-seri",
    },
  },
  {
    path: ERoutePath.MANAGE_ACCOUNT_REQUEST,
    meta: {
      allowAnonymous: false,
      title: "common.title.manage-account",
    },
  },
  {
    path: ERoutePath.MANAGE_BACKUP,
    meta: {
      allowAnonymous: false,
      title: "common.title.manage-backup",
    },
  },
  {
    path: ERoutePath.MANAGE_DATA,
    meta: {
      allowAnonymous: false,
      title: "common.title.manage-data",
    },
  },
  {
    path: ERoutePath.MANAGE_LOGS,
    meta: {
      allowAnonymous: false,
      title: "common.title.manage-logs",
    },
  },
  {
    path: ERoutePath.GUIDE,
    meta: {
      allowAnonymous: false,
      title: "common.title.guide-page",
    },
  },
  {
    path: ERoutePath.USER_VIEWER,
    meta: {
      allowAnonymous: false,
      title: "common.title.user-viewer",
    },
  },
] as const;
