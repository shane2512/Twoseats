use super::*;
use soroban_sdk::{
    TryFromVal,
    testutils::{Address as _, Ledger},
    xdr,
};
use std::rc::Rc;

struct Fixture {
    env: Env,
    contract: Address,
    asset: Address,
    organizer: Address,
    vendor: Address,
    admin_a: Address,
    admin_b: Address,
    alice: Address,
    bob: Address,
    event: Id,
}
impl Fixture {
    fn new() -> Self {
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
        let contract = env.register(TwoSeatsV2, ());
        let native = env
            .host()
            .invoke_function(xdr::HostFunction::CreateContract(xdr::CreateContractArgs {
                contract_id_preimage: xdr::ContractIdPreimage::Asset(xdr::Asset::Native),
                executable: xdr::ContractExecutable::StellarAsset,
            }))
            .unwrap();
        let asset = Address::try_from_val(&env, &native).unwrap();
        let organizer = Address::generate(&env);
        let vendor = Address::generate(&env);
        let admin_a = Address::generate(&env);
        let admin_b = Address::generate(&env);
        let alice = Address::generate(&env);
        let bob = Address::generate(&env);
        let account = xdr::AccountId(xdr::PublicKey::PublicKeyTypeEd25519(xdr::Uint256([17; 32])));
        let key = Rc::new(xdr::LedgerKey::Account(xdr::LedgerKeyAccount {
            account_id: account.clone(),
        }));
        let entry = Rc::new(xdr::LedgerEntry {
            data: xdr::LedgerEntryData::Account(xdr::AccountEntry {
                account_id: account.clone(),
                balance: 1_000_000_000,
                flags: 0,
                home_domain: Default::default(),
                inflation_dest: None,
                num_sub_entries: 0,
                seq_num: xdr::SequenceNumber(0),
                thresholds: xdr::Thresholds([1; 4]),
                signers: Default::default(),
                ext: xdr::AccountEntryExt::V0,
            }),
            last_modified_ledger_seq: 0,
            ext: xdr::LedgerEntryExt::V0,
        });
        env.host().add_ledger_entry(&key, &entry, None).unwrap();
        env.mock_all_auths();
        let treasury = Address::try_from_val(&env, &xdr::ScAddress::Account(account)).unwrap();
        token::Client::new(&env, &asset).transfer(&treasury, &organizer, &100_000_000);
        let event = TwoSeatsV2Client::new(&env, &contract).create_event(
            &organizer,
            &vendor,
            &10_000_000,
            &100,
            &200,
            &BytesN::from_array(&env, &[1; 32]),
            &1,
        );
        Self {
            env,
            contract,
            asset,
            organizer,
            vendor,
            admin_a,
            admin_b,
            alice,
            bob,
            event,
        }
    }
    fn client(&self) -> TwoSeatsV2Client<'_> {
        TwoSeatsV2Client::new(&self.env, &self.contract)
    }
    fn onboard(&self) {
        let c = self.client();
        let meta = BytesN::from_array(&self.env, &[2; 32]);
        let a = c.register_community(&self.event, &self.admin_a, &meta);
        let b = c.register_community(&self.event, &self.admin_b, &meta);
        c.approve_community(&self.event, &a);
        c.approve_community(&self.event, &b);
        c.request_join(&self.event, &a, &self.alice);
        c.request_join(&self.event, &b, &self.bob);
        c.approve_member(&self.event, &a, &self.alice);
        c.approve_member(&self.event, &b, &self.bob);
    }
}

#[test]
fn acceptance_reserves_and_vendor_redeems_exactly_once() {
    let f = Fixture::new();
    let c = f.client();
    f.onboard();
    c.fund_event(&f.event, &30_000_000);
    let id = c.propose_pair(&f.event, &f.alice, &f.bob, &1, &180);
    assert_eq!(c.read_event(&f.event).reserved, 0);
    assert_eq!(c.try_redeem(&f.event, &id), Err(Ok(Error::State)));
    c.accept_pair(&f.event, &id);
    assert_eq!(c.read_event(&f.event).reserved, 10_000_000);
    c.redeem(&f.event, &id);
    assert_eq!(
        token::Client::new(&f.env, &f.asset).balance(&f.vendor),
        10_000_000
    );
    let event = c.read_event(&f.event);
    assert_eq!(
        (event.available, event.reserved, event.paid),
        (20_000_000, 0, 10_000_000)
    );
    assert_eq!(c.try_redeem(&f.event, &id), Err(Ok(Error::State)));
    assert_eq!(
        c.try_propose_pair(&f.event, &f.alice, &f.bob, &2, &180),
        Err(Ok(Error::Used))
    );
    f.env.ledger().set_timestamp(200);
    c.reclaim(&f.event);
    let event = c.read_event(&f.event);
    assert_eq!(
        (event.funded, event.paid, event.refunded),
        (30_000_000, 10_000_000, 20_000_000)
    );
    assert_eq!(token::Client::new(&f.env, &f.asset).balance(&f.contract), 0);
}

