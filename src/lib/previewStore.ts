import { Timestamp } from 'firebase/firestore';
import type {
  Restaurant,
  Category,
  MenuItem,
  Table,
  Order,
  OrderItem,
  Rating,
  WaterRequest,
  DayAnalytics,
  MonthAnalytics,
} from '../types';
import {
  DEFAULT_PREVIEW_RESTAURANT,
  DEFAULT_PREVIEW_CATEGORIES,
  DEFAULT_PREVIEW_ITEMS,
  DEFAULT_PREVIEW_TABLES,
  PREVIEW_RESTAURANT_ID,
  PREVIEW_RESTAURANT_SLUG,
  PREVIEW_COUPONS,
  createInitialPreviewOrders,
  createInitialPreviewSessions,
  createInitialPreviewRequests,
  createInitialPreviewRatings,
  getTodayIST,
  type PreviewSession,
} from './previewData';

const KEYS = {
  restaurant: 'scanmenu_preview_v1_restaurant',
  categories: 'scanmenu_preview_v1_categories',
  items: 'scanmenu_preview_v1_items',
  tables: 'scanmenu_preview_v1_tables',
  orders: 'scanmenu_preview_v1_orders',
  sessions: 'scanmenu_preview_v1_sessions',
  requests: 'scanmenu_preview_v1_requests',
  ratings: 'scanmenu_preview_v1_ratings',
  dailyCounter: 'scanmenu_preview_v1_daily_counter',
} as const;

type PreviewTopic =
  | 'restaurant'
  | 'categories'
  | 'items'
  | 'tables'
  | 'orders'
  | 'sessions'
  | 'requests'
  | 'ratings'
  | 'all';

const listeners = new Set<(topic: PreviewTopic) => void>();

let broadcastChannel: BroadcastChannel | null = null;
if (typeof window !== 'undefined' && 'BroadcastChannel' in window) {
  try {
    broadcastChannel = new BroadcastChannel('scanmenu_preview_sync');
    broadcastChannel.onmessage = (event) => {
      const topic = (event.data?.topic as PreviewTopic) || 'all';
      listeners.forEach((fn) => fn(topic));
    };
  } catch {
    broadcastChannel = null;
  }
}

if (typeof window !== 'undefined') {
  window.addEventListener('storage', (e) => {
    if (e.key && e.key.startsWith('scanmenu_preview_v1_')) {
      listeners.forEach((fn) => fn('all'));
    }
  });
}

function notify(topic: PreviewTopic) {
  listeners.forEach((fn) => fn(topic));
  try {
    broadcastChannel?.postMessage({ topic, ts: Date.now() });
  } catch {
    // ignore BroadcastChannel errors
  }
}

function rehydrateTimestamps<T>(value: T): T {
  if (value === null || value === undefined || typeof value !== 'object') {
    return value;
  }
  if (value instanceof Timestamp) {
    return value;
  }
  if (Array.isArray(value)) {
    return value.map((v) => rehydrateTimestamps(v)) as unknown as T;
  }
  const obj = value as Record<string, unknown>;
  if (
    typeof obj.seconds === 'number' &&
    typeof obj.nanoseconds === 'number' &&
    Object.keys(obj).length === 2
  ) {
    return new Timestamp(obj.seconds, obj.nanoseconds) as unknown as T;
  }
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(obj)) {
    out[k] = rehydrateTimestamps(v);
  }
  return out as T;
}

function readStorage<T>(key: string, createDefault: () => T): T {
  try {
    const raw = localStorage.getItem(key);
    if (raw) {
      return rehydrateTimestamps(JSON.parse(raw) as T);
    }
  } catch {
    // fall back to default
  }
  const initial = createDefault();
  writeStorage(key, initial);
  return initial;
}

function writeStorage<T>(key: string, value: T): void {
  try {
    localStorage.setItem(key, JSON.stringify(value));
  } catch (err) {
    console.warn('Preview storage write failed:', err);
  }
}

