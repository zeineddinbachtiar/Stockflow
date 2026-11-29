import type { Request, Response } from "express";

import { AppError } from "../errors/app-error";
import { parsePositiveBigIntId } from "../utils/route-params";
import { parseQueryOrThrow } from "../utils/query-validation";


import {
  cancelOrder,
  confirmOrder,
  createOrder,
  getAllOrders,
  getOrderById,
  updateOrder,
} from "../services/order.service";

import { orderQuerySchema } from "../validators/order.validator";

import type {
  CreateOrderInput,
  OrderQuery,
  UpdateOrderInput,
} from "../types/order.types";

import type { UserRole } from "../types/user.types";

type OrderActor = {
  id: string;
  role: UserRole;
};

/**
 * Retrieve authenticated user information.
 */
function getActor(req: Request): OrderActor {
  if (!req.user) {
    throw new AppError(
      401,
      "AUTHENTICATION_REQUIRED",
      "Authentication is required.",
    );
  }

  return {
    id: req.user.id,
    role: req.user.role,
  };
}

/**
 * Validate order ID from route parameters.
 */
function getOrderId(param: unknown): string {
  return parsePositiveBigIntId(param, "INVALID_ORDER_ID", "Order");
}

/**
 * GET /api/v1/orders
 */
export async function listOrders(
  req: Request,
  res: Response,
): Promise<Response> {
  const actor = getActor(req);

  const query = parseQueryOrThrow(orderQuerySchema, req.query);

  const result = await getAllOrders(query as OrderQuery, actor);

  return res.status(200).json({
    status: "success",
    data: result,
  });
}

/**
 * GET /api/v1/orders/:id
 */
export async function getOrder(req: Request, res: Response): Promise<Response> {
  const actor = getActor(req);

  const orderId = getOrderId(req.params.id);

  const order = await getOrderById(orderId, actor);

  if (!order) {
    return res.status(404).json({
      status: "error",
      code: "ORDER_NOT_FOUND",
      message: "Order was not found",
    });
  }

  return res.status(200).json({
    status: "success",
    data: { order },
  });
}

/**
 * POST /api/v1/orders
 */
export async function createOrderController(
  req: Request,
  res: Response,
): Promise<Response> {
  const actor = getActor(req);

  const order = await createOrder(req.body as CreateOrderInput, actor);

  return res.status(201).json({
    status: "success",
    data: { order },
  });
}

/**
 * PATCH /api/v1/orders/:id
 */
export async function updateOrderController(
  req: Request,
  res: Response,
): Promise<Response> {
  const actor = getActor(req);

  const orderId = getOrderId(req.params.id);

  const order = await updateOrder(orderId, req.body as UpdateOrderInput, actor);

  return res.status(200).json({
    status: "success",
    data: { order },
  });
}

/**
 * POST /api/v1/orders/:id/confirm
 */
export async function confirmOrderController(
  req: Request,
  res: Response,
): Promise<Response> {
  const actor = getActor(req);

  const orderId = getOrderId(req.params.id);

  const order = await confirmOrder(orderId, actor);

  return res.status(200).json({
    status: "success",
    data: { order },
  });
}

/**
 * POST /api/v1/orders/:id/cancel
 */
export async function cancelOrderController(
  req: Request,
  res: Response,
): Promise<Response> {
  const actor = getActor(req);

  const orderId = getOrderId(req.params.id);

  const order = await cancelOrder(orderId, actor);

  return res.status(200).json({
    status: "success",
    data: { order },
  });
}
