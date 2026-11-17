import { Tooltip } from '@base-ui/react/tooltip';
import { useMemo, useState } from 'react';
import type { Profile } from './model';

type Node = { name: string; value: number; children: Map<string, Node> };
export function profileTree(profile: Profile, index: number): Node {
  const root: Node = { name: 'All samples', value: 0, children: new Map() };
  for (const sample of profile.samples) {
    const value = sample.values[index] ?? 0;
    if (value <= 0) continue;
    root.value += value;
    let node = root;
    for (const name of [...sample.stack].reverse()) {
      let child = node.children.get(name);
      if (!child) {
        child = { name, value: 0, children: new Map() };
        node.children.set(name, child);
      }
      child.value += value;
      node = child;
    }
  }
  return root;
}

export function Flamegraph({ profile, index }: { profile: Profile; index: number }) {
  const root = useMemo(() => profileTree(profile, index), [profile, index]);
  const [selection, setSelection] = useState<{ root: Node; node: Node }>();
  const selected = selection?.root === root ? selection.node : undefined;
  const unit = profile.units[index] ?? '';
  const weight = (value: number) => {
    if (unit === 'nanoseconds') {
      if (value >= 1e9)
        return `${(value / 1e9).toLocaleString(undefined, { maximumFractionDigits: 2 })} s`;
      if (value >= 1e6)
        return `${(value / 1e6).toLocaleString(undefined, { maximumFractionDigits: 2 })} ms`;
      if (value >= 1e3)
        return `${(value / 1e3).toLocaleString(undefined, { maximumFractionDigits: 2 })} µs`;
      return `${value.toLocaleString()} ns`;
    }
    if (unit === 'bytes') {
      const scale = value >= 1048576 ? 1048576 : value >= 1024 ? 1024 : 1;
      return `${(value / scale).toLocaleString(undefined, { maximumFractionDigits: 2 })} ${scale === 1048576 ? 'MiB' : scale === 1024 ? 'KiB' : 'B'}`;
    }
    return `${value.toLocaleString()} ${unit}`;
  };
  const self = (node: Node) =>
    Math.max(
      0,
      node.value - [...node.children.values()].reduce((sum, child) => sum + child.value, 0),
    );
  const label = (name: string) => name.split('/').at(-1) ?? name;
  const share = (node: Node) => `${((node.value / root.value) * 100).toFixed(1)}%`;
  const colors = ['#bfdbfe', '#99f6e4', '#ddd6fe', '#fde68a', '#fecdd3', '#bae6fd'];
  const color = (name: string) => {
    let hash = 0;
    for (const char of name) hash = (hash * 31 + char.charCodeAt(0)) >>> 0;
    return colors[hash % colors.length];
  };
  const blocks: { node: Node; x: number; width: number; depth: number }[] = [];
  function layout(node: Node, x: number, width: number, depth: number) {
    blocks.push({ node, x, width, depth });
    let offset = x;
    for (const child of [...node.children.values()].sort((a, b) => a.name.localeCompare(b.name))) {
      const childWidth = (width * child.value) / node.value;
      layout(child, offset, childWidth, depth + 1);
      offset += childWidth;
    }
  }
  if (!root.value) return null;
  layout(root, 0, 1000, 0);
  const height = (blocks.reduce((max, b) => Math.max(max, b.depth), 0) + 1) * 34;
  return (
    <section className="flamegraph profile-flame" aria-label="Sampled flamegraph">
      <style>{`
        .profile-flame { margin: 16px 0; padding: 0; border: 0; border-radius: 0; background: #fff; min-width: 0; }
        .profile-flame header { display: flex; flex-wrap: wrap; align-items: center; justify-content: space-between; gap: 8px; }
        .profile-flame h3 { margin: 0; font: 550 14px var(--font-sans); color: #0f172a; }
        .profile-flame header span { color: #475569; font: 12px var(--font-sans); font-variant-numeric: tabular-nums; }
        .profile-flame p { font: 12px/1.6 var(--font-sans); color: #64748b; margin: 6px 0 14px; }
        .profile-flame-scroll { overflow: auto; max-height: 380px; border: 1px solid #e2e8f0; border-radius: 8px; background: #f8fafc; padding: 6px; }
        .profile-flame-scroll:focus-visible { outline: 2px solid #2563eb; outline-offset: 2px; }
        .profile-flame-canvas { position: relative; min-width: 400px; }
        .profile-flame .profile-frame { position: absolute; height: 32px; container-type: inline-size; display: flex; align-items: center; gap: 8px; padding: 0 8px; min-height: 0; border: 1px solid #ffffffb3; border-radius: 4px; overflow: hidden; white-space: nowrap; text-overflow: ellipsis; text-align: left; color: #172554; font: 500 12px/30px var(--font-mono); cursor: pointer; }
        .profile-flame .profile-frame[aria-pressed=true] { box-shadow: inset 0 0 0 2px #1e3a8a; z-index: 2; }
        .profile-frame-name { visibility: hidden; min-width: 0; overflow: hidden; text-overflow: ellipsis; flex: 1; }
        .profile-frame-share { display: none; flex-shrink: 0; font: 500 10px var(--font-sans); color: #334155; font-variant-numeric: tabular-nums; }
        @container (min-width: 56px) { .profile-frame-name { visibility: visible; } }
        @container (min-width: 180px) { .profile-frame-share { display: inline; } }
        .profile-flame-legend { display: flex; gap: 4px; align-items: center; font: 11px var(--font-sans); color: #64748b; margin: 10px 0; }
        .profile-flame-legend i { width: 8px; height: 8px; border-radius: 2px; }
        .profile-flame-legend span { margin-left: 4px; }
        .profile-frame-tooltip dl, .profile-flame-selection dl { display: grid; grid-template-columns: 1fr auto; gap: 6px 16px; margin: 10px 0 0; font: 12px/1.5 var(--font-sans); font-variant-numeric: tabular-nums; }
        .profile-frame-tooltip dt, .profile-flame-selection dt { color: #64748b; }
        .profile-frame-tooltip dd, .profile-flame-selection dd { margin: 0; color: #0f172a; text-align: right; }
        .profile-flame-selection .selection-label { display: block; font: 11px var(--font-sans); color: #64748b; margin-bottom: 6px; }

        .profile-flame .profile-frame:focus-visible { outline: 2px solid #0f172a; outline-offset: -2px; z-index: 1; }
        .profile-frame-tooltip { max-width: min(400px,calc(100vw - 32px)); padding: 12px; border: 1px solid #e2e8f0; border-radius: 8px; background: #fff; box-shadow: 0 4px 16px #0f172a14; color: #334155; font: 12px/1.6 var(--font-sans); overflow-wrap: anywhere; }
        .profile-frame-tooltip strong { display: block; font-family: var(--font-mono); font-weight: 500; color: #0f172a; margin-bottom: 5px; }
        .profile-frame-tooltip span { display: block; font-variant-numeric: tabular-nums; }
        .profile-flame-selection { margin-top: 14px; padding-top: 12px; border-top: 1px solid #e2e8f0; min-height: 60px; }
        .profile-flame-selection strong { display: block; overflow-wrap: anywhere; font: 500 12px/1.6 var(--font-mono); color: #0f172a; }
        .profile-flame-selection p { margin: 4px 0 0; font-variant-numeric: tabular-nums; }
        @media (hover:hover) and (pointer:fine) { .profile-flame .profile-frame:hover { filter: brightness(0.96); } }
      `}</style>
      <header>
        <h3>Sampled flamegraph</h3>
        <span>
          {profile.types[index]?.split('_').join(' ')} · {weight(root.value)}
        </span>
      </header>
      <p>Width shows sample weight, not elapsed time. Select a frame to inspect it.</p>
      <div className="profile-flame-legend">
        {colors.map((fill) => (
          <i key={fill} style={{ background: fill }} aria-hidden="true" />
        ))}
        <span>Colours distinguish functions</span>
      </div>
      <Tooltip.Provider delay={200}>
        <section
          className="profile-flame-scroll"
          aria-label="Scrollable function stacks"
          // biome-ignore lint/a11y/noNoninteractiveTabindex: Keyboard users need to scroll the graph.
          tabIndex={0}
        >
          <div className="profile-flame-canvas" style={{ height }}>
            {blocks.map(({ node, x, width, depth }, i) => (
              <Tooltip.Root key={i}>
                <Tooltip.Trigger
                  className="profile-frame"
                  style={{
                    left: `${x / 10}%`,
                    bottom: depth * 34,
                    width: `${width / 10}%`,
                    background: depth === 0 ? '#e2e8f0' : color(node.name),
                    paddingInline: width < 20 ? 0 : 6,
                  }}
                  aria-label={`${node.name}: ${weight(node.value)}, ${share(node)} of total`}
                  aria-pressed={selected === node}
                  onClick={() => setSelection({ root, node })}
                >
                  {width > 20 && <span className="profile-frame-name">{label(node.name)}</span>}
                  {width > 220 && <span className="profile-frame-share">{share(node)}</span>}
                </Tooltip.Trigger>
                <Tooltip.Portal>
                  <Tooltip.Positioner side="top" sideOffset={8} style={{ zIndex: 100 }}>
                    <Tooltip.Popup className="profile-frame-tooltip">
                      <strong>{node.name}</strong>
                      <span>{share(node)} of total</span>
                      <dl>
                        <dt>Including callees</dt>
                        <dd>{weight(node.value)}</dd>
                        <dt>Self</dt>
                        <dd>{weight(self(node))}</dd>
                      </dl>
                    </Tooltip.Popup>
                  </Tooltip.Positioner>
                </Tooltip.Portal>
              </Tooltip.Root>
            ))}
          </div>
        </section>
      </Tooltip.Provider>
      <div className="profile-flame-selection">
        <span className="selection-label">{selected ? 'Selected frame' : 'Frame details'}</span>
        <strong>{selected?.name ?? 'Select a function to inspect its samples'}</strong>
        {selected && (
          <dl>
            <dt>Including callees</dt>
            <dd>
              {weight(selected.value)} · {share(selected)}
            </dd>
            <dt>Self</dt>
            <dd>{weight(self(selected))}</dd>
          </dl>
        )}
        <p>
          {selected
            ? 'Self excludes samples attributed to called functions.'
            : 'Hover or focus for a preview. Select to keep the details here.'}
        </p>
      </div>
    </section>
  );
}
