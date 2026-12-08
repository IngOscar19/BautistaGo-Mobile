import React, { useCallback, useEffect, useMemo, useRef } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TouchableOpacity,
  Linking,
  Platform,
} from 'react-native';
import MapView, { Marker, Polyline, PROVIDER_GOOGLE, Region } from 'react-native-maps';
import { colors, shadows } from '../config/theme';
import { MopedIcon, LocationIcon, SatelliteIcon, AlertIcon } from './Icons';

interface Coords {
  latitude: number;
  longitude: number;
}

interface RouteMapProps {
  originCoords?: Coords;
  originTitle?: string;
  originAddress?: string;
  destinationAddress: string;
  destinationCoords: Coords;
  currentCoords?: Coords;
  routeCoordinates?: Coords[];
  traveledCoordinates?: Coords[];
  speed?: number;
  onReportIssue?: () => void;
  onMapTouchStart?: () => void;
  onMapTouchEnd?: () => void;
}

function getInitialRegion(origin: Coords | undefined, destination: Coords): Region {
  if (!origin) {
    return {
      latitude: destination.latitude,
      longitude: destination.longitude,
      latitudeDelta: 0.015,
      longitudeDelta: 0.015,
    };
  }

  const midLat = (origin.latitude + destination.latitude) / 2;
  const midLng = (origin.longitude + destination.longitude) / 2;
  const latDelta = Math.max(Math.abs(origin.latitude - destination.latitude) * 1.8, 0.015);
  const lngDelta = Math.max(Math.abs(origin.longitude - destination.longitude) * 1.8, 0.015);

  return {
    latitude: midLat,
    longitude: midLng,
    latitudeDelta: latDelta,
    longitudeDelta: lngDelta,
  };
}

