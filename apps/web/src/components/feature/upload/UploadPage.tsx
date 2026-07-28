import Upload from './Upload';
import { ImagePreparationProvider } from './ImagePreparationProvider';

const UploadPage = async () => {
  return (
    <ImagePreparationProvider>
      <Upload />
    </ImagePreparationProvider>
  );
};

export default UploadPage;
