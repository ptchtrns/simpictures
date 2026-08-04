import { FontAwesomeIcon } from '@fortawesome/react-fontawesome';
import { faCircleQuestion } from '@fortawesome/free-solid-svg-icons';
import FormMessage from './FormMessage';
import Tooltip from './Tooltip';

const Radio = ({
  id,
  name,
  text,
  value,
  checked,
  onChange,
  red,
  message,
  required,
  disabled,
  hint,
}: {
  id?: string;
  name: string;
  text: string;
  value: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  red?: boolean;
  message?: string;
  required?: boolean;
  disabled?: boolean;
  hint?: string;
}) => {
  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    onChange(event.target.checked);
  };

  return (
    <div>
      <label className="flex items-center cursor-pointer">
        <input
          type="radio"
          id={id}
          name={name}
          value={value}
          checked={checked}
          onChange={handleChange}
          className="sr-only peer"
          required={required}
          disabled={disabled}
          aria-describedby={message && id ? `${id}-error` : undefined}
        />
        <span
          className={`
            relative w-6 h-6 inline-block mr-2 shrink-0 rounded-full border
            transition duration-100 ease-in-out
            peer-focus-visible:ring-2 peer-focus-visible:ring-sp-blue-400 peer-focus-visible:ring-offset-2 peer-focus-visible:ring-offset-sp-gray-100 dark:peer-focus-visible:ring-offset-sp-gray-900
            peer-disabled:opacity-50 peer-disabled:cursor-not-allowed
            ${checked ? 'border-sp-blue-500 bg-sp-blue-400' : 'border-sp-gray-200 dark:border-sp-gray-600'}
            ${red ? 'border-sp-red-400!' : ''}
          `}
        >
          {checked && (
            <span className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-2.5 h-2.5 rounded-full bg-white" />
          )}
        </span>
        <span>{text}</span>
        {hint && (
          <Tooltip content={hint}>
            <FontAwesomeIcon
              icon={faCircleQuestion}
              className="ml-1.5 cursor-help"
              tabIndex={0}
              aria-label={hint}
              onClick={(e) => {
                e.preventDefault();
                e.stopPropagation();
              }}
            />
          </Tooltip>
        )}
      </label>
      <FormMessage id={message && id ? `${id}-error` : undefined}>
        {message}
      </FormMessage>
    </div>
  );
};

export default Radio;
