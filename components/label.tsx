interface LabelProps {
  text?: string;
  hideIcon?: boolean;
}
export default function Label({ text, hideIcon }: LabelProps) {
  return (
    <>
      <label htmlFor="" className="inter text-[14px] leading-[20px] font-[500]">
        {text}
        {!hideIcon && <span className="text-[#db7516] px-[3px]">*</span>}
      </label>
    </>
  );
}
