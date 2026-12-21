//! X402 on-chain settlement program.
//!
//! Program ID `5Mi7LFxXL9FasntJNPvxD1KyN2UTbKsPw9CddWyFAmeT` is a documented
//! local/devnet placeholder generated for this repository. It is **not** a
//! mainnet deployment. Replace `declare_id!`, `Anchor.toml`, and
//! `X402_SETTLEMENT_PROGRAM_ID` after a real `anchor deploy`.

use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};

pub mod invariants;

use invariants::{
    is_authorized_releaser, require_pending, split_amount, timeout_reached,
    verify_condition_preimage, ESCROW_PENDING, ESCROW_REFUNDED, ESCROW_RELEASED,
};

// Local/devnet placeholder — not deployed. See programs/x402-settlement/PROGRAM_ID.md
declare_id!("5Mi7LFxXL9FasntJNPvxD1KyN2UTbKsPw9CddWyFAmeT");

#[program]
pub mod x402_settlement {
    use super::*;

    pub fn initialize(ctx: Context<Initialize>, facilitator: Pubkey) -> Result<()> {
        let settlement_state = &mut ctx.accounts.settlement_state;
        settlement_state.authority = ctx.accounts.authority.key();
        settlement_state.facilitator = if facilitator == Pubkey::default() {
            ctx.accounts.authority.key()
        } else {
            facilitator
        };
        settlement_state.total_escrows = 0;
        settlement_state.total_volume = 0;
        settlement_state.fee_rate = 100; // 1% (100 bps)
        Ok(())
    }

    pub fn create_escrow(
        ctx: Context<CreateEscrow>,
        nonce: u64,
        amount: u64,
        recipient: Pubkey,
        condition_hash: [u8; 32],
        expires_at: i64,
        arbiter: Pubkey,
        facilitator: Pubkey,
    ) -> Result<()> {
        require!(amount > 0, ErrorCode::InvalidAmount);
        require!(
            expires_at > Clock::get()?.unix_timestamp,
            ErrorCode::InvalidExpiry
        );
        require!(
            condition_hash != [0u8; 32],
            ErrorCode::InvalidConditionHash
        );

        let escrow = &mut ctx.accounts.escrow;
        let settlement_state = &mut ctx.accounts.settlement_state;

        escrow.sender = ctx.accounts.sender.key();
        escrow.recipient = recipient;
        escrow.mint = ctx.accounts.mint.key();
        escrow.arbiter = arbiter;
        escrow.facilitator = if facilitator == Pubkey::default() {
            settlement_state.facilitator
        } else {
            facilitator
        };
        escrow.amount = amount;
        escrow.condition_hash = condition_hash;
        escrow.status = ESCROW_PENDING;
        escrow.created_at = Clock::get()?.unix_timestamp;
        escrow.expires_at = expires_at;
        escrow.released_at = 0;
        escrow.nonce = nonce;
        escrow.bump = ctx.bumps.escrow;

        let cpi_accounts = Transfer {
            from: ctx.accounts.sender_token.to_account_info(),
            to: ctx.accounts.escrow_token.to_account_info(),
            authority: ctx.accounts.sender.to_account_info(),
        };
        token::transfer(
            CpiContext::new(ctx.accounts.token_program.to_account_info(), cpi_accounts),
            amount,
        )?;

        settlement_state.total_escrows = settlement_state
            .total_escrows
            .checked_add(1)
            .ok_or(ErrorCode::MathOverflow)?;

        msg!("Escrow created: {} tokens", amount);
        Ok(())
    }

