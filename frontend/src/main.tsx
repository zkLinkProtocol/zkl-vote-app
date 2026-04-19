import { StrictMode } from "react";
import { createRoot } from "react-dom/client";
import { WagmiProvider } from "wagmi";
import { QueryClient, QueryClientProvider } from "@tanstack/react-query";
import { BrowserRouter } from "react-router-dom";
import { ConnectKitProvider } from "connectkit";
import { wagmiConfig } from "./wagmi";
import App from "./App";
import "./index.css";

const queryClient = new QueryClient();

createRoot(document.getElementById("root")!).render(
  <StrictMode>
    <WagmiProvider config={wagmiConfig}>
      <QueryClientProvider client={queryClient}>
        <ConnectKitProvider
          theme="midnight"
          mode="dark"
          customTheme={{
            "--ck-accent-color": "#7379E5",
            "--ck-accent-text-color": "#ffffff",
            "--ck-font-family": "Roboto, system-ui, sans-serif",
            "--ck-body-background": "#141826",
            "--ck-body-background-secondary": "#1c2136",
            "--ck-body-color": "#e6e8eb",
            "--ck-border-radius": "10px",
            "--ck-primary-button-background": "#1c2136",
            "--ck-primary-button-hover-background": "#252b44",
          }}
          options={{
            hideBalance: true,
            hideQuestionMarkCTA: true,
            enforceSupportedChains: true,
          }}
        >
          <BrowserRouter>
            <App />
          </BrowserRouter>
        </ConnectKitProvider>
      </QueryClientProvider>
    </WagmiProvider>
  </StrictMode>,
);
