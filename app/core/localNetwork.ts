import { networkInterfaces } from "node:os";

/** A LAN URL is informational; sandboxed hosts may not allow interface enumeration. */
export function tryGetLanIp(): string | undefined {
  try {
    return Object.values(networkInterfaces()).flat().find((iface) => iface?.family === "IPv4" && !iface.internal)?.address;
  } catch {
    return undefined;
  }
}
