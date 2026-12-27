
"use client";

import { useState, useCallback } from "react";
import {
    useConnection,
    useWallet,
} from "@solana/wallet-adapter-react";
import { useAnchorWallet } from "@solana/wallet-adapter-react";
import { PublicKey, SystemProgram } from "@solana/web3.js";
import BN from "bn.js";

import {
    getChristmasBoxProgram,
    deriveChristmasBoxPda,
    solToLamports,
} from "@/lib/solana";

export function useCreateBox() {
    const { connection } = useConnection();
    const { publicKey, connected } = useWallet();
    const anchorWallet = useAnchorWallet();

    const [loading, setLoading] = useState(false);
    const [error, setError] = useState<string | null>(null);

    const createBox = useCallback(
        async (
            recipientAddress: string,
            amountSol: string,
            unlockDate: Date
        ): Promise<string> => {
            if (!connected || !publicKey || !anchorWallet) {
                throw new Error("Connect your wallet first.");
            }

            setLoading(true);
            setError(null);

            try {
                const recipient = new PublicKey(recipientAddress.trim());

                if (!PublicKey.isOnCurve(recipient.toBytes())) {
                    throw new Error("Recipient must be a valid wallet address.");
                }

                if (recipient.equals(publicKey)) {
                    throw new Error("You cannot send a gift to yourself.");
                }

                const amount = solToLamports(amountSol);

                const balance = await connection.getBalance(publicKey);

                const requiredLamports = BigInt(amount.toString());
                const availableLamports = BigInt(balance);

                if (availableLamports < requiredLamports) {
                    throw new Error(
                        "Insufficient Devnet SOL balance for this gift."
                    );
                }

                const unlockTimestamp = Math.floor(
                    unlockDate.getTime() / 1000
                );

                if (
                    !Number.isSafeInteger(unlockTimestamp) ||
                    unlockTimestamp <= Math.floor(Date.now() / 1000)
                ) {
                    throw new Error("Unlock date must be in the future.");
                }

                // Generate a unique u64 box ID.
                const boxId = new BN(
                    `${Date.now()}${Math.floor(Math.random() * 1000)
                        .toString()
                        .padStart(3, "0")}`
                );

                const unlockTime = new BN(unlockTimestamp);

                const [christmasBoxPda] = deriveChristmasBoxPda(
                    boxId,
                    publicKey,
                    recipient
                );

                const program = getChristmasBoxProgram(
                    connection,
                    anchorWallet
                );

                const transaction = await program.methods
                    .createBox(boxId, amount, unlockTime)
                    .accounts({
                        sender: publicKey,
                        recipient,
                        christmasBox: christmasBoxPda,
                        systemProgram: SystemProgram.programId,
                    })
                    .transaction();

                // Fetch a fresh blockhash immediately before signing.
                const latestBlockhash = await connection.getLatestBlockhash(
                    "confirmed"
                );

                transaction.feePayer = publicKey;
                transaction.recentBlockhash = latestBlockhash.blockhash;

                // Sign with the connected Phantom wallet.
                const signedTransaction =
                    await anchorWallet.signTransaction(transaction);

                // Submit to Devnet.
                const signature = await connection.sendRawTransaction(
                    signedTransaction.serialize(),
                    {
                        skipPreflight: false,
                        preflightCommitment: "confirmed",
                    }
                );

                // Confirm using the same blockhash strategy.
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
                        : "Failed to create Christmas Box.";

                setError(message);
                throw err;
            } finally {
                setLoading(false);
            }
        },
        [connection, publicKey, connected, anchorWallet]
    );

    return {
        createBox,
        loading,
        error,
    };
}
