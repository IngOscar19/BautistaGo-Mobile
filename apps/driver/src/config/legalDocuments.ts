import {
  MAX_CASH_LIMIT,
  MIN_WAIT_MINUTES_FAIL,
  STORE_ORIGIN,
  SUPPORT_PHONE,
} from './constants';

export type LegalDocumentType = 'TERMS' | 'PRIVACY';

export interface LegalSection {
  id: string;
  title: string;
  paragraphs: string[];
  bullets?: string[];
}

export interface LegalDocument {
  type: LegalDocumentType;
  shortTitle: string;
  title: string;
  subtitle: string;
  version: string;
  effectiveDate: string;
  summaryBadge: string;
  summaryText: string;
  sections: LegalSection[];
}

export const LEGAL_VERSION = '1.0.0';
export const LEGAL_EFFECTIVE_DATE = '2 de diciembre de 2026';
export const PRIVACY_CONTACT_EMAIL = 'privacidad@bautistago.mx';

export const TERMS_DOCUMENT: LegalDocument = {
  type: 'TERMS',
  shortTitle: 'Términos',
  title: 'Términos y Condiciones de Uso',
  subtitle: 'BautistaGo Repartidor • Carnitas Bautista',
  version: LEGAL_VERSION,
  effectiveDate: LEGAL_EFFECTIVE_DATE,
  summaryBadge: 'USO OPERATIVO AUTORIZADO',
  summaryText:
    'Esta aplicación es de uso exclusivo para repartidores autorizados de Carnitas Bautista en San Miguel de Allende. Todas las entregas operan únicamente en efectivo.',
  sections: [
    {
      id: 'objeto',
      title: '1. Objeto y Ámbito de Aplicación',
      paragraphs: [
        `Los presentes Términos y Condiciones regulan el acceso y uso de la aplicación móvil "BautistaGo Repartidor", operada por Carnitas Bautista con domicilio en ${STORE_ORIGIN.address}.`,
        'La aplicación constituye una herramienta operativa destinada exclusivamente al personal de reparto y administradores autorizados (roles DELIVERY_DRIVER y ADMIN) para gestionar turnos, recibir comandas, navegar rutas de entrega, registrar cobros en efectivo y reportar incidencias.',
      ],
    },
    {
      id: 'acceso',
      title: '2. Cuenta Institucional y Seguridad',
      paragraphs: [
        'El acceso requiere credenciales institucionales asignadas por Matriz Centro. La cuenta es personal e intransferible.',
      ],
      bullets: [
        'El repartidor es responsable de mantener la confidencialidad de su correo y contraseña.',
        'Queda prohibido compartir la cuenta con terceros o permitir que personas no autorizadas realicen entregas en su nombre.',
        'En caso de extravío o robo del dispositivo móvil, el repartidor deberá notificar de inmediato a soporte para revocar la sesión.',
      ],
    },
    {
      id: 'operacion-gps',
      title: '3. Gestión de Turnos y Telemetría GPS',
      paragraphs: [
        'Para coordinar la logística entre cocina, repartidor y cliente, la aplicación utiliza geolocalización en primer y segundo plano únicamente mientras existe un turno y una entrega activa.',
      ],
      bullets: [
        'Al aceptar una misión y comenzar la ruta, el repartidor autoriza la transmisión en tiempo real de su ubicación, velocidad y rumbo.',
        'Al pausar el turno, finalizar la entrega o cerrar sesión, la aplicación detiene el seguimiento GPS en segundo plano.',
        'En zonas sin cobertura móvil, los puntos de ruta se resguardan temporalmente en el dispositivo y se sincronizan automáticamente al recuperar conexión.',
      ],
    },
    {
      id: 'efectivo',
      title: '4. Política Estricta de Cobro en Efectivo',
      paragraphs: [
        'Todas las entregas gestionadas a través de BautistaGo operan exclusivamente mediante pago contra entrega en efectivo (MXN).',
      ],
      bullets: [
        'No está permitido aceptar tarjetas bancarias, enlaces de pago ni transferencias a cuentas personales del repartidor.',
        'El repartidor debe verificar el monto recibido, entregar el cambio exacto calculado en la aplicación y confirmar la entrega en el momento.',
        `Por seguridad operativa, el límite máximo de efectivo en caja por repartidor es de $${MAX_CASH_LIMIT.toLocaleString('es-MX')} MXN. Al acercarse o alcanzar este monto, es obligatorio realizar corte de caja en Matriz Centro.`,
      ],
    },
    {
      id: 'incidencias',
      title: '5. Protocolo de Entrega Fallida e Incidencias',
      paragraphs: [
        'Cuando no sea posible concretar una entrega en el domicilio indicado, el repartidor deberá seguir estrictamente el protocolo operativo de BautistaGo:',
      ],
      bullets: [
        `Permanecer en el punto de entrega un mínimo de ${MIN_WAIT_MINUTES_FAIL} minutos antes de reportar la incidencia.`,
        'Realizar al menos un intento de llamada telefónica al cliente desde los datos proporcionados en la orden.',
        'Seleccionar con veracidad el motivo de la incidencia y retornar de inmediato la comanda íntegra a Matriz Centro.',
      ],
    },
    {
      id: 'confidencialidad-clientes',
      title: '6. Confidencialidad de Datos de Clientes',
      paragraphs: [
        'Durante el reparto, el usuario tendrá acceso temporal al nombre, teléfono y dirección de entrega del cliente.',
      ],
      bullets: [
        'Dichos datos sólo podrán utilizarse para localizar el domicilio y coordinar la entrega del pedido en curso.',
        'Queda estrictamente prohibido fotografiar, copiar, almacenar fuera de la aplicación, divulgar o contactar a los clientes con fines ajenos al servicio.',
      ],
    },
    {
      id: 'seguridad-vial',
      title: '7. Seguridad Vial y Uso Responsable',
      paragraphs: [
        'El repartidor se compromete a respetar en todo momento el reglamento de tránsito vigente, utilizar equipo de protección adecuado y manipular la aplicación únicamente con el vehículo detenido en un lugar seguro.',
        'Carnitas Bautista no asume responsabilidad por multas, infracciones o accidentes derivados de la manipulación imprudente del teléfono durante la conducción.',
      ],
    },
    {
      id: 'modificaciones-ley',
      title: '8. Modificaciones, Suspensión y Legislación Aplicable',
      paragraphs: [
        'Carnitas Bautista podrá actualizar estos Términos y Condiciones cuando existan cambios operativos o legales, notificando la nueva versión dentro de la aplicación.',
        'El incumplimiento de estas disposiciones, la alteración de registros de cobro o el mal uso de datos personales podrá derivar en la suspensión inmediata del acceso a la plataforma.',
        `Para cualquier duda, aclaración o soporte operativo, comunícate con Matriz Centro al teléfono ${SUPPORT_PHONE}. Estos términos se rigen por las leyes vigentes de los Estados Unidos Mexicanos, sometiéndose las partes a la jurisdicción de los tribunales competentes de San Miguel de Allende, Guanajuato.`,
      ],
    },
  ],
};

