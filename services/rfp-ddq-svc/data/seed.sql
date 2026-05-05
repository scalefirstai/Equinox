-- Equinox walking-skeleton seed.
-- Idempotent: CREATE TABLE IF NOT EXISTS + INSERT ... ON CONFLICT DO NOTHING.
-- Real production schemas land in S3 Iceberg / Postgres / OpenSearch (spec §4 + §11 row 11).

-------------------------------------------------------------------------------
-- DDQ corpus
-------------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS ddq_chunks (
    id              TEXT PRIMARY KEY,
    source_uri      TEXT NOT NULL,
    chunk_type      TEXT NOT NULL,        -- qa_pair | control | capability | policy | boilerplate
    title           TEXT NOT NULL,
    content         TEXT NOT NULL,
    service_lines   TEXT,                 -- comma-separated; NULL = all
    approved_at     TIMESTAMP NOT NULL,
    approver        TEXT NOT NULL,
    superseded_by   TEXT
);

INSERT INTO ddq_chunks (id, source_uri, chunk_type, title, content, service_lines, approved_at, approver) VALUES
('CTRL-AC-01-§3.2', 's3://equinox-ddq/controls/soc2-2025.pdf#p=12', 'control',
 'SOC 2 Type II — Logical Access Controls (CC6.1)',
 'Logical access to systems holding client data is restricted to authorized personnel via centralized identity provider with MFA enforced for all production access. Access reviews are performed quarterly and joiner/leaver workflows are integrated with HR systems. SOC 2 Type II report covers the period 2025-01-01 through 2025-12-31, opinion: unqualified.',
 NULL, '2026-02-15 10:00:00', 'compliance.team@bny.com'),

('CTRL-CC-09-§2.1', 's3://equinox-ddq/controls/soc2-2025.pdf#p=34', 'control',
 'SOC 2 Type II — Vendor Risk Management (CC9.2)',
 'Third-party vendors with access to client data undergo risk assessment prior to onboarding and annually thereafter. Vendor list, risk tier, and most recent assessment date are maintained in the Vendor Risk Management system. Critical vendors (tier 1) require SOC 2 reports and contractual data protection clauses.',
 NULL, '2026-02-15 10:00:00', 'compliance.team@bny.com'),

('CTRL-ISO-A18-§1', 's3://equinox-ddq/controls/iso27001-2025.pdf#p=89', 'control',
 'ISO 27001:2022 Annex A.18 — Compliance with legal requirements',
 'BNY maintains a register of applicable laws, regulations, and contractual requirements per jurisdiction in which client services are delivered. Privacy regimes covered include GDPR (EU), CCPA (California), PIPEDA (Canada), LGPD (Brazil), PDPA (Singapore), and APPI (Japan). Cross-border data transfers use Standard Contractual Clauses (SCCs) where required.',
 NULL, '2026-01-20 14:30:00', 'infosec.lead@bny.com'),

('CTRL-BCP-01', 's3://equinox-ddq/controls/bcp-policy-2025.pdf#p=4', 'control',
 'Business Continuity — RTO and RPO commitments',
 'Critical client-facing systems have a documented Recovery Time Objective (RTO) of ≤ 4 hours and Recovery Point Objective (RPO) of ≤ 15 minutes. BCP exercises are conducted semi-annually with full failover drills. Most recent exercise: 2026-03-15, all systems restored within RTO. Geographic redundancy: primary US-East / DR US-West for North America book; primary EU-West / DR EU-Central for European book.',
 NULL, '2026-04-01 09:00:00', 'bcp.coordinator@bny.com'),

('CAP-CUSTODY-MARKETS', 's3://equinox-ddq/capabilities/custody-markets-2026q2.pdf', 'capability',
 'Custody — Supported Markets',
 'BNY Custody supports settlement and asset servicing in 100+ markets across the Americas, EMEA, and APAC. Direct subcustody relationships in 35 markets; agent-bank network for the remainder. Notable depth: US, UK, Germany, France, Japan, Hong Kong, Singapore, Australia. Newly-added markets in 2025: Saudi Arabia, Vietnam (deposit market), Romania (settlement upgrades).',
 'Custody', '2026-04-10 12:00:00', 'custody.lead@bny.com'),

