import { createContext, useContext, type ReactNode } from 'react';

const RiderNameContext = createContext<string | null>(null);

export function RiderNameProvider({
  name,
  children,
}: {
  name: string | null;
  children: ReactNode;
}) {
  return <RiderNameContext.Provider value={name}>{children}</RiderNameContext.Provider>;
}

export function useRiderName(): string | null {
  return useContext(RiderNameContext);
}
