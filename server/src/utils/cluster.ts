import cluster from "cluster";
export const getWorker = (index: number) => {
  const workers = Object.values(cluster.workers ?? {});
  return workers[index] ?? null;
};

export const getWorkers = () => {
  const workers = Object.values(cluster.workers ?? {});
  return workers;
};
