use super::*;
use soroban_sdk::{
    IntoVal, TryFromVal,
    testutils::{Address as _, Ledger, MockAuth, MockAuthInvoke},
    xdr,
};
use std::rc::Rc;

const A: i128 = 12_345_678;
const B: i128 = 23_456_789;
const INITIAL: i128 = 100_000_000;
const EXPIRY: u64 = 200;

struct Fixture {
    env: Env,
    escrow: Address,
    asset: Address,
    provider: Address,
    club_a: Address,
    club_b: Address,
    learner_a: Address,
    learner_b: Address,
}

impl Fixture {
    fn new() -> Self {
        let env = Env::default();
        let network_id = env
            .crypto()
            .sha256(&Bytes::from_slice(&env, TESTNET))
            .to_array();
        env.ledger().set_network_id(network_id);
        env.ledger().set_timestamp(100);
        let escrow = env.register(TwoSeats, ());
        let native = env
            .host()
            .invoke_function(xdr::HostFunction::CreateContract(xdr::CreateContractArgs {
                contract_id_preimage: xdr::ContractIdPreimage::Asset(xdr::Asset::Native),
                executable: xdr::ContractExecutable::StellarAsset,
            }))
            .unwrap();
        let asset = Address::try_from_val(&env, &native).unwrap();
        assert_eq!(asset, TwoSeatsClient::new(&env, &escrow).asset());

        let fixture = Self {
            asset,
            escrow,
            provider: Address::generate(&env),
            club_a: Address::generate(&env),
            club_b: Address::generate(&env),
            learner_a: Address::generate(&env),
            learner_b: Address::generate(&env),
            env,
        };
        fixture.fund_ledger_accounts();
        fixture
    }

