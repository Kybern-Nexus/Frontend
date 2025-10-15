import { BiSquareRounded } from 'react-icons/bi';
import { PiCheckSquareFill } from 'react-icons/pi';
import { MdIndeterminateCheckBox } from 'react-icons/md';

interface CheckboxProps {
  checked?: boolean;
  indeterminate?: boolean; // ✅ Added this line
  onChange?: (event: React.ChangeEvent<HTMLInputElement>) => void;
  checkedClassName?: string;
  uncheckedClassName?: string;
}

const Checkbox = ({
  checked = false,
  indeterminate = false, // ✅ Added default value
  onChange,
  checkedClassName,
  uncheckedClassName,
}: CheckboxProps) => {
  // ✅ Handle click manually (since this is a custom checkbox)
  const handleClick = () => {
    const event = {
      target: { checked: !checked },
    } as React.ChangeEvent<HTMLInputElement>;
    if (onChange) onChange(event);
  };

  return (
    <div onClick={handleClick} className="cursor-pointer">
      {indeterminate ? (
        <MdIndeterminateCheckBox
          className={`h-[20px] w-[20px] text-gray-400 ${checkedClassName}`}
        />
      ) : checked ? (
        <PiCheckSquareFill className={`h-[20px] w-[20px] ${checkedClassName}`} />
      ) : (
        <BiSquareRounded className={`h-[20px] w-[20px] ${uncheckedClassName}`} />
      )}
    </div>
  );
};

export default Checkbox;
