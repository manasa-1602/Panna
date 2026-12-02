export default function BrandLogo({ className = 'w-8 h-8' }) {
  return (
    <svg
      viewBox="0 0 36 36"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="36" height="36" rx="10" className="fill-[#EBF2FE] dark:fill-[#1F2C47]" />
      <path
        d="M9.5 11.5C9.5 10.3954 10.3954 9.5 11.5 9.5H16.5C17.3284 9.5 18 10.1716 18 11V25.5C18 24.9477 17.5523 24.5 17 24.5H11.5C10.3954 24.5 9.5 23.6046 9.5 22.5V11.5Z"
        className="fill-[#5B8DEF] dark:fill-[#7AA6FA]"
      />
      <path
        d="M26.5 11.5C26.5 10.3954 25.6046 9.5 24.5 9.5H19.5C18.6716 9.5 18 10.1716 18 11V25.5C18 24.9477 18.4477 24.5 19 24.5H24.5C25.6046 24.5 26.5 23.6046 26.5 22.5V11.5Z"
        className="fill-[#9C8DF2] dark:fill-[#B2A5FA]"
      />
    </svg>
  );
}
