# Security

## Reporting
If you discover a vulnerability in this repository, open a private GitHub security advisory
or contact the maintainers via the repo issues (without pasting secrets).

## Secrets policy
- **Never commit** `.env`, `.env.local`, private keys, wallet JSON, or API tokens.
- Use `.env.example` as the only env template in git.
- `npm run test:oss` fails if high-risk secret shapes appear in tracked / npm-shipped files.
- Live credentials belong only on the operator machine or a secrets manager.

## Ecosystem
Product hub: [https://x402.wtf](https://x402.wtf)