export const PRIVACY_DOCUMENT: LegalDocument = {
  type: 'PRIVACY',
  shortTitle: 'Privacidad',
  title: 'Política y Aviso de Privacidad',
  subtitle: 'Protección de Datos Personales (LFPDPPP)',
  version: LEGAL_VERSION,
  effectiveDate: LEGAL_EFFECTIVE_DATE,
  summaryBadge: 'PRIVACIDAD Y UBICACIÓN GPS',
  summaryText:
    'Recopilamos únicamente los datos operativos y de ubicación necesarios para coordinar tus entregas en tiempo real. Nunca vendemos ni compartimos tu información con fines publicitarios.',
  sections: [
    {
      id: 'responsable',
      title: '1. Identidad y Domicilio del Responsable',
      paragraphs: [
        `Carnitas Bautista ("BautistaGo"), con domicilio en ${STORE_ORIGIN.address}, es responsable del tratamiento, uso y protección de los datos personales recabados a través de la aplicación móvil "BautistaGo Repartidor", en cumplimiento con la Ley Federal de Protección de Datos Personales en Posesión de los Particulares (LFPDPPP) de los Estados Unidos Mexicanos.`,
      ],
    },
    {
      id: 'datos-recabados',
      title: '2. Datos Personales que Recabamos',
      paragraphs: [
        'Para la correcta operación del servicio de reparto, la aplicación trata las siguientes categorías de datos:',
      ],
      bullets: [
        'Identificación y contacto: nombre completo, correo electrónico institucional y rol asignado.',
        'Información del vehículo: modelo y placas registradas para la unidad de reparto.',
        'Datos de geolocalización precisa: latitud, longitud, precisión, velocidad, rumbo y marca de tiempo durante rutas activas.',
        'Métricas operativas y de caja: pedidos asignados, entregas completadas en el turno, montos cobrados en efectivo y reportes de incidencias.',
        'Datos técnicos de sesión: tokens de autenticación y estado de sincronización de telemetría.',
      ],
    },
    {
      id: 'ubicacion-segundo-plano',
      title: '3. Uso de Ubicación en Primer y Segundo Plano',
      paragraphs: [
        'BautistaGo Repartidor solicita permisos de ubicación precisa (incluyendo acceso en segundo plano y servicio en primer plano en Android) con un propósito estrictamente operativo:',
      ],
      bullets: [
        'Calcular y mostrar la ruta por calles desde Matriz Centro hasta el domicilio del cliente.',
        'Transmitir la ubicación en vivo a la cocina y al cliente mientras el pedido está en camino.',
        'Validar la llegada al domicilio en caso de confirmación de entrega o reporte de incidencia.',
        'El rastreo se activa únicamente cuando existe un pedido en curso y se detiene automáticamente al pausar el turno, concluir la entrega o cerrar sesión.',
      ],
    },
    {
      id: 'almacenamiento-local',
      title: '4. Almacenamiento Local y Sincronización Offline',
      paragraphs: [
        'Para garantizar la continuidad del servicio en zonas con señal intermitente en San Miguel de Allende, la aplicación almacena temporalmente información en una base de datos local (SQLite) dentro del dispositivo:',
      ],
      bullets: [
        'Tokens de sesión, perfil del repartidor, pedido activo y métricas diarias de efectivo.',
        'Cola temporal (outbox) de puntos GPS pendientes de envío al servidor.',
        'Los registros de telemetría ya transmitidos se eliminan automáticamente del dispositivo después de 24 horas.',
        'Al cerrar sesión se borran las credenciales y la orden activa almacenadas localmente.',
      ],
    },
    {
      id: 'finalidades',
      title: '5. Finalidades del Tratamiento',
      paragraphs: [
        'Tus datos personales se utilizan exclusivamente para finalidades primarias necesarias para la relación operativa:',
      ],
      bullets: [
        'Autenticar tu identidad y controlar el acceso a la aplicación de reparto.',
        'Asignar comandas, trazar rutas y estimar tiempos de llegada.',
        'Llevar el control de entregas completadas, efectivo recaudado y cortes de caja.',
        'Atender incidencias, soporte operativo y auditorías internas de calidad del servicio.',
        'BautistaGo NO utiliza tus datos para fines publicitarios ni los vende o comercializa con terceros.',
      ],
    },
    {
      id: 'transferencias',
      title: '6. Transferencias y Proveedores Tecnológicos',
      paragraphs: [
        'Para operar las funciones de mapas y conectividad, ciertos datos técnicos pueden procesarse a través de proveedores de infraestructura estrictamente necesarios:',
      ],
      bullets: [
        'Servidores y canales WebSocket de BautistaGo para sincronizar pedidos y telemetría en tiempo real.',
        'Servicios de cartografía y cálculo de rutas (como Google Maps, Apple Maps u OSRM), a los que únicamente se envían coordenadas de origen y destino para trazar el trayecto.',
        'Autoridades competentes únicamente cuando exista un requerimiento legal fundado y motivado.',
      ],
    },
    {
      id: 'seguridad',
      title: '7. Medidas de Seguridad y Conservación',
      paragraphs: [
        'Implementamos medidas administrativas, técnicas y físicas para proteger tus datos personales contra daño, pérdida, alteración, destrucción o uso no autorizado, incluyendo autenticación basada en tokens con expiración y controles de acceso por rol.',
        'Los datos operativos y registros de entregas se conservan únicamente durante el tiempo necesario para cumplir con obligaciones administrativas, fiscales y de control interno.',
      ],
    },
    {
      id: 'derechos-arco',
      title: '8. Derechos ARCO y Revocación del Consentimiento',
      paragraphs: [
        'Como titular de tus datos personales, tienes derecho a Acceder, Rectificar, Cancelar u Oponerte (Derechos ARCO) al tratamiento de tu información, así como a revocar el consentimiento otorgado.',
        `Para ejercer estos derechos, puedes acudir directamente a la administración en Matriz Centro (${STORE_ORIGIN.address}), llamar al ${SUPPORT_PHONE} o escribir a ${PRIVACY_CONTACT_EMAIL} indicando tu nombre completo, correo institucional y la solicitud específica. Atenderemos tu petición dentro de los plazos establecidos por la LFPDPPP.`,
        'Asimismo, puedes revocar los permisos de ubicación en cualquier momento desde los ajustes del sistema operativo de tu dispositivo; sin embargo, esto impedirá utilizar las funciones de ruta y telemetría de entregas.',
      ],
    },
    {
      id: 'cambios',
      title: '9. Cambios a la Política de Privacidad',
      paragraphs: [
        'Nos reservamos el derecho de efectuar modificaciones o actualizaciones al presente Aviso de Privacidad para reflejar novedades legislativas o mejoras en la aplicación. Cualquier cambio estará disponible para su consulta permanente dentro de BautistaGo Repartidor indicando su fecha de actualización y versión.',
      ],
    },
  ],
};

export const LEGAL_DOCUMENTS: Record<LegalDocumentType, LegalDocument> = {
  TERMS: TERMS_DOCUMENT,
  PRIVACY: PRIVACY_DOCUMENT,
};
