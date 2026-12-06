# BautistaGo-Mobile

Monorepo móvil de **BautistaGo** (Carnitas Bautista • San Miguel de Allende) construido con **Expo**, **React Native**, **pnpm** y **Turborepo**.

> **Política de pago:** Todas las entregas operan **exclusivamente en efectivo** (pago contra entrega). No se aceptan tarjetas de crédito/débito ni transferencias.

## Estructura del Monorepo

- `apps/driver`: App de repartidores (gestión de turno, mapa con ruta por calles, telemetría en segundo plano con outbox SQLite, cobro en efectivo y reporte de incidencias).
- `apps/customer`: App de clientes (plantilla base Expo lista para conectar con `packages/*`).
- `packages/api-client`: Tipos de dominio (`PaymentMethod = 'CASH'`), cálculo de cambio y cliente HTTP con soporte para refresco de tokens (`401`).
- `packages/geo`: Cálculos geoespaciales (Haversine, bearing, remuestreo de polilíneas) y cliente de rutas por calles (OSRM configurable).
- `packages/ui`: Tokens de diseño (`colors`, `shadows`) y utilidades visuales compartidas.
- `packages/ws-client`: Emisión de lotes de telemetría con confirmación (ACK) sobre Socket.IO.

## Requisitos y Arranque

Este proyecto utiliza **pnpm** (`pnpm@12.18.0`). No uses `npx start`.

```bash
# 1. Instalar dependencias desde la raíz
pnpm install

# 2. Configurar variables de entorno para la app de repartidor
cp apps/driver/.env.example apps/driver/.env

# 3. Iniciar la app de repartidor
pnpm --filter driver start
# O desde apps/driver:
# cd apps/driver && pnpm start
```

## Scripts Principales

```bash
pnpm dev         # Inicia todos los workspaces en modo desarrollo
pnpm type-check  # Verifica tipos de TypeScript en todo el monorepo
pnpm test        # Ejecuta pruebas unitarias de dominio y utilidades
```

## Notas para Producción

1. Define `EXPO_PUBLIC_API_URL`, `EXPO_PUBLIC_WS_URL`, `EXPO_PUBLIC_ROUTING_URL` y `EXPO_PUBLIC_DEMO_MODE=false` en tu perfil de EAS Build o `.env`.
2. Para cifrado nativo de tokens en Keychain/Keystore, instala `expo-secure-store` en `apps/driver` y conéctalo al adaptador `registerTokenStorage()` en `apps/driver/src/services/authStorage.ts`.
3. En Android, configura tu clave de Google Maps en `apps/driver/app.json` (`expo.android.config.googleMaps.apiKey`) antes de generar el build de producción.