#[test]
fn expired_reserved_voucher_refunds_without_iteration() {
    let f = Fixture::new();
    let c = f.client();
    f.onboard();
    c.fund_event(&f.event, &20_000_000);
    let id = c.propose_pair(&f.event, &f.alice, &f.bob, &1, &180);
    c.accept_pair(&f.event, &id);
    assert_eq!(c.try_reclaim(&f.event), Err(Ok(Error::NotOpen)));
    f.env.ledger().set_timestamp(200);
    assert_eq!(c.try_redeem(&f.event, &id), Err(Ok(Error::Expired)));
    c.reclaim(&f.event);
    assert_eq!(c.read_event(&f.event).refunded, 20_000_000);
    assert_eq!(
        token::Client::new(&f.env, &f.asset).balance(&f.organizer),
        100_000_000
    );
    assert_eq!(c.try_reclaim(&f.event), Err(Ok(Error::State)));
}

#[test]
fn pending_pair_does_not_reserve_and_can_be_cancelled() {
    let f = Fixture::new();
    let c = f.client();
    f.onboard();
    let id = c.propose_pair(&f.event, &f.alice, &f.bob, &1, &180);
    assert_eq!(
        c.try_accept_pair(&f.event, &id),
        Err(Ok(Error::Insufficient))
    );
    c.cancel_pair(&f.event, &id);
    assert_eq!(c.try_accept_pair(&f.event, &id), Err(Ok(Error::State)));
    let second = c.propose_pair(&f.event, &f.alice, &f.bob, &2, &180);
    c.decline_pair(&f.event, &second);
    assert_eq!(c.try_accept_pair(&f.event, &second), Err(Ok(Error::State)));
}

#[test]
fn membership_and_community_restrictions_are_enforced() {
    let f = Fixture::new();
    let c = f.client();
    let meta = BytesN::from_array(&f.env, &[2; 32]);
    let a = c.register_community(&f.event, &f.admin_a, &meta);
    let b = c.register_community(&f.event, &f.admin_b, &meta);
    assert_eq!(
        c.try_register_community(&f.event, &f.admin_a, &meta),
        Err(Ok(Error::Exists))
    );
    assert_eq!(
        c.try_request_join(&f.event, &a, &f.alice),
        Err(Ok(Error::Invalid))
    );
    c.approve_community(&f.event, &a);
    c.approve_community(&f.event, &b);
    assert_eq!(
        c.try_request_join(&f.event, &a, &f.admin_b),
        Err(Ok(Error::Invalid))
    );
    c.request_join(&f.event, &a, &f.alice);
    assert_eq!(
        c.try_request_join(&f.event, &b, &f.alice),
        Err(Ok(Error::Exists))
    );
    c.reject_member(&f.event, &a, &f.alice);
    c.request_join(&f.event, &a, &f.alice);
    c.approve_member(&f.event, &a, &f.alice);
    assert_eq!(
        c.try_reject_member(&f.event, &a, &f.alice),
        Err(Ok(Error::State))
    );
    c.request_join(&f.event, &a, &f.bob);
    c.approve_member(&f.event, &a, &f.bob);
    assert_eq!(
        c.try_propose_pair(&f.event, &f.alice, &f.bob, &1, &180),
        Err(Ok(Error::Invalid))
    );
}

#[test]
fn failed_transfer_and_event_isolation_preserve_liabilities() {
    let f = Fixture::new();
    let c = f.client();
    assert!(c.try_fund_event(&f.event, &110_000_000).is_err());
    assert_eq!(c.read_event(&f.event).funded, 0);
    c.fund_event(&f.event, &20_000_000);
    let second = c.create_event(
        &f.organizer,
        &f.vendor,
        &10_000_000,
        &100,
        &200,
        &BytesN::from_array(&f.env, &[3; 32]),
        &2,
    );
    c.fund_event(&second, &30_000_000);
    f.env.ledger().set_timestamp(200);
    c.reclaim(&f.event);
    assert_eq!(
        token::Client::new(&f.env, &f.asset).balance(&f.contract),
        30_000_000
    );
    assert_eq!(c.read_event(&second).available, 30_000_000);
    c.reclaim(&second);
    assert_eq!(token::Client::new(&f.env, &f.asset).balance(&f.contract), 0);
}
