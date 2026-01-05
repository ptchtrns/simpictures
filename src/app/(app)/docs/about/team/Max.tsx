import Image from "next/image"
import MaxBio from "@/markdown/docs/team/maxBio.mdx";
import { blurHashToDataURL } from "@/lib/pixelsToBase64";

const Max = () => {
    return (
        <div className="flex flex-col sm:flex-row gsp-2 sm:gap-8">
            <div className="basis-2/5">
                <Image 
                    src="https://dsnlhrsdkgpnq.cloudfront.net/about_max.jpg" 
                    alt="Max" 
                    width={500} 
                    height={500} 
                    className="w-1/2 mt-2 sm:w-full sm:mt-5 with-rounded object-cover aspect-square"
                    placeholder="blur"
                    blurDataURL={blurHashToDataURL("UmHKd;=_NbI;~BxWWWR+X9R*jss.I@R-oKoe")} // Generate it here https://rtcd.io/image-blurhash/
                />
            </div>
            <div className="basis-3/5">
                <MaxBio />
            </div>
        </div>
    )
}

export default Max