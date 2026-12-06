import React from 'react';
import { View, Text, StyleSheet } from 'react-native';
import { colors, shadows } from '../config/theme';
import { DAILY_DELIVERY_GOAL, MAX_CASH_LIMIT } from '../config/constants';
import { MopedIcon } from './Icons';
import { User } from '../types';

interface DriverIdentityCardProps {
  currentUser: User;
  cashInHand: number;
  deliveriesToday: number;
}

export function DriverIdentityCard({
  currentUser,
  cashInHand,
  deliveriesToday,
}: DriverIdentityCardProps) {
  const cashPercent = Math.min(100, Math.round((cashInHand / MAX_CASH_LIMIT) * 100));
  const isCashNearLimit = cashInHand >= MAX_CASH_LIMIT * 0.8;

  return (
    <View style={styles.identityCard}>
      <View style={styles.identityTopRow}>
        <View style={styles.identityLeft}>
          <View style={styles.identityMopedCircle}>
            <MopedIcon size={24} color={colors.primary} />
          </View>
          <View style={styles.identityTextGroup}>
            <View style={styles.nameRow}>
              <Text style={styles.driverName} numberOfLines={1}>
                {currentUser.name}
              </Text>
              <Text style={styles.verifiedCheck}>✓</Text>
            </View>
            <Text style={styles.vehicleInfo} numberOfLines={1}>
              {currentUser.vehicleModel || 'Moto'} {currentUser.vehiclePlate || 'BTO-00'} • Matriz Centro
            </Text>
          </View>
        </View>
        <View style={styles.cashOnlyBadge}>
          <Text style={styles.cashOnlyBadgeText}>SOLO EFECTIVO</Text>
        </View>
      </View>

      {/* Metrics Bento Row */}
      <View style={styles.bentoRow}>
        {/* Box 1: Entregas Hoy */}
        <View style={styles.bentoBox}>
          <View style={styles.bentoHeader}>
            <Text style={styles.bentoLabel}>ENTREGAS HOY</Text>
          </View>
          <View style={styles.bentoValueRow}>
            <Text style={styles.bentoNumber}>{deliveriesToday}</Text>
            <Text style={styles.bentoDelta}>/ {DAILY_DELIVERY_GOAL}</Text>
          </View>
          <Text style={styles.bentoMeta}>
            {deliveriesToday >= DAILY_DELIVERY_GOAL
              ? '¡Meta diaria cumplida!'
              : `Faltan ${DAILY_DELIVERY_GOAL - deliveriesToday} para meta`}
          </Text>
        </View>

        {/* Box 2: Efectivo en Caja */}
        <View style={styles.bentoBox}>
          <View style={styles.bentoHeader}>
            <Text style={styles.bentoLabel}>EFECTIVO EN CAJA</Text>
          </View>
          <View style={styles.bentoValueRow}>
            <Text style={styles.bentoCash}>${cashInHand.toFixed(0)}</Text>
            <Text style={styles.bentoCashMax}>/ ${MAX_CASH_LIMIT}</Text>
          </View>
          <View style={styles.progressBarBg}>
            <View
              style={[
                styles.progressBarFill,
                { width: `${cashPercent}%` },
                isCashNearLimit && styles.progressBarFillWarn,
              ]}
            />
          </View>
          {isCashNearLimit && (
            <Text style={styles.cashWarnText}>Corte de caja recomendado</Text>
          )}
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  identityCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    ...shadows.sm,
  },
  identityTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
  },
  identityLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  identityTextGroup: {
    flex: 1,
  },
  identityMopedCircle: {
    width: 42,
    height: 42,
    borderRadius: 21,
    backgroundColor: colors.primaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
    flexShrink: 0,
  },
  nameRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  driverName: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.onSurface,
    flexShrink: 1,
  },
  verifiedCheck: {
    color: colors.primary,
    fontSize: 14,
    fontWeight: '900',
  },
  vehicleInfo: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
    marginTop: 1,
  },
  cashOnlyBadge: {
    backgroundColor: colors.emeraldLight,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 10,
    flexShrink: 0,
    borderWidth: 1,
    borderColor: colors.emerald,
  },
  cashOnlyBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.emeraldDark,
  },
  bentoRow: {
    flexDirection: 'row',
    gap: 10,
  },
  bentoBox: {
    flex: 1,
    backgroundColor: colors.surfaceContainerLow,
    borderRadius: 12,
    padding: 12,
    justifyContent: 'space-between',
  },
  bentoHeader: {
    marginBottom: 4,
  },
  bentoLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.onSurfaceVariant,
    letterSpacing: 0.5,
  },
  bentoValueRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  bentoNumber: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.onSurface,
  },
  bentoDelta: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.onSurfaceVariant,
  },
  bentoMeta: {
    fontSize: 10,
    color: colors.onSurfaceVariant,
    marginTop: 6,
  },
  bentoCash: {
    fontSize: 18,
    fontWeight: '800',
    color: colors.secondary,
  },
  bentoCashMax: {
    fontSize: 10,
    color: colors.onSurfaceVariant,
  },
  progressBarBg: {
    height: 5,
    backgroundColor: colors.surfaceContainerHighest,
    borderRadius: 3,
    marginTop: 6,
    overflow: 'hidden',
  },
  progressBarFill: {
    height: 5,
    backgroundColor: colors.primary,
    borderRadius: 3,
  },
  progressBarFillWarn: {
    backgroundColor: colors.secondary,
  },
  cashWarnText: {
    fontSize: 9,
    fontWeight: '700',
    color: colors.secondary,
    marginTop: 4,
  },
});
