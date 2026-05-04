import "dotenv/config";
import { z } from "zod";

/** Trim; empty string → undefined so missing Cloudinary vars are not confused with set-but-blank. */
function trimCloudinaryOpt(v: unknown): unknown {
  if (typeof v !== "string") return v;
  const t = v.trim();
  return t === "" ? undefined : t;
}

const schema = z.object({
  PORT: z.coerce.number().default(5000),
  NODE_ENV: z.enum(["development", "production", "test"]).default("development"),
  MONGODB_URI: z.string().min(1),
  JWT_SECRET: z.string().min(10),
  JWT_EXPIRES_IN: z.string().default("7d"),
  /** One URL or comma-separated URLs (e.g. http://localhost:5173,https://myapp.vercel.app) */
  CLIENT_URL: z
    .string()
    .min(1)
    .refine(
      (s) =>
        s
          .split(",")
          .map((x) => x.trim())
          .filter(Boolean)
          .every((u) => URL.canParse(u)),
      { message: "CLIENT_URL must be one or more valid comma-separated URLs" }
    ),
  CLOUDINARY_CLOUD_NAME: z.preprocess(trimCloudinaryOpt, z.string().optional()),
  CLOUDINARY_API_KEY: z.preprocess(trimCloudinaryOpt, z.string().optional()),
  CLOUDINARY_API_SECRET: z.preprocess(trimCloudinaryOpt, z.string().optional()),
});

export type Env = z.infer<typeof schema>;

export function loadEnv(): Env {
  const parsed = schema.safeParse(process.env);
  if (!parsed.success) {
    console.error(parsed.error.flatten().fieldErrors);
    throw new Error("Invalid environment variables");
  }
  return parsed.data;
}
