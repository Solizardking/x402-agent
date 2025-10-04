/**
 * X402 On-Chain Settlement Program
 * Anchor smart contract for agent payment escrow and settlement
 */

use anchor_lang::prelude::*;
use anchor_spl::token::{self, Token, TokenAccount, Transfer};

declare_id!("X402111111111111111111111111111111111111111");

#[program]
pub mod x402_settlement {
    use super::*;

    /// Initialize the settlement program
    pub fn initialize(ctx: Context<Initialize>) -> Result<()> {
        let settlement_state = &mut ctx.accounts.settlement_state;
        settlement_state.authority = ctx.accounts.authority.key();
        settlement_state.total_escrows = 0;
        settlement_state.total_volume = 0;
        settlement_state.fee_rate = 100; // 1% fee (100 basis points)
        Ok(())
    }

    /// Create escrow for agent-to-agent payment
    pub fn create_escrow(
        ctx: Context<CreateEscrow>,
        amount: u64,
        recipient: Pubkey,
        conditions: Vec<u8>,
    ) -> Result<()> {
        let escrow = &mut ctx.accounts.escrow;
        let settlement_state = &mut ctx.accounts.settlement_state;

        escrow.sender = ctx.accounts.sender.key();
        escrow.recipient = recipient;
        escrow.amount = amount;
        escrow.conditions = conditions;
        escrow.status = EscrowStatus::Pending as u8;
        escrow.created_at = Clock::get()?.unix_timestamp;
        escrow.released_at = 0;

        // Transfer tokens to escrow
        let cpi_accounts = Transfer {
            from: ctx.accounts.sender_token.to_account_info(),
            to: ctx.accounts.escrow_token.to_account_info(),
            authority: ctx.accounts.sender.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new(cpi_program, cpi_accounts);
        token::transfer(cpi_ctx, amount)?;

        settlement_state.total_escrows += 1;

        msg!("Escrow created: {} X402 tokens", amount);

        Ok(())
    }

    /// Release escrow when conditions are met
    pub fn release_escrow(ctx: Context<ReleaseEscrow>, proof: Vec<u8>) -> Result<()> {
        let escrow = &mut ctx.accounts.escrow;
        let settlement_state = &ctx.accounts.settlement_state;

        require!(
            escrow.status == EscrowStatus::Pending as u8,
            ErrorCode::EscrowAlreadyProcessed
        );

        // Verify proof matches conditions (simplified)
        require!(
            Self::verify_conditions(&escrow.conditions, &proof),
            ErrorCode::ConditionsNotMet
        );

        // Calculate fee
        let fee = (escrow.amount * settlement_state.fee_rate as u64) / 10000;
        let recipient_amount = escrow.amount - fee;

        // Transfer to recipient
        let seeds = &[
            b"escrow",
            escrow.sender.as_ref(),
            &escrow.created_at.to_le_bytes(),
            &[ctx.bumps.escrow],
        ];
        let signer = &[&seeds[..]];

        let cpi_accounts = Transfer {
            from: ctx.accounts.escrow_token.to_account_info(),
            to: ctx.accounts.recipient_token.to_account_info(),
            authority: ctx.accounts.escrow.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new_with_signer(cpi_program, cpi_accounts, signer);
        token::transfer(cpi_ctx, recipient_amount)?;

        // Transfer fee to treasury
        let cpi_accounts_fee = Transfer {
            from: ctx.accounts.escrow_token.to_account_info(),
            to: ctx.accounts.treasury_token.to_account_info(),
            authority: ctx.accounts.escrow.to_account_info(),
        };
        let cpi_ctx_fee = CpiContext::new_with_signer(
            ctx.accounts.token_program.to_account_info(),
            cpi_accounts_fee,
            signer,
        );
        token::transfer(cpi_ctx_fee, fee)?;

        escrow.status = EscrowStatus::Released as u8;
        escrow.released_at = Clock::get()?.unix_timestamp;

        msg!("Escrow released: {} X402 to recipient, {} fee", recipient_amount, fee);

        Ok(())
    }

    /// Cancel escrow and refund sender
    pub fn cancel_escrow(ctx: Context<CancelEscrow>) -> Result<()> {
        let escrow = &mut ctx.accounts.escrow;

        require!(
            escrow.status == EscrowStatus::Pending as u8,
            ErrorCode::EscrowAlreadyProcessed
        );

        require!(
            ctx.accounts.sender.key() == escrow.sender,
            ErrorCode::UnauthorizedCancellation
        );

        // Check if enough time has passed (24 hours)
        let current_time = Clock::get()?.unix_timestamp;
        let elapsed = current_time - escrow.created_at;
        require!(elapsed > 86400, ErrorCode::CancellationTooEarly);

        // Refund sender
        let seeds = &[
            b"escrow",
            escrow.sender.as_ref(),
            &escrow.created_at.to_le_bytes(),
            &[ctx.bumps.escrow],
        ];
        let signer = &[&seeds[..]];

        let cpi_accounts = Transfer {
            from: ctx.accounts.escrow_token.to_account_info(),
            to: ctx.accounts.sender_token.to_account_info(),
            authority: ctx.accounts.escrow.to_account_info(),
        };
        let cpi_program = ctx.accounts.token_program.to_account_info();
        let cpi_ctx = CpiContext::new_with_signer(cpi_program, cpi_accounts, signer);
        token::transfer(cpi_ctx, escrow.amount)?;

        escrow.status = EscrowStatus::Cancelled as u8;

        msg!("Escrow cancelled and refunded: {} X402", escrow.amount);

        Ok(())
    }

    /// Record agent payment for analytics
    pub fn record_payment(
        ctx: Context<RecordPayment>,
        from_agent: Pubkey,
        to_agent: Pubkey,
        amount: u64,
        resource_type: String,
    ) -> Result<()> {
        let payment = &mut ctx.accounts.payment_record;
        let settlement_state = &mut ctx.accounts.settlement_state;

        payment.from_agent = from_agent;
        payment.to_agent = to_agent;
        payment.amount = amount;
        payment.resource_type = resource_type;
        payment.timestamp = Clock::get()?.unix_timestamp;

        settlement_state.total_volume += amount;

        msg!("Payment recorded: {} X402 from {} to {}", amount, from_agent, to_agent);

        Ok(())
    }

    /// Verify escrow conditions
    fn verify_conditions(conditions: &[u8], proof: &[u8]) -> bool {
        // Simplified verification - in production, implement proper cryptographic proof
        conditions.len() > 0 && proof.len() > 0
    }
}

// Account structures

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
pub struct CreateEscrow<'info> {
    #[account(
        init,
        payer = sender,
        space = 8 + Escrow::INIT_SPACE,
        seeds = [b"escrow", sender.key().as_ref(), &Clock::get()?.unix_timestamp.to_le_bytes()],
        bump
    )]
    pub escrow: Account<'info, Escrow>,

    #[account(mut)]
    pub sender: Signer<'info>,

    #[account(mut)]
    pub sender_token: Account<'info, TokenAccount>,

    #[account(mut)]
    pub escrow_token: Account<'info, TokenAccount>,

    #[account(mut)]
    pub settlement_state: Account<'info, SettlementState>,

    pub token_program: Program<'info, Token>,
    pub system_program: Program<'info, System>,
}

