import { BiSquareRounded } from 'react-icons/bi';
import { PiCheckSquareFill } from 'react-icons/pi';

interface CheckboxProps {
  checked?: boolean;
  onChange?: () => void;
  checkedClassName?: string;
  uncheckedClassName?: string;
}

const Checkbox = ({
  checked = false,
  onChange,
  checkedClassName,
  uncheckedClassName,
}: CheckboxProps) => {
  return (
    <div onClick={onChange}>
      {checked ? (
        <PiCheckSquareFill className={`h-[20px] w-[20px] ${checkedClassName}`} /> 
      ) : (
        <BiSquareRounded className={`h-[20px] w-[20px] ${uncheckedClassName}`} />
      )}
    </div>
  );
};

export default Checkbox;