('CAP-FA-NAV', 's3://equinox-ddq/capabilities/fund-admin-2026q2.pdf#p=8', 'capability',
 'Fund Admin — NAV Strike Capability',
 'Fund Administration delivers daily, weekly, monthly, and ad-hoc NAV strikes across hedge fund, mutual fund, ETF, and private fund structures. Multi-class share class support including hedged share classes with dynamic re-hedging. Fair value pricing for thinly-traded instruments via approved vendor stack and committee-reviewed models. Audit support: Big-4 auditor liaison, audit confirmations, year-end packages.',
 'FundAdmin,AssetServicing', '2026-04-10 12:00:00', 'fa.lead@bny.com'),

('CAP-MO-RECON', 's3://equinox-ddq/capabilities/middle-office-2026q2.pdf#p=3', 'capability',
 'Middle Office — Reconciliation Coverage',
 'Middle Office services provide trade reconciliation, position reconciliation, cash reconciliation, and corporate-actions reconciliation across executing broker, prime broker, and custodian sources. Break exception management with SLA-tracked aging buckets (1-3, 4-7, 8-30, 30+ days). Integration with major OMS/EMS platforms including Aladdin, SimCorp Dimension, Charles River, and Bloomberg AIM.',
 'MiddleOffice', '2026-04-10 12:00:00', 'mo.lead@bny.com'),

('QA-UPTIME-01', 's3://equinox-ddq/legacy/2025-RFP-PensionFund-Acme.docx#q=18', 'qa_pair',
 'Q: Platform availability and historical uptime',
 'BNY''s client-facing custody and fund admin platforms achieved 99.97% availability in calendar year 2025, exceeding the contractual 99.9% commitment. Planned maintenance windows are communicated 14 days in advance and scheduled outside primary trading hours by region. Unplanned outages: 2 in 2025, both <30 minutes, both with post-incident reports issued within 5 business days.',
 'Custody,FundAdmin', '2026-01-08 16:30:00', 'rm.smith@bny.com'),

('QA-IR-01', 's3://equinox-ddq/legacy/2025-RFP-AssetMgr-Beta.docx#q=42', 'qa_pair',
 'Q: Cyber incident response capability',
 'BNY operates a 24/7 Security Operations Center with detection coverage across endpoint, network, identity, and cloud control planes. Incident response is governed by the Cyber Incident Response Plan, last updated 2025-11. Tabletop exercises conducted quarterly with technical and executive participation. Client notification SLAs: known/suspected breach affecting client data within 24 hours of confirmation. Most recent third-party assessment of the IR program: Mandiant, 2025-09, no material findings.',
 NULL, '2026-01-12 11:00:00', 'rm.jones@bny.com'),

('QA-RESIDENCY-01', 's3://equinox-ddq/legacy/2025-RFP-Insurance-Gamma.docx#q=09', 'qa_pair',
 'Q: Data residency and cross-border data transfer',
 'Client data is stored in the BNY data center matching the client''s primary domicile (US, EU, or APAC) by default. Cross-border transfers required for global service delivery (e.g. follow-the-sun operations, DR replication) are governed by Standard Contractual Clauses (SCCs) for EU-origin data and equivalent contractual mechanisms for other regimes. Data residency exceptions require Compliance approval and are tracked in the Data Residency Register.',
 NULL, '2025-12-20 13:00:00', 'compliance.team@bny.com'),

('QA-AUDIT-RIGHTS-01', 's3://equinox-ddq/legacy/2024-RFP-Endowment-Delta.docx#q=27', 'qa_pair',
 'Q: Client audit rights',
 'Standard contracts grant clients the right to perform on-site or remote audits with 30 days written notice, no more frequently than annually except where regulatory cause exists. SOC 1 and SOC 2 Type II reports are made available under NDA in lieu of more invasive audit activity for most operational controls. Right-to-audit clauses for outsourced sub-processors are flowed through in vendor contracts where contractually feasible.',
 NULL, '2025-11-15 10:30:00', 'legal.team@bny.com'),

('QA-SOD-01', 's3://equinox-ddq/legacy/2025-RFP-PensionFund-Epsilon.docx#q=15', 'qa_pair',
 'Q: Segregation of duties controls',
 'Trade execution, trade confirmation, settlement, and reconciliation are performed by separate operational teams reporting through different management chains. Privileged production access is granted via just-in-time elevation with manager approval and full audit trail. Quarterly segregation-of-duties reviews are performed by Internal Audit; most recent review (2025-Q4) identified no material exceptions.',
 'MiddleOffice,Custody', '2025-12-08 09:45:00', 'audit.team@bny.com'),

