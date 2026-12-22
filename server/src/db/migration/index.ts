import { LoggerService } from "../../services";
import { connectDB } from "..";
import { User } from "../model";
import { hashText, resolvePath, serializeError } from "../../utils";
import fs from "fs";
import { IUser } from "../../data";

export const getMigrationData = async <T>(name: string): Promise<T[]> => {
  const filePath: string = resolvePath("migration-data", name + ".json");
  if (fs.existsSync(filePath)) {
    try {
      const content = fs.readFileSync(filePath, "utf8");
      return JSON.parse(content) as T[];
    } catch (error) {
      LoggerService.instance.error(
        "An error occurred while reading migration data from " +
          filePath +
          serializeError(error)
      );
      return [];
    }
  } else {
    LoggerService.instance.error("No migration data at path " + filePath);
    return [];
  }
};

export const runDbInit = async () => {
  connectDB();
  try {
    const users: IUser[] = await getMigrationData("users");
    for (const user of users) {
      const userDB = await User.findOneByUsername(user.username);
      if (userDB == null) {
        const newUser = new User(user);
        newUser.password = hashText(user.password);
        await newUser.save();
        LoggerService.instance.info("Initialed " + user.username);
      }
    }
  } catch (error) {
    console.log(error);
  }
};
