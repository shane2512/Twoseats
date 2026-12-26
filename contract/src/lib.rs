#![no_std]

use soroban_sdk::{
    Address, Bytes, BytesN, Env, contract, contracterror, contractevent, contractimpl,
    contracttype, token, xdr::ToXdr,
};

const TESTNET: &[u8] = b"Test SDF Network ; September 2015";
const XLM: &str = "CDLZFC3SYJYDZT7K67VZ75HPJVIEUVNIXF47ZG2FB2RMQQVU2HHGCYSC";

type Id = BytesN<32>;

#[contracterror]
#[derive(Copy, Clone, Debug, Eq, PartialEq)]
#[repr(u32)]
pub enum Error {
    WrongNetwork = 1,
    InvalidRoles = 2,
    InvalidAmount = 3,
    InvalidDates = 4,
    InvalidTerms = 5,
    InvalidNonce = 6,
    AlreadyExists = 7,
    NotFound = 8,
    WrongRole = 9,
    Expired = 10,
    AlreadyFunded = 11,
    AlreadyAccepted = 12,
    AlreadySettled = 13,
    NotReady = 14,
    BeforeExpiry = 15,
    NotFunded = 16,
    AlreadyReclaimed = 17,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Seat {
    pub club: Address,
    pub share: i128,
    pub nominee: Option<Address>,
    pub accepted: bool,
    pub reclaimed: bool,
}

impl Seat {
    fn new(club: Address, share: i128) -> Self {
        Self {
            club,
            share,
            nominee: None,
            accepted: false,
            reclaimed: false,
        }
    }
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct Booking {
    pub provider: Address,
    pub a: Seat,
    pub b: Seat,
    pub terms_hash: BytesN<32>,
    pub starts_at: u64,
    pub expiry: u64,
    pub settled: bool,
}

#[contracttype]
#[derive(Clone, Copy, Debug, Eq, PartialEq)]
pub enum Status {
    Open,
    Ready,
    Settled,
    Expired,
}

#[contracttype]
#[derive(Clone, Debug, Eq, PartialEq)]
pub struct BookingView {
    pub booking: Booking,
    pub status: Status,
    pub ledger_time: u64,
}

#[contractevent]
pub struct Created {
    #[topic]
    pub id: Id,
    pub provider: Address,
}

#[contractevent]
pub struct Funded {
    #[topic]
    pub id: Id,
    #[topic]
    pub slot: u32,
    pub club: Address,
    pub nominee: Address,
    pub amount: i128,
}

#[contractevent]
pub struct Accepted {
    #[topic]
    pub id: Id,
    #[topic]
    pub slot: u32,
    pub learner: Address,
}

#[contractevent]
pub struct Settled {
    #[topic]
    pub id: Id,
    pub provider: Address,
    pub amount: i128,
}

#[contractevent]
pub struct Reclaimed {
    #[topic]
    pub id: Id,
    #[topic]
    pub slot: u32,
    pub club: Address,
    pub amount: i128,
}

#[contract]
pub struct TwoSeats;

#[contractimpl]
impl TwoSeats {
    pub fn __constructor(env: Env) -> Result<(), Error> {
        let expected: BytesN<32> = env
            .crypto()
            .sha256(&Bytes::from_slice(&env, TESTNET))
            .into();
        if env.ledger().network_id() != expected {
            return Err(Error::WrongNetwork);
        }
        Ok(())
    }

    pub fn asset(env: Env) -> Address {
        Address::from_str(&env, XLM)
    }

    #[allow(clippy::too_many_arguments)]
    pub fn create(
        env: Env,
        provider: Address,
        club_a: Address,
        club_b: Address,
        share_a: i128,
        share_b: i128,
        terms_hash: BytesN<32>,
        starts_at: u64,
        expiry: u64,
        nonce: u64,
    ) -> Result<BytesN<32>, Error> {
        provider.require_auth();
        let escrow = env.current_contract_address();
        if provider == club_a
            || provider == club_b
            || club_a == club_b
            || provider == escrow
            || club_a == escrow
            || club_b == escrow
        {
            return Err(Error::InvalidRoles);
        }
        if share_a <= 0 || share_b <= 0 {
            return Err(Error::InvalidAmount);
        }
        total(share_a, share_b)?;
        if expiry <= env.ledger().timestamp() || starts_at <= expiry {
            return Err(Error::InvalidDates);
        }
        if terms_hash == BytesN::from_array(&env, &[0; 32]) {
            return Err(Error::InvalidTerms);
        }
        if nonce == 0 {
            return Err(Error::InvalidNonce);
        }
        let id: Id = env
            .crypto()
            .sha256(&(provider.clone(), nonce).to_xdr(&env))
            .into();
        if env.storage().persistent().has(&id) {
            return Err(Error::AlreadyExists);
        }
        let booking = Booking {
            provider: provider.clone(),
            a: Seat::new(club_a, share_a),
            b: Seat::new(club_b, share_b),
            terms_hash,
            starts_at,
            expiry,
            settled: false,
        };
        save(&env, &id, &booking);
        Created {
            id: id.clone(),
            provider,
        }
        .publish(&env);
        Ok(id)
    }

