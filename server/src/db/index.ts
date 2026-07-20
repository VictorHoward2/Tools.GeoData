import mongoose from "mongoose";
import { ENV } from "../config";
import { LoggerService } from "../services";

export const connectDB = async () => {
  mongoose.connect(ENV.MONGODB_LOCAL_URI);

  const conn = mongoose.connection;

  conn.on("connected", function () {
    LoggerService.instance.info("Database is connected");
  });

  conn.on("disconnected", function () {
    LoggerService.instance.info("Database is disconnected");
  });

  conn.on("error", (error) => {
    LoggerService.instance.error("Database error: " + JSON.stringify(error));
  });
};
