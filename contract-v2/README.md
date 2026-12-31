# v2 contract verification

From the repository root, in PowerShell:

```powershell
$env:RUSTUP_TOOLCHAIN = '1.99.1-x86_64-pc-windows-gnu'
$env:CARGO_HOME = "$PWD\.tools\cargo"
$env:CARGO_TARGET_DIR = "$PWD\.tools\v2-wasm-target"
.\.tools\stellar.exe contract build --manifest-path contract-v2/Cargo.toml --locked
$env:TWOSEATS_V2_WASM = "$PWD\.tools\v2-wasm-target\wasm32v1-none\release\twoseats_v2.wasm"
$env:CARGO_TARGET_DIR = "$PWD\contract\target"
cargo test --lib --locked --manifest-path contract-v2/Cargo.toml -j 3
$env:TWOSEATS_TEST_COMPILED = '1'
cargo test --lib --locked --manifest-path contract-v2/Cargo.toml -j 3
Remove-Item Env:TWOSEATS_TEST_COMPILED
```

The first pass uses native fixtures plus two compiled contract tests. The second runs every shared fixture against the built Wasm, including wrong signers, transaction rollback, competing pairs, TTL and reclaim. The wrong-network constructor panic test uses native registration in both passes. Host fixtures simulate ledger time and authorization and count only as isolated tests. The v1 contract remains in the separate contract directory.
