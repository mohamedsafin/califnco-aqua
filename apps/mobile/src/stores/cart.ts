// Cart holds only product ids + quantities. Prices are always looked up from live product data
// (and recomputed by the server at checkout), so a stale cart can never charge a wrong price.
import AsyncStorage from '@react-native-async-storage/async-storage';
import { create } from 'zustand';
import { createJSONStorage, persist } from 'zustand/middleware';

export type CartLine = { productId: string; qty: number };

type CartState = {
  lines: CartLine[];
  add: (productId: string, qty?: number) => void;
  setQty: (productId: string, qty: number) => void;
  remove: (productId: string) => void;
  replaceAll: (lines: CartLine[]) => void;
  clear: () => void;
};

export const useCart = create<CartState>()(
  persist(
    (set) => ({
      lines: [],
      add: (productId, qty = 1) =>
        set((s) => {
          const existing = s.lines.find((l) => l.productId === productId);
          return existing
            ? { lines: s.lines.map((l) => (l.productId === productId ? { ...l, qty: l.qty + qty } : l)) }
            : { lines: [...s.lines, { productId, qty }] };
        }),
      setQty: (productId, qty) =>
        set((s) => ({
          lines: qty <= 0 ? s.lines.filter((l) => l.productId !== productId) : s.lines.map((l) => (l.productId === productId ? { ...l, qty } : l)),
        })),
      remove: (productId) => set((s) => ({ lines: s.lines.filter((l) => l.productId !== productId) })),
      replaceAll: (lines) => set({ lines: lines.filter((l) => l.qty > 0) }),
      clear: () => set({ lines: [] }),
    }),
    { name: 'cart', storage: createJSONStorage(() => AsyncStorage) },
  ),
);

export const useCartCount = () => useCart((s) => s.lines.reduce((n, l) => n + l.qty, 0));
