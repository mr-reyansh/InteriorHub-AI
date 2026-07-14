/**
 * Payment Service - Stripe Integration with Abstraction Layer
 * Service abstraction allows easy provider swapping (Stripe → Razorpay/PayPal).
 */

const stripe = require('stripe')(process.env.STRIPE_SECRET_KEY);
const logger = require('../utils/logger');

// ─── Payment Provider Interface ───────────────────────────────────────────────
// All payment providers must implement this interface

/**
 * Create a payment intent for checkout.
 * @param {number} amount - Amount in cents (USD)
 * @param {string} currency - Currency code (default: 'usd')
 * @param {Object} metadata - Additional metadata (orderId, userId, etc.)
 */
const createPaymentIntent = async (amount, currency = 'usd', metadata = {}) => {
  if (!process.env.STRIPE_SECRET_KEY) {
    logger.warn('Stripe not configured. Returning mock payment intent.');
    return {
      clientSecret: `mock_secret_${Date.now()}`,
      paymentIntentId: `mock_pi_${Date.now()}`,
      amount,
      currency,
    };
  }

  const paymentIntent = await stripe.paymentIntents.create({
    amount: Math.round(amount * 100), // Convert dollars to cents
    currency,
    metadata,
    automatic_payment_methods: { enabled: true },
  });

  logger.info(`Created Stripe PaymentIntent: ${paymentIntent.id}`);
  return {
    clientSecret: paymentIntent.client_secret,
    paymentIntentId: paymentIntent.id,
    amount: paymentIntent.amount / 100,
    currency: paymentIntent.currency,
  };
};

/**
 * Retrieve a payment intent status.
 */
const getPaymentIntent = async (paymentIntentId) => {
  if (!process.env.STRIPE_SECRET_KEY || paymentIntentId.startsWith('mock_')) {
    return { status: 'succeeded', id: paymentIntentId };
  }
  return stripe.paymentIntents.retrieve(paymentIntentId);
};

/**
 * Create or retrieve a Stripe customer.
 */
const getOrCreateCustomer = async (email, name, userId) => {
  if (!process.env.STRIPE_SECRET_KEY) return null;

  const customers = await stripe.customers.list({ email, limit: 1 });
  if (customers.data.length > 0) return customers.data[0];

  return stripe.customers.create({
    email,
    name,
    metadata: { userId: String(userId) },
  });
};

/**
 * Process a refund.
 */
const createRefund = async (paymentIntentId, amount, reason = 'requested_by_customer') => {
  if (!process.env.STRIPE_SECRET_KEY) {
    return { id: `mock_refund_${Date.now()}`, status: 'succeeded' };
  }

  return stripe.refunds.create({
    payment_intent: paymentIntentId,
    amount: amount ? Math.round(amount * 100) : undefined,
    reason,
  });
};

/**
 * Construct and verify a Stripe webhook event.
 */
const constructWebhookEvent = (payload, signature) => {
  const webhookSecret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!webhookSecret) {
    logger.warn('Stripe webhook secret not configured');
    return JSON.parse(payload);
  }
  return stripe.webhooks.constructEvent(payload, signature, webhookSecret);
};

/**
 * Generate order number.
 */
const generateOrderNumber = () => {
  const timestamp = Date.now().toString(36).toUpperCase();
  const random = Math.random().toString(36).substring(2, 6).toUpperCase();
  return `IH-${timestamp}-${random}`;
};

module.exports = {
  createPaymentIntent,
  getPaymentIntent,
  getOrCreateCustomer,
  createRefund,
  constructWebhookEvent,
  generateOrderNumber,
  stripe,
};
