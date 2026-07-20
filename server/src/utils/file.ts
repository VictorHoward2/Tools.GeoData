import { readFileSync } from "fs"

export const readFileContent = (path: string) => readFileSync(path, { encoding: "utf-8" })