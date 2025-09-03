import { useState, useRef } from "react";
import { faEnvelope, faLink } from "@fortawesome/free-solid-svg-icons"; // Update this based on your icon library
import {
  faFacebook,
  faBluesky,
  faTwitter,
  faThreads,
  faLinkedin,
  faWhatsapp,
  faReddit,
  faTelegram,
  faPinterest,
} from "@fortawesome/free-brands-svg-icons";
import {
  RoundedButton,
  RoundedButtonLink,
} from "./styledComponents/RoundedButton";
import StyledInput from "./styledComponents/StyledInput";

const ShareLinkComponent = ({
  id,
  url,
  shareText = "Check this out!",
}: {
  id: string;
  url: string;
  shareText: string;
}) => {
  const urlInputRef = useRef(null);
  const [displayLinkCopiedMessage, setDisplayLinkCopiedMessage] =
    useState(false);

  const shareLinks = [
    {
      href: `https://www.facebook.com/sharer/sharer.php?u=${url}`,
      icon: faFacebook,
    },
    {
      href: `https://bsky.app/intent/compose?text=${encodeURIComponent(shareText)} ${url}`,
      icon: faBluesky,
    },
    {
      href: `https://twitter.com/intent/tweet?url=${url}&text=${encodeURIComponent(shareText)}`,
      icon: faTwitter,
    },
    {
      href: `https://threads.net/intent/post?text=${encodeURIComponent(shareText)} ${url}`,
      icon: faThreads,
    },
    {
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
      icon: faLinkedin,
    },
    {
      href: `https://api.whatsapp.com/send?text=${encodeURIComponent(`${shareText}: ${url}`)}`,
      icon: faWhatsapp,
    },
    {
      href: `https://www.reddit.com/submit?url=${url}&title=${encodeURIComponent(shareText)}`,
      icon: faReddit,
    },
    {
      href: `https://t.me/share/url?url=${url}&text=${encodeURIComponent(shareText)}`,
      icon: faTelegram,
    },
    {
      href: `https://pinterest.com/pin/create/button/?url=${url}&media=${url}/image.jpg&description=${encodeURIComponent(shareText)}`,
      icon: faPinterest,
    },
    {
      href: `mailto:?subject=${encodeURIComponent(shareText)}&body=${url}`,
      icon: faEnvelope,
    },
  ];

  const handleCopyLink = () => {
    navigator.clipboard.writeText(url);
    setDisplayLinkCopiedMessage(true);
  };

  return (
    <>
      <StyledInput
        ref={urlInputRef}
        label={"Address"}
        className="block"
        type="text"
        placeholder="URL"
        id={`URL-${id.toString()}`}
        name="URL"
        value={url}
        icon={faLink}
        onFocus={(e) => {
          e.target.select();
          handleCopyLink();
        }}
        inputMode="none"
        noBottomMargin
      />
      <div className="h-2">
        {displayLinkCopiedMessage && (
          <span className="text-sp-green-400 font-bold">Link copied!</span>
        )}
      </div>
      <div className="mt-4 mb-2">
        <label className="block">Share</label>
      </div>
      <div className="flex gap-2 md:gap-4 flex-wrap">
        {shareLinks.map(({ href, icon }, index) => (
          <RoundedButtonLink key={index} href={href} isExternal icon={icon} />
        ))}
        <RoundedButton icon={faLink} onClick={handleCopyLink} />
      </div>
    </>
  );
};

export default ShareLinkComponent;
