import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

// https://vite.dev/config/
export default defineConfig({
  plugins: [react()],
  resolve: {
    // Prevent duplicate copies of these libraries from being bundled. When
    // pnpm has multiple versions hoisted, ConnectKit may end up reading a
    // different wagmi context than the one our <WagmiProvider> publishes.
    dedupe: ["wagmi", "viem", "@tanstack/react-query", "react", "react-dom"],
  },
  optimizeDeps: {
    // Force re-prebundling after we changed wallet libraries, to drop any
    // cached references to the previous wagmi 3.x / RainbowKit chunks.
    force: true,
  },
});
