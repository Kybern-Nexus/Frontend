import React, { useEffect, useState } from 'react';

export interface Variation {
  name: string;
  values: string[];
}

interface VariationsProps {
  onVariationChange?: (hasValues: boolean) => void;
  variations: Variation[];
  setVariations: (newVariations: Variation[]) => void;
  showVariations: boolean;
  setShowVariations: (show: boolean) => void;
}

export default function Variations({
  onVariationChange,
  variations,
  setVariations,
}: VariationsProps) {
  const [showVariations, setShowVariations] = useState(false);

  //variations change
  useEffect(() => {
    const hasValues = variations.some((v) => v.values.length > 0);
    if (onVariationChange) {
      onVariationChange(hasValues);
    }
  }, [variations, onVariationChange]);

  const handleAddValue = (index: number, e: React.KeyboardEvent<HTMLTextAreaElement>) => {
    if (e.key === 'Enter' && !e.shiftKey) {
      e.preventDefault();
      const input = e.currentTarget.value.trim();
      if (input) {
        const newVariations = [...variations];
        newVariations[index].values.push(input);
        setVariations(newVariations);
        e.currentTarget.value = '';
        autoResize(e.currentTarget);
      }
    }
  };

  const handleRemoveValue = (varIndex: number, valueIndex: number) => {
    const newVariations = [...variations];
    newVariations[varIndex].values.splice(valueIndex, 1);
    setVariations(newVariations);
  };

  const handleRemoveVariation = (index: number) => {
    const newVariations = variations.filter((_, i) => i !== index);
    setVariations(newVariations);
  };

  // auto-resize textarea function
  const autoResize = (el: HTMLTextAreaElement) => {
    el.style.height = 'auto';
    el.style.height = el.scrollHeight + 'px';
  };

  return (
    <div>
      {/* Header */}
      <div className="flex items-center justify-between pt-6">
        <h2 className="text-[16px] font-[500] leading-[20px] text-gray-800">Variations</h2>
        <span
          onClick={() => {
            if (!showVariations) {
              setShowVariations(true);
              if (variations.length === 0) {
                setVariations([
                  { name: 'Size', values: [] },
                  { name: 'Color', values: [] },
                ]);
              }
            } else {
              setShowVariations(false);
            }
          }}
          className="cursor-pointer"
        >
          <svg
            width="25"
            height="24"
            viewBox="0 0 25 24"
            fill="none"
            xmlns="http://www.w3.org/2000/svg"
          >
            <rect x="0.5" width="24" height="24" rx="4" fill="#F0F0F0" />
            <path
              d="M12.4997 7.33325V16.6666M7.83301 11.9999H17.1663"
              stroke="#3A3A3A"
              strokeWidth="1.6"
              strokeLinecap="round"
              strokeLinejoin="round"
            />
          </svg>
        </span>
      </div>

      {/* Variations */}
      {showVariations && (
        <div className="mt-4 space-y-4">
          {variations.map((variation, varIndex) => (
            <div
              key={varIndex}
              className="border-[0.4px] border-(--secondary-300) rounded-[6px] min-h-[80px] p-2 bg-[#fefaf6]"
            >
              {/* Variation title */}
              <div className="flex justify-between items-center mb-2">
                <h3 className="font-[600] text-[14px] leading-[120%] jakarta">{variation.name}</h3>
                <button onClick={() => handleRemoveVariation(varIndex)} className="">
                  <svg
                    width="17"
                    height="17"
                    viewBox="0 0 17 17"
                    fill="none"
                    xmlns="http://www.w3.org/2000/svg"
                  >
                    <path
                      d="M5.00488 11.9953L8.50022 8.49997L11.9955 11.9953M11.9955 5.00464L8.49955 8.49997L5.00488 5.00464"
                      stroke="#4B4B4B"
                      strokeWidth="1.5"
                      strokeLinecap="round"
                      strokeLinejoin="round"
                    />
                  </svg>
                </button>
              </div>

              {/* Variation values */}
              <div className="flex flex-wrap gap-2">
                {variation.values.map((value, valueIndex) => (
                  <span
                    key={valueIndex}
                    className="flex justify-between px-2 h-[25px] items-center bg-white w-[129px] rounded-[4px] text-sm"
                  >
                    {value}
                    <button
                      onClick={() => handleRemoveValue(varIndex, valueIndex)}
                      className="ml-1 text-gray-500 hover:text-red-500"
                    >
                      <svg
                        width="16"
                        height="15"
                        viewBox="0 0 16 15"
                        fill="none"
                        xmlns="http://www.w3.org/2000/svg"
                      >
                        <rect x="0.666016" width="15" height="15" rx="2" fill="#F0F0F0" />
                        <path
                          d="M6 10.243L8.6215 7.6215L11.243 10.243M11.243 5L8.621 7.6215L6 5"
                          stroke="#4B4B4B"
                          strokeWidth="1.5"
                          strokeLinecap="round"
                          strokeLinejoin="round"
                        />
                      </svg>
                    </button>
                  </span>
                ))}

                {/* Textarea */}
                <textarea
                  placeholder={`Add ${variation.name} Enter`}
                  className="border-none jakarta rounded px-2 py-1 text-sm outline-none resize-none min-h-[30px] max-h-[150px] overflow-y-auto"
                  onKeyDown={(e) => handleAddValue(varIndex, e)}
                  onInput={(e) => autoResize(e.currentTarget)}
                />
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