('POL-PRIVACY-01', 's3://equinox-ddq/policies/privacy-policy-2026.pdf', 'policy',
 'Privacy Policy — Data Subject Rights',
 'Data subjects under GDPR, CCPA, and equivalent regimes have the right to access, rectify, delete (where legally permissible), and port their personal data. Data subject access requests (DSARs) are tracked in a dedicated workflow with response targets of 30 days (GDPR) or 45 days (CCPA). DSAR contact: privacy@bny.com.',
 NULL, '2026-01-01 00:00:00', 'privacy.officer@bny.com'),

('POL-CODE-CONDUCT-01', 's3://equinox-ddq/policies/code-of-conduct-2026.pdf', 'policy',
 'Code of Conduct — Conflicts of Interest',
 'BNY''s Code of Conduct requires disclosure and management of personal conflicts of interest including outside business activities, personal trading, gifts and entertainment thresholds, and political contributions. All employees complete annual Code of Conduct certification; rate of certification completion: 100% in 2025.',
 NULL, '2026-01-01 00:00:00', 'compliance.team@bny.com'),

('BOIL-ABOUT-BNY', 's3://equinox-ddq/boilerplate/about-bny-2026q2.docx', 'boilerplate',
 'About BNY',
 'BNY (The Bank of New York Mellon) is a global financial services company with $50+ trillion in assets under custody and/or administration. Founded 1784. Listed on NYSE: BK. Operations in 35+ countries serving asset managers, asset owners, hedge funds, banks, insurance companies, sovereign wealth funds, and corporations.',
 NULL, '2026-04-01 00:00:00', 'marketing.team@bny.com')
ON CONFLICT (id) DO NOTHING;

-------------------------------------------------------------------------------
-- Deals (Salesforce-shaped)
-------------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS deals (
    id                TEXT PRIMARY KEY,
    account_name      TEXT NOT NULL,
    prospect_type     TEXT NOT NULL,        -- AssetManager | PensionFund | Insurance | Endowment | SovereignWealth
    service_lines     TEXT NOT NULL,        -- comma-separated
    aum_usd_m         NUMERIC,
    stage             TEXT NOT NULL,        -- qualified | proposal | won | lost
    quoted_fee_bps    NUMERIC,              -- basis points on AUM
    close_date        DATE,
    competitor        TEXT,
    loss_reason       TEXT,
    rfp_received_at   TIMESTAMP,
    rm_owner          TEXT
);

INSERT INTO deals VALUES
('DEAL-1001', 'Acme Pension Trust',         'PensionFund',     'Custody,FundAdmin',                15000,  'won',      4.2, '2025-08-15', 'State Street',     NULL,                                       '2025-05-20 09:00:00', 'rm.smith@bny.com'),
('DEAL-1002', 'Beta Asset Management',       'AssetManager',    'Custody,FundAdmin,MiddleOffice',   42000,  'won',      3.5, '2025-10-02', 'Northern Trust',   NULL,                                       '2025-07-04 10:15:00', 'rm.jones@bny.com'),
('DEAL-1003', 'Gamma Insurance Group',       'Insurance',       'Custody,AssetServicing',           28000,  'won',      4.8, '2025-11-20', 'JPMorgan',         NULL,                                       '2025-08-30 14:00:00', 'rm.smith@bny.com'),
('DEAL-1004', 'Delta University Endowment',  'Endowment',       'Custody,FundAdmin',                 4500,  'won',      6.0, '2025-09-10', 'Northern Trust',   NULL,                                       '2025-06-15 11:30:00', 'rm.patel@bny.com'),
('DEAL-1005', 'Epsilon Pension System',      'PensionFund',     'Custody,FundAdmin,MiddleOffice',   85000,  'won',      3.0, '2026-02-12', 'State Street',     NULL,                                       '2025-11-08 08:30:00', 'rm.jones@bny.com'),
('DEAL-1006', 'Zeta Hedge Capital',          'AssetManager',    'FundAdmin,MiddleOffice',            6500,  'won',      8.5, '2026-01-25', 'SS&C',             NULL,                                       '2025-10-20 13:45:00', 'rm.patel@bny.com'),