function ensureInitialized() {
  if (!localStorage.getItem(KEYS.restaurant)) {
    writeStorage(KEYS.restaurant, DEFAULT_PREVIEW_RESTAURANT);
  }
  if (!localStorage.getItem(KEYS.categories)) {
    writeStorage(KEYS.categories, DEFAULT_PREVIEW_CATEGORIES);
  }
  if (!localStorage.getItem(KEYS.items)) {
    writeStorage(KEYS.items, DEFAULT_PREVIEW_ITEMS);
  }
  if (!localStorage.getItem(KEYS.tables)) {
    writeStorage(KEYS.tables, DEFAULT_PREVIEW_TABLES);
  }
  if (!localStorage.getItem(KEYS.orders)) {
    const initialOrders = createInitialPreviewOrders();
    writeStorage(KEYS.orders, initialOrders);
    writeStorage(KEYS.sessions, createInitialPreviewSessions(initialOrders));
    writeStorage(KEYS.dailyCounter, { date: getTodayIST(), count: initialOrders.length });
  }
  if (!localStorage.getItem(KEYS.sessions)) {
    const orders = readStorage<Order[]>(KEYS.orders, createInitialPreviewOrders);
    writeStorage(KEYS.sessions, createInitialPreviewSessions(orders));
  }
  if (!localStorage.getItem(KEYS.requests)) {
    writeStorage(KEYS.requests, createInitialPreviewRequests());
  }
  if (!localStorage.getItem(KEYS.ratings)) {
    writeStorage(KEYS.ratings, createInitialPreviewRatings());
  }
}

function subscribeTopic(topic: PreviewTopic, cb: () => void): () => void {
  const handler = (changed: PreviewTopic) => {
    if (changed === 'all' || changed === topic) {
      cb();
    }
  };
  listeners.add(handler);
  return () => {
    listeners.delete(handler);
  };
}

function generate4CharToken(): string {
  const chars = 'abcdefghijklmnopqrstuvwxyz0123456789';
  let token = '';
  for (let i = 0; i < 4; i++) {
    token += chars.charAt(Math.floor(Math.random() * chars.length));
  }
  return token;
}

