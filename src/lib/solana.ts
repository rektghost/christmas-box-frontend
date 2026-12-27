
import {
  AnchorProvider,
  Program,
  type Idl,
} from "@anchor-lang/core";

import {
  Connection,
  PublicKey,
  SystemProgram,
} from "@solana/web3.js";

import BN from "bn.js";

import christmasBoxIdl from "@/idl/christmas_box.json";

// Preserve the actual account name for Anchor's TypeScript types.
type ChristmasBoxIdl = Idl & {
  accounts: [
    {
      name: "ChristmasBox";
      discriminator: number[];
    }
  ];
};

const typedIdl = christmasBoxIdl as unknown as ChristmasBoxIdl;

export const PROGRAM_ID = new PublicKey(
  "BDXpeUsLi2xRcTeuKS9ZeZVKQVKZWYsVQCh1sPxPGSQ9"
);

export const SYSTEM_PROGRAM_ID = SystemProgram.programId;

export function getChristmasBoxProgram(
  connection: Connection,
  wallet: AnchorProvider["wallet"]
): Program<ChristmasBoxIdl> {
  const provider = new AnchorProvider(connection, wallet, {
    commitment: "confirmed",
    preflightCommitment: "confirmed",
  });

  return new Program<ChristmasBoxIdl>(typedIdl, provider);
}

export function deriveChristmasBoxPda(
  boxId: BN,
  sender: PublicKey,
  recipient: PublicKey
): [PublicKey, number] {
  return PublicKey.findProgramAddressSync(
    [
      Buffer.from("christmas"),
      boxId.toArrayLike(Buffer, "le", 8),
      sender.toBuffer(),
      recipient.toBuffer(),
    ],
    PROGRAM_ID
  );
}

export function solToLamports(sol: string): BN {
  const value = sol.trim();

  if (!/^(?:0|[1-9]\d*)(?:\.\d{1,9})?$/.test(value)) {
    throw new Error(
      "Enter a valid SOL amount with up to 9 decimal places."
    );
  }

  const [whole, fraction = ""] = value.split(".");

  const lamports =
    BigInt(whole) * BigInt("1000000000") +
    BigInt(fraction.padEnd(9, "0"));

  if (lamports <= BigInt(0)) {
    throw new Error("The SOL amount must be greater than zero.");
  }

  return new BN(lamports.toString());
}
