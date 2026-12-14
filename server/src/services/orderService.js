import { AppError } from '../middleware/errorHandler.js';
import { calculateOrderTotals } from '../lib/pricing.js';
import { generateOrderNumber } from '../lib/orderNumber.js';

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
