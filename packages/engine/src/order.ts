import type { Cell } from "./cell";
import { type InfrastructureType, infrastructureTypes } from "./infrastructure";

export type OrderAction =
  | { readonly type: "build"; readonly infrastructure: InfrastructureType }
  | { readonly type: "continue-building"; readonly infrastructureId: string }
  | { readonly type: "repair"; readonly infrastructureId: string }
  | { readonly type: "pause"; readonly operationId: string }
  | { readonly type: "resume"; readonly operationId: string };

export interface OrderState {
  readonly id: string;
  readonly from: string;
  readonly to: string;
  readonly action: OrderAction;
}

export type OrderFields = Omit<OrderState, "id">;

export type OrderFailure =
  | "no-recipient"
  | "wrong-faction"
  | "not-in-region"
  | "no-presence"
  | "not-allowed"
  | "unaffordable"
  | "no-infrastructure"
  | "not-controlled"
  | "already-worked-on"
  | "already-built"
  | "not-built"
  | "intact"
  | "no-operation";

export type OrderReport =
  | {
      readonly order: OrderState;
      readonly status: "carried-out";
      readonly operationId: string;
    }
  | {
      readonly order: OrderState;
      readonly status: "failed";
      readonly reason: OrderFailure;
      readonly message: string;
    };

// Thrown when the game's rules don't allow an action. Anything else thrown
// while carrying out an order is a bug, so it isn't turned into a report.
export class OrderError extends Error {
  readonly reason: OrderFailure;

  constructor(reason: OrderFailure, message: string) {
    super(message);
    this.name = "OrderError";
    this.reason = reason;
  }
}

const actionTypes: Readonly<Record<OrderAction["type"], true>> = {
  build: true,
  "continue-building": true,
  repair: true,
  pause: true,
  resume: true,
};

// Checks an action's form, which a saved game from another version can get
// wrong. Whether it can be done is left to when it's carried out.
export function checkOrderAction(action: OrderAction): void {
  if (!Object.hasOwn(actionTypes, action.type)) {
    throw new Error(`Unknown order action ${action.type}`);
  }
  if (
    action.type === "build" &&
    !infrastructureTypes.includes(action.infrastructure)
  ) {
    throw new Error(
      `Can't order unknown infrastructure ${action.infrastructure}`,
    );
  }
}

function act(cell: Cell, action: OrderAction): string {
  switch (action.type) {
    case "build":
      return cell.build(action.infrastructure).id;
    case "continue-building":
      return cell.continueBuilding(action.infrastructureId).id;
    case "repair":
      return cell.repair(action.infrastructureId).id;
    case "pause":
      return cell.pauseOperation(action.operationId).id;
    case "resume":
      return cell.resumeOperation(action.operationId).id;
  }
}

export function carryOutOrder(
  order: OrderState,
  recipient: Cell | undefined,
): OrderReport {
  try {
    if (!recipient) {
      throw new OrderError("no-recipient", `There is no cell ${order.to}`);
    }
    if (recipient.factionId !== order.from) {
      throw new OrderError(
        "wrong-faction",
        `Cell ${recipient.id} doesn't take orders from faction ${order.from}`,
      );
    }
    const operationId = act(recipient, order.action);
    return { order, status: "carried-out", operationId };
  } catch (error) {
    if (error instanceof OrderError) {
      const { reason, message } = error;
      return { order, status: "failed", reason, message };
    }
    const message = error instanceof Error ? error.message : String(error);
    throw new Error(
      `Order ${order.id} to cell ${order.to} hit an unexpected error: ${message}`,
      { cause: error },
    );
  }
}
