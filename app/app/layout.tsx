import type {ReactNode} from "react";
import "@fontsource-variable/dm-sans";
import WalletProvider from "./components/wallet-badge";
import Navigation from "./components/navigation";
import "./style.css";

export const metadata={title:"TwoSeats | Stellar Testnet",icons:{icon:"/twoseats.svg"}};

export default function Layout({children}:{children:ReactNode}){
  return <html lang="en"><body>
    <WalletProvider>
      <Navigation/>
      {children}
      <footer><a href="/">TwoSeats</a><span>Stellar Testnet · Test XLM has no cash value.</span><a href="/help">Help & privacy</a></footer>
    </WalletProvider>
  </body></html>;
}
