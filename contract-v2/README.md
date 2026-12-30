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
```

The test binary runs the compiled Wasm as well as native host tests. The v1 contract remains in the separate contract directory.
