import path from "path";

export const resolvePath = (...params: string[]): string => {
  let root = path.resolve(__dirname, "../../");
  // When running compiled JS from dist/src/utils
  if (path.basename(root) === "dist") {
    root = path.dirname(root);
  }
  //   Packaged
  if ((process as any).pkg) {
    root = path.dirname(process.execPath);
  }
  return path.resolve(root, ...params);
};