('DEAL-1007', 'Eta Sovereign Wealth',        'SovereignWealth', 'Custody,AssetServicing',          120000,  'lost',     2.5, '2025-12-05', 'JPMorgan',         'price-only — competitor 50bps under',     '2025-09-01 15:00:00', 'rm.smith@bny.com'),
('DEAL-1008', 'Theta Pension',                'PensionFund',     'FundAdmin',                         8500,  'lost',     7.2, '2025-10-30', 'Northern Trust',   'incumbent retained',                       '2025-08-15 09:30:00', 'rm.patel@bny.com'),
('DEAL-1009', 'Iota Mutual Insurance',        'Insurance',       'Custody,FundAdmin',                12000,  'lost',     4.5, '2026-01-10', 'State Street',     'capability gap — APAC custody depth',     '2025-10-25 10:00:00', 'rm.jones@bny.com'),
('DEAL-1010', 'Kappa Family Office',          'AssetManager',    'Custody',                           1200,  'lost',     9.0, '2025-09-22', 'Northern Trust',   'too small for our service tier',          '2025-07-30 16:20:00', 'rm.patel@bny.com'),

('DEAL-1011', 'Lambda Pension Fund',          'PensionFund',     'Custody,FundAdmin,MiddleOffice',   34000,  'proposal', 3.8, '2026-06-30', 'State Street',     NULL,                                       '2026-04-15 09:00:00', 'rm.smith@bny.com'),
('DEAL-1012', 'Mu Asset Management Ltd',      'AssetManager',    'FundAdmin,MiddleOffice',           18500,  'proposal', 5.0, '2026-07-15', 'SS&C',             NULL,                                       '2026-04-28 11:30:00', 'rm.jones@bny.com')
ON CONFLICT (id) DO NOTHING;

-------------------------------------------------------------------------------
-- Cost-to-serve unit costs (owner-maintained per spec §1 Implication 4 + §5 Surface 3)
-------------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS unit_costs (
    id              INTEGER PRIMARY KEY,
    service_line    TEXT NOT NULL,
    component       TEXT NOT NULL,
    unit_cost_usd   NUMERIC NOT NULL,
    unit_basis      TEXT NOT NULL,         -- per_account_month, per_transaction, per_NAV_strike, etc.
    last_reviewed   DATE NOT NULL,
    owner           TEXT NOT NULL
);

INSERT INTO unit_costs VALUES
(1,  'Custody',         'Account servicing (developed markets)',     12.50, 'per_account_month',          '2026-04-01', 'custody.lead@bny.com'),
(2,  'Custody',         'Account servicing (emerging markets)',      28.00, 'per_account_month',          '2026-04-01', 'custody.lead@bny.com'),
(3,  'Custody',         'Trade settlement (developed markets)',       2.10, 'per_transaction',            '2026-04-01', 'custody.lead@bny.com'),
(4,  'Custody',         'Trade settlement (emerging markets)',        4.50, 'per_transaction',            '2025-10-15', 'custody.lead@bny.com'),
(5,  'Custody',         'Corporate action processing',                3.75, 'per_event',                  '2026-04-01', 'custody.lead@bny.com'),

(6,  'AssetServicing',  'NAV strike (single-class fund)',            85.00, 'per_NAV_strike',             '2026-03-20', 'as.lead@bny.com'),
(7,  'AssetServicing',  'NAV strike (multi-class fund, per class)',  18.00, 'per_share_class_strike',     '2026-03-20', 'as.lead@bny.com'),
(8,  'AssetServicing',  'Investor transfer agency',                   2.40, 'per_investor_record_month',  '2025-09-30', 'as.lead@bny.com'),

(9,  'FundAdmin',       'NAV strike (single-class fund)',            95.00, 'per_NAV_strike',             '2026-04-15', 'fa.lead@bny.com'),
(10, 'FundAdmin',       'NAV strike (multi-class fund, per class)',  22.00, 'per_share_class_strike',     '2026-04-15', 'fa.lead@bny.com'),
(11, 'FundAdmin',       'Audit support liaison',                    180.00, 'per_hour',                   '2026-04-15', 'fa.lead@bny.com'),
(12, 'FundAdmin',       'Annual financial statements preparation',  4500.00, 'per_fund_per_year',         '2026-04-15', 'fa.lead@bny.com'),

(13, 'MiddleOffice',    'Trade reconciliation',                       0.85, 'per_trade',                  '2026-04-05', 'mo.lead@bny.com'),
(14, 'MiddleOffice',    'FX trade reconciliation',                    1.15, 'per_FX_trade',               '2026-04-05', 'mo.lead@bny.com'),
(15, 'MiddleOffice',    'Reconciliation break investigation',        45.00, 'per_break_resolved',         '2026-04-05', 'mo.lead@bny.com')
ON CONFLICT (id) DO NOTHING;
