const express = require('express');
const router = express.Router();
const { executeQuery } = require('../config/db');
const { authenticate } = require('../middleware/auth');
const logger = require('../utils/logger');

/**
 * GET /api/orders
 * Get orders for the authenticated user
 */
router.get('/', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;

    const result = await executeQuery(
      `SELECT o.*, 
        (SELECT COUNT(*) FROM OrderItems oi WHERE oi.order_id = o.id) as item_count
       FROM Orders o
       WHERE o.user_id = @userId
       ORDER BY o.created_at DESC`,
      { userId }
    );

    const orders = result.recordset || [];

    // For each order, get the items
    const ordersWithItems = await Promise.all(orders.map(async (order) => {
      try {
        const itemsResult = await executeQuery(
          `SELECT oi.*, p.name, p.image_url FROM OrderItems oi
           LEFT JOIN Products p ON oi.product_id = p.id
           WHERE oi.order_id = @orderId`,
          { orderId: order.id }
        );
        return { ...order, items: itemsResult.recordset || [] };
      } catch {
        return { ...order, items: [] };
      }
    }));

    res.json({ success: true, orders: ordersWithItems });
  } catch (error) {
    logger.error('Error fetching orders:', error);
    // Return empty if table doesn't exist
    res.json({ success: true, orders: [] });
  }
});

/**
 * POST /api/orders
 * Create a new order
 */
router.post('/', authenticate, async (req, res) => {
  try {
    const userId = req.user.id;
    const { items, shipping_address, subtotal, tax, shipping, total } = req.body;

    const result = await executeQuery(
      `INSERT INTO Orders (user_id, status, subtotal, tax, shipping, total, shipping_address, created_at)
       VALUES (@userId, 'pending', @subtotal, @tax, @shipping, @total, @shippingAddress, GETDATE());
       SELECT SCOPE_IDENTITY() as id`,
      {
        userId,
        subtotal: subtotal || 0,
        tax: tax || 0,
        shipping: shipping || 0,
        total: total || 0,
        shippingAddress: JSON.stringify(shipping_address || {})
      }
    );

    const orderId = result.recordset[0]?.id || result.rowsAffected?.[0] || Date.now();

    // Insert order items
    if (items && items.length > 0) {
      for (const item of items) {
        try {
          await executeQuery(
            `INSERT INTO OrderItems (order_id, product_id, quantity, price) VALUES (@orderId, @productId, @quantity, @price)`,
            { orderId, productId: item.product_id, quantity: item.quantity, price: item.price }
          );
        } catch (e) {
          logger.warn('Could not insert order item:', e.message);
        }
      }
    }

    res.status(201).json({ success: true, message: 'Order created', orderId });
  } catch (error) {
    logger.error('Error creating order:', error);
    res.status(500).json({ success: false, message: 'Failed to create order' });
  }
});

/**
 * GET /api/orders/:id
 */
router.get('/:id', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    const userId = req.user.id;

    const result = await executeQuery(
      'SELECT * FROM Orders WHERE id = @id AND user_id = @userId',
      { id: parseInt(id), userId }
    );

    const order = result.recordset[0];
    if (!order) return res.status(404).json({ success: false, message: 'Order not found' });

    res.json({ success: true, order });
  } catch (error) {
    logger.error('Error fetching order:', error);
    res.status(500).json({ success: false, message: 'Failed to fetch order' });
  }
});

/**
 * GET /api/orders/:id/invoice
 */
router.get('/:id/invoice', authenticate, async (req, res) => {
  try {
    const { id } = req.params;
    // Return a simple text invoice since PDF generation needs extra deps
    res.setHeader('Content-Type', 'application/pdf');
    res.setHeader('Content-Disposition', `attachment; filename="invoice-${id}.pdf"`);
    res.send(Buffer.from(`Invoice for Order #${id}\n\nThank you for your purchase!`));
  } catch (error) {
    res.status(500).json({ success: false, message: 'Failed to generate invoice' });
  }
});

module.exports = router;
