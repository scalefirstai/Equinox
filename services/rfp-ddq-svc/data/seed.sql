-- Equinox walking-skeleton seed.
-- Idempotent overall: ddq_chunks + unit_costs use CREATE IF NOT EXISTS + INSERT ON CONFLICT;
-- deal-related tables (deals, fee_lines, complexity_subscores, reference_deals) are
-- DROP+RECREATE on every startup because the schema evolves with the prototype data shapes.
-- Real production schemas land in S3 Iceberg / Postgres / OpenSearch (spec §4 + §11 row 11).

-------------------------------------------------------------------------------
-- DDQ corpus (stable shape)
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
-- Cost-to-serve unit costs (stable shape)
-------------------------------------------------------------------------------

CREATE TABLE IF NOT EXISTS unit_costs (
    id              INTEGER PRIMARY KEY,
    service_line    TEXT NOT NULL,
    component       TEXT NOT NULL,
    unit_cost_usd   NUMERIC NOT NULL,
    unit_basis      TEXT NOT NULL,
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

-------------------------------------------------------------------------------
-- Deals + Fee lines + Complexity + Reference deals
-- Shapes adopted from docs/requirements/ux/pricing-workbench.jsx (spec §11 row 13).
-- DROP+RECREATE on every startup because schema evolves with the mockup.
-------------------------------------------------------------------------------

DROP TABLE IF EXISTS fee_lines;
DROP TABLE IF EXISTS complexity_subscores;
DROP TABLE IF EXISTS reference_deals;
DROP TABLE IF EXISTS deals;

CREATE TABLE deals (
    id              TEXT PRIMARY KEY,
    client          TEXT NOT NULL,
    segment         TEXT NOT NULL,        -- Alts | AO | BBDI | IM
    lead            TEXT NOT NULL,        -- RM username
    deal_type       TEXT NOT NULL,        -- New Business | Additional Business
    status          TEXT NOT NULL,        -- Pricing Issued | In Progress | (others)
    aum_usd_m       NUMERIC NOT NULL,
    ftes            INTEGER NOT NULL,
    products        INTEGER NOT NULL,
    activities      INTEGER NOT NULL
);

INSERT INTO deals VALUES
('2026S-080892',     'Northwind Capital',     'Alts', 'steven.lake',     'New Business',        'Pricing Issued', 4200, 18, 6, 142),
('2026S-079211',     'Pinegrove Asset Mgmt',  'AO',   'rex.dendingeri',  'Additional Business', 'Pricing Issued', 1850,  9, 4,  67),
('2026S-080610',     'Halberd Wealth',        'BBDI', 'sofya.marcus',    'New Business',        'In Progress',     720,  6, 3,  41),
('2026S-078819',     'Cardinal Strategies',   'Alts', 'max.newman',      'New Business',        'Pricing Issued', 3100, 14, 5,  98),
('2026S-079312',     'Meridian Funds',        'BBDI', 'joseph.stewart',  'Additional Business', 'Pricing Issued', 8400, 22, 7, 184),
('2022OPPTY-521319', 'Ashfield Holdings',     'BBDI', 'marko.reimer',    'New Business',        'In Progress',    1200,  8, 4,  73);

CREATE TABLE fee_lines (
    id              INTEGER PRIMARY KEY,
    deal_id         TEXT NOT NULL,
    line_seq        INTEGER NOT NULL,     -- ordering within deal
    product         TEXT NOT NULL,
    category        TEXT NOT NULL,
    activity        TEXT NOT NULL,
    fee_type        TEXT NOT NULL,        -- Mandatory | Voluntary | Pass Through
    rate_type       TEXT NOT NULL,        -- bps | USD | EUR
    floor_rate      NUMERIC NOT NULL,
    std_rate        NUMERIC NOT NULL,
    proposed_rate   NUMERIC NOT NULL,
    volume          NUMERIC NOT NULL,
    fees_usd_k      NUMERIC NOT NULL      -- annualized fee revenue, in $thousands
);

-- 18 canonical fee-line templates from the prototype's deal 2026S-080892.
-- Each deal materializes a per-deal subset (by line_count) with a per-deal scale
-- applied to volume + fees. Cross join + WHERE filter gives a compact, deterministic
-- expansion (~76 rows total across the 6 deals).
INSERT INTO fee_lines (id, deal_id, line_seq, product, category, activity, fee_type, rate_type, floor_rate, std_rate, proposed_rate, volume, fees_usd_k)
SELECT
    ROW_NUMBER() OVER (ORDER BY d.deal_order, b.line_seq) AS id,
    d.deal_id,
    b.line_seq,
    b.product, b.category, b.activity, b.fee_type, b.rate_type,
    b.floor_rate, b.std_rate, b.proposed_rate,
    ROUND(b.volume * d.scale, 0) AS volume,
    ROUND(b.fees_usd_k * d.scale, 0) AS fees_usd_k
FROM (VALUES
    ( 1, 'Fund Accounting', 'NAV Production',     'Daily NAV Calculation',    'Mandatory',    'bps',     0.8,     1.5,     1.1,  4200,  462),
    ( 2, 'Fund Accounting', 'NAV Production',     'Estimate NAV',             'Mandatory',    'USD',  5000.0, 12000.0,  9000.0,    12,  108),
    ( 3, 'Fund Accounting', 'Reconciliation',     'Cash Reconciliation',      'Mandatory',    'USD',   800.0,  1500.0,  1100.0,   252,  277),
    ( 4, 'Custody',         'Safekeeping',        'Account Maintenance',      'Mandatory',    'bps',     0.3,     0.6,    0.45,  4200,  189),
    ( 5, 'Custody',         'Settlement',         'SWIFT Messages',           'Pass Through', 'USD',     2.5,     4.0,     3.2, 18400,   59),
    ( 6, 'Custody',         'Settlement',         'Trade Settlement DTC',     'Mandatory',    'USD',     8.0,    15.0,    11.0,  8200,   90),
    ( 7, 'Middle Office',   'Trade Support',      'Trade Capture',            'Voluntary',    'USD',     6.0,    12.0,     9.0,  8200,   74),
    ( 8, 'Middle Office',   'Collateral Mgmt',    'OTC Margin Calls',         'Voluntary',    'USD',    75.0,   150.0,   110.0,   480,   53),
    ( 9, 'Performance',     'Reporting',          'GIPS Composite',           'Voluntary',    'USD', 18000.0, 35000.0, 24000.0,     4,   96),
    (10, 'Reg Reporting',   'AIFMD',              'Annex IV Filing',          'Mandatory',    'EUR',  8000.0, 18000.0, 14000.0,     4,   60),
    (11, 'Reg Reporting',   'Form PF',            'Quarterly Form PF',        'Mandatory',    'USD', 12000.0, 25000.0, 19000.0,     4,   76),
    (12, 'Tax Services',    'US 1099',            'Form 1099 Generation',     'Pass Through', 'USD',     8.0,    15.0,    11.0,  2400,   26),
    (13, 'Transfer Agency', 'Investor Servicing', 'Subscription Processing',  'Mandatory',    'USD',    45.0,    95.0,    68.0,  1200,   82),
    (14, 'Transfer Agency', 'Investor Servicing', 'Redemption Processing',    'Mandatory',    'USD',    45.0,    95.0,    68.0,   980,   67),
    (15, 'Transfer Agency', 'AML/KYC',            'Investor KYC Refresh',     'Mandatory',    'USD',   120.0,   220.0,   165.0,   340,   56),
    (16, 'Reg Reporting',   'Form PF',            'PF Section 4',             'Voluntary',    'USD',  6000.0, 14000.0, 10000.0,     4,   40),
    (17, 'Custody',         'Income Collection',  'Coupon Processing',        'Pass Through', 'bps',     0.2,     0.4,     0.3,  1800,   54),
    (18, 'Performance',     'Attribution',        'Brinson Attribution',      'Voluntary',    'USD',  8000.0, 18000.0, 13000.0,    12,  156)
) AS b(line_seq, product, category, activity, fee_type, rate_type, floor_rate, std_rate, proposed_rate, volume, fees_usd_k)
CROSS JOIN (VALUES
    ('2026S-080892',     1, 1.00, 18),
    ('2026S-079211',     2, 0.44, 10),
    ('2026S-080610',     3, 0.17,  6),
    ('2026S-078819',     4, 0.74, 14),
    ('2026S-079312',     5, 2.00, 18),
    ('2022OPPTY-521319', 6, 0.29, 10)
) AS d(deal_id, deal_order, scale, line_count)
WHERE b.line_seq <= d.line_count;

CREATE TABLE complexity_subscores (
    deal_id           TEXT PRIMARY KEY,
    instrument        INTEGER NOT NULL,
    valuation         INTEGER NOT NULL,
    regulatory        INTEGER NOT NULL,
    operational       INTEGER NOT NULL,
    data_interface    INTEGER NOT NULL,
    change_velocity   INTEGER NOT NULL
);

INSERT INTO complexity_subscores VALUES
('2026S-080892',     78, 65, 82, 71, 58, 44),
('2026S-079211',     42, 38, 51, 47, 62, 35),
('2026S-080610',     35, 28, 41, 38, 31, 52),
('2026S-078819',     71, 58, 67, 63, 49, 41),
('2026S-079312',     84, 79, 88, 81, 72, 38),
('2022OPPTY-521319', 51, 45, 58, 49, 41, 47);

CREATE TABLE reference_deals (
    id          TEXT PRIMARY KEY,
    client      TEXT NOT NULL,
    similarity  NUMERIC NOT NULL,
    won         BOOLEAN NOT NULL,
    final_bps   NUMERIC NOT NULL,
    complexity  INTEGER NOT NULL,
    ftes        INTEGER NOT NULL
);

INSERT INTO reference_deals VALUES
('2024S-031142', 'Comparable A', 0.94, TRUE,  4.2, 74, 17),
('2023S-067881', 'Comparable B', 0.91, TRUE,  4.6, 78, 19),
('2024S-014520', 'Comparable C', 0.88, FALSE, 5.1, 72, 16),
('2023S-091203', 'Comparable D', 0.85, TRUE,  4.0, 81, 20),
('2025S-008844', 'Comparable E', 0.82, FALSE, 5.4, 76, 18);
