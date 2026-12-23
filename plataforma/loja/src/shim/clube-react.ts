import { useSyncExternalStore } from "react";
import { estadoClube, ouvirClube, type Estado } from "./clube";

export function useClube(): Estado {
  return useSyncExternalStore(ouvirClube, estadoClube);
}
