import React, { useState, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  ScrollView,
  Linking,
  Alert,
  ActivityIndicator,
  Modal,
} from 'react-native';
import { colors, shadows } from '../config/theme';
import { IS_DEMO_MODE, STORE_ORIGIN, SUPPORT_PHONE } from '../config/constants';
import { Header } from '../components/Header';
import { RouteMap } from '../components/RouteMap';
import { TurnRightIcon, StraightIcon, PhoneIcon } from '../components/Icons';
import { Order } from '../types';
import { useTelemetrySocket } from '../hooks/useTelemetrySocket';
import {
  hasLocationPermissions,
  startBackgroundLocationTracking,
  setLiveLocationListener,
} from '../services/locationTask';
import { geocodeAddress } from '@bautistago/geo';
import {
  LatLng,
  calculateBearing,
  fetchStreetRoute,
} from '../services/routeService';

interface ActiveRouteScreenProps {
  order: Order;
  driverName: string;
  cashInHand: number;
  onArrivedAtDestination: (order: Order) => void;
  onReportIncident: (order: Order) => void;
  onCustomerCalled: () => void;
  onBackToOrders: () => void;
}

const SIMULATION_TICK_MS = 650;

function isPlaceholderCentroCoords(lat?: number, lng?: number): boolean {
  if (typeof lat !== 'number' || typeof lng !== 'number' || !Number.isFinite(lat) || !Number.isFinite(lng)) {
    return true;
  }
  const nearDriverFallback = Math.abs(lat - 20.9168) < 0.0002 && Math.abs(lng - -100.742) < 0.0002;
  const nearCustomerFallback = Math.abs(lat - 20.9145) < 0.0002 && Math.abs(lng - -100.7452) < 0.0002;
  return nearDriverFallback || nearCustomerFallback;
}

