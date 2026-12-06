# Guía de Publicación en Google Play Store — BautistaGo Repartidor

Paquete Android: `com.bautistago.driver`  
Proyecto EAS: `@tademwolfs-team/bautistago-driver`

---

## 1. Publicar la Política de Privacidad en una URL pública

Ya tienes el archivo listo en `apps/driver/store-assets/legal/index.html`.  
Opciones rápidas (elige una):

- **Opción A (tu mismo backend en Render):** servir ese archivo en `https://bautistago-backend.onrender.com/privacidad`.
- **Opción B (gratis en 2 minutos con GitHub Pages / Netlify / Vercel):** subir la carpeta `apps/driver/store-assets/legal/` para obtener una URL `https://...` pública.

Esa URL se pega en **Play Console → Contenido de la app → Política de privacidad**.

---

## 2. Ficha de Play Store (copiar y pegar)

- **Nombre de la app:** `BautistaGo Repartidor`
- **Descripción corta (máx. 80 caracteres):**  
  `App oficial de entregas, ruta GPS y cobro en efectivo para Carnitas Bautista.`
- **Descripción completa:**
  > BautistaGo Repartidor es la herramienta operativa oficial para el equipo de reparto de Carnitas Bautista en San Miguel de Allende, Guanajuato.
  >
  > **Funciones principales:**
  > - Gestión de turno activo y pausa con control de seguimiento GPS.
  > - Bolsa de pedidos disponibles y asignación de entregas prioritarias.
  > - Navegación de ruta por calles desde Matriz Centro hasta el domicilio del cliente.
  > - Telemetría GPS en tiempo real con respaldo offline en zonas sin señal.
  > - Control de cobros exclusivamente en efectivo, cálculo de cambio y límite de caja.
  > - Protocolo guiado de incidencias y contacto directo con cocina y cliente.
  >
  > *Nota: Aplicación de uso exclusivo para repartidores autorizados con cuenta institucional de Carnitas Bautista.*
- **Categoría:** `Mapas y navegación` o `Empresas`
- **Correo de contacto:** `privacidad@bautistago.mx` (o tu correo oficial de soporte)

---

## 3. Declaración de Seguridad de Datos (Data Safety)

En **Play Console → Contenido de la app → Seguridad de los datos**:

1. **¿Tu app recopila o comparte alguno de los tipos de datos de usuario obligatorios?** → **Sí**
2. **¿Todos los datos de usuario que recopila la app se encriptan en tránsito?** → **Sí** (todo viaja por HTTPS/WSS hacia `bautistago-backend.onrender.com`).
3. **¿Ofreces una forma de solicitar la eliminación de la cuenta/datos?** → **Sí** (vía correo `privacidad@bautistago.mx` o Matriz Centro, indicado en la URL de privacidad).
4. **Tipos de datos recopilados:**
   - **Información personal → Nombre:** Recopilado (no compartido con terceros), obligatorio, finalidad: *Funcionalidad de la app / Administración de la cuenta*.
   - **Información personal → Dirección de correo electrónico:** Recopilado (no compartido), obligatorio, finalidad: *Funcionalidad de la app / Administración de la cuenta*.
   - **Ubicación → Ubicación precisa:** Recopilado (no compartido con fines publicitarios; usado para seguimiento en vivo del pedido), obligatorio, finalidad: *Funcionalidad de la app*.
   - **Información financiera / Actividad de la app:** Opcional si reportas métricas de cobro interno en efectivo (*Funcionalidad de la app*).

---

## 4. Declaración de Ubicación en Segundo Plano (`ACCESS_BACKGROUND_LOCATION`)

Google revisa manualmente este permiso. En **Play Console → Contenido de la app → Permisos confidenciales → Acceso a la ubicación en segundo plano**:

### Texto sugerido para la justificación (en español o inglés)
> **Propósito principal:** BautistaGo Repartidor es una aplicación de logística de entregas a domicilio para repartidores autorizados de Carnitas Bautista. La ubicación en segundo plano es indispensable para transmitir en tiempo real el trayecto del repartidor hacia la cocina y el cliente mientras el pedido está en camino, incluso cuando el repartidor apaga la pantalla del teléfono o minimiza la app durante la conducción en motocicleta.
>
> **Control del usuario:** Antes de solicitar el permiso del sistema, la app muestra un aviso destacado (Prominent Disclosure) explicando claramente este uso. El rastreo se activa únicamente cuando existe un pedido en curso (con notificación persistente de servicio en primer plano en Android) y se detiene automáticamente al pausar el turno, finalizar la entrega o cerrar sesión.

### Guion para el video demostrativo (30–60 segundos, subir a YouTube como "No listado")
1. Abre la app e inicia sesión con la cuenta de repartidor (mostrando el checkbox de Términos y Privacidad).
2. Acepta un pedido y toca **Iniciar Ruta**.
3. Muestra el **modal de aviso destacado** de ubicación en segundo plano y pulsa **Continuar y Permitir**.
4. Acepta el permiso de Android ("Permitir todo el tiempo").
5. Muestra la ruta activa en el mapa, minimiza la app (pantalla de inicio) mostrando la **notificación persistente** *"BautistaGo Repartidor Activo — Transmitiendo ruta en tiempo real"*.
6. Regresa a la app, confirma la entrega o pausa el turno para demostrar que la notificación y el rastreo se detienen.

---

## 5. Acceso a la app para revisores de Google (App Access)

Como la app requiere login institucional, en **Play Console → Contenido de la app → Acceso a la app**:
- Selecciona **"Toda la funcionalidad o parte de ella está restringida"**.
- Agrega instrucciones con una cuenta real de prueba en `https://bautistago-backend.onrender.com` con rol `DELIVERY_DRIVER`:
  - Correo: *(tu usuario repartidor de pruebas en Render)*
  - Contraseña: *(su contraseña)*
  - Nota: *"Use these credentials to sign in, accept an available cash-on-delivery order, and view the live GPS delivery route."*

---

## 6. Recursos gráficos requeridos en Play Console

- **Ícono de la app:** 512 × 512 px PNG (puedes usar `apps/driver/assets/icon.png` redimensionado a 512×512).
- **Gráfico de funciones (Feature Graphic):** 1024 × 500 px PNG/JPG.
- **Capturas de pantalla de teléfono:** mínimo 2 capturas (ya tienes capturas listas en `capturas-manual-usuario/`).

---

## 7. Generar el `.aab` final para subir a Play Store

Cuando tu prueba con el APK `preview` haya quedado validada, ejecuta desde `apps/driver`:

```bash
npx eas-cli@latest build --platform android --profile production
```

Eso generará el archivo **`.aab`** firmado que subirás en **Play Console → Producción (o Pruebas cerradas) → Crear nueva versión**.
