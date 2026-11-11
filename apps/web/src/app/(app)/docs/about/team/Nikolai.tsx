import Image from 'next/image';
import NikolaiBio from '@/markdown/docs/team/nikolaiBio.mdx';
import { blurHashToDataURL } from '@/lib/utils/pixelsToBase64';

const Nikolai = () => {
  return (
    <div className="flex flex-col sm:flex-row gap-2 sm:gap-8">
      <div className="basis-3/10">
        <Image
          src="https://cdn.simpictures.com/docs/about_nikolai.jpg"
          unoptimized
          alt="Nikolai"
          width={500}
          height={500}
          className="w-1/2 mt-2 sm:w-full sm:mt-10 rounded-xl object-cover aspect-square"
          placeholder="blur"
          blurDataURL={blurHashToDataURL(
            'UVI;bXnhM_sm~qXSR+NGEgoyxtof-pV@nit8',
          )} // Generate it here https://rtcd.io/image-blurhash/
        />
      </div>
      <div className="basis-7/10">
        <NikolaiBio />
      </div>
    </div>
  );
};

export default Nikolai;
