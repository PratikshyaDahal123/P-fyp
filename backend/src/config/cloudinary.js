import { v2 as cloudinary } from 'cloudinary'
import dotenv from 'dotenv'

// Ensure environment variables are loaded
dotenv.config()

// Log environment variables for debugging
console.log('Cloudinary Config Check:', {
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME || 'MISSING',
  api_key: process.env.CLOUDINARY_API_KEY || 'MISSING',
  api_secret: process.env.CLOUDINARY_API_SECRET ? 'SET (hidden)' : 'MISSING',
  url: process.env.CLOUDINARY_URL ? 'SET (hidden)' : 'MISSING'
});

// Configure Cloudinary with explicit values
const config = {
  cloud_name: process.env.CLOUDINARY_CLOUD_NAME,
  api_key: process.env.CLOUDINARY_API_KEY,
  api_secret: process.env.CLOUDINARY_API_SECRET,
}

// If individual variables are missing, try CLOUDINARY_URL
if (!config.cloud_name || !config.api_key || !config.api_secret) {
  if (process.env.CLOUDINARY_URL) {
    console.log('Using CLOUDINARY_URL for configuration');
    cloudinary.config(process.env.CLOUDINARY_URL);
  } else {
    console.error('❌ Cloudinary configuration is incomplete!');
  }
} else {
  console.log('✅ Cloudinary configured successfully');
  cloudinary.config(config);
}

/**
 * Upload image buffer to Cloudinary
 * @param {Buffer} buffer - Image buffer
 * @param {string} folder - Cloudinary folder name
 * @param {string} publicId - Optional public ID for the image
 * @returns {Promise<{url: string, publicId: string}>}
 */
export const uploadToCloudinary = (buffer, folder = 'nutri-track', publicId = null) => {
  return new Promise((resolve, reject) => {
    // Verify configuration before attempting upload
    const configCheck = cloudinary.config();
    if (!configCheck.cloud_name || !configCheck.api_key || !configCheck.api_secret) {
      console.error('Cloudinary not configured properly:', {
        cloud_name: configCheck.cloud_name || 'MISSING',
        api_key: configCheck.api_key || 'MISSING',
        api_secret: configCheck.api_secret ? 'SET' : 'MISSING'
      });
      return reject(new Error('Cloudinary configuration is incomplete'));
    }

    const uploadOptions = {
      folder,
      resource_type: 'image',
      transformation: [
        { width: 500, height: 500, crop: 'limit' }, // Max dimensions
        { quality: 'auto' },
        { fetch_format: 'auto' }
      ]
    }

    if (publicId) {
      uploadOptions.public_id = publicId
      uploadOptions.overwrite = true
    }

    const uploadStream = cloudinary.uploader.upload_stream(
      uploadOptions,
      (error, result) => {
        if (error) {
          console.error('Cloudinary upload error:', error);
          reject(error)
        } else {
          console.log('✅ Image uploaded successfully to:', result.secure_url);
          resolve({
            url: result.secure_url,
            publicId: result.public_id
          })
        }
      }
    )

    uploadStream.end(buffer)
  })
}

/**
 * Delete image from Cloudinary
 * @param {string} publicId - Cloudinary public ID
 * @returns {Promise<{result: string}>}
 */
export const deleteFromCloudinary = async (publicId) => {
  try {
    const result = await cloudinary.uploader.destroy(publicId)
    return result
  } catch (error) {
    console.error('Error deleting from Cloudinary:', error)
    throw error
  }
}

export default cloudinary