    /// Release escrow to the designated recipient after a hash commitment is proven.
    pub fn release_escrow(ctx: Context<ReleaseEscrow>, preimage: Vec<u8>) -> Result<()> {
        let settlement_state = &ctx.accounts.settlement_state;
        let escrow_info = ctx.accounts.escrow.to_account_info();

        require_pending(ctx.accounts.escrow.status)?;
        require!(
            is_authorized_releaser(
                &ctx.accounts.authority.key(),
                &ctx.accounts.escrow.sender,
                &ctx.accounts.escrow.arbiter,
                &ctx.accounts.escrow.facilitator
            ),
            ErrorCode::UnauthorizedRelease
        );
        require!(
            verify_condition_preimage(&preimage, &ctx.accounts.escrow.condition_hash),
            ErrorCode::ConditionsNotMet
        );
        require_keys_eq!(
            ctx.accounts.recipient_token.owner,
            ctx.accounts.escrow.recipient,
            ErrorCode::InvalidRecipient
        );
        require_keys_eq!(
            ctx.accounts.recipient_token.mint,
            ctx.accounts.escrow.mint,
            ErrorCode::InvalidMint
        );
        require_keys_eq!(
            ctx.accounts.escrow_token.mint,
            ctx.accounts.escrow.mint,
            ErrorCode::InvalidMint
        );
        require_keys_eq!(
            ctx.accounts.treasury_token.mint,
            ctx.accounts.escrow.mint,
            ErrorCode::InvalidMint
        );
        require_keys_eq!(
            ctx.accounts.escrow_token.owner,
            ctx.accounts.escrow.key(),
            ErrorCode::InvalidEscrowVault
        );

        let escrow_amount = ctx.accounts.escrow.amount;
        let (recipient_amount, fee_amount) = split_amount(escrow_amount, settlement_state.fee_rate)?;
        let conserved = recipient_amount
            .checked_add(fee_amount)
            .ok_or(ErrorCode::MathOverflow)?;
        require!(conserved == escrow_amount, ErrorCode::ConservationViolation);

        let sender_key = ctx.accounts.escrow.sender;
        let nonce_bytes = ctx.accounts.escrow.nonce.to_le_bytes();
        let bump = ctx.accounts.escrow.bump;
        let seeds = &[
            b"escrow".as_ref(),
            sender_key.as_ref(),
            nonce_bytes.as_ref(),
            &[bump],
        ];
        let signer = &[&seeds[..]];

        token::transfer(
            CpiContext::new_with_signer(
                ctx.accounts.token_program.to_account_info(),
                Transfer {
                    from: ctx.accounts.escrow_token.to_account_info(),
                    to: ctx.accounts.recipient_token.to_account_info(),
                    authority: escrow_info.clone(),
                },
                signer,
            ),
            recipient_amount,
        )?;

        if fee_amount > 0 {
            token::transfer(
                CpiContext::new_with_signer(
                    ctx.accounts.token_program.to_account_info(),
                    Transfer {
                        from: ctx.accounts.escrow_token.to_account_info(),
                        to: ctx.accounts.treasury_token.to_account_info(),
                        authority: escrow_info,
                    },
                    signer,
                ),
                fee_amount,
            )?;
        }

        let escrow = &mut ctx.accounts.escrow;
        escrow.status = ESCROW_RELEASED;
        escrow.released_at = Clock::get()?.unix_timestamp;
        msg!(
            "Escrow released: {} to recipient, {} fee",
            recipient_amount,
            fee_amount
        );
        Ok(())
    }

    /// Timeout refund. Funds return only to `escrow.sender`'s token account.
    pub fn refund_escrow(ctx: Context<RefundEscrow>) -> Result<()> {
        require_pending(ctx.accounts.escrow.status)?;

        let now = Clock::get()?.unix_timestamp;
        require!(
            timeout_reached(now, ctx.accounts.escrow.expires_at),
            ErrorCode::RefundTooEarly
        );
        require_keys_eq!(
            ctx.accounts.sender_token.owner,
            ctx.accounts.escrow.sender,
            ErrorCode::InvalidRefundDestination
        );
        require_keys_eq!(
            ctx.accounts.sender_token.mint,
            ctx.accounts.escrow.mint,
            ErrorCode::InvalidMint
        );
        require_keys_eq!(
            ctx.accounts.escrow_token.mint,
            ctx.accounts.escrow.mint,
            ErrorCode::InvalidMint
        );
        require_keys_eq!(
            ctx.accounts.escrow_token.owner,
            ctx.accounts.escrow.key(),
            ErrorCode::InvalidEscrowVault
        );

        let escrow_info = ctx.accounts.escrow.to_account_info();
        let amount = ctx.accounts.escrow.amount;
        let sender_key = ctx.accounts.escrow.sender;
        let nonce_bytes = ctx.accounts.escrow.nonce.to_le_bytes();
        let bump = ctx.accounts.escrow.bump;
        let seeds = &[
            b"escrow".as_ref(),
            sender_key.as_ref(),
            nonce_bytes.as_ref(),
            &[bump],
        ];
        let signer = &[&seeds[..]];

        token::transfer(
            CpiContext::new_with_signer(
                ctx.accounts.token_program.to_account_info(),
                Transfer {
                    from: ctx.accounts.escrow_token.to_account_info(),
                    to: ctx.accounts.sender_token.to_account_info(),
                    authority: escrow_info,
                },
                signer,
            ),
            amount,
        )?;

        ctx.accounts.escrow.status = ESCROW_REFUNDED;
        msg!("Escrow refunded to sender: {} tokens", amount);
        Ok(())
    }

