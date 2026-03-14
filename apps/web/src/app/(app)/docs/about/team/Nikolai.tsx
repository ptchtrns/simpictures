import Image from "next/image"
import NikolaiBio from "@/markdown/docs/team/nikolaiBio.mdx";
import { blurHashToDataURL } from "@/lib/utils/pixelsToBase64";

const Nikolai = () => {
    return (
        <div className="flex flex-col sm:flex-row gsp-2 sm:gap-8">
            <div className="basis-2/5">
                <Image 
                    src="https://dsnlhrsdkgpnq.cloudfront.net/about_nikolai.jpg" 
                    alt="Nikolai" 
                    width={500} 
                    height={500} 
                    className="w-1/2 mt-2 sm:w-full sm:mt-5 rounded-xl object-cover aspect-square"
                    placeholder="blur"
                    blurDataURL={blurHashToDataURL("UVI;bXnhM_sm~qXSR+NGEgoyxtof-pV@nit8")} // Generate it here https://rtcd.io/image-blurhash/
                />
            </div>
            <div className="basis-3/5">
                <NikolaiBio />
            </div>
        </div>
    )
}

export default Nikolai