import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  TextInput,
  Alert,
  ActivityIndicator,
  Linking,
} from 'react-native';
import { colors, shadows } from '../config/theme';
import { MIN_WAIT_MINUTES_FAIL } from '../config/constants';
import { Header } from '../components/Header';
import { AlertIcon, LocationIcon, PhoneIcon } from '../components/Icons';
import { Order } from '../types';
import { cancelFailedOrder } from '../services/api';
import { stopBackgroundLocationTracking } from '../services/locationTask';

interface FailedDeliveryScreenProps {
  order: Order;
  driverName: string;
  cashInHand: number;
  arrivedAtMs: number | null;
  callAttempts: number;
  onCustomerCalled: () => void;
  onFailedDeliveryConfirmed: (order: Order, reason: string) => void;
  onBack: () => void;
}

const INCIDENT_REASONS = [
  {
    id: 'CLIENT_ABSENT',
    title: 'Cliente ausente',
    desc: 'No contesta llamadas, mensajes ni timbre exterior tras espera reglamentaria.',
  },
  {
    id: 'INACCESSIBLE_ADDRESS',
    title: 'Dirección inaccesible o peligrosa',
    desc: 'Cierre de calle, zona de riesgo o número exterior inexistente en la colonia.',
  },
  {
    id: 'CLIENT_REJECTED',
    title: 'Cliente rechaza el pedido',
    desc: 'El cliente argumenta cancelación previa o demora excesiva.',
  },
  {
    id: 'NO_CASH',
    title: 'Sin efectivo / Sin cambio',
    desc: 'El cliente no cuenta con el efectivo completo (no se aceptan pagos con tarjeta).',
  },
  {
    id: 'MECHANICAL_BREAKDOWN',
    title: 'Avería mecánica en moto',
    desc: 'Falla de transporte que impide completar el trayecto con seguridad.',
  },
];