    /// Record a unique payment. Only the protocol authority or facilitator may sign.
    pub fn record_payment(
        ctx: Context<RecordPayment>,
        nonce: [u8; 32],
        from_agent: Pubkey,
        to_agent: Pubkey,
        amount: u64,
        resource_type: String,
    ) -> Result<()> {
        require!(amount > 0, ErrorCode::InvalidAmount);
        require!(
            ctx.accounts.authority.key() == ctx.accounts.settlement_state.authority
                || ctx.accounts.authority.key() == ctx.accounts.settlement_state.facilitator,
            ErrorCode::UnauthorizedRecorder
        );

        let payment = &mut ctx.accounts.payment_record;
        payment.from_agent = from_agent;
        payment.to_agent = to_agent;
        payment.amount = amount;
        payment.resource_type = resource_type;
        payment.timestamp = Clock::get()?.unix_timestamp;
        payment.nonce = nonce;
        payment.recorder = ctx.accounts.authority.key();

        let settlement_state = &mut ctx.accounts.settlement_state;
        settlement_state.total_volume = settlement_state
            .total_volume
            .checked_add(amount)
            .ok_or(ErrorCode::MathOverflow)?;

        msg!("Payment recorded: {} from {} to {}", amount, from_agent, to_agent);
        Ok(())
    }
}

#[derive(Accounts)]
pub struct Initialize<'info> {
    #[account(
        init,
        payer = authority,
        space = 8 + SettlementState::INIT_SPACE,
        seeds = [b"settlement"],
        bump
    )]
    pub settlement_state: Account<'info, SettlementState>,

    #[account(mut)]
    pub authority: Signer<'info>,

    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
#[instruction(nonce: u64)]
pub struct CreateEscrow<'info> {
    #[account(
        init,
        payer = sender,
        space = 8 + Escrow::INIT_SPACE,
        seeds = [b"escrow", sender.key().as_ref(), &nonce.to_le_bytes()],
        bump
    )]
    pub escrow: Account<'info, Escrow>,

    #[account(mut)]
    pub sender: Signer<'info>,

    pub mint: Account<'info, anchor_spl::token::Mint>,

    #[account(
        mut,
        constraint = sender_token.owner == sender.key() @ ErrorCode::InvalidSender,
        constraint = sender_token.mint == mint.key() @ ErrorCode::InvalidMint
    )]
    pub sender_token: Account<'info, TokenAccount>,

    #[account(
        mut,
        constraint = escrow_token.mint == mint.key() @ ErrorCode::InvalidMint,
        constraint = escrow_token.owner == escrow.key() @ ErrorCode::InvalidEscrowVault
    )]
    pub escrow_token: Account<'info, TokenAccount>,

    #[account(
        mut,
        seeds = [b"settlement"],
        bump
    )]
    pub settlement_state: Account<'info, SettlementState>,

    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ReleaseEscrow<'info> {
    #[account(
        mut,
        seeds = [b"escrow", escrow.sender.as_ref(), &escrow.nonce.to_le_bytes()],
        bump = escrow.bump
    )]
    pub escrow: Account<'info, Escrow>,

    pub authority: Signer<'info>,

    #[account(mut)]
    pub escrow_token: Account<'info, TokenAccount>,

    #[account(mut)]
    pub recipient_token: Account<'info, TokenAccount>,

    #[account(mut)]
    pub treasury_token: Account<'info, TokenAccount>,

    #[account(seeds = [b"settlement"], bump)]
    pub settlement_state: Account<'info, SettlementState>,

    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct RefundEscrow<'info> {
    #[account(
        mut,
        seeds = [b"escrow", escrow.sender.as_ref(), &escrow.nonce.to_le_bytes()],
        bump = escrow.bump
    )]
    pub escrow: Account<'info, Escrow>,

    /// CHECK: timeout refund is a permissionless crank; destination is constrained.
    pub crank: Signer<'info>,

    #[account(mut)]
    pub sender_token: Account<'info, TokenAccount>,

    #[account(mut)]
    pub escrow_token: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