export const previewStore = {
  // ─── Restaurant ────────────────────────────────────────────────────────────
  getRestaurant(): Restaurant {
    ensureInitialized();
    return readStorage<Restaurant>(KEYS.restaurant, () => DEFAULT_PREVIEW_RESTAURANT);
  },

  updateRestaurant(patch: Partial<Restaurant>): Restaurant {
    const current = previewStore.getRestaurant();
    const updated: Restaurant = {
      ...current,
      ...patch,
      id: PREVIEW_RESTAURANT_ID,
      slug: patch.slug || current.slug || PREVIEW_RESTAURANT_SLUG,
    };
    writeStorage(KEYS.restaurant, updated);
    notify('restaurant');
    return updated;
  },

  subscribeRestaurant(callback: (r: Restaurant) => void): () => void {
    callback(previewStore.getRestaurant());
    return subscribeTopic('restaurant', () => callback(previewStore.getRestaurant()));
  },

  // ─── Categories ────────────────────────────────────────────────────────────
  getCategories(): Category[] {
    ensureInitialized();
    const cats = readStorage<Category[]>(KEYS.categories, () => DEFAULT_PREVIEW_CATEGORIES);
    return [...cats].sort((a, b) => (a.order || 0) - (b.order || 0));
  },

  subscribeCategories(callback: (cats: Category[]) => void): () => void {
    callback(previewStore.getCategories());
    return subscribeTopic('categories', () => callback(previewStore.getCategories()));
  },

  addCategory(data: Omit<Category, 'id'>): string {
    const cats = previewStore.getCategories();
    const id = `preview-cat-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    cats.push({ ...data, id });
    writeStorage(KEYS.categories, cats);
    notify('categories');
    return id;
  },

  updateCategory(categoryId: string, patch: Partial<Category>): void {
    const cats = previewStore.getCategories().map((c) => (c.id === categoryId ? { ...c, ...patch } : c));
    writeStorage(KEYS.categories, cats);
    notify('categories');
  },

  deleteCategory(categoryId: string): void {
    const cats = previewStore.getCategories().filter((c) => c.id !== categoryId);
    writeStorage(KEYS.categories, cats);
    notify('categories');
  },

  // ─── Menu Items ────────────────────────────────────────────────────────────
  getItems(): MenuItem[] {
    ensureInitialized();
    const items = readStorage<MenuItem[]>(KEYS.items, () => DEFAULT_PREVIEW_ITEMS);
    return [...items].sort((a, b) => (a.order || 0) - (b.order || 0));
  },

  subscribeItems(callback: (items: MenuItem[]) => void): () => void {
    callback(previewStore.getItems());
    return subscribeTopic('items', () => callback(previewStore.getItems()));
  },

  addMenuItem(data: Omit<MenuItem, 'id'>): string {
    const items = previewStore.getItems();
    const id = `preview-item-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    items.push({ ...data, id });
    writeStorage(KEYS.items, items);
    notify('items');
    return id;
  },

  updateMenuItem(itemId: string, patch: Partial<MenuItem>): void {
    const items = previewStore.getItems().map((i) => (i.id === itemId ? { ...i, ...patch } : i));
    writeStorage(KEYS.items, items);
    notify('items');
  },

  deleteMenuItem(itemId: string): void {
    const items = previewStore.getItems().filter((i) => i.id !== itemId);
    writeStorage(KEYS.items, items);
    notify('items');
  },

  deleteAllMenuItems(): void {
    writeStorage(KEYS.items, []);
    notify('items');
  },

  // ─── Tables ────────────────────────────────────────────────────────────────
  getTables(): Table[] {
    ensureInitialized();
    const tables = readStorage<Table[]>(KEYS.tables, () => DEFAULT_PREVIEW_TABLES);
    return [...tables].sort((a, b) =>
      (a.number || '').localeCompare(b.number || '', undefined, { numeric: true, sensitivity: 'base' })
    );
  },

  getTableById(tableIdOrNumber: string): Table | null {
    const tables = previewStore.getTables();
    return (
      tables.find((t) => t.id === tableIdOrNumber) ||
      tables.find((t) => t.number.toLowerCase() === tableIdOrNumber.toLowerCase()) ||
      null
    );
  },

  subscribeTables(callback: (tables: Table[]) => void): () => void {
    callback(previewStore.getTables());
    return subscribeTopic('tables', () => callback(previewStore.getTables()));
  },

  addTable(data: Omit<Table, 'id'>): string {
    const tables = previewStore.getTables();
    const id = `preview-t-${Date.now().toString(36)}`;
    tables.push({ ...data, id, qrToken: data.qrToken || generate4CharToken() });
    writeStorage(KEYS.tables, tables);
    notify('tables');
    return id;
  },

  updateTable(tableId: string, patch: Partial<Table>): void {
    const tables = previewStore.getTables().map((t) => (t.id === tableId ? { ...t, ...patch } : t));
    writeStorage(KEYS.tables, tables);
    notify('tables');
  },

  deleteTable(tableId: string): void {
    const tables = previewStore.getTables().filter((t) => t.id !== tableId);
    writeStorage(KEYS.tables, tables);
    notify('tables');
  },

  // ─── Orders & Sessions ─────────────────────────────────────────────────────
  getOrders(): Order[] {
    ensureInitialized();
    const orders = readStorage<Order[]>(KEYS.orders, createInitialPreviewOrders);
    return [...orders].sort((a, b) => {
      const timeA = typeof a.createdAt?.toMillis === 'function' ? a.createdAt.toMillis() : 0;
      const timeB = typeof b.createdAt?.toMillis === 'function' ? b.createdAt.toMillis() : 0;
      return timeB - timeA;
    });
  },

  getOrder(orderId: string): Order | null {
    return previewStore.getOrders().find((o) => o.id === orderId) || null;
  },

  subscribeOrders(callback: (orders: Order[]) => void): () => void {
    callback(previewStore.getOrders());
    return subscribeTopic('orders', () => callback(previewStore.getOrders()));
  },

  getSessionsMap(): Record<string, PreviewSession> {
    ensureInitialized();
    return readStorage<Record<string, PreviewSession>>(KEYS.sessions, () =>
      createInitialPreviewSessions(previewStore.getOrders())
    );
  },

  getSession(sessionId: string): PreviewSession | null {
    return previewStore.getSessionsMap()[sessionId] || null;
  },

  subscribeSession(sessionId: string, callback: (session: PreviewSession | null) => void): () => void {
    callback(previewStore.getSession(sessionId));
    return subscribeTopic('sessions', () => callback(previewStore.getSession(sessionId)));
  },

  createPreviewOrder(params: {
    customerId?: string;
    customerName: string;
    customerPhone?: string;
    tableId?: string;
    tableNumber?: string;
    items: OrderItem[];
    subtotal?: number;
    taxes?: number;
    deliveryFee?: number;
    platformFee?: number;
    totalAmount: number;
    note?: string;
    orderType: 'dinein' | 'delivery';
    orderSource?: 'qr' | 'domain' | 'whatsapp';
    isParcel?: boolean;
    address?: Order['address'];
    sessionId?: string;
    status?: Order['status'];
  }): { orderId: string; sessionId: string; order: Order } {
    const restaurant = previewStore.getRestaurant();
    const todayStr = getTodayIST();
    const counter = readStorage<{ date: string; count: number }>(KEYS.dailyCounter, () => ({
      date: todayStr,
      count: 0,
    }));
    const dailyOrderId = counter.date === todayStr ? counter.count + 1 : 1;
    writeStorage(KEYS.dailyCounter, { date: todayStr, count: dailyOrderId });

    const orderId = `preview-order-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const sessionId =
      params.sessionId || `preview-session-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    const now = Timestamp.now();

    const orderItems: OrderItem[] = params.items.map((item) => ({
      itemId: item.itemId,
      name: item.name,
      price: item.price,
      qty: item.qty,
      isVeg: item.isVeg,
      status: item.status || 'pending',
      ...(item.isExtra !== undefined ? { isExtra: item.isExtra } : {}),
      ...(item.categoryId !== undefined ? { categoryId: item.categoryId } : {}),
      ...(item.categoryName !== undefined ? { categoryName: item.categoryName } : {}),
    }));

    const tableNum = params.orderType === 'delivery' ? 'Delivery' : params.tableNumber || 'Takeaway';
    const order: Order = {
      id: orderId,
      customerId: params.customerId || 'preview-guest',
      customerName: params.customerName || 'Guest',
      ...(params.customerPhone ? { customerPhone: params.customerPhone } : {}),
      tableId: params.tableId || tableNum,
      tableNumber: tableNum,
      items: orderItems,
      subtotal: params.subtotal ?? params.totalAmount,
      taxes: params.taxes ?? 0,
      deliveryFee: params.deliveryFee ?? 0,
      platformFee: params.platformFee ?? 0,
      total: params.totalAmount,
      totalAmount: params.totalAmount,
      status: params.status || 'pending',
      note: params.note || '',
      ratingSubmitted: false,
      paymentStatus: 'unpaid',
      sessionId,
      dailyOrderId,
      orderDate: todayStr,
      orderType: params.orderType,
      orderSource: params.orderSource || (params.orderType === 'dinein' ? 'qr' : 'domain'),
      isParcel: params.isParcel || false,
      address: params.address || null,
      assignedRiderId: null,
      timeline: {
        orderedAt: now,
        ...(params.status === 'accepted' ? { acceptedAt: now } : {}),
      },
      createdAt: now,
      updatedAt: now,
    };

    const orders = previewStore.getOrders();
    orders.unshift(order);
    writeStorage(KEYS.orders, orders);

    const sessions = previewStore.getSessionsMap();
    sessions[sessionId] = {
      restaurantId: restaurant.id,
      restaurantName: restaurant.name,
      restaurantSlug: restaurant.slug,
      tableNumber: tableNum,
      customerName: order.customerName,
      items: orderItems.map((i) => ({ name: i.name, price: i.price, qty: i.qty })),
      totalAmount: order.totalAmount,
      upiId: restaurant.upiId || 'spicerestaurant@upi',
      upiType: restaurant.upiType || 'merchant',
      customerId: order.customerId,
      status: 'pending_payment',
      orderId,
      expiresAt: Timestamp.fromMillis(Date.now() + 60 * 60 * 1000),
    };
    writeStorage(KEYS.sessions, sessions);

    // Mark dine-in table occupied locally
    if (params.orderType === 'dinein' && tableNum && tableNum !== 'Takeaway' && !params.isParcel) {
      const tables = previewStore.getTables();
      let changed = false;
      const updatedTables = tables.map((t) => {
        if (t.id === params.tableId || t.number.toLowerCase() === tableNum.toLowerCase()) {
          changed = true;
          return { ...t, status: 'occupied' as const, currentOrderId: orderId };
        }
        return t;
      });
      if (changed) {
        writeStorage(KEYS.tables, updatedTables);
        notify('tables');
      }
    }

    notify('orders');
    notify('sessions');
    return { orderId, sessionId, order };
  },

  updatePreviewOrder(orderId: string, patch: Partial<Order>): void {
    const orders = previewStore.getOrders().map((o) =>
      o.id === orderId ? { ...o, ...patch, updatedAt: Timestamp.now() } : o
    );
    writeStorage(KEYS.orders, orders);
    notify('orders');
  },

  updatePreviewOrderStatus(orderId: string, status: Order['status']): void {
    const now = Timestamp.now();
    let targetTableNumber: string | null = null;

    const orders = previewStore.getOrders().map((o) => {
      if (o.id !== orderId) return o;
      targetTableNumber = o.tableNumber;
      const nextTimeline = { ...(o.timeline || { orderedAt: o.createdAt }) };
      if (status === 'accepted') nextTimeline.acceptedAt = now;
      else if (status === 'preparing') nextTimeline.preparingAt = now;
      else if (status === 'ready') nextTimeline.readyAt = now;
      else if (status === 'out_for_delivery') nextTimeline.pickedUpAt = now;
      else if (status === 'delivered' || status === 'served' || status === 'completed') nextTimeline.deliveredAt = now;

      return {
        ...o,
        status,
        timeline: nextTimeline,
        updatedAt: now,
      };
    });

    writeStorage(KEYS.orders, orders);

    // Free table if no remaining active dine-in orders for that table
    if (
      targetTableNumber &&
      (status === 'completed' || status === 'served' || status === 'cancelled')
    ) {
      const stillActive = orders.some(
        (o) =>
          o.tableNumber === targetTableNumber &&
          o.status !== 'completed' &&
          o.status !== 'served' &&
          o.status !== 'cancelled' &&
          o.status !== 'delivered'
      );
      if (!stillActive) {
        const tables = previewStore.getTables().map((t) =>
          t.number === targetTableNumber ? { ...t, status: 'available' as const, currentOrderId: null } : t
        );
        writeStorage(KEYS.tables, tables);
        notify('tables');
      }
    }

    notify('orders');
  },

  addExtraItemsToPreviewOrder(orderId: string, updatedItems: OrderItem[], newTotal: number): void {
    let targetSessionId: string | undefined;
    const orders = previewStore.getOrders().map((o) => {
      if (o.id !== orderId) return o;
      targetSessionId = o.sessionId;
      return {
        ...o,
        items: updatedItems,
        totalAmount: newTotal,
        total: newTotal,
        updatedAt: Timestamp.now(),
      };
    });
    writeStorage(KEYS.orders, orders);
    notify('orders');

    if (targetSessionId) {
      const sessions = previewStore.getSessionsMap();
      if (sessions[targetSessionId]) {
        sessions[targetSessionId] = {
          ...sessions[targetSessionId],
          items: updatedItems.map((i) => ({ name: i.name, price: i.price, qty: i.qty })),
          totalAmount: newTotal,
        };
        writeStorage(KEYS.sessions, sessions);
        notify('sessions');
      }
    }
  },

  confirmPreviewPayment(sessionId: string): void {
    const sessions = previewStore.getSessionsMap();
    const session = sessions[sessionId];
    if (!session) return;

    sessions[sessionId] = { ...session, userConfirmedPayment: true };
    writeStorage(KEYS.sessions, sessions);

    const orders = previewStore.getOrders();
    let dailyOrderId: number | undefined;
    const updatedOrders = orders.map((o) => {
      if (o.id === session.orderId) {
        dailyOrderId = o.dailyOrderId;
        return { ...o, paymentStatus: 'verifying' as const, updatedAt: Timestamp.now() };
      }
      return o;
    });
    writeStorage(KEYS.orders, updatedOrders);

    previewStore.createPreviewRequest({
      tableNumber: session.tableNumber,
      qty: 1,
      type: 'payment',
      amount: session.totalAmount,
      orderId: session.orderId,
      customerName: session.customerName,
      dailyOrderId,
    });

    notify('sessions');
    notify('orders');
  },

  verifyPreviewOrderPayment(
    orderId: string,
    sessionId?: string,
    requestId?: string,
    paymentMethod?: 'cash' | 'upi'
  ): void {
    let resolvedSessionId = sessionId;
    const orders = previewStore.getOrders().map((o) => {
      if (o.id !== orderId) return o;
      if (!resolvedSessionId) resolvedSessionId = o.sessionId;
      return {
        ...o,
        paymentStatus: 'paid' as const,
        ...(paymentMethod ? { paymentMethod } : {}),
        updatedAt: Timestamp.now(),
      };
    });
    writeStorage(KEYS.orders, orders);

    if (resolvedSessionId) {
      const sessions = previewStore.getSessionsMap();
      if (sessions[resolvedSessionId]) {
        sessions[resolvedSessionId] = {
          ...sessions[resolvedSessionId],
          status: 'paid',
          ...(paymentMethod ? { paymentMethod } : {}),
        };
        writeStorage(KEYS.sessions, sessions);
      }
    }

    const reqs = previewStore.getAllRequests().map((r) => {
      if (requestId ? r.id === requestId : r.type === 'payment' && r.orderId === orderId && r.status === 'pending') {
        return { ...r, status: 'completed' as const };
      }
      return r;
    });
    writeStorage(KEYS.requests, reqs);

    notify('orders');
    notify('sessions');
    notify('requests');
  },

  rejectPreviewOrderPayment(orderId: string, sessionId?: string, requestId?: string): void {
    let resolvedSessionId = sessionId;
    const orders = previewStore.getOrders().map((o) => {
      if (o.id !== orderId) return o;
      if (!resolvedSessionId) resolvedSessionId = o.sessionId;
      return { ...o, paymentStatus: 'unpaid' as const, updatedAt: Timestamp.now() };
    });
    writeStorage(KEYS.orders, orders);

    if (resolvedSessionId) {
      const sessions = previewStore.getSessionsMap();
      if (sessions[resolvedSessionId]) {
        sessions[resolvedSessionId] = { ...sessions[resolvedSessionId], userConfirmedPayment: false };
        writeStorage(KEYS.sessions, sessions);
      }
    }

    const reqs = previewStore.getAllRequests().map((r) => {
      if (requestId ? r.id === requestId : r.type === 'payment' && r.orderId === orderId && r.status === 'pending') {
        return { ...r, status: 'completed' as const };
      }
      return r;
    });
    writeStorage(KEYS.requests, reqs);

    notify('orders');
    notify('sessions');
    notify('requests');
  },

  // ─── Requests ──────────────────────────────────────────────────────────────
  getAllRequests(): WaterRequest[] {
    ensureInitialized();
    return readStorage<WaterRequest[]>(KEYS.requests, createInitialPreviewRequests);
  },

  getRequests(statusFilter: 'pending' | 'completed' = 'pending'): WaterRequest[] {
    const reqs = previewStore.getAllRequests().filter((r) => r.status === statusFilter);
    reqs.sort((a, b) => {
      const timeA = typeof a.createdAt?.toMillis === 'function' ? a.createdAt.toMillis() : 0;
      const timeB = typeof b.createdAt?.toMillis === 'function' ? b.createdAt.toMillis() : 0;
      return statusFilter === 'pending' ? timeA - timeB : timeB - timeA;
    });
    return reqs;
  },

  subscribeRequests(statusFilter: 'pending' | 'completed', callback: (reqs: WaterRequest[]) => void): () => void {
    callback(previewStore.getRequests(statusFilter));
    return subscribeTopic('requests', () => callback(previewStore.getRequests(statusFilter)));
  },

  createPreviewRequest(data: Omit<WaterRequest, 'id' | 'status' | 'createdAt'>): string {
    const reqs = previewStore.getAllRequests();
    const id = `preview-req-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`;
    reqs.push({
      ...data,
      id,
      status: 'pending',
      createdAt: Timestamp.now(),
    });
    writeStorage(KEYS.requests, reqs);
    notify('requests');
    return id;
  },

  completePreviewRequest(requestId: string): void {
    const reqs = previewStore.getAllRequests().map((r) =>
      r.id === requestId ? { ...r, status: 'completed' as const } : r
    );
    writeStorage(KEYS.requests, reqs);
    notify('requests');
  },

  // ─── Ratings ───────────────────────────────────────────────────────────────
  getRatings(): Rating[] {
    ensureInitialized();
    const ratings = readStorage<Rating[]>(KEYS.ratings, createInitialPreviewRatings);
    return [...ratings].sort((a, b) => {
      const timeA = typeof a.createdAt?.toMillis === 'function' ? a.createdAt.toMillis() : 0;
      const timeB = typeof b.createdAt?.toMillis === 'function' ? b.createdAt.toMillis() : 0;
      return timeB - timeA;
    });
  },

  subscribeRatings(callback: (ratings: Rating[]) => void): () => void {
    callback(previewStore.getRatings());
    return subscribeTopic('ratings', () => callback(previewStore.getRatings()));
  },

  submitPreviewRating(data: Omit<Rating, 'id'>): string {
    const ratings = previewStore.getRatings().filter((r) => r.orderId !== data.orderId);
    const id = `preview-rat-${data.orderId}`;
    ratings.unshift({ ...data, id });
    writeStorage(KEYS.ratings, ratings);

    previewStore.updatePreviewOrder(data.orderId, { ratingSubmitted: true });
    notify('ratings');
    return id;
  },

  verifyPreviewRating(ratingId: string): void {
    const ratings = previewStore.getRatings().map((r) =>
      r.id === ratingId ? { ...r, verified: true } : r
    );
    writeStorage(KEYS.ratings, ratings);
    notify('ratings');
  },

  // ─── Coupons ───────────────────────────────────────────────────────────────
  getCoupon(code: string) {
    const clean = code.trim().toLowerCase();
    return PREVIEW_COUPONS.find((c) => c.code === clean) || null;
  },

  // ─── Analytics (computed dynamically from local preview orders) ────────────
  computeDayAnalytics(dateStr: string): DayAnalytics | null {
    const allOrders = previewStore.getOrders();
    const dayOrders = allOrders.filter((o) => o.orderDate === dateStr);
    if (dayOrders.length === 0) return null;

    const completed = dayOrders.filter(
      (o) =>
        o.status !== 'cancelled' &&
        (o.status === 'completed' || o.status === 'served' || o.status === 'delivered' || o.paymentStatus === 'paid')
    );
    const cancelledOrders = dayOrders.filter((o) => o.status === 'cancelled').length;
    const totalRevenue = completed.reduce((sum, o) => sum + (o.totalAmount || 0), 0);
    const highestSingleOrder = completed.reduce((max, o) => Math.max(max, o.totalAmount || 0), 0);

    const hourlyRevenue: Record<string, number> = {};
    const topItems: Record<string, number> = {};
    const topItemsRevenue: Record<string, number> = {};
    const categoryRevenue: Record<string, number> = {};
    const categoryItems: Record<string, number> = {};
    let itemsCountSum = 0;

    completed.forEach((o) => {
      const ms = typeof o.createdAt?.toMillis === 'function' ? o.createdAt.toMillis() : Date.now();
      const istHour = String(new Date(ms + 330 * 60000).getUTCHours()).padStart(2, '0');
      hourlyRevenue[istHour] = (hourlyRevenue[istHour] || 0) + (o.totalAmount || 0);

      o.items.forEach((item) => {
        topItems[item.name] = (topItems[item.name] || 0) + item.qty;
        topItemsRevenue[item.name] = (topItemsRevenue[item.name] || 0) + item.price * item.qty;
        const catName = item.categoryName || 'General';
        categoryRevenue[catName] = (categoryRevenue[catName] || 0) + item.price * item.qty;
        categoryItems[catName] = (categoryItems[catName] || 0) + item.qty;
        itemsCountSum += item.qty;
      });
    });

    let peakHour = '--';
    let maxHourRev = 0;
    Object.entries(hourlyRevenue).forEach(([h, rev]) => {
      if (rev > maxHourRev) {
        maxHourRev = rev;
        peakHour = `${h}:00`;
      }
    });

    let bestSellingItem = '--';
    let maxQty = 0;
    Object.entries(topItems).forEach(([name, qty]) => {
      if (qty > maxQty) {
        maxQty = qty;
        bestSellingItem = name;
      }
    });

    const days = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'];
    const dayOfWeek = days[new Date(dateStr).getUTCDay()] || 'mon';

    return {
      date: dateStr,
      dayOfWeek,
      totalOrders: dayOrders.length,
      completedOrders: completed.length,
      cancelledOrders,
      totalRevenue,
      averageOrderValue: completed.length > 0 ? Math.round(totalRevenue / completed.length) : 0,
      peakHour,
      bestHour: peakHour,
      highestSingleOrder,
      bestSellingItem,
      hourlyRevenue,
      topItems,
      topItemsRevenue,
      categoryRevenue,
      categoryItems,
      averageItemsPerOrder: completed.length > 0 ? Math.round((itemsCountSum / completed.length) * 10) / 10 : 0,
      itemsCountSum,
      insights: [],
    };
  },

  computeWeekAnalytics(dates: string[]): DayAnalytics[] {
    return dates
      .map((d) => previewStore.computeDayAnalytics(d))
      .filter((d): d is DayAnalytics => d !== null);
  },

  computeMonthAnalytics(monthStr: string): MonthAnalytics | null {
    const allOrders = previewStore.getOrders().filter((o) => o.orderDate?.startsWith(monthStr));
    if (allOrders.length === 0) return null;

    const uniqueDates = Array.from(new Set(allOrders.map((o) => o.orderDate).filter(Boolean) as string[])).sort();
    const dailyDocs = uniqueDates
      .map((d) => previewStore.computeDayAnalytics(d))
      .filter((d): d is DayAnalytics => d !== null);

    let totalRevenue = 0;
    let totalOrders = 0;
    const topItems: Record<string, number> = {};
    const topItemsRevenue: Record<string, number> = {};
    const categoryRevenue: Record<string, number> = {};
    const dailyRevenueTrend: Record<string, number> = {};
    const weekdayRevenue: Record<string, number> = {};
    const weekdayCounts: Record<string, number> = {};
    const hourlyRevenue: Record<string, number> = {};
    let bestDay = '';
    let highestRevenueDay = 0;
    let highestSingleOrder = 0;
    let itemsCountSum = 0;

    dailyDocs.forEach((doc) => {
      totalRevenue += doc.totalRevenue;
      totalOrders += doc.totalOrders;
      dailyRevenueTrend[doc.date] = doc.totalRevenue;
      itemsCountSum += doc.itemsCountSum || 0;
      highestSingleOrder = Math.max(highestSingleOrder, doc.highestSingleOrder || 0);

      Object.entries(doc.hourlyRevenue).forEach(([h, rev]) => {
        hourlyRevenue[h] = (hourlyRevenue[h] || 0) + rev;
      });
      Object.entries(doc.topItems).forEach(([name, qty]) => {
        topItems[name] = (topItems[name] || 0) + qty;
      });
      Object.entries(doc.topItemsRevenue || {}).forEach(([name, rev]) => {
        topItemsRevenue[name] = (topItemsRevenue[name] || 0) + rev;
      });
      Object.entries(doc.categoryRevenue).forEach(([cat, rev]) => {
        categoryRevenue[cat] = (categoryRevenue[cat] || 0) + rev;
      });
      weekdayRevenue[doc.dayOfWeek] = (weekdayRevenue[doc.dayOfWeek] || 0) + doc.totalRevenue;
      weekdayCounts[doc.dayOfWeek] = (weekdayCounts[doc.dayOfWeek] || 0) + 1;

      if (doc.totalRevenue >= highestRevenueDay) {
        highestRevenueDay = doc.totalRevenue;
        bestDay = doc.date;
      }
    });

    const weekdayAverages: Record<string, number> = {};
    ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'].forEach((d) => {
      const sum = weekdayRevenue[d] || 0;
      const count = weekdayCounts[d] || 1;
      weekdayAverages[d] = Math.round(sum / count);
    });

    let bestHour = '--';
    let maxHourlyRev = 0;
    Object.entries(hourlyRevenue).forEach(([h, rev]) => {
      if (rev > maxHourlyRev) {
        maxHourlyRev = rev;
        bestHour = `${h}:00`;
      }
    });

    return {
      month: monthStr,
      daysElapsed: dailyDocs.length,
      totalRevenue,
      totalOrders,
      topItems,
      topItemsRevenue,
      categoryRevenue,
      weekdayAverages,
      bestDay,
      highestRevenueDay,
      dailyRevenueTrend,
      lastUpdated: dailyDocs[dailyDocs.length - 1]?.date || monthStr,
      bestHour,
      peakHour: bestHour,
      highestSingleOrder,
      hourlyRevenue,
      averageItemsPerOrder: totalOrders > 0 ? Math.round((itemsCountSum / totalOrders) * 10) / 10 : 0,
      itemsCountSum,
    };
  },

  // ─── Reset ─────────────────────────────────────────────────────────────────
  resetPreviewStore(): void {
    Object.values(KEYS).forEach((k) => localStorage.removeItem(k));
    // Also clean customer-side active/history preview orders
    try {
      const active = JSON.parse(localStorage.getItem('scanmenu_active_orders') || '[]');
      const filteredActive = Array.isArray(active)
        ? active.filter((o: { orderId?: string }) => !String(o?.orderId || '').startsWith('preview-order-'))
        : [];
      localStorage.setItem('scanmenu_active_orders', JSON.stringify(filteredActive));

      const history = JSON.parse(localStorage.getItem('scanmenu_orders_history') || '[]');
      const filteredHistory = Array.isArray(history)
        ? history.filter((o: { id?: string }) => !String(o?.id || '').startsWith('preview-order-'))
        : [];
      localStorage.setItem('scanmenu_orders_history', JSON.stringify(filteredHistory));
    } catch {
      // ignore storage cleanup errors
    }
    ensureInitialized();
    notify('all');
  },
};

