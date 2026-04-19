import { ConnectKitButton } from "connectkit";

function truncate(addr: string) {
  return addr.slice(0, 6) + "…" + addr.slice(-4);
}

export function WalletButton() {
  return (
    <ConnectKitButton.Custom>
      {({ isConnected, show, truncatedAddress, address, ensName, chain }) => (
        <button className={`btn btn-sm ${isConnected ? "" : "btn-primary"}`} onClick={show}>
          {isConnected && address ? (
            <span>
              {chain?.unsupported && (
                <span style={{ color: "var(--amber)", marginRight: 8 }}>⚠︎</span>
              )}
              <span className="mono">
                {ensName ?? truncatedAddress ?? truncate(address)}
              </span>
            </span>
          ) : (
            "Connect wallet"
          )}
        </button>
      )}
    </ConnectKitButton.Custom>
  );
}
