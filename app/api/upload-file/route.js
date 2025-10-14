/*import nextConnect from "next-connect";
import multer from "multer";
import path from "path";
import fs from "fs";

// Ensure uploads folder exists
const uploadDir = "./public/uploads";
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

// Multer config
const storage = multer.diskStorage({
  destination: uploadDir,
  filename: (req, file, cb) => {
    cb(null, Date.now() + path.extname(file.originalname));
  },
});

const upload = multer({ storage });

const apiRoute = nextConnect({
  onError(error, req, res) {
    res.status(500).json({ error: `Something went wrong: ${error.message}` });
  },
  onNoMatch(req, res) {
    res.status(405).json({ error: `Method ${req.method} not allowed` });
  },
});

// Middleware to handle file upload
apiRoute.use(upload.single("image"));

// POST /api/upload
apiRoute.post((req, res) => {
  if (!req.file) {
    return res.status(400).json({ error: "No file uploaded." });
  }
  res.status(200).json({ filePath: `/uploads/${req.file.filename}` });
});

export const config = {
  api: {
    bodyParser: false, // Disallow body parsing, so multer can handle it
  },
};

export default apiRoute;
*/
import { NextResponse } from "next/server";
import fs from "fs";
import path from "path";
import Messages from "@/models/Messages";

export async function POST(req) {
  try {
    const formData = await req.formData();
    const file = formData.get("file");

    if (!file) {
      return NextResponse.json({ error: "No file found" }, { status: 400 });
    }

    // Ensure folder exists
    const uploadDir = path.join(process.cwd(), "public", "uploads/chat");
    if (!fs.existsSync(uploadDir)) {
      fs.mkdirSync(uploadDir, { recursive: true });
    }

    // Convert Blob → Buffer
    const buffer = Buffer.from(await file.arrayBuffer());

    // Generate file path
    const fileName = `${Date.now()}-${file.name}`;
    const savePath = path.join(uploadDir, fileName);

    // Save the file
    fs.writeFileSync(savePath, buffer);

    // Public Access URL
    const publicUrl = `/uploads/chat/${fileName}`;
    return NextResponse.json({ fileUrl: publicUrl });
  } catch (error) {
    console.error("Upload error:", error);
    return NextResponse.json({ error: "Upload failed" }, { status: 500 });
  }
}
