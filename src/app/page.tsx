"use client";

import { useState } from "react";
import dynamic from "next/dynamic";
import { Young_Serif } from "next/font/google";
import { CreateBoxForm } from "./components/create-box-form";
import { BoxDashboard } from "./components/box-dashboard";

const serif = Young_Serif({ subsets: ["latin"], weight: "400" });

const WalletMultiButton = dynamic(
  async () => (await import("@solana/wallet-adapter-react-ui")).WalletMultiButton,
  { ssr: false }
);

export default function Home() {
  const [version, setVersion] = useState(0);

  return (
    <main className="min-h-screen bg-[#F7F7FA] text-[#17152B]">
      <div className="mx-auto max-w-5xl px-5 pb-16">
        <header className="flex flex-wrap items-center justify-between gap-3 py-5">
          <p className={`${serif.className} text-xl`}>🎁 Christmas Box</p>
          <WalletMultiButton style={{ backgroundColor: "#17152B", borderRadius: 999 }} />
        </header>

        <section className="py-8 text-center">
          <h1 className={`${serif.className} text-4xl leading-tight md:text-5xl`}>A gift worth waiting for</h1>
          <p className="mx-auto mt-4 max-w-xl text-lg leading-relaxed text-[#5F5C73]">
            Tuck some SOL into a box, choose who it’s for and pick the moment it opens.
            Christmas morning, a birthday, or five minutes from now.
          </p>
        </section>

        <div className="grid items-start gap-6 lg:grid-cols-[minmax(0,24rem)_minmax(0,1fr)]">
          <CreateBoxForm onCreated={() => setVersion((v) => v + 1)} />
          <BoxDashboard key={version} />
        </div>

        <footer className="mt-12 border-t border-[#E7E6EF] pt-5 text-center text-sm text-[#5F5C73]">
          <p>Built while learning Solana.</p>
        </footer>
      </div>
    </main>
  );
}