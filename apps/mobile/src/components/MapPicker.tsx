// Free map: Leaflet + OpenStreetMap tiles inside a WebView (no Google key / credit card).
// The page posts {lat,lng} back whenever the pin moves; we reverse-geocode with Nominatim.
import { Ionicons } from '@expo/vector-icons';
import * as Location from 'expo-location';
import { forwardRef, useImperativeHandle, useMemo, useRef, useState } from 'react';
import { ActivityIndicator, Pressable, View } from 'react-native';
import { WebView, type WebViewHandle } from './WebViewCompat';
import { radius, useTheme } from '@/theme';
import { Text } from './ui';

export type LatLng = { lat: number; lng: number };
export type PickedAddress = LatLng & { line: string; city?: string; pincode?: string };
export type MapPickerHandle = { locateMe: () => Promise<void> };

const CHENNAI: LatLng = { lat: 13.0213, lng: 80.2231 }; // Saidapet

function leafletHtml(start: LatLng, tileUrl: string, attribution: string) {
  return `<!doctype html><html><head>
<meta name="viewport" content="width=device-width, initial-scale=1, maximum-scale=1"/>
<link rel="stylesheet" href="https://unpkg.com/leaflet@1.9.4/dist/leaflet.css"/>
<script src="https://unpkg.com/leaflet@1.9.4/dist/leaflet.js"></script>
<style>html,body,#map{margin:0;height:100%;width:100%}
.pin{width:34px;height:34px;border-radius:50% 50% 50% 0;background:#0E7490;transform:rotate(-45deg);border:3px solid #fff;box-shadow:0 4px 12px rgba(0,0,0,.35)}
</style></head><body><div id="map"></div><script>
  var map = L.map('map', { zoomControl: false }).setView([${start.lat}, ${start.lng}], 16);
  L.tileLayer('${tileUrl}', { maxZoom: 19, attribution: '${attribution}' }).addTo(map);
  var icon = L.divIcon({ className: '', html: '<div class="pin"></div>', iconSize: [34, 34], iconAnchor: [17, 34] });
  var marker = L.marker([${start.lat}, ${start.lng}], { draggable: true, icon: icon }).addTo(map);
  function send() { var p = marker.getLatLng(); window.ReactNativeWebView.postMessage(JSON.stringify({ lat: p.lat, lng: p.lng })); }
  marker.on('dragend', send);
  map.on('click', function (e) { marker.setLatLng(e.latlng); send(); });
  window.setPos = function (lat, lng) { marker.setLatLng([lat, lng]); map.flyTo([lat, lng], 17, { duration: 0.8 }); send(); };
  send();
</script></body></html>`;
}

async function reverseGeocode({ lat, lng }: LatLng): Promise<Omit<PickedAddress, 'lat' | 'lng'>> {
  try {
    const res = await fetch(`https://nominatim.openstreetmap.org/reverse?format=jsonv2&lat=${lat}&lon=${lng}&addressdetails=1`, {
      headers: { 'User-Agent': 'CalifncoAquaDemo/1.0', 'Accept-Language': 'en' },
    });
    const j = await res.json();
    const a = j.address ?? {};
    const parts = [a.house_number, a.road, a.neighbourhood ?? a.suburb, a.city ?? a.town ?? a.village, a.postcode].filter(Boolean);
    return { line: parts.join(', ') || j.display_name || `${lat.toFixed(5)}, ${lng.toFixed(5)}`, city: a.city ?? a.town, pincode: a.postcode };
  } catch {
    return { line: `${lat.toFixed(5)}, ${lng.toFixed(5)}` };
  }
}

type Props = { initial?: LatLng; onChange: (a: PickedAddress) => void; height?: number };

export const MapPicker = forwardRef<MapPickerHandle, Props>(function MapPicker({ initial, onChange, height = 280 }, ref) {
  const { colors } = useTheme();
  const web = useRef<WebViewHandle>(null);
  const [resolving, setResolving] = useState(false);
  const [locating, setLocating] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  const html = useMemo(() => {
    const key = process.env.EXPO_PUBLIC_MAPTILER_KEY;
    const tile = key ? `https://api.maptiler.com/maps/streets-v2/{z}/{x}/{y}.png?key=${key}` : 'https://tile.openstreetmap.org/{z}/{x}/{y}.png';
    const attr = key ? '&copy; MapTiler &copy; OpenStreetMap' : '&copy; OpenStreetMap contributors';
    return leafletHtml(initial ?? CHENNAI, tile, attr);
    // Only build once — later moves go through setPos to avoid reloading the map.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  async function locateMe() {
    setLocating(true);
    try {
      const { status } = await Location.requestForegroundPermissionsAsync();
      if (status !== 'granted') return;
      const pos = await Location.getCurrentPositionAsync({ accuracy: Location.Accuracy.Balanced });
      web.current?.injectJavaScript(`window.setPos(${pos.coords.latitude}, ${pos.coords.longitude}); true;`);
    } finally {
      setLocating(false);
    }
  }
  useImperativeHandle(ref, () => ({ locateMe }));

  function onMessage(data: string) {
    const p = JSON.parse(data) as LatLng;
    // Debounce: Nominatim allows ~1 request/second.
    if (timer.current) clearTimeout(timer.current);
    setResolving(true);
    timer.current = setTimeout(async () => {
      const addr = await reverseGeocode(p);
      onChange({ ...p, ...addr });
      setResolving(false);
    }, 700);
  }

  return (
    <View style={{ height, borderRadius: radius.lg, overflow: 'hidden', borderWidth: 1, borderColor: colors.border }}>
      <WebView
        ref={web}
        originWhitelist={['*']}
        source={{ html, baseUrl: 'https://califnco.local/' }}
        onMessage={(e) => onMessage(e.nativeEvent.data)}
        javaScriptEnabled
        nestedScrollEnabled
        style={{ flex: 1 }}
      />
      <Pressable
        onPress={locateMe}
        style={{ position: 'absolute', right: 12, bottom: 12, backgroundColor: colors.card, borderRadius: 24, paddingHorizontal: 14, paddingVertical: 10, flexDirection: 'row', gap: 6, alignItems: 'center', elevation: 4 }}
      >
        {locating ? <ActivityIndicator size="small" color={colors.primary} /> : <Ionicons name="locate" size={18} color={colors.primary} />}
        <Text variant="label" color={colors.primary}>
          Use my location
        </Text>
      </Pressable>
      {resolving ? (
        <View style={{ position: 'absolute', top: 10, alignSelf: 'center', backgroundColor: colors.card, borderRadius: 16, paddingHorizontal: 12, paddingVertical: 6, flexDirection: 'row', gap: 6, alignItems: 'center' }}>
          <ActivityIndicator size="small" color={colors.primary} />
          <Text variant="caption">Finding address…</Text>
        </View>
      ) : null}
    </View>
  );
});
