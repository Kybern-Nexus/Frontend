interface LabelProps {
  text?: string;
}
export default function Label({ text }: LabelProps) {
  return (
    <>
      <label
        htmlFor=""
        className="inter text-[14px] leading-[20px] font-[500]"
      >
        {text}<span className="text-[#db7516] px-[3px]">*</span>
      </label>
    </>
  );
}
