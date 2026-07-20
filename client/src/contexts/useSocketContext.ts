import { useContext } from "react";
import { SocketContext } from "./SocketContext";

export function useSocketContext() {
  const context = useContext(SocketContext);
  if (context === undefined) {
    throw new Error(
      "useSocketContext must be used within a SocketContextProvider"
    );
  }

  return context;
}
