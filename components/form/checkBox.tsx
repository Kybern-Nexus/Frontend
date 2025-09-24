import { useState } from 'react';
import { BiSquareRounded } from 'react-icons/bi';
import { PiCheckSquareFill } from 'react-icons/pi';

interface CheckboxProps {
  checkedClassName?: string;
  uncheckedClassName?: string;
}

const Checkbox = ({ checkedClassName, uncheckedClassName }: CheckboxProps) => {
  const [isChecked, setIsChecked] = useState(false);

  return (
    <div onClick={() => setIsChecked(!isChecked)} className="text-xl cursor-pointer">
      {isChecked ? (
        <PiCheckSquareFill className={`h-[20px] w-[20px] ${checkedClassName}`} />
      ) : (
        <BiSquareRounded className={`h-[20px] w-[20px] ${uncheckedClassName}`} />
      )}
    </div>
  );
};

export default Checkbox;
