import React, { useState, useEffect, useCallback } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  TouchableOpacity,
  RefreshControl,
  Linking,
  Alert,
} from 'react-native';
import { colors, shadows } from '../config/theme';
import { SUPPORT_PHONE } from '../config/constants';
import { LegalDocumentType } from '../config/legalDocuments';
import { Header } from '../components/Header';
import { SatelliteIcon } from '../components/Icons';
import { DriverIdentityCard } from '../components/DriverIdentityCard';
import { PriorityOrderCard } from '../components/PriorityOrderCard';
import { Order, User } from '../types';
import { fetchReadyOrders, updateOrderStatus } from '../services/api';

interface OrdersListScreenProps {
  currentUser: User;
  activeOrder: Order | null;
  cashInHand: number;
  deliveriesToday: number;
  isPaused: boolean;
  onTogglePause: () => void;
  onStartRoute: (order: Order) => void;
  onAcceptOrder: (order: Order) => void;
  onCustomerCalled: () => void;
  onOpenLegal: (doc: LegalDocumentType) => void;
  onLogout: () => void;
}

export function OrdersListScreen({
  currentUser,
  activeOrder,
  cashInHand,
  deliveriesToday,
  isPaused,
  onTogglePause,
  onStartRoute,
  onAcceptOrder,
  onCustomerCalled,
  onOpenLegal,
  onLogout,
}: OrdersListScreenProps) {
  const [activeTab, setActiveTab] = useState<'assigned' | 'pool'>(
    activeOrder ? 'assigned' : 'pool'
  );
  const [availableOrders, setAvailableOrders] = useState<Order[]>([]);
  const [refreshing, setRefreshing] = useState(false);

  const loadOrders = useCallback(async () => {
    setRefreshing(true);
    try {
      const orders = await fetchReadyOrders();
      setAvailableOrders(orders);
    } catch (err) {
      console.warn('Error loading orders:', err);
    } finally {
      setRefreshing(false);
    }
  }, []);

  useEffect(() => {
    void loadOrders();
  }, [loadOrders]);

  const handleAcceptFromPool = (order: Order) => {
    if (isPaused) {
      Alert.alert(
        'Turno Pausado',
        'Reanuda tu turno para aceptar nuevos pedidos de la bolsa.'
      );
      return;
    }

    Alert.alert(
      'Aceptar Pedido (Solo Efectivo)',
      `¿Deseas tomar la entrega ${order.folio} hacia ${order.deliveryAddress} por $${order.total.toFixed(2)} MXN en efectivo?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Aceptar Misión',
          style: 'default',
          onPress: async () => {
            const result = await updateOrderStatus(order.id, 'OUT_FOR_DELIVERY');
            if (!result.ok) {
              Alert.alert('No se pudo aceptar', result.error || 'Intenta nuevamente.');
              return;
            }
            onAcceptOrder(order);
            setActiveTab('assigned');
          },
        },
      ]
    );
  };

  const handleCallCustomer = (phone: string) => {
    onCustomerCalled();
    void Linking.openURL(`tel:${phone}`);
  };

  const handleCallKitchen = () => {
    void Linking.openURL(`tel:${SUPPORT_PHONE}`);
  };

  return (
    <View style={styles.container}>
      <Header
        title="Pedidos"
        cashAmount={cashInHand}
        driverName={currentUser.name}
        online={!isPaused}
      />

      <ScrollView
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={refreshing}
            onRefresh={loadOrders}
            colors={[colors.primary]}
          />
        }
      >
        {/* 1. Operational Status Banner */}
        <View style={styles.statusBanner}>
          <View style={styles.statusBannerLeft}>
            <View style={styles.pingContainer}>
              <View style={[styles.pingCircle, isPaused && styles.pingCirclePaused]} />
            </View>
            <View>
              <View style={styles.gpsRow}>
                <SatelliteIcon size={14} color={colors.primary} />
                <Text style={styles.gpsTitle}>
                  {isPaused ? 'Turno Pausado' : 'Turno Activo • GPS Listo'}
                </Text>
              </View>
              <Text style={styles.gpsSubtitle}>
                {isPaused
                  ? 'Seguimiento en segundo plano detenido'
                  : 'Cobros exclusivamente en efectivo'}
              </Text>
            </View>
          </View>

          <TouchableOpacity
            style={styles.pauseBtn}
            onPress={onTogglePause}
            activeOpacity={0.8}
          >
            <Text style={styles.pauseBtnIcon}>{isPaused ? '▶️' : '⏸️'}</Text>
            <Text style={styles.pauseBtnText}>{isPaused ? 'Reanudar' : 'Pausar'}</Text>
          </TouchableOpacity>
        </View>

        {/* 2. Rider Identity & Wallet Capsule */}
        <DriverIdentityCard
          currentUser={currentUser}
          cashInHand={cashInHand}
          deliveriesToday={deliveriesToday}
        />

        {/* 3. Segmented Tabs */}
        <View style={styles.tabsContainer}>
          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'assigned' && styles.tabButtonActive]}
            onPress={() => setActiveTab('assigned')}
            activeOpacity={0.8}
          >
            <Text style={styles.tabIcon}>🏍️</Text>
            <Text style={[styles.tabText, activeTab === 'assigned' && styles.tabTextActive]}>
              En Curso ({activeOrder ? 1 : 0})
            </Text>
          </TouchableOpacity>

          <TouchableOpacity
            style={[styles.tabButton, activeTab === 'pool' && styles.tabButtonActive]}
            onPress={() => setActiveTab('pool')}
            activeOpacity={0.8}
          >
            <Text style={styles.tabIcon}>🛍️</Text>
            <Text style={[styles.tabText, activeTab === 'pool' && styles.tabTextActive]}>
              Disponibles ({availableOrders.length})
            </Text>
            {availableOrders.length > 0 && <View style={styles.badgeDot} />}
          </TouchableOpacity>
        </View>

        {/* SECTION 1: Pedido Activo Asignado */}
        {activeTab === 'assigned' && (
          <View style={styles.sectionContainer}>
            {activeOrder ? (
              <PriorityOrderCard
                order={activeOrder}
                onStartRoute={onStartRoute}
                onCallCustomer={handleCallCustomer}
                onCallKitchen={handleCallKitchen}
              />
            ) : (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyIcon}>🛵</Text>
                <Text style={styles.emptyTitle}>Sin misión en curso</Text>
                <Text style={styles.emptySubtitle}>
                  Selecciona una de las órdenes disponibles en la pestaña contigua para iniciar tu ruta.
                </Text>
                <TouchableOpacity
                  style={styles.emptyActionBtn}
                  onPress={() => setActiveTab('pool')}
                  activeOpacity={0.8}
                >
                  <Text style={styles.emptyActionBtnText}>VER PEDIDOS DISPONIBLES</Text>
                </TouchableOpacity>
              </View>
            )}
          </View>
        )}

        {/* SECTION 2: Bolsa de Pedidos Disponibles */}
        {activeTab === 'pool' && (
          <View style={styles.sectionContainer}>
            <View style={styles.poolHeader}>
              <Text style={styles.poolTitle}>Bolsa Libre de Pedidos</Text>
              <Text style={styles.poolRefreshText}>Desliza para actualizar</Text>
            </View>

            {availableOrders.length === 0 ? (
              <View style={styles.emptyCard}>
                <Text style={styles.emptyIcon}>📦</Text>
                <Text style={styles.emptyTitle}>Sin pedidos disponibles</Text>
                <Text style={styles.emptySubtitle}>
                  Cuando cocina marque nuevas comandas listas, aparecerán aquí automáticamente.
                </Text>
              </View>
            ) : (
              availableOrders.map((order) => (
                <View key={order.id} style={styles.poolOrderCard}>
                  <View style={styles.poolCardTop}>
                    <View style={styles.poolTopLeft}>
                      <View style={styles.folioTag}>
                        <Text style={styles.folioText}>{order.folio}</Text>
                      </View>
                      <View style={styles.cashPill}>
                        <Text style={styles.cashPillText}>EFECTIVO</Text>
                      </View>
                    </View>
                    <View style={styles.distanceBadge}>
                      <Text style={styles.distanceKm}>{order.distanceKm || 2.1} km</Text>
                      <Text style={styles.distanceEta}>
                        ~ {order.estimatedArrivalMinutes || 10} min
                      </Text>
                    </View>
                  </View>

                  <View style={styles.poolCardBody}>
                    <Text style={styles.poolCustomer}>{order.customerName}</Text>
                    <Text style={styles.poolAddress}>{order.deliveryAddress}</Text>
                    <Text style={styles.poolItems} numberOfLines={2}>
                      {order.items?.map((i) => `${i.quantity}x ${i.productName}`).join(', ')}
                    </Text>
                  </View>

                  <View style={styles.poolCardBottom}>
                    <View>
                      <Text style={styles.poolTotalLabel}>Total a cobrar en efectivo:</Text>
                      <Text style={styles.poolTotalValue}>${order.total.toFixed(2)} MXN</Text>
                    </View>

                    <TouchableOpacity
                      style={styles.acceptMissionBtn}
                      onPress={() => handleAcceptFromPool(order)}
                      activeOpacity={0.8}
                    >
                      <Text style={styles.acceptMissionBtnText}>ACEPTAR MISIÓN</Text>
                    </TouchableOpacity>
                  </View>
                </View>
              ))
            )}
          </View>
        )}

        {/* Legal & Privacy Card */}
        <View style={styles.legalCard}>
          <Text style={styles.legalCardTitle}>INFORMACIÓN LEGAL</Text>
          <View style={styles.legalButtonsRow}>
            <TouchableOpacity
              style={styles.legalItemBtn}
              onPress={() => onOpenLegal('TERMS')}
              activeOpacity={0.75}
            >
              <Text style={styles.legalItemIcon}>📄</Text>
              <Text style={styles.legalItemText}>Términos y Condiciones</Text>
            </TouchableOpacity>

            <TouchableOpacity
              style={styles.legalItemBtn}
              onPress={() => onOpenLegal('PRIVACY')}
              activeOpacity={0.75}
            >
              <Text style={styles.legalItemIcon}>🔒</Text>
              <Text style={styles.legalItemText}>Política de Privacidad</Text>
            </TouchableOpacity>
          </View>
        </View>

        {/* Logout helper button */}
        <TouchableOpacity style={styles.logoutBtn} onPress={onLogout} activeOpacity={0.7}>
          <Text style={styles.logoutText}>Cerrar Turno de Reparto</Text>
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
  statusBanner: {
    backgroundColor: colors.surfaceContainer,
    borderRadius: 14,
    padding: 12,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 10,
    marginBottom: 12,
    ...shadows.sm,
  },
  statusBannerLeft: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
  },
  pingContainer: {
    width: 14,
    height: 14,
    alignItems: 'center',
    justifyContent: 'center',
  },
  pingCircle: {
    width: 10,
    height: 10,
    borderRadius: 5,
    backgroundColor: colors.emerald,
  },
  pingCirclePaused: {
    backgroundColor: colors.secondary,
  },
  gpsRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  gpsTitle: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.onSurface,
  },
  gpsSubtitle: {
    fontSize: 11,
    color: colors.onSurfaceVariant,
  },
  pauseBtn: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: colors.surfaceContainerHighest,
    paddingHorizontal: 12,
    paddingVertical: 8,
    borderRadius: 8,
    gap: 4,
  },
  pauseBtnIcon: {
    fontSize: 12,
  },
  pauseBtnText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.onSurface,
  },
  tabsContainer: {
    flexDirection: 'row',
    backgroundColor: colors.surfaceContainer,
    borderRadius: 14,
    padding: 4,
    marginBottom: 12,
    ...shadows.sm,
  },
  tabButton: {
    flex: 1,
    height: 44,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    borderRadius: 10,
    gap: 6,
  },
  tabButtonActive: {
    backgroundColor: colors.surfaceContainerLowest,
    ...shadows.sm,
  },
  tabIcon: {
    fontSize: 16,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '700',
    color: colors.onSurfaceVariant,
  },
  tabTextActive: {
    color: colors.primary,
  },
  badgeDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
    backgroundColor: colors.secondary,
  },
  sectionContainer: {
    marginBottom: 12,
  },
  emptyCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: 16,
    padding: 28,
    alignItems: 'center',
    ...shadows.sm,
  },
  emptyIcon: {
    fontSize: 38,
    marginBottom: 10,
  },
  emptyTitle: {
    fontSize: 16,
    fontWeight: '800',
    color: colors.onSurface,
    marginBottom: 4,
  },
  emptySubtitle: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
    textAlign: 'center',
    lineHeight: 18,
    marginBottom: 16,
  },
  emptyActionBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 18,
    paddingVertical: 11,
    borderRadius: 10,
  },
  emptyActionBtnText: {
    color: colors.onPrimary,
    fontSize: 12,
    fontWeight: '800',
  },
  poolHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 10,
  },
  poolTitle: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.onSurface,
  },
  poolRefreshText: {
    fontSize: 11,
    color: colors.outline,
  },
  poolOrderCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: 14,
    padding: 14,
    marginBottom: 10,
    ...shadows.sm,
  },
  poolCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: 8,
  },
  poolTopLeft: {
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
  cashPill: {
    backgroundColor: colors.emeraldLight,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 6,
  },
  cashPillText: {
    fontSize: 9,
    fontWeight: '800',
    color: colors.emeraldDark,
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
  poolCardBody: {
    marginBottom: 10,
  },
  poolCustomer: {
    fontSize: 14,
    fontWeight: '800',
    color: colors.onSurface,
  },
  poolAddress: {
    fontSize: 12,
    color: colors.onSurfaceVariant,
    marginTop: 2,
  },
  poolItems: {
    fontSize: 11,
    color: colors.outline,
    marginTop: 4,
  },
  poolCardBottom: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    borderTopWidth: 1,
    borderTopColor: colors.surfaceContainerHigh,
    paddingTop: 10,
  },
  poolTotalLabel: {
    fontSize: 10,
    color: colors.onSurfaceVariant,
  },
  poolTotalValue: {
    fontSize: 16,
    fontWeight: '900',
    color: colors.secondary,
  },
  acceptMissionBtn: {
    backgroundColor: colors.primary,
    paddingHorizontal: 14,
    paddingVertical: 10,
    borderRadius: 10,
  },
  acceptMissionBtnText: {
    color: colors.onPrimary,
    fontSize: 11,
    fontWeight: '800',
  },
  legalCard: {
    backgroundColor: colors.surfaceContainerLowest,
    borderRadius: 14,
    padding: 12,
    marginTop: 4,
    borderWidth: 1,
    borderColor: colors.surfaceContainerHigh,
    ...shadows.sm,
  },
  legalCardTitle: {
    fontSize: 10,
    fontWeight: '800',
    color: colors.onSurfaceVariant,
    letterSpacing: 0.6,
    marginBottom: 8,
  },
  legalButtonsRow: {
    flexDirection: 'row',
    gap: 8,
  },
  legalItemBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 6,
    backgroundColor: colors.surfaceContainerLow,
    paddingVertical: 10,
    paddingHorizontal: 8,
    borderRadius: 10,
  },
  legalItemIcon: {
    fontSize: 13,
  },
  legalItemText: {
    fontSize: 11,
    fontWeight: '700',
    color: colors.primary,
  },
  logoutBtn: {
    marginTop: 8,
    paddingVertical: 14,
    alignItems: 'center',
  },
  logoutText: {
    fontSize: 12,
    fontWeight: '700',
    color: colors.outline,
  },
});
