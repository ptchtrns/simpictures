import Upload from './Upload';
import {
  ImagePreparationProvider,
  UploadData,
} from './ImagePreparationProvider';

const UploadPage = async ({
  initialUploadData,
}: {
  initialUploadData?: UploadData;
}) => {
  return (
    <ImagePreparationProvider initialUploadData={initialUploadData}>
      <Upload />
    </ImagePreparationProvider>
  );
};

export default UploadPage;
