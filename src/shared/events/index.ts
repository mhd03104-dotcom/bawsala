/**
 * In-process event bus. Modules announce what happened ("payment.recorded");
 * other modules react without importing each other's internals.
 * Handlers are registered once in src/shared/events/register.ts.
 */
export type AppEvents = {
  "agency.created": { agencyId: string; userId: string };
  "trip.created": { agencyId: string; tripId: string; kind: string };
  "payment.recorded": { agencyId: string; bookingId: string; amount: number };
  "booking.returned": { agencyId: string; bookingId: string };
};

type Handler<K extends keyof AppEvents> = (payload: AppEvents[K]) => Promise<void> | void;
const handlers = new Map<keyof AppEvents, Handler<never>[]>();

export function on<K extends keyof AppEvents>(event: K, handler: Handler<K>) {
  const list = handlers.get(event) ?? [];
  list.push(handler as Handler<never>);
  handlers.set(event, list);
}

export async function emit<K extends keyof AppEvents>(event: K, payload: AppEvents[K]) {
  for (const h of (handlers.get(event) ?? []) as Handler<K>[]) {
    try {
      await h(payload);
    } catch (err) {
      // A failing listener must never undo the action that emitted the event.
      console.error(`[events] ${event} handler failed`, err);
    }
  }
}
