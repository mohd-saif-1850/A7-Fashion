import multer from "multer";

const storage = multer.memoryStorage();

const fileFilter: multer.Options["fileFilter"] = (
    req,
    file,
    callback
) => {
    if (
        file.mimetype.startsWith("image/") ||
        file.mimetype.startsWith("video/")
    ) {
        return callback(null, true);
    }

    return callback(new Error("Only image and video files are allowed."));
};

const upload = multer({
    storage,
    fileFilter,
    limits: {
        fileSize: 100 * 1024 * 1024,
        files: 10,
    },
});

export const uploadMedia = upload.array("media", 10);