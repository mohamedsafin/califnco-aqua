import { View } from 'react-native';
import { ORDER_STATUS_LABELS, type OrderStatus, type ServiceStatus } from '@shared';
import { useTheme } from '@/theme';
import { Text } from './ui';

const ORDER_COLORS: Record<OrderStatus, [string, string]> = {
  pending_payment: ['#F1F5F9', '#64748B'],
  paid: ['#CFFAFE', '#0E7490'],
  confirmed: ['#E0E7FF', '#4338CA'],
  shipped: ['#FEF3C7', '#B45309'],
  delivered: ['#DCFCE7', '#047857'],
  cancelled: ['#FFE4E6', '#BE123C'],
};

const SERVICE_COLORS: Record<ServiceStatus, [string, string]> = {
  open: ['#FEF3C7', '#B45309'],
  assigned: ['#E0E7FF', '#4338CA'],
  completed: ['#DCFCE7', '#047857'],
  cancelled: ['#FFE4E6', '#BE123C'],
};

export function OrderStatusPill({ status }: { status: OrderStatus }) {
  const [bg, fg] = ORDER_COLORS[status];
  return <Pill bg={bg} fg={fg} label={ORDER_STATUS_LABELS[status]} />;
}

export function ServiceStatusPill({ status }: { status: ServiceStatus }) {
  const [bg, fg] = SERVICE_COLORS[status];
  return <Pill bg={bg} fg={fg} label={status[0].toUpperCase() + status.slice(1)} />;
}

function Pill({ bg, fg, label }: { bg: string; fg: string; label: string }) {
  const { isDark } = useTheme();
  return (
    <View style={{ backgroundColor: isDark ? fg + '33' : bg, borderRadius: 999, paddingHorizontal: 10, paddingVertical: 4, alignSelf: 'flex-start' }}>
      <Text variant="caption" color={isDark ? '#fff' : fg} style={{ fontWeight: '700' }}>
        {label}
      </Text>
    </View>
  );
}
