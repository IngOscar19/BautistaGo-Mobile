import React from 'react';
import { Text, View, StyleSheet, TextStyle, ViewStyle } from 'react-native';
import { colors } from '../config/theme';

interface IconProps {
  size?: number;
  color?: string;
  style?: TextStyle | ViewStyle;
}

export function MopedIcon({ size = 24, color = colors.primary }: IconProps) {
  return (
    <Text style={[{ fontSize: size, color, textAlign: 'center' }]}>🛵</Text>
  );
}

export function LocationIcon({ size = 24, color = colors.secondary }: IconProps) {
  return (
    <Text style={[{ fontSize: size, color, textAlign: 'center' }]}>📍</Text>
  );
}

export function SatelliteIcon({ size = 20, color = colors.primary }: IconProps) {
  return (
    <Text style={[{ fontSize: size, color, textAlign: 'center' }]}>📡</Text>
  );
}

export function CashIcon({ size = 24, color = colors.secondary }: IconProps) {
  return (
    <Text style={[{ fontSize: size, color, textAlign: 'center' }]}>💵</Text>
  );
}

export function PhoneIcon({ size = 20, color = colors.onPrimary }: IconProps) {
  return (
    <Text style={[{ fontSize: size, color, textAlign: 'center' }]}>📞</Text>
  );
}

export function AlertIcon({ size = 24, color = colors.secondary }: IconProps) {
  return (
    <Text style={[{ fontSize: size, color, textAlign: 'center' }]}>⚠️</Text>
  );
}

export function CheckIcon({ size = 20, color = colors.emerald }: IconProps) {
  return (
    <Text style={[{ fontSize: size, color, textAlign: 'center' }]}>✅</Text>
  );
}

export function FlameIcon({ size = 28, color = '#ffc107' }: IconProps) {
  return (
    <Text style={[{ fontSize: size, color, textAlign: 'center' }]}>🔥</Text>
  );
}

export function TurnRightIcon({ size = 28, color = colors.primary }: IconProps) {
  return (
    <Text style={[{ fontSize: size, color, textAlign: 'center', fontWeight: 'bold' }]}>↱</Text>
  );
}

export function StraightIcon({ size = 20, color = colors.onPrimary }: IconProps) {
  return (
    <Text style={[{ fontSize: size, color, textAlign: 'center', fontWeight: 'bold' }]}>↑</Text>
  );
}

export function BackIcon({ size = 24, color = colors.onSurface }: IconProps) {
  return (
    <Text style={[{ fontSize: size, color, textAlign: 'center', fontWeight: 'bold' }]}>←</Text>
  );
}

export function BatteryIcon({ size = 18, color = colors.onSurfaceVariant }: IconProps) {
  return (
    <Text style={[{ fontSize: size, color, textAlign: 'center' }]}>🔋</Text>
  );
}

export function BellIcon({ size = 22, color = colors.onSurface }: IconProps) {
  return (
    <Text style={[{ fontSize: size, color, textAlign: 'center' }]}>🔔</Text>
  );
}
