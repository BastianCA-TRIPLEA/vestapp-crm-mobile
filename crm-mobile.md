# Especificación Técnica y Arquitectura Frontend: CRM Mobile (Darwin AI)

## 1. Visión General del Proyecto

El objetivo de esta aplicación es llevar la suite de gestión de clientes y atención automatizada con IA (**Darwin AI**) a dispositivos móviles (iOS y Android). La aplicación móvil funciona como un cliente liviano y de alto rendimiento que se sincroniza en tiempo real con el backend existente y la plataforma web.

### Objetivos Clave

- **Sincronización en tiempo real:** Recepción instantánea de chats, mensajes de usuarios y actualizaciones de estado.
- **Control de IA:** Capacidad de intervenir, pausar o transferir la conversación manejada por la IA hacia un agente humano.
- **Experiencia nativa optimizada (60 FPS):** Listas infinitas de alto rendimiento y gestos fluidos para operabilidad rápida en campo.
- **Alertas críticas:** Notificaciones Push inmediatas ante leads calificados o solicitudes de intervención.

---

## 2. Stack Tecnológico Recomendado

| Capa                           | Tecnología                          | Justificación                                                                          |
| :----------------------------- | :---------------------------------- | :------------------------------------------------------------------------------------- |
| **Framework Base**             | **React Native + Expo (SDK 50+)**   | Permite desarrollo multiplataforma nativo utilizando TypeScript.                       |
| **Navegación**                 | **Expo Router v3**                  | Sistema de ruteo basado en archivos (File-based Routing), idéntico a Next.js.          |
| **Estilos & UI**               | **NativeWind v4 (Tailwind CSS)**    | Estilización rápida con utilidades de Tailwind CSS adaptadas a componentes nativos.    |
| **Gestión de Datos**           | **TanStack Query v5 (React Query)** | Manejo de caché de servidor, reintentos, polling y sincronización en segundo plano.    |
| **Estado Local**               | **Zustand**                         | Estado global ultra liviano para selecciones activas, filtros y configuraciones de UI. |
| **Tiempo Real**                | **Socket.io-client / WebSockets**   | Recepción instantánea de eventos de mensajería y estados.                              |
| **Listas de Alto Rendimiento** | **@shopify/flash-list**             | Renderizado de mensajes y chats hasta 10x más rápido que `FlatList`.                   |
| **Paneles e Interacciones**    | **@gorhom/bottom-sheet**            | Hojas desplegables nativas para detalles de leads sin cambiar de pantalla.             |

---

## 3. Arquitectura de Navegación y Estructura del Proyecto

### Estructura de Directorios (`Expo Router`)

```text
crm-mobile/
├── app/
│   ├── (auth)/
│   │   └── login.tsx                # Pantalla de Inicio de Sesión
│   ├── (drawer)/                    # Navegación por menú lateral / Tab bar
│   │   ├── _layout.tsx              # Layout principal del Drawer/Tabs
│   │   ├── index.tsx                # Dashboard de Métricas y KPIs
│   │   ├── chats/
│   │   │   ├── index.tsx            # Lista de Chats (Lista principal)
│   │   │   └── [id].tsx             # Sala de Chat individual + Controles IA
│   │   ├── contactos/
│   │   │   └── index.tsx            # Directorio de Clientes / Leads
│   │   └── metricas/
│   │       └── index.tsx            # Reportes avanzados de conversión
│   ├── _layout.tsx                  # Root Layout (Providers de QueryClient, Theme, etc.)
│   └── global.css                   # Estilos globales de Tailwind CSS
├── components/
│   ├── chat/
│   │   ├── ChatMessageBubble.tsx    # Burbuja de mensaje (Cliente, IA, Agente)
│   │   ├── ChatInput.tsx            # Barra de entrada de texto e adjuntos
│   │   └── AIControlHeader.tsx      # Botones rápidos: Pausar IA / Transferir
│   ├── dashboard/
│   │   └── MetricCard.tsx           # Tarjetas KPI (Clientes, Tiempos, Conversión)
│   └── ui/
│       ├── Badge.tsx                # Etiquetas de estado ("Visita Agendada", etc.)
│       └── LeadBottomSheet.tsx      # Modal inferior con información del contacto
├── services/
│   ├── api.ts                       # Cliente Axios/Fetch para REST API
│   └── socket.ts                    # Cliente WebSocket singleton
├── store/
│   └── useChatStore.ts              # Estado local con Zustand
├── types/
│   └── index.ts                     # Interfaces TypeScript (Chat, Message, Lead)
└── tailwind.config.js               # Configuración de NativeWind
```

