import { Readable } from "stream";
import cloudinary from "../config/cloudinary";
import type { UploadApiResponse } from "cloudinary";

interface UploadResult {
    url: string;
    publicId: string;
    resourceType: string;
    format: string;
    bytes: number;
}

const uploadToCloudinary = async (
    files: Express.Multer.File[],
    folder: string
): Promise<UploadResult[]> => {
    const uploadedFiles = await Promise.all(
        files.map(
            (file) =>
                new Promise<UploadResult>((resolve, reject) => {
                    const uploadStream = cloudinary.uploader.upload_stream(
                        {
                            folder,
                            resource_type: "auto",
                        },
                        (error, result?: UploadApiResponse) => {
                            if (error || !result) {
                                return reject(error || new Error("Upload failed."));
                            }

                            resolve({
                                url: result.secure_url,
                                publicId: result.public_id,
                                resourceType: result.resource_type,
                                format: result.format,
                                bytes: result.bytes,
                            });
                        }
                    );

                    Readable.from(file.buffer).pipe(uploadStream);
                })
        )
    );

    return uploadedFiles;
};

export default uploadToCloudinary;