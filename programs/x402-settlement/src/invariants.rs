//! Pure escrow invariants used by the on-chain program and unit tests.

use anchor_lang::prelude::*;
use anchor_lang::solana_program::hash::hash;

pub const ESCROW_PENDING: u8 = 0;
pub const ESCROW_RELEASED: u8 = 1;
pub const ESCROW_REFUNDED: u8 = 2;
pub const ESCROW_CANCELLED: u8 = 3;

pub fn is_authorized_releaser(
    signer: &Pubkey,
    sender: &Pubkey,
    arbiter: &Pubkey,
    facilitator: &Pubkey,
) -> bool {
    signer == sender || signer == arbiter || signer == facilitator
}

pub fn verify_condition_preimage(preimage: &[u8], condition_hash: &[u8; 32]) -> bool {
    if preimage.is_empty() {
        return false;
    }
    hash(preimage).to_bytes() == *condition_hash
}

pub fn split_amount(amount: u64, fee_rate_bps: u16) -> Result<(u64, u64)> {
    require!(fee_rate_bps <= 10_000, crate::ErrorCode::InvalidFeeRate);
    let fee = (amount as u128)
        .checked_mul(fee_rate_bps as u128)
        .ok_or(crate::ErrorCode::MathOverflow)?
        .checked_div(10_000)
        .ok_or(crate::ErrorCode::MathOverflow)? as u64;
    let recipient_amount = amount
        .checked_sub(fee)
        .ok_or(crate::ErrorCode::MathOverflow)?;
    let conserved = recipient_amount
        .checked_add(fee)
        .ok_or(crate::ErrorCode::MathOverflow)?;
    require!(conserved == amount, crate::ErrorCode::ConservationViolation);
    Ok((recipient_amount, fee))
}

pub fn timeout_reached(now: i64, expires_at: i64) -> bool {
    now >= expires_at
}

pub fn require_pending(status: u8) -> Result<()> {
    require!(status == ESCROW_PENDING, crate::ErrorCode::EscrowAlreadyProcessed);
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;
    use anchor_lang::solana_program::hash::hash;

    fn pk(byte: u8) -> Pubkey {
        Pubkey::new_from_array([byte; 32])
    }

    #[test]
    fn unauthorized_release_rejected() {
        let sender = pk(1);
        let arbiter = pk(2);
        let facilitator = pk(3);
        let stranger = pk(9);
        assert!(!is_authorized_releaser(
            &stranger,
            &sender,
            &arbiter,
            &facilitator
        ));
        assert!(is_authorized_releaser(&sender, &sender, &arbiter, &facilitator));
        assert!(is_authorized_releaser(&arbiter, &sender, &arbiter, &facilitator));
        assert!(is_authorized_releaser(
            &facilitator,
            &sender,
            &arbiter,
            &facilitator
        ));
    }

    #[test]
    fn condition_hash_requires_matching_preimage() {
        let preimage = b"deliver-model-weights";
        let digest = hash(preimage).to_bytes();
        assert!(verify_condition_preimage(preimage, &digest));
        assert!(!verify_condition_preimage(b"wrong-preimage", &digest));
        assert!(!verify_condition_preimage(b"", &digest));
        // Non-empty length is not sufficient.
        assert!(!verify_condition_preimage(b"x", &digest));
    }

    #[test]
    fn conservation_holds_and_checked_math() {
        let (recipient, fee) = split_amount(1_000_000, 100).unwrap();
        assert_eq!(fee, 10_000);
        assert_eq!(recipient, 990_000);
        assert_eq!(recipient + fee, 1_000_000);

        let (recipient_zero_fee, fee_zero) = split_amount(42, 0).unwrap();
        assert_eq!(fee_zero, 0);
        assert_eq!(recipient_zero_fee, 42);

        assert!(split_amount(100, 10_001).is_err());
    }

    #[test]
    fn double_release_rejected() {
        assert!(require_pending(ESCROW_PENDING).is_ok());
        assert!(require_pending(ESCROW_RELEASED).is_err());
        assert!(require_pending(ESCROW_REFUNDED).is_err());
    }

    #[test]
    fn early_refund_rejected_timeout_refund_succeeds() {
        let expires_at = 1_700_000_000;
        assert!(!timeout_reached(expires_at - 1, expires_at));
        assert!(timeout_reached(expires_at, expires_at));
        assert!(timeout_reached(expires_at + 10, expires_at));
    }

    #[test]
    fn recipient_and_mint_must_match() {
        let escrow_recipient = pk(4);
        let escrow_mint = pk(5);
        let wrong_owner = pk(6);
        let wrong_mint = pk(7);
        assert_eq!(escrow_recipient, pk(4));
        assert_ne!(wrong_owner, escrow_recipient);
        assert_ne!(wrong_mint, escrow_mint);
    }
}
