import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors, shadows } from '../config/theme';
import { CashIcon, LocationIcon, MopedIcon, PhoneIcon } from './Icons';
import { Order } from '../types';

interface PriorityOrderCardProps {
  order: Order;
  onStartRoute: (order: Order) => void;
  onCallCustomer: (phone: string) => void;
  onCallKitchen: () => void;
}

export function PriorityOrderCard({
  order,
  onStartRoute,
  onCallCustomer,
  onCallKitchen,
}: PriorityOrderCardProps) {
  const cashPaymentWith = order.cashPaymentWith || order.total;
  const changeRequired = Math.max(0, cashPaymentWith - order.total);

  return (
    <View style={styles.priorityCard}>
      {/* Priority Label */}
      <View style={styles.priorityHeaderRow}>
        <View style={styles.priorityPill}>
          <Text style={styles.priorityPillText}>MISIÓN PRIORITARIA ASIGNADA</Text>
        </View>
        <View style={styles.immediatePill}>
          <Text style={styles.immediatePillText}>ACCIÓN INMEDIATA</Text>
        </View>
      </View>

      {/* Card Top: Folio and Time */}
      <View style={styles.cardTopRow}>
        <View style={styles.folioGroup}>
          <View style={styles.folioTag}>
            <Text style={styles.folioText}>{order.folio}</Text>
          </View>
          <View style={styles.statusReadyTag}>
            <Text style={styles.statusReadyText}>Listo en mostrador</Text>
          </View>
        </View>
        <View style={styles.timeGroup}>
          <Text style={styles.timeValue}>{order.maxArrivalTime || '12:45 PM'}</Text>
          <Text style={styles.timeLabel}>Llegar máx.</Text>
        </View>
      </View>

      {/* Destination Box */}
      <View style={styles.destinationBox}>
        <View style={styles.destinationContent}>
          <LocationIcon size={24} color={colors.secondary} />
          <View style={styles.addressTexts}>
            <Text style={styles.addressMain} numberOfLines={1}>
              {order.deliveryAddress}
            </Text>
            <Text style={styles.addressSub} numberOfLines={1}>
              {order.deliveryNeighborhood || 'San Miguel de Allende'}
              {order.deliveryInterior ? ` • ${order.deliveryInterior}` : ''}
            </Text>
          </View>
          <View style={styles.distanceBadge}>
            <Text style={styles.distanceKm}>{order.distanceKm || 1.6} km</Text>
            <Text style={styles.distanceEta}>~ {order.estimatedArrivalMinutes || 7} min</Text>
          </View>
        </View>
      </View>

      {/* Food Pack Details */}
      <View style={styles.foodDetailsBox}>
        <View style={styles.foodHeaderRow}>
          <Text style={styles.foodHeaderTitle}>Detalle de Alimentos</Text>
          <Text style={styles.bagTag}>
            {order.thermalBagId || 'Bolsa Térmica #01'}
            {order.sealColor ? ` • ${order.sealColor}` : ''}
          </Text>
        </View>
        <Text style={styles.itemsSummary}>
          {order.items?.map((it) => `${it.quantity}x ${it.productName}`).join(', ') ||
            'Pedido listo en mostrador'}
        </Text>
        <View style={styles.chipsRow}>
          <View style={styles.foodChip}>
            <Text style={styles.foodChipText}>✓ Salsas Verdes Asadas</Text>
          </View>
          <View style={styles.foodChip}>
            <Text style={styles.foodChipText}>✓ Tortillas recién hechas</Text>
          </View>
        </View>
      </View>

      {/* Cash Collection Callout Box (Always shown — cash-only policy) */}
      <View style={styles.cashCalloutBox}>
        <View style={styles.cashCalloutLeft}>
          <View style={styles.cashIconCircle}>
            <CashIcon size={20} color={colors.onSecondary} />
          </View>
          <View style={styles.cashTextGroup}>
            <Text style={styles.cashCalloutTitle}>Cobrar en Efectivo (Solo Efectivo)</Text>
            <Text style={styles.cashCalloutDetail} numberOfLines={2}>
              Paga con ${cashPaymentWith.toFixed(0)} • Cambio:{' '}
              <Text style={styles.cashChangeBold}>${changeRequired.toFixed(2)}</Text>
            </Text>
          </View>
        </View>
        <View style={styles.cashTotalRight}>
          <Text style={styles.cashTotalNum}>${order.total.toFixed(2)}</Text>
          <Text style={styles.cashTotalSub}>MXN Efectivo</Text>
        </View>
      </View>

      {/* Giant Action Button */}
      <TouchableOpacity
        style={styles.giantStartBtn}
        onPress={() => onStartRoute(order)}
        activeOpacity={0.85}
      >
        <MopedIcon size={28} color={colors.onSecondary} />
        <Text style={styles.giantStartBtnText}>INICIAR RUTA DE REPARTO</Text>
      </TouchableOpacity>

      {/* Quick Contact Buttons */}
      <View style={styles.contactRow}>
        <TouchableOpacity
          style={styles.contactBtn}
          onPress={() => onCallCustomer(order.customerPhone)}
          activeOpacity={0.8}
        >
          <PhoneIcon size={16} color={colors.primary} />
          <Text style={styles.contactBtnText}>Llamar Cliente</Text>
        </TouchableOpacity>

        <TouchableOpacity
          style={styles.contactBtn}
          onPress={onCallKitchen}
          activeOpacity={0.8}
        >
          <Text style={styles.contactIcon}>🏪</Text>
          <Text style={[styles.contactBtnText, { color: colors.secondary }]}>
            Contactar Cocina
          </Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  priorityCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: 16,
    padding: 14,
    ...shadows.md,
  },
  priorityHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 10,
  },
  priorityPill: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  priorityPillText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.secondary,
    letterSpacing: 0.5,
  },
  immediatePill: {
    backgroundColor: colors.secondaryFixed,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  immediatePillText: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.onSecondaryFixed,
  },
  cardTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  folioGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  folioTag: {
    backgroundColor: colors.surfaceContainerHigh,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 6,
  },
  folioText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.onSurface,
  },
  statusReadyTag: {
    backgroundColor: colors.tertiaryFixed,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  statusReadyText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.onTertiaryFixed,
  },
  timeGroup: {
    alignItems: 'flex-end',
  },
  timeValue: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.secondary,
  },
  timeLabel: {
    fontSize: 10,
    color: colors.onSurfaceVariant,
  },
  destinationBox: {
    backgroundColor: colors.surfaceContainerLow,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  destinationContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  addressTexts: {
    flex: 1,
  },
  addressMain: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.onSurface,
  },
  addressSub: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
    marginTop: 2,
  },
  distanceBadge: {
    alignItems: 'flex-end',
  },
  distanceKm: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
  distanceEta: {
    fontSize: 10,
    color: colors.onSurfaceVariant,
  },
  foodDetailsBox: {
    backgroundColor: colors.surfaceContainerLow,
    borderRadius: 12,
    padding: 12,
    marginBottom: 12,
  },
  foodHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
    marginBottom: 6,
  },
  foodHeaderTitle: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.onSurface,
  },
  bagTag: {
    fontSize: 10,
    color: colors.onSurfaceVariant,
    backgroundColor: colors.surfaceContainer,
    paddingHorizontal: 6,
    paddingVertical: 2,
    borderRadius: 4,
  },
  itemsSummary: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
    lineHeight: 17,
    marginBottom: 8,
  },
  chipsRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  foodChip: {
    backgroundColor: colors.surfaceContainerLowest,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 8,
  },
  foodChipText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.emeraldDark,
  },
  cashCalloutBox: {
    backgroundColor: colors.secondaryFixed,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
  },
  cashCalloutLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  cashIconCircle: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  cashTextGroup: {
    flex: 1,
  },
  cashCalloutTitle: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.onSecondaryFixed,
  },
  cashCalloutDetail: {
    fontSize: 11,
    color: colors.onSecondaryFixedVariant,
    marginTop: 1,
  },
  cashChangeBold: {
    fontWeight: '800',
    color: colors.onSecondaryFixed,
  },
  cashTotalRight: {
    alignItems: 'flex-end',
  },
  cashTotalNum: {
    fontSize: 17,
    fontWeight: '900',
    color: colors.secondary,
  },
  cashTotalSub: {
    fontSize: 9,
    fontWeight: '700',
    color: colors.onSecondaryFixedVariant,
  },
  giantStartBtn: {
    height: 56,
    backgroundColor: colors.secondary,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginBottom: 10,
    ...shadows.md,
  },
  giantStartBtnText: {
    color: colors.onSecondary,
    fontSize: 15,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  contactRow: {
    flexDirection: 'row',
    gap: 8,
  },
  contactBtn: {
    flex: 1,
    height: 44,
    backgroundColor: colors.surfaceContainerLow,
    borderRadius: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  contactIcon: {
    fontSize: 15,
  },
  contactBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.primary,
  },
});
