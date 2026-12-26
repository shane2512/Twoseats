# TwoSeats

Two communities can each fund one seat at a shared mentor clinic with test XLM. Each club nominates its own learner. Both learners must accept, and the provider must confirm before the ledger cutoff to receive the two contributions. From the cutoff onward, each funded club can independently reclaim its share if the booking remains unsettled.

TwoSeats verifies booking authorization and transfers. Attendance, learner eligibility and mentoring quality are outside its verification. Use Stellar Testnet only. Keep contact and meeting details private.

## Local contract verification on Windows

Install Git, Node 26.12.1 with npm 11.11.0, Rust 1.99.1 with the wasm32v1-none target, and [Stellar CLI 30.1.0](https://github.com/stellar/stellar-cli/releases/tag/v30.1.0). The commands below assume the verified CLI executable is at .tools/stellar.exe. On this workspace the working host toolchain is Windows GNU.

```powershell
$env:RUSTUP_TOOLCHAIN = '1.99.1-x86_64-pc-windows-gnu'
$env:CARGO_HOME = "$PWD\.tools\cargo"
cargo test --lib --locked --manifest-path contract/Cargo.toml -j 3
.\.tools\stellar.exe contract build --manifest-path contract/Cargo.toml --locked
Get-FileHash contract/target/wasm32v1-none/release/twoseats.wasm -Algorithm SHA256
npm.cmd --prefix app ci
```

The native Testnet XLM contract is `CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC`. The local tests use the Soroban host and its built-in native asset contract. See [BUILD_REPORT.md](BUILD_REPORT.md) for current evidence, commit history and release gates.

## Live evidence

TwoSeats deployment, real wallet signatures, public HTTPS and separate-device verification are **NOT VERIFIED**. There is no confirmed TwoSeats contract address, public app URL or actual transaction receipt to share yet.

The typed client can be checked with `app/node_modules/.bin/tsc.cmd --project app/tsconfig.json`. The source binding comes from the compiled contract interface. Live CLI proof uses disposable Testnet accounts in the operating system credential store. Human wallet signatures use Varial on Testnet.
