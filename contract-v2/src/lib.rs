#![no_std]

use soroban_sdk::{
    Address, Bytes, BytesN, Env, IntoVal, Val, contract, contracterror, contractimpl, contracttype,
    token, xdr::ToXdr,
};

type Id = BytesN<32>;
const XLM: &str = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    Network = 1,
    Invalid = 2,
    Missing = 3,
    Exists = 4,
    Unauthorized = 5,
    Expired = 6,
    NotOpen = 7,
    Insufficient = 8,
    Used = 9,
    State = 10,
    Overflow = 11,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Event {
    pub organizer: Address,
    pub vendor: Address,
    pub price: i128,
    pub opens_at: u64,
    pub expires_at: u64,
    pub terms: Id,
    pub funded: i128,
    pub available: i128,
    pub reserved: i128,
    pub paid: i128,
    pub refunded: i128,
    pub closed: bool,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Community {
    pub admin: Address,
    pub metadata: Id,
    pub approved: bool,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Member {
    pub community: Id,
    pub approved: bool,
    pub used: bool,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum PairStatus {
    Pending,
    Cancelled,
    Declined,
    Accepted,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Pair {
    pub a: Address,
    pub b: Address,
    pub community_a: Id,
    pub community_b: Id,
    pub terms: Id,
    pub expiry: u64,
    pub status: PairStatus,
    pub accepted_at: u64,
    pub redeemed: bool,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub enum VoucherStatus {
    Unlocked,
    Redeemed,
    Expired,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Voucher {
    pub pair: Pair,
    pub vendor: Address,
    pub amount: i128,
    pub expiry: u64,
    pub status: VoucherStatus,
}
#[contracttype]
#[derive(Clone)]
enum Key {
    Event(Id),
    Community(Id, Id),
    Admin(Id, Address),
    Member(Id, Address),
    Pair(Id, Id),
    Outgoing(Id, Address),
}

fn load<T: soroban_sdk::TryFromVal<Env, Val>>(env: &Env, key: &Key) -> Result<T, Error> {
    env.storage().persistent().get(key).ok_or(Error::Missing)
}

fn save<T: IntoVal<Env, Val>>(env: &Env, key: &Key, value: &T) {
    let ttl = env.storage().max_ttl();
    env.storage().persistent().set(key, value);
    env.storage().persistent().extend_ttl(key, ttl / 2, ttl);
    env.storage().instance().extend_ttl(ttl / 2, ttl);
}

fn emit<T: IntoVal<Env, Val>>(env: &Env, name: &str, event: &Id, value: T) {
    env.events()
        .publish((soroban_sdk::Symbol::new(env, name), event.clone()), value);
}

fn hash<T: ToXdr>(env: &Env, value: T) -> Id {
    env.crypto().sha256(&value.to_xdr(env)).into()
}

fn before_end(env: &Env, event: &Event) -> Result<(), Error> {
    if event.closed || env.ledger().timestamp() >= event.expires_at {
        return Err(Error::Expired);
    }
    Ok(())
}

fn during(env: &Env, event: &Event) -> Result<(), Error> {
    before_end(env, event)?;
    if env.ledger().timestamp() < event.opens_at {
        return Err(Error::NotOpen);
    }
    Ok(())
}

fn sum(a: i128, b: i128) -> Result<i128, Error> {
    a.checked_add(b)
        .filter(|v| *v <= i128::from(i64::MAX))
        .ok_or(Error::Overflow)
}

#[contract]
pub struct TwoSeatsV2;

#[contractimpl]
impl TwoSeatsV2 {
    pub fn __constructor(env: Env) -> Result<(), Error> {
        let network: Id = env
            .crypto()
            .sha256(&Bytes::from_slice(
                &env,
                b"Test SDF Network ; September 2015",
            ))
            .into();
        if env.ledger().network_id() != network {
            return Err(Error::Network);
        }
        Ok(())
    }

    pub fn asset(env: Env) -> Address {
        Address::from_str(&env, XLM)
    }

    pub fn create_event(
        env: Env,
        organizer: Address,
        vendor: Address,
        price: i128,
        opens_at: u64,
        expires_at: u64,
        terms: Id,
        nonce: u64,
    ) -> Result<Id, Error> {
        organizer.require_auth();
        if organizer == vendor
            || organizer == env.current_contract_address()
            || vendor == env.current_contract_address()
            || price <= 0
            || price > i128::from(i64::MAX)
            || nonce == 0
            || opens_at >= expires_at
            || env.ledger().timestamp() >= expires_at
            || terms == BytesN::from_array(&env, &[0; 32])
        {
            return Err(Error::Invalid);
        }
        let id = hash(&env, (organizer.clone(), nonce));
        let key = Key::Event(id.clone());
        if env.storage().persistent().has(&key) {
            return Err(Error::Exists);
        }
        save(
            &env,
            &key,
            &Event {
                organizer: organizer.clone(),
                vendor,
                price,
                opens_at,
                expires_at,
                terms,
                funded: 0,
                available: 0,
                reserved: 0,
                paid: 0,
                refunded: 0,
                closed: false,
            },
        );
        emit(&env, "event", &id, organizer);
        Ok(id)
    }

    pub fn fund_event(env: Env, event_id: Id, amount: i128) -> Result<(), Error> {
        let key = Key::Event(event_id.clone());
        let mut event: Event = load(&env, &key)?;
        event.organizer.require_auth();
        before_end(&env, &event)?;
        if amount <= 0 {
            return Err(Error::Invalid);
        }
        event.funded = sum(event.funded, amount)?;
        event.available = sum(event.available, amount)?;
        token::Client::new(&env, &Self::asset(env.clone())).transfer(
            &event.organizer,
            &env.current_contract_address(),
            &amount,
        );
        save(&env, &key, &event);
        emit(&env, "fund", &event_id, amount);
        Ok(())
    }

    pub fn register_community(
        env: Env,
        event_id: Id,
        admin: Address,
        metadata: Id,
    ) -> Result<Id, Error> {
        admin.require_auth();
        let event: Event = load(&env, &Key::Event(event_id.clone()))?;
        before_end(&env, &event)?;
        if admin == event.organizer
            || admin == event.vendor
            || admin == env.current_contract_address()
            || metadata == BytesN::from_array(&env, &[0; 32])
            || env
                .storage()
                .persistent()
                .has(&Key::Member(event_id.clone(), admin.clone()))
        {
            return Err(Error::Invalid);
        }
        let admin_key = Key::Admin(event_id.clone(), admin.clone());
        if env.storage().persistent().has(&admin_key) {
            return Err(Error::Exists);
        }
        let id = hash(&env, (event_id.clone(), admin.clone()));
        save(&env, &admin_key, &id);
        save(
            &env,
            &Key::Community(event_id.clone(), id.clone()),
            &Community {
                admin: admin.clone(),
                metadata,
                approved: false,
            },
        );
        emit(&env, "community", &event_id, (id.clone(), admin));
        Ok(id)
    }

    pub fn approve_community(env: Env, event_id: Id, community_id: Id) -> Result<(), Error> {
        let event: Event = load(&env, &Key::Event(event_id.clone()))?;
        event.organizer.require_auth();
        before_end(&env, &event)?;
        let key = Key::Community(event_id.clone(), community_id.clone());
        let mut community: Community = load(&env, &key)?;
        if community.approved {
            return Err(Error::Exists);
        }
        community.approved = true;
        save(&env, &key, &community);
        emit(&env, "approve", &event_id, community_id);
        Ok(())
    }

    pub fn request_join(
        env: Env,
        event_id: Id,
        community_id: Id,
        attendee: Address,
    ) -> Result<(), Error> {
        attendee.require_auth();
        let event: Event = load(&env, &Key::Event(event_id.clone()))?;
        before_end(&env, &event)?;
        let community: Community = load(
            &env,
            &Key::Community(event_id.clone(), community_id.clone()),
        )?;
        if !community.approved
            || attendee == event.organizer
            || attendee == event.vendor
            || attendee == env.current_contract_address()
            || env
                .storage()
                .persistent()
                .has(&Key::Admin(event_id.clone(), attendee.clone()))
        {
            return Err(Error::Invalid);
        }
        let key = Key::Member(event_id.clone(), attendee.clone());
        if env.storage().persistent().has(&key) {
            return Err(Error::Exists);
        }
        save(
            &env,
            &key,
            &Member {
                community: community_id.clone(),
                approved: false,
                used: false,
            },
        );
        emit(&env, "join", &event_id, (community_id, attendee));
        Ok(())
    }

    pub fn approve_member(
        env: Env,
        event_id: Id,
        community_id: Id,
        attendee: Address,
    ) -> Result<(), Error> {
        let event: Event = load(&env, &Key::Event(event_id.clone()))?;
        before_end(&env, &event)?;
        let community: Community = load(
            &env,
            &Key::Community(event_id.clone(), community_id.clone()),
        )?;
        community.admin.require_auth();
        if !community.approved {
            return Err(Error::State);
        }
        let key = Key::Member(event_id.clone(), attendee.clone());
        let mut member: Member = load(&env, &key)?;
        if member.community != community_id || member.approved {
            return Err(Error::State);
        }
        member.approved = true;
        save(&env, &key, &member);
        emit(&env, "member", &event_id, (community_id, attendee));
        Ok(())
    }

    pub fn reject_member(
        env: Env,
        event_id: Id,
        community_id: Id,
        attendee: Address,
    ) -> Result<(), Error> {
        let event: Event = load(&env, &Key::Event(event_id.clone()))?;
        before_end(&env, &event)?;
        let community: Community = load(
            &env,
            &Key::Community(event_id.clone(), community_id.clone()),
        )?;
        community.admin.require_auth();
        let key = Key::Member(event_id.clone(), attendee.clone());
        let member: Member = load(&env, &key)?;
        if !community.approved || member.approved || member.community != community_id {
            return Err(Error::State);
        }
        env.storage().persistent().remove(&key);
        emit(&env, "reject", &event_id, (community_id, attendee));
        Ok(())
    }
    pub fn propose_pair(
        env: Env,
        event_id: Id,
        a: Address,
        b: Address,
        nonce: u64,
        expiry: u64,
    ) -> Result<Id, Error> {
        a.require_auth();
        let event: Event = load(&env, &Key::Event(event_id.clone()))?;
        during(&env, &event)?;
        if a == b || nonce == 0 || expiry <= env.ledger().timestamp() || expiry > event.expires_at {
            return Err(Error::Invalid);
        }
        let member_a: Member = load(&env, &Key::Member(event_id.clone(), a.clone()))?;
        let member_b: Member = load(&env, &Key::Member(event_id.clone(), b.clone()))?;
        if !member_a.approved || !member_b.approved || member_a.community == member_b.community {
            return Err(Error::Invalid);
        }
        if member_a.used || member_b.used {
            return Err(Error::Used);
        }
        let outgoing = Key::Outgoing(event_id.clone(), a.clone());
        if let Some(old_id) = env.storage().persistent().get::<_, Id>(&outgoing) {
            let old: Pair = load(&env, &Key::Pair(event_id.clone(), old_id))?;
            if old.status == PairStatus::Pending && env.ledger().timestamp() < old.expiry {
                return Err(Error::Exists);
            }
        }
        let id = hash(&env, (event_id.clone(), a.clone(), nonce));
        let key = Key::Pair(event_id.clone(), id.clone());
        if env.storage().persistent().has(&key) {
            return Err(Error::Exists);
        }
        save(
            &env,
            &key,
            &Pair {
                a: a.clone(),
                b: b.clone(),
                community_a: member_a.community,
                community_b: member_b.community,
                terms: event.terms,
                expiry,
                status: PairStatus::Pending,
                accepted_at: 0,
                redeemed: false,
            },
        );
        save(&env, &outgoing, &id);
        emit(&env, "proposal", &event_id, (id.clone(), a, b));
        Ok(id)
    }

    pub fn cancel_pair(env: Env, event_id: Id, pair_id: Id) -> Result<(), Error> {
        let key = Key::Pair(event_id.clone(), pair_id.clone());
        let mut pair: Pair = load(&env, &key)?;
        pair.a.require_auth();
        if pair.status != PairStatus::Pending {
            return Err(Error::State);
        }
        pair.status = PairStatus::Cancelled;
        save(&env, &key, &pair);
        emit(&env, "cancel", &event_id, pair_id);
        Ok(())
    }

    pub fn decline_pair(env: Env, event_id: Id, pair_id: Id) -> Result<(), Error> {
        let key = Key::Pair(event_id.clone(), pair_id.clone());
        let mut pair: Pair = load(&env, &key)?;
        pair.b.require_auth();
        if pair.status != PairStatus::Pending {
            return Err(Error::State);
        }
        pair.status = PairStatus::Declined;
        save(&env, &key, &pair);
        emit(&env, "decline", &event_id, pair_id);
        Ok(())
    }

    pub fn accept_pair(env: Env, event_id: Id, pair_id: Id) -> Result<(), Error> {
        let event_key = Key::Event(event_id.clone());
        let mut event: Event = load(&env, &event_key)?;
        during(&env, &event)?;
        let pair_key = Key::Pair(event_id.clone(), pair_id.clone());
        let mut pair: Pair = load(&env, &pair_key)?;
        pair.b.require_auth();
        if pair.status != PairStatus::Pending || env.ledger().timestamp() >= pair.expiry {
            return Err(Error::State);
        }
        let a_key = Key::Member(event_id.clone(), pair.a.clone());
        let b_key = Key::Member(event_id.clone(), pair.b.clone());
        let mut a: Member = load(&env, &a_key)?;
        let mut b: Member = load(&env, &b_key)?;
        if !a.approved
            || !b.approved
            || a.community != pair.community_a
            || b.community != pair.community_b
            || a.community == b.community
            || event.terms != pair.terms
        {
            return Err(Error::Invalid);
        }
        if a.used || b.used {
            return Err(Error::Used);
        }
        if event.available < event.price {
            return Err(Error::Insufficient);
        }
        event.available -= event.price;
        event.reserved = sum(event.reserved, event.price)?;
        a.used = true;
        b.used = true;
        pair.status = PairStatus::Accepted;
        pair.accepted_at = env.ledger().timestamp();
        save(&env, &event_key, &event);
        save(&env, &a_key, &a);
        save(&env, &b_key, &b);
        save(&env, &pair_key, &pair);
        emit(&env, "voucher", &event_id, pair_id);
        Ok(())
    }

    pub fn redeem(env: Env, event_id: Id, voucher_id: Id) -> Result<(), Error> {
        let event_key = Key::Event(event_id.clone());
        let mut event: Event = load(&env, &event_key)?;
        event.vendor.require_auth();
        during(&env, &event)?;
        let pair_key = Key::Pair(event_id.clone(), voucher_id.clone());
        let mut pair: Pair = load(&env, &pair_key)?;
        if pair.status != PairStatus::Accepted || pair.redeemed {
            return Err(Error::State);
        }
        event.reserved = event
            .reserved
            .checked_sub(event.price)
            .filter(|x| *x >= 0)
            .ok_or(Error::State)?;
        event.paid = sum(event.paid, event.price)?;
        token::Client::new(&env, &Self::asset(env.clone())).transfer(
            &env.current_contract_address(),
            &event.vendor,
            &event.price,
        );
        pair.redeemed = true;
        save(&env, &event_key, &event);
        save(&env, &pair_key, &pair);
        emit(
            &env,
            "redeem",
            &event_id,
            (voucher_id, event.vendor, event.price),
        );
        Ok(())
    }

    pub fn reclaim(env: Env, event_id: Id) -> Result<(), Error> {
        let key = Key::Event(event_id.clone());
        let mut event: Event = load(&env, &key)?;
        event.organizer.require_auth();
        if event.closed {
            return Err(Error::State);
        }
        if env.ledger().timestamp() < event.expires_at {
            return Err(Error::NotOpen);
        }
        let amount = sum(event.available, event.reserved)?;
        event.refunded = sum(event.refunded, amount)?;
        event.available = 0;
        event.reserved = 0;
        event.closed = true;
        if amount > 0 {
            token::Client::new(&env, &Self::asset(env.clone())).transfer(
                &env.current_contract_address(),
                &event.organizer,
                &amount,
            );
        }
        save(&env, &key, &event);
        emit(&env, "reclaim", &event_id, (event.organizer, amount));
        Ok(())
    }
    pub fn read_voucher(env: Env, event_id: Id, voucher_id: Id) -> Result<Voucher, Error> {
        let event: Event = load(&env, &Key::Event(event_id.clone()))?;
        let pair: Pair = load(&env, &Key::Pair(event_id, voucher_id))?;
        if pair.status != PairStatus::Accepted {
            return Err(Error::State);
        }
        let status = if pair.redeemed {
            VoucherStatus::Redeemed
        } else if env.ledger().timestamp() >= event.expires_at {
            VoucherStatus::Expired
        } else {
            VoucherStatus::Unlocked
        };
        Ok(Voucher {
            pair,
            vendor: event.vendor,
            amount: event.price,
            expiry: event.expires_at,
            status,
        })
    }
    pub fn read_event(env: Env, event_id: Id) -> Result<Event, Error> {
        load(&env, &Key::Event(event_id))
    }
    pub fn read_community(env: Env, event_id: Id, id: Id) -> Result<Community, Error> {
        load(&env, &Key::Community(event_id, id))
    }
    pub fn read_member(env: Env, event_id: Id, attendee: Address) -> Result<Member, Error> {
        load(&env, &Key::Member(event_id, attendee))
    }
    pub fn read_pair(env: Env, event_id: Id, id: Id) -> Result<Pair, Error> {
        load(&env, &Key::Pair(event_id, id))
    }
}

#[cfg(test)]
extern crate std;
#[cfg(test)]
mod tests;

#[cfg(test)]
mod wasm_tests;
