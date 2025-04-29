import { useState } from "react";
import { BiSquareRounded } from "react-icons/bi";
import { PiCheckSquareFill} from "react-icons/pi";


const Checkbox  = () => {
     const [isChecked, setIsChecked] = useState(false);
  return (
    <>
      <div
        onClick={() => setIsChecked(!isChecked)}
        className="text-xl cursor-pointer"
      >
        {isChecked ? (
          <PiCheckSquareFill className="h-[20px] w-[20px] text-(--primary-400)"  />
        ) : (
          <BiSquareRounded className="h-[20px] w-[20px] text-(--primary-400)" />
        )}
      </div>
    </>
  );
};
export default Checkbox;
