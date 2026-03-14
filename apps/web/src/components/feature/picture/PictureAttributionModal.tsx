import { pgFullPicture } from "@/app/types/data/pgPicture";
import { Button } from "@/components/common/Button";
import Modal from "@/components/common/Modal";
import locationTypeConverter from "@/lib/utils/locationTypeConverter";
import { Dispatch, SetStateAction, useContext } from "react";
import PictureDisplay from "./PictureDisplay";
import ShareLinkComponent from "@/components/common/ShareLinkComponent";
import { ThemedLink } from "@/components/common/ThemedLink";
import downloadFile from "@/lib/utils/downloadFile";
import { faCheck, faDownload } from "@fortawesome/free-solid-svg-icons";
import { AuthContext } from "../auth/AuthWrapper";
import Image from "next/image";
import { pfpWithPreview } from "@/lib/utils/profileImages";
import Link from "next/link";
import { ModalContext } from "@/components/common/ModalWrapper";

const PictureAttributionModal = ({ isOpen, setIsOpen, data }: { isOpen: boolean, setIsOpen: Dispatch<SetStateAction<boolean>>, data: pgFullPicture }) => {
    const { user } = useContext(AuthContext);
    const { resetModals } = useContext(ModalContext);
    return (
        <Modal isOpen={isOpen} setIsOpen={setIsOpen}>
            <h2>Share</h2>
            <div className="w-full lg:w-[80%] mx-auto mb-4 mt-6">
                <PictureDisplay
                    image={data.image}
                    alt={`${data.aircraft_registration || data.aircraft_code} ${locationTypeConverter(data.location_prefix)} ${data.location_airport_icao ?? data.location_string}, screenshot by ${data.user_username}`}
                    aspectRatio={data.aspect_ratio}
                    previewHash={data.preview_hash}
                />
            </div>
            <div className="mt-4">
                <ShareLinkComponent
                    id={data.id.toString()}
                    url={data.is_published ? `https://simpictures.com/picture/${data.id}` : `https://simpictures.com/picture/preview/${data.preview_uuid}`}
                    shareText="Check out this picture!"
                />
            </div>
            <h3 className="mb-2 mt-5">License information</h3>
            {data.usage_outside && (
            <>
                <p className="my-1">
                The image may be copied and distributed for any purpose,
                including commercial use, provided attribution is given. Learn
                more about this license here:{" "}
                <ThemedLink
                    withIcon
                    href="https://creativecommons.org/licenses/by-nd/4.0/"
                    isExternal
                >
                    Creative Commons BY-ND 4.0
                </ThemedLink>
                .
                </p>
                <p className="my-1">
                If you remix, transform, or build upon the image, you may not
                distribute the modified material. Attribution is required, but
                the use of the image does not imply endorsement by the author.
                </p>
                <p className="my-1">
                Here is an example of how you can attribute the author under
                this license:
                </p>
                <p className="my-1 text-sm">
                <i>
                    Picture by {data.user_username} on
                    https://simpictures.com/member/{data.user_username},
                    licensed under Creative Commons BY-ND
                    (https://creativecommons.org/licenses/by-nd/4.0/).
                </i>
                </p>
            </>
            )}
            {!data.usage_outside && (
            <>
                <p className="my-1">
                This image cannot be copied or redistributed without the
                author&apos;s explicit permission. Sharing the URL to the
                image on the website is allowed.
                </p>
            </>
            )}
            {data.usage_outside && (
            <>
                <h3 className="mb-2 mt-5">Download</h3>
                <Button
                onClick={() =>
                    downloadFile(
                    `https://d1ikoftgz8tdc3.cloudfront.net/${data.image}.jpg`,
                    `Picture by ${data.user_username}.jpg`,
                    )
                }
                icon={faDownload}
                text="Download"
                variant="green"
                className="my-2"
                />
                <p className="my-1">
                Please read license information before downloading this image.
                </p>
            </>
            )}
            {user && user.status === "moderator" && (
            <>
                <h3 className="mb-2 mt-5">Info for screeners</h3>
                <p className="my-1">
                Download link:{" "}
                <ThemedLink
                    isExternal
                    withIcon
                    href={`https://d1ikoftgz8tdc3.cloudfront.net/${data.image}.jpg`}
                >
                    https://d1ikoftgz8tdc3.cloudfront.net/{data.image}.jpg
                </ThemedLink>
                </p>
                {data.moderator_username && (
                <div className="py-1 flex items-center gap-2">
                    Screened by{" "}
                    <Link
                    href={"/member/" + data.moderator_username}
                    className="inline-flex items-center gap-2 font-bold"
                    onClick={() => resetModals()}
                    >
                    <div className="size-6 inline-block relative">
                        <Image
                        {...pfpWithPreview(
                            data.moderator_pfp ?? "",
                            data.moderator_pfp_preview_hash,
                        )}
                        fill
                        alt="profile picture"
                        quality={100}
                        className="rounded-full"
                        />
                    </div>
                    {data.moderator_username}
                    </Link>
                </div>
                )}
                <p className="my-1">
                Users allows sharing on social media:{" "}
                {data.user_sharing ? "Yes" : "No"}
                </p>
                <p className="my-1">Moderator notes: {data.notes}</p>
            </>
            )}
            <Button
            text="Ok"
            icon={faCheck}
            onClick={() => setIsOpen(false)}
            variant="blue"
            className="mt-4"
            />
        </Modal>
    );
}

export default PictureAttributionModal;