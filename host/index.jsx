import '@lynx-js/react/experimental/lazy/import';
import { root, useEffect, useState } from '@lynx-js/react';
import './host.css';

function Host() {
  const [Card, setCard] = useState(null);
  const [selected, setSelected] = useState('');
  const [error, setError] = useState('');

  useEffect(() => {
    'background-only';
    import('catalog/Card')
      .then((module) => {
        NativeModules.bridge.send('catalog-imported', {
          version: module.version,
        });
        setCard(() => module.default);
      })
      .catch((err) => {
        NativeModules.bridge.send('catalog-failed', { reason: String(err) });
        setError(String(err));
      });
  }, []);

  return (
    <view className="host">
      <view className="top">
        <text className="brand">LYNXTRON / MODULE FEDERATION</text>
        <text className="status">
          {error
            ? 'Load failed'
            : Card
              ? '●  Remote loaded'
              : 'Loading remote…'}
        </text>
      </view>
      {error ? <text className="failure">{error}</text> : null}
      {Card ? (
        <Card
          selected={selected}
          onPick={(color) => {
            setSelected(color);
            NativeModules.bridge.send('color-picked', { color });
          }}
        />
      ) : null}
      {Card ? (
        <view className="selection">
          <view
            className="chip"
            style={{ backgroundColor: selected || '#e5e4de' }}
          />
          <text className="picked">
            {selected
              ? 'Host received   ' + selected
              : 'Pick a color to send it to the host'}
          </text>
        </view>
      ) : null}
    </view>
  );
}

root.render(<Host />);