export function ActiveRouteScreen({
  order,
  driverName,
  cashInHand,
  onArrivedAtDestination,
  onReportIncident,
  onCustomerCalled,
  onBackToOrders,
}: ActiveRouteScreenProps) {
  const originCoords = useMemo<LatLng>(
    () => ({
      latitude: STORE_ORIGIN.latitude,
      longitude: STORE_ORIGIN.longitude,
    }),
    []
  );

  const rawDestinationCoords = useMemo<LatLng>(
    () => ({
      latitude: order.deliveryLatitude || 20.9168,
      longitude: order.deliveryLongitude || -100.742,
    }),
    [order.deliveryLatitude, order.deliveryLongitude]
  );

  const [destinationCoords, setDestinationCoords] = useState<LatLng>(rawDestinationCoords);

  // Sync destination coords with order, and auto-geocode if backend returned placeholder Centro coords
  useEffect(() => {
    let active = true;
    setDestinationCoords(rawDestinationCoords);

    const shouldAutoGeocode =
      Boolean(order.deliveryAddress) &&
      !/los laureles/i.test(order.deliveryAddress) &&
      isPlaceholderCentroCoords(order.deliveryLatitude, order.deliveryLongitude);

    if (shouldAutoGeocode) {
      void geocodeAddress(order.deliveryAddress, { fallback: rawDestinationCoords }).then((res) => {
        if (active && res.source === 'nominatim') {
          setDestinationCoords({ latitude: res.latitude, longitude: res.longitude });
        }
      });
    }

    return () => {
      active = false;
    };
  }, [order.id, order.deliveryAddress, order.deliveryLatitude, order.deliveryLongitude, rawDestinationCoords]);

  const [speed, setSpeed] = useState(0);
  const [isMapInteracting, setIsMapInteracting] = useState(false);
  const [currentCoords, setCurrentCoords] = useState<LatLng>(originCoords);

  // Street route & simulation state
  const [routePoints, setRoutePoints] = useState<LatLng[]>([originCoords, destinationCoords]);
  const [totalDistanceMeters, setTotalDistanceMeters] = useState(
    (order.distanceKm || 1.6) * 1000
  );
  const [totalDurationSeconds, setTotalDurationSeconds] = useState(
    (order.estimatedArrivalMinutes || 7) * 60
  );
  const [routeLoading, setRouteLoading] = useState(true);
  const [isSimulating, setIsSimulating] = useState(false);
  const [simIndex, setSimIndex] = useState(0);
  const [hasArrivedSim, setHasArrivedSim] = useState(false);
  const [gpsPermissionMissing, setGpsPermissionMissing] = useState(false);
  const [showLocationDisclosure, setShowLocationDisclosure] = useState(false);

  const isSimulatingRef = useRef(false);
  isSimulatingRef.current = isSimulating;

  const { emitTelemetry, triggerFlush, isConnected, pendingOutboxCount } =
    useTelemetrySocket(order.id);

  // Load street route from STORE_ORIGIN to order destination
  useEffect(() => {
    let active = true;
    setRouteLoading(true);
    setIsSimulating(false);
    setSimIndex(0);
    setHasArrivedSim(false);
    setCurrentCoords(originCoords);
    setSpeed(0);

    fetchStreetRoute(originCoords, destinationCoords, 25).then((res) => {
      if (!active) return;
      setRoutePoints(res.points);
      setTotalDistanceMeters(res.distanceMeters);
      setTotalDurationSeconds(res.durationSeconds);
      setCurrentCoords(res.points[0] || originCoords);
      setRouteLoading(false);
    });

    return () => {
      active = false;
    };
  }, [order.id, originCoords, destinationCoords]);

  // Real GPS listener (paused automatically while simulation is running)
  useEffect(() => {
    let mounted = true;
    void hasLocationPermissions().then(async (perms) => {
      if (!mounted) return;
      if (perms.foreground && perms.background) {
        const started = await startBackgroundLocationTracking(order.id);
        if (mounted) {
          setGpsPermissionMissing(!started);
        }
      } else {
        setShowLocationDisclosure(true);
      }
    });

    setLiveLocationListener((coords) => {
      if (isSimulatingRef.current) return;
      setCurrentCoords({ latitude: coords.lat, longitude: coords.lng });
      if (coords.speed !== undefined) setSpeed(Math.round(coords.speed));
      // Point is already persisted in SQLite by locationTask — just flush outbox
      void triggerFlush();
    });

    return () => {
      mounted = false;
      setLiveLocationListener(null);
    };
  }, [order.id, triggerFlush]);

  const handleConfirmLocationDisclosure = async () => {
    setShowLocationDisclosure(false);
    const started = await startBackgroundLocationTracking(order.id);
    setGpsPermissionMissing(!started);
  };

  const handleDeclineLocationDisclosure = () => {
    setShowLocationDisclosure(false);
    setGpsPermissionMissing(true);
  };

  // Delivery route simulator loop
  useEffect(() => {
    if (!isSimulating || routePoints.length < 2) return;

    const timer = setInterval(() => {
      setSimIndex((prev) => {
        const next = prev + 1;
        if (next >= routePoints.length - 1) {
          const finalPoint = routePoints[routePoints.length - 1];
          const prevPoint = routePoints[Math.max(0, routePoints.length - 2)];
          setCurrentCoords(finalPoint);
          setSpeed(0);
          setIsSimulating(false);
          setHasArrivedSim(true);

          emitTelemetry({
            lat: finalPoint.latitude,
            lng: finalPoint.longitude,
            accuracy: 3,
            speed: 0,
            heading: calculateBearing(prevPoint, finalPoint),
            timestamp: Date.now(),
          });

          Alert.alert(
            'Llegaste al domicilio',
            `El recorrido simulado llegó a ${order.deliveryAddress}. ¿Deseas pasar a confirmar la entrega?`,
            [
              { text: 'Seguir en mapa', style: 'cancel' },
              {
                text: 'Confirmar Entrega',
                onPress: () => onArrivedAtDestination(order),
              },
            ]
          );

          return routePoints.length - 1;
        }

        const prevPoint = routePoints[prev];
        const nextPoint = routePoints[next];
        const simSpeed = 30 + (next % 9); // 30–38 km/h realistic city scooter speed
        const heading = calculateBearing(prevPoint, nextPoint);

        setCurrentCoords(nextPoint);
        setSpeed(simSpeed);

        emitTelemetry({
          lat: nextPoint.latitude,
          lng: nextPoint.longitude,
          accuracy: 3,
          speed: simSpeed,
          heading,
          timestamp: Date.now(),
        });

        return next;
      });
    }, SIMULATION_TICK_MS);

    return () => clearInterval(timer);
  }, [isSimulating, routePoints, emitTelemetry, order, onArrivedAtDestination]);

  const progressRatio =
    routePoints.length > 1 ? simIndex / (routePoints.length - 1) : 0;
  const progressPercent = Math.round(progressRatio * 100);
  const remainingDistanceKm = Math.max(
    0,
    (totalDistanceMeters * (1 - progressRatio)) / 1000
  );
  const remainingEtaMin = Math.max(
    0,
    Math.ceil((totalDurationSeconds * (1 - progressRatio)) / 60)
  );

  const traveledCoordinates = useMemo(
    () => (simIndex > 0 ? routePoints.slice(0, simIndex + 1) : []),
    [routePoints, simIndex]
  );

  const remainingRouteCoordinates = useMemo(
    () => routePoints.slice(simIndex),
    [routePoints, simIndex]
  );

  const handleToggleSimulation = () => {
    if (routeLoading) return;
    if (hasArrivedSim) {
      setSimIndex(0);
      setHasArrivedSim(false);
      setCurrentCoords(routePoints[0] || originCoords);
      setIsSimulating(true);
      return;
    }
    setIsSimulating((prev) => {
      if (prev) setSpeed(0);
      return !prev;
    });
  };

  const handleResetSimulation = () => {
    setIsSimulating(false);
    setSimIndex(0);
    setHasArrivedSim(false);
    setSpeed(0);
    setCurrentCoords(routePoints[0] || originCoords);
  };

  const handleCallCustomer = () => {
    onCustomerCalled();
    void Linking.openURL(`tel:${order.customerPhone}`);
  };

  const handleCallSupport = () => {
    void Linking.openURL(`tel:${SUPPORT_PHONE}`);
  };

  return (
    <View style={styles.container}>
      <Header
        title="Ruta GPS"
        cashAmount={cashInHand}
        driverName={driverName}
        showBack
        onBack={onBackToOrders}
        online={isConnected || isSimulating}
        pendingSyncCount={pendingOutboxCount}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        bounces={false}
        scrollEnabled={!isMapInteracting}
      >
        {/* 1. High-Contrast Sunlight Step-by-Step Navigation Banner */}
        <View style={styles.navBanner}>
          <View style={styles.navTopRow}>
            <View style={styles.gpsAccuracyPill}>
              <View
                style={[
                  styles.gpsPingDot,
                  isSimulating && styles.gpsPingDotSim,
                ]}
              />
              <Text style={styles.gpsAccuracyText}>
                {isSimulating
                  ? `SIMULACIÓN ACTIVA (${progressPercent}%)`
                  : hasArrivedSim
                    ? 'DESTINO ALCANZADO'
                    : 'SALIDA: LOCAL BASE'}
              </Text>
            </View>
            <View style={styles.speedBox}>
              <Text style={styles.speedNumber}>{speed}</Text>
              <Text style={styles.speedUnit}>km/h</Text>
            </View>
          </View>

          <View style={styles.maneuverRow}>
            <View style={styles.maneuverIconBox}>
              <TurnRightIcon size={30} color={colors.primary} />
            </View>
            <View style={styles.maneuverTextGroup}>
              <Text style={styles.maneuverDistance}>
                {hasArrivedSim
                  ? 'EN EL DOMICILIO'
                  : `RESTAN ${remainingDistanceKm.toFixed(1)} KM`}
              </Text>
              <Text style={styles.maneuverInstruction} numberOfLines={2}>
                {hasArrivedSim
                  ? `Llegaste a ${order.deliveryAddress}`
                  : `Ruta hacia ${order.deliveryAddress}`}
              </Text>
            </View>
          </View>

          <View style={styles.nextManeuverPill}>
            <StraightIcon size={16} color={colors.onPrimary} />
            <Text style={styles.nextManeuverText} numberOfLines={1}>
              Origen: <Text style={styles.boldWhite}>1o. de Mayo 68, Ignacio Ramírez</Text>
            </Text>
          </View>
        </View>

        {/* 1a. GPS permission warning if denied */}
        {gpsPermissionMissing && (
          <View style={styles.gpsWarningBar}>
            <Text style={styles.gpsWarningText}>
              ⚠️ Permiso de ubicación en segundo plano no concedido. Actívalo en Ajustes para compartir tu ruta en vivo.
            </Text>
          </View>
        )}

        {/* 1b. Simulation Controls Bar (Demo/Dev mode only) */}
        {IS_DEMO_MODE && (
        <View style={styles.simBar}>
          <View style={styles.simInfo}>
            <Text style={styles.simLabel}>MODO SIMULADOR</Text>
            <Text style={styles.simStatus} numberOfLines={1}>
              {routeLoading
                ? 'Calculando ruta por calles...'
                : isSimulating
                  ? `Avanzando desde local • ${progressPercent}%`
                  : hasArrivedSim
                    ? 'Recorrido completado (100%)'
                    : 'Listo en 1o. de Mayo 68'}
            </Text>
          </View>

          <View style={styles.simButtons}>
            {simIndex > 0 && (
              <TouchableOpacity
                style={styles.simResetBtn}
                onPress={handleResetSimulation}
                activeOpacity={0.8}
              >
                <Text style={styles.simResetText}>↺</Text>
              </TouchableOpacity>
            )}

            <TouchableOpacity
              style={[
                styles.simToggleBtn,
                isSimulating && styles.simToggleBtnActive,
              ]}
              onPress={handleToggleSimulation}
              disabled={routeLoading}
              activeOpacity={0.85}
            >
              {routeLoading ? (
                <ActivityIndicator size="small" color={colors.onPrimary} />
              ) : (
                <Text style={styles.simToggleText}>
                  {isSimulating
                    ? '⏸ Pausar'
                    : hasArrivedSim
                      ? '↻ Repetir'
                      : '▶ Simular'}
                </Text>
              )}
            </TouchableOpacity>
          </View>
        </View>
        )}

        {/* 2. Interactive Route Map */}
        <RouteMap
          originCoords={originCoords}
          originTitle={STORE_ORIGIN.shortName}
          originAddress={STORE_ORIGIN.address}
          destinationAddress={order.deliveryAddress}
          destinationCoords={destinationCoords}
          currentCoords={currentCoords}
          routeCoordinates={remainingRouteCoordinates}
          traveledCoordinates={traveledCoordinates}
          speed={speed}
          onReportIssue={() => onReportIncident(order)}
          onMapTouchStart={() => setIsMapInteracting(true)}
          onMapTouchEnd={() => setIsMapInteracting(false)}
        />

        {/* 3. Bottom Delivery Control Sheet */}
        <View style={styles.bottomSheet}>
          <View style={styles.sheetHandle} />

          {/* Header Folio & Customer */}
          <View style={styles.sheetTopRow}>
            <View style={styles.sheetTopLeft}>
              <View style={styles.folioBadgeRow}>
                <View style={styles.folioBadge}>
                  <Text style={styles.folioBadgeText}>{order.folio}</Text>
                </View>
                <Text style={styles.verifiedBadge}>✓ Verificado</Text>
              </View>
              <Text style={styles.customerName}>{order.customerName}</Text>
              <Text style={styles.customerAddress} numberOfLines={1}>
                {order.deliveryAddress} {order.deliveryInterior ? `• ${order.deliveryInterior}` : ''}
              </Text>
            </View>

            <View style={styles.etaBox}>
              <View style={styles.etaTimeRow}>
                <Text style={styles.etaTimeNum}>{remainingEtaMin}</Text>
                <Text style={styles.etaTimeMin}>min</Text>
              </View>
              <Text style={styles.etaDistance}>
                {remainingDistanceKm.toFixed(1)} km • {order.maxArrivalTime || '12:45 PM'}
              </Text>
            </View>
          </View>

          {/* Special Customer Instructions Note */}
          <View style={styles.notesBox}>
            <Text style={styles.notesIcon}>💬</Text>
            <View style={styles.notesTextGroup}>
              <Text style={styles.notesLabel}>NOTA DE ENTREGA</Text>
              <Text style={styles.notesContent}>
                "{order.deliveryNotes || 'Timbre blanco al lado de la reja negra. Si no responde llamar por teléfono directo.'}"
              </Text>
            </View>
          </View>

          {/* Direct Communication Buttons */}
          <View style={styles.actionsRow}>
            <TouchableOpacity
              style={styles.callCustomerBtn}
              onPress={handleCallCustomer}
              activeOpacity={0.8}
            >
              <PhoneIcon size={18} color={colors.onPrimary} />
              <Text style={styles.callCustomerText}>Llamar Cliente</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.callSupportBtn}
              onPress={handleCallSupport}
              activeOpacity={0.8}
            >
              <Text style={styles.supportIcon}>🎧</Text>
              <Text style={styles.callSupportText}>Soporte Matriz</Text>
            </TouchableOpacity>
          </View>

          {/* Giant Primary Immediate Action Button */}
          <TouchableOpacity
            style={styles.giantArriveBtn}
            onPress={() => onArrivedAtDestination(order)}
            activeOpacity={0.88}
          >
            <Text style={styles.giantArriveIcon}>📍</Text>
            <Text style={styles.giantArriveText}>LLEGUÉ AL DOMICILIO</Text>
          </TouchableOpacity>

          {/* Secondary Link for Reporting Issues */}
          <TouchableOpacity
            style={styles.issueLink}
            onPress={() => onReportIncident(order)}
            activeOpacity={0.7}
          >
            <Text style={styles.issueLinkIcon}>⚠️</Text>
            <Text style={styles.issueLinkText}>¿Problemas con la entrega? Reportar incidencia</Text>
          </TouchableOpacity>
        </View>
      </ScrollView>

      {/* Prominent Disclosure Modal for Background Location (Google Play Policy) */}
      <Modal
        visible={showLocationDisclosure}
        transparent
        animationType="fade"
        onRequestClose={handleDeclineLocationDisclosure}
      >
        <View style={styles.disclosureOverlay}>
          <View style={styles.disclosureCard}>
            <Text style={styles.disclosureIcon}>📍</Text>
            <Text style={styles.disclosureTitle}>Permiso de Ubicación en Segundo Plano</Text>
            <Text style={styles.disclosureBody}>
              BautistaGo Repartidor recopila datos de tu ubicación para habilitar la navegación y el seguimiento en vivo del pedido hacia la cocina y el cliente, incluso cuando la aplicación está cerrada o no está en uso, únicamente mientras tienes una entrega activa.
            </Text>
            <Text style={styles.disclosureSub}>
              El rastreo se detiene automáticamente al pausar tu turno, concluir la entrega o cerrar sesión.
            </Text>

            <View style={styles.disclosureActions}>
              <TouchableOpacity
                style={styles.disclosureDeclineBtn}
                onPress={handleDeclineLocationDisclosure}
                activeOpacity={0.8}
              >
                <Text style={styles.disclosureDeclineText}>Ahora no</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.disclosureConfirmBtn}
                onPress={() => void handleConfirmLocationDisclosure()}
                activeOpacity={0.85}
              >
                <Text style={styles.disclosureConfirmText}>Continuar y Permitir</Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: colors.surface,
  },
  scrollContent: {
    paddingBottom: 24,
  },
  navBanner: {
    backgroundColor: colors.primary,
    paddingHorizontal: 16,
    paddingVertical: 12,
    ...shadows.lg,
  },
  navTopRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  gpsAccuracyPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.18)',
    paddingHorizontal: 10,
    paddingVertical: 4,
    borderRadius: 14,
  },
  gpsPingDot: {
    width: 8,
    height: 8,
    borderRadius: 4,
    backgroundColor: '#34d399',
  },
  gpsPingDotSim: {
    backgroundColor: colors.tertiaryFixedDim,
  },
  gpsAccuracyText: {
    color: colors.onPrimary,
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  speedBox: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 3,
    backgroundColor: 'rgba(255, 255, 255, 0.2)',
    paddingHorizontal: 12,
    paddingVertical: 4,
    borderRadius: 8,
  },
  speedNumber: {
    color: colors.onPrimary,
    fontSize: 22,
    fontWeight: '900',
  },
  speedUnit: {
    color: 'rgba(255, 255, 255, 0.85)',
    fontSize: 10,
    fontWeight: '700',
  },
  maneuverRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    marginVertical: 4,
  },
  maneuverIconBox: {
    width: 48,
    height: 48,
    borderRadius: 14,
    backgroundColor: colors.onPrimary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
  },
  maneuverTextGroup: {
    flex: 1,
  },
  maneuverDistance: {
    color: 'rgba(255, 255, 255, 0.8)',
    fontSize: 11,
    fontWeight: '800',
    letterSpacing: 0.5,
  },
  maneuverInstruction: {
    color: colors.onPrimary,
    fontSize: 16,
    fontWeight: '900',
    lineHeight: 21,
  },
  nextManeuverPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    backgroundColor: 'rgba(255, 255, 255, 0.12)',
    paddingHorizontal: 10,
    paddingVertical: 6,
    borderRadius: 8,
    marginTop: 8,
  },
  nextManeuverText: {
    color: colors.onPrimary,
    fontSize: 12,
    flex: 1,
  },
  boldWhite: {
    fontWeight: '800',
  },
  gpsWarningBar: {
    backgroundColor: colors.errorContainer,
    paddingHorizontal: 16,
    paddingVertical: 8,
  },
  gpsWarningText: {
    color: colors.onErrorContainer,
    fontSize: 11,
    fontWeight: '700',
  },
  simBar: {
    backgroundColor: colors.surfaceContainerLowest,
    paddingHorizontal: 16,
    paddingVertical: 10,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    borderBottomWidth: 1,
    borderBottomColor: colors.surfaceContainerHighest,
  },
  simInfo: {
    flex: 1,
  },
  simLabel: {
    fontSize: 9,
    fontWeight: '900',
    color: colors.primary,
    letterSpacing: 0.5,
  },
  simStatus: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.onSurface,
    marginTop: 1,
  },
  simButtons: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
  },
  simResetBtn: {
    width: 36,
    height: 36,
    borderRadius: 10,
    backgroundColor: colors.surfaceContainer,
    alignItems: 'center',
    justifyContent: 'center',
  },
  simResetText: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.onSurface,
  },
  simToggleBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    height: 36,
    borderRadius: 10,
    alignItems: 'center',
    justifyContent: 'center',
    minWidth: 96,
  },
  simToggleBtnActive: {
    backgroundColor: colors.emeraldDark,
  },
  simToggleText: {
    color: colors.onPrimary,
    fontSize: 12,
    fontWeight: '800',
  },
  bottomSheet: {
    backgroundColor: colors.surfaceContainerLowest,
    borderTopLeftRadius: 24,
    borderTopRightRadius: 24,
    paddingHorizontal: 16,
    paddingTop: 12,
    paddingBottom: 20,
    marginTop: -18,
    ...shadows.lg,
  },
  sheetHandle: {
    width: 40,
    height: 4,
    borderRadius: 2,
    backgroundColor: colors.surfaceVariant,
    alignSelf: 'center',
    marginBottom: 12,
  },
  sheetTopRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    marginBottom: 12,
  },
  sheetTopLeft: {
    flex: 1,
    marginRight: 10,
  },
  folioBadgeRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    marginBottom: 4,
  },
  folioBadge: {
    backgroundColor: colors.primaryFixed,
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 6,
  },
  folioBadgeText: {
    color: colors.onPrimaryFixed,
    fontSize: 11,
    fontWeight: '800',
  },
  verifiedBadge: {
    color: colors.emeraldDark,
    fontSize: 11,
    fontWeight: '800',
  },
  customerName: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.onSurface,
  },
  customerAddress: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
    marginTop: 2,
  },
  etaBox: {
    backgroundColor: colors.surfaceContainerLow,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 12,
    alignItems: 'flex-end',
  },
  etaTimeRow: {
    flexDirection: 'row',
    alignItems: 'baseline',
    gap: 2,
  },
  etaTimeNum: {
    fontSize: 22,
    fontWeight: '900',
    color: colors.primary,
  },
  etaTimeMin: {
    fontSize: 12,
    fontWeight: '800',
    color: colors.primary,
  },
  etaDistance: {
    fontSize: 10,
    color: colors.onSurfaceVariant,
    marginTop: 2,
  },
  notesBox: {
    backgroundColor: colors.tertiaryFixed,
    borderRadius: 12,
    padding: 12,
    flexDirection: 'row',
    gap: 8,
    marginBottom: 14,
  },
  notesIcon: {
    fontSize: 16,
    marginTop: 2,
  },
  notesTextGroup: {
    flex: 1,
  },
  notesLabel: {
    fontSize: 9,
    fontWeight: '900',
    color: colors.onTertiaryFixedVariant,
    letterSpacing: 0.5,
    marginBottom: 2,
  },
  notesContent: {
    fontSize: 12,
    fontWeight: '600',
    color: colors.onTertiaryFixed,
    lineHeight: 16,
  },
  actionsRow: {
    flexDirection: 'row',
    gap: 10,
    marginBottom: 12,
  },
  callCustomerBtn: {
    flex: 1,
    height: 48,
    backgroundColor: colors.emeraldDark,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    ...shadows.sm,
  },
  callCustomerText: {
    color: colors.onPrimary,
    fontSize: 13,
    fontWeight: '800',
  },
  callSupportBtn: {
    flex: 1,
    height: 48,
    backgroundColor: colors.surfaceContainer,
    borderRadius: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
  },
  supportIcon: {
    fontSize: 16,
  },
  callSupportText: {
    color: colors.onSurface,
    fontSize: 13,
    fontWeight: '700',
  },
  giantArriveBtn: {
    height: 58,
    backgroundColor: colors.secondary,
    borderRadius: 14,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 8,
    marginBottom: 12,
    ...shadows.lg,
  },
  giantArriveIcon: {
    fontSize: 22,
  },
  giantArriveText: {
    color: colors.onSecondary,
    fontSize: 16,
    fontWeight: '900',
    letterSpacing: 0.5,
  },
  issueLink: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 4,
    paddingVertical: 6,
  },
  issueLinkIcon: {
    fontSize: 13,
  },
  issueLinkText: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
    fontWeight: '600',
  },
  disclosureOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0, 0, 0, 0.55)',
    justifyContent: 'center',
    paddingHorizontal: 20,
  },
  disclosureCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: 18,
    padding: 20,
    ...shadows.lg,
  },
  disclosureIcon: {
    fontSize: 32,
    textAlign: 'center',
    marginBottom: 8,
  },
  disclosureTitle: {
    fontSize: 17,
    fontWeight: '800',
    color: colors.onSurface,
    textAlign: 'center',
    marginBottom: 10,
  },
  disclosureBody: {
    fontSize: 13,
    lineHeight: 20,
    color: colors.onSurfaceVariant,
    marginBottom: 10,
  },
  disclosureSub: {
    fontSize: 12,
    lineHeight: 18,
    color: colors.onPrimaryFixedVariant,
    backgroundColor: colors.primaryFixed,
    padding: 10,
    borderRadius: 10,
    fontWeight: '600',
    marginBottom: 16,
  },
  disclosureActions: {
    flexDirection: 'row',
    gap: 10,
  },
  disclosureDeclineBtn: {
    flex: 1,
    height: 46,
    borderRadius: 12,
    backgroundColor: colors.surfaceContainerHigh,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disclosureDeclineText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.onSurfaceVariant,
  },
  disclosureConfirmBtn: {
    flex: 1.4,
    height: 46,
    borderRadius: 12,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  disclosureConfirmText: {
    fontSize: 13,
    fontWeight: '800',
    color: colors.onPrimary,
  },
});
