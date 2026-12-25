// Razorpay Standard Checkout (checkout.js) inside a WebView — no native SDK needed.
// The server already created the Razorpay order; we only pass its id + the public key id.
// The result is sent back with postMessage and then verified by our server (signature check).
import { Ionicons } from '@expo/vector-icons';
import { useMemo } from 'react';
import { ActivityIndicator, Modal, Pressable, View } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { WebView } from './WebViewCompat';
import { useTheme } from '@/theme';
import { Text } from './ui';

export type RazorpaySession = {
  keyId: string;
  razorpayOrderId: string;
  amount: number; // paise
  currency: string;
  orderId: string;
  prefill: { name: string; email: string; contact: string };
};

export type RazorpaySuccess = { razorpay_payment_id: string; razorpay_order_id: string; razorpay_signature: string };

type Props = {
  session: RazorpaySession | null;
  onSuccess: (r: RazorpaySuccess) => void;
  onDismiss: (reason: 'cancelled' | 'failed', message?: string) => void;
};

export function RazorpayCheckout({ session, onSuccess, onDismiss }: Props) {
  const { colors } = useTheme();
  const insets = useSafeAreaInsets();

  const html = useMemo(() => {
    if (!session) return '';
    const options = {
      key: session.keyId,
      order_id: session.razorpayOrderId,
      amount: session.amount,
      currency: session.currency,
      name: 'Califnco Aqua',
      description: `Order ${session.orderId}`,
      prefill: session.prefill,
      notes: { orderId: session.orderId },
      theme: { color: '#0E7490' },
    };
    return `<!doctype html><html><head><meta name="viewport" content="width=device-width,initial-scale=1"/>
<script src="https://checkout.razorpay.com/v1/checkout.js"></script></head>
<body style="background:#fff;font-family:sans-serif"><script>
  function post(m){ window.ReactNativeWebView.postMessage(JSON.stringify(m)); }
  var o = ${JSON.stringify(options)};
  o.handler = function (r) { post({ type: 'success', data: r }); };
  o.modal = { ondismiss: function () { post({ type: 'dismiss' }); }, confirm_close: true };
  var rzp = new Razorpay(o);
  rzp.on('payment.failed', function (r) { post({ type: 'failed', message: (r.error && r.error.description) || 'Payment failed' }); });
  rzp.open();
</script></body></html>`;
  }, [session]);

  return (
    <Modal visible={!!session} animationType="slide" onRequestClose={() => onDismiss('cancelled')}>
      <View style={{ flex: 1, backgroundColor: '#fff', paddingTop: insets.top }}>
        <View style={{ flexDirection: 'row', alignItems: 'center', padding: 12, gap: 10, borderBottomWidth: 1, borderBottomColor: '#E3EAF0' }}>
          <Pressable onPress={() => onDismiss('cancelled')} hitSlop={10}>
            <Ionicons name="close" size={24} color="#0B1B2B" />
          </Pressable>
          <Ionicons name="lock-closed" size={14} color={colors.success} />
          <Text variant="label" color="#0B1B2B">
            Secure payment · Razorpay (Test mode)
          </Text>
        </View>
        {session ? (
          <WebView
            originWhitelist={['*']}
            source={{ html, baseUrl: 'https://api.razorpay.com/' }}
            javaScriptEnabled
            domStorageEnabled
            setSupportMultipleWindows={false}
            startInLoadingState
            renderLoading={() => <ActivityIndicator style={{ flex: 1 }} color={colors.primary} />}
            onMessage={(e) => {
              const m = JSON.parse(e.nativeEvent.data);
              if (m.type === 'success') onSuccess(m.data);
              else if (m.type === 'failed') onDismiss('failed', m.message);
              else onDismiss('cancelled');
            }}
          />
        ) : null}
      </View>
    </Modal>
  );
}
