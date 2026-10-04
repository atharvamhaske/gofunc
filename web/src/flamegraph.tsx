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
  const root = profileTree(profile, index);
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
  const height = (blocks.reduce((max, b) => Math.max(max, b.depth), 0) + 1) * 24;
  return (
    <div className="flamegraph">
      <h3 className="subheading">Sampled flamegraph</h3>
      <p>
        Width represents positive sample weight, not chronological duration. Hover for the function
        and weight.
      </p>
      <svg
        role="img"
        aria-label={`Flamegraph of ${profile.types[index]}`}
        viewBox={`0 0 1000 ${height}`}
      >
        {blocks.map(({ node, x, width, depth }, i) => (
          <g key={i}>
            <title>
              {node.name}: {node.value.toLocaleString()} {profile.units[index]}
            </title>
            <rect
              x={x}
              y={height - (depth + 1) * 24}
              width={Math.max(0, width - 0.5)}
              height={23}
              fill={`hsl(0 0% ${86 - (depth % 4) * 7}%)`}
            />
            {width > 65 && (
              <svg
                aria-hidden="true"
                x={x + 3}
                y={height - (depth + 1) * 24}
                width={Math.max(0, width - 6)}
                height={23}
              >
                <text y={16} fontSize={11}>
                  {node.name}
                </text>
              </svg>
            )}
          </g>
        ))}
      </svg>
    </div>
  );
}
