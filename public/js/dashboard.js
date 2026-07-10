/**
 * x402agent.io dashboard — product surface for the X402 agent engine.
 * All API calls use same-origin relative paths (works on localhost + product host).
 */

class X402AgentDashboard {
    constructor() {
        this.connected = false;
        this.walletAddress = null;
        this.ws = null;
        this.apiBase = ''; // same-origin; never hard-code a dead host
        this.health = null;

        this.init();
    }

    async init() {
        document.getElementById('connectWallet')?.addEventListener('click', () => this.connectWallet());

        const apiBaseEl = document.getElementById('kvApiBase');
        if (apiBaseEl) {
            apiBaseEl.textContent = window.location.origin || 'same-origin';
        }

        await this.loadHealth();
        await this.loadStats();
        await this.loadSkillsTeaser();
        await this.loadCouncilData();
        await this.loadDecisions();
        await this.loadGovernance();

        this.setupWebSocket();
        setInterval(() => this.refreshData(), 30000);
    }

    /**
     * Resolve a path against the current origin (browser-safe connectivity).
     */
    url(path) {
        if (!path.startsWith('/')) path = `/${path}`;
        return `${this.apiBase}${path}`;
    }

    async fetchJson(path, options) {
        const res = await fetch(this.url(path), options);
        if (!res.ok) {
            const err = new Error(`HTTP ${res.status} for ${path}`);
            err.status = res.status;
            throw err;
        }
        return res.json();
    }