export function RouteMap({
  originCoords,
  originTitle = 'Local Base',
  originAddress,
  destinationAddress,
  destinationCoords,
  currentCoords,
  routeCoordinates,
  traveledCoordinates,
  onReportIssue,
  onMapTouchStart,
  onMapTouchEnd,
}: RouteMapProps) {
  const mapRef = useRef<MapView>(null);
  const hasFittedRef = useRef(false);

  const initialRegion = useMemo(
    () => getInitialRegion(originCoords || currentCoords, destinationCoords),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [destinationCoords.latitude, destinationCoords.longitude]
  );

  const activePolyline = useMemo(() => {
    if (routeCoordinates && routeCoordinates.length >= 2) {
      return routeCoordinates;
    }
    if (currentCoords) {
      return [currentCoords, destinationCoords];
    }
    return [];
  }, [routeCoordinates, currentCoords, destinationCoords]);

  const fitRoute = useCallback(
    (animated = true) => {
      if (!mapRef.current) return;

      const pointsToFit: Coords[] = [destinationCoords];
      if (originCoords) pointsToFit.push(originCoords);
      if (currentCoords) pointsToFit.push(currentCoords);

      if (pointsToFit.length >= 2) {
        mapRef.current.fitToCoordinates(pointsToFit, {
          edgePadding: { top: 64, right: 64, bottom: 72, left: 64 },
          animated,
        });
      } else {
        mapRef.current.animateToRegion(
          {
            latitude: destinationCoords.latitude,
            longitude: destinationCoords.longitude,
            latitudeDelta: 0.012,
            longitudeDelta: 0.012,
          },
          animated ? 400 : 0
        );
      }
    },
    [originCoords, currentCoords, destinationCoords]
  );

  const fitRouteRef = useRef(fitRoute);
  fitRouteRef.current = fitRoute;

  useEffect(() => {
    if (hasFittedRef.current) {
      fitRouteRef.current(true);
    }
  }, [destinationCoords.latitude, destinationCoords.longitude]);

  const handleMapReady = () => {
    hasFittedRef.current = true;
    fitRoute(false);
  };

  const openExternalMaps = () => {
    const { latitude, longitude } = destinationCoords;
    const label = encodeURIComponent(destinationAddress);
    const url = Platform.select({
      ios: `maps:0,0?q=${label}@${latitude},${longitude}`,
      android: `geo:0,0?q=${latitude},${longitude}(${label})`,
      default: `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`,
    });

    Linking.canOpenURL(url!).then((supported) => {
      if (supported) {
        Linking.openURL(url!);
      } else {
        Linking.openURL(
          `https://www.google.com/maps/dir/?api=1&destination=${latitude},${longitude}`
        );
      }
    });
  };

  const handleRecenter = () => {
    fitRoute(true);
  };

  return (
    <View
      style={styles.container}
      onTouchStart={onMapTouchStart}
      onTouchEnd={onMapTouchEnd}
      onTouchCancel={onMapTouchEnd}
    >
      <MapView
        ref={mapRef}
        provider={Platform.OS === 'android' ? PROVIDER_GOOGLE : undefined}
        mapType="standard"
        style={styles.map}
        initialRegion={initialRegion}
        onMapReady={handleMapReady}
        userInterfaceStyle="light"
        showsUserLocation
        showsMyLocationButton={false}
        showsCompass
        showsScale={Platform.OS === 'ios'}
        rotateEnabled
        pitchEnabled
      >
        {/* Remaining street route */}
        {activePolyline.length >= 2 && (
          <Polyline
            coordinates={activePolyline}
            strokeColor={colors.primary}
            strokeWidth={5}
            lineCap="round"
            lineJoin="round"
          />
        )}

        {/* Already traveled path */}
        {traveledCoordinates && traveledCoordinates.length >= 2 && (
          <Polyline
            coordinates={traveledCoordinates}
            strokeColor={colors.emerald}
            strokeWidth={5}
            lineCap="round"
            lineJoin="round"
          />
        )}

        {/* Store Origin Marker */}
        {originCoords && (
          <Marker
            coordinate={originCoords}
            title={originTitle}
            description={originAddress}
            tracksViewChanges={false}
          >
            <View style={styles.originMarker}>
              <View style={styles.originPill}>
                <Text style={styles.originPillText}>{originTitle}</Text>
              </View>
              <View style={styles.originCircle}>
                <Text style={styles.originEmoji}>🏪</Text>
              </View>
            </View>
          </Marker>
        )}

        {/* Destination Marker */}
        <Marker
          coordinate={destinationCoords}
          title={destinationAddress.split(',')[0]}
          description={destinationAddress}
          tracksViewChanges={false}
        >
          <View style={styles.destinationMarker}>
            <View style={styles.destinationPill}>
              <Text style={styles.flagIcon}>🏁</Text>
              <Text style={styles.destinationPillText} numberOfLines={1}>
                {destinationAddress.split(',')[0]}
              </Text>
            </View>
            <View style={styles.destinationCircle}>
              <LocationIcon size={20} color={colors.onSecondary} />
            </View>
          </View>
        </Marker>

        {/* Rider Marker */}
        {currentCoords && (
          <Marker
            coordinate={currentCoords}
            title="Repartidor en ruta"
            anchor={{ x: 0.5, y: 0.5 }}
            tracksViewChanges={false}
            zIndex={10}
          >
            <View style={styles.riderOuterRing}>
              <View style={styles.riderInnerCircle}>
                <MopedIcon size={18} color={colors.onPrimary} />
              </View>
            </View>
          </Marker>
        )}
      </MapView>

      {/* Floating action buttons */}
      <View style={styles.floatingActions}>
        <TouchableOpacity
          style={styles.actionBtn}
          onPress={handleRecenter}
          activeOpacity={0.8}
          accessibilityLabel="Recentrar mapa"
        >
          <SatelliteIcon size={20} color={colors.primary} />
        </TouchableOpacity>

        {onReportIssue && (
          <TouchableOpacity
            style={styles.actionBtn}
            onPress={onReportIssue}
            activeOpacity={0.8}
            accessibilityLabel="Reportar incidencia"
          >
            <AlertIcon size={20} color={colors.secondary} />
          </TouchableOpacity>
        )}

        <TouchableOpacity
          style={styles.actionBtn}
          onPress={openExternalMaps}
          activeOpacity={0.8}
          accessibilityLabel="Abrir en aplicación de mapas externa"
        >
          <Text style={styles.externalMapsIcon}>↗️</Text>
        </TouchableOpacity>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    height: 350,
    width: '100%',
    backgroundColor: colors.surfaceContainer,
    position: 'relative',
  },
  map: {
    ...StyleSheet.absoluteFill,
  },
  originMarker: {
    alignItems: 'center',
  },
  originPill: {
    backgroundColor: colors.onSurface,
    paddingHorizontal: 7,
    paddingVertical: 3,
    borderRadius: 10,
    marginBottom: 3,
    ...shadows.sm,
  },
  originPillText: {
    color: colors.surface,
    fontSize: 10,
    fontWeight: '800',
  },
  originCircle: {
    width: 34,
    height: 34,
    borderRadius: 17,
    backgroundColor: colors.tertiaryFixed,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 2.5,
    borderColor: '#ffffff',
    ...shadows.md,
  },
  originEmoji: {
    fontSize: 16,
  },
  destinationMarker: {
    alignItems: 'center',
  },
  destinationPill: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    backgroundColor: colors.secondary,
    paddingHorizontal: 8,
    paddingVertical: 4,
    borderRadius: 12,
    marginBottom: 4,
    maxWidth: 160,
    ...shadows.md,
  },
  flagIcon: {
    fontSize: 10,
  },
  destinationPillText: {
    color: colors.onSecondary,
    fontSize: 11,
    fontWeight: '800',
  },
  destinationCircle: {
    width: 36,
    height: 36,
    borderRadius: 18,
    backgroundColor: colors.secondary,
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 3,
    borderColor: '#ffffff',
    ...shadows.lg,
  },
  riderOuterRing: {
    width: 44,
    height: 44,
    borderRadius: 22,
    backgroundColor: colors.tertiaryFixed,
    borderWidth: 2,
    borderColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
  },
  riderInnerCircle: {
    width: 32,
    height: 32,
    borderRadius: 16,
    backgroundColor: colors.primary,
    alignItems: 'center',
    justifyContent: 'center',
  },
  floatingActions: {
    position: 'absolute',
    top: 14,
    right: 16,
    gap: 10,
  },
  actionBtn: {
    width: 44,
    height: 44,
    borderRadius: 12,
    backgroundColor: '#ffffff',
    alignItems: 'center',
    justifyContent: 'center',
    ...shadows.md,
  },
  externalMapsIcon: {
    fontSize: 16,
  },
});
