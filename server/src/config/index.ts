require("dotenv").config();
import _packageJson from "../../package.json";
import _helmetConfig from "./helmet.json";

export { ENV } from "./env";

export const packageJson = _packageJson;
export const helmetConfig = _helmetConfig;
