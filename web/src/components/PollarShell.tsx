"use client";

import React, {
  createContext,
  useContext,
  useEffect,
  useState,
} from "react";
import { PollarProvider, usePollar } from "@pollar/react";

type PollarAppConfig = NonNullable<
  React.ComponentProps<typeof PollarProvider>["appConfig"]
>;

interface WalletCtx {
  isAuthenticated: boolean;
  walletAddress: string;
  pollarEnabled: boolean;
  loginGoogle: () => void;
  loginSolana: () => void;
  logout: () => void;
  sendUsdcPayout: (destination: string, amountUsd: number) => Promise<string>;
  openHistory: () => void;
}

const DemoWalletContext = createContext<WalletCtx | null>(null);

const POLLAR_KEY = process.env.NEXT_PUBLIC_POLLAR_PUBLISHABLE_KEY || "";
const HAS_LIVE_POLLAR_KEY =
  Boolean(POLLAR_KEY) && !POLLAR_KEY.includes("your_pollar_key");

function PollarBackedBridge({ children }: { children: React.ReactNode }) {
  const {
    isAuthenticated,
    wallet,
    login,
    logout,
    sendPayment,
    openTxHistoryModal,
  } = usePollar();

  const value: WalletCtx = {
    isAuthenticated,
    walletAddress: wallet?.address || "",
    pollarEnabled: true,
    loginGoogle: () => login({ provider: "google" }),
    loginSolana: () => login({ provider: "solana" }),
    logout,
    openHistory: openTxHistoryModal,
    sendUsdcPayout: async (destination: string, amountUsd: number) => {
      const baseUnits = Math.round(amountUsd * 1_000_000).toString();
      const res = await sendPayment({
        chain: "SOLANA",
        destination,
        amount: baseUnits,
        mint:
          process.env.NEXT_PUBLIC_USDC_MINT ||
          "4zMMC9srt5Ri5X14GAgXhaHii3GnPAEERYPJgZJDncDU",
      });
      return String(res || "pollar-tx-submitted");
    },
  };

  return (
    <DemoWalletContext.Provider value={value}>
      {children}
    </DemoWalletContext.Provider>
  );
}

function DemoFallbackBridge({ children }: { children: React.ReactNode }) {
  const [connected, setConnected] = useState(true);
  const demoAddr = "9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM";

  const value: WalletCtx = {
    isAuthenticated: connected,
    walletAddress: connected ? demoAddr : "",
    pollarEnabled: false,
    loginGoogle: () => setConnected(true),
    loginSolana: () => setConnected(true),
    logout: () => setConnected(false),
    openHistory: () => {},
    sendUsdcPayout: async () => {
      return `demo-pollar-usdc-${Date.now().toString(36)}`;
    },
  };

  return (
    <DemoWalletContext.Provider value={value}>
      {children}
    </DemoWalletContext.Provider>
  );
}

export function PollarShell({ children }: { children: React.ReactNode }) {
  const [pollarConfig, setPollarConfig] = useState<PollarAppConfig | null>(null);

  useEffect(() => {
    if (!HAS_LIVE_POLLAR_KEY) return;
    let active = true;

    fetch(`/api/pollar/status?origin=${encodeURIComponent(window.location.origin)}`)
      .then((res) => res.json())
      .then((data) => {
        if (!active) return;
        if (data?.authorized && data?.appConfig) {
          setPollarConfig(data.appConfig as PollarAppConfig);
        }
      })
      .catch(() => {
        // Keep DemoFallbackBridge active when status check fails
      });

    return () => {
      active = false;
    };
  }, []);

  if (HAS_LIVE_POLLAR_KEY && pollarConfig) {
    return (
      <PollarProvider client={{ apiKey: POLLAR_KEY }} appConfig={pollarConfig}>
        <PollarBackedBridge>{children}</PollarBackedBridge>
      </PollarProvider>
    );
  }

  return <DemoFallbackBridge>{children}</DemoFallbackBridge>;
}

export function useMatchSettlerWallet(): WalletCtx {
  const ctx = useContext(DemoWalletContext);
  if (!ctx) {
    throw new Error("useMatchSettlerWallet must be used inside PollarShell");
  }
  return ctx;
}
