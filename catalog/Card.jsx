import { useEffect } from '@lynx-js/react';
import './card.css';

export const version = __CATALOG_VERSION__;
const palette =
  version === 'v1'
    ? {
        name: 'Desert sunset',
        colors: ['#45285B', '#984069', '#EA6751', '#FFA65B', '#FFDC94'],
      }
    : {
        name: 'Alpine lake',
        colors: ['#142D54', '#2259A0', '#208BA0', '#78D9BC', '#D6F4BC'],
      };

export default function Card({ onPick, selected }) {
  useEffect(() => {
    NativeModules.bridge.send('catalog-mounted', {
      version,
      palette: palette.name,
    });
  }, []);

  return (
    <view className="card">
      <view className="card-header">
        <text className="palette-title">{palette.name}</text>
        <text className="version">catalog/Card · {version}</text>
      </view>
      <view className="colors">
        {palette.colors.map((color) => (
          <view
            key={color}
            className="swatch"
            bindlayoutchange={(event) => {
              const { width, height, left } = event.detail;
              NativeModules.bridge.send('swatch-layout', {
                color,
                width,
                height,
                left,
              });
            }}
            style={{ backgroundColor: color }}
            bindtap={() => onPick(color)}
          >
            <text className="hex">
              {selected.includes(color) ? '✓ ' : ''}
              {color}
            </text>
          </view>
        ))}
      </view>
    </view>
  );
}
