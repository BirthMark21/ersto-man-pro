# WebSocket Real-Time Notifications Setup

This document explains how the WebSocket (Socket.io) real-time notification system is implemented.

---
## ✅ Implementation Complete


### Architecture

The system uses **Socket.io** for real-time bidirectional communication between the server and clients.

**Components:**
1. **Custom Server** (`server.js`) - Initializes Socket.io alongside Next.js
2. **Socket Server Library** (`lib/socket-server.ts`) - Event emitters for real-time updates
3. **Socket Client Hooks** (`lib/socket-client.ts`) - React hooks for client-side Socket.io
4. **API Route Integration** - Order routes emit Socket.io events

---

## 🚀 How It Works

### Server-Side (Backend)

1. **Custom Server** (`server.js`):
   - Creates HTTP server
   - Initializes Next.js app
   - Initializes Socket.io server
   - Stores Socket.io instance globally

2. **Event Emitters** (`lib/socket-server.ts`):
   - `emitNewOrder()` - When new order is created
   - `emitOrderUpdate()` - When order is updated
   - `emitOrderStatusChange()` - When order status changes
   - `emitTableUpdate()` - When table status changes
   - `emitReservationUpdate()` - When reservation changes

3. **API Route Integration**:
   - Order creation (`POST /api/order`) → Emits `new-order` event
   - Order update (`PUT /api/order/[id]`) → Emits `order-updated` event
   - Order status change (`PATCH /api/order/[id]`) → Emits `order-status-changed` event

### Client-Side (Frontend)

1. **Socket Hooks** (`lib/socket-client.ts`):
   - `useSocket()` - Base hook for Socket.io connection
   - `useKitchenSocket()` - Kitchen Display System hook
   - `useOrderSocket()` - Single order tracking hook
   - `useTableSocket()` - Table updates hook
   - `useReservationSocket()` - Reservation updates hook



2. **Page Integration**:
   - Kitchen Display System (`/kitchen`) uses `useKitchenSocket()`
   - Automatically receives real-time order updates
   - Shows connection status (Live/Offline)

---



## 📡 Socket.io Rooms

The system uses **rooms** to organize clients:

- **`kitchen`** - Kitchen staff viewing orders
- **`orders`** - All order-related updates
- **`order-{orderId}`** - Specific order updates
- **`tables`** - Table status updates
- **`reservations`** - Reservation updates

---

## 🔧 Setup Instructions

### 1. Development

The custom server is already configured. Run:

```bash
npm run dev
```
This starts both Next.js and Socket.io server.

### 2. Production

For production, use:


```bash
npm run build
npm run start



```

### 3. Environment Variables



Add to `.env.local` (optional):

```env
NEXTAUTH_URL=http://localhost:3000
PORT=3000
HOSTNAME=localhost
```

---

## 📊 Real-Time Events

### Order Events

**`new-order`**
- Emitted when: New order is created
- Data: Full order object
- Rooms: `kitchen`, `orders`

**`order-updated`**
- Emitted when: Order is modified
- Data: Updated order object
- Rooms: `kitchen`, `orders`, `order-{orderId}`

**`order-status-changed`**
- Emitted when: Order status changes
- Data: `{ orderId, status }`
- Rooms: `kitchen`, `orders`, `order-{orderId}`

### Table Events

**`table-updated`**
- Emitted when: Table status changes
- Data: Updated table object
- Rooms: `tables`

### Reservation Events

**`reservation-updated`**
- Emitted when: Reservation changes
- Data: Updated reservation object
- Rooms: `reservations`, `tables`

---

## 🎯 Usage Examples

### Kitchen Display System

```typescript
import { useKitchenSocket } from "@/lib/socket-client";

export default function KitchenPage() {
  const { orders, isConnected } = useKitchenSocket();
  
  // orders automatically updates in real-time
  // isConnected shows connection status
}
```

### Single Order Tracking

```typescript
import { useOrderSocket } from "@/lib/socket-client";

export default function OrderPage({ orderId }: { orderId: string }) {
  const { order, isConnected } = useOrderSocket(orderId);
  
  // order automatically updates when status changes
}
```

---

## 🔍 Connection Status

The system shows connection status:

- **🟢Live** - WebSocket connected, real-time updates active
- **🔴Offline** - WebSocket disconnected, falls back to polling

When offline, the Kitchen Display System automatically falls back to polling (5-second intervals).

---
## 🐛 Troubleshooting
### Socket.io Not Connecting

1. **Check server is running**: Ensure `npm run dev` is using `server.js`
2. **Check CORS settings**: Verify `NEXTAUTH_URL` in `.env.local`
3. **Check browser console**: Look for Socket.io connection errors
4. **Check network**: Ensure port 3000 is not blocked

### Events Not Received

1. **Check room membership**: Ensure client joined correct room
2. **Check event names**: Verify event names match between emit and listen
3. **Check server logs**: Look for Socket.io connection logs
4. **Check API routes**: Verify Socket.io events are being emitted

### Production Issues



1. **Vercel/Serverless**: Socket.io requires persistent connections
   - Consider using a separate Socket.io server
   - Or use a service like Pusher/Ably
2. **Multiple Instances**: Use Redis adapter for Socket.io clustering

---

## 📝 Next Steps (Optional Enhancements)

1. **Redis Adapter**: For multi-instance deployments
2. **Authentication**: Add Socket.io authentication middleware
3. **Rate Limiting**: Prevent Socket.io abuse
4. **Message Queue**: For guaranteed delivery
5. **Analytics**: Track Socket.io usage and performance

---
## ✅ Testing Checklist

- [x] Socket.io server initializes
- [x] Client connects to Socket.io
- [x] Kitchen Display System receives real-time updates
- [x] Order creation emits `new-order` event
- [x] Order status change emits `order-status-changed` event
- [x] Connection status indicator works
- [x] Fallback to polling when offline
- [x] Multiple clients can connect simultaneously

---
**Last Updated:** 2024-01-XX
**Status:** ✅ Complete and Functional


