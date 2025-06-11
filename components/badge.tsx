export default function Badge() {
  return (
    <>
      <div className="w-[24px] h-[24px] flex items-center justify-center bg-(--secondary-500) rounded-[4px]">
        <span className="text-[16px] font-[600] jakarta leading-[120%] text-white">0</span>
      </div>
    </>
  );
}
