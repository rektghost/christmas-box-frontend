"use client";

import { useEffect, useState } from "react";
import { useChristmasBox } from "@/hooks/use-christmas-box";
import { useOpenBox } from "@/hooks/use-open-box";
import { useCancelBox } from "@/hooks/use-cancel-box";

type Kind = "incoming" | "outgoing";

const short = (k: string) => `${k.slice(0, 4)}…${k.slice(-4)}`;

function wait(s: number) {
  if (s >= 86400) return `${Math.floor(s / 86400)}d ${Math.floor((s % 86400) / 3600)}h`;
  if (s >= 3600) return `${Math.floor(s / 3600)}h ${Math.floor((s % 3600) / 60)}m`;
  return `${Math.floor(s / 60)}m ${s % 60}s`;
}

export function BoxDashboard() {
  const { incoming, outgoing, loading, error, refreshBoxes, connected } = useChristmasBox();
  const { openBox, loading: opening } = useOpenBox();
  const { cancelBox, loading: cancelling } = useCancelBox();
  const [tab, setTab] = useState<Kind>("incoming");
  const [signature, setSignature] = useState("");
  const [failure, setFailure] = useState("");
  const [now, setNow] = useState<number | null>(null);

  useEffect(() => {
    setNow(Date.now());

    const t = setInterval(() => {
      setNow(Date.now());
    }, 1000);

    return () => clearInterval(t);
  }, []);

  async function act(address: string) {
    setSignature("");
    setFailure("");
    try {
      setSignature(await (tab === "incoming" ? openBox(address) : cancelBox(address)));
      await refreshBoxes();
    } catch (err) {
      setFailure(err instanceof Error ? err.message : "The transaction failed.");
    }
  }

  const gifts = tab === "incoming" ? incoming : outgoing;
  const busy = opening || cancelling;

  return (
    <section className="min-w-0 rounded-3xl bg-white p-4 text-[#17152B] border border-[#E7E6EF] sm:p-6">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">Your boxes</h2>
        <button onClick={() => void refreshBoxes()} disabled={!connected || loading}
          className="text-sm font-medium text-[#6D3EF0] disabled:text-[#77748C]">
          {loading ? "Refreshing..." : "Refresh"}
        </button>
      </div>

      <div className="mt-4 grid grid-cols-2 gap-2">
        {(["incoming", "outgoing"] as const).map((k) => (
          <button key={k} onClick={() => setTab(k)} aria-pressed={tab === k}
            className={`rounded-xl px-3 py-3 text-sm font-semibold ${tab === k ? "bg-[#17152B] text-white" : "bg-[#F1F0F7] text-[#17152B]"}`}>
            {k === "incoming" ? `For me (${incoming.length})` : `Sent (${outgoing.length})`}
          </button>
        ))}
      </div>

      {(failure || error) && (
        <p role="alert" className="mt-4 break-words rounded-xl bg-[#FDECEA] p-3 text-sm text-[#9F231C]">{failure || error}</p>
      )}
      {signature && (
        <p className="mt-4 rounded-xl bg-[#E3F6EC] p-3 text-sm text-[#14603F]">
          Done.{" "}
          <a className="underline" target="_blank" rel="noreferrer"
            href={`https://explorer.solana.com/tx/${signature}?cluster=devnet`}>View transaction</a>
        </p>
      )}

      {!connected || gifts.length === 0 ? (
        <p className="py-16 text-center text-[#5F5C73]">
          {!connected ? "Connect your wallet to see your boxes."
            : loading ? "Looking for your boxes..."
              : tab === "incoming" ? "No gifts for you yet." : "You haven’t sent a box yet."}
        </p>
      ) : (
        <ul className="mt-2 divide-y divide-[#E4E2EE]">
          {gifts.map((gift) => {
            const id = gift.publicKey.toBase58();
            const unlock = Number(gift.account.unlockTime.toString());
            const left = now === null ? 0 : Math.max(0, unlock - Math.floor(now / 1000));
            const other = (tab === "incoming" ? gift.account.sender : gift.account.recipient).toBase58();
            const allowed = now !== null && (tab === "incoming" ? left === 0 : left > 0);
            return (
              <li key={id} className="flex flex-wrap items-center justify-between gap-3 py-4">
                <div className="min-w-0">
                  <p className="text-2xl font-semibold">{Number(gift.account.amount.toString()) / 1e9} SOL</p>
                  <p className="text-sm text-[#5F5C73]">
                    {tab === "incoming" ? "From" : "To"} <span className="font-mono" title={other}>{short(other)}</span>
                  </p>
                  <p className={`text-sm font-medium ${left ? "text-[#6D3EF0]" : "text-[#14603F]"}`}
                    title={new Date(unlock * 1000).toLocaleString()}>
                    {left ? `Opens in ${wait(left)}` : "Unlocked"}
                  </p>
                </div>
                <button onClick={() => void act(id)} disabled={!allowed || busy}
                  className="rounded-full bg-[#6D3EF0] px-5 py-2.5 text-sm font-semibold text-white disabled:cursor-not-allowed disabled:bg-[#E4E2EE] disabled:text-[#5F5C73]">
                  {busy ? "Waiting..." : tab === "incoming" ? "Open" : left ? "Cancel" : "Unlocked"}
                </button>
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}