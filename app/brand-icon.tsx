import { ImageResponse } from 'next/og';
import { MorwinMark } from './morwin-mark';

export function renderBrandIcon(size: number) {
  return new ImageResponse(
    <div style={{ width: '100%', height: '100%', display: 'flex', alignItems: 'center', justifyContent: 'center', background: '#281b3d' }}>
      <MorwinMark width={Math.round(size * .58)} height={Math.round(size * .435)} />
    </div>,
    { width: size, height: size },
  );
}
