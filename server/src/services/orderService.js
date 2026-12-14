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

  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: productRows } = await client.query(
      `
      SELECT id, sku, name, price_cents, stock_qty
      FROM products
      WHERE id = ANY($1::int[])
      ORDER BY id ASC
      FOR UPDATE
      `,
      [productIds]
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
      await client.query(
        'UPDATE products SET stock_qty = stock_qty - $1, updated_at = NOW() WHERE id = $2',
        [line.quantity, line.productId]
      );
    }

    const { rows: insertedOrders } = await client.query(
      `
      INSERT INTO orders (
        order_number, customer_name, customer_email,
        shipping_address, shipping_city, shipping_postal_code, shipping_country,
        payment_method, subtotal_cents, shipping_cents, tax_cents, total_cents,
        status, notes
      ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, 'pending', $13)
      RETURNING id, created_at, updated_at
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

    const insertedOrder = insertedOrders[0];
    const orderId = Number(insertedOrder.id);

    for (const line of lineItems) {
      await client.query(
        `
        INSERT INTO order_items (
          order_id, product_id, product_name_snapshot, product_sku_snapshot,
          unit_price_cents_snapshot, quantity, line_total_cents
        ) VALUES ($1, $2, $3, $4, $5, $6, $7)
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

    await client.query('COMMIT');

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
      createdAt:
        insertedOrder.created_at instanceof Date
          ? insertedOrder.created_at.toISOString()
          : insertedOrder.created_at || new Date().toISOString(),
      items: lineItems,
    };
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // Preserve original error
    }
    throw err;
  } finally {
    client.release();
  }
}

export async function listOrders(pool, filters = {}) {
  const conditions = [];
  const params = [];

  if (filters.status) {
    params.push(filters.status);
    conditions.push(`o.status = $${params.length}`);
  }

  if (typeof filters.search === 'string' && filters.search.trim() !== '') {
    params.push(`%${escapeLikePattern(filters.search.trim())}%`);
    const idx = params.length;
    conditions.push(
      `(o.order_number ILIKE $${idx} ESCAPE '\\' OR o.customer_name ILIKE $${idx} ESCAPE '\\' OR o.customer_email ILIKE $${idx} ESCAPE '\\')`
    );
  }

  const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';

  const { rows: orderRows } = await pool.query(
    `
    SELECT
      o.*,
      COALESCE(SUM(oi.quantity), 0)::int AS item_count
    FROM orders o
    LEFT JOIN order_items oi ON oi.order_id = o.id
    ${whereClause}
    GROUP BY o.id
    ORDER BY o.created_at DESC, o.id DESC
    `,
    params
  );

  const { rows: summaryRows } = await pool.query(`
    SELECT
      status,
      COUNT(*)::int AS order_count,
      COALESCE(SUM(total_cents), 0)::bigint AS revenue_cents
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
  const { rows: orderRows } = await pool.query(
    'SELECT * FROM orders WHERE order_number = $1 LIMIT 1',
    [orderNumber]
  );

  if (orderRows.length === 0) {
    throw new AppError(404, 'ORDER_NOT_FOUND', `Order not found: ${orderNumber}`);
  }

  const order = mapOrderRow(orderRows[0]);
  const { rows: itemRows } = await pool.query(
    'SELECT * FROM order_items WHERE order_id = $1 ORDER BY id ASC',
    [order.id]
  );

  return {
    ...order,
    items: itemRows.map(mapOrderItemRow),
  };
}

export async function updateOrderStatus(pool, orderNumber, nextStatus) {
  const client = await pool.connect();
  try {
    await client.query('BEGIN');

    const { rows: orderRows } = await client.query(
      'SELECT * FROM orders WHERE order_number = $1 FOR UPDATE',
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

    const { rows: itemRows } = await client.query(
      'SELECT * FROM order_items WHERE order_id = $1 ORDER BY product_id ASC',
      [currentOrder.id]
    );

    if (nextStatus === 'cancelled' && RESTOCKABLE_PRE_SHIP_STATUSES.has(currentOrder.status)) {
      for (const item of itemRows) {
        await client.query(
          'UPDATE products SET stock_qty = stock_qty + $1, updated_at = NOW() WHERE id = $2',
          [Number(item.quantity), Number(item.product_id)]
        );
      }
    }

    const { rows: updatedRows } = await client.query(
      'UPDATE orders SET status = $1, updated_at = NOW() WHERE id = $2 RETURNING updated_at',
      [nextStatus, currentOrder.id]
    );

    await client.query('COMMIT');

    return {
      ...mapOrderRow({
        ...currentOrder,
        status: nextStatus,
        updated_at: updatedRows?.[0]?.updated_at ?? currentOrder.updated_at,
      }),
      items: itemRows.map(mapOrderItemRow),
    };
  } catch (err) {
    try {
      await client.query('ROLLBACK');
    } catch {
      // Preserve original error
    }
    throw err;
  } finally {
    client.release();
  }
}
