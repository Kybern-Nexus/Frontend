interface TextareaProps {
  placeholder?: string;
  value?: string;
  onChange?: (e: React.ChangeEvent<HTMLTextAreaElement>) => void; 
}

export default function TextArea({ placeholder, value, onChange }: TextareaProps) {
  return (
    <>
      <textarea
        name="message"
        id="message"
        rows={6}
        placeholder={placeholder}
        value={value}
        onChange={onChange}
        required
        className="w-full jakarta p-4 font-[300] leading-[120%] text-[14px] h-[86px] mt-[5px] text-[#1E1E1E] focus:border-(--secondary-600) border-(--gray-300) border-[1px] rounded-[8px] outline-none"
      ></textarea>
    </>
  );
}
