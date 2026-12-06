import React from 'react';
import { View, Text, StyleSheet, TouchableOpacity } from 'react-native';
import { colors, shadows, getInitials } from '../config/theme';
import { BellIcon, BackIcon } from './Icons';

interface HeaderProps {
  title: string;
  cashAmount?: number;
  driverName?: string;
  showBack?: boolean;
  onBack?: () => void;
  online?: boolean;
  pendingSyncCount?: number;
}

export function Header({
  title,
  cashAmount = 0,
  driverName,
  showBack = false,
  onBack,
  online = true,
  pendingSyncCount = 0,
}: HeaderProps) {
  const initials = getInitials(driverName, 'BG');

  return (
    <View style={styles.container}>
      <View style={styles.content}>
        {/* Left section */}
        <View style={styles.sideLeft}>
          {showBack ? (
            <TouchableOpacity
              style={styles.backButton}
              onPress={onBack}
              activeOpacity={0.7}
              accessibilityLabel="Volver"
            >
              <BackIcon size={20} color={colors.onSurface} />
            </TouchableOpacity>
          ) : (
            <View style={styles.statusPill}>
              <View style={[styles.statusDot, online && styles.statusDotOnline]} />
              <Text style={styles.statusText} numberOfLines={1}>
                {online ? 'EN LÍNEA' : 'PAUSADO'}
              </Text>
            </View>
          )}
        </View>

        {/* Center section */}
        <View style={styles.centerContainer}>
          <Text style={styles.titleText} numberOfLines={1}>
            {title.toUpperCase()}
          </Text>
          <View style={styles.cashSubrow}>
            <Text style={styles.cashLabel}>Efectivo:</Text>
            <Text style={styles.cashValue}>${cashAmount.toFixed(2)}</Text>
            {pendingSyncCount > 0 && (
              <View style={styles.syncBadge}>
                <Text style={styles.syncBadgeText}>↑{pendingSyncCount}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Right section */}
        <View style={styles.sideRight}>
          <TouchableOpacity
            style={styles.iconButton}
            activeOpacity={0.7}
            accessibilityLabel="Notificaciones"
          >
            <BellIcon size={17} />
          </TouchableOpacity>
          <View style={styles.avatar}>
            <Text style={styles.avatarText}>{initials}</Text>
          </View>
        </View>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    backgroundColor: colors.surface,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceContainerHighest,
    ...shadows.sm,
  },
  content: {
    height: 56,
    paddingHorizontal: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 8,
  },
  sideLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-start',
  },
  sideRight: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'flex-end',
    gap: 8,
  },
  statusPill: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceContainer,
    paddingHorizontal: 9,
    paddingVertical: 6,
    borderRadius: 14,
    gap: 5,
  },
  statusDot: {
    width: 7,
    height: 7,
    borderRadius: 3.5,
    backgroundColor: colors.outline,
  },
  statusDotOnline: {
    backgroundColor: colors.emerald,
  },
  statusText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.onSurface,
    letterSpacing: 0.4,
  },
  centerContainer: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.onSurface,
    letterSpacing: 0.5,
  },
  cashSubrow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    marginTop: 1,
  },
  cashLabel: {
    fontSize: 10,
    color: colors.onSurfaceVariant,
  },
  cashValue: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.primary,
  },
  syncBadge: {
    backgroundColor: colors.tertiaryFixed,
    paddingHorizontal: 5,
    paddingVertical: 1,
    borderRadius: 6,
  },
  syncBadgeText: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.onTertiaryFixed,
  },
  iconButton: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatar: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.primaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.primary,
  },
  backButton: {
    width: 36,
    height: 36,
    borderRadius: 12,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
