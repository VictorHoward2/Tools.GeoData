import { IAxiosExtraConfigOptions } from "./src/api/axios";

declare module "axios" {
  export interface AxiosRequestConfig {
    extraOptions?: IAxiosExtraConfigOptions;
  }
}

export {};
