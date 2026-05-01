'use client';

import { useEffect, useMemo, useState } from 'react';
import type { CSSProperties, FormEvent } from 'react';

type Section =
  | 'overview'
  | 'register'
  | 'transfer'
  | 'map'
  | 'records'
  | 'wallet'
  | 'activity';

type ParcelStatus =
  | 'Draft'
  | 'Submitted'
  | 'Under Review'
  | 'Manual Review'
  | 'Transfer Pending'
  | 'Transferred'
  | 'Flagged';

type LandRecord = {
  id: string;
  title: string;
  parcelId: string;
  region: string;
  district: string;
  community: string;
  ownerName: string;
  ownerPhone: string;
  ownerEmail: string;
  ghanaCard: string;
  address: string;
  acreage: string;
  usageType: string;
  tenure: string;
  boundaries: string;
  coordinates: string;
  status: ParcelStatus;
  stage: string;
  documents: string[];
  notes?: string;
  transferTo?: string;
  transferSignature?: string;
  createdAt: string;
};

type TransferRequest = {
  id: string;
  parcelId: string;
  fromOwner: string;
  toOwner: string;
  toGhanaCard: string;
  toPhone: string;
  reason: string;
  walletAddress: string;
  walletVerified: boolean;
  docs: string[];
  signature?: string;
  status: 'Signed' | 'Queued for Review' | 'Completed';
  createdAt: string;
};

type ActivityItem = {
  id: string;
  title: string;
  detail: string;
  time: string;
};

type RegistrationForm = {
  title: string;
  parcelId: string;
  region: string;
  district: string;
  community: string;
  ownerName: string;
  ownerPhone: string;
  ownerEmail: string;
  ghanaCard: string;
  address: string;
  acreage: string;
  usageType: string;
  tenure: string;
  boundaries: string;
  coordinates: string;
  notes: string;
};

type TransferForm = {
  parcelId: string;
  currentOwner: string;
  newOwner: string;
  newGhanaCard: string;
  newPhone: string;
  reason: string;
};

declare global {
  interface Window {
    ethereum?: {
      request: (args: { method: string; params?: unknown[] }) => Promise<unknown>;
      on?: (event: string, handler: (...args: any[]) => void) => void;
      removeListener?: (event: string, handler: (...args: any[]) => void) => void;
    };
  }
}

const EMPTY_REGISTRATION: RegistrationForm = {
  title: '',
  parcelId: '',
  region: 'Greater Accra',
  district: '',
  community: '',
  ownerName: '',
  ownerPhone: '',
  ownerEmail: '',
  ghanaCard: '',
  address: '',
  acreage: '',
  usageType: 'Residential',
  tenure: 'Customary',
  boundaries: '',
  coordinates: '',
  notes: '',
};

const EMPTY_TRANSFER: TransferForm = {
  parcelId: '',
  currentOwner: '',
  newOwner: '',
  newGhanaCard: '',
  newPhone: '',
  reason: '',
};

const STORAGE_KEYS = {
  lastWallet: 'land_registry_last_wallet_v1',
  records: 'land_registry_records_v1',
  transfers: 'land_registry_transfers_v1',
};

// ── Seed data shown on first load ────────────────────────────────────
const SEED_RECORDS: LandRecord[] = [
  {
    id: 'record-seed-001',
    title: 'Residential Plot at East Legon',
    parcelId: 'GA-EL-120',
    region: 'Greater Accra',
    district: 'Ayawaso East',
    community: 'East Legon',
    ownerName: 'Kwame Mensah',
    ownerPhone: '+233244001122',
    ownerEmail: 'kwame@example.com',
    ghanaCard: 'GHA-000111222-1',
    address: 'Plot 12, East Legon Hills',
    acreage: '0.5',
    usageType: 'Residential',
    tenure: 'Freehold',
    boundaries: 'North: Road, South: Fence, East: Plot 13, West: Plot 11',
    coordinates: '5.6372° N, 0.1628° W',
    status: 'Under Review',
    stage: 'Documents verified, awaiting commission sign-off',
    documents: ['title_deed.pdf', 'survey_plan.pdf'],
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 5).toISOString(),
  },
  {
    id: 'record-seed-002',
    title: 'Commercial Land — Kumasi Adum',
    parcelId: 'AS-AD-045',
    region: 'Ashanti',
    district: 'Kumasi Metro',
    community: 'Adum',
    ownerName: 'Abena Boateng',
    ownerPhone: '+233200334455',
    ownerEmail: 'abena@example.com',
    ghanaCard: 'GHA-000333444-2',
    address: 'Lot 7, Adum Commercial Zone',
    acreage: '1.2',
    usageType: 'Commercial',
    tenure: 'Leasehold',
    boundaries: 'North: Kejetia Road, South: Rear fence, East: Bank premises, West: Market alley',
    coordinates: '6.6885° N, 1.6244° W',
    status: 'Submitted',
    stage: 'Queued for manual review',
    documents: ['conveyance.pdf', 'id_copy.jpg'],
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 2).toISOString(),
  },
  {
    id: 'record-seed-003',
    title: 'Agricultural Land — Volta Region',
    parcelId: 'VR-HH-009',
    region: 'Volta',
    district: 'Ho Municipal',
    community: 'Hohoe',
    ownerName: 'Kofi Asante',
    ownerPhone: '+233277889900',
    ownerEmail: '',
    ghanaCard: 'GHA-000555666-3',
    address: 'Farm Road, Hohoe North',
    acreage: '4.8',
    usageType: 'Agricultural',
    tenure: 'Customary',
    boundaries: 'Bounded by river to the north, footpath to the east',
    coordinates: '7.1530° N, 0.4740° E',
    status: 'Transferred',
    stage: 'Transfer marked as completed',
    documents: ['family_head_consent.pdf', 'survey_map.pdf'],
    transferTo: 'Ama Owusu',
    createdAt: new Date(Date.now() - 1000 * 60 * 60 * 24 * 14).toISOString(),
  },
];

function uid(prefix = 'id') {
  return `${prefix}-${Math.random().toString(36).slice(2, 10)}-${Date.now().toString(36)}`;
}

function normalizeAddress(value: string) {
  return value.trim().toLowerCase();
}

function formatTime(value: string) {
  try {
    return new Date(value).toLocaleString(undefined, {
      year: 'numeric', month: 'short', day: 'numeric',
      hour: '2-digit', minute: '2-digit',
    });
  } catch {
    return value;
  }
}

function statusClass(status: ParcelStatus): CSSProperties {
  switch (status) {
    case 'Submitted':      return styles.badgeBlue;
    case 'Under Review':   return styles.badgeSky;
    case 'Manual Review':  return styles.badgeIndigo;
    case 'Transfer Pending': return styles.badgeAmber;
    case 'Transferred':    return styles.badgeGreen;
    case 'Flagged':        return styles.badgeRed;
    default:               return styles.badgeSlate;
  }
}

