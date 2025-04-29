interface LabelProps {
  text?: string;
}
export default function Label({ text }: LabelProps) {
  return (
    <>
      <label
        htmlFor=""
        className="inter text-[14px] leading-[20px] font-[500] tracking-[14px]"
      >
        {text} <span className="text-[#db7516]">*</span>
      </label>
    </>
  );
}
