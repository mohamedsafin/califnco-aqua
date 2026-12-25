"use client";
import { onSnapshot, type Query } from "firebase/firestore";
import { useEffect, useState } from "react";

/**
 * Subscribes to a Firestore query with onSnapshot, so the admin panel never needs a refresh.
 * Pass a memoized query (useMemo) so the subscription isn't recreated every render.
 */
export function useLiveQuery<T>(q: Query) {
  const [state, setState] = useState<{ rows: (T & { id: string })[]; loading: boolean; error: string | null }>({
    rows: [],
    loading: true,
    error: null,
  });

  useEffect(
    () =>
      onSnapshot(
        q,
        (snap) => setState({ rows: snap.docs.map((d) => ({ ...(d.data() as T), id: d.id })), loading: false, error: null }),
        (e) => setState((s) => ({ ...s, loading: false, error: e.message })),
      ),
    [q],
  );

  return state;
}
