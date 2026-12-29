import { v2 as cloudinary } from 'cloudinary';
import { env } from '../config/env.js';
import { ApiError } from '../utils/ApiError.js';

let isConfigured = false;

const ensureCloudinaryConfigured = () => {
  if (!env.cloudinary.configured) {
    throw new ApiError(
      503,
      'Profile image storage (Cloudinary) is not configured. Set CLOUDINARY_CLOUD_NAME, CLOUDINARY_API_KEY, and CLOUDINARY_API_SECRET in server/.env.',
    );
  }

  if (!isConfigured) {
    cloudinary.config({
      cloud_name: env.cloudinary.cloudName,
      api_key: env.cloudinary.apiKey,
      api_secret: env.cloudinary.apiSecret,
      secure: true,
    });
    isConfigured = true;
  }
};

export const uploadProfileAvatar = (buffer, userId) => {
  ensureCloudinaryConfigured();

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'campusconnect/avatars',
        public_id: `student_${userId}_${Date.now()}`,
        resource_type: 'image',
        overwrite: true,
        transformation: [
          { width: 400, height: 400, crop: 'fill', gravity: 'face' },
          { quality: 'auto', fetch_format: 'auto' },
        ],
      },
      (error, result) => {
        if (error || !result?.secure_url || !result?.public_id) {
          return reject(new ApiError(502, 'Failed to upload profile image. Please try again.'));
        }
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      },
    );

    uploadStream.end(buffer);
  });
};

export const uploadEventBanner = (buffer, eventId) => {
  ensureCloudinaryConfigured();

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'campusconnect/event-banners',
        public_id: `event_${eventId}_${Date.now()}`,
        resource_type: 'image',
        overwrite: true,
        transformation: [
          { width: 1200, height: 630, crop: 'fill', gravity: 'auto' },
          { quality: 'auto', fetch_format: 'auto' },
        ],
      },
      (error, result) => {
        if (error || !result?.secure_url || !result?.public_id) {
          return reject(new ApiError(502, 'Failed to upload event banner. Please try again.'));
        }
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      },
    );

    uploadStream.end(buffer);
  });
};

export const uploadOpportunityBanner = (buffer, opportunityId) => {
  ensureCloudinaryConfigured();

  return new Promise((resolve, reject) => {
    const uploadStream = cloudinary.uploader.upload_stream(
      {
        folder: 'campusconnect/opportunity-banners',
        public_id: `opportunity_${opportunityId}_${Date.now()}`,
        resource_type: 'image',
        overwrite: true,
        transformation: [
          { width: 1200, height: 630, crop: 'fill', gravity: 'auto' },
          { quality: 'auto', fetch_format: 'auto' },
        ],
      },
      (error, result) => {
        if (error || !result?.secure_url || !result?.public_id) {
          return reject(
            new ApiError(502, 'Failed to upload opportunity banner. Please try again.'),
          );
        }
        return resolve({
          url: result.secure_url,
          publicId: result.public_id,
        });
      },
    );

    uploadStream.end(buffer);
  });
};

export const deleteCloudinaryAsset = async (publicId) => {
  if (!publicId || !env.cloudinary.configured) {
    return { deleted: false };
  }

  ensureCloudinaryConfigured();

  try {
    await cloudinary.uploader.destroy(publicId, { resource_type: 'image' });
    return { deleted: true };
  } catch (error) {
    if (!env.isTest) {
      console.warn('[CampusConnect] Could not remove previous Cloudinary asset:', error.message);
    }
    return { deleted: false };
  }
};

export const deleteProfileAvatar = (publicId) => deleteCloudinaryAsset(publicId);
