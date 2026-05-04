import type { Server as IoServer } from "socket.io";

declare global {
  namespace Express {
    interface Application {
      get(name: "io"): IoServer;
      set(name: "io", value: IoServer): this;
    }
  }
}

export {};
