export const serializeError = (
  err: unknown,
  properties: string[] = ["name", "message", "stack"],
  flat = true
) => {
  if (err instanceof Error) {
    const object: any = {};
    for (const property of properties) {
      object[property] = (err as any)[property];
    }
    return flat ? JSON.stringify(object) : object;
  }
  return flat
    ? JSON.stringify({ message: String(err) })
    : { message: String(err) };
};
