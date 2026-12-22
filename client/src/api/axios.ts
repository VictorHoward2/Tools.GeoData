import axios, { AxiosResponse, InternalAxiosRequestConfig } from "axios";
import { BACKEND_URL } from "../env";
import { EApiEndpoint, Emitter, getDataFromToken } from "../data";
import { toast } from "react-toastify";
import i18n from "../config/i18n";
import { EErrorCode, IToken } from "./data";
import * as msgpack from "@msgpack/msgpack";

export type IResponseData<T> = Promise<T>;

export const WHITE_LIST: EApiEndpoint[] = [
  EApiEndpoint.LOGIN,
  EApiEndpoint.REFRESH_TOKEN,
];

export enum ELoadingType {
  FREEZE = 1,
  LOADER = 2,
  HIDDEN = 3,
}

export interface IRequestError {
  message: string;
  code: EErrorCode;
  data?: {
    target: string;
    reason: string;
  };
  origin: any;
}

export interface IAxiosLoadingOption {
  enabled?: boolean;
  type?: ELoadingType;
}

export interface IAxiosExtraConfigOptions {
  auth?: boolean;
  loading?: IAxiosLoadingOption;
}

export interface IAuthContext {
  accessToken: string | null;
}

export interface ILoadingContext {
  freezeCount: number;
  loaderCount: number;
  hiddenCount: number;
}

/**
 * Emitter
 */
export const axiosEmitter = new Emitter();

export const authContext: IAuthContext = {
  accessToken: null,
};

export const loadingContext: ILoadingContext = {
  freezeCount: 0,
  hiddenCount: 0,
  loaderCount: 0,
};

const updateLoadingContext = (count: number, options?: IAxiosLoadingOption) => {
  const loadingEnabled = options?.enabled !== false;
  const loadingType = options?.type ?? ELoadingType.LOADER;
  if (loadingEnabled) {
    switch (loadingType) {
      case ELoadingType.FREEZE: {
        loadingContext.freezeCount += count;
        break;
      }
      case ELoadingType.LOADER: {
        loadingContext.loaderCount += count;
        break;
      }
      case ELoadingType.HIDDEN: {
        loadingContext.hiddenCount += count;
        break;
      }
    }
  }
  axiosEmitter.emit("loading-context-updated", loadingContext);
};

export const axiosInstance = axios.create({
  baseURL: BACKEND_URL,
  withCredentials: true,
});

// For refresh token
const EXPIRY_BUFFER = 5 * 60; // 5 minute left
let isRefreshing = false;
let waitingQueue: Array<(token: string | null, error?: any) => void> = [];

/**
 * Process the queue
 * @param token
 * @param error
 */
const processQueue = (token: string | null, error?: any) => {
  waitingQueue.forEach((callback) => {
    callback(token, error);
  });

  waitingQueue = [];
};

/**
 * Return decoded if token expired
 * @param token
 * @returns
 */
const isTokenExpiring = (token: string) => {
  if (!token) return null;
  const decoded = getDataFromToken(token);
  const currentTime = Math.floor(Date.now() / 1000);
  return decoded?.exp == null || decoded.exp - currentTime <= EXPIRY_BUFFER
    ? decoded
    : null;
};

