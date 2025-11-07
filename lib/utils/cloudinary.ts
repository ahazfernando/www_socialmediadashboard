/**
 * Cloudinary utility functions for image handling
 *
 * Setup: Add NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME to .env.local
 */

// Get Cloudinary cloud name from environment
const getCloudinaryCloudName = () => {
  const cloudName = process.env.NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME;
  if (!cloudName) {
    console.warn('⚠️ NEXT_PUBLIC_CLOUDINARY_CLOUD_NAME not set in environment variables');
    return null;
  }
  return cloudName;
};

/**
 * Construct Cloudinary URL for an image
 * @param mediaId - The Cloudinary media ID (public_id)
 * @param transformations - Optional transformations (width, height, quality, etc.)
 * @returns Full Cloudinary URL or null if cloud name not configured
 */
export const getCloudinaryUrl = (
  mediaId: string,
  transformations?: {
    width?: number;
    height?: number;
    crop?: 'fill' | 'fit' | 'scale' | 'crop' | 'thumb' | 'limit';
    quality?: 'auto' | number;
    format?: 'auto' | 'jpg' | 'png' | 'webp';
  }
): string | null => {
  const cloudName = getCloudinaryCloudName();
  if (!cloudName || !mediaId) return null;

  // Build transformation string
  const transforms: string[] = [];

  if (transformations) {
    if (transformations.width) transforms.push(`w_${transformations.width}`);
    if (transformations.height) transforms.push(`h_${transformations.height}`);
    if (transformations.crop) transforms.push(`c_${transformations.crop}`);
    if (transformations.quality) transforms.push(`q_${transformations.quality}`);
    if (transformations.format) transforms.push(`f_${transformations.format}`);
  }

  const transformString = transforms.length > 0 ? `${transforms.join(',')}/` : '';

  return `https://res.cloudinary.com/${cloudName}/image/upload/${transformString}${mediaId}`;
};

/**
 * Get optimized thumbnail URL for post cards
 */
export const getPostThumbnailUrl = (mediaId: string): string | null => {
  return getCloudinaryUrl(mediaId, {
    width: 600,
    height: 400,
    crop: 'fill',
    quality: 'auto',
    format: 'auto',
  });
};

/**
 * Validate Cloudinary media ID format
 * @param mediaId - The media ID to validate
 * @returns true if valid format
 */
export const isValidCloudinaryMediaId = (mediaId: string): boolean => {
  if (!mediaId || typeof mediaId !== 'string') return false;

  // Basic validation: should not be empty and not contain invalid characters
  const validPattern = /^[a-zA-Z0-9_\-\/]+$/;
  return validPattern.test(mediaId.trim());
};

/**
 * Extract media ID from Cloudinary URL or format (helper for admin input)
 * @param url - Full Cloudinary URL, media ID, or media ID with version
 * @returns Extracted media ID without version prefix
 */
export const extractMediaId = (url: string): string => {
  if (!url) return '';

  let mediaId = url.trim();

  // If it's a full Cloudinary URL, extract the path after 'upload'
  if (mediaId.includes('cloudinary.com')) {
    try {
      const urlObj = new URL(mediaId);
      const pathParts = urlObj.pathname.split('/').filter(p => p);

      // Find 'upload' in path
      const uploadIndex = pathParts.indexOf('upload');
      if (uploadIndex === -1) return mediaId;

      // Everything after 'upload'
      const afterUpload = pathParts.slice(uploadIndex + 1);

      // Skip transformation parameters (contain commas or multiple underscores)
      const mediaIdParts = afterUpload.filter(part => {
        // Skip if it looks like transformation params (w_100,h_100 or c_fill)
        return !(part.includes(',') || (part.includes('_') && part.split('_').length > 2));
      });

      mediaId = mediaIdParts.join('/');
    } catch (error) {
      console.error('Error parsing Cloudinary URL:', error);
      // Continue with original value
    }
  }

  // Remove version prefix if present (v1234567890/)
  // Version format: v{timestamp}/
  mediaId = mediaId.replace(/^v\d+\//, '');

  // Remove file extension
  mediaId = mediaId.replace(/\.(jpg|jpeg|png|gif|webp|svg|bmp)$/i, '');

  return mediaId;
};
