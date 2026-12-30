import type { ReactNode } from "react";
import Link from "next/link";
import WalletBadge from "./components/wallet-badge";
import "./style.css";

export default function Layout({ children }: { children: ReactNode }) {
  return <html lang="en"><body>
    <header><Link className="brand" href="/">TwoSeats</Link><nav aria-label="Main navigation"><Link href="/events">Find an event</Link><Link href="/help">Help</Link></nav><span className="network">Stellar Testnet</span><WalletBadge /></header>
    {children}
    <footer>Testnet XLM has no real cash value. Connections are always voluntary.</footer>
  </body></html>;
}
