export default function Radio({
  name,
  text,
  value,
  checked,
  onChange,
  red,
}: {
  name: string;
  text: string;
  value: string;
  checked: boolean;
  onChange: (checked: boolean) => void;
  red?: boolean;
}) {
  const handleChange = (event: React.ChangeEvent<HTMLInputElement>) => {
    onChange(event.target.checked);
  };

  return (
    <label className="flex items-center cursor-pointer">
      <input
        type="radio"
        name={name}
        value={value}
        checked={checked}
        onChange={handleChange}
        className="sr-only"
      />
      <span
        className={`
          relative w-6 h-6 inline-block mr-2 shrink-0 rounded-full border border-sp-gray-200 dark:border-sp-gray-600
          transition duration-100 ease-in-out
          ${checked ? 'border-sp-blue-500 bg-sp-blue-400' : ''}
          ${red ? '!border-sp-red-400' : ''}
          flex items-center justify-center
        `}
      >
        {checked && (
          <svg
            className="w-3 h-3 text-white"
            viewBox="0 0 16 16"
            fill="none"
          >
            <circle cx="8" cy="8" r="5" fill="currentColor" />
          </svg>
        )}
      </span>
      <span>{text}</span>
    </label>
  );
}