    async loadHealth() {
        const dot = document.getElementById('healthDot');
        const label = document.getElementById('healthLabel');
        const snippet = document.getElementById('healthSnippet');
        const liveBadge = document.getElementById('liveBadge');

        try {
            const health = await this.fetchJson('/health');
            this.health = health;

            const productUrl = health.productUrl || health.url || 'https://x402agent.io';
            const product = health.product || 'x402agent.io';
            const skillsUrl =
                health.skillsUrl ||
                health.domains?.skills ||
                health.skillhub?.skillsUrl ||
                health.skillhub?.hub ||
                'https://skills.x402agent.io';
            const hubUrl =
                health.hubUrl ||
                health.domains?.hub ||
                health.skillhub?.portal ||
                'https://hub.x402agent.io';
            const ok = health.status === 'healthy';

            if (dot) {
                dot.classList.toggle('online', ok);
                dot.classList.toggle('offline', !ok);
            }
            if (label) label.textContent = ok ? 'API healthy' : 'API degraded';
            if (liveBadge) {
                liveBadge.textContent = ok ? 'healthy' : 'degraded';
                liveBadge.className = `panel-badge ${ok ? 'ok' : 'bad'}`;
            }

            this.setText('kvProduct', product);
            this.setText('productChipLabel', product);
            const urlEl = document.getElementById('kvProductUrl');
            if (urlEl) {
                urlEl.href = productUrl;
                urlEl.textContent = productUrl;
            }
            this.setText('kvVersion', health.version || '—');
            this.setText(
                'kvSkills',
                health.skillhub?.skillCount != null
                    ? `${health.skillhub.skillCount} · ${skillsUrl.replace(/^https?:\/\//, '')}`
                    : skillsUrl.replace(/^https?:\/\//, '')
            );
            // Expose hub portal on constitution line subtitle if empty later
            const skillsTeaserLink = document.querySelector('#skills a[href="/skills-hub"]');
            if (skillsTeaserLink) skillsTeaserLink.title = `portal ${hubUrl}`;
            this.setText(
                'kvConstitution',
                health.constitution?.present != null
                    ? `${health.constitution.present} docs`
                    : '—'
            );

            this.setText('statHealth', ok ? 'Healthy' : 'Down');
            this.setText('statHealthChange', product);
            this.setText(
                'statSkills',
                health.skillhub?.skillCount != null ? String(health.skillhub.skillCount) : '—'
            );
            this.setText(
                'statConstitution',
                health.constitution?.present != null ? String(health.constitution.present) : '—'
            );

            if (snippet) {
                snippet.textContent = JSON.stringify(
                    {
                        status: health.status,
                        product: health.product,
                        productUrl: health.productUrl || health.url,
                        version: health.version,
                        skillhub: health.skillhub,
                        constitution: health.constitution
                    },
                    null,
                    2
                );
            }
        } catch (error) {
            console.error('Error loading /health:', error);
            if (dot) {
                dot.classList.remove('online');
                dot.classList.add('offline');
            }
            if (label) label.textContent = 'API offline';
            if (liveBadge) {
                liveBadge.textContent = 'offline';
                liveBadge.className = 'panel-badge bad';
            }
            this.setText('statHealth', 'Offline');
            if (snippet) {
                snippet.textContent = `Failed to load /health: ${error.message}`;
            }
        }
    }

    async loadStats() {
        try {
            const stats = await this.fetchJson('/api/fund/stats');
            if (stats.activeAgents != null) {
                this.setText('statAgents', String(stats.activeAgents));
                this.setText('statAgentsChange', `${stats.winRate ?? '—'}% win`);
            }
            console.log('Loaded fund stats:', stats);
        } catch (error) {
            console.error('Error loading stats:', error);
            // Health already populated primary cards
        }
    }

    async loadSkillsTeaser() {
        const teaser = document.getElementById('skillsTeaser');
        const list = document.getElementById('skillHits');
        try {
            const manifest = await this.fetchJson('/skills-hub');
            const count = manifest.skillCount ?? manifest.skills?.length ?? 0;
            const hub = manifest.hub || manifest.skillsUrl || 'https://skills.x402agent.io';
            const portal = manifest.portal || manifest.hubUrl || 'https://hub.x402agent.io';
            if (teaser) {
                teaser.innerHTML = `<strong>${count}</strong> skills · catalog <a href="${hub}" target="_blank" rel="noopener">${hub}</a> · portal <a href="${portal}" target="_blank" rel="noopener">${portal}</a>`;
            }
            const hits = await this.fetchJson('/skills-hub/catalog?q=solana&limit=6');
            const items = Array.isArray(hits) ? hits : hits.skills || hits.results || [];
            if (list) {
                list.innerHTML = items
                    .slice(0, 6)
                    .map((s) => {
                        const slug = s.slug || s.name || s.id || 'skill';
                        const desc = (s.description || s.summary || '').slice(0, 80);
                        return `<li><code>${this.escape(slug)}</code> ${this.escape(desc)}</li>`;
                    })
                    .join('');
            }
        } catch (error) {
            console.error('Error loading skills teaser:', error);
            if (teaser) teaser.textContent = 'Skill hub unavailable on this runtime.';
        }
    }

    async connectWallet() {
        try {
            const { solana } = window;

            if (!solana || !solana.isPhantom) {
                alert('Please install Phantom wallet: https://phantom.app');
                return;
            }

            const response = await solana.connect();
            this.walletAddress = response.publicKey.toString();
            this.connected = true;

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

            await this.loadUserData();
        } catch (error) {
            console.error('Error connecting wallet:', error);
            alert('Failed to connect wallet. Please try again.');
        }
    }

    async loadCouncilData() {
        try {
            const performance = await this.fetchJson('/api/council/performance');
            console.log('Loaded council performance:', performance);
        } catch (error) {
            console.error('Error loading council data:', error);
        }
    }

    async loadDecisions() {
        try {
            const decisions = await this.fetchJson('/api/council/history?limit=10');
            console.log('Loaded decisions:', decisions);
        } catch (error) {
            console.error('Error loading decisions:', error);
        }
    }

    async loadGovernance() {
        try {
            const proposals = await this.fetchJson('/api/governance/proposals');
            console.log('Loaded proposals:', proposals);
        } catch (error) {
            console.error('Error loading governance:', error);
        }
    }

    async loadUserData() {
        if (!this.walletAddress) return;

        try {
            const balanceData = await this.fetchJson(`/x402/spl/balance/${this.walletAddress}`);
            const tierData = await this.fetchJson(`/x402/spl/holder/${this.walletAddress}`);
            this.updateUserUI(balanceData, tierData);
        } catch (error) {
            console.error('Error loading user data:', error);
        }
    }

    updateUserUI(balanceData, tierData) {
        const statsGrid = document.querySelector('.stats-grid');
        if (statsGrid && balanceData.balance != null) {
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
                    <span class="stat-change">${this.escape(tierData.tier || 'Bronze')}</span>
                </div>
                <div class="stat-value">${this.formatNumber(balanceData.balance)}</div>
                <div class="stat-subtext">Tier: ${this.escape(tierData.tier || 'Bronze')}</div>
            `;
        }
    }

    setupWebSocket() {
        // Optional realtime channel — failures must not break the dashboard
        try {
            const protocol = window.location.protocol === 'https:' ? 'wss:' : 'ws:';
            const wsUrl = `${protocol}//${window.location.host}/ws`;
            this.ws = new WebSocket(wsUrl);

            this.ws.onopen = () => console.log('WebSocket connected');
            this.ws.onmessage = (event) => {
                try {
                    this.handleWebSocketMessage(JSON.parse(event.data));
                } catch (e) {
                    console.warn('Bad WS message', e);
                }
            };
            this.ws.onerror = () => {
                /* silent — /ws may not be mounted */
            };
            this.ws.onclose = () => {
                // Soft reconnect without spamming console
                setTimeout(() => this.setupWebSocket(), 15000);
            };
        } catch {
            /* ignore */
        }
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
                break;
        }
    }

