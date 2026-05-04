import { createServer } from "http";
import { loadEnv } from "./config/env.js";
import { connectDb } from "./config/db.js";
import { createApp } from "./app.js";
import { configureCloudinary, isCloudinaryConfigured } from "./utils/cloudinary.js";
import { attachSocket } from "./socket/socketServer.js";

const env = loadEnv();
configureCloudinary(env);
if (isCloudinaryConfigured(env)) {
  console.log("Cloudinary: configured (image uploads enabled)");
} else {
  console.warn(
    "Cloudinary: NOT configured — set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, CLOUDINARY_API_SECRET in server/.env and restart"
  );
}
const app = createApp(env);
const httpServer = createServer(app);
const io = attachSocket(httpServer, env);
app.set("io", io);

try {
  await connectDb(env.MONGODB_URI);
} catch (e) {
  console.error("MongoDB connection failed", e);
  process.exit(1);
}

httpServer.listen(env.PORT, () => {
  console.log(`API listening on port ${env.PORT}`);
});
