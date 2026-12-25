// Checkout flow:
//   1. POST /api/orders/create  -> server prices the cart, creates a Razorpay order, saves our order
//   2. Razorpay WebView         -> user pays with a test card / UPI
//   3. POST /api/orders/verify  -> server verifies the signature, marks paid, sends push + email + SMS
import { useState } from 'react';
import type { Address } from '@shared';
import type { RazorpaySession, RazorpaySuccess } from '@/components/RazorpayCheckout';
import { apiPost } from '@/lib/api';
import type { CartLine } from '@/stores/cart';

type CreateResponse = Omit<RazorpaySession, 'orderId'> & { orderId: string; total: number };

export function useCheckout(onPaid: (orderId: string) => void) {
  const [session, setSession] = useState<RazorpaySession | null>(null);
  const [stage, setStage] = useState<'idle' | 'creating' | 'paying' | 'verifying'>('idle');
  const [error, setError] = useState<string | null>(null);

  async function start(lines: CartLine[], address: Address, isBulk = false) {
    setError(null);
    setStage('creating');
    try {
      const res = await apiPost<CreateResponse>('/api/orders/create', { items: lines, address, isBulk });
      setSession(res);
      setStage('paying');
    } catch (e) {
      setError((e as Error).message);
      setStage('idle');
    }
  }

  async function handleSuccess(r: RazorpaySuccess) {
    const orderId = session!.orderId;
    setSession(null);
    setStage('verifying');
    try {
      await apiPost('/api/orders/verify', { orderId, ...r });
      setStage('idle');
      onPaid(orderId);
    } catch (e) {
      setError((e as Error).message);
      setStage('idle');
    }
  }

  function handleDismiss(reason: 'cancelled' | 'failed', message?: string) {
    setSession(null);
    setStage('idle');
    if (reason === 'failed') setError(message ?? 'Payment failed. Please try again.');
  }

  return { session, stage, error, start, handleSuccess, handleDismiss, busy: stage !== 'idle' };
}
