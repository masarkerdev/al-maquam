/**
 * Cloudinary helper — upload images for member photos.
 */
import { v2 as cloudinary } from 'cloudinary';

cloudinary.config({
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME ?? 'dbieox2tu',
  api_key:    process.env.CLOUDINARY_API_KEY    ?? '148813371754839',
  api_secret: process.env.CLOUDINARY_API_SECRET ?? 'ekbaT7mdJWJmrwFlioeejSiLqY4',
});

export async function uploadMemberPhoto(
  fileBuffer: Buffer,
  membershipNo: string,
): Promise<string> {
  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder:         'al-maqam/members',
        public_id:      `member-${membershipNo}`,
        overwrite:      true,
        transformation: [
          { width: 400, height: 400, crop: 'fill', gravity: 'face' },
          { quality: 'auto', fetch_format: 'auto' },
        ],
      },
      (error, result) => {
        if (error) reject(error);
        else resolve(result!.secure_url);
      },
    );
    uploadStream.end(fileBuffer);
  });
}

export async function deleteMemberPhoto(membershipNo: string): Promise<void> {
  await cloudinary.uploader.destroy(`al-maqam/members/member-${membershipNo}`);
}
