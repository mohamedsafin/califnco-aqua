// The catalog is small (55 items), so we subscribe once and keep it in memory.
// Every screen reads from here: instant navigation, live stock/price updates.
import { collection, onSnapshot } from 'firebase/firestore';
import { createContext, useContext, useEffect, useMemo, useState } from 'react';
import type { Product } from '@shared';
import { db } from '@/lib/firebase';

type ProductsState = {
  products: Product[];
  byId: Record<string, Product>;
  loading: boolean;
  error: string | null;
};

const Ctx = createContext<ProductsState>({ products: [], byId: {}, loading: true, error: null });

export function ProductsProvider({ children }: { children: React.ReactNode }) {
  const [products, setProducts] = useState<Product[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(
    () =>
      onSnapshot(
        collection(db, 'products'),
        (snap) => {
          setProducts(snap.docs.map((d) => ({ ...(d.data() as Product), id: d.id })));
          setLoading(false);
          setError(null);
        },
        (e) => {
          setError(e.message);
          setLoading(false);
        },
      ),
    [],
  );

  const value = useMemo(
    () => ({ products, byId: Object.fromEntries(products.map((p) => [p.id, p])), loading, error }),
    [products, loading, error],
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

export const useProducts = () => useContext(Ctx);
