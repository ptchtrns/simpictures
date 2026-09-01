'use client';

import { useRef, useState } from 'react';
import {
  faRobot,
  faCopy,
  faArrowUpRightFromSquare,
} from '@fortawesome/free-solid-svg-icons';
import { RoundedButton } from '@/components/common/RoundedButton';
import {
  StyledDropwdownMenu,
  StyledDropdownMenuLinkOption,
  StyledDropdownMenuButtonOption,
} from '@/components/common/Dropdown';
import useClickOutside from '@/lib/hooks/useClickOutside';
import {
  customFieldPrompts,
  llmPromptLinks,
  type CustomFieldPromptKind,
} from '@/lib/utils/customFieldPrompts';

// Screeners resolve uploader-typed custom fields by asking an LLM to look up
// structured data. This hands over the filled-in prompt, to copy or to open
// straight in a chat assistant.
const LlmPromptMenu = ({
  kind,
  name,
  sim,
  menuId,
}: {
  kind: CustomFieldPromptKind;
  name: string;
  // Uploader-picked flight simulator, added to the addon prompt for context.
  sim?: string;
  menuId: string;
}) => {
  const [showMenu, setShowMenu] = useState(false);
  const buttonRef = useRef(null);
  const menuRef = useRef(null);
  useClickOutside(() => setShowMenu(false), [buttonRef, menuRef]);

  const prompt = customFieldPrompts[kind]({ name, sim });

  return (
    <span className="relative inline-flex flex-col align-middle">
      <RoundedButton
        size="sm"
        icon={faRobot}
        aria-label={`Look up "${name}" with an assistant`}
        aria-haspopup="menu"
        aria-expanded={showMenu}
        aria-controls={menuId}
        onClick={() => setShowMenu(!showMenu)}
        ref={buttonRef}
      />
      <StyledDropwdownMenu
        showMenu={showMenu}
        setShowMenu={setShowMenu}
        ref={menuRef}
        id={menuId}
        triggerRef={buttonRef}
      >
        <StyledDropdownMenuButtonOption
          showMenu={showMenu}
          setShowMenu={setShowMenu}
          icon={faCopy}
          text="Copy prompt"
          onClick={() => navigator.clipboard.writeText(prompt)}
        />
        {llmPromptLinks(prompt).map(({ label, href }) => (
          <StyledDropdownMenuLinkOption
            key={label}
            showMenu={showMenu}
            setShowMenu={setShowMenu}
            icon={faArrowUpRightFromSquare}
            text={label}
            href={href}
            external
          />
        ))}
      </StyledDropwdownMenu>
    </span>
  );
};

export default LlmPromptMenu;
