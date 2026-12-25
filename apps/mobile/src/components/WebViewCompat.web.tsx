// Web build only: react-native-webview has no browser implementation, so render an <iframe>
// with the same surface the app uses (source.html, onMessage, ref.injectJavaScript).
// A small shim gives the page `window.ReactNativeWebView.postMessage`, exactly like on Android,
// so MapPicker (Leaflet) and RazorpayCheckout (checkout.js) work unchanged in the laptop preview.
import { forwardRef, useEffect, useImperativeHandle, useRef } from 'react';
import { View, type StyleProp, type ViewStyle } from 'react-native';

export type WebViewHandle = { injectJavaScript: (script: string) => void; reload: () => void };

// Native-only props (javaScriptEnabled, originWhitelist, …) are accepted by callers via the native typings and ignored here.
type Props = {
  source: { html: string; baseUrl?: string };
  onMessage?: (e: { nativeEvent: { data: string } }) => void;
  style?: StyleProp<ViewStyle>;
};

const SHIM =
  '<script>window.ReactNativeWebView={postMessage:function(d){parent.postMessage({__rnwv:1,data:String(d)},"*")}};</script>';

function withShim(html: string) {
  return /<head[^>]*>/i.test(html) ? html.replace(/<head[^>]*>/i, (m) => m + SHIM) : SHIM + html;
}

export const WebView = forwardRef<WebViewHandle, Props>(function WebView({ source, onMessage, style }, ref) {
  const frame = useRef<HTMLIFrameElement>(null);

  useImperativeHandle(ref, () => ({
    // srcdoc iframes share the parent's origin, so the parent can evaluate code inside them.
    injectJavaScript: (script) => (frame.current?.contentWindow as unknown as { eval?: (s: string) => void })?.eval?.(script),
    reload: () => frame.current?.contentWindow?.location.reload(),
  }));

  useEffect(() => {
    function handle(e: MessageEvent) {
      if (e.source !== frame.current?.contentWindow || !e.data?.__rnwv) return;
      onMessage?.({ nativeEvent: { data: e.data.data } });
    }
    window.addEventListener('message', handle);
    return () => window.removeEventListener('message', handle);
  }, [onMessage]);

  return (
    <View style={[{ flex: 1 }, style]}>
      <iframe ref={frame} srcDoc={withShim(source.html)} style={{ border: 0, width: '100%', height: '100%' }} allow="payment; geolocation" />
    </View>
  );
});