    addNewDecision(decision) {
        const decisionsList = document.querySelector('.decisions-list');
        if (!decisionsList) return;

        const decisionCard = this.createDecisionCard(decision);
        decisionsList.insertBefore(decisionCard, decisionsList.firstChild);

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
                    <h3>${this.escape(decision.tokenSymbol || 'Unknown')}</h3>
                    <p class="decision-time">Just now</p>
                </div>
                <span class="decision-badge ${badgeClass}">${this.escape(decision.recommendation || '')}</span>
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
            .map(
                ([agent, analysis]) => `
                <span class="vote ${this.escape(agent)}">
                    ${this.capitalize(agent)}: ${analysis.score}
                </span>
            `
            )
            .join('');
    }

    getDecisionBadgeClass(recommendation) {
        const map = {
            STRONG_BUY: 'strong-buy',
            BUY: 'buy',
            HOLD: 'hold',
            SELL: 'sell',
            STRONG_SELL: 'avoid',
            AVOID: 'avoid'
        };
        return map[recommendation] || 'hold';
    }

    updateGovernance() {
        this.loadGovernance();
    }

    updateStats() {
        this.loadStats();
        this.loadHealth();
    }

    updatePrices() {
        /* reserved for price tickers */
    }

    async refreshData() {
        await Promise.all([
            this.loadHealth(),
            this.loadStats(),
            this.loadCouncilData(),
            this.loadDecisions()
        ]);
    }

    setText(id, value) {
        const el = document.getElementById(id);
        if (el) el.textContent = value;
    }

    formatNumber(num) {
        const n = Number(num);
        if (Number.isNaN(n)) return String(num);
        if (n >= 1000000) return (n / 1000000).toFixed(2) + 'M';
        if (n >= 1000) return (n / 1000).toFixed(2) + 'K';
        return n.toFixed(2);
    }

    capitalize(str) {
        return str.charAt(0).toUpperCase() + str.slice(1);
    }

    escape(str) {
        return String(str)
            .replace(/&/g, '&amp;')
            .replace(/</g, '&lt;')
            .replace(/>/g, '&gt;')
            .replace(/"/g, '&quot;');
    }
}

// Back-compat alias for any external hooks
const X402Dashboard = X402AgentDashboard;

document.addEventListener('DOMContentLoaded', () => {
    window.dashboard = new X402AgentDashboard();
});
