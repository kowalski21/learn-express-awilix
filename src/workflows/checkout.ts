import { InferFactoryServiceType, InferFactoryWorkflow, StepResponse } from "@kowalski21/restate-saga";
import { createStep, createWorkflow } from "../lib/factory.js";

// ---------------------------------------------------------------------------
// Saga steps
// ---------------------------------------------------------------------------

const createOrder = createStep({
  name: "CreateOrder",
  run: async (saga, input: { userId: string; items: Array<{ productId: string; quantity: number }> }) => {
    const order = { id: `order_${Date.now()}`, userId: input.userId, items: input.items, status: "pending" };
    saga.services.logger.info({ orderId: order.id }, "Order created");
    return new StepResponse({ orderId: order.id }, { orderId: order.id });
  },
  compensate: async (saga, data) => {
    if ("orderId" in data) {
      saga.services.logger.info({ orderId: data.orderId }, "Order deleted (compensated)");
    }
  },
});

const reserveInventory = createStep({
  name: "ReserveInventory",
  run: async (saga, input: { items: Array<{ productId: string; quantity: number }> }) => {
    const reservationIds: string[] = [];
    for (const item of input.items) {
      const id = `res_${Date.now()}`;
      saga.services.logger.info(
        { reservationId: id, productId: item.productId, quantity: item.quantity },
        "Inventory reserved",
      );
      reservationIds.push(id);
    }
    return new StepResponse({ reservationIds }, { reservationIds });
  },
  compensate: async (saga, data) => {
    if ("reservationIds" in data) {
      for (const id of data.reservationIds) {
        saga.services.logger.info({ reservationId: id }, "Inventory released (compensated)");
      }
    }
  },
});

const chargePayment = createStep({
  name: "ChargePayment",
  run: async (saga, input: { orderId: string; amount: number }) => {
    if (input.amount > 10_000) {
      throw new Error("Payment declined: amount exceeds limit");
    }
    const paymentId = `pay_${Date.now()}`;
    saga.services.logger.info({ paymentId, amount: input.amount }, "Payment charged");
    return new StepResponse({ paymentId }, { paymentId });
  },
  compensate: async (saga, data) => {
    if ("paymentId" in data) {
      saga.services.logger.info({ paymentId: data.paymentId }, "Payment refunded (compensated)");
    }
  },
});

const confirmOrder = createStep({
  name: "ConfirmOrder",
  run: async (saga, input: { orderId: string }) => {
    saga.services.logger.info({ orderId: input.orderId }, "Order confirmed");
    return new StepResponse({ confirmed: true }, { orderId: input.orderId });
  },
  compensate: async (saga, data) => {
    if ("orderId" in data) {
      saga.services.logger.info({ orderId: data.orderId }, "Order cancelled (compensated)");
    }
  },
});

// ---------------------------------------------------------------------------
// Workflow
// ---------------------------------------------------------------------------

export const checkoutWorkflow = createWorkflow(
  "CheckoutWorkflow",
  async (
    saga,
    input: {
      userId: string;
      items: Array<{ productId: string; quantity: number }>;
      amount: number;
    },
  ) => {
    // 1. Create a pending order
    const order = await createOrder(saga, {
      userId: input.userId,
      items: input.items,
    });

    // 2. Reserve inventory — if this fails, order is deleted
    const inventory = await reserveInventory(saga, { items: input.items });

    // 3. Charge payment — if this fails, inventory is released + order deleted
    const payment = await chargePayment(saga, {
      orderId: order.orderId,
      amount: input.amount,
    });

    // 4. Confirm — if this fails, payment refunded + inventory released + order deleted
    await confirmOrder(saga, { orderId: order.orderId });

    return {
      orderId: order.orderId,
      paymentId: payment.paymentId,
      reservationIds: inventory.reservationIds,
    };
  },
);

export type CheckoutWorkflow = InferFactoryServiceType<typeof checkoutWorkflow>;
