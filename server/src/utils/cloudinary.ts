import { v2 as cloudinary } from "cloudinary";
import streamifier from "streamifier";
import type { Env } from "../config/env.js";

export function configureCloudinary(env: Env): void {
  if (env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET) {
    cloudinary.config({
      cloud_name: env.CLOUDINARY_CLOUD_NAME,
      api_key: env.CLOUDINARY_API_KEY,
      api_secret: env.CLOUDINARY_API_SECRET,
    });
  }
}

export function isCloudinaryConfigured(env: Env): boolean {
  return Boolean(
    env.CLOUDINARY_CLOUD_NAME && env.CLOUDINARY_API_KEY && env.CLOUDINARY_API_SECRET
  );
}

/** Upload image buffer; folder helps organize assets */
export async function uploadImageBuffer(
  buffer: Buffer,
  folder: string,
  transformation: { width?: number; crop?: string; quality?: string }
): Promise<{ url: string; publicId: string }> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: "image",
        transformation: [
          {
            width: transformation.width ?? 1200,
            crop: transformation.crop ?? "limit",
            quality: transformation.quality ?? "auto",
            fetch_format: "auto",
          },
        ],
      },
      (err, result) => {
        if (err || !result) {
          reject(err ?? new Error("Cloudinary upload failed"));
          return;
        }
        resolve({ url: result.secure_url, publicId: result.public_id });
      }
    );
    streamifier.createReadStream(buffer).pipe(uploadStream);
  });
}

export async function deleteCloudinaryAsset(publicId: string): Promise<void> {
  if (!publicId) return;
  await cloudinary.uploader.destroy(publicId);
}
