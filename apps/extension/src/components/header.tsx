import { useDisconnectWallet } from "@/hooks/use-disconnect-wallet";
import { useWalletStore } from "@/stores/wallet.store";
import { Button } from "@/components/ui/button";
import { SolanaMark } from "@/components/network-badge";

function Header() {
  const address = useWalletStore((state) => state.address);
  const { mutate: disconnect } = useDisconnectWallet();

  const handleDisconnect = () => {
    disconnect();
  };

  const formattedAddress = address
    ? `${address.substring(0, 4)}...${address.substring(address.length - 4)}`
    : "";

  return (
    <div className="flex h-[52px] items-center justify-between border-b border-[#0E140E]/80 p-6">
      <div className="flex h-[22px] items-center overflow-hidden rounded-[15px] border border-[#2F4439] bg-[#FFED9B]">
        <span className="flex h-full items-center gap-1.5 border-r border-[#2F4439] bg-[#0E140E] px-2 font-mono text-[11px] font-bold tracking-[-0.06em] text-[#FFED9B]">
          <SolanaMark />
          SOLANA
        </span>
        <p className="px-2 text-xs text-[#0E140E]/80">{formattedAddress}</p>
      </div>
      <Button
        size="sm"
        className="h-[25px] rounded-full bg-red-900 text-white/95 hover:bg-red-800"
        onClick={handleDisconnect}
      >
        Disconnect
      </Button>
    </div>
  );
}

export default Header;
