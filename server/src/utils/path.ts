import path from "path";

export const resolvePath = (...params: string[]): string => {
  let root = path.resolve(__dirname, "../../");
  //   Packaged
  if ((process as any).pkg) {
    root = path.dirname(process.execPath);
  }
  return path.resolve(root, ...params);
};
