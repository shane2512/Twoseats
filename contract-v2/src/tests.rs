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
        Self::make(std::env::var_os("TWOSEATS_TEST_COMPILED").is_some())
    }
    fn make(wasm: bool) -> Self {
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
        let contract = if wasm {
            let path = std::env::var("TWOSEATS_V2_WASM").expect("Set TWOSEATS_V2_WASM");
            let code = std::fs::read(path).expect("Read Wasm");
            env.register(code.as_slice(), ())
        } else {
            env.register(TwoSeatsV2, ())
        };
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

#[test]
fn signatures_must_authorize_named_roles_and_exact_deposit() {
    use soroban_sdk::{
        IntoVal,
        testutils::{MockAuth, MockAuthInvoke},
    };
    let f = Fixture::new();
    let c = f.client();
    f.onboard();
    f.env.set_auths(&[]);
    assert!(c.try_fund_event(&f.event, &20_000_000).is_err());
    let amount = 20_000_000_i128;
    let root = MockAuthInvoke {
        contract: &f.contract,
        fn_name: "fund_event",
        args: (&f.event, amount).into_val(&f.env),
        sub_invokes: &[],
    };
    let auth = MockAuth {
        address: &f.organizer,
        invoke: &root,
    };
    assert!(
        c.mock_auths(&[auth])
            .try_fund_event(&f.event, &amount)
            .is_err()
    );
    assert_eq!(c.read_event(&f.event).funded, 0);
    let transfer = MockAuthInvoke {
        contract: &f.asset,
        fn_name: "transfer",
        args: (&f.organizer, &f.contract, amount).into_val(&f.env),
        sub_invokes: &[],
    };
    let wrong_calls = [MockAuthInvoke {
        args: (&f.organizer, &f.contract, amount - 1).into_val(&f.env),
        ..transfer.clone()
    }];
    let wrong_root = MockAuthInvoke {
        sub_invokes: &wrong_calls,
        ..root.clone()
    };
    assert!(
        c.mock_auths(&[MockAuth {
            address: &f.organizer,
            invoke: &wrong_root
        }])
        .try_fund_event(&f.event, &amount)
        .is_err()
    );
    assert_eq!(c.read_event(&f.event).funded, 0);
    let calls = [transfer];
    let root = MockAuthInvoke {
        sub_invokes: &calls,
        ..root
    };
    c.mock_auths(&[MockAuth {
        address: &f.organizer,
        invoke: &root,
    }])
    .fund_event(&f.event, &amount);
    f.env.mock_all_auths();
    let id = c.propose_pair(&f.event, &f.alice, &f.bob, &1, &180);
    f.env.set_auths(&[]);
    assert!(c.try_accept_pair(&f.event, &id).is_err());
    assert_eq!(c.read_event(&f.event).reserved, 0);
    f.env.mock_all_auths();
    c.accept_pair(&f.event, &id);
    f.env.set_auths(&[]);
    assert!(c.try_redeem(&f.event, &id).is_err());
    assert_eq!(c.read_event(&f.event).reserved, 10_000_000);
    f.env.ledger().set_timestamp(200);
    assert!(c.try_reclaim(&f.event).is_err());
    assert_eq!(c.read_event(&f.event).reserved, 10_000_000);
}

#[test]
fn stale_and_competing_pairs_cannot_claim_twice() {
    let f = Fixture::new();
    let c = f.client();
    f.onboard();
    c.fund_event(&f.event, &30_000_000);
    let first = c.propose_pair(&f.event, &f.alice, &f.bob, &1, &180);
    assert_eq!(
        c.try_propose_pair(&f.event, &f.alice, &f.bob, &2, &180),
        Err(Ok(Error::Exists))
    );
    let second = c.propose_pair(&f.event, &f.bob, &f.alice, &3, &180);
    c.accept_pair(&f.event, &first);
    assert_eq!(c.try_accept_pair(&f.event, &second), Err(Ok(Error::Used)));
    assert_eq!(c.read_event(&f.event).reserved, 10_000_000);
}

#[test]
fn validates_bounds_and_network() {
    let f = Fixture::new();
    let c = f.client();
    let terms = BytesN::from_array(&f.env, &[1; 32]);
    assert_eq!(
        c.try_create_event(&f.organizer, &f.vendor, &0, &100, &200, &terms, &2),
        Err(Ok(Error::Invalid))
    );
    assert_eq!(
        c.try_create_event(
            &f.organizer,
            &f.vendor,
            &(i128::from(i64::MAX) + 1),
            &100,
            &200,
            &terms,
            &2
        ),
        Err(Ok(Error::Invalid))
    );
    assert_eq!(
        c.try_create_event(&f.organizer, &f.organizer, &10, &100, &200, &terms, &2),
        Err(Ok(Error::Invalid))
    );
    assert_eq!(
        c.try_create_event(&f.organizer, &f.vendor, &10, &200, &200, &terms, &2),
        Err(Ok(Error::Invalid))
    );
    assert_eq!(
        c.try_create_event(&f.organizer, &f.vendor, &10, &100, &200, &terms, &0),
        Err(Ok(Error::Invalid))
    );
}

#[test]
#[should_panic]
fn cannot_deploy_on_wrong_network() {
    let env = Env::default();
    env.ledger().set_network_id([0; 32]);
    env.register(TwoSeatsV2, ());
}

#[test]
fn event_and_membership_ttl_are_extended() {
    use soroban_sdk::testutils::storage::{Instance as _, Persistent as _};
    let f = Fixture::new();
    f.onboard();
    f.env.as_contract(&f.contract, || {
        let store = f.env.storage();
        assert_eq!(
            store.persistent().get_ttl(&Key::Event(f.event.clone())),
            store.max_ttl()
        );
        assert_eq!(
            store
                .persistent()
                .get_ttl(&Key::Member(f.event.clone(), f.alice.clone())),
            store.max_ttl()
        );
        assert_eq!(store.instance().get_ttl(), store.max_ttl());
    });
}

#[test]
fn unapproved_members_and_inactive_events_cannot_pair() {
    let f = Fixture::new();
    let c = f.client();
    let meta = BytesN::from_array(&f.env, &[2; 32]);
    let a = c.register_community(&f.event, &f.admin_a, &meta);
    let b = c.register_community(&f.event, &f.admin_b, &meta);
    c.approve_community(&f.event, &a);
    c.approve_community(&f.event, &b);
    c.request_join(&f.event, &a, &f.alice);
    c.request_join(&f.event, &b, &f.bob);
    c.approve_member(&f.event, &a, &f.alice);
    assert_eq!(
        c.try_propose_pair(&f.event, &f.alice, &f.bob, &1, &180),
        Err(Ok(Error::Invalid))
    );
    c.approve_member(&f.event, &b, &f.bob);
    f.env.ledger().set_timestamp(200);
    assert_eq!(
        c.try_propose_pair(&f.event, &f.alice, &f.bob, &1, &200),
        Err(Ok(Error::Expired))
    );
    assert_eq!(c.try_fund_event(&f.event, &1), Err(Ok(Error::Expired)));
}

#[test]
fn wrong_vendor_signature_cannot_redeem() {
    use soroban_sdk::{
        IntoVal,
        testutils::{MockAuth, MockAuthInvoke},
    };
    let f = Fixture::new();
    let c = f.client();
    f.onboard();
    c.fund_event(&f.event, &10_000_000);
    let id = c.propose_pair(&f.event, &f.alice, &f.bob, &1, &180);
    c.accept_pair(&f.event, &id);
    let invoke = MockAuthInvoke {
        contract: &f.contract,
        fn_name: "redeem",
        args: (&f.event, &id).into_val(&f.env),
        sub_invokes: &[],
    };
    f.env.set_auths(&[]);
    assert!(
        c.mock_auths(&[MockAuth {
            address: &f.admin_a,
            invoke: &invoke
        }])
        .try_redeem(&f.event, &id)
        .is_err()
    );
    assert_eq!(c.read_event(&f.event).reserved, 10_000_000);
    assert!(!c.read_pair(&f.event, &id).redeemed);
}

#[test]
fn compiled_wasm_funds_accepts_redeems_and_refunds() {
    let f = Fixture::make(true);
    let c = f.client();
    f.onboard();
    c.fund_event(&f.event, &30_000_000);
    let id = c.propose_pair(&f.event, &f.alice, &f.bob, &1, &180);
    assert_eq!(c.read_event(&f.event).reserved, 0);
    assert!(c.try_redeem(&f.event, &id).is_err());
    c.accept_pair(&f.event, &id);
    assert_eq!(c.read_event(&f.event).reserved, 10_000_000);
    c.redeem(&f.event, &id);
    assert_eq!(
        token::Client::new(&f.env, &f.asset).balance(&f.vendor),
        10_000_000
    );
    assert!(c.try_redeem(&f.event, &id).is_err());
    f.env.ledger().set_timestamp(200);
    c.reclaim(&f.event);
    let event = c.read_event(&f.event);
    assert_eq!(
        (event.funded, event.paid, event.refunded, event.reserved),
        (30_000_000, 10_000_000, 20_000_000, 0)
    );
    assert_eq!(token::Client::new(&f.env, &f.asset).balance(&f.contract), 0);
}

#[test]
fn checked_sum_and_proposal_cutoff_are_enforced() {
    assert_eq!(sum(i128::from(i64::MAX), 1), Err(Error::Overflow));
    assert_eq!(sum(i128::MAX, 1), Err(Error::Overflow));
    let f = Fixture::new();
    let c = f.client();
    f.onboard();
    c.fund_event(&f.event, &10_000_000);
    assert_eq!(
        c.try_fund_event(&f.event, &i128::from(i64::MAX)),
        Err(Ok(Error::Overflow))
    );
    let id = c.propose_pair(&f.event, &f.alice, &f.bob, &1, &150);
    f.env.ledger().set_timestamp(150);
    assert_eq!(c.try_accept_pair(&f.event, &id), Err(Ok(Error::State)));
    assert_eq!(c.read_event(&f.event).available, 10_000_000);
}

#[test]
fn unauthorized_accept_and_reclaim_leave_consent_and_escrow_intact() {
    use soroban_sdk::testutils::{MockAuth, MockAuthInvoke};
    let f = Fixture::new();
    let c = f.client();
    f.onboard();
    c.fund_event(&f.event, &20_000_000);
    let id = c.propose_pair(&f.event, &f.alice, &f.bob, &1, &180);
    let accept = MockAuthInvoke {
        contract: &f.contract,
        fn_name: "accept_pair",
        args: (&f.event, &id).into_val(&f.env),
        sub_invokes: &[],
    };
    f.env.set_auths(&[]);
    assert!(
        c.mock_auths(&[MockAuth {
            address: &f.alice,
            invoke: &accept,
        }])
        .try_accept_pair(&f.event, &id)
        .is_err()
    );
    assert!(!c.read_member(&f.event, &f.bob).used);
    assert!(!c.read_member(&f.event, &f.alice).used);
    assert_eq!(c.read_event(&f.event).reserved, 0);
    c.mock_auths(&[MockAuth {
        address: &f.bob,
        invoke: &accept,
    }])
    .accept_pair(&f.event, &id);
    f.env.ledger().set_timestamp(200);
    let refund = MockAuthInvoke {
        contract: &f.contract,
        fn_name: "reclaim",
        args: (&f.event,).into_val(&f.env),
        sub_invokes: &[],
    };
    assert!(
        c.mock_auths(&[MockAuth {
            address: &f.vendor,
            invoke: &refund,
        }])
        .try_reclaim(&f.event)
        .is_err()
    );
    let e = c.read_event(&f.event);
    assert_eq!(
        (e.available, e.reserved, e.refunded),
        (10_000_000, 10_000_000, 0)
    );
    assert!(!e.closed);
    c.mock_auths(&[MockAuth {
        address: &f.organizer,
        invoke: &refund,
    }])
    .reclaim(&f.event);
    assert_eq!(c.read_event(&f.event).refunded, 20_000_000);
}

#[test]
fn failed_refund_preserves_reservations_and_unsolicited_xlm_is_not_funding() {
    let f = Fixture::new();
    let c = f.client();
    f.onboard();
    let xlm = token::Client::new(&f.env, &f.asset);
    c.fund_event(&f.event, &20_000_000);
    let pair = c.propose_pair(&f.event, &f.alice, &f.bob, &1, &180);
    c.accept_pair(&f.event, &pair);
    f.env.ledger().set_timestamp(200);
    // Isolated host fixture: force a transfer failure by removing one stroop.
    xlm.transfer(&f.contract, &f.organizer, &1);
    assert!(c.try_reclaim(&f.event).is_err());
    let e = c.read_event(&f.event);
    assert!(!e.closed);
    assert_eq!(
        (e.available, e.reserved, e.refunded),
        (10_000_000, 10_000_000, 0)
    );
    xlm.transfer(&f.organizer, &f.contract, &2);
    c.reclaim(&f.event);
    let closed = c.read_event(&f.event);
    assert_eq!(closed.funded, closed.paid + closed.refunded);
    assert_eq!(closed.refunded, 20_000_000);
    assert_eq!(xlm.balance(&f.contract), 1);
    assert_eq!(c.try_reclaim(&f.event), Err(Ok(Error::State)));
}

#[test]
fn failed_vendor_transfer_rolls_back_redemption() {
    let f = Fixture::new();
    let c = f.client();
    f.onboard();
    c.fund_event(&f.event, &10_000_000);
    let id = c.propose_pair(&f.event, &f.alice, &f.bob, &1, &180);
    c.accept_pair(&f.event, &id);
    token::Client::new(&f.env, &f.asset).transfer(&f.contract, &f.organizer, &10_000_000);
    assert!(c.try_redeem(&f.event, &id).is_err());
    let event = c.read_event(&f.event);
    assert_eq!((event.reserved, event.paid), (10_000_000, 0));
    assert!(!c.read_pair(&f.event, &id).redeemed);
}

#[test]
fn wrong_signer_cannot_approve_community() {
    use soroban_sdk::{
        IntoVal,
        testutils::{MockAuth, MockAuthInvoke},
    };
    let f = Fixture::new();
    let c = f.client();
    let meta = BytesN::from_array(&f.env, &[2; 32]);
    let community = c.register_community(&f.event, &f.admin_a, &meta);
    let approve = MockAuthInvoke {
        contract: &f.contract,
        fn_name: "approve_community",
        args: (&f.event, &community).into_val(&f.env),
        sub_invokes: &[],
    };
    f.env.set_auths(&[]);
    assert!(
        c.mock_auths(&[MockAuth {
            address: &f.admin_a,
            invoke: &approve
        }])
        .try_approve_community(&f.event, &community)
        .is_err()
    );
    assert!(!c.read_community(&f.event, &community).approved);
}
