
"use client";

import { useCallback, useEffect, useState } from "react";
import {
  useConnection,
  useWallet,
} from "@solana/wallet-adapter-react";
import { useAnchorWallet } from "@solana/wallet-adapter-react";
import { PublicKey, GetProgramAccountsFilter } from "@solana/web3.js";

import {
  getChristmasBoxProgram,
} from "@/lib/solana";

export type ChristmasBoxAccount = {
  publicKey: PublicKey;
  account: {
    sender: PublicKey;
    recipient: PublicKey;
    boxId: any;
    amount: any;
    unlockTime: any;
    bump: number;
  };
};

export function useChristmasBox() {
  const { connection } = useConnection();
  const { publicKey, connected } = useWallet();
  const anchorWallet = useAnchorWallet();

  const [incoming, setIncoming] = useState<ChristmasBoxAccount[]>([]);
  const [outgoing, setOutgoing] = useState<ChristmasBoxAccount[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const refreshBoxes = useCallback(async () => {
    if (!connected || !publicKey || !anchorWallet) {
      setIncoming([]);
      setOutgoing([]);
      return;
    }

    setLoading(true);
    setError(null);

    try {
      const program = getChristmasBoxProgram(
        connection,
        anchorWallet
      );

      const christmasBoxAccounts = program.account as unknown as {
        christmasBox: {
          all(
            filters?: GetProgramAccountsFilter[]
          ): Promise<ChristmasBoxAccount[]>;
        };
      };

      const [incomingBoxes, outgoingBoxes] = await Promise.all([
        christmasBoxAccounts.christmasBox.all([
          {
            memcmp: {
              offset: 40,
              bytes: publicKey.toBase58(),
            },
          },
        ]),
        christmasBoxAccounts.christmasBox.all([
          {
            memcmp: {
              offset: 8,
              bytes: publicKey.toBase58(),
            },
          },
        ]),
      ]);

      setIncoming(incomingBoxes);
      setOutgoing(outgoingBoxes);
    } catch (err) {
      console.error("Failed to fetch Christmas Boxes:", err);
      setError(
        err instanceof Error
          ? err.message
          : "Failed to load Christmas Boxes."
      );
    } finally {
      setLoading(false);
    }
  }, [connection, publicKey, connected, anchorWallet]);

  useEffect(() => {
    void refreshBoxes();
  }, [refreshBoxes]);

  return {
    incoming,
    outgoing,
    loading,
    error,
    refreshBoxes,
    connected,
    publicKey,
  };
}
