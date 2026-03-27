import { requestPresignedUrl } from '@/app/actions/user/requestPresignedUrl';
import { Area } from 'react-easy-crop';

// Only for frontend.
// Uploads an image file to S3 using a presigned URL.
// Returns the UUID of the uploaded image or throws an error.
const uploadImageToS3 = async ({
  file,
  crop,
  imageType,
}: {
  file: File;
  crop: Area;
  imageType: 'picture' | 'avatar' | 'banner';
}) => {
  const presignedUrlResponse = await requestPresignedUrl({
    imageMimeType: file.type,
    crop,
    imageType,
  });

  if (!presignedUrlResponse.success || !presignedUrlResponse.data) {
    throw new Error('Error uploading picture');
  }

  const formData = new FormData();
  Object.entries(presignedUrlResponse.data.fields).forEach(([key, value]) => {
    formData.append(key, value);
  });
  formData.append('file', file);

  const upload = await fetch(presignedUrlResponse.data.presignedUrl, {
    method: 'POST',
    body: formData,
  });

  if (!upload.ok) throw new Error('Error uploading picture');

  return presignedUrlResponse.data.uuid;
};

export default uploadImageToS3;
