use crate::TwoSeatsV2Client;
use soroban_sdk::{
    Address, Bytes, BytesN, Env,
    testutils::{Address as _, Ledger},
};

#[test]
fn compiled_wasm_enforces_event_creation_and_network() {
    let path =
        std::env::var("TWOSEATS_V2_WASM").expect("Set TWOSEATS_V2_WASM to the compiled contract");
    let wasm = std::fs::read(path).expect("Read compiled Wasm");
    let env = Env::default();
    env.ledger().set_network_id(
        env.crypto()
            .sha256(&Bytes::from_slice(
                &env,
                b"Test SDF Network ; September 2015",
            ))
            .to_array(),
    );
    env.ledger().set_timestamp(100);
    env.mock_all_auths();
    let contract = env.register(wasm.as_slice(), ());
    let client = TwoSeatsV2Client::new(&env, &contract);
    let organizer = Address::generate(&env);
    let vendor = Address::generate(&env);
    let terms = BytesN::from_array(&env, &[1; 32]);
    let id = client.create_event(&organizer, &vendor, &10_000_000, &100, &200, &terms, &1);
    let event = client.read_event(&id);
    assert_eq!(event.organizer, organizer);
    assert_eq!(event.vendor, vendor);
    assert_eq!(event.price, 10_000_000);
    assert_eq!(event.available, 0);
}
