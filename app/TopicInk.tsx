// Small, two-tone cuts. The counters are transparent so the paper shows through.
const spots = {
  Space: (
    <>
      <g transform="rotate(-26 20 20)">
        <path d="M8 22C6.6 14 12.3 7.8 20.5 8C28.2 8.1 33.4 14.9 31.6 22.1M9.4 26C14.5 34.6 25.8 34.3 30.6 26" />
        <path d="M8.6 17.5C-2 19.1-2.9 24.3 18.9 24.2C41.4 24.1 43.5 19.8 31.7 17.6" />
        <path
          fill="currentColor"
          stroke="none"
          d="M1 20C3.2 22.8 14.3 22.4 20 22.3Q36.9 22.2 39 20C38.9 26.1 1 26.8 1 20ZM24 8.7Q31.4 13.3 28.4 20.8L32.3 20Q33 11 24 8.7ZM30 26L24.3 27.2Q22.4 30.5 16.6 31.6Q25.4 34 30 26Z"
        />
        <path
          strokeWidth="1.65"
          d="M22.7 12.4L25.7 14M21.6 15.6L25.6 17.6M13.1 14.2L12 16.3"
        />
      </g>
      <path
        fill="currentColor"
        stroke="none"
        d="M6 4L7.3 8.2L11 9L7.2 10.2L5.8 14L4.9 10.2L1.6 9L5 8ZM34 26L35.1 29L38.4 30.2L35 31.2L33.8 34.6L33 31L30 30.2L33 29Z"
      />
    </>
  ),
  Animals: (
    <>
      <g transform="rotate(8 20 20)">
        <path
          d="M20 18Q18 11 13.6 8.4M20.5 18Q22.5 10.8 26.1 7.4"
          strokeWidth="1.9"
        />
        <path
          fill="currentColor"
          stroke="none"
          d="M22.1 18C21.9 15 17.5 15.6 17.9 18.2C18.1 20 17 30 20.4 32C22.7 29 21.8 21.4 22.1 18Z"
        />
        <g fill="currentColor" stroke="none" fillRule="evenodd">
          <path d="M17.3 20C16.3 15.2 6.3 4.5 3 7.1C.1 9.4 2.9 19.6 5.1 22.1Q7 24.6 10.4 23.1L17.3 21ZM5.3 10.1Q11.8 13.2 15 19.5Q7 15.7 5.3 10.1ZM5 16Q9 18 10.7 20Q5.3 21.8 5 16Z" />
          <path d="M16.9 22.6C12 22.8 4.4 27.3 7.6 31.2Q8.3 33.1 10.6 32.9Q12.5 35.5 15.1 33.9Q18.4 31.9 16.9 22.6ZM14.7 25.7Q13.6 31.8 10.6 30.6Q8 28.4 14.7 25.7Z" />
          <path d="M23 21C24.2 16 34.1 4.4 37.2 6.7Q40.3 10 35.1 21C33.6 23.8 30.1 23.9 23 21ZM25.6 19.6Q29.5 12.6 34.7 10Q32.5 16.2 25.6 19.6ZM29.6 20Q32.7 16.6 35.1 16Q34.4 21.4 29.6 20Z" />
          <path d="M23 22.6C28 23.1 35.2 25.7 32.8 30.7Q32.4 33.2 30 32.9C28.6 35.1 25.2 34.8 23.9 32.4Q22 29.5 23 22.6ZM25.5 25.4C32.9 28.6 28.9 34.2 25.5 25.4Z" />
        </g>
      </g>
    </>
  ),
  Science: (
    <g transform="rotate(-9 20 21)">
      <path d="M14.6 8H24.5M16.4 8.6L16.1 17L5 31.5Q2.6 35.5 8.5 35.8Q20 36.2 32.2 35.3Q37 35 34 30.3L23.3 16.8L23 8.5" />
      <path
        fill="currentColor"
        fillRule="evenodd"
        stroke="none"
        d="M12.5 24.7C17.3 20.5 21.6 26 28.6 22.9L35 32.4L33 35L7 35L5 32.3ZM13.2 28.6a1.8 1.8 0 1 0 3.6 0a1.8 1.8 0 1 0-3.6 0M21.4 31a1.25 1.25 0 1 0 2.5 0a1.25 1.25 0 1 0-2.5 0"
      />
      <path
        strokeWidth="1.7"
        d="M20.6 12.4L22.6 12.1M20.6 15.7L23 15.4M21.3 19.1L24.4 18.9"
      />
      <circle cx="10.8" cy="12.6" r="2.1" strokeWidth="1.8" />
      <circle cx="26.8" cy="3.5" r="1.7" strokeWidth="1.8" />
      <circle cx="17.6" cy="3.4" r="1.35" fill="currentColor" stroke="none" />
    </g>
  ),
  History: (
    <g transform="rotate(5 20 20)">
      <path d="M14.7 5.2Q17.4 11.6 13.5 14.2C4.6 19.7 10.5 26.9 17.3 32.5L15 36.5L25 36L22.7 32.6C30.4 26.2 35 19.7 26.7 14Q23 11 25.1 5" />
      <path
        strokeWidth="3"
        d="M14.4 9.9C5.6 2.2-.7 13.3 9.1 20.2M25.5 9.4C34.5 2.2 40.2 13 30.6 19.7M13 4.4L26.9 4M14.1 36.3L26 36"
      />
      <path
        fill="currentColor"
        stroke="none"
        d="M15 4.9L24.6 4.5L24 10.4Q19 9.4 15.9 10.6ZM14 13Q20 12 26 12.9L30.4 17.6Q19 16 9.5 18ZM9.5 23.7Q19 22 30.5 23.3L22.1 33.4L17.2 33Z"
      />
      <path
        d="M10.7 19.3L14 22L17 19L20 21.6L23.5 18.6L26 21.6L29.3 19"
        strokeWidth="1.85"
      />
    </g>
  ),
  Earth: (
    <>
      <path d="M2.3 31Q8.1 21 15.8 8.5L22.6 20.3L26.7 15.9L37.8 31.5L2.6 32.2Z" />
      <path
        fill="currentColor"
        stroke="none"
        d="M15.5 9.1L15.5 17.3L13.8 19.8L16.8 21.5L10.5 31.8L16.4 31.4L23.3 20.3ZM26.3 16L28.6 25L26.1 25.8L29.3 31.4L37.5 31.8Z"
      />
      <path
        strokeWidth="1.7"
        d="M9 19.6L12.6 18.1L15 19.6M15.7 31L22.5 20.1M20.2 31L24.2 26.3M23.8 31L25.5 29M5.6 35.2L22 35.1M28.7 34.9L34.5 35"
      />
      <path
        d="M22.8 13.9A6.1 6.1 0 1 1 32 18.8M28 3.1L28 1.7M35.2 6.1L36.8 4.4M37 12L38.4 12.2M21.3 6.4L20.3 5"
        strokeWidth="1.9"
      />
    </>
  ),
  Food: (
    <>
      <path d="M9.8 23C13.9 12 21.1 12.2 26.9 5.9Q23.6 13.9 27.8 20.4" />
      <path
        fill="currentColor"
        stroke="none"
        fillRule="evenodd"
        d="M24 9.5C15.1-1.1 9.8 7.6 2.4 5.7C4.6 11.9 11.8 17 24 9.5ZM7 8Q14 7.4 20.1 9.3Q10.8 10.2 7 8ZM26.9 19.7C39 13.6 42 31.4 31 34.2C22 36.7 14.6 20.2 26.9 19.7ZM21.6 26.9Q21 21.5 25.6 22.5Q23.3 24.5 21.6 26.9Z"
      />
      <path d="M10 22.7C-1.3 17.6.6 35.1 9.3 36.1C19.1 37.3 22.6 18.3 10 22.7Z" />
      <path
        strokeWidth="2.5"
        d="M14.9 27.7Q14.3 32 11.1 32.9M26.6 5.9L29.5 3.1"
      />
      <path strokeWidth="1.7" d="M6 26.6L6.6 25.8M30.3 10.6Q32.9 13 33.3 14" />
    </>
  ),
  Culture: (
    <>
      <path d="M19.7 5.6C12.3 5 3 11.4 2.7 22.1C2.3 35 19 39.5 28.1 32.5Q31.1 30 27.7 27.5C22.6 24.2 26.9 21.5 31.5 22.6C39.9 24.2 35.3 14.4 32.5 12" />
      <path
        fill="currentColor"
        stroke="none"
        d="M16.5 23.5C21.4 23.6 21.7 29.1 17.3 29.8Q11.9 30.6 11.8 32Q10.8 26.7 16.5 23.5ZM21.6 15.1Q32.1.4 36.3 2.5Q38.8 5.2 25.6 18.3Z"
      />
      <path
        d="M21.8 16L16.4 23.8M24.9 18L19 25.2M19.7 20L22.5 22"
        strokeWidth="1.9"
      />
      <g fill="currentColor" stroke="none">
        <circle cx="9" cy="23.4" r="2.7" />
        <circle cx="11.3" cy="15.5" r="2.9" />
        <circle cx="18.1" cy="11.1" r="2.3" />
      </g>
    </>
  ),
};

export default function TopicInk({
  name,
  size = 26,
}: {
  name: string;
  size?: number;
}) {
  const spot = Object.hasOwn(spots, name)
    ? spots[name as keyof typeof spots]
    : null;
  if (!spot) return null;
  return (
    <svg
      aria-hidden="true"
      viewBox="0 0 40 40"
      width={size}
      height={size}
      style={{ width: size, height: size }}
      fill="none"
      stroke="currentColor"
      strokeLinecap="round"
      strokeLinejoin="round"
    >
      <g strokeWidth="2.3">{spot}</g>
    </svg>
  );
}
