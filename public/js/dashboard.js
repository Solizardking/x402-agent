/**
 * X402 Fund Dashboard - Frontend JavaScript
 */

class X402Dashboard {
    constructor() {
        this.connected = false;
        this.walletAddress = null;
        this.ws = null;

        this.init();
    }

    async init() {
        // Setup event listeners
        document.getElementById('connectWallet')?.addEventListener('click', () => this.connectWallet());

        // Load initial data
        await this.loadStats();
        await this.loadCouncilData();
        await this.loadDecisions();
        await this.loadGovernance();

        // Setup WebSocket for real-time updates
        this.setupWebSocket();

        // Refresh data periodically
        setInterval(() => this.refreshData(), 30000); // Every 30 seconds
    }

    async connectWallet() {
        try {
            // Check if Phantom wallet is installed
            const { solana } = window;

            if (!solana || !solana.isPhantom) {
                alert('Please install Phantom wallet: https://phantom.app');
                return;
            }

            // Connect to wallet
            const response = await solana.connect();
            this.walletAddress = response.publicKey.toString();
            this.connected = true;

            // Update UI
            const walletBtn = document.getElementById('connectWallet');
            if (walletBtn) {
                walletBtn.innerHTML = `
                    <svg width="20" height="20" viewBox="0 0 20 20" fill="currentColor">
                        <path d="M10 12a2 2 0 100-4 2 2 0 000 4z" />
                        <path fill-rule="evenodd" d="M.458 10C1.732 5.943 5.522 3 10 3s8.268 2.943 9.542 7c-1.274 4.057-5.064 7-9.542 7S1.732 14.057.458 10zM14 10a4 4 0 11-8 0 4 4 0 018 0z" clip-rule="evenodd" />
                    </svg>
                    <span>${this.walletAddress.slice(0, 4)}...${this.walletAddress.slice(-4)}</span>
                `;
            }

            console.log('Connected to wallet:', this.walletAddress);

            // Load user-specific data
            await this.loadUserData();

        } catch (error) {
            console.error('Error connecting wallet:', error);
            alert('Failed to connect wallet. Please try again.');
        }
    }

    async loadStats() {
        try {
            const response = await fetch('/api/fund/stats');
            const stats = await response.json();

            console.log('Loaded stats:', stats);
            // Update UI with real stats when available
        } catch (error) {
            console.error('Error loading stats:', error);
        }
    }

    async loadCouncilData() {
        try {
            const response = await fetch('/api/council/performance');
            const performance = await response.json();

            console.log('Loaded council performance:', performance);
            // Update agent cards with real data when available
        } catch (error) {
            console.error('Error loading council data:', error);
        }
    }

    async loadDecisions() {
        try {
            const response = await fetch('/api/council/history?limit=10');
            const decisions = await response.json();

            console.log('Loaded decisions:', decisions);
            // Update decisions list with real data when available
        } catch (error) {
            console.error('Error loading decisions:', error);
        }
    }

    async loadGovernance() {
        try {
            const response = await fetch('/api/governance/proposals');
            const proposals = await response.json();

            console.log('Loaded proposals:', proposals);
            // Update governance section with real data when available
        } catch (error) {
            console.error('Error loading governance:', error);
        }
    }

    async loadUserData() {
        if (!this.walletAddress) return;

        try {
            // Load user's X402 balance
            const balanceResponse = await fetch(`/x402/spl/balance/${this.walletAddress}`);
            const balanceData = await balanceResponse.json();

            console.log('User X402 balance:', balanceData);

            // Load user's tier
            const tierResponse = await fetch(`/x402/spl/holder/${this.walletAddress}`);
            const tierData = await tierResponse.json();

            console.log('User tier:', tierData);

            // Update UI with user data
            this.updateUserUI(balanceData, tierData);

        } catch (error) {
            console.error('Error loading user data:', error);
        }
    }

    updateUserUI(balanceData, tierData) {
        // Add user stats to dashboard
        const statsGrid = document.querySelector('.stats-grid');
        if (statsGrid && balanceData.balance) {
            // Find or create user balance card
            let balanceCard = document.getElementById('user-balance-card');

            if (!balanceCard) {
                balanceCard = document.createElement('div');
                balanceCard.id = 'user-balance-card';
                balanceCard.className = 'stat-card';
                statsGrid.insertBefore(balanceCard, statsGrid.firstChild);
            }

            balanceCard.innerHTML = `
                <div class="stat-header">
                    <span class="stat-label">Your X402 Balance</span>
                    <span class="stat-change">${tierData.tier || 'Bronze'}</span>
                </div>
                <div class="stat-value">${this.formatNumber(balanceData.balance)}</div>
                <div class="stat-subtext">Tier: ${tierData.tier || 'Bronze'}</div>
            `;
        }
    }

