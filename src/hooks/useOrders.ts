import { useState, useEffect, useRef } from 'react';
import { subscribeToOrders } from '../firebase/db';
import { useAuthContext } from '../context/AuthContext';
import type { Order } from '../types';
import { requestNotificationPermission, showLocalNotification, playNotification } from '../utils/notifications';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../firebase/config';
import { isPreviewRestaurantId } from '../lib/previewData';
import { previewStore } from '../lib/previewStore';

export function useOrders(restaurantId: string | null, startDateStr?: string, endDateStr?: string) {
  const { restaurant } = useAuthContext();
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);
  const prevOrdersRef = useRef<Map<string, Order>>(new Map());
  const isFirstLoad = useRef(true);

  // Keep a ref to restaurant to avoid unsubscribing and resubscribing to Firestore orders list
  // whenever the notification sound URL or currency settings are updated.
  const restaurantRef = useRef(restaurant);
  useEffect(() => {
    restaurantRef.current = restaurant;
  }, [restaurant]);

  useEffect(() => {
    requestNotificationPermission();
  }, []);

  useEffect(() => {
    if (!restaurantId) return;

    const now = new Date();
    const istTime = new Date(now.getTime() + (330 * 60000));
    const todayStr = istTime.toISOString().split('T')[0];
    const startDate = startDateStr || todayStr;
    const endDate = endDateStr || todayStr;

    if (isPreviewRestaurantId(restaurantId)) {
      const unsub = previewStore.subscribeOrders(incoming => {
        if (startDate === todayStr && endDate === todayStr) {
          if (!isFirstLoad.current) {
            let shouldPlaySound = false;
            const newOrders = incoming.filter(
              o => !prevOrdersRef.current.has(o.id) && o.status === 'pending'
            );
            if (newOrders.length > 0) {
              shouldPlaySound = true;
              newOrders.forEach(order => {
                const currency = restaurantRef.current?.currency ?? '₹';
                showLocalNotification(
                  `New Order (Table ${order.tableNumber || 'Takeaway'}) 🛎️`,
                  `${order.customerName || 'Customer'} ordered ${order.items.length} item(s) for ${currency}${order.totalAmount}`
                );
              });
            }
            const newPaymentRequests = incoming.filter(o => {
              const prev = prevOrdersRef.current.get(o.id);
              return o.paymentStatus === 'verifying' && (!prev || prev.paymentStatus !== 'verifying');
            });
            if (newPaymentRequests.length > 0) {
              shouldPlaySound = true;
              newPaymentRequests.forEach(order => {
                const currency = restaurantRef.current?.currency ?? '₹';
                showLocalNotification(
                  `Confirm Payment (Table ${order.tableNumber || 'Takeaway'}) 💳`,
                  `${order.customerName || 'Customer'} submitted payment of ${currency}${order.totalAmount} for verification.`
                );
              });
            }
            if (shouldPlaySound) {
              playNotification(restaurantRef.current?.notificationSoundUrl);
            }
          }
          const newMap = new Map<string, Order>();
          incoming.forEach(o => newMap.set(o.id, o));
          prevOrdersRef.current = newMap;
          isFirstLoad.current = false;
          setOrders(incoming.filter(o => o.orderDate === todayStr));
        } else {
          setOrders(incoming.filter(o => o.orderDate && o.orderDate >= startDate && o.orderDate <= endDate));
        }
        setLoading(false);
      });
      return unsub;
    }

    // IF both start and end date are today, subscribe live
    if (startDate === todayStr && endDate === todayStr) {
      const unsub = subscribeToOrders(restaurantId, incoming => {
        if (!isFirstLoad.current) {
          let shouldPlaySound = false;

          // 1. Check for new pending orders
          const newOrders = incoming.filter(
            o => !prevOrdersRef.current.has(o.id) && o.status === 'pending'
          );
          if (newOrders.length > 0) {
            shouldPlaySound = true;
            newOrders.forEach(order => {
              const currency = restaurantRef.current?.currency ?? '₹';
              showLocalNotification(
                `New Order (Table ${order.tableNumber || 'Takeaway'}) 🛎️`,
                `${order.customerName || 'Customer'} ordered ${order.items.length} item(s) for ${currency}${order.totalAmount}`
              );
            });
          }

          // 2. Check for new payment verification requests (paymentStatus changes to 'verifying')
          const newPaymentRequests = incoming.filter(o => {
            const prev = prevOrdersRef.current.get(o.id);
            return o.paymentStatus === 'verifying' && (!prev || prev.paymentStatus !== 'verifying');
          });
          if (newPaymentRequests.length > 0) {
            shouldPlaySound = true;
            newPaymentRequests.forEach(order => {
              const currency = restaurantRef.current?.currency ?? '₹';
              showLocalNotification(
                `Confirm Payment (Table ${order.tableNumber || 'Takeaway'}) 💳`,
                `${order.customerName || 'Customer'} submitted payment of ${currency}${order.totalAmount} for verification.`
              );
            });
          }

          if (shouldPlaySound) {
            playNotification(restaurantRef.current?.notificationSoundUrl);
          }
        }

        // Update our map of previous orders
        const newMap = new Map<string, Order>();
        incoming.forEach(o => newMap.set(o.id, o));
        prevOrdersRef.current = newMap;
        isFirstLoad.current = false;
        
        setOrders(incoming.filter(o => o.orderDate === todayStr));
        setLoading(false);
      });
      return unsub;
    }

    // Otherwise it's a past date or range
    setLoading(true);

    if (startDate === endDate) {
      // Single past date snapshot checking
      const snapRef = doc(db, 'restaurants', restaurantId, 'dailySnapshots', startDate);
      getDoc(snapRef).then((snapDoc) => {
        if (snapDoc.exists()) {
          const snapData = snapDoc.data();
          setOrders(snapData.orders || []);
          setLoading(false);
        } else {
          fallbackFetchOrdersRange(startDate, endDate);
        }
      }).catch(err => {
        console.error("Failed to load snapshot orders:", err);
        fallbackFetchOrdersRange(startDate, endDate);
      });
    } else {
      // Range query
      fallbackFetchOrdersRange(startDate, endDate);
    }
    return;

    async function fallbackFetchOrdersRange(start: string, end: string) {
      try {
        const ordersRef = collection(db, 'restaurants', restaurantId!, 'orders');
        const q = query(
          ordersRef,
          where('orderDate', '>=', start),
          where('orderDate', '<=', end)
        );
        const snap = await getDocs(q);
        const fetchedOrders = snap.docs.map(d => ({ id: d.id, ...d.data() } as Order));
        fetchedOrders.sort((a, b) => {
          const timeA = typeof a.createdAt?.toMillis === 'function' ? a.createdAt.toMillis() : Date.now();
          const timeB = typeof b.createdAt?.toMillis === 'function' ? b.createdAt.toMillis() : Date.now();
          return timeB - timeA;
        });
        setOrders(fetchedOrders);
        setLoading(false);
      } catch (err) {
        console.error("Failed to fetch range orders:", err);
        setOrders([]);
        setLoading(false);
      }
    }
  }, [restaurantId, startDateStr, endDateStr]);

  return { orders, loading };
}