    pub fn fund(env: Env, id: BytesN<32>, club: Address, nominee: Address) -> Result<(), Error> {
        club.require_auth();
        let mut booking = load(&env, &id)?;
        open(&env, &booking)?;
        if nominee == booking.provider
            || nominee == booking.a.club
            || nominee == booking.b.club
            || nominee == env.current_contract_address()
            || booking.a.nominee.as_ref() == Some(&nominee)
            || booking.b.nominee.as_ref() == Some(&nominee)
        {
            return Err(Error::InvalidRoles);
        }
        let (slot, seat) = club_seat(&mut booking, &club)?;
        if seat.nominee.is_some() {
            return Err(Error::AlreadyFunded);
        }
        let amount = seat.share;
        token::TokenClient::new(&env, &Self::asset(env.clone())).transfer(
            &club,
            &env.current_contract_address(),
            &amount,
        );
        seat.nominee = Some(nominee.clone());
        save(&env, &id, &booking);
        Funded {
            id,
            slot,
            club,
            nominee,
            amount,
        }
        .publish(&env);
        Ok(())
    }

    pub fn accept(env: Env, id: BytesN<32>, learner: Address) -> Result<(), Error> {
        learner.require_auth();
        let mut booking = load(&env, &id)?;
        open(&env, &booking)?;
        let (slot, seat) = if booking.a.nominee.as_ref() == Some(&learner) {
            (0, &mut booking.a)
        } else if booking.b.nominee.as_ref() == Some(&learner) {
            (1, &mut booking.b)
        } else {
            return Err(Error::WrongRole);
        };
        if seat.accepted {
            return Err(Error::AlreadyAccepted);
        }
        seat.accepted = true;
        save(&env, &id, &booking);
        Accepted { id, slot, learner }.publish(&env);
        Ok(())
    }

    pub fn confirm_booking(env: Env, id: BytesN<32>, provider: Address) -> Result<(), Error> {
        provider.require_auth();
        let mut booking = load(&env, &id)?;
        if provider != booking.provider {
            return Err(Error::WrongRole);
        }
        open(&env, &booking)?;
        if !booking.a.accepted || !booking.b.accepted {
            return Err(Error::NotReady);
        }
        let amount = total(booking.a.share, booking.b.share)?;
        token::TokenClient::new(&env, &Self::asset(env.clone())).transfer(
            &env.current_contract_address(),
            &provider,
            &amount,
        );
        booking.settled = true;
        save(&env, &id, &booking);
        Settled {
            id,
            provider,
            amount,
        }
        .publish(&env);
        Ok(())
    }

    pub fn reclaim(env: Env, id: BytesN<32>, club: Address) -> Result<(), Error> {
        club.require_auth();
        let mut booking = load(&env, &id)?;
        if booking.settled {
            return Err(Error::AlreadySettled);
        }
        if env.ledger().timestamp() < booking.expiry {
            return Err(Error::BeforeExpiry);
        }
        let (slot, seat) = club_seat(&mut booking, &club)?;
        if seat.nominee.is_none() {
            return Err(Error::NotFunded);
        }
        if seat.reclaimed {
            return Err(Error::AlreadyReclaimed);
        }
        let amount = seat.share;
        token::TokenClient::new(&env, &Self::asset(env.clone())).transfer(
            &env.current_contract_address(),
            &club,
            &amount,
        );
        seat.reclaimed = true;
        save(&env, &id, &booking);
        Reclaimed {
            id,
            slot,
            club,
            amount,
        }
        .publish(&env);
        Ok(())
    }

    pub fn get(env: Env, id: BytesN<32>) -> Result<BookingView, Error> {
        let booking = load(&env, &id)?;
        let ledger_time = env.ledger().timestamp();
        let status = if booking.settled {
            Status::Settled
        } else if ledger_time >= booking.expiry {
            Status::Expired
        } else if booking.a.accepted && booking.b.accepted {
            Status::Ready
        } else {
            Status::Open
        };
        Ok(BookingView {
            booking,
            status,
            ledger_time,
        })
    }
}

fn load(env: &Env, id: &Id) -> Result<Booking, Error> {
    env.storage().persistent().get(id).ok_or(Error::NotFound)
}

fn save(env: &Env, id: &Id, booking: &Booking) {
    let max = env.storage().max_ttl();
    let threshold = max / 2;
    let persistent = env.storage().persistent();
    persistent.set(id, booking);
    persistent.extend_ttl(id, threshold, max);
    env.storage().instance().extend_ttl(threshold, max);
}

fn total(a: i128, b: i128) -> Result<i128, Error> {
    a.checked_add(b)
        .filter(|amount| *amount <= i128::from(i64::MAX))
        .ok_or(Error::InvalidAmount)
}

fn open(env: &Env, booking: &Booking) -> Result<(), Error> {
    if booking.settled {
        return Err(Error::AlreadySettled);
    }
    if env.ledger().timestamp() >= booking.expiry {
        return Err(Error::Expired);
    }
    Ok(())
}

fn club_seat<'a>(booking: &'a mut Booking, club: &Address) -> Result<(u32, &'a mut Seat), Error> {
    if *club == booking.a.club {
        Ok((0, &mut booking.a))
    } else if *club == booking.b.club {
        Ok((1, &mut booking.b))
    } else {
        Err(Error::WrongRole)
    }
}

#[cfg(test)]
extern crate std;

#[cfg(test)]
mod tests;
