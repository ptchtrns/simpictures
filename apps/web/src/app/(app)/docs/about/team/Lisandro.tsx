import Image from 'next/image';
import LisandroBio from '@/markdown/docs/team/lisandroBio.mdx';
import { blurHashToDataURL } from '@/lib/utils/pixelsToBase64';

const Lisandro = () => {
  return (
    <div className="flex flex-col sm:flex-row gap-2 sm:gap-8">
      <div className="basis-3/10">
        <Image
          src="https://cdn.simpictures.com/docs/about_lisandro.jpg"
          unoptimized
          alt="Lisandro"
          width={500}
          height={500}
          className="w-1/2 mt-2 sm:w-full sm:mt-10 rounded-xl object-cover aspect-square"
          placeholder="blur"
          blurDataURL={blurHashToDataURL(
            'UVF=N,D+%eRQ~UIpxtR+E1t7jGt6Rjt6IVof',
          )} // Generate it here https://rtcd.io/image-blurhash/
        />
      </div>
      <div className="basis-7/10">
        <LisandroBio />
      </div>
    </div>
  );
};

export default Lisandro;
