import React, { useState } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  TextInput,
  ScrollView,
  Linking,
  Alert,
  ActivityIndicator,
} from 'react-native';
import { calculateCashSummary } from '@bautistago/api-client';
import { colors, shadows } from '../config/theme';
import { Header } from '../components/Header';
import { CashIcon, PhoneIcon, CheckIcon } from '../components/Icons';
import { Order } from '../types';
import { updateOrderStatus } from '../services/api';
import { stopBackgroundLocationTracking } from '../services/locationTask';

interface ConfirmDeliveryScreenProps {
  order: Order;
  driverName: string;
  cashInHand: number;
  onDeliveryConfirmed: (order: Order, receivedAmount: number) => void;
  onCustomerCalled: () => void;
  onBack: () => void;
}

export function ConfirmDeliveryScreen({
  order,
  driverName,
  cashInHand,
  onDeliveryConfirmed,
  onCustomerCalled,
  onBack,
}: ConfirmDeliveryScreenProps) {
  const initialAmount = order.cashPaymentWith || order.total;
  const [receivedAmount, setReceivedAmount] = useState<number>(initialAmount);
  const [amountInput, setAmountInput] = useState<string>(String(initialAmount));
  const [checkBagSealed, setCheckBagSealed] = useState(true);
  const [checkComplements, setCheckComplements] = useState(true);
  const [loading, setLoading] = useState(false);

  const { totalRequired, changeToGive, missingAmount, isExact, isUnderpaid } =
    calculateCashSummary(order.total, receivedAmount);

  const handleSetQuickAmount = (val: number) => {
    setReceivedAmount(val);
    setAmountInput(String(val));
  };

  const handleCall = () => {
    onCustomerCalled();
    void Linking.openURL(`tel:${order.customerPhone}`);
  };

  const handleConfirm = async () => {
    if (isUnderpaid) {
      Alert.alert(
        'Monto Insuficiente',
        `El monto recibido ($${receivedAmount.toFixed(2)}) es menor al total requerido de la comanda ($${totalRequired.toFixed(2)}). Recuerda que no se aceptan tarjetas.`
      );
      return;
    }

    if (!checkBagSealed || !checkComplements) {
      Alert.alert(
        'Verificación Obligatoria',
        'Por favor confirma la entrega del pedido y complementos para finalizar.'
      );
      return;
    }

    setLoading(true);
    try {
      const result = await updateOrderStatus(order.id, 'DELIVERED', {
        receivedCash: receivedAmount,
      });
      if (!result.ok) {
        Alert.alert(
          'No se pudo confirmar',
          result.error || 'Verifica tu conexión e intenta nuevamente.'
        );
        return;
      }
      await stopBackgroundLocationTracking();
      onDeliveryConfirmed(order, receivedAmount);
    } catch (err: any) {
      Alert.alert('Error', err.message || 'No se pudo confirmar la entrega');
    } finally {
      setLoading(false);
    }
  };

  return (
    <View style={styles.container}>
      <Header
        title="Detalle de Entrega"
        cashAmount={cashInHand}
        driverName={driverName}
        showBack
        onBack={onBack}
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* 1. Status & Customer Card */}
        <View style={styles.card}>
          <View style={styles.cardHeaderRow}>
            <View style={styles.folioBadge}>
              <Text style={styles.folioBadgeText}>ORDEN {order.folio}</Text>
            </View>
            <View style={styles.atDoorPill}>
              <View style={styles.atDoorDot} />
              <Text style={styles.atDoorText}>EN PUERTA DEL CLIENTE</Text>
            </View>
          </View>

          <View style={styles.customerRow}>
            <View style={styles.customerAvatar}>
              <Text style={styles.customerAvatarText}>👤</Text>
            </View>
            <View style={styles.customerInfo}>
              <Text style={styles.customerLabel}>CLIENTE RECEPTOR</Text>
              <Text style={styles.customerName}>{order.customerName}</Text>
              <Text style={styles.customerAddress} numberOfLines={1}>
                📍 {order.deliveryAddress}
              </Text>
            </View>
            <TouchableOpacity style={styles.customerCallBtn} onPress={handleCall} activeOpacity={0.8}>
              <PhoneIcon size={18} color={colors.onPrimary} />
            </TouchableOpacity>
          </View>
        </View>

        {/* 2. Central Cash Collection Module (Cash-Only Policy) */}
        <View style={styles.card}>
          <View style={styles.cashOnlyBanner}>
            <Text style={styles.cashOnlyBannerText}>
              💵 PAGO EXCLUSIVO EN EFECTIVO • No se aceptan tarjetas
            </Text>
          </View>

          <View style={styles.cashTotalBox}>
            <Text style={styles.cashTotalLabel}>COBRO REQUERIDO EN EFECTIVO</Text>
            <View style={styles.cashTotalRow}>
              <Text style={styles.cashTotalNumber}>${totalRequired.toFixed(2)}</Text>
              <Text style={styles.cashTotalCurrency}>MXN</Text>
            </View>
            {order.cashPaymentWith ? (
              <View style={styles.clientSpecifiedNote}>
                <Text style={styles.infoIcon}>ℹ️</Text>
                <Text style={styles.clientSpecifiedText}>
                  Cliente especificó billete de <Text style={styles.bold}>${order.cashPaymentWith.toFixed(2)}</Text>
                </Text>
              </View>
            ) : null}
          </View>

          {/* Dynamic Change Calculator Box */}
          <View style={[styles.changeBox, isUnderpaid && styles.changeBoxError]}>
            <View style={styles.changeLeft}>
              <View style={styles.changeIconCircle}>
                <CashIcon size={22} color={colors.onPrimary} />
              </View>
              <View style={styles.changeTextGroup}>
                <Text style={styles.changeLabel}>
                  {isUnderpaid ? 'MONTO INCOMPLETO' : 'CAMBIO A ENTREGAR'}
                </Text>
                <View style={styles.changeRow}>
                  <Text style={styles.changeValue} numberOfLines={1}>
                    {isUnderpaid
                      ? `Faltan $${missingAmount.toFixed(2)}`
                      : `$${changeToGive.toFixed(2)}`}
                  </Text>
                  {!isUnderpaid && <Text style={styles.changeCurrency}>MXN</Text>}
                </View>
              </View>
            </View>
            <View style={styles.exactTag}>
              <Text style={styles.exactTagText}>
                {isExact ? 'EXACTO' : isUnderpaid ? 'INSUFICIENTE' : 'CAMBIO'}
              </Text>
            </View>
          </View>

          {/* Quick Cash Chips */}
          <View style={styles.chipsSection}>
            <Text style={styles.chipsSectionLabel}>Monto recibido en mano ($):</Text>
            <View style={styles.chipsRow}>
              <TouchableOpacity
                style={[styles.quickChip, receivedAmount === totalRequired && styles.quickChipActive]}
                onPress={() => handleSetQuickAmount(totalRequired)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.quickChipText,
                    receivedAmount === totalRequired && styles.quickChipTextActive,
                  ]}
                >
                  ${totalRequired.toFixed(0)}
                </Text>
                <Text
                  style={[
                    styles.quickChipSub,
                    receivedAmount === totalRequired && styles.quickChipSubActive,
                  ]}
                >
                  Exacto
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.quickChip, receivedAmount === 500 && styles.quickChipActive]}
                onPress={() => handleSetQuickAmount(500)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.quickChipText,
                    receivedAmount === 500 && styles.quickChipTextActive,
                  ]}
                >
                  $500
                </Text>
                <Text
                  style={[
                    styles.quickChipSub,
                    receivedAmount === 500 && styles.quickChipSubActive,
                  ]}
                >
                  Billetes
                </Text>
              </TouchableOpacity>

              <TouchableOpacity
                style={[styles.quickChip, receivedAmount === 1000 && styles.quickChipActive]}
                onPress={() => handleSetQuickAmount(1000)}
                activeOpacity={0.8}
              >
                <Text
                  style={[
                    styles.quickChipText,
                    receivedAmount === 1000 && styles.quickChipTextActive,
                  ]}
                >
                  $1,000
                </Text>
                <Text
                  style={[
                    styles.quickChipSub,
                    receivedAmount === 1000 && styles.quickChipSubActive,
                  ]}
                >
                  Grande
                </Text>
              </TouchableOpacity>
            </View>

            {/* Manual Numeric Input */}
            <View style={styles.manualInputContainer}>
              <Text style={styles.currencyPrefix}>$</Text>
              <TextInput
                style={styles.manualInput}
                keyboardType="decimal-pad"
                value={amountInput}
                onChangeText={(text) => {
                  const sanitized = text.replace(/[^0-9.]/g, '');
                  setAmountInput(sanitized);
                  const parsed = parseFloat(sanitized);
                  setReceivedAmount(Number.isFinite(parsed) ? parsed : 0);
                }}
              />
              <Text style={styles.currencySuffix}>MXN</Text>
            </View>
          </View>
        </View>

        {/* 3. Delivery Quality & Verification Checklist */}
        <View style={styles.card}>
          <Text style={styles.inspectionTitle}>Inspección de Entrega</Text>

          <TouchableOpacity
            style={styles.checkItem}
            onPress={() => setCheckBagSealed((p) => !p)}
            activeOpacity={0.8}
          >
            <View style={[styles.checkBox, checkBagSealed && styles.checkBoxActive]}>
              {checkBagSealed && <Text style={styles.checkMark}>✓</Text>}
            </View>
            <View style={styles.checkTexts}>
              <Text style={styles.checkMain}>Bolsa térmica sellada entregada</Text>
              <Text style={styles.checkSub}>
                {order.thermalBagId || 'Bolsa Térmica #01'} ({order.sealColor || 'Sello Verde'})
              </Text>
            </View>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.checkItem, styles.checkItemLast]}
            onPress={() => setCheckComplements((p) => !p)}
            activeOpacity={0.8}
          >
            <View style={[styles.checkBox, checkComplements && styles.checkBoxActive]}>
              {checkComplements && <Text style={styles.checkMark}>✓</Text>}
            </View>
            <View style={styles.checkTexts}>
              <Text style={styles.checkMain}>Tortillas, salsas y limones incluidos</Text>
              <Text style={styles.checkSub}>Empaque completo verificado</Text>
            </View>
          </TouchableOpacity>
        </View>

        {/* 4. Giant Action Confirmation Button */}
        <TouchableOpacity
          style={[styles.giantConfirmBtn, loading && styles.giantConfirmBtnDisabled]}
          onPress={handleConfirm}
          disabled={loading}
          activeOpacity={0.88}
        >
          {loading ? (
            <ActivityIndicator color={colors.onSecondary} />
          ) : (
            <>
              <CheckIcon size={24} color={colors.onSecondary} />
              <Text style={styles.giantConfirmText}>COBRAR Y ENTREGAR</Text>
            </>
          )}
        </TouchableOpacity>
      </ScrollView>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  scrollContent: {
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 28,
  },
  card: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    ...shadows.md,
  },
  cardHeaderRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  folioBadge: {
    backgroundColor: colors.primaryFixed,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 6,
  },
  folioBadgeText: {
    color: colors.onPrimaryFixed,
    fontSize: 11,
    fontWeight: '800',
  },
  atDoorPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.surfaceContainerLow,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
  },
  atDoorDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: colors.emerald,
  },
  atDoorText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.onSurface,
  },
  customerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  customerAvatar: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  customerAvatarText: {
    fontSize: 20,
  },
  customerInfo: {
    flex: 1,
  },
  customerLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.outline,
    letterSpacing: 0.5,
  },
  customerName: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.onSurface,
  },
  customerAddress: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
    marginTop: 2,
  },
  customerCallBtn: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: colors.emeraldDark,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.sm,
  },
  cashOnlyBanner: {
    backgroundColor: colors.emeraldLight,
    borderRadius: 10,
    paddingHorizontal: 10,
    paddingVertical: 7,
    marginBottom: 10,
    borderWidth: 1,
    borderColor: colors.emerald,
    alignItems: 'center',
  },
  cashOnlyBannerText: {
    fontSize: 11,
    fontWeight: '800',
    color: colors.emeraldDark,
  },
  cashTotalBox: {
    backgroundColor: colors.surfaceContainerLow,
    borderRadius: 12,
    padding: 14,
    alignItems: 'center',
    marginBottom: 12,
  },
  cashTotalLabel: {
    fontSize: 10,
    fontWeight: '900',
    color: colors.secondary,
    letterSpacing: 0.5,
  },
  cashTotalRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
    marginTop: 2,
  },
  cashTotalNumber: {
    fontSize: 34,
    fontWeight: '900',
    color: colors.onSurface,
  },
  cashTotalCurrency: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.outline,
  },
  clientSpecifiedNote: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.surfaceContainer,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 12,
    marginTop: 6,
  },
  infoIcon: {
    fontSize: 11,
  },
  clientSpecifiedText: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  bold: {
    fontWeight: '800',
    color: colors.onSurface,
  },
  changeBox: {
    backgroundColor: colors.primaryFixed,
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 14,
    ...shadows.sm,
  },
  changeBoxError: {
    backgroundColor: colors.errorContainer,
  },
  changeLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    flex: 1,
    marginRight: 8,
  },
  changeTextGroup: {
    flex: 1,
  },
  changeIconCircle: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  changeLabel: {
    fontSize: 9,
    fontWeight: '900',
    color: colors.onPrimaryFixedVariant,
    letterSpacing: 0.5,
  },
  changeRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 4,
  },
  changeValue: {
    fontSize: 22,
    fontWeight: '900',
    color: colors.onPrimaryFixed,
  },
  changeCurrency: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.onPrimaryFixedVariant,
  },
  exactTag: {
    backgroundColor: 'rgba(255, 255, 255, 0.9)',
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  exactTagText: {
    fontSize: 10,
    fontWeight: '900',
    color: colors.primary,
  },
  chipsSection: {
    marginTop: 4,
  },
  chipsSectionLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.onSurface,
    marginBottom: 8,
  },
  chipsRow: {
    flexDirection: 'row',
    gap: 8,
    marginBottom: 10,
  },
  quickChip: {
    flex: 1,
    backgroundColor: colors.surfaceContainerHigh,
    paddingVertical: 10,
    borderRadius: 10,
    alignItems: 'center',
  },
  quickChipActive: {
    backgroundColor: colors.primary,
    ...shadows.sm,
  },
  quickChipText: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.onSurface,
  },
  quickChipTextActive: {
    color: colors.onPrimary,
  },
  quickChipSub: {
    fontSize: 10,
    color: colors.outline,
    marginTop: 1,
  },
  quickChipSubActive: {
    color: 'rgba(255, 255, 255, 0.85)',
  },
  manualInputContainer: {
    height: 52,
    backgroundColor: colors.surfaceContainer,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    paddingHorizontal: 14,
  },
  currencyPrefix: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.onSurfaceVariant,
    marginRight: 6,
  },
  manualInput: {
    flex: 1,
    fontSize: 20,
    fontWeight: '800',
    color: colors.onSurface,
  },
  currencySuffix: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.outline,
  },
  inspectionTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.onSurface,
    marginBottom: 12,
  },
  checkItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginBottom: 12,
  },
  checkItemLast: {
    marginBottom: 0,
  },
  checkBox: {
    width: 26,
    height: 26,
    borderRadius: 6,
    borderWidth: 2,
    borderColor: colors.outline,
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkBoxActive: {
    backgroundColor: colors.emerald,
    borderColor: colors.emerald,
  },
  checkMark: {
    color: '#ffffff',
    fontSize: 16,
    fontWeight: '900',
  },
  checkTexts: {
    flex: 1,
  },
  checkMain: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.onSurface,
  },
  checkSub: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  giantConfirmBtn: {
    height: 60,
    backgroundColor: colors.secondary,
    borderRadius: 16,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 10,
    marginTop: 6,
    ...shadows.lg,
  },
  giantConfirmBtnDisabled: {
    opacity: 0.6,
  },
  giantConfirmText: {
    color: colors.onSecondary,
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
});
