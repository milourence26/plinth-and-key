import { AppError } from '../middleware/errorHandler.js';
import { calculateOrderTotals } from '../lib/pricing.js';
import { generateOrderNumber } from '../lib/orderNumber.js';
import { escapeLikePattern } from './catalogService.js';
import { ORDER_STATUSES } from '../validation/orderSchemas.js';

export const ALLOWED_STATUS_TRANSITIONS = {
  pending: ['paid', 'processing', 'cancelled'],
  paid: ['processing', 'shipped', 'cancelled'],
  processing: ['shipped', 'delivered', 'cancelled'],
  shipped: ['delivered'],
  delivered: [],
  cancelled: [],
};

const RESTOCKABLE_PRE_SHIP_STATUSES = new Set(['pending', 'paid', 'processing']);

function mapOrderRow(row) {
  return {
    id: Number(row.id),
    orderNumber: row.order_number,
    customerName: row.customer_name,
    customerEmail: row.customer_email,
    shippingAddress: row.shipping_address,
    shippingCity: row.shipping_city,
    shippingPostalCode: row.shipping_postal_code,
    shippingCountry: row.shipping_country,
    paymentMethod: row.payment_method,
    subtotalCents: Number(row.subtotal_cents),
    shippingCents: Number(row.shipping_cents),
    taxCents: Number(row.tax_cents),
    totalCents: Number(row.total_cents),
    status: row.status,
    notes: row.notes ?? null,
    createdAt: row.created_at instanceof Date ? row.created_at.toISOString() : row.created_at,
    updatedAt: row.updated_at instanceof Date ? row.updated_at.toISOString() : row.updated_at,
    ...(row.item_count !== undefined ? { itemCount: Number(row.item_count) } : {}),
  };
}

function mapOrderItemRow(row) {
  return {
    productId: Number(row.product_id),
    productName: row.product_name_snapshot,
    productSku: row.product_sku_snapshot,
    unitPriceCents: Number(row.unit_price_cents_snapshot),
    quantity: Number(row.quantity),
    lineTotalCents: Number(row.line_total_cents),
  };
}

function mergeOrderItems(items) {
  const merged = new Map();
  for (const item of items) {
    const id = Number(item.productId);
    const qty = Number(item.quantity);
    merged.set(id, (merged.get(id) || 0) + qty);
  }
  return [...merged.entries()]
    .sort(([a], [b]) => a - b)
    .map(([productId, quantity]) => ({ productId, quantity }));
}