#[derive(Accounts)]
pub struct ReleaseEscrow<'info> {
    #[account(
        mut,
        seeds = [b"escrow", escrow.sender.as_ref(), &escrow.created_at.to_le_bytes()],
        bump
    )]
    pub escrow: Account<'info, Escrow>,

    #[account(mut)]
    pub escrow_token: Account<'info, TokenAccount>,

    #[account(mut)]
    pub recipient_token: Account<'info, TokenAccount>,

    #[account(mut)]
    pub treasury_token: Account<'info, TokenAccount>,

    pub settlement_state: Account<'info, SettlementState>,
    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct CancelEscrow<'info> {
    #[account(
        mut,
        seeds = [b"escrow", escrow.sender.as_ref(), &escrow.created_at.to_le_bytes()],
        bump
    )]
    pub escrow: Account<'info, Escrow>,

    #[account(mut)]
    pub sender: Signer<'info>,

    #[account(mut)]
    pub sender_token: Account<'info, TokenAccount>,

    #[account(mut)]
    pub escrow_token: Account<'info, TokenAccount>,

    pub token_program: Program<'info, Token>,
}

#[derive(Accounts)]
pub struct RecordPayment<'info> {
    #[account(
        init,
        payer = payer,
        space = 8 + PaymentRecord::INIT_SPACE
    )]
    pub payment_record: Account<'info, PaymentRecord>,

    #[account(mut)]
    pub payer: Signer<'info>,

    #[account(mut)]
    pub settlement_state: Account<'info, SettlementState>,

    pub system_program: Program<'info, System>,
}

// State structures

#[account]
#[derive(InitSpace)]
pub struct SettlementState {
    pub authority: Pubkey,
    pub total_escrows: u64,
    pub total_volume: u64,
    pub fee_rate: u16, // Basis points (100 = 1%)
}

#[account]
#[derive(InitSpace)]
pub struct Escrow {
    pub sender: Pubkey,
    pub recipient: Pubkey,
    pub amount: u64,
    #[max_len(256)]
    pub conditions: Vec<u8>,
    pub status: u8,
    pub created_at: i64,
    pub released_at: i64,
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
}

#[repr(u8)]
pub enum EscrowStatus {
    Pending = 0,
    Released = 1,
    Cancelled = 2,
}

// Error codes

#[error_code]
pub enum ErrorCode {
    #[msg("Escrow has already been processed")]
    EscrowAlreadyProcessed,

    #[msg("Escrow conditions not met")]
    ConditionsNotMet,

    #[msg("Only sender can cancel escrow")]
    UnauthorizedCancellation,

    #[msg("Must wait 24 hours before cancellation")]
    CancellationTooEarly,
}