    fn fund_ledger_accounts(&self) {
        let account_id =
            xdr::AccountId(xdr::PublicKey::PublicKeyTypeEd25519(xdr::Uint256([17; 32])));
        let key = Rc::new(xdr::LedgerKey::Account(xdr::LedgerKeyAccount {
            account_id: account_id.clone(),
        }));
        let entry = Rc::new(xdr::LedgerEntry {
            data: xdr::LedgerEntryData::Account(xdr::AccountEntry {
                account_id: account_id.clone(),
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
        self.env
            .host()
            .add_ledger_entry(&key, &entry, None)
            .unwrap();
        let treasury =
            Address::try_from_val(&self.env, &xdr::ScAddress::Account(account_id)).unwrap();
        self.env.mock_all_auths();
        let token = token::TokenClient::new(&self.env, &self.asset);
        token.transfer(&treasury, &self.club_a, &INITIAL);
        token.transfer(&treasury, &self.club_b, &INITIAL);
    }

    fn client(&self) -> TwoSeatsClient<'_> {
        TwoSeatsClient::new(&self.env, &self.escrow)
    }

    fn create(&self, nonce: u64) -> Id {
        self.client().mock_all_auths().create(
            &self.provider,
            &self.club_a,
            &self.club_b,
            &A,
            &B,
            &BytesN::from_array(&self.env, &[1; 32]),
            &300,
            &EXPIRY,
            &nonce,
        )
    }

    fn fund_both(&self, id: &Id) {
        let client = self.client().mock_all_auths();
        client.fund(id, &self.club_a, &self.learner_a);
        client.fund(id, &self.club_b, &self.learner_b);
    }

    fn assert_balances(&self, a: i128, b: i128, provider: i128, escrow: i128) {
        let token = token::TokenClient::new(&self.env, &self.asset);
        assert_eq!(token.balance(&self.club_a), a);
        assert_eq!(token.balance(&self.club_b), b);
        assert_eq!(token.balance(&self.provider), provider);
        assert_eq!(token.balance(&self.escrow), escrow);
    }
}

#[test]
fn independent_clubs_and_learners_release_exact_native_payout() {
    let f = Fixture::new();
    let id = f.create(1);
    let client = f.client().mock_all_auths();
    assert_eq!(
        client.try_confirm_booking(&id, &f.provider),
        Err(Ok(Error::NotReady))
    );
    client.fund(&id, &f.club_a, &f.learner_a);
    client.accept(&id, &f.learner_a);
    assert_eq!(
        client.try_confirm_booking(&id, &f.provider),
        Err(Ok(Error::NotReady))
    );
    client.fund(&id, &f.club_b, &f.learner_b);
    f.assert_balances(INITIAL - A, INITIAL - B, 0, A + B);
    client.accept(&id, &f.learner_b);
    assert_eq!(client.get(&id).status, Status::Ready);

    let other = f.create(2);
    client.fund(&other, &f.club_a, &f.learner_a);
    client.confirm_booking(&id, &f.provider);
    assert_eq!(client.get(&id).status, Status::Settled);
    assert_eq!(
        client.try_confirm_booking(&id, &f.provider),
        Err(Ok(Error::AlreadySettled))
    );
    f.assert_balances(INITIAL - 2 * A, INITIAL - B, A + B, A);
    f.env.ledger().set_timestamp(EXPIRY);
    assert_eq!(
        client.try_reclaim(&id, &f.club_a),
        Err(Ok(Error::AlreadySettled))
    );
    client.reclaim(&other, &f.club_a);
    f.assert_balances(INITIAL - A, INITIAL - B, A + B, 0);
}

#[test]
fn both_refund_orders_work_at_cutoff() {
    for reverse in [false, true] {
        let f = Fixture::new();
        let id = f.create(1);
        let client = f.client().mock_all_auths();
        f.fund_both(&id);
        client.accept(&id, &f.learner_a);
        client.accept(&id, &f.learner_b);
        assert_eq!(
            client.try_reclaim(&id, &f.club_a),
            Err(Ok(Error::BeforeExpiry))
        );
        f.env.ledger().set_timestamp(EXPIRY);
        assert_eq!(client.get(&id).status, Status::Expired);
        assert_eq!(
            client.try_confirm_booking(&id, &f.provider),
            Err(Ok(Error::Expired))
        );

        let (first, second, remaining) = if reverse {
            (&f.club_b, &f.club_a, A)
        } else {
            (&f.club_a, &f.club_b, B)
        };
        client.reclaim(&id, first);
        let token = token::TokenClient::new(&f.env, &f.asset);
        assert_eq!(token.balance(&f.escrow), remaining);
        assert_eq!(token.balance(first), INITIAL);
        assert_eq!(
            client.try_reclaim(&id, first),
            Err(Ok(Error::AlreadyReclaimed))
        );
        client.reclaim(&id, second);
        f.assert_balances(INITIAL, INITIAL, 0, 0);
    }
}

#[test]
fn funding_requires_the_exact_token_subinvocation() {
    let f = Fixture::new();
    let id = f.create(1);
    let client = f.client();
    f.env.set_auths(&[]);
    assert!(client.try_fund(&id, &f.club_a, &f.learner_a).is_err());

    let mut auth = MockAuth {
        address: &f.club_a,
        invoke: &MockAuthInvoke {
            contract: &f.escrow,
            fn_name: "fund",
            args: (&id, &f.club_a, &f.learner_a).into_val(&f.env),
            sub_invokes: &[],
        },
    };
    assert!(
        client
            .mock_auths(&[auth.clone()])
            .try_fund(&id, &f.club_a, &f.learner_a)
            .is_err()
    );
    f.assert_balances(INITIAL, INITIAL, 0, 0);
    assert_eq!(client.get(&id).booking.a.nominee, None);

    let transfer = MockAuthInvoke {
        contract: &f.asset,
        fn_name: "transfer",
        args: (&f.club_a, &f.escrow, A).into_val(&f.env),
        sub_invokes: &[],
    };
    let wrong_transfer = [MockAuthInvoke {
        args: (&f.club_a, &f.escrow, A - 1).into_val(&f.env),
        ..transfer.clone()
    }];
    let wrong_fund = MockAuthInvoke {
        sub_invokes: &wrong_transfer,
        ..auth.invoke.clone()
    };
    assert!(
        client
            .mock_auths(&[MockAuth {
                address: &f.club_a,
                invoke: &wrong_fund
            }])
            .try_fund(&id, &f.club_a, &f.learner_a)
            .is_err()
    );
    f.assert_balances(INITIAL, INITIAL, 0, 0);
    let invokes = [transfer];
    let fund = MockAuthInvoke {
        sub_invokes: &invokes,
        ..auth.invoke.clone()
    };
    auth.invoke = &fund;
    client
        .mock_auths(&[auth])
        .fund(&id, &f.club_a, &f.learner_a);
    f.assert_balances(INITIAL - A, INITIAL, 0, A);
}

#[test]
fn roles_replays_and_expired_actions_are_rejected() {
    let f = Fixture::new();
    let id = f.create(1);
    let client = f.client().mock_all_auths();
    assert_eq!(
        client.try_fund(&id, &f.provider, &f.learner_a),
        Err(Ok(Error::WrongRole))
    );
    assert_eq!(
        client.try_fund(&id, &f.club_a, &f.club_b),
        Err(Ok(Error::InvalidRoles))
    );
    assert_eq!(
        client.try_accept(&id, &f.learner_a),
        Err(Ok(Error::WrongRole))
    );
    assert_eq!(
        client.try_confirm_booking(&id, &f.club_a),
        Err(Ok(Error::WrongRole))
    );
    client.fund(&id, &f.club_a, &f.learner_a);
    assert_eq!(
        client.try_fund(&id, &f.club_a, &f.learner_b),
        Err(Ok(Error::AlreadyFunded))
    );
    assert_eq!(
        client.try_fund(&id, &f.club_b, &f.learner_a),
        Err(Ok(Error::InvalidRoles))
    );
    client.accept(&id, &f.learner_a);
    assert_eq!(
        client.try_accept(&id, &f.learner_a),
        Err(Ok(Error::AlreadyAccepted))
    );
    f.env.ledger().set_timestamp(EXPIRY);
    assert_eq!(
        client.try_accept(&id, &f.learner_a),
        Err(Ok(Error::Expired))
    );
    assert_eq!(
        client.try_fund(&id, &f.club_b, &f.learner_b),
        Err(Ok(Error::Expired))
    );
    assert_eq!(
        client.try_reclaim(&id, &f.club_b),
        Err(Ok(Error::NotFunded))
    );
    assert_eq!(
        client.try_reclaim(&id, &f.learner_a),
        Err(Ok(Error::WrongRole))
    );
    client.reclaim(&id, &f.club_a);
    f.assert_balances(INITIAL, INITIAL, 0, 0);
}

#[test]
fn validates_creation_and_restores_state_after_failed_native_transfer() {
    let f = Fixture::new();
    let client = f.client().mock_all_auths();
    let try_create = |a, b, start, expiry, nonce| {
        client.try_create(
            &f.provider,
            &f.club_a,
            &f.club_b,
            &a,
            &b,
            &BytesN::from_array(&f.env, &[1; 32]),
            &start,
            &expiry,
            &nonce,
        )
    };
    for (a, b) in [(0, B), (-1, B), (i128::MAX, B), (i128::from(i64::MAX), 1)] {
        assert_eq!(
            try_create(a, b, 300, EXPIRY, 1),
            Err(Ok(Error::InvalidAmount))
        );
    }
    assert_eq!(
        try_create(A, B, EXPIRY, EXPIRY, 1),
        Err(Ok(Error::InvalidDates))
    );
    assert_eq!(try_create(A, B, 300, 100, 1), Err(Ok(Error::InvalidDates)));
    assert_eq!(
        try_create(A, B, 300, EXPIRY, 0),
        Err(Ok(Error::InvalidNonce))
    );
    let id = try_create(INITIAL + 1, B, 300, EXPIRY, 1).unwrap().unwrap();
    assert_eq!(
        try_create(A, B, 300, EXPIRY, 1),
        Err(Ok(Error::AlreadyExists))
    );
    assert!(client.try_fund(&id, &f.club_a, &f.learner_a).is_err());
    assert_eq!(client.get(&id).booking.a.nominee, None);
    f.assert_balances(INITIAL, INITIAL, 0, 0);
}

#[test]
#[should_panic]
fn refuses_to_deploy_on_another_network() {
    let env = Env::default();
    env.ledger().set_network_id([0; 32]);
    env.register(TwoSeats, ());
}

#[test]
fn creation_extends_persistent_booking_and_instance_ttl() {
    use soroban_sdk::testutils::storage::{Instance as _, Persistent as _};

    let f = Fixture::new();
    let id = f.create(1);
    f.env.as_contract(&f.escrow, || {
        let storage = f.env.storage();
        assert_eq!(storage.persistent().get_ttl(&id), storage.max_ttl());
        assert_eq!(storage.instance().get_ttl(), storage.max_ttl());
    });
}
