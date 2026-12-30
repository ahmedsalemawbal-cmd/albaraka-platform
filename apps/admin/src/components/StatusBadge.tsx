import { labelOf, toneOf, type OptionMap } from '@albaraka/shared';
import { Badge } from '@albaraka/ui';

export function StatusBadge({ map, value }: { map: OptionMap; value: unknown }) {
  if (value == null || value === '') return <span className="text-stone-400">—</span>;
  const v = String(value);
  return (
    <Badge tone={toneOf(map, v)} dot>
      {labelOf(map, v)}
    </Badge>
  );
}
