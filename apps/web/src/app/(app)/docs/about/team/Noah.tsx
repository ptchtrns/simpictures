import { blurHashToDataURL } from '@/lib/utils/pixelsToBase64';
import NoahBio from '@/markdown/docs/team/noahBio.mdx';
import Image from 'next/image';

const Noah = () => {
  return (
    <div className="flex flex-col sm:flex-row gap-2 sm:gap-8">
      <div className="basis-7/10">
        <NoahBio />
      </div>
      <div className="basis-3/10">
        <Image
          src="https://cdn.simpictures.com/docs/about_noah.jpg"
          unoptimized
          alt="Noah"
          width={500}
          height={500}
          className="w-1/2 mt-2 sm:w-full sm:mt-10 rounded-xl object-cover aspect-square"
          placeholder="blur"
          blurDataURL={blurHashToDataURL(
            'eiJ*9m-SIUNKxu_N%1Rjjuoe-oxaRkaxj[IoI;WBxZayNHRlWBt7oL',
          )} // Generate it here https://rtcd.io/image-blurhash/
        />
      </div>
    </div>
  );
};

export default Noah;
