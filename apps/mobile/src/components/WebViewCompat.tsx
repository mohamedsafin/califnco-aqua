// react-native-webview declares `class WebView<P = undefined> extends Component<WebViewProps & P>`,
// and with the current React types `WebViewProps & undefined` collapses to `never`.
// This re-export restores correct prop + ref typing without changing runtime behaviour.
import type { ComponentType, Ref } from 'react';
import { WebView as RNWebView, type WebViewProps } from 'react-native-webview';

export type WebViewHandle = { injectJavaScript: (script: string) => void; reload: () => void };

export const WebView = RNWebView as unknown as ComponentType<WebViewProps & { ref?: Ref<WebViewHandle> }>;
