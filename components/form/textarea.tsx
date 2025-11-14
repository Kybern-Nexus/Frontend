interface TextareaProps {
  placeholder?: string;
  value?: string;
  name?: string;
  rows?: number;
  required?: boolean;
  onChange?: (e: React.ChangeEvent<HTMLTextAreaElement>) => void;
}

export default function TextArea({ placeholder, value, onChange, required, name, rows }: TextareaProps) {
  return (
    <>
      <textarea
        name={name}
        id="message"
        rows={rows}
        placeholder={placeholder}
        value={value}
        required={required}
        onChange={onChange}
        className="w-full jakarta p-4 font-[500] leading-[120%] text-[14px] h-[86px] mt-[5px] text-[#1E1E1E] focus:border-(--secondary-600) border-(--gray-300) border-[1px] rounded-[8px] text-(--gray-700) outline-none text-(--gray-700)"
      ></textarea>
    </>
  );
}
