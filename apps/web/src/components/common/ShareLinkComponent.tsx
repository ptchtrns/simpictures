import { useState, useRef } from 'react';
import { faEnvelope, faLink } from '@fortawesome/free-solid-svg-icons'; // Update this based on your icon library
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
} from '@fortawesome/free-brands-svg-icons';
import { RoundedButton, RoundedButtonLink } from './RoundedButton';
import Input from './Input';

const ShareLinkComponent = ({
  id,
  url,
  shareText = 'Check this out!',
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
      label: 'Share on Facebook',
    },
    {
      href: `https://bsky.app/intent/compose?text=${encodeURIComponent(shareText)} ${url}`,
      icon: faBluesky,
      label: 'Share on Bluesky',
    },
    {
      href: `https://twitter.com/intent/tweet?url=${url}&text=${encodeURIComponent(shareText)}`,
      icon: faTwitter,
      label: 'Share on X (Twitter)',
    },
    {
      href: `https://threads.net/intent/post?text=${encodeURIComponent(shareText)} ${url}`,
      icon: faThreads,
      label: 'Share on Threads',
    },
    {
      href: `https://www.linkedin.com/sharing/share-offsite/?url=${url}`,
      icon: faLinkedin,
      label: 'Share on LinkedIn',
    },
    {
      href: `https://api.whatsapp.com/send?text=${encodeURIComponent(`${shareText}: ${url}`)}`,
      icon: faWhatsapp,
      label: 'Share on WhatsApp',
    },
    {
      href: `https://www.reddit.com/submit?url=${url}&title=${encodeURIComponent(shareText)}`,
      icon: faReddit,
      label: 'Share on Reddit',
    },
    {
      href: `https://t.me/share/url?url=${url}&text=${encodeURIComponent(shareText)}`,
      icon: faTelegram,
      label: 'Share on Telegram',
    },
    {
      href: `https://pinterest.com/pin/create/button/?url=${url}&media=${url}/image.jpg&description=${encodeURIComponent(shareText)}`,
      icon: faPinterest,
      label: 'Share on Pinterest',
    },
    {
      href: `mailto:?subject=${encodeURIComponent(shareText)}&body=${url}`,
      icon: faEnvelope,
      label: 'Share via email',
    },
  ];

  const handleCopyLink = () => {
    navigator.clipboard.writeText(url);
    setDisplayLinkCopiedMessage(true);
  };

  return (
    <>
      <Input
        ref={urlInputRef}
        label={'Address'}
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
        {shareLinks.map(({ href, icon, label }, index) => (
          <RoundedButtonLink
            key={index}
            href={href}
            isExternal
            icon={icon}
            aria-label={label}
          />
        ))}
        <RoundedButton
          icon={faLink}
          onClick={handleCopyLink}
          aria-label="Copy link"
        />
      </div>
    </>
  );
};

export default ShareLinkComponent;
