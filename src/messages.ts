// What the script on DPD's page says to the service worker.
export interface Arrived {
  type: "arrived";
}

export const ARRIVED: Arrived = { type: "arrived" };

export function isArrived(message: unknown): message is Arrived {
  return (
    typeof message === "object" &&
    message !== null &&
    (message as Partial<Arrived>).type === ARRIVED.type
  );
}
