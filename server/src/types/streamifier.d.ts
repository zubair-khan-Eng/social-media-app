declare module "streamifier" {
  import type { Readable } from "stream";
  export function createReadStream(buffer: Buffer): Readable;
}
