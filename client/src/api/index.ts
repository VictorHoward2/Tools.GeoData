import { EApiEndpoint } from "../data";
import {
  axiosInstance,
  IResponseData,
  IRequestError,
  axiosEmitter,
  IAxiosExtraConfigOptions,
} from "./axios";
import {
  IAccountRequest,
  IAccountRequestExposedDetail,
  IAccountRequestExposedSimple,
  IAccountRequestQuery,
  IBackupExposedDetail,
  IBackupExposedSimple,
  IBackupReportNew,
  ILoginData,
  ISeri,
  ISeriDataExposed,
  ISeriDataQuery,
  ISeriExposedDetail,
  ISeriExposedSimple,
  IToken,
  ITokenUser,
  IUserExposedDetail,
  IUserExposedSimple,
  IUserSearchQuery,
  IUserUpdatable,
  EErrorCode,
  decodeSeriDataArray,
  IRestoreSeriOptions,
  IRestoreAnalyze,
  ISeriData,
  IRestoreSeriDataOptions,
} from "./data";

export { type IResponseData, EErrorCode, type IRequestError, axiosEmitter };

export interface IAxiosAPI {
  login: (
    data: ILoginData,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<ITokenUser>;
  logout: (options?: IAxiosExtraConfigOptions) => IResponseData<unknown>;

  refreshToken: (options?: IAxiosExtraConfigOptions) => IResponseData<IToken>;

  changeUserInfo: (
    userId: string,
    data: IUserUpdatable,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<IUserExposedSimple>;

  changePassword: (
    userId: string,
    password: string,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<IUserExposedSimple>;

  deleteUser: (
    userId: string,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<IUserExposedSimple>;

  getUser: (
    userId: string,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<IUserExposedDetail>;

  getUserSeries: (
    userId: string,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<ISeriExposedSimple[]>;

  searchUsers: (
    query: IUserSearchQuery,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<IUserExposedDetail[]>;

  registerUser: (
    data: IAccountRequest,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<IUserExposedSimple | IAccountRequestExposedSimple>;

  confirmAccountRequest: (
    requestId: string,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<IAccountRequestExposedSimple>;

  removeAccountRequest: (
    requestId: string,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<IAccountRequestExposedSimple>;

  getAccountRequestList: (
    query: IAccountRequestQuery,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<IAccountRequestExposedDetail[]>;

  createSeri: (
    data: ISeri,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<ISeriExposedSimple>;

  removeSeri: (
    seri: string,
    removeData?: boolean,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<ISeriExposedSimple>;

  getDetailSeri: (
    seri: string,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<ISeriExposedDetail | null>;

  searchSeri: (
    seriPrefix?: string,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<ISeriExposedDetail[]>;

  updateSeri: (
    seri: string,
    data: ISeri,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<ISeriExposedSimple>;

  getSeriDataList: (
    seri: string,
    query: ISeriDataQuery,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<ISeriDataExposed[]>;

  getLatestSeriDataList: (
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<ISeriDataExposed[]>;

  verifyDeleteReauth: (
    password: string,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<{ reauthToken: string; expiresAt: number }>;

  countSeriData: (
    seri: string,
    range: { from?: number | null; to?: number | null },
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<{
    seri: string;
    count: number;
    from: number | null;
    to: number | null;
  }>;

  deleteSeriData: (
    seri: string,
    payload: {
      from?: number | null;
      to?: number | null;
      confirmText: string;
    },
    reauthToken: string,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<{
    seri: string;
    deletedCount: number;
    from: number | null;
    to: number | null;
  }>;

  createBackup: (
    data: IBackupReportNew,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<IBackupExposedSimple[]>;

  getBackup: (
    id: string,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<IBackupExposedDetail>;

  getAllBackups: (
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<IBackupExposedDetail[]>;

  getBackupDetails: (
    id: string,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<string[]>;

  runBackup: (
    id: string,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<unknown>;

  cancelBackup: (
    id: string,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<IBackupExposedSimple>;

  pendingBackup: (
    id: string,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<IBackupExposedSimple>;

  removeBackup: (
    id: string,
    removeFile: boolean,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<IBackupExposedSimple>;

  downloadBackupFile: (
    backupId: string,
    uuid: string,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<Blob>;

  importSeries: (
    data: ISeri[],
    importOptions: IRestoreSeriOptions,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<IRestoreAnalyze>;

  importSeriData: (
    data: ISeriData[],
    importOptions: IRestoreSeriDataOptions,
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<IRestoreAnalyze>;

  getActivityLogs: (
    query: {
      category?: string;
      severity?: string;
      search?: string;
      from?: number | null;
      to?: number | null;
      skip?: number;
      limit?: number;
    },
    options?: IAxiosExtraConfigOptions
  ) => IResponseData<{
    items: {
      _id: string;
      action: string;
      category: "DATA" | "SERI" | "ACCOUNT" | "BACKUP" | "AUTH";
      severity: "INFO" | "WARNING" | "DANGER";
      actorId: string | null;
      actorUsername: string;
      actorFullname: string | null;
      target: string | null;
      summary: string;
      metadata: Record<string, unknown> | null;
      createdAt: number;
    }[];
    totalFiltered: number;
    counts: {
      total: number;
      today: number;
      danger: number;
    };
  }>;
}

export const toQueryParams = (
  dict: Record<string, unknown>
): URLSearchParams => {
  const params = new URLSearchParams();
  for (const [key, val] of Object.entries(dict)) {
    params.set(key, String(val));
  }
  return params;
};

export const fetcher: IAxiosAPI = {
  login: (
    data: ILoginData,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<ITokenUser> => {
    return axiosInstance.post(EApiEndpoint.LOGIN, data, {
      extraOptions: {
        auth: false,
        ...options,
      },
    });
  },

  logout: (options?: IAxiosExtraConfigOptions): IResponseData<unknown> => {
    return axiosInstance.post(
      EApiEndpoint.LOGOUT,
      {},
      {
        extraOptions: {
          auth: false,
          ...options,
        },
      }
    );
  },

  refreshToken: (options?: IAxiosExtraConfigOptions): IResponseData<IToken> => {
    return axiosInstance.post(
      EApiEndpoint.REFRESH_TOKEN,
      {},
      {
        extraOptions: {
          ...options,
        },
      }
    );
  },

  changeUserInfo: (
    userId: string,
    data: IUserUpdatable,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<IUserExposedSimple> => {
    const url = EApiEndpoint.USERS_USER.replace(":userId", userId);
    return axiosInstance.put(url, data, {
      extraOptions: {
        ...options,
      },
    });
  },

  changePassword: (
    userId: string,
    password: string,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<IUserExposedSimple> => {
    const url = EApiEndpoint.USERS_USER_PASSWORD.replace(":userId", userId);
    return axiosInstance.put(
      url,
      { password },
      { extraOptions: { ...options } }
    );
  },

  deleteUser: (
    userId: string,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<IUserExposedSimple> => {
    const url = EApiEndpoint.USERS_USER.replace(":userId", userId);
    return axiosInstance.delete(url, {
      extraOptions: {
        ...options,
      },
    });
  },

  getUser: (
    userId: string,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<IUserExposedDetail> => {
    const url = EApiEndpoint.USERS_USER.replace(":userId", userId);
    return axiosInstance.get(url, {
      extraOptions: {
        ...options,
      },
    });
  },

  getUserSeries: (
    userId: string,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<ISeriExposedSimple[]> => {
    const url = EApiEndpoint.USERS_USER_SERIES.replace(":userId", userId);
    return axiosInstance.get(url, {
      extraOptions: {
        ...options,
      },
    });
  },

  searchUsers: (
    query: IUserSearchQuery,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<IUserExposedDetail[]> => {
    const urlSearchParams = toQueryParams(query as Record<string, unknown>);
    return axiosInstance.get(
      EApiEndpoint.USERS + "?" + urlSearchParams.toString(),
      {
        extraOptions: {
          ...options,
        },
      }
    );
  },

  registerUser: (
    data: IAccountRequest,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<IUserExposedSimple | IAccountRequestExposedSimple> => {
    return axiosInstance.post(EApiEndpoint.USERS, data, {
      extraOptions: {
        auth: false,
        ...options,
      },
    });
  },

  confirmAccountRequest: (
    requestId: string,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<IAccountRequestExposedSimple> => {
    const url = EApiEndpoint.REQUESTS_REQUEST.replace(":requestId", requestId);
    return axiosInstance.put(
      url,
      {},
      {
        extraOptions: {
          ...options,
        },
      }
    );
  },

  removeAccountRequest: (
    requestId: string,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<IAccountRequestExposedSimple> => {
    const url = EApiEndpoint.REQUESTS_REQUEST.replace(":requestId", requestId);
    return axiosInstance.delete(url, {
      extraOptions: {
        ...options,
      },
    });
  },

  getAccountRequestList: (
    { limit, skip }: IAccountRequestQuery,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<IAccountRequestExposedDetail[]> => {
    const urlSearchParams = new URLSearchParams();
    if (skip != null) {
      urlSearchParams.set("skip", String(skip));
    }
    if (limit != null) {
      urlSearchParams.set("limit", String(limit));
    }
    return axiosInstance.get(
      EApiEndpoint.REQUESTS + "?" + urlSearchParams.toString(),
      {
        extraOptions: {
          ...options,
        },
      }
    );
  },

  createSeri: (
    data: ISeri,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<ISeriExposedSimple> => {
    return axiosInstance.post(EApiEndpoint.SERIES, data, {
      extraOptions: {
        ...options,
      },
    });
  },

  removeSeri: (
    seri: string,
    removeData?: boolean,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<ISeriExposedSimple> => {
    let url = EApiEndpoint.SERIES_SERI.replace(":seri", seri);
    if (removeData) {
      url += `?removeData=true`;
    }
    return axiosInstance.delete(url, {
      extraOptions: {
        ...options,
      },
    });
  },

  getDetailSeri: (
    seri: string,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<ISeriExposedDetail | null> => {
    const url = EApiEndpoint.SERIES.replace(":seri", seri);
    return axiosInstance.get(url, {
      extraOptions: {
        ...options,
      },
    });
  },

  searchSeri: (
    seriPrefix?: string,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<ISeriExposedDetail[]> => {
    const urlSearchParams = new URLSearchParams();
    if (seriPrefix != null) {
      urlSearchParams.set("seri", String(seriPrefix));
    }
    return axiosInstance.get(
      EApiEndpoint.SERIES + "?" + urlSearchParams.toString(),
      {
        extraOptions: {
          ...options,
        },
      }
    );
  },

  updateSeri: (
    seri: string,
    data: ISeri,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<ISeriExposedSimple> => {
    const url = EApiEndpoint.SERIES_SERI.replace(":seri", seri);
    return axiosInstance.put(url, data, {
      extraOptions: {
        ...options,
      },
    });
  },

  getSeriDataList: async (
    seri: string,
    { from, limit, skip, to }: ISeriDataQuery,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<ISeriDataExposed[]> => {
    const url = EApiEndpoint.SERIES_SERI_DATA.replace(":seri", seri);
    const urlSearchParams = new URLSearchParams();
    if (skip != null) {
      urlSearchParams.set("skip", String(skip));
    }
    if (limit != null) {
      urlSearchParams.set("limit", String(limit));
    }
    if (from != null) {
      urlSearchParams.set("from", String(from));
    }
    if (to != null) {
      urlSearchParams.set("to", String(to));
    }
    const decoded = (await axiosInstance.get(
      url + "?" + urlSearchParams.toString(),
      {
        extraOptions: {
          ...options,
        },
        responseType: "arraybuffer",
      }
    )) as {
      keys: (keyof ISeriDataExposed)[];
      data: unknown[];
    };

    const parseds = decodeSeriDataArray(decoded.keys, decoded.data);
    const now = Date.now();
    let idx = 0;
    for (const p of parseds) {
      p._id = `${now}${idx++}`;
      p.seri = seri;
    }
    return parseds;
  },

  getLatestSeriDataList: (
    options?: IAxiosExtraConfigOptions
  ): IResponseData<ISeriDataExposed[]> => {
    return axiosInstance.get(EApiEndpoint.SERIES_DATA_LATEST, {
      extraOptions: {
        ...options,
      },
    });
  },

  verifyDeleteReauth: (
    password: string,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<{ reauthToken: string; expiresAt: number }> => {
    return axiosInstance.post(
      EApiEndpoint.DATA_DELETE_REAUTH,
      { password },
      { extraOptions: { ...options } }
    );
  },

  countSeriData: (
    seri: string,
    range: { from?: number | null; to?: number | null },
    options?: IAxiosExtraConfigOptions
  ): IResponseData<{
    seri: string;
    count: number;
    from: number | null;
    to: number | null;
  }> => {
    const url = EApiEndpoint.SERIES_SERI_DATA_COUNT.replace(":seri", seri);
    const params = new URLSearchParams();
    if (range.from != null) params.set("from", String(range.from));
    if (range.to != null) params.set("to", String(range.to));
    const qs = params.toString();
    return axiosInstance.get(qs ? `${url}?${qs}` : url, {
      extraOptions: { ...options },
    });
  },

  deleteSeriData: (
    seri: string,
    payload: {
      from?: number | null;
      to?: number | null;
      confirmText: string;
    },
    reauthToken: string,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<{
    seri: string;
    deletedCount: number;
    from: number | null;
    to: number | null;
  }> => {
    const url = EApiEndpoint.SERIES_SERI_DATA.replace(":seri", seri);
    return axiosInstance.delete(url, {
      data: payload,
      headers: {
        "x-reauth-token": reauthToken,
      },
      extraOptions: { ...options },
    });
  },

  createBackup: (
    data: IBackupReportNew,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<IBackupExposedSimple[]> => {
    return axiosInstance.post(EApiEndpoint.BACKUPS, data, {
      extraOptions: {
        ...options,
      },
    });
  },

  getBackup: (
    id: string,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<IBackupExposedDetail> => {
    return axiosInstance.get(
      EApiEndpoint.BACKUPS_BACKUP.replace(":backupId", id),
      {
        extraOptions: {
          ...options,
        },
      }
    );
  },

  getAllBackups: (
    options?: IAxiosExtraConfigOptions
  ): IResponseData<IBackupExposedDetail[]> => {
    return axiosInstance.get(EApiEndpoint.BACKUPS, {
      extraOptions: {
        ...options,
      },
    });
  },

  getBackupDetails: (
    id: string,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<string[]> => {
    return axiosInstance.get(
      EApiEndpoint.BACKUPS_BACKUP_DETAILS.replace(":backupId", id),
      {
        extraOptions: {
          ...options,
        },
      }
    );
  },

  runBackup: (
    id: string,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<unknown> => {
    return axiosInstance.put(
      EApiEndpoint.BACKUPS_BACKUP_RUN.replace(":backupId", id),
      {},
      {
        extraOptions: {
          ...options,
        },
      }
    );
  },

  cancelBackup: (
    id: string,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<IBackupExposedSimple> => {
    return axiosInstance.put(
      EApiEndpoint.BACKUPS_BACKUP_CANCEL.replace(":backupId", id),
      {},
      {
        extraOptions: {
          ...options,
        },
      }
    );
  },

  pendingBackup: (
    id: string,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<IBackupExposedSimple> => {
    return axiosInstance.put(
      EApiEndpoint.BACKUPS_BACKUP_PENDING.replace(":backupId", id),
      {},
      {
        extraOptions: {
          ...options,
        },
      }
    );
  },

  removeBackup: (
    id: string,
    removeFile: boolean,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<IBackupExposedSimple> => {
    return axiosInstance.delete(
      EApiEndpoint.BACKUPS_BACKUP.replace(":backupId", id) +
        `?removeFile=${removeFile ? "true" : "false"}`,
      {
        extraOptions: {
          ...options,
        },
      }
    );
  },

  downloadBackupFile: (
    backupId: string,
    uuid: string,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<Blob> => {
    return axiosInstance.get(
      EApiEndpoint.BACKUPS_BACKUP_FILES_UUID.replace(
        ":backupId",
        backupId
      ).replace(":uuid", uuid),
      {
        responseType: "blob",
        extraOptions: {
          ...options,
        },
      }
    );
  },

  importSeries: (
    data: ISeri[],
    importOptions: IRestoreSeriOptions,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<IRestoreAnalyze> => {
    return axiosInstance.put(
      EApiEndpoint.SERIES,
      {
        data: data,
        options: importOptions,
      },
      {
        extraOptions: {
          ...options,
        },
      }
    );
  },

  importSeriData: (
    data: ISeriData[],
    importOptions: IRestoreSeriDataOptions,
    options?: IAxiosExtraConfigOptions
  ): IResponseData<IRestoreAnalyze> => {
    return axiosInstance.put(
      EApiEndpoint.SERIES_DATA,
      {
        data: data,
        options: importOptions,
      },
      {
        extraOptions: {
          ...options,
        },
      }
    );
  },

  getActivityLogs: (
    query: {
      category?: string;
      severity?: string;
      search?: string;
      from?: number | null;
      to?: number | null;
      skip?: number;
      limit?: number;
    },
    options?: IAxiosExtraConfigOptions
  ) => {
    const params = new URLSearchParams();
    if (query.category) params.set("category", query.category);
    if (query.severity) params.set("severity", query.severity);
    if (query.search) params.set("search", query.search);
    if (query.from != null) params.set("from", String(query.from));
    if (query.to != null) params.set("to", String(query.to));
    if (query.skip != null) params.set("skip", String(query.skip));
    if (query.limit != null) params.set("limit", String(query.limit));
    const qs = params.toString();
    return axiosInstance.get(
      qs ? `${EApiEndpoint.ACTIVITY_LOGS}?${qs}` : EApiEndpoint.ACTIVITY_LOGS,
      { extraOptions: { ...options } }
    );
  },
} as const;
