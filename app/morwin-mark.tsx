export function MorwinMark({ width = 32, height = 24 }: { width?: number; height?: number }) {
  return <svg className="morwin-mark" width={width} height={height} viewBox="0 0 240 180" fill="none" aria-hidden="true">
    <path d="M92 20H145C157 20 163 28 157 39L84 157C80 165 74 168 64 168H16C4 168 -1 160 6 150L77 34C82 25 87 20 92 20Z" fill="#9879e8" />
    <path d="M170 75H210C222 75 228 83 222 94L183 156C179 164 173 168 164 168H125C113 168 107 160 113 149L155 89C161 79 164 75 170 75Z" fill="#805acf" />
  </svg>;
}
