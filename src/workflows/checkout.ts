import {
  createContainerWorkflow,
  createContainerStep,
  StepResponse,
} from "@kowalski21/restate-saga";
import { createContainer, asValue } from "awilix";
import type { Db } from "../db/index.js";

// ---------------------------------------------------------------------------
// Service interfaces
// ---------------------------------------------------------------------------

interface Order {
  id: string;
  userId: string;
  items: Array<{ productId: string; quantity: number }>;
  status: string;
}

interface Reservation {
  id: string;
  productId: string;
  quantity: number;
}

interface Payment {
  id: string;
  orderId: string;
  amount: number;
  status: string;
}

interface OrdersService {
  create(data: Omit<Order, "id">): Promise<Order>;
  updateStatus(id: string, status: string): Promise<void>;
  delete(id: string): Promise<void>;
}

interface InventoryService {
  reserve(productId: string, quantity: number): Promise<Reservation>;
  release(reservationId: string): Promise<void>;
}

interface PaymentsService {
  charge(orderId: string, amount: number): Promise<Payment>;
  refund(paymentId: string): Promise<void>;
}

// ---------------------------------------------------------------------------
// Container cradle
// ---------------------------------------------------------------------------

interface WorkflowServices {
  db: Db;
  ordersService: OrdersService;
  inventoryService: InventoryService;
  paymentsService: PaymentsService;
}

// ---------------------------------------------------------------------------
// Mock implementations (replace with real services)
// ---------------------------------------------------------------------------

const mockOrdersService: OrdersService = {
  async create(data) {
    const order: Order = { id: `order_${Date.now()}`, ...data };
    console.log(`[Orders] Created ${order.id}`);
    return order;
  },
  async updateStatus(id, status) {
    console.log(`[Orders] Updated ${id} → ${status}`);
  },
  async delete(id) {
    console.log(`[Orders] Deleted ${id}`);
  },
};

const mockInventoryService: InventoryService = {
  async reserve(productId, quantity) {
    const reservation = { id: `res_${Date.now()}`, productId, quantity };
    console.log(
      `[Inventory] Reserved ${quantity}x ${productId} → ${reservation.id}`,
    );
    return reservation;
  },
  async release(reservationId) {
    console.log(`[Inventory] Released ${reservationId}`);
  },
};

const mockPaymentsService: PaymentsService = {
  async charge(orderId, amount) {
    if (amount > 10_000) {
      throw new Error("Payment declined: amount exceeds limit");
    }
    const payment: Payment = {
      id: `pay_${Date.now()}`,
      orderId,
      amount,
      status: "charged",
    };
    console.log(`[Payments] Charged $${amount} → ${payment.id}`);
    return payment;
  },
  async refund(paymentId) {
    console.log(`[Payments] Refunded ${paymentId}`);
  },
};

// ---------------------------------------------------------------------------
// Saga steps
// ---------------------------------------------------------------------------

const createOrder = createContainerStep<WorkflowServices>()({
  name: "CreateOrder",
  run: async (saga, input: { userId: string; items: Array<{ productId: string; quantity: number }> }) => {
    const order = await saga.services.ordersService.create({
      userId: input.userId,
      items: input.items,
      status: "pending",
    });
    return new StepResponse({ orderId: order.id }, { orderId: order.id });
  },
  compensate: async (saga, data) => {
    if ("orderId" in data) {
      await saga.services.ordersService.delete(data.orderId);
    }
  },
});

const reserveInventory = createContainerStep<WorkflowServices>()({
  name: "ReserveInventory",
  run: async (saga, input: { items: Array<{ productId: string; quantity: number }> }) => {
    const reservationIds: string[] = [];
    for (const item of input.items) {
      const res = await saga.services.inventoryService.reserve(
        item.productId,
        item.quantity,
      );
      reservationIds.push(res.id);
    }
    return new StepResponse({ reservationIds }, { reservationIds });
  },
  compensate: async (saga, data) => {
    if ("reservationIds" in data) {
      for (const id of data.reservationIds) {
        await saga.services.inventoryService.release(id);
      }
    }
  },
});

const chargePayment = createContainerStep<WorkflowServices>()({
  name: "ChargePayment",
  run: async (saga, input: { orderId: string; amount: number }) => {
    const payment = await saga.services.paymentsService.charge(
      input.orderId,
      input.amount,
    );
    return new StepResponse(
      { paymentId: payment.id },
      { paymentId: payment.id },
    );
  },
  compensate: async (saga, data) => {
    if ("paymentId" in data) {
      await saga.services.paymentsService.refund(data.paymentId);
    }
  },
});

const confirmOrder = createContainerStep<WorkflowServices>()({
  name: "ConfirmOrder",
  run: async (saga, input: { orderId: string }) => {
    await saga.services.ordersService.updateStatus(input.orderId, "confirmed");
    return new StepResponse({ confirmed: true }, { orderId: input.orderId });
  },
  compensate: async (saga, data) => {
    if ("orderId" in data) {
      await saga.services.ordersService.updateStatus(data.orderId, "cancelled");
    }
  },
});

// ---------------------------------------------------------------------------
// Workflow
// ---------------------------------------------------------------------------

const container = createContainer<WorkflowServices>();
container.register({
  db: asValue(null as unknown as Db), // replace with real DB when wiring up
  ordersService: asValue(mockOrdersService),
  inventoryService: asValue(mockInventoryService),
  paymentsService: asValue(mockPaymentsService),
});

export const checkoutWorkflow = createContainerWorkflow(
  container,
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
