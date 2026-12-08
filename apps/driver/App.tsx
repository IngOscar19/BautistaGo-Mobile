import React, { useState, useEffect, useRef, useCallback } from 'react';
import {
  StyleSheet,
  View,
  Text,
  Image,
  SafeAreaView,
  Platform,
  StatusBar as RNStatusBar,
  BackHandler,
  Modal,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { colors, shadows } from './src/config/theme';
import { IS_DEMO_MODE } from './src/config/constants';
import { LEGAL_VERSION, LegalDocumentType } from './src/config/legalDocuments';
import { User, Order } from './src/types';
import {
  getAuth,
  clearAuth,
  saveActiveOrder,
  getSavedActiveOrder,
  getActiveOrderId,
  getDailyShiftMetrics,
  recordCashDeliveryInShift,
  getLegalConsent,
  saveLegalConsent,
  registerTokenStorage,
  LegalConsentRecord,
} from './src/services/authStorage';
import { secureTokenStorage } from './src/services/secureTokenStorage';
import {
  MOCK_ORDERS,
  fetchOrderById,
  registerSessionExpiredHandler,
  updateMyAvailability,
} from './src/services/api';
import { stopBackgroundLocationTracking } from './src/services/locationTask';
import { LoginScreen } from './src/screens/LoginScreen';
import { OrdersListScreen } from './src/screens/OrdersListScreen';
import { ActiveRouteScreen } from './src/screens/ActiveRouteScreen';
import { ConfirmDeliveryScreen } from './src/screens/ConfirmDeliveryScreen';
import { FailedDeliveryScreen } from './src/screens/FailedDeliveryScreen';
import { LegalDocumentScreen } from './src/screens/LegalDocumentScreen';

type ScreenName = 'LOGIN' | 'ORDERS' | 'ROUTE' | 'CONFIRM' | 'FAILED';

// Encrypt auth tokens in hardware-backed Keychain/Keystore before any storage call
registerTokenStorage(secureTokenStorage);

export default function App() {
  const [currentScreen, setCurrentScreen] = useState<ScreenName>('LOGIN');
  const [currentUser, setCurrentUser] = useState<User | null>(null);
  const [activeOrder, setActiveOrder] = useState<Order | null>(null);
  const [cashInHand, setCashInHand] = useState<number>(0);
  const [deliveriesToday, setDeliveriesToday] = useState<number>(0);
  const [isShiftPaused, setIsShiftPaused] = useState<boolean>(false);
  const [doorArrivedAt, setDoorArrivedAt] = useState<number | null>(null);
  const [customerCallCount, setCustomerCallCount] = useState<number>(0);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  const [isInitializing, setIsInitializing] = useState(true);
  const [legalConsent, setLegalConsent] = useState<LegalConsentRecord | null>(null);
  const [legalAccepted, setLegalAccepted] = useState<boolean>(false);
  const [activeLegalDoc, setActiveLegalDoc] = useState<LegalDocumentType | null>(null);

  const toastTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const showToast = useCallback((msg: string) => {
    if (toastTimerRef.current) {
      clearTimeout(toastTimerRef.current);
    }
    setToastMessage(msg);
    toastTimerRef.current = setTimeout(() => {
      setToastMessage(null);
      toastTimerRef.current = null;
    }, 3500);
  }, []);

  useEffect(() => {
    return () => {
      if (toastTimerRef.current) {
        clearTimeout(toastTimerRef.current);
      }
    };
  }, []);

  const handleLogout = useCallback(async (reason?: string) => {
    await stopBackgroundLocationTracking();
    await clearAuth();
    await saveActiveOrder(null);
    setCurrentUser(null);
    setActiveOrder(null);
    setDoorArrivedAt(null);
    setCustomerCallCount(0);
    setIsShiftPaused(false);
    setCurrentScreen('LOGIN');
    if (reason) {
      showToast(reason);
    }
  }, [showToast]);

  // Listen for 401 session expiration from API client
  useEffect(() => {
    registerSessionExpiredHandler(() => {
      void handleLogout('Tu sesión expiró. Inicia sesión nuevamente.');
    });
    return () => registerSessionExpiredHandler(null);
  }, [handleLogout]);

  // Restore saved session, daily shift metrics, and active order
  useEffect(() => {
    async function initSession() {
      try {
        const [{ user }, metrics, savedConsent] = await Promise.all([
          getAuth(),
          getDailyShiftMetrics(),
          getLegalConsent(),
        ]);

        setCashInHand(metrics.cashInHand);
        setDeliveriesToday(metrics.deliveriesCompleted);
        setLegalConsent(savedConsent);
        setLegalAccepted(savedConsent?.version === LEGAL_VERSION);

        if (user) {
          setCurrentUser(user);
          let restoredOrder = await getSavedActiveOrder();
          if (!restoredOrder) {
            const savedOrderId = await getActiveOrderId();
            if (savedOrderId) {
              restoredOrder = await fetchOrderById(savedOrderId);
            }
          }

          if (restoredOrder) {
            setActiveOrder(restoredOrder);
            setCurrentScreen('ROUTE');
          } else {
            setCurrentScreen('ORDERS');
          }
        } else {
          setCurrentScreen('LOGIN');
        }
      } catch (err) {
        console.warn('Session init error:', err);
        setCurrentScreen('LOGIN');
      } finally {
        setIsInitializing(false);
      }
    }

    void initSession();
  }, []);

  // Handle Android hardware back button cleanly across screens
  useEffect(() => {
    const sub = BackHandler.addEventListener('hardwareBackPress', () => {
      if (activeLegalDoc) {
        setActiveLegalDoc(null);
        return true;
      }
      if (currentScreen === 'CONFIRM' || currentScreen === 'FAILED') {
        setCurrentScreen('ROUTE');
        return true;
      }
      if (currentScreen === 'ROUTE') {
        setCurrentScreen('ORDERS');
        return true;
      }
      return false;
    });
    return () => sub.remove();
  }, [currentScreen, activeLegalDoc]);

  const handleAcceptLegalAndClose = async () => {
    const saved = await saveLegalConsent(LEGAL_VERSION);
    setLegalConsent(saved);
    setLegalAccepted(true);
    setActiveLegalDoc(null);
    showToast('Términos y Política de Privacidad aceptados.');
  };

  const handleLoginSuccess = async (user: User) => {
    if (legalConsent?.version !== LEGAL_VERSION) {
      const saved = await saveLegalConsent(LEGAL_VERSION);
      setLegalConsent(saved);
    }
    setLegalAccepted(true);
    setCurrentUser(user);
    const metrics = await getDailyShiftMetrics();
    setCashInHand(metrics.cashInHand);
    setDeliveriesToday(metrics.deliveriesCompleted);

    // Only pre-assign a demo mission when demo mode is enabled
    if (IS_DEMO_MODE) {
      setActiveOrder(MOCK_ORDERS[0]);
      await saveActiveOrder(MOCK_ORDERS[0]);
    } else {
      setActiveOrder(null);
    }

    setCurrentScreen('ORDERS');
    showToast(`¡Bienvenido al turno, ${user.name}!`);
  };

  const handleTogglePauseShift = async () => {
    const nextPaused = !isShiftPaused;
    const result = await updateMyAvailability(!nextPaused);
    if (!result.ok) {
      showToast(result.error || 'No se pudo actualizar el turno.');
      return;
    }
    setIsShiftPaused(nextPaused);
    if (nextPaused) {
      await stopBackgroundLocationTracking();
      showToast('Turno pausado. GPS en segundo plano detenido.');
    } else {
      showToast('Turno reanudado. Listo para recibir pedidos.');
    }
  };

  const handleStartRoute = async (order: Order) => {
    if (isShiftPaused) {
      setIsShiftPaused(false);
    }
    setActiveOrder(order);
    setDoorArrivedAt(null);
    setCustomerCallCount(0);
    await saveActiveOrder(order);
    setCurrentScreen('ROUTE');
    showToast(`Ruta iniciada para orden ${order.folio}`);
  };

  const handleAcceptOrder = async (order: Order) => {
    setActiveOrder(order);
    setDoorArrivedAt(null);
    setCustomerCallCount(0);
    await saveActiveOrder(order);
    showToast(`Orden ${order.folio} asignada con éxito`);
  };

  const handleCustomerCalled = () => {
    setCustomerCallCount((prev) => prev + 1);
  };

  const handleArrivedAtDestination = () => {
    setDoorArrivedAt((prev) => prev ?? Date.now());
    setCurrentScreen('CONFIRM');
    showToast('Llegada confirmada. Cobra en efectivo y entrega el pedido.');
  };

  const handleReportIncident = () => {
    setDoorArrivedAt((prev) => prev ?? Date.now());
    setCurrentScreen('FAILED');
  };

  const handleDeliveryConfirmed = async (order: Order, receivedAmount: number) => {
    const updatedMetrics = await recordCashDeliveryInShift(order.total);
    setCashInHand(updatedMetrics.cashInHand);
    setDeliveriesToday(updatedMetrics.deliveriesCompleted);
    await saveActiveOrder(null);
    setActiveOrder(null);
    setDoorArrivedAt(null);
    setCustomerCallCount(0);
    setCurrentScreen('ORDERS');
    showToast(
      `¡Entrega ${order.folio} cobrada en efectivo ($${receivedAmount.toFixed(2)})!`
    );
  };

  const handleFailedDeliveryConfirmed = async (order: Order, reason: string) => {
    await saveActiveOrder(null);
    setActiveOrder(null);
    setDoorArrivedAt(null);
    setCustomerCallCount(0);
    setCurrentScreen('ORDERS');
    showToast(`Incidencia registrada (${order.folio}): ${reason}. Retornar comanda.`);
  };

  if (isInitializing) {
    return (
      <View style={styles.loadingContainer}>
        <Image
          source={require('./assets/icon.png')}
          style={styles.loadingLogo}
          resizeMode="contain"
        />
        <Text style={styles.loadingBrand}>BautistaGo</Text>
        <Text style={styles.loadingSub}>Cargando telemetría de reparto...</Text>
        <StatusBar style="dark" />
      </View>
    );
  }

  return (
    <SafeAreaView style={styles.safeArea}>
      <StatusBar style="dark" />

      {/* Floating Status Toast Notification */}
      {toastMessage && (
        <View style={styles.toastBox}>
          <Text style={styles.toastIcon}>🛵</Text>
          <Text style={styles.toastText}>{toastMessage}</Text>
        </View>
      )}

      {currentScreen === 'LOGIN' && (
        <LoginScreen
          onLoginSuccess={handleLoginSuccess}
          legalAccepted={legalAccepted}
          onToggleLegalAccepted={setLegalAccepted}
          onOpenLegal={(doc) => setActiveLegalDoc(doc)}
        />
      )}

      {currentScreen === 'ORDERS' && currentUser && (
        <OrdersListScreen
          currentUser={currentUser}
          activeOrder={activeOrder}
          cashInHand={cashInHand}
          deliveriesToday={deliveriesToday}
          isPaused={isShiftPaused}
          onTogglePause={handleTogglePauseShift}
          onStartRoute={handleStartRoute}
          onAcceptOrder={handleAcceptOrder}
          onCustomerCalled={handleCustomerCalled}
          onOpenLegal={(doc) => setActiveLegalDoc(doc)}
          onLogout={() => void handleLogout()}
        />
      )}

      {currentScreen === 'ROUTE' && activeOrder && currentUser && (
        <ActiveRouteScreen
          order={activeOrder}
          driverName={currentUser.name}
          cashInHand={cashInHand}
          onArrivedAtDestination={handleArrivedAtDestination}
          onReportIncident={handleReportIncident}
          onCustomerCalled={handleCustomerCalled}
          onBackToOrders={() => setCurrentScreen('ORDERS')}
        />
      )}

      {currentScreen === 'CONFIRM' && activeOrder && currentUser && (
        <ConfirmDeliveryScreen
          order={activeOrder}
          driverName={currentUser.name}
          cashInHand={cashInHand}
          onDeliveryConfirmed={handleDeliveryConfirmed}
          onCustomerCalled={handleCustomerCalled}
          onBack={() => setCurrentScreen('ROUTE')}
        />
      )}

      {currentScreen === 'FAILED' && activeOrder && currentUser && (
        <FailedDeliveryScreen
          order={activeOrder}
          driverName={currentUser.name}
          cashInHand={cashInHand}
          arrivedAtMs={doorArrivedAt}
          callAttempts={customerCallCount}
          onCustomerCalled={handleCustomerCalled}
          onFailedDeliveryConfirmed={handleFailedDeliveryConfirmed}
          onBack={() => setCurrentScreen('ROUTE')}
        />
      )}

      {/* Legal & Privacy Modal */}
      <Modal
        visible={activeLegalDoc !== null}
        animationType="slide"
        presentationStyle="fullScreen"
        onRequestClose={() => setActiveLegalDoc(null)}
      >
        <SafeAreaView style={styles.safeArea}>
          {activeLegalDoc && (
            <LegalDocumentScreen
              initialDocument={activeLegalDoc}
              acceptedAt={legalConsent?.version === LEGAL_VERSION ? legalConsent.acceptedAt : null}
              showAcceptAction={currentScreen === 'LOGIN' && !legalAccepted}
              onAcceptAndClose={() => void handleAcceptLegalAndClose()}
              onBack={() => setActiveLegalDoc(null)}
            />
          )}
        </SafeAreaView>
      </Modal>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
    backgroundColor: colors.surface,
    paddingTop: Platform.OS === 'android' ? RNStatusBar.currentHeight || 0 : 0,
  },
  loadingContainer: {
    flex: 1,
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  loadingLogo: {
    width: 108,
    height: 108,
    borderRadius: 24,
    marginBottom: 14,
  },
  loadingBrand: {
    fontSize: 24,
    fontWeight: '900',
    color: colors.onSurface,
  },
  loadingSub: {
    fontSize: 12,
    color: colors.outline,
    marginTop: 4,
  },
  toastBox: {
    position: 'absolute',
    top: Platform.OS === 'android' ? (RNStatusBar.currentHeight || 0) + 12 : 58,
    left: 16,
    right: 16,
    zIndex: 999,
    backgroundColor: colors.inverseSurface,
    borderRadius: 14,
    paddingHorizontal: 16,
    paddingVertical: 12,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    ...shadows.lg,
  },
  toastIcon: {
    fontSize: 18,
  },
  toastText: {
    color: colors.inverseOnSurface,
    fontSize: 12,
    fontWeight: '700',
    flex: 1,
  },
});
