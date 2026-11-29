import type { CustomerOrder, OrderLine } from '../types/order-detail';

export type OrderAgainItem = {
  productId: string;
  name: string;
  image: string | null;
  unitPrice: string;
  qty: number;
};

const previewLimit = 3;

export function latestOrder(orders: CustomerOrder[]): CustomerOrder | null {
  if (orders.length === 0) return null;
  return orders
    .slice()
    .sort((left, right) => right.createdAt.localeCompare(left.createdAt))[0] ?? null;
}

export function orderAgainItems(order: CustomerOrder): OrderAgainItem[] {
  const merged = new Map<string, OrderAgainItem>();
  for (const line of order.lines) {
    const existing = merged.get(line.productId);
    if (existing === undefined) {
      merged.set(line.productId, fromLine(line));
      continue;
    }
    existing.qty += line.qty;
  }
  return [...merged.values()];
}

export function orderAgainPreview(items: OrderAgainItem[]): OrderAgainItem[] {
  return items.slice(0, previewLimit);
}

export function orderAgainUnitCount(items: OrderAgainItem[]): number {
  return items.reduce((total, item) => total + item.qty, 0);
}

function fromLine(line: OrderLine): OrderAgainItem {
  return {
    productId: line.productId,
    name: line.name,
    image: line.image,
    unitPrice: line.unitPrice,
    qty: line.qty,
  };
}
