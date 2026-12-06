import { v2 as cloudinary } from 'cloudinary';
import multer from 'multer';

const ALLOWED_IMAGE_MIME_TYPES = [
  'image/jpeg',
  'image/jpg',
  'image/png',
  'image/webp',
  'image/gif',
];

const MAX_FILE_SIZE_BYTES = 5 * 1024 * 1024; // 5 MB

const storage = multer.memoryStorage();

const imageFileFilter = (_req, file, cb) => {
  if (!ALLOWED_IMAGE_MIME_TYPES.includes(file.mimetype)) {
    const error = new Error(
      'Invalid image format. Allowed types: JPEG, PNG, WEBP, GIF.'
    );
    error.statusCode = 400;
    return cb(error, false);
  }
  return cb(null, true);
};

export const uploadSingleImage = multer({
  storage,
  limits: {
    fileSize: MAX_FILE_SIZE_BYTES,
  },
  fileFilter: imageFileFilter,
}).single('image');

const configureCloudinary = () => {
  const {
    CLOUDINARY_CLOUD_NAME,
    CLOUDINARY_API_KEY,
    CLOUDINARY_API_SECRET,
  } = process.env;

  if (!CLOUDINARY_CLOUD_NAME || !CLOUDINARY_API_KEY || !CLOUDINARY_API_SECRET) {
    return false;
  }

  cloudinary.config({
    cloud_name: CLOUDINARY_CLOUD_NAME,
    api_key: CLOUDINARY_API_KEY,
    api_secret: CLOUDINARY_API_SECRET,
  });

  return true;
};

export const uploadImageBuffer = (buffer, folder = 'foodshare/foods') => {
  if (!configureCloudinary()) {
    const error = new Error(
      'Cloudinary credentials are not configured in environment variables.'
    );
    error.statusCode = 500;
    return Promise.reject(error);
  }

  return new Promise((resolve, reject) => {
    const stream = cloudinary.uploader.upload_stream(
      {
        folder,
        resource_type: 'image',
      },
      (error, result) => {
        if (error) {
          const uploadErr = new Error(`Cloudinary upload failed: ${error.message}`);
          uploadErr.statusCode = 502;
          return reject(uploadErr);
        }

        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      }
    );

    stream.end(buffer);
  });
};

export const deleteCloudinaryImage = async (publicId) => {
  if (!publicId || !configureCloudinary()) return;

  try {
    await cloudinary.uploader.destroy(publicId);
  } catch (error) {
    console.warn(`Cloudinary cleanup warning: ${error.message}`);
  }
};

export default cloudinary;
