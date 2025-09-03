export default function StyledRadio({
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
    <>
      <label className={`custom-radio flex items-center cursor-pointer`}>
        <input
          type="radio"
          name={name}
          checked={checked}
          onChange={handleChange}
          className={`hidden`}
          value={value}
        />
        <span
          className={`w-6 h-6 inline-block mr-2 with-border-active rounded-full transition duration-100 ease-in-out custom-radio-box ${red && "!border-sp-red-400"}`}
        ></span>
        <span className="">{text}</span>
      </label>
    </>
  );
}