#[instruction(nonce: [u8; 32])]
pub struct RecordPayment<'info> {
    #[account(
        init,
        payer = authority,
        space = 8 + PaymentRecord::INIT_SPACE,
        seeds = [b"payment", nonce.as_ref()],
        bump
    )]
    pub payment_record: Account<'info, PaymentRecord>,

    #[account(mut)]
    pub authority: Signer<'info>,

    #[account(
        mut,
        seeds = [b"settlement"],
        bump
    )]
    pub settlement_state: Account<'info, SettlementState>,

    pub system_program: Program<'info, System>,
}

#[account]
#[derive(InitSpace)]
pub struct SettlementState {
    pub authority: Pubkey,
    pub facilitator: Pubkey,
    pub total_escrows: u64,
    pub total_volume: u64,
    pub fee_rate: u16,
}

#[account]
#[derive(InitSpace)]
pub struct Escrow {
    pub sender: Pubkey,
    pub recipient: Pubkey,
    pub mint: Pubkey,
    pub arbiter: Pubkey,
    pub facilitator: Pubkey,
    pub amount: u64,
    pub condition_hash: [u8; 32],
    pub status: u8,
    pub created_at: i64,
    pub expires_at: i64,
    pub released_at: i64,
    pub nonce: u64,
    pub bump: u8,
}

#[account]
#[derive(InitSpace)]
pub struct PaymentRecord {
    pub from_agent: Pubkey,
    pub to_agent: Pubkey,
    pub amount: u64,
    #[max_len(50)]
    pub resource_type: String,
    pub timestamp: i64,
    pub nonce: [u8; 32],
    pub recorder: Pubkey,
}

#[error_code]
pub enum ErrorCode {
    #[msg("Escrow has already been processed")]
    EscrowAlreadyProcessed,
    #[msg("Escrow conditions not met")]
    ConditionsNotMet,
    #[msg("Signer is not authorized to release this escrow")]
    UnauthorizedRelease,
    #[msg("Recipient token account owner must equal escrow.recipient")]
    InvalidRecipient,
    #[msg("Token mint does not match escrow.mint")]
    InvalidMint,
    #[msg("Refund destination must be owned by escrow.sender")]
    InvalidRefundDestination,
    #[msg("Refund is only allowed after escrow.expires_at")]
    RefundTooEarly,
    #[msg("Only the protocol authority or facilitator may record payments")]
    UnauthorizedRecorder,
    #[msg("Amount conservation violated")]
    ConservationViolation,
    #[msg("Checked math overflow")]
    MathOverflow,
    #[msg("Fee rate must be <= 10000 bps")] // pragma: allowlist secret
    InvalidFeeRate,
    #[msg("Escrow amount must be greater than zero")]
    InvalidAmount,
    #[msg("Expiry must be in the future")]
    InvalidExpiry,
    #[msg("Condition hash must be a real 32-byte commitment")]
    InvalidConditionHash,
    #[msg("Sender token account is invalid")]
    InvalidSender,
    #[msg("Escrow vault token account is invalid")]
    InvalidEscrowVault,
}
