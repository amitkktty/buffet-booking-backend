// middleware/upload.js
import multer from "multer";
import path from "path";
import fs from "fs";
import { fileURLToPath } from "url";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const upload = (prefix = "file") => {
  const uploadDir = path.join(__dirname, "../uploads");

  // Ensure folder exists
  try {
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
      console.log(`✅ Created uploads folder at: ${uploadDir}`);
    } else {
      console.log(`ℹ️ Upload folder exists: ${uploadDir}`);
    }
  } catch (err) {
    console.error("❌ Failed to create uploads folder:", err);
  }

  const storage = multer.diskStorage({
    destination: (req, file, cb) => {
      cb(null, uploadDir);
    },
    filename: (req, file, cb) => {
      const uniqueName = `${prefix}-${Date.now()}${path.extname(file.originalname)}`;
      cb(null, uniqueName);
    },
  });

  const fileFilter = (req, file, cb) => {
    const allowed = /jpeg|jpg|png/;
    const isValid =
      allowed.test(path.extname(file.originalname).toLowerCase()) &&
      allowed.test(file.mimetype);
    cb(null, isValid);
  };

  return multer({
    storage,
    fileFilter,
    // limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  });
};

export default upload;
