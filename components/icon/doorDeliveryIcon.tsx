
interface DoorDeliveryIconProps {
  isSelected: boolean;
}

export default function DoorDeliveryIcon({ isSelected }: DoorDeliveryIconProps) {
  return (
    <>
      <svg
        width="32"
        height="32"
        viewBox="0 0 32 32"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
      >
        <rect width="32" height="32" rx="16" fill={isSelected ? '#FBF0E6' : '#F0F0F0'} />
        <path
          d="M16.0003 17.5H16.7503C17.5753 17.5 18.2503 16.825 18.2503 16V8.5H11.5003C10.3753 8.5 9.39281 9.12249 8.88281 10.0375"
          stroke={isSelected ? '#C56205' : '#878787'}
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M8.5 19.75C8.5 20.995 9.505 22 10.75 22H11.5C11.5 21.175 12.175 20.5 13 20.5C13.825 20.5 14.5 21.175 14.5 22H17.5C17.5 21.175 18.175 20.5 19 20.5C19.825 20.5 20.5 21.175 20.5 22H21.25C22.495 22 23.5 20.995 23.5 19.75V17.5H21.25C20.8375 17.5 20.5 17.1625 20.5 16.75V14.5C20.5 14.0875 20.8375 13.75 21.25 13.75H22.2175L20.935 11.5075C20.665 11.0425 20.17 10.75 19.63 10.75H18.25V16C18.25 16.825 17.575 17.5 16.75 17.5H16"
          stroke={isSelected ? '#C56205' : '#878787'}
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M13 23.5C13.8284 23.5 14.5 22.8284 14.5 22C14.5 21.1716 13.8284 20.5 13 20.5C12.1716 20.5 11.5 21.1716 11.5 22C11.5 22.8284 12.1716 23.5 13 23.5Z"
          stroke={isSelected ? '#C56205' : '#878787'}
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M19 23.5C19.8284 23.5 20.5 22.8284 20.5 22C20.5 21.1716 19.8284 20.5 19 20.5C18.1716 20.5 17.5 21.1716 17.5 22C17.5 22.8284 18.1716 23.5 19 23.5Z"
          stroke={isSelected ? '#C56205' : '#878787'}
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M23.5 16V17.5H21.25C20.8375 17.5 20.5 17.1625 20.5 16.75V14.5C20.5 14.0875 20.8375 13.75 21.25 13.75H22.2175L23.5 16Z"
          stroke={isSelected ? '#C56205' : '#878787'}
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M8.5 13H13"
          stroke={isSelected ? '#C56205' : '#878787'}
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M8.5 15.25H11.5"
          stroke={isSelected ? '#C56205' : '#878787'}
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <path
          d="M8.5 17.5H10"
          stroke={isSelected ? '#C56205' : '#878787'}
          strokeWidth="1.4"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    </>
  );
}