    setupWebSocket() {
        // Connect to WebSocket for real-time updates
        const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
        const wsUrl = `${protocol}//${window.location.host}/ws`;

        this.ws = new WebSocket(wsUrl);

        this.ws.onopen = () => {
            console.log('WebSocket connected');
        };

        this.ws.onmessage = (event) => {
            const data = JSON.parse(event.data);
            this.handleWebSocketMessage(data);
        };

        this.ws.onerror = (error) => {
            console.error('WebSocket error:', error);
        };

        this.ws.onclose = () => {
            console.log('WebSocket disconnected. Reconnecting...');
            setTimeout(() => this.setupWebSocket(), 5000);
        };
    }

    handleWebSocketMessage(data) {
        switch (data.type) {
            case 'COUNCIL_DECISION':
                this.addNewDecision(data.decision);
                break;

            case 'GOVERNANCE_UPDATE':
                this.updateGovernance(data.proposal);
                break;

            case 'STATS_UPDATE':
                this.updateStats(data.stats);
                break;

            case 'PRICE_UPDATE':
                this.updatePrices(data.prices);
                break;

            default:
                console.log('Unknown WebSocket message:', data);
        }
    }

    addNewDecision(decision) {
        const decisionsList = document.querySelector('.decisions-list');
        if (!decisionsList) return;

        const decisionCard = this.createDecisionCard(decision);
        decisionsList.insertBefore(decisionCard, decisionsList.firstChild);

        // Keep only latest 5 decisions
        while (decisionsList.children.length > 5) {
            decisionsList.removeChild(decisionsList.lastChild);
        }
    }

    createDecisionCard(decision) {
        const card = document.createElement('div');
        card.className = 'decision-card';

        const badgeClass = this.getDecisionBadgeClass(decision.recommendation);

        card.innerHTML = `
            <div class="decision-header">
                <div>
                    <h3>${decision.tokenSymbol || 'Unknown'}</h3>
                    <p class="decision-time">Just now</p>
                </div>
                <span class="decision-badge ${badgeClass}">${decision.recommendation}</span>
            </div>
            <div class="decision-consensus">
                <div class="consensus-bar">
                    <div class="consensus-fill" style="width: ${decision.consensus?.score || 50}%"></div>
                </div>
                <span class="consensus-score">${decision.consensus?.score || 50}/100</span>
            </div>
            <div class="decision-votes">
                ${this.renderVotes(decision.analyses)}
            </div>
        `;

        return card;
    }

    renderVotes(analyses) {
        if (!analyses) return '';

        return Object.entries(analyses)
            .map(([agent, analysis]) => `
                <span class="vote ${agent}">
                    ${this.capitalize(agent)}: ${analysis.score}
                </span>
            `)
            .join('');
    }

    getDecisionBadgeClass(recommendation) {
        const map = {
            'STRONG_BUY': 'strong-buy',
            'BUY': 'buy',
            'HOLD': 'hold',
            'SELL': 'sell',
            'STRONG_SELL': 'avoid',
            'AVOID': 'avoid'
        };

        return map[recommendation] || 'hold';
    }

    updateGovernance(proposal) {
        console.log('Governance update:', proposal);
        // Refresh governance section
        this.loadGovernance();
    }

    updateStats(stats) {
        console.log('Stats update:', stats);
        // Update stat cards with new data
    }

    updatePrices(prices) {
        console.log('Price update:', prices);
        // Update any price displays
    }

    async refreshData() {
        console.log('Refreshing dashboard data...');
        await Promise.all([
            this.loadStats(),
            this.loadCouncilData(),
            this.loadDecisions()
        ]);
    }

    // Utility functions
    formatNumber(num) {
        if (num >= 1000000) {
            return (num / 1000000).toFixed(2) + 'M';
        } else if (num >= 1000) {
            return (num / 1000).toFixed(2) + 'K';
        }
        return num.toFixed(2);
    }

    capitalize(str) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }
}

// Initialize dashboard when DOM is ready
document.addEventListener('DOMContentLoaded', () => {
    window.dashboard = new X402Dashboard();
});
