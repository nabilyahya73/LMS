import multer from "multer";
// Configure multer to store uploaded files in memory buffers for cloud storage processing
const storage = multer.memoryStorage();
export const upload = multer({
    storage,
    limits: {
        fileSize: 500 * 1024 * 1024, // Increased to 500MB to accommodate lesson videos
    },
    fileFilter: (req, file, cb) => {
        // Allow both image and video mime types
        if (file.mimetype.startsWith("image/") ||
            file.mimetype.startsWith("video/")) {
            cb(null, true);
        }
        else {
            cb(new Error("Only image and video files are allowed!"));
        }
    },
});
//# sourceMappingURL=multer.js.map