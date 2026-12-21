# x402-settlement program ID

`declare_id!("5Mi7LFxXL9FasntJNPvxD1KyN2UTbKsPw9CddWyFAmeT")` is a **local/devnet placeholder**.

- It replaced the invalid `X4021111…` string, which is not a Solana public key.
- This repository does **not** deploy the program and does **not** target mainnet.
- After a real `anchor keys sync` / `anchor deploy` on the cluster you control, update:
  - `programs/x402-settlement/src/lib.rs` (`declare_id!`)
  - `Anchor.toml` (`[programs.localnet]` / `[programs.devnet]`)
  - environment variable `X402_SETTLEMENT_PROGRAM_ID`

The JS client reads `X402_SETTLEMENT_PROGRAM_ID` and falls back to this placeholder.