// Request interceptor to add Authorization header before sending the request
axiosInstance.interceptors.request.use(
  async (config: InternalAxiosRequestConfig) => {
    /**
     * Loading context
     */
    updateLoadingContext(1, config.extraOptions?.loading);

    /**
     * Clear auth context when logout
     */
    if (config.url === EApiEndpoint.LOGOUT) {
      authContext.accessToken = null;
    }

    /**
     * No need to add authorization header
     */
    if (config.extraOptions?.auth === false) return config;

    /**
     * Check token
     */
    const accessToken = authContext.accessToken;

    /**
     * Access token expired => refresh it
     */
    if (accessToken == null || isTokenExpiring(accessToken)) {
      if (!isRefreshing) {
        isRefreshing = true;
        try {
          /**
           * Call API to update access token
           * New token will be auto set to auth context in response.interceptor.use
           */
          const { accessToken: newAccessToken } = await (axiosInstance.post(
            EApiEndpoint.REFRESH_TOKEN,
            {},
            {
              extraOptions: {
                auth: false,
              },
            }
          ) as IResponseData<IToken>);

          /**
           * Process request on queue
           */
          processQueue(newAccessToken);
          config.headers.Authorization = `Bearer ${newAccessToken}`;
          return config;
        } catch (error) {
          /**
           * All waiting request will be reject
           */
          processQueue(null, error);
          return Promise.reject(error);
        } finally {
          isRefreshing = false;
        }
      } else {
        return new Promise((resolve, reject) => {
          waitingQueue.push((newToken: string | null, error?: any) => {
            if (error || newToken == null) {
              return reject(
                error ?? {
                  response: {
                    status: 401,
                    data: {
                      error: {
                        message: "Unauthorized: Token not found",
                        code: EErrorCode.TOKEN_INVALID,
                      },
                    },
                  },
                }
              );
            } else {
              config.headers.Authorization = `Bearer ${newToken}`;
              return resolve(config);
            }
          });
        });
      }
    } else {
      config.headers.Authorization = `Bearer ${accessToken}`;
      return config;
    }
  },
  (error): Promise<IRequestError> => {
    return Promise.reject({
      message: "axios error",
      code: EErrorCode.AXIOS_ERROR,
      origin: error,
    });
  }
);

axiosInstance.interceptors.response.use(
  (response: AxiosResponse) => {
    /**
     * Loading context
     */
    updateLoadingContext(-1, response.config.extraOptions?.loading);

    const contentType = String(response.headers["content-type"] ?? "");
    // Update auth context
    if (contentType.startsWith("application/json")) {
      const data = response.data?.data;
      const url = response.config.url;
      if (url === EApiEndpoint.LOGIN || url === EApiEndpoint.REFRESH_TOKEN) {
        if (data) {
          authContext.accessToken = data.accessToken;
        }
      }
      if (response.config.responseType === "blob") {
        return response.data;
      }
      return data;
    } else if (contentType.startsWith("application/msgpack")) {
      return msgpack.decode(new Uint8Array(response.data));
    } else {
      return response.data;
    }
  },
  (error): Promise<IRequestError> => {
    /**
     * Loading context
     */
    updateLoadingContext(-1, error?.config?.extraOptions?.loading);

    const resError = error.response?.data?.error;
    if (resError) {
      switch (resError.code as EErrorCode) {
        case EErrorCode.INTERNAL_ERROR: {
          if (!toast.isActive("INVALID_TOKEN_WHILE_REQUEST")) {
            toast.error(i18n.t("error.request.internal-server-error"), {
              position: "top-right",
              autoClose: 3000,
              hideProgressBar: false,
              closeOnClick: true,
              pauseOnHover: true,
              draggable: true,
              theme: "colored",
              toastId: "INVALID_TOKEN_WHILE_REQUEST",
            });
          }
          break;
        }
        case EErrorCode.TOKEN_INVALID:
        case EErrorCode.TOKEN_EXPIRED: {
          axiosEmitter.emit("token-invalid");
          if (!toast.isActive("OUT_OF_LOGIN_SESSION")) {
            toast.error(i18n.t("error.request.out-of-login-session"), {
              position: "top-right",
              autoClose: 3000,
              hideProgressBar: false,
              closeOnClick: true,
              pauseOnHover: true,
              draggable: true,
              theme: "colored",
              toastId: "OUT_OF_LOGIN_SESSION",
            });
          }

          break;
        }
      }

      return Promise.reject({
        ...resError,
        origin: error,
      });
    } else {
      if (!toast.isActive("INVALID_TOKEN_WHILE_REQUEST")) {
        toast.error(i18n.t("error.request.internal-server-error"), {
          position: "top-right",
          autoClose: 3000,
          hideProgressBar: false,
          closeOnClick: true,
          pauseOnHover: true,
          draggable: true,
          theme: "colored",
          toastId: "INVALID_TOKEN_WHILE_REQUEST",
        });
      }
      return Promise.reject({
        message: "axios error",
        code: EErrorCode.AXIOS_ERROR,
        origin: error,
      });
    }
  }
);
