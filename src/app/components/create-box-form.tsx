"use client";

import { useEffect, useState } from "react";
import { useWallet } from "@solana/wallet-adapter-react";
import { useCreateBox } from "@/hooks/use-create-box";

const input =
  "w-full min-w-0 rounded-xl border-2 border-transparent bg-[#F1F0F7] px-4 py-3 text-[#17152B] placeholder:text-[#77748C] focus:border-[#6D3EF0] focus:bg-white focus:outline-none";
const chip =
  "rounded-full border border-[#D9D6E8] bg-white px-3 py-1.5 text-xs font-medium text-[#17152B] hover:border-[#6D3EF0]";

// datetime-local needs local time, not UTC
const toLocal = (ms: number) =>
  new Date(ms - new Date(ms).getTimezoneOffset() * 60_000).toISOString().slice(0, 16);

export function CreateBoxForm({ onCreated }: { onCreated?: () => void }) {
  const { connected } = useWallet();
  const { createBox, loading, error } = useCreateBox();
  const [recipient, setRecipient] = useState("");
  const [amount, setAmount] = useState("");
  const [unlock, setUnlock] = useState("");
  const [signature, setSignature] = useState("");
  const [failure, setFailure] = useState("");
  const [minimumUnlock, setMinimumUnlock] = useState("");

  useEffect(() => {
    setMinimumUnlock(toLocal(Date.now() + 60_000));
  }, []);

  async function submit(e: React.FormEvent<HTMLFormElement>) {
    e.preventDefault();
    setSignature("");
    setFailure("");
    try {
      setSignature(await createBox(recipient.trim(), amount, new Date(unlock)));
      setRecipient("");
      setAmount("");
      setUnlock("");
      onCreated?.();
    } catch (err) {
      setFailure(err instanceof Error ? err.message : "Something went wrong.");
    }
  }

  return (
    <form onSubmit={submit} style={{ colorScheme: "light" }}
      className="overflow-hidden rounded-3xl bg-white text-[#17152B] border border-[#E7E6EF]">
      <div className="px-6 pt-6">
        <h2 className="text-xl font-semibold">New gift box</h2>
        <p className="text-sm text-[#5F5C73]">Who is it for, how much, and when?</p>
      </div>

      <div className="space-y-5 p-6">
        <label className="block text-sm font-semibold">
          Friend’s wallet
          <input required value={recipient} onChange={(e) => setRecipient(e.target.value)}
            placeholder="Paste a Solana address" className={`${input} mt-2 font-normal`} />
        </label>

        <div>
          <label htmlFor="amount" className="text-sm font-semibold">Amount in SOL</label>
          <input id="amount" required inputMode="decimal" value={amount} placeholder="0.00"
            onChange={(e) => setAmount(e.target.value)} className={`${input} mt-2 text-2xl font-semibold`} />
          <div className="mt-2 flex gap-2">
            {["0.1", "0.5", "1"].map((v) => (
              <button key={v} type="button" className={chip} onClick={() => setAmount(v)}>{v} SOL</button>
            ))}
          </div>
        </div>

        <div>
          <label htmlFor="unlock" className="text-sm font-semibold">Opens on</label>
          <input id="unlock" required type="datetime-local" value={unlock} min={minimumUnlock}
            onChange={(e) => setUnlock(e.target.value)} className={`${input} mt-2`} />
          <div className="mt-2 flex flex-wrap gap-2">
            {([["In 5 minutes", 5], ["Tomorrow", 1440], ["In a week", 10080]] as const).map(([text, mins]) => (
              <button key={text} type="button" className={chip}
                onClick={() => setUnlock(minimumUnlock)}>{text}</button>
            ))}
          </div>
        </div>

        {(failure || error) && (
          <p role="alert" className="break-words rounded-xl bg-[#FDECEA] p-3 text-sm text-[#9F231C]">{failure || error}</p>
        )}
        {signature && (
          <p className="rounded-xl bg-[#E3F6EC] p-3 text-sm text-[#14603F]">
            Box created.{" "}
            <a className="underline" target="_blank" rel="noreferrer"
              href={`https://explorer.solana.com/tx/${signature}?cluster=devnet`}>View transaction</a>
          </p>
        )}

        <button type="submit" disabled={!connected || loading}
          className="w-full rounded-xl bg-[#17152B] py-4 font-semibold text-white hover:bg-[#2C2950] disabled:cursor-not-allowed disabled:bg-[#E4E2EE] disabled:text-[#5F5C73]">
          {loading ? "Creating box..." : connected ? "Create box" : "Connect wallet to create"}
        </button>
      </div>
    </form>
  );
}