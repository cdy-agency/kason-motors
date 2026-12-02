import { v2 as cloudinary } from "cloudinary";

const MAX_IMAGE_SIZE = 8 * 1024 * 1024;
const allowedTypes = new Map([
  [
    "image/jpeg",
    (bytes: Uint8Array) =>
      bytes.length >= 3 &&
      bytes[0] === 0xff &&
      bytes[1] === 0xd8 &&
      bytes[2] === 0xff,
  ],
  [
    "image/png",
    (bytes: Uint8Array) =>
      bytes.length >= 8 &&
      bytes[0] === 0x89 &&
      bytes[1] === 0x50 &&
      bytes[2] === 0x4e &&
      bytes[3] === 0x47 &&
      bytes[4] === 0x0d &&
      bytes[5] === 0x0a &&
      bytes[6] === 0x1a &&
      bytes[7] === 0x0a,
  ],
  [
    "image/webp",
    (bytes: Uint8Array) =>
      bytes.length >= 12 &&
      String.fromCharCode(...bytes.slice(0, 4)) === "RIFF" &&
      String.fromCharCode(...bytes.slice(8, 12)) === "WEBP",
  ],
]);

export class ImageUploadError extends Error {
  constructor(
    message: string,
    readonly status: number,
  ) {
    super(message);
    this.name = "ImageUploadError";
  }
}

export const uploadImageToCloudinary = async (
  file: File,
  folder: string,
) => {
  if (file.size === 0 || file.size > MAX_IMAGE_SIZE) {
    throw new ImageUploadError("Images must be smaller than 8 MB.", 400);
  }

  const verifySignature = allowedTypes.get(file.type);
  if (!verifySignature) {
    throw new ImageUploadError("Use a JPEG, PNG, or WebP image.", 400);
  }

  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!verifySignature(bytes)) {
    throw new ImageUploadError(
      "The selected file contents do not match its image type.",
      400,
    );
  }

  const cloudinaryConfig = {
    cloud_name: process.env.NEXT_CLOUD_NAME,
    api_key: process.env.NEXT_CLOUDINARY_API_KEY,
    api_secret: process.env.NEXT_CLOUDINARY_SECRET,
  };
  if (
    !cloudinaryConfig.cloud_name ||
    !cloudinaryConfig.api_key ||
    !cloudinaryConfig.api_secret
  ) {
    throw new ImageUploadError(
      "Image uploads are temporarily unavailable.",
      503,
    );
  }

  cloudinary.config(cloudinaryConfig);
  const result = await cloudinary.uploader.upload(
    `data:${file.type};base64,${Buffer.from(bytes).toString("base64")}`,
    { folder, resource_type: "image" },
  );

  return result.secure_url;
};
