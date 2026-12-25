import { collection, doc, onSnapshot, orderBy, query, where } from 'firebase/firestore';
import { useEffect, useState } from 'react';
import type { Order, ServiceRequest } from '@shared';
import { useAuth } from '@/features/auth/AuthProvider';
import { db } from '@/lib/firebase';

type Live<T> = { data: T; loading: boolean; error: string | null };

/** The signed-in user's orders, newest first, updating live as the admin changes status. */
export function useMyOrders(): Live<Order[]> {
  const { user } = useAuth();
  const [state, setState] = useState<Live<Order[]>>({ data: [], loading: true, error: null });
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'orders'), where('uid', '==', user.uid), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (s) => setState({ data: s.docs.map((d) => d.data() as Order).filter((o) => o.status !== 'pending_payment'), loading: false, error: null }),
      (e) => setState({ data: [], loading: false, error: e.message }),
    );
  }, [user]);
  return state;
}

export function useOrder(orderId: string): Live<Order | null> {
  const [state, setState] = useState<Live<Order | null>>({ data: null, loading: true, error: null });
  useEffect(
    () =>
      onSnapshot(
        doc(db, 'orders', orderId),
        (s) => setState({ data: s.exists() ? (s.data() as Order) : null, loading: false, error: null }),
        (e) => setState({ data: null, loading: false, error: e.message }),
      ),
    [orderId],
  );
  return state;
}

export function useMyServiceRequests(): Live<(ServiceRequest & { id: string })[]> {
  const { user } = useAuth();
  const [state, setState] = useState<Live<(ServiceRequest & { id: string })[]>>({ data: [], loading: true, error: null });
  useEffect(() => {
    if (!user) return;
    const q = query(collection(db, 'serviceRequests'), where('uid', '==', user.uid), orderBy('createdAt', 'desc'));
    return onSnapshot(
      q,
      (s) => setState({ data: s.docs.map((d) => ({ ...(d.data() as ServiceRequest), id: d.id })), loading: false, error: null }),
      (e) => setState({ data: [], loading: false, error: e.message }),
    );
  }, [user]);
  return state;
}