---

## 4. Módulos y Pantallas Principales

### A. Dashboard de Inicio (`/index`)

- **Tarjetas de KPI:**
  - Clientes potenciales (ej. 238 nuevos).
  - Tiempo medio de respuesta (ej. 10 min).
  - Tasa de conversión (ej. 26%).
- **Acceso Rápido:**
  - Resumen de chats recientes que requieren atención humana urgente.

### B. Lista de Chats (`/chats`)

- **Componente principal:** `@shopify/flash-list`.
- **Badges de Estado:**
  - `Visita Agendada` (Verde)
  - `Visita Denegada` (Rojo)
  - `Seguimiento en Xhs` (Amarillo)
- **Gestos Nativos:** Swipe hacia la izquierda para acciones rápidas (Pausar IA, Archivar, Asignar agente).

### C. Conversación en Tiempo Real (`/chats/[id]`)

- **Header de Control:**
  - Nombre del contacto + Estado actual.
  - Botones de acción rápida: **Transferir a Humano** / **Pausar IA**.
- **Línea de Tiempo del Chat:**
  - Renderizado de mensajes entrantes (Cliente) y salientes (IA Darwin / Agente).
  - Soporte para adjuntos (Documentos PDF, imágenes, archivos de audio).
  - Botones de feedback en respuestas de IA (👍/👎) para entrenamiento del modelo.
- **Ficha Desplegable del Lead (Gorhom BottomSheet):**
  - Deslizando desde abajo o tocando el perfil del usuario se despliega la ficha con notas, email, teléfono e interés de compra.

---

## 5. Estrategia de Sincronización en Tiempo Real

Para sincronizar la app móvil con las acciones realizadas en la web o por la IA:

```text
[ Cliente Móvil ] <--- (WebSocket) ---> [ Backend Central ] <---> [ BD Compartida / Web App ]
         │                                       │
         └─── Rest API (TanStack Query) ─────────┘
```

1. **Suscripción a Eventos:** Al abrir la app, la conexión WebSocket se une a los canales del usuario autenticado.
2. **Eventos Principales:**
   - `message:received`: Agrega el mensaje entrante directamente al caché del chat actual usando `queryClient.setQueryData`.
   - `chat:status_updated`: Actualiza la etiqueta del chat en la lista principal sin necesidad de recargar la pantalla.
   - `ai:transferred`: Envía una notificación push local para que el agente tome el control inmediato.
3. **Optimistic Updates:** Al realizar acciones como cambiar un estado o enviar un mensaje, la UI se actualiza inmediatamente antes de recibir la confirmación del servidor.

---

## 6. Notificaciones Push y Deep Linking

- **Proveedor:** Expo Application Services (EAS Push Notifications).
- **Flujo de Notificación:**
  1. La app obtiene el `ExpoPushToken` al iniciar sesión.
  2. El token se registra en la base de datos compartida vía API REST.
  3. Al llegar un mensaje prioritario o transferencia, el backend emite la notificación.
  4. Al tocar la notificación, Expo Router realiza un **Deep Link** directo a la pantalla del chat (`/chats/123`).

---

## 7. Guía de Ejecución Local

### Requisitos Previos

- Node.js v18+
- Expo Go app en dispositivo móvil o emuladores (Android Studio / Xcode)

### Comandos de Instalación

```bash
# 1. Clonar el repositorio e instalar dependencias
npm install --legacy-peer-deps

# 2. Iniciar el servidor de desarrollo de Metro limpiando la caché
npx expo start -c
```

---
