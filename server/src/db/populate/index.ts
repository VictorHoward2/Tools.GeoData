import { LoggerService } from "../../services";
import { connectDB } from "..";
import { User } from "../model";
import users from "./users.json";
import { hashText } from "../../utils";

export const runDbInit = async () => {
  connectDB();
  try {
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