export async function createOrder(pool, payload) {
  const mergedItems = mergeOrderItems(payload.items);
  const productIds = mergedItems.map((i) => i.productId);
  const placeholders = productIds.map(() => '?').join(', ');

  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [productRows] = await conn.query(
      `
      SELECT id, sku, name, price_cents, stock_qty
      FROM products
      WHERE id IN (${placeholders})
      ORDER BY id ASC
      FOR UPDATE
      `,
      productIds
    );

    const productById = new Map(productRows.map((row) => [Number(row.id), row]));

    const missingIds = productIds.filter((id) => !productById.has(id));
    if (missingIds.length > 0) {
      throw new AppError(
        404,
        'PRODUCT_NOT_FOUND',
        'One or more items in your cart are no longer available',
        missingIds.map((productId) => ({ productId }))
      );
    }

    const shortages = [];
    for (const item of mergedItems) {
      const product = productById.get(item.productId);
      const available = Number(product.stock_qty);
      if (item.quantity > available) {
        shortages.push({
          productId: item.productId,
          productName: product.name,
          requested: item.quantity,
          available,
        });
      }
    }

    if (shortages.length > 0) {
      throw new AppError(
        409,
        'INSUFFICIENT_STOCK',
        'Some items in your cart exceed available stock',
        shortages
      );
    }

    const lineItems = mergedItems.map((item) => {
      const product = productById.get(item.productId);
      const unitPriceCents = Number(product.price_cents);
      return {
        productId: item.productId,
        productName: product.name,
        productSku: product.sku,
        unitPriceCents,
        quantity: item.quantity,
        lineTotalCents: unitPriceCents * item.quantity,
      };
    });

    const totals = calculateOrderTotals(lineItems);
    const orderNumber = generateOrderNumber();
    const notes = payload.notes && payload.notes.trim() !== '' ? payload.notes.trim() : null;

    for (const line of lineItems) {
      await conn.query(
        'UPDATE products SET stock_qty = stock_qty - ? WHERE id = ?',
        [line.quantity, line.productId]
      );
    }

    const [orderInsert] = await conn.query(
      `
      INSERT INTO orders (
        order_number, customer_name, customer_email,
        shipping_address, shipping_city, shipping_postal_code, shipping_country,
        payment_method, subtotal_cents, shipping_cents, tax_cents, total_cents,
        status, notes
      ) VALUES (?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, ?, 'pending', ?)
      `,
      [
        orderNumber,
        payload.customerName,
        payload.customerEmail,
        payload.shippingAddress,
        payload.shippingCity,
        payload.shippingPostalCode,
        payload.shippingCountry,
        payload.paymentMethod,
        totals.subtotalCents,
        totals.shippingCents,
        totals.taxCents,
        totals.totalCents,
        notes,
      ]
    );

    const orderId = Number(orderInsert.insertId);

    for (const line of lineItems) {
      await conn.query(
        `
        INSERT INTO order_items (
          order_id, product_id, product_name_snapshot, product_sku_snapshot,
          unit_price_cents_snapshot, quantity, line_total_cents
        ) VALUES (?, ?, ?, ?, ?, ?, ?)
        `,
        [
          orderId,
          line.productId,
          line.productName,
          line.productSku,
          line.unitPriceCents,
          line.quantity,
          line.lineTotalCents,
        ]
      );
    }

    await conn.commit();

    return {
      id: orderId,
      orderNumber,
      customerName: payload.customerName,
      customerEmail: payload.customerEmail,
      shippingAddress: payload.shippingAddress,
      shippingCity: payload.shippingCity,
      shippingPostalCode: payload.shippingPostalCode,
      shippingCountry: payload.shippingCountry,
      paymentMethod: payload.paymentMethod,
      subtotalCents: totals.subtotalCents,
      shippingCents: totals.shippingCents,
      taxCents: totals.taxCents,
      totalCents: totals.totalCents,
      status: 'pending',
      notes,
      createdAt: new Date().toISOString(),
      items: lineItems,
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}

export async function listOrders(pool, filters = {}) {
  const conditions = [];
  const params = [];

  if (filters.status) {
    conditions.push('o.status = ?');
    params.push(filters.status);
  }

  if (typeof filters.search === 'string' && filters.search.trim() !== '') {
    const pattern = `%${escapeLikePattern(filters.search.trim())}%`;
    conditions.push(
      "(o.order_number LIKE ? ESCAPE '\\\\' OR o.customer_name LIKE ? ESCAPE '\\\\' OR o.customer_email LIKE ? ESCAPE '\\\\')"
    );
    params.push(pattern, pattern, pattern);
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const [orderRows] = await pool.query(
    `
    SELECT
      o.*,
      COALESCE(SUM(oi.quantity), 0) AS item_count
    FROM orders o
    LEFT JOIN order_items oi ON oi.order_id = o.id
    ${whereClause}
    GROUP BY o.id
    ORDER BY o.created_at DESC, o.id DESC
    `,
    params
  );

  const [summaryRows] = await pool.query(`
    SELECT
      status,
      COUNT(*) AS order_count,
      COALESCE(SUM(total_cents), 0) AS revenue_cents
    FROM orders
    GROUP BY status
  `);

  const countsByStatus = Object.fromEntries(ORDER_STATUSES.map((s) => [s, 0]));
  let totalOrders = 0;
  let grossRevenueCents = 0;

  for (const row of summaryRows) {
    const count = Number(row.order_count);
    const revenue = Number(row.revenue_cents);
    if (row.status in countsByStatus) {
      countsByStatus[row.status] = count;
    }
    totalOrders += count;
    if (row.status !== 'cancelled') {
      grossRevenueCents += revenue;
    }
  }

  return {
    orders: orderRows.map(mapOrderRow),
    summary: {
      totalOrders,
      grossRevenueCents,
      countsByStatus,
    },
  };
}

export async function getOrderByNumber(pool, orderNumber) {
  const [orderRows] = await pool.query(
    'SELECT * FROM orders WHERE order_number = ? LIMIT 1',
    [orderNumber]
  );

  if (orderRows.length === 0) {
    throw new AppError(404, 'ORDER_NOT_FOUND', `Order not found: ${orderNumber}`);
  }

  const order = mapOrderRow(orderRows[0]);
  const [itemRows] = await pool.query(
    'SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC',
    [order.id]
  );

  return {
    ...order,
    items: itemRows.map(mapOrderItemRow),
  };
}

export async function updateOrderStatus(pool, orderNumber, nextStatus) {
  const conn = await pool.getConnection();
  try {
    await conn.beginTransaction();

    const [orderRows] = await conn.query(
      'SELECT * FROM orders WHERE order_number = ? FOR UPDATE',
      [orderNumber]
    );

    if (orderRows.length === 0) {
      throw new AppError(404, 'ORDER_NOT_FOUND', `Order not found: ${orderNumber}`);
    }

    const currentOrder = orderRows[0];
    const allowedNext = ALLOWED_STATUS_TRANSITIONS[currentOrder.status] || [];

    if (!allowedNext.includes(nextStatus)) {
      throw new AppError(
        409,
        'INVALID_STATUS_TRANSITION',
        `Cannot transition order ${orderNumber} from "${currentOrder.status}" to "${nextStatus}"`,
        [{ currentStatus: currentOrder.status, requestedStatus: nextStatus, allowedNext }]
      );
    }

    const [itemRows] = await conn.query(
      'SELECT * FROM order_items WHERE order_id = ? ORDER BY id ASC',
      [currentOrder.id]
    );

    if (nextStatus === 'cancelled' && RESTOCKABLE_PRE_SHIP_STATUSES.has(currentOrder.status)) {
      for (const item of itemRows) {
        await conn.query(
          'UPDATE products SET stock_qty = stock_qty + ? WHERE id = ?',
          [Number(item.quantity), Number(item.product_id)]
        );
      }
    }

    await conn.query('UPDATE orders SET status = ? WHERE id = ?', [nextStatus, currentOrder.id]);

    await conn.commit();

    return {
      ...mapOrderRow({ ...currentOrder, status: nextStatus }),
      items: itemRows.map(mapOrderItemRow),
    };
  } catch (err) {
    await conn.rollback();
    throw err;
  } finally {
    conn.release();
  }
}
