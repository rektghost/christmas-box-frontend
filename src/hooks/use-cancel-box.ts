
"use client";

import { useCallback, useState } from "react";
import { useConnection, useWallet } from "@solana/wallet-adapter-react";
import { useAnchorWallet } from "@solana/wallet-adapter-react";
import { PublicKey } from "@solana/web3.js";
import { getChristmasBoxProgram } from "@/lib/solana";

export function useCancelBox() {
  const { connection } = useConnection();
  const { publicKey, connected } = useWallet();
  const anchorWallet = useAnchorWallet();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const cancelBox = useCallback(
    async (boxAddress: string): Promise<string> => {
      if (!connected || !publicKey || !anchorWallet) {
        throw new Error("Connect your wallet first.");
      }

      setLoading(true);
      setError(null);

      try {
        const christmasBox = new PublicKey(boxAddress);

        const program = getChristmasBoxProgram(
          connection,
          anchorWallet
        );

        // Build the cancellation transaction.
        const transaction = await program.methods
          .cancelBox()
          .accounts({
            sender: publicKey,
            christmasBox,
          })
          .transaction();

        // Fetch the latest blockhash.
        const latestBlockhash =
          await connection.getLatestBlockhash("confirmed");

        transaction.feePayer = publicKey;
        transaction.recentBlockhash = latestBlockhash.blockhash;

        // Request wallet signature.
        const signedTransaction =
          await anchorWallet.signTransaction(transaction);

        // Submit the transaction.
        const signature = await connection.sendRawTransaction(
          signedTransaction.serialize(),
          {
            skipPreflight: false,
            preflightCommitment: "confirmed",
          }
        );

        // Confirm using the same blockhash.
        const confirmation = await connection.confirmTransaction(
          {
            signature,
            blockhash: latestBlockhash.blockhash,
            lastValidBlockHeight: latestBlockhash.lastValidBlockHeight,
          },
          "confirmed"
        );

        if (confirmation.value.err) {
          throw new Error(
            `Transaction failed: ${JSON.stringify(confirmation.value.err)}`
          );
        }

        return signature;
      } catch (err) {
        const message =
          err instanceof Error
            ? err.message
            : "Failed to cancel Christmas Box.";

        setError(message);
        throw err;
      } finally {
        setLoading(false);
      }
    },
    [connection, publicKey, connected, anchorWallet]
  );

  return { cancelBox, loading, error };
}
