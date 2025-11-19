interface PickUpIconProps {
  selected: boolean;
}

export default function PickUpIcon({ selected }: PickUpIconProps) {
  return (
    <svg width="32" height="32" viewBox="0 0 32 32" fill="none" xmlns="http://www.w3.org/2000/svg">
      <rect width="32" height="32" rx="16" fill={selected ? '#FBF0E6' : '#F0F0F0'} />
      <path
        d="M8.5 23.5H23.5"
        stroke={selected ? '#C56205' : '#878787'}
        strokeWidth="1.5"
        strokeLinecap="round"
      />

      <path
        d="M9.21094 23.5009L9.24844 14.4784C9.24844 14.0209 9.46594 13.5859 9.82594 13.3009L15.0759 9.21344C15.6159 8.79344 16.3734 8.79344 16.9209 9.21344L22.1709 13.2934C22.5384 13.5784 22.7484 14.0134 22.7484 14.4784V23.5009"
        stroke={selected ? '#C56205' : '#878787'}
        strokeWidth="1.5"
      />

      <path
        d="M18.625 15.25H13.375C12.7525 15.25 12.25 15.7525 12.25 16.375V23.5H19.75V16.375C19.75 15.7525 19.2475 15.25 18.625 15.25Z"
        stroke={selected ? '#C56205' : '#878787'}
        strokeWidth="1.5"
      />

      <path d="M14.5 19.1875V20.3125" stroke={selected ? '#C56205' : '#878787'} strokeWidth="1.5" />

      <path d="M14.875 12.625H17.125" stroke={selected ? '#C56205' : '#878787'} strokeWidth="1.5" />
    </svg>
  );
}