export function FailedDeliveryScreen({
  order,
  driverName,
  cashInHand,
  arrivedAtMs,
  callAttempts,
  onCustomerCalled,
  onFailedDeliveryConfirmed,
  onBack,
}: FailedDeliveryScreenProps) {
  const [selectedReason, setSelectedReason] = useState('CLIENT_ABSENT');
  const [extraNotes, setExtraNotes] = useState('');
  const [loading, setLoading] = useState(false);
  const [startMs] = useState<number>(() => arrivedAtMs ?? Date.now());
  const [elapsedSeconds, setElapsedSeconds] = useState<number>(() =>
    Math.max(0, Math.floor((Date.now() - (arrivedAtMs ?? Date.now())) / 1000))
  );

  useEffect(() => {
    const interval = setInterval(() => {
      setElapsedSeconds(Math.max(0, Math.floor((Date.now() - startMs) / 1000)));
    }, 1000);
    return () => clearInterval(interval);
  }, [startMs]);

  const minWaitSeconds = MIN_WAIT_MINUTES_FAIL * 60;
  const meetsMinWait = elapsedSeconds >= minWaitSeconds;
  const formattedWait = `${String(Math.floor(elapsedSeconds / 60)).padStart(2, '0')}:${String(
    elapsedSeconds % 60
  ).padStart(2, '0')} min`;

  const handleCallCustomer = () => {
    onCustomerCalled();
    void Linking.openURL(`tel:${order.customerPhone}`);
  };

  const handleConfirmFailed = async () => {
    const reasonObj = INCIDENT_REASONS.find((r) => r.id === selectedReason);
    const reasonTitle = reasonObj?.title || 'Entrega Fallida';

    Alert.alert(
      'Confirmar Incidencia',
      `¿Confirmas el reporte de Entrega Fallida por "${reasonTitle}"? El pedido deberá ser retornado a Cocina Centro.`,
      [
        { text: 'Volver', style: 'cancel' },
        {
          text: 'Confirmar y Retornar',
          style: 'destructive',
          onPress: async () => {
            setLoading(true);
            try {
              const result = await cancelFailedOrder(order.id, reasonTitle, extraNotes);
              if (!result.ok) {
                Alert.alert(
                  'No se pudo reportar',
                  result.error || 'Verifica tu conexión e intenta nuevamente.'
                );
                return;
              }
              await stopBackgroundLocationTracking();
              onFailedDeliveryConfirmed(order, reasonTitle);
            } catch (err: any) {
              Alert.alert('Error', err.message || 'No se pudo reportar la incidencia');
            } finally {
              setLoading(false);
            }
          },
        },
      ]
    );
  };

  return (
    <View style={styles.container}>
      <Header
        title="Soporte y Emergencia"
        cashAmount={cashInHand}
        driverName={driverName}
        showBack
        onBack={onBack}
      />

      <ScrollView contentContainerStyle={styles.scrollContent}>
        {/* Top Protocol Status Banner */}
        <View style={styles.incidentTopRow}>
          <TouchableOpacity style={styles.backLink} onPress={onBack} activeOpacity={0.7}>
            <Text style={styles.backLinkIcon}>‹</Text>
            <Text style={styles.backLinkText}>Volver a la Entrega</Text>
          </TouchableOpacity>
          <View style={styles.activeIncidentPill}>
            <View style={styles.pulseDot} />
            <Text style={styles.activeIncidentText}>INCIDENCIA ACTIVA</Text>
          </View>
        </View>

        {/* Emergency Protocol Box */}
        <View style={styles.protocolCard}>
          <View style={styles.protocolLeft}>
            <View style={styles.protocolIconCircle}>
              <AlertIcon size={22} color={colors.tertiary} />
            </View>
            <View style={styles.flexText}>
              <Text style={styles.protocolSubtitle}>PROTOCOLO DE EMERGENCIA</Text>
              <Text style={styles.protocolFolio} numberOfLines={1}>
                Folio {order.folio}
              </Text>
            </View>
          </View>
          <View style={styles.finalStepBadge}>
            <Text style={styles.finalStepText}>Paso Final</Text>
          </View>
        </View>

        {/* Delivery Attempt Summary Card */}
        <View style={styles.summaryCard}>
          <View style={styles.summaryAddressRow}>
            <View style={styles.locationCircle}>
              <LocationIcon size={20} color={colors.primary} />
            </View>
            <View style={styles.summaryAddressTexts}>
              <Text style={styles.summaryAddressLabel}>PUNTO DE ENTREGA</Text>
              <Text style={styles.summaryAddressMain}>{order.deliveryAddress}</Text>
              <Text style={styles.summaryAddressSub}>
                {order.deliveryNeighborhood || 'San Miguel de Allende'}
              </Text>
            </View>
            <View style={styles.onSiteTag}>
              <Text style={styles.onSiteTagText}>En Sitio</Text>
            </View>
          </View>

          {/* Live Call Log */}
          <TouchableOpacity
            style={styles.callLogRow}
            onPress={handleCallCustomer}
            activeOpacity={0.8}
          >
            <View style={styles.callLogIcon}>
              <PhoneIcon size={16} color={colors.primary} />
            </View>
            <View style={styles.callLogTexts}>
              <Text style={styles.callLogMain}>
                {callAttempts === 0
                  ? 'Sin llamadas registradas aún'
                  : `${callAttempts} ${callAttempts === 1 ? 'llamada registrada' : 'llamadas registradas'}`}
              </Text>
              <Text style={styles.callLogSub}>Toca aquí para intentar llamar al cliente</Text>
            </View>
            <Text style={styles.callLogCheck}>{callAttempts > 0 ? '✓' : '📞'}</Text>
          </TouchableOpacity>

          {/* Live Regulatory Wait Timer */}
          <View style={[styles.timerRow, !meetsMinWait && styles.timerRowPending]}>
            <View style={styles.timerLeft}>
              <Text style={styles.timerIcon}>⏱️</Text>
              <View style={styles.flexText}>
                <Text style={styles.timerMain}>
                  Tiempo en puerta: <Text style={styles.timerBold}>{formattedWait}</Text>
                </Text>
                <Text style={[styles.timerSub, !meetsMinWait && styles.timerSubPending]}>
                  {meetsMinWait
                    ? `Cumple mínimo obligatorio (${MIN_WAIT_MINUTES_FAIL}:00 min)`
                    : `Espera mínima sugerida: ${MIN_WAIT_MINUTES_FAIL}:00 min`}
                </Text>
              </View>
            </View>
            <View style={[styles.timerGreenDot, !meetsMinWait && styles.timerAmberDot]} />
          </View>
        </View>

        {/* Incident Reasons Selector */}
        <View style={styles.reasonsHeader}>
          <Text style={styles.reasonsTitle}>Motivo de Entrega Fallida</Text>
          <Text style={styles.reasonsRequired}>* OBLIGATORIO</Text>
        </View>

        <View style={styles.reasonsList}>
          {INCIDENT_REASONS.map((item) => {
            const isSelected = selectedReason === item.id;
            return (
              <TouchableOpacity
                key={item.id}
                style={[styles.reasonCard, isSelected && styles.reasonCardSelected]}
                onPress={() => setSelectedReason(item.id)}
                activeOpacity={0.8}
              >
                <View style={[styles.reasonRadio, isSelected && styles.reasonRadioSelected]}>
                  {isSelected && <Text style={styles.reasonRadioCheck}>✓</Text>}
                </View>
                <View style={styles.reasonTexts}>
                  <Text
                    style={[styles.reasonTitle, isSelected && styles.reasonTitleSelected]}
                  >
                    {item.title}
                  </Text>
                  <Text
                    style={[styles.reasonDesc, isSelected && styles.reasonDescSelected]}
                  >
                    {item.desc}
                  </Text>
                </View>
              </TouchableOpacity>
            );
          })}
        </View>

        {/* Extra Notes Input */}
        <View style={styles.notesGroup}>
          <Text style={styles.notesInputLabel}>Comentarios adicionales / Evidencia:</Text>
          <TextInput
            style={styles.notesInput}
            placeholder="Escribe detalles del suceso o número de timbre..."
            placeholderTextColor={colors.outline}
            value={extraNotes}
            onChangeText={setExtraNotes}
            multiline
            numberOfLines={3}
          />
        </View>

        {/* Emergency Final CTA */}
        <TouchableOpacity
          style={[styles.cancelActionBtn, loading && styles.cancelActionBtnDisabled]}
          onPress={handleConfirmFailed}
          disabled={loading}
          activeOpacity={0.88}
        >
          {loading ? (
            <ActivityIndicator color={colors.onError} />
          ) : (
            <Text style={styles.cancelActionBtnText}>
              CONFIRMAR ENTREGA FALLIDA Y RETORNAR
            </Text>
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
  flexText: {
    flex: 1,
  },
  incidentTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  backLink: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  backLinkIcon: {
    fontSize: 20,
    fontWeight: '800',
    color: colors.primary,
  },
  backLinkText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.primary,
  },
  activeIncidentPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: colors.tertiaryFixed,
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
  },
  pulseDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.tertiaryContainer,
  },
  activeIncidentText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.onTertiaryFixed,
  },
  protocolCard: {
    backgroundColor: colors.surfaceContainerHigh,
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
    ...shadows.sm,
  },
  protocolLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  protocolIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 10,
    backgroundColor: 'rgba(250, 189, 0, 0.25)',
    alignItems: 'center',
    justifyContent: 'center',
  },
  protocolSubtitle: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.onSurfaceVariant,
    letterSpacing: 0.5,
  },
  protocolFolio: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.onSurface,
  },
  finalStepBadge: {
    backgroundColor: colors.secondaryFixed,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 6,
  },
  finalStepText: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.secondary,
  },
  summaryCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: 16,
    padding: 14,
    marginBottom: 12,
    ...shadows.md,
  },
  summaryAddressRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    marginBottom: 12,
  },
  locationCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.primaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
  },
  summaryAddressTexts: {
    flex: 1,
  },
  summaryAddressLabel: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.onSurfaceVariant,
    letterSpacing: 0.5,
  },
  summaryAddressMain: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.onSurface,
  },
  summaryAddressSub: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  onSiteTag: {
    backgroundColor: colors.surfaceContainer,
    paddingHorizontal: 8,
    paddingVertical: 3,
    borderRadius: 10,
  },
  onSiteTagText: {
    fontSize: 10,
    fontWeight: '700',
    color: colors.onSurfaceVariant,
  },
  callLogRow: {
    backgroundColor: colors.surfaceContainerLow,
    borderRadius: 10,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    marginBottom: 8,
  },
  callLogIcon: {
    width: 30,
    height: 30,
    borderRadius: 15,
    backgroundColor: colors.surfaceVariant,
    alignItems: 'center',
    justifyContent: 'center',
  },
  callLogTexts: {
    flex: 1,
  },
  callLogMain: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.onSurface,
  },
  callLogSub: {
    fontSize: 10,
    color: colors.onSurfaceVariant,
  },
  callLogCheck: {
    fontSize: 14,
    color: colors.emerald,
    fontWeight: '900',
  },
  timerRow: {
    backgroundColor: 'rgba(16, 185, 129, 0.1)',
    borderRadius: 10,
    padding: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  timerRowPending: {
    backgroundColor: colors.tertiaryFixed,
  },
  timerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginRight: 8,
  },
  timerIcon: {
    fontSize: 16,
  },
  timerMain: {
    fontSize: 12,
    color: colors.onSurface,
  },
  timerBold: {
    fontWeight: '800',
  },
  timerSub: {
    fontSize: 10,
    fontWeight: '600',
    color: colors.emeraldDark,
  },
  timerSubPending: {
    color: colors.onTertiaryFixedVariant,
  },
  timerGreenDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.emerald,
  },
  timerAmberDot: {
    backgroundColor: colors.tertiaryContainer,
  },
  reasonsHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  reasonsTitle: {
    fontSize: 15,
    fontWeight: '800',
    color: colors.onSurface,
  },
  reasonsRequired: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.secondary,
  },
  reasonsList: {
    gap: 8,
    marginBottom: 14,
  },
  reasonCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: 14,
    padding: 14,
    flexDirection: 'row',
    gap: 12,
    borderWidth: 1.5,
    borderColor: 'transparent',
    ...shadows.sm,
  },
  reasonCardSelected: {
    backgroundColor: colors.primaryFixed,
    borderColor: colors.primary,
  },
  reasonRadio: {
    width: 24,
    height: 24,
    borderRadius: 12,
    backgroundColor: colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 2,
  },
  reasonRadioSelected: {
    backgroundColor: colors.primary,
  },
  reasonRadioCheck: {
    color: '#ffffff',
    fontSize: 12,
    fontWeight: '900',
  },
  reasonTexts: {
    flex: 1,
  },
  reasonTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.onSurface,
  },
  reasonTitleSelected: {
    color: colors.onPrimaryFixed,
  },
  reasonDesc: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
    marginTop: 2,
    lineHeight: 15,
  },
  reasonDescSelected: {
    color: colors.onPrimaryFixedVariant,
  },
  notesGroup: {
    marginBottom: 16,
  },
  notesInputLabel: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.onSurface,
    marginBottom: 6,
  },
  notesInput: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: 12,
    padding: 12,
    fontSize: 13,
    color: colors.onSurface,
    minHeight: 70,
    textAlignVertical: 'top',
    borderWidth: 1,
    borderColor: colors.surfaceContainerHighest,
  },
  cancelActionBtn: {
    height: 58,
    backgroundColor: colors.secondary,
    borderRadius: 16,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.lg,
  },
  cancelActionBtnDisabled: {
    opacity: 0.6,
  },
  cancelActionBtnText: {
    color: colors.onSecondary,
    fontSize: 14,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
});
