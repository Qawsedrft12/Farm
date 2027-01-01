import { useMemo } from 'react';
import { getItemIcon } from '../game/icons';
import { ItemId } from '../game/types';

interface ItemIconProps {
  itemId: ItemId;
  golden?: boolean;
  size?: number;
  className?: string;
}

export function ItemIcon({ itemId, golden = false, size = 36, className = '' }: ItemIconProps) {
  const src = useMemo(() => getItemIcon(itemId, golden), [itemId, golden]);
  return (
    <img
      src={src}
      alt={itemId}
      width={size}
      height={size}
      draggable={false}
      className={`shrink-0 select-none object-contain ${className}`}
      style={{ width: size, height: size }}
    />
  );
}