// ── Persist to localStorage ──────────────────────────────────────────
function persistRecords(records: LandRecord[]) {
  try { localStorage.setItem(STORAGE_KEYS.records, JSON.stringify(records)); } catch {}
}
function persistTransfers(transfers: TransferRequest[]) {
  try { localStorage.setItem(STORAGE_KEYS.transfers, JSON.stringify(transfers)); } catch {}
}
function loadPersistedRecords(): LandRecord[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.records);
    if (!raw) return SEED_RECORDS;
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) && parsed.length > 0 ? parsed : SEED_RECORDS;
  } catch { return SEED_RECORDS; }
}
function loadPersistedTransfers(): TransferRequest[] {
  try {
    const raw = localStorage.getItem(STORAGE_KEYS.transfers);
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch { return []; }
}

// ════════════════════════════════════════════════════════════════════
export default function App() {
  const [activeSection, setActiveSection] = useState<Section>('overview');
  const [records, setRecords] = useState<LandRecord[]>([]);
  const [transfers, setTransfers] = useState<TransferRequest[]>([]);
  const [activities, setActivities] = useState<ActivityItem[]>([]);
  const [selectedParcelId, setSelectedParcelId] = useState('');
  const [selectedRecord, setSelectedRecord] = useState<LandRecord | null>(null);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'All' | ParcelStatus>('All');
  const [loading, setLoading] = useState(true);
  const [savingRecord, setSavingRecord] = useState(false);
  const [savingTransfer, setSavingTransfer] = useState(false);

  const [connectedWalletAddress, setConnectedWalletAddress] = useState('');
  const [manualWalletAddress, setManualWalletAddress] = useState('');
  const [walletProofSignature, setWalletProofSignature] = useState('');
  const [walletProofMessage, setWalletProofMessage] = useState('');
  const [walletVerificationStatus, setWalletVerificationStatus] = useState<
    'Disconnected' | 'Connected' | 'No Wallet Detected' | 'Connecting' | 'Not verified' | 'Verified' | 'Mismatch'
  >('Disconnected');
  const [chainId, setChainId] = useState('');
  const [notice, setNotice] = useState<{ msg: string; type: 'success' | 'error' | 'info' } | null>(null);

  const [registration, setRegistration] = useState<RegistrationForm>(EMPTY_REGISTRATION);
  const [registrationFiles, setRegistrationFiles] = useState<File[]>([]);
  const [transfer, setTransfer] = useState<TransferForm>(EMPTY_TRANSFER);
  const [transferFiles, setTransferFiles] = useState<File[]>([]);

  // ── Bootstrap ─────────────────────────────────────────────────────
  useEffect(() => {
    const persisted = loadPersistedRecords();
    const persistedTransfers = loadPersistedTransfers();
    setRecords(persisted);
    setTransfers(persistedTransfers);
    if (persisted.length > 0) {
      setSelectedParcelId(persisted[0].parcelId);
      setSelectedRecord(persisted[0]);
    }
    setLoading(false);
    loadWalletFromStorage();
    loadWalletFromBrowser();
  }, []);

  useEffect(() => {
    if (!selectedParcelId) { setSelectedRecord(null); return; }
    const found = records.find((r) => r.parcelId === selectedParcelId) ?? null;
    setSelectedRecord(found);
  }, [records, selectedParcelId]);

  // MetaMask listeners
  useEffect(() => {
    if (typeof window === 'undefined' || !window.ethereum) return;
    const onAccounts = (accounts: string[]) => {
      const addr = accounts?.[0] ?? '';
      setConnectedWalletAddress(addr);
      setWalletVerificationStatus(addr ? 'Connected' : 'Disconnected');
      if (addr) localStorage.setItem(STORAGE_KEYS.lastWallet, addr);
    };
    const onChain = (id: string) => setChainId(id);
    window.ethereum.on?.('accountsChanged', onAccounts);
    window.ethereum.on?.('chainChanged', onChain);
    return () => {
      window.ethereum?.removeListener?.('accountsChanged', onAccounts);
      window.ethereum?.removeListener?.('chainChanged', onChain);
    };
  }, []);

  useEffect(() => {
    if (manualWalletAddress.trim()) {
      setWalletVerificationStatus((c) => (c === 'Verified' ? 'Not verified' : c));
      setWalletProofSignature('');
      setWalletProofMessage('');
    }
  }, [manualWalletAddress]);

  // ── Derived ───────────────────────────────────────────────────────
  const filteredRecords = useMemo(() => {
    const term = search.trim().toLowerCase();
    return records.filter((r) => {
      const matchStatus = statusFilter === 'All' || r.status === statusFilter;
      const matchSearch = !term || [r.title, r.parcelId, r.ownerName, r.ownerPhone,
        r.ownerEmail, r.ghanaCard, r.region, r.district, r.community, r.status]
        .join(' ').toLowerCase().includes(term);
      return matchStatus && matchSearch;
    });
  }, [records, search, statusFilter]);

  const stats = useMemo(() => ({
    total: records.length,
    submitted: records.filter((r) => r.status === 'Submitted').length,
    review: records.filter((r) => ['Under Review','Manual Review','Transfer Pending'].includes(r.status)).length,
    transferred: records.filter((r) => r.status === 'Transferred').length,
  }), [records]);

  const selectedTransferHistory = useMemo(
    () => transfers.filter((t) => t.parcelId === selectedParcelId),
    [transfers, selectedParcelId]
  );

  const mapTiles = useMemo(
    () => (filteredRecords.length ? filteredRecords : records).slice(0, 12),
    [filteredRecords, records]
  );

  // ── Helpers ───────────────────────────────────────────────────────
  function addActivity(title: string, detail: string) {
    setActivities((c) => [{ id: uid('act'), title, detail, time: new Date().toISOString() }, ...c]);
  }

  function flash(msg: string, type: 'success' | 'error' | 'info' = 'info') {
    setNotice({ msg, type });
    window.setTimeout(() => setNotice(null), 3500);
  }

  function updateRegistration<K extends keyof RegistrationForm>(field: K, value: RegistrationForm[K]) {
    setRegistration((c) => ({ ...c, [field]: value }));
  }

  function updateTransfer<K extends keyof TransferForm>(field: K, value: TransferForm[K]) {
    setTransfer((c) => ({ ...c, [field]: value }));
  }

  // ── Wallet ────────────────────────────────────────────────────────
  function loadWalletFromStorage() {
    const saved = typeof window !== 'undefined' ? localStorage.getItem(STORAGE_KEYS.lastWallet) : null;
    if (saved) setManualWalletAddress(saved);
  }

  async function loadWalletFromBrowser() {
    if (typeof window === 'undefined' || !window.ethereum) {
      setWalletVerificationStatus('No Wallet Detected'); return;
    }
    try {
      const accounts = (await window.ethereum.request({ method: 'eth_accounts' })) as string[];
      const chain = (await window.ethereum.request({ method: 'eth_chainId' })) as string;
      const addr = accounts?.[0] ?? '';
      setConnectedWalletAddress(addr);
      setChainId(chain ?? '');
      setWalletVerificationStatus(addr ? 'Connected' : 'Disconnected');
      if (addr && !manualWalletAddress.trim()) setManualWalletAddress(addr);
    } catch { setWalletVerificationStatus('Disconnected'); }
  }

  async function connectWallet() {
    if (typeof window === 'undefined' || !window.ethereum) {
      setWalletVerificationStatus('No Wallet Detected');
      flash('MetaMask is not installed in this browser.', 'error'); return;
    }
    try {
      setWalletVerificationStatus('Connecting');
      const accounts = (await window.ethereum.request({ method: 'eth_requestAccounts' })) as string[];
      const chain = (await window.ethereum.request({ method: 'eth_chainId' })) as string;
      const addr = accounts?.[0] ?? '';
      setConnectedWalletAddress(addr);
      setChainId(chain ?? '');
      setWalletVerificationStatus(addr ? 'Connected' : 'Disconnected');
      if (addr) {
        localStorage.setItem(STORAGE_KEYS.lastWallet, addr);
        if (!manualWalletAddress.trim()) setManualWalletAddress(addr);
        addActivity('Wallet connected', `${addr.slice(0, 6)}...${addr.slice(-4)} connected.`);
        flash('Wallet connected.', 'success');
      }
    } catch (err: any) {
      setWalletVerificationStatus('Disconnected');
      flash(err?.message ?? 'Wallet connection cancelled.', 'error');
    }
  }

  async function verifyWalletOwnership() {
    const walletToVerify = manualWalletAddress.trim();
    if (!walletToVerify) { flash('Paste a wallet address first.', 'error'); return; }
    if (typeof window === 'undefined' || !window.ethereum) {
      setWalletVerificationStatus('No Wallet Detected');
      flash('MetaMask is not installed.', 'error'); return;
    }
    try {
      setWalletVerificationStatus('Connecting');
      const accounts = (await window.ethereum.request({ method: 'eth_requestAccounts' })) as string[];
      const account = accounts?.[0] ?? '';
      const chain = (await window.ethereum.request({ method: 'eth_chainId' })) as string;
      setConnectedWalletAddress(account);
      setChainId(chain ?? '');
      if (!account || normalizeAddress(account) !== normalizeAddress(walletToVerify)) {
        setWalletVerificationStatus('Mismatch');
        setWalletProofSignature(''); setWalletProofMessage('');
        flash('Connected MetaMask account does not match the pasted address.', 'error'); return;
      }
      const message = `Land registry wallet ownership verification\nAddress: ${walletToVerify}\nTime: ${new Date().toISOString()}`;
      const signature = (await window.ethereum.request({ method: 'personal_sign', params: [message, account] })) as string;
      setWalletProofMessage(message);
      setWalletProofSignature(String(signature));
      setWalletVerificationStatus('Verified');
      localStorage.setItem(STORAGE_KEYS.lastWallet, walletToVerify);
      addActivity('Wallet verified', `${walletToVerify.slice(0, 6)}...${walletToVerify.slice(-4)} verified.`);
      flash('Wallet ownership verified.', 'success');
    } catch (err: any) {
      setWalletVerificationStatus('Disconnected');
      flash(err?.message ?? 'Wallet verification cancelled.', 'error');
    }
  }

  async function signMessage(message: string) {
    if (!connectedWalletAddress || typeof window === 'undefined' || !window.ethereum)
      throw new Error('Connect MetaMask first.');
    return String(await window.ethereum.request({ method: 'personal_sign', params: [message, connectedWalletAddress] }));
  }

  // ── Register land (frontend save) ─────────────────────────────────
  async function submitRegistration(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const required = [
      registration.title, registration.parcelId, registration.region,
      registration.district, registration.community, registration.ownerName,
      registration.ownerPhone, registration.ghanaCard, registration.address,
      registration.acreage, registration.usageType, registration.tenure,
      registration.boundaries, registration.coordinates,
    ];

    if (required.some((v) => v.trim() === '')) {
      flash('Please fill in all required fields.', 'error'); return;
    }
    if (records.some((r) => r.parcelId.toLowerCase() === registration.parcelId.trim().toLowerCase())) {
      flash('A record with this Parcel ID already exists.', 'error'); return;
    }
    if (registrationFiles.length === 0) {
      flash('Attach at least one land document.', 'error'); return;
    }

    setSavingRecord(true);

    // Simulate a short save delay so it feels real
    await new Promise((resolve) => setTimeout(resolve, 900));

    const newRecord: LandRecord = {
      id: uid('record'),
      title: registration.title.trim(),
      parcelId: registration.parcelId.trim(),
      region: registration.region.trim(),
      district: registration.district.trim(),
      community: registration.community.trim(),
      ownerName: registration.ownerName.trim(),
      ownerPhone: registration.ownerPhone.trim(),
      ownerEmail: registration.ownerEmail.trim(),
      ghanaCard: registration.ghanaCard.trim(),
      address: registration.address.trim(),
      acreage: registration.acreage.trim(),
      usageType: registration.usageType.trim(),
      tenure: registration.tenure.trim(),
      boundaries: registration.boundaries.trim(),
      coordinates: registration.coordinates.trim(),
      status: 'Submitted',
      stage: 'Queued for manual review',
      documents: registrationFiles.map((f) => f.name),
      notes: registration.notes.trim() || undefined,
      createdAt: new Date().toISOString(),
    };

    const updated = [newRecord, ...records];
    setRecords(updated);
    persistRecords(updated);

    setSelectedParcelId(newRecord.parcelId);
    setSelectedRecord(newRecord);
    addActivity('Land registered', `${newRecord.parcelId} — "${newRecord.title}" saved to registry.`);
    flash(`✓ "${newRecord.title}" has been saved to the land registry.`, 'success');

    setRegistration(EMPTY_REGISTRATION);
    setRegistrationFiles([]);
    setSavingRecord(false);
    setActiveSection('records');
  }

  // ── Transfer land (frontend save) ─────────────────────────────────
  async function submitTransfer(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();

    const walletToUse = manualWalletAddress.trim();
    if (!walletToUse) {
      flash('Paste a wallet address before saving the transfer.', 'error'); return;
    }
    const required = [transfer.parcelId, transfer.currentOwner, transfer.newOwner, transfer.newGhanaCard, transfer.newPhone, transfer.reason];
    if (required.some((v) => v.trim() === '')) {
      flash('Please fill in all transfer fields.', 'error'); return;
    }
    if (transferFiles.length === 0) {
      flash('Attach transfer documents.', 'error'); return;
    }
    if (!records.some((r) => r.parcelId === transfer.parcelId.trim())) {
      flash('No land record found with that Parcel ID.', 'error'); return;
    }

    setSavingTransfer(true);
    await new Promise((resolve) => setTimeout(resolve, 900));

    const isVerified =
      walletVerificationStatus === 'Verified' &&
      normalizeAddress(walletToUse) === normalizeAddress(connectedWalletAddress) &&
      walletProofSignature.trim().length > 0;

    const request: TransferRequest = {
      id: uid('transfer'),
      parcelId: transfer.parcelId.trim(),
      fromOwner: transfer.currentOwner.trim(),
      toOwner: transfer.newOwner.trim(),
      toGhanaCard: transfer.newGhanaCard.trim(),
      toPhone: transfer.newPhone.trim(),
      reason: transfer.reason.trim(),
      walletAddress: walletToUse,
      walletVerified: isVerified,
      docs: transferFiles.map((f) => f.name),
      signature: isVerified ? walletProofSignature : undefined,
      status: isVerified ? 'Signed' : 'Queued for Review',
      createdAt: new Date().toISOString(),
    };

    const updatedTransfers = [request, ...transfers];
    setTransfers(updatedTransfers);
    persistTransfers(updatedTransfers);

    const updatedRecords = records.map((r) =>
      r.parcelId === request.parcelId
        ? {
            ...r,
            status: 'Transfer Pending' as ParcelStatus,
            stage: isVerified
              ? 'Signed transfer awaiting commission review'
              : 'Transfer queued — manual wallet entry, pending verification',
            transferTo: request.toOwner,
            transferSignature: request.signature,
          }
        : r
    );
    setRecords(updatedRecords);
    persistRecords(updatedRecords);

    addActivity(
      'Transfer saved',
      isVerified
        ? `${request.parcelId}: signed transfer to ${request.toOwner} saved.`
        : `${request.parcelId}: transfer to ${request.toOwner} queued for review.`
    );
    flash(
      isVerified
        ? `✓ Transfer for ${request.parcelId} signed and saved.`
        : `✓ Transfer for ${request.parcelId} saved and queued for review.`,
      'success'
    );

    setTransfer(EMPTY_TRANSFER);
    setTransferFiles([]);
    setSavingTransfer(false);
    setActiveSection('records');
  }

  // ── Workflow actions ──────────────────────────────────────────────
  function requestManualReview(parcelId: string) {
    const updated = records.map((r) =>
      r.parcelId === parcelId ? { ...r, status: 'Manual Review' as ParcelStatus, stage: 'Manual review requested' } : r
    );
    setRecords(updated);
    persistRecords(updated);
    addActivity('Manual review requested', `${parcelId} flagged for review.`);
    flash('Manual review requested.', 'info');
  }

  function completeReview(parcelId: string) {
    const updated = records.map((r) =>
      r.parcelId === parcelId
        ? {
            ...r,
            status: (r.status === 'Transfer Pending' ? 'Transferred' : 'Under Review') as ParcelStatus,
            stage: r.status === 'Transfer Pending' ? 'Transfer marked as completed' : 'Review in progress',
          }
        : r
    );
    setRecords(updated);
    persistRecords(updated);
    addActivity('Workflow updated', `${parcelId} moved forward.`);
    flash('Workflow updated.', 'success');
  }

  function deleteRecord(parcelId: string) {
    const updated = records.filter((r) => r.parcelId !== parcelId);
    setRecords(updated);
    persistRecords(updated);
    if (selectedParcelId === parcelId) {
      setSelectedParcelId(updated[0]?.parcelId ?? '');
      setSelectedRecord(updated[0] ?? null);
    }
    addActivity('Record deleted', `${parcelId} removed from registry.`);
    flash(`Record ${parcelId} deleted.`, 'info');
  }

  // ── Render ────────────────────────────────────────────────────────
  const noticeStyle: CSSProperties = notice
    ? {
        ...styles.notice,
        background: notice.type === 'success' ? '#f0fdf4' : notice.type === 'error' ? '#fef2f2' : '#eff6ff',
        borderColor: notice.type === 'success' ? '#bbf7d0' : notice.type === 'error' ? '#fecaca' : '#bfdbfe',
        color: notice.type === 'success' ? '#15803d' : notice.type === 'error' ? '#b91c1c' : '#1e3a8a',
      }
    : styles.notice;

  return (
    <div style={styles.page}>
      {/* ── HERO ───────────────────────────────────────────────────── */}
      <header style={styles.hero}>
        <div style={styles.heroText}>
          <div style={styles.kicker}>Land Registry Dashboard</div>
          <h1 style={styles.title}>Ghana Land Registry</h1>
          <p style={styles.subtitle}>
            Register, manage and transfer land parcels. All records are saved locally and persist across sessions.
          </p>
        </div>

        <div style={styles.heroActions}>
          <button type="button" onClick={connectWallet} style={styles.primaryButton}>
            {walletVerificationStatus === 'Connecting' ? 'Connecting…'
              : connectedWalletAddress ? 'Reconnect MetaMask' : 'Connect MetaMask'}
          </button>
          <div style={styles.metaBox}>
            <div style={styles.metaLabel}>Connected wallet</div>
            <div style={styles.metaValue}>
              {connectedWalletAddress
                ? `${connectedWalletAddress.slice(0, 6)}…${connectedWalletAddress.slice(-4)}`
                : 'Not connected'}
            </div>
          </div>
          <div style={styles.metaBox}>
            <div style={styles.metaLabel}>Records saved</div>
            <div style={styles.metaValue}>{records.length}</div>
          </div>
        </div>
      </header>

      {notice && <div style={noticeStyle}>{notice.msg}</div>}

      {/* ── NAV ────────────────────────────────────────────────────── */}
      <nav style={styles.nav}>
        {(['overview','register','transfer','map','records','wallet','activity'] as Section[]).map((section) => (
          <button
            key={section}
            type="button"
            onClick={() => setActiveSection(section)}
            style={activeSection === section ? styles.navActive : styles.navButton}
          >
            {{
              overview: 'Overview', register: 'Register Land', transfer: 'Transfer Land',
              map: 'Visual Map', records: 'Records', wallet: 'Wallet', activity: 'Activity',
            }[section]}
          </button>
        ))}
      </nav>

      {/* ══════════════════════════════════════════════════════════════
          OVERVIEW
      ══════════════════════════════════════════════════════════════ */}
      {activeSection === 'overview' && (
        <main style={styles.grid2}>
          <section style={styles.panel}>
            <h2 style={styles.panelTitle}>Summary</h2>
            <div style={styles.statsGrid}>
              {[
                { label: 'Total records', value: stats.total },
                { label: 'Submitted', value: stats.submitted },
                { label: 'In review', value: stats.review },
                { label: 'Transferred', value: stats.transferred },
              ].map(({ label, value }) => (
                <div key={label} style={styles.statCard}>
                  <div style={styles.statLabel}>{label}</div>
                  <div style={styles.statValue}>{value}</div>
                </div>
              ))}
            </div>

            <div style={styles.quickActions}>
              <button type="button" onClick={() => setActiveSection('register')} style={styles.secondaryButton}>Register land</button>
              <button type="button" onClick={() => setActiveSection('transfer')} style={styles.secondaryButton}>Transfer land</button>
              <button type="button" onClick={() => setActiveSection('records')} style={styles.secondaryButton}>Open records</button>
            </div>

            {/* Recent activity strip */}
            {activities.length > 0 && (
              <div style={{ marginTop: 24 }}>
                <div style={styles.sectionLabel}>Recent activity</div>
                {activities.slice(0, 3).map((a) => (
                  <div key={a.id} style={styles.activityRow}>
                    <div style={styles.activityDot} />
                    <div>
                      <div style={styles.activityTitle}>{a.title}</div>
                      <div style={styles.activityDetail}>{a.detail}</div>
                    </div>
                    <div style={{ ...styles.activityDetail, marginLeft: 'auto', flexShrink: 0 }}>
                      {formatTime(a.time)}
                    </div>
                  </div>
                ))}
              </div>
            )}
          </section>

          <aside style={styles.panel}>
            <h2 style={styles.panelTitle}>Selected parcel</h2>
            {selectedRecord ? (
              <div style={styles.detailStack}>
                <div style={styles.detailLine}><b>Title:</b> {selectedRecord.title}</div>
                <div style={styles.detailLine}><b>Parcel:</b> {selectedRecord.parcelId}</div>
                <div style={styles.detailLine}><b>Owner:</b> {selectedRecord.ownerName}</div>
                <div style={styles.detailLine}><b>Region:</b> {selectedRecord.region}</div>
                <div style={{ ...styles.detailLine, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <b>Status:</b> <span style={statusClass(selectedRecord.status)}>{selectedRecord.status}</span>
                </div>
                <div style={styles.detailLine}><b>Stage:</b> {selectedRecord.stage}</div>
                <div style={styles.detailLine}><b>Created:</b> {formatTime(selectedRecord.createdAt)}</div>
              </div>
            ) : (
              <p style={{ color: '#64748b', fontSize: 14 }}>No parcel selected.</p>
            )}
          </aside>
        </main>
      )}

      {/* ══════════════════════════════════════════════════════════════
          REGISTER
      ══════════════════════════════════════════════════════════════ */}
      {activeSection === 'register' && (
        <main style={styles.grid2}>
          <section style={styles.panel}>
            <h2 style={styles.panelTitle}>Register land</h2>
            <p style={styles.softNote}>
              Fill in all required fields and attach at least one document. The record will be saved immediately to the registry.
            </p>

            <form onSubmit={submitRegistration} style={styles.formGrid}>
              <div style={styles.field}>
                <label style={styles.label}>Land title *</label>
                <input style={styles.input} value={registration.title}
                  onChange={(e) => updateRegistration('title', e.target.value)}
                  placeholder="Residential plot at East Legon" />
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Parcel ID *</label>
                <input style={styles.input} value={registration.parcelId}
                  onChange={(e) => updateRegistration('parcelId', e.target.value)}
                  placeholder="GA-EL-120" />
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Region *</label>
                <input style={styles.input} value={registration.region}
                  onChange={(e) => updateRegistration('region', e.target.value)} />
              </div>

              <div style={styles.field}>
                <label style={styles.label}>District *</label>
                <input style={styles.input} value={registration.district}
                  onChange={(e) => updateRegistration('district', e.target.value)} />
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Community *</label>
                <input style={styles.input} value={registration.community}
                  onChange={(e) => updateRegistration('community', e.target.value)} />
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Owner name *</label>
                <input style={styles.input} value={registration.ownerName}
                  onChange={(e) => updateRegistration('ownerName', e.target.value)} />
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Owner phone *</label>
                <input style={styles.input} value={registration.ownerPhone}
                  onChange={(e) => updateRegistration('ownerPhone', e.target.value)}
                  placeholder="+233 XX XXX XXXX" />
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Owner email</label>
                <input style={styles.input} value={registration.ownerEmail}
                  onChange={(e) => updateRegistration('ownerEmail', e.target.value)} />
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Ghana Card *</label>
                <input style={styles.input} value={registration.ghanaCard}
                  onChange={(e) => updateRegistration('ghanaCard', e.target.value)}
                  placeholder="GHA-XXXXXXXXX-X" />
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Acreage *</label>
                <input style={styles.input} value={registration.acreage}
                  onChange={(e) => updateRegistration('acreage', e.target.value)}
                  placeholder="e.g. 0.5" />
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Usage type *</label>
                <select style={styles.input} value={registration.usageType}
                  onChange={(e) => updateRegistration('usageType', e.target.value)}>
                  <option>Residential</option><option>Commercial</option>
                  <option>Agricultural</option><option>Mixed Use</option><option>Industrial</option>
                </select>
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Tenure *</label>
                <select style={styles.input} value={registration.tenure}
                  onChange={(e) => updateRegistration('tenure', e.target.value)}>
                  <option>Customary</option><option>Leasehold</option>
                  <option>Freehold</option><option>Family</option><option>State</option>
                </select>
              </div>

              <div style={styles.fieldFull}>
                <label style={styles.label}>Address *</label>
                <input style={styles.input} value={registration.address}
                  onChange={(e) => updateRegistration('address', e.target.value)} />
              </div>

              <div style={styles.fieldFull}>
                <label style={styles.label}>Boundary description *</label>
                <textarea style={styles.textarea} value={registration.boundaries}
                  onChange={(e) => updateRegistration('boundaries', e.target.value)} />
              </div>

              <div style={styles.fieldFull}>
                <label style={styles.label}>Coordinates *</label>
                <input style={styles.input} value={registration.coordinates}
                  onChange={(e) => updateRegistration('coordinates', e.target.value)}
                  placeholder="5.6372° N, 0.1628° W" />
              </div>

              <div style={styles.fieldFull}>
                <label style={styles.label}>Notes</label>
                <textarea style={styles.textarea} value={registration.notes}
                  onChange={(e) => updateRegistration('notes', e.target.value)} />
              </div>

              <div style={styles.fieldFull}>
                <label style={styles.label}>Attach land documents *</label>
                <input type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx"
                  style={styles.input}
                  onChange={(e) => setRegistrationFiles(Array.from(e.target.files ?? []))} />
                <div style={styles.helperText}>
                  {registrationFiles.length
                    ? `Selected: ${registrationFiles.map((f) => f.name).join(', ')}`
                    : 'No files selected'}
                </div>
              </div>

              <div style={styles.fieldFull}>
                <button type="submit" style={{ ...styles.primaryButton, width: '100%', borderRadius: 14, padding: '14px', fontSize: 15 }}
                  disabled={savingRecord}>
                  {savingRecord ? '⏳ Saving to registry…' : '💾 Save land record'}
                </button>
              </div>
            </form>
          </section>

          <aside style={styles.panel}>
            <h2 style={styles.panelTitle}>Checklist</h2>
            {[
              'Ghana Card number required',
              'Parcel ID must be unique',
              'At least one document required',
              'Record is saved immediately on submit',
              'Status set to Submitted automatically',
            ].map((item) => (
              <div key={item} style={styles.checkCard}>✓ &nbsp;{item}</div>
            ))}
          </aside>
        </main>
      )}

      {/* ══════════════════════════════════════════════════════════════
          TRANSFER
      ══════════════════════════════════════════════════════════════ */}
      {activeSection === 'transfer' && (
        <main style={styles.grid2}>
          <section style={styles.panel}>
            <h2 style={styles.panelTitle}>Transfer land</h2>
            <p style={styles.softNote}>
              Enter the Parcel ID of an existing record. The transfer will be saved and the parcel status updated to Transfer Pending.
            </p>

            <form onSubmit={submitTransfer} style={styles.formGrid}>
              <div style={styles.field}>
                <label style={styles.label}>Parcel ID *</label>
                <select style={styles.input} value={transfer.parcelId}
                  onChange={(e) => {
                    const sel = records.find((r) => r.parcelId === e.target.value);
                    updateTransfer('parcelId', e.target.value);
                    if (sel) updateTransfer('currentOwner', sel.ownerName);
                  }}>
                  <option value="">— Select a parcel —</option>
                  {records.filter((r) => r.status !== 'Transferred').map((r) => (
                    <option key={r.id} value={r.parcelId}>{r.parcelId} — {r.title}</option>
                  ))}
                </select>
              </div>

              <div style={styles.field}>
                <label style={styles.label}>Current owner *</label>
                <input style={{ ...styles.input, background: '#f8fbff' }} value={transfer.currentOwner}
                  onChange={(e) => updateTransfer('currentOwner', e.target.value)} readOnly={!!transfer.parcelId} />
              </div>

              <div style={styles.field}>
                <label style={styles.label}>New owner *</label>
                <input style={styles.input} value={transfer.newOwner}
                  onChange={(e) => updateTransfer('newOwner', e.target.value)} />
              </div>

              <div style={styles.field}>
                <label style={styles.label}>New owner Ghana Card *</label>
                <input style={styles.input} value={transfer.newGhanaCard}
                  onChange={(e) => updateTransfer('newGhanaCard', e.target.value)}
                  placeholder="GHA-XXXXXXXXX-X" />
              </div>

              <div style={styles.field}>
                <label style={styles.label}>New owner phone *</label>
                <input style={styles.input} value={transfer.newPhone}
                  onChange={(e) => updateTransfer('newPhone', e.target.value)} />
              </div>

              <div style={styles.fieldFull}>
                <label style={styles.label}>Reason for transfer *</label>
                <input style={styles.input} value={transfer.reason}
                  onChange={(e) => updateTransfer('reason', e.target.value)}
                  placeholder="Sale, Inheritance, Gift…" />
              </div>

              <div style={styles.fieldFull}>
                <label style={styles.label}>Wallet address for this transfer *</label>
                <input style={styles.input} value={manualWalletAddress}
                  onChange={(e) => setManualWalletAddress(e.target.value)} placeholder="0x…" />
                <div style={styles.helperText}>Paste your wallet address. Verify ownership on the Wallet tab for a signed transfer.</div>
              </div>

              <div style={styles.fieldFull}>
                <label style={styles.label}>Attach transfer documents *</label>
                <input type="file" multiple accept=".pdf,.png,.jpg,.jpeg,.webp,.doc,.docx"
                  style={styles.input}
                  onChange={(e) => setTransferFiles(Array.from(e.target.files ?? []))} />
                <div style={styles.helperText}>
                  {transferFiles.length
                    ? `Selected: ${transferFiles.map((f) => f.name).join(', ')}`
                    : 'No files selected'}
                </div>
              </div>

              <div style={styles.fieldFull}>
                <button type="submit"
                  style={{ ...styles.primaryButton, width: '100%', borderRadius: 14, padding: '14px', fontSize: 15 }}
                  disabled={savingTransfer}>
                  {savingTransfer ? '⏳ Saving transfer…' : '🔐 Save transfer'}
                </button>
              </div>
            </form>
          </section>

          <aside style={styles.panel}>
            <h2 style={styles.panelTitle}>Workflow</h2>
            {[
              'Select a parcel from the dropdown',
              'Enter new owner details',
              'Paste wallet address',
              'Verify with MetaMask for a signed transfer',
              'Transfer saves even without verification',
              'Parcel status updates to Transfer Pending',
            ].map((item) => (
              <div key={item} style={styles.checkCard}>→ &nbsp;{item}</div>
            ))}
          </aside>
        </main>
      )}

      {/* ══════════════════════════════════════════════════════════════
          MAP
      ══════════════════════════════════════════════════════════════ */}
      {activeSection === 'map' && (
        <main style={styles.grid2}>
          <section style={styles.panel}>
            <h2 style={styles.panelTitle}>Visual map</h2>
            <p style={styles.softNote}>Showing up to 12 parcels. Click a tile to see full details.</p>
            {mapTiles.length === 0 ? (
              <div style={styles.emptyState}>No records yet. Register a land parcel to see it here.</div>
            ) : (
              <div style={styles.mapGrid}>
                {mapTiles.map((record) => (
                  <button key={record.id} type="button"
                    style={selectedParcelId === record.parcelId ? styles.mapCardActive : styles.mapCard}
                    onClick={() => { setSelectedParcelId(record.parcelId); setActiveSection('records'); }}>
                    <div style={styles.mapCardTop}>
                      <div style={styles.mapCardCode}>{record.parcelId}</div>
                      <div style={statusClass(record.status)}>{record.status}</div>
                    </div>
                    <div style={styles.mapCardTitle}>{record.title}</div>
                    <div style={styles.mapCardText}>{record.ownerName}</div>
                    <div style={styles.mapCardText}>{record.region}</div>
                  </button>
                ))}
              </div>
            )}
          </section>

          <aside style={styles.panel}>
            <h2 style={styles.panelTitle}>Selected parcel</h2>
            {selectedRecord ? (
              <div style={styles.detailStack}>
                <div style={styles.detailLine}><b>Parcel:</b> {selectedRecord.parcelId}</div>
                <div style={styles.detailLine}><b>Owner:</b> {selectedRecord.ownerName}</div>
                <div style={styles.detailLine}><b>Community:</b> {selectedRecord.community}</div>
                <div style={styles.detailLine}><b>Acreage:</b> {selectedRecord.acreage}</div>
                <div style={styles.detailLine}><b>Coordinates:</b> {selectedRecord.coordinates}</div>
                <div style={{ ...styles.detailLine, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <b>Status:</b> <span style={statusClass(selectedRecord.status)}>{selectedRecord.status}</span>
                </div>
                <div style={styles.detailLine}><b>Stage:</b> {selectedRecord.stage}</div>
              </div>
            ) : (
              <p style={{ color: '#64748b', fontSize: 14 }}>Select a parcel tile.</p>
            )}
          </aside>
        </main>
      )}

      {/* ══════════════════════════════════════════════════════════════
          RECORDS
      ══════════════════════════════════════════════════════════════ */}
      {activeSection === 'records' && (
        <main style={styles.grid2}>
          <section style={styles.panel}>
            <div style={styles.recordsHeader}>
              <div>
                <h2 style={styles.panelTitle}>Records</h2>
                <div style={styles.helperText}>{records.length} total · Saved in browser registry</div>
              </div>
              <button type="button" onClick={() => setActiveSection('register')} style={styles.primaryButton}>
                + Register new
              </button>
            </div>

            <div style={styles.filters}>
              <input style={styles.input} placeholder="Search by parcel, owner, region, status…"
                value={search} onChange={(e) => setSearch(e.target.value)} />
              <select style={styles.input} value={statusFilter}
                onChange={(e) => setStatusFilter(e.target.value as any)}>
                <option value="All">All statuses</option>
                <option>Submitted</option><option>Under Review</option>
                <option>Manual Review</option><option>Transfer Pending</option>
                <option>Transferred</option><option>Flagged</option>
              </select>
            </div>

            <div style={styles.recordList}>
              {loading ? (
                <div style={styles.emptyState}>Loading…</div>
              ) : filteredRecords.length ? (
                filteredRecords.map((record) => (
                  <button key={record.id} type="button"
                    style={selectedParcelId === record.parcelId ? styles.recordCardActive : styles.recordCard}
                    onClick={() => { setSelectedParcelId(record.parcelId); setSelectedRecord(record); }}>
                    <div style={styles.recordTopRow}>
                      <div>
                        <div style={styles.recordTitle}>{record.title}</div>
                        <div style={styles.recordSub}>{record.parcelId}</div>
                      </div>
                      <div style={statusClass(record.status)}>{record.status}</div>
                    </div>
                    <div style={styles.recordMeta}>
                      {record.ownerName} · {record.region} · {record.district}
                    </div>
                    <div style={styles.recordMeta}>{formatTime(record.createdAt)}</div>
                  </button>
                ))
              ) : (
                <div style={styles.emptyState}>No records found.</div>
              )}
            </div>
          </section>

          <aside style={styles.panel}>
            <h2 style={styles.panelTitle}>Selected record</h2>
            {selectedRecord ? (
              <div style={styles.detailStack}>
                {[
                  ['Title', selectedRecord.title],
                  ['Parcel ID', selectedRecord.parcelId],
                  ['Owner', selectedRecord.ownerName],
                  ['Phone', selectedRecord.ownerPhone],
                  ['Ghana Card', selectedRecord.ghanaCard],
                  ['Address', selectedRecord.address],
                  ['Region', selectedRecord.region],
                  ['District', selectedRecord.district],
                  ['Community', selectedRecord.community],
                  ['Acreage', selectedRecord.acreage],
                  ['Usage', selectedRecord.usageType],
                  ['Tenure', selectedRecord.tenure],
                  ['Coordinates', selectedRecord.coordinates],
                  ['Stage', selectedRecord.stage],
                  ['Created', formatTime(selectedRecord.createdAt)],
                ].map(([label, value]) => (
                  <div key={label} style={styles.detailLine}><b>{label}:</b> {value}</div>
                ))}
                <div style={{ ...styles.detailLine, display: 'flex', alignItems: 'center', gap: 8 }}>
                  <b>Status:</b> <span style={statusClass(selectedRecord.status)}>{selectedRecord.status}</span>
                </div>
                {selectedRecord.transferTo && (
                  <div style={styles.detailLine}><b>Transfer to:</b> {selectedRecord.transferTo}</div>
                )}

                <div style={styles.documentsBox}>
                  <b>Documents</b>
                  <div style={styles.docList}>
                    {selectedRecord.documents.length ? selectedRecord.documents.map((doc) => (
                      <div key={doc} style={styles.docItem}>📄 {doc}</div>
                    )) : <div style={styles.helperText}>None</div>}
                  </div>
                </div>

                <div style={styles.actionRow}>
                  <button type="button" style={styles.secondaryButton}
                    onClick={() => requestManualReview(selectedRecord.parcelId)}>
                    Request review
                  </button>
                  <button type="button" style={styles.secondaryButton}
                    onClick={() => completeReview(selectedRecord.parcelId)}>
                    Move workflow forward
                  </button>
                  <button type="button"
                    style={{ ...styles.secondaryButton, color: '#b91c1c', borderColor: '#fecaca' }}
                    onClick={() => deleteRecord(selectedRecord.parcelId)}>
                    Delete record
                  </button>
                </div>

                {selectedTransferHistory.length > 0 && (
                  <div style={styles.documentsBox}>
                    <b>Transfer history</b>
                    <div style={styles.docList}>
                      {selectedTransferHistory.map((item) => (
                        <div key={item.id} style={styles.docItem}>
                          <div>{item.fromOwner} → {item.toOwner}</div>
                          <div style={styles.helperText}>
                            {item.walletAddress.slice(0, 10)}… · {item.walletVerified ? '✓ Verified' : '○ Unverified'} · {item.status}
                          </div>
                          <div style={styles.helperText}>{formatTime(item.createdAt)}</div>
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            ) : (
              <p style={{ color: '#64748b', fontSize: 14 }}>No record selected.</p>
            )}
          </aside>
        </main>
      )}

      {/* ══════════════════════════════════════════════════════════════
          WALLET
      ══════════════════════════════════════════════════════════════ */}
      {activeSection === 'wallet' && (
        <main style={styles.grid2}>
          <section style={styles.panel}>
            <h2 style={styles.panelTitle}>Wallet & signing</h2>
            <p style={styles.softNote}>
              Paste a wallet address then verify with MetaMask to attach a cryptographic signature to your next transfer.
            </p>

            <div style={styles.detailStack}>
              <div style={styles.detailLine}><b>Status:</b> {walletVerificationStatus}</div>
              <div style={styles.detailLine}><b>Connected wallet:</b> {connectedWalletAddress || 'Not connected'}</div>
              <div style={styles.detailLine}><b>Chain ID:</b> {chainId || 'Not available'}</div>
            </div>

            <div style={styles.walletBox}>
              <label style={styles.label}>Wallet address</label>
              <input style={styles.input} value={manualWalletAddress}
                onChange={(e) => setManualWalletAddress(e.target.value)} placeholder="0x…" />
              <div style={styles.helperText}>Shared with the transfer form.</div>
            </div>

            <div style={styles.actionRow}>
              <button type="button" style={styles.primaryButton} onClick={connectWallet}>
                {connectedWalletAddress ? 'Reconnect MetaMask' : 'Connect MetaMask'}
              </button>
              <button type="button" style={styles.secondaryButton} onClick={verifyWalletOwnership}>
                Verify ownership
              </button>
            </div>

            <div style={styles.proofBox}>
              <div style={styles.proofTitle}>Verification proof</div>
              <div style={styles.proofMeta}>
                {walletProofMessage ? 'Signed challenge stored below.' : 'No signature captured yet.'}
              </div>
              <div style={styles.proofCode}>{walletProofSignature || '—'}</div>
            </div>

            <div style={styles.actionRow}>
              <button type="button" style={styles.secondaryButton} onClick={async () => {
                try {
                  const sig = await signMessage(`Demo sign at ${new Date().toISOString()}`);
                  addActivity('Message signed', sig.slice(0, 20) + '…');
                  flash('Signature captured.', 'success');
                } catch (err: any) { flash(err?.message ?? 'Signing cancelled.', 'error'); }
              }}>
                Sign demo message
              </button>
            </div>
          </section>

          <aside style={styles.panel}>
            <h2 style={styles.panelTitle}>How it works</h2>
            {[
              'Paste your wallet address',
              'Click "Verify ownership" to sign with MetaMask',
              'Verified wallet attaches a signature to transfers',
              'Transfer also saves without verification',
            ].map((item) => (
              <div key={item} style={styles.checkCard}>🔐 &nbsp;{item}</div>
            ))}
          </aside>
        </main>
      )}

      {/* ══════════════════════════════════════════════════════════════
          ACTIVITY
      ══════════════════════════════════════════════════════════════ */}
      {activeSection === 'activity' && (
        <main style={styles.grid2}>
          <section style={styles.panel}>
            <div style={styles.recordsHeader}>
              <div>
                <h2 style={styles.panelTitle}>Activity</h2>
                <div style={styles.helperText}>Actions performed in this session</div>
              </div>
            </div>
            <div style={styles.recordList}>
              {activities.length ? activities.map((item) => (
                <div key={item.id} style={styles.recordCard}>
                  <div style={styles.recordTitle}>{item.title}</div>
                  <div style={styles.recordMeta}>{item.detail}</div>
                  <div style={styles.recordMeta}>{formatTime(item.time)}</div>
                </div>
              )) : (
                <div style={styles.emptyState}>No activity yet this session.</div>
              )}
            </div>
          </section>

          <aside style={styles.panel}>
            <h2 style={styles.panelTitle}>Storage info</h2>
            {[
              'Records persist in localStorage across page reloads',
              'Transfers are saved alongside records',
              'Activity log resets on page reload',
              'Use "Delete record" on the Records tab to remove entries',
            ].map((item) => (
              <div key={item} style={styles.checkCard}>{item}</div>
            ))}
          </aside>
        </main>
      )}
    </div>
  );
}

// ── Styles ────────────────────────────────────────────────────────────
const styles: Record<string, CSSProperties> = {
  page: { minHeight: '100vh', padding: 24, background: 'linear-gradient(180deg, #f7fbff 0%, #eef5ff 100%)', color: '#0f172a', fontFamily: 'Arial, Helvetica, sans-serif' },
  hero: { display: 'flex', justifyContent: 'space-between', gap: 20, alignItems: 'flex-start', padding: 28, borderRadius: 24, background: 'linear-gradient(135deg, #0b4db3 0%, #1d74ff 100%)', color: 'white', boxShadow: '0 12px 40px rgba(15,23,42,0.14)', flexWrap: 'wrap' },
  heroText: { maxWidth: 700 },
  kicker: { fontSize: 11, fontWeight: 700, letterSpacing: '0.28em', textTransform: 'uppercase', color: '#dbeafe' },
  title: { margin: '10px 0 0', fontSize: 32, lineHeight: 1.1 },
  subtitle: { marginTop: 10, fontSize: 14, lineHeight: 1.6, color: '#eaf2ff' },
  heroActions: { display: 'flex', gap: 12, flexWrap: 'wrap', alignItems: 'center' },
  metaBox: { minWidth: 140, padding: '12px 14px', borderRadius: 16, background: 'rgba(255,255,255,0.12)', border: '1px solid rgba(255,255,255,0.18)', backdropFilter: 'blur(8px)' },
  metaLabel: { fontSize: 11, color: '#dbeafe' },
  metaValue: { marginTop: 4, fontSize: 14, fontWeight: 700 },
  notice: { marginTop: 16, padding: '14px 16px', borderRadius: 16, border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1e3a8a', fontSize: 14 },
  nav: { display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 18 },
  navButton: { border: '1px solid #dbe4f0', background: '#ffffff', color: '#334155', padding: '10px 16px', borderRadius: 999, fontSize: 14, cursor: 'pointer' },
  navActive: { border: '1px solid #155eef', background: '#155eef', color: '#ffffff', padding: '10px 16px', borderRadius: 999, fontSize: 14, cursor: 'pointer', fontWeight: 700 },
  grid2: { display: 'grid', gridTemplateColumns: '2fr 1fr', gap: 18, marginTop: 18 },
  panel: { background: '#ffffff', border: '1px solid #dbe4f0', borderRadius: 24, padding: 22, boxShadow: '0 8px 24px rgba(15,23,42,0.06)' },
  panelTitle: { margin: 0, fontSize: 22, color: '#0f172a', fontWeight: 800 },
  sectionLabel: { fontSize: 12, fontWeight: 700, textTransform: 'uppercase', letterSpacing: '0.1em', color: '#94a3b8', marginBottom: 10 },
  statsGrid: { display: 'grid', gridTemplateColumns: 'repeat(4, minmax(0, 1fr))', gap: 12, marginTop: 18 },
  statCard: { border: '1px solid #dbe4f0', borderRadius: 18, padding: 16, background: '#f8fbff' },
  statLabel: { fontSize: 12, color: '#64748b' },
  statValue: { marginTop: 8, fontSize: 28, fontWeight: 800, color: '#0f172a' },
  quickActions: { display: 'flex', gap: 10, flexWrap: 'wrap', marginTop: 18 },
  activityRow: { display: 'flex', alignItems: 'flex-start', gap: 12, padding: '10px 0', borderBottom: '1px solid #f1f5f9' },
  activityDot: { width: 8, height: 8, borderRadius: '50%', background: '#155eef', marginTop: 5, flexShrink: 0 },
  activityTitle: { fontSize: 14, fontWeight: 700, color: '#0f172a' },
  activityDetail: { fontSize: 12, color: '#64748b', marginTop: 2 },
  primaryButton: { border: 'none', background: '#155eef', color: '#ffffff', borderRadius: 999, padding: '12px 18px', fontSize: 14, fontWeight: 700, cursor: 'pointer' },
  secondaryButton: { border: '1px solid #cbd5e1', background: '#ffffff', color: '#0f172a', borderRadius: 999, padding: '12px 18px', fontSize: 14, fontWeight: 600, cursor: 'pointer' },
  softNote: { marginTop: 10, fontSize: 13, lineHeight: 1.6, color: '#475569' },
  walletBox: { marginTop: 18, padding: 16, border: '1px solid #dbe4f0', borderRadius: 18, background: '#f8fbff', display: 'grid', gap: 8 },
  proofBox: { marginTop: 16, padding: 16, border: '1px solid #dbe4f0', borderRadius: 18, background: '#f8fbff' },
  proofTitle: { fontSize: 14, fontWeight: 700, color: '#0f172a' },
  proofMeta: { marginTop: 6, fontSize: 12, color: '#64748b' },
  proofCode: { marginTop: 10, padding: 12, borderRadius: 14, border: '1px solid #dbe4f0', background: '#ffffff', fontSize: 12, color: '#334155', wordBreak: 'break-all' },
  detailStack: { marginTop: 14, display: 'grid', gap: 8 },
  detailLine: { fontSize: 14, lineHeight: 1.6, color: '#334155' },
  formGrid: { display: 'grid', gridTemplateColumns: 'repeat(2, minmax(0, 1fr))', gap: 14, marginTop: 16 },
  field: { display: 'flex', flexDirection: 'column', gap: 6 },
  fieldFull: { gridColumn: '1 / -1', display: 'flex', flexDirection: 'column', gap: 6 },
  label: { fontSize: 13, fontWeight: 700, color: '#334155' },
  input: { width: '100%', border: '1px solid #cbd5e1', borderRadius: 12, padding: '11px 14px', fontSize: 14, outline: 'none', background: '#ffffff', color: '#0f172a', boxSizing: 'border-box' },
  textarea: { width: '100%', minHeight: 100, border: '1px solid #cbd5e1', borderRadius: 12, padding: '11px 14px', fontSize: 14, outline: 'none', background: '#ffffff', color: '#0f172a', resize: 'vertical', boxSizing: 'border-box' },
  helperText: { fontSize: 12, color: '#64748b', marginTop: 3 },
  checkCard: { border: '1px solid #dbe4f0', background: '#f8fbff', borderRadius: 14, padding: '12px 14px', marginTop: 10, fontSize: 14, color: '#334155' },
  mapGrid: { display: 'grid', gridTemplateColumns: 'repeat(3, minmax(0, 1fr))', gap: 12, marginTop: 16 },
  mapCard: { border: '1px solid #dbe4f0', background: '#ffffff', borderRadius: 18, padding: 14, textAlign: 'left', cursor: 'pointer' },
  mapCardActive: { border: '2px solid #155eef', background: '#eff6ff', borderRadius: 18, padding: 14, textAlign: 'left', cursor: 'pointer' },
  mapCardTop: { display: 'flex', justifyContent: 'space-between', gap: 8, alignItems: 'center' },
  mapCardCode: { fontSize: 11, fontWeight: 700, color: '#334155' },
  mapCardTitle: { marginTop: 10, fontWeight: 700, color: '#0f172a', fontSize: 14 },
  mapCardText: { marginTop: 4, fontSize: 12, color: '#475569' },
  recordsHeader: { display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12, flexWrap: 'wrap' },
  filters: { display: 'grid', gridTemplateColumns: '1fr 200px', gap: 12, marginTop: 14 },
  recordList: { display: 'grid', gap: 10, marginTop: 14, maxHeight: 620, overflowY: 'auto', paddingRight: 4 },
  recordCard: { border: '1px solid #dbe4f0', background: '#ffffff', borderRadius: 18, padding: 16, textAlign: 'left', cursor: 'pointer', width: '100%' },
  recordCardActive: { border: '2px solid #155eef', background: '#eff6ff', borderRadius: 18, padding: 16, textAlign: 'left', cursor: 'pointer', width: '100%' },
  recordTopRow: { display: 'flex', justifyContent: 'space-between', gap: 12, alignItems: 'flex-start' },
  recordTitle: { fontSize: 15, fontWeight: 800, color: '#0f172a' },
  recordSub: { marginTop: 3, fontSize: 12, color: '#475569' },
  recordMeta: { marginTop: 6, fontSize: 12, color: '#64748b', lineHeight: 1.6 },
  emptyState: { border: '1px dashed #cbd5e1', borderRadius: 18, padding: 20, color: '#64748b', fontSize: 14, textAlign: 'center' },
  documentsBox: { marginTop: 8, padding: 14, border: '1px solid #dbe4f0', borderRadius: 14, background: '#f8fbff' },
  docList: { marginTop: 8, display: 'grid', gap: 6 },
  docItem: { border: '1px solid #dbe4f0', borderRadius: 10, padding: '9px 12px', background: '#ffffff', fontSize: 13, color: '#334155' },
  actionRow: { display: 'flex', gap: 8, flexWrap: 'wrap', marginTop: 12 },
  badgeSlate:  { border: '1px solid #cbd5e1', background: '#f8fafc', color: '#334155', borderRadius: 999, padding: '4px 10px', fontSize: 11, fontWeight: 700, display: 'inline-block' },
  badgeBlue:   { border: '1px solid #bfdbfe', background: '#eff6ff', color: '#1d4ed8', borderRadius: 999, padding: '4px 10px', fontSize: 11, fontWeight: 700, display: 'inline-block' },
  badgeSky:    { border: '1px solid #bae6fd', background: '#f0f9ff', color: '#0369a1', borderRadius: 999, padding: '4px 10px', fontSize: 11, fontWeight: 700, display: 'inline-block' },
  badgeIndigo: { border: '1px solid #c7d2fe', background: '#eef2ff', color: '#4338ca', borderRadius: 999, padding: '4px 10px', fontSize: 11, fontWeight: 700, display: 'inline-block' },
  badgeAmber:  { border: '1px solid #fde68a', background: '#fffbeb', color: '#b45309', borderRadius: 999, padding: '4px 10px', fontSize: 11, fontWeight: 700, display: 'inline-block' },
  badgeGreen:  { border: '1px solid #bbf7d0', background: '#f0fdf4', color: '#15803d', borderRadius: 999, padding: '4px 10px', fontSize: 11, fontWeight: 700, display: 'inline-block' },
  badgeRed:    { border: '1px solid #fecaca', background: '#fef2f2', color: '#b91c1c', borderRadius: 999, padding: '4px 10px', fontSize: 11, fontWeight: 700, display: 'inline-block' },
};