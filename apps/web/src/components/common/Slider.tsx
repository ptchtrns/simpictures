import { ChangeEvent } from 'react';

interface SliderProps {
  min?: number;
  max?: number;
  step?: number;
  value: number;
  onChange: (value: number) => void;
  label?: string;
}

const Slider = ({
  min = 0,
  max = 100,
  step = 1,
  value,
  onChange,
  label,
}: SliderProps) => {
  const handleChange = (e: ChangeEvent<HTMLInputElement>) => {
    onChange(Number(e.target.value));
  };

  const fillPercentage = ((value - min) / (max - min)) * 100;

  return (
    <div className="flex flex-col w-48">
      <div className="relative w-full h-2 bg-sp-gray-400 rounded-sm mt-1">
        <div
          className="absolute h-2 bg-sp-blue-600 rounded-sm"
          style={{ width: `${fillPercentage}%` }}
        />
        {/* more styles in globals.css at input[type='range']::-webkit-slider-thumb */}
        <input
          type="range"
          min={min}
          max={max}
          step={step}
          value={value}
          onChange={handleChange}
          aria-label={label ?? 'Slider'}
          aria-valuemin={min}
          aria-valuemax={max}
          aria-valuenow={value}
          className="absolute top-0 w-full h-2 bg-transparent appearance-none cursor-pointer pointer-events-auto"
        />
      </div>
    </div>
  );
};

export default Slider;
