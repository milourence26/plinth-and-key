import { z } from 'zod';

export const ORDER_STATUSES = [
  'pending',
  'paid',
  'processing',
  'shipped',
  'delivered',
  'cancelled',
];

export const createOrderSchema = z.object({
  customerName: z.string().trim().min(2, 'Full name is required').max(120),
  customerEmail: z.string().trim().email('Valid email address is required').max(160),
  shippingAddress: z.string().trim().min(4, 'Street address is required').max(255),
  shippingCity: z.string().trim().min(2, 'City is required').max(100),
  shippingPostalCode: z.string().trim().min(2, 'Postal code is required').max(30),
  shippingCountry: z.string().trim().min(2, 'Country is required').max(80),
  paymentMethod: z.string().trim().min(2, 'Payment method is required').max(60),
  notes: z.string().trim().max(500).optional().nullable(),
  items: z
    .array(
      z.object({
        productId: z.coerce.number().int().positive('Invalid product ID'),
        quantity: z.coerce
          .number()
          .int()
          .min(1, 'Quantity must be at least 1')
          .max(20, 'Maximum 20 units per line item'),
      })
    )
    .min(1, 'Cart must contain at least one item')
    .max(50, 'Too many line items in one order'),
});

export const updateOrderStatusSchema = z.object({
  status: z.enum(ORDER_STATUSES),
});

export const listOrdersQuerySchema = z.object({
  status: z.enum(ORDER_STATUSES).optional(),
  search: z.string().max(120).optional(),
});
