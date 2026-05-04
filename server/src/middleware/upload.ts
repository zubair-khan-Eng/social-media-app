import multer from "multer";

const memory = multer.memoryStorage();

export const uploadSingleImage = multer({
  storage: memory,
  limits: { fileSize: 10 * 1024 * 1024 },
  fileFilter(_req, file, cb) {
    if (!file.mimetype.startsWith("image/")) {
      cb(new Error("Only image files are allowed"));
      return;
    }
    cb(null, true);
  },
});
