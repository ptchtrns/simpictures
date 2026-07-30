import Upload from './Upload';
import {
  ImagePreparationProvider,
  UploadData,
} from './ImagePreparationProvider';

const UploadPage = async ({ uploadData }: { uploadData: UploadData }) => {
  return (
    <ImagePreparationProvider uploadData={uploadData}>
      <Upload />
    </ImagePreparationProvider>
  );
};

export default UploadPage;
