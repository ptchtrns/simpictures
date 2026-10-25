'use client';

import {
  faRobot,
  faCopy,
  faArrowUpRightFromSquare,
} from '@fortawesome/free-solid-svg-icons';
import { RoundedButton } from '@/components/common/RoundedButton';
import {
  DropdownMenu,
  DropdownMenuTrigger,
  DropdownMenuContent,
  DropdownMenuLinkOption,
  DropdownMenuButtonOption,
} from '@/components/common/Dropdown';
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
}: {
  kind: CustomFieldPromptKind;
  name: string;
  // Uploader-picked flight simulator, added to the addon prompt for context.
  sim?: string;
}) => {
  const prompt = customFieldPrompts[kind]({ name, sim });

  return (
    <span className="inline-flex flex-col align-middle">
      <DropdownMenu>
        <DropdownMenuTrigger
          render={
            <RoundedButton
              size="sm"
              icon={faRobot}
              aria-label={`Look up "${name}" with an assistant`}
            />
          }
        />
        <DropdownMenuContent>
          <DropdownMenuButtonOption
            icon={faCopy}
            text="Copy prompt"
            onClick={() => navigator.clipboard.writeText(prompt)}
          />
          {llmPromptLinks(prompt).map(({ label, href }) => (
            <DropdownMenuLinkOption
              key={label}
              icon={faArrowUpRightFromSquare}
              text={label}
              href={href}
              external
            />
          ))}
        </DropdownMenuContent>
      </DropdownMenu>
    </span>
  );
};

export default LlmPromptMenu;
