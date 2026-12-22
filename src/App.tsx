import React, { useEffect, useMemo, useRef, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  Archive,
  BarChart3,
  ExternalLink,
  FolderPlus,
  Layers,
  ListOrdered,
  LogIn,
  LogOut,
  Plus,
  Radio,
  Save,
  Share2,
  Sparkles,
  Target,
  Upload,
} from 'lucide-react';
import sampleClassJson from './data/sampleClass.json';
import type {
  ActiveTab,
  DraftAlert,
  DraftClassDoc,
  DraftPick,
  DraftStatus,
  FormulaSettings,
  Prospect,
  ScoredProspect,
  SharedBoardDoc,
  TeamNeed,
} from './types/scouting';
import { createDefaultSettings, scoreProspectList } from './lib/scoring';
import {
  deleteDraftClassDoc,
  deleteSharedBoard,
  fetchSharedBoard,
  getStandaloneUrl,
  publishSharedBoard,
  saveDraftClassDoc,
  signInWithGoogle,
  signOutUser,
  subscribeAuth,
  subscribeUserDraftClasses,
} from './lib/firebase';
import { BigBoardView } from './components/BigBoardView';
import { PositionBoardsView } from './components/PositionBoardsView';
import { TeamNeedsView } from './components/TeamNeedsView';
import { DraftDayView } from './components/DraftDayView';
import { SleeperFinderView } from './components/SleeperFinderView';
import { ClassInsightsView } from './components/ClassInsightsView';
import { HistoryLabView } from './components/HistoryLabView';
import { ProspectDrawer } from './components/ProspectDrawer';
import { ScoutImportModal } from './components/ScoutImportModal';
import { ShareModal } from './components/ShareModal';
import { NewClassModal } from './components/NewClassModal';

function buildInitialSampleClass(): DraftClassDoc {
  const now = new Date().toISOString();
  const rawProspects = (sampleClassJson.prospects as Omit<Prospect, 'id'>[]).map((p, idx) => ({
    ...p,
    id: `sample_${idx + 1}`,
  }));

  const defaultNeeds: TeamNeed[] = [
    { pos: 'CB', priority: 'High', note: 'Outside starter needed' },
    { pos: 'LEDGE', priority: 'High', note: 'Pass rush upgrade' },
    { pos: 'LT', priority: 'Medium', note: 'Protect blindside' },
    { pos: 'WR', priority: 'Low', note: 'Deep speed depth' },
  ];

  const defaultPicks: DraftPick[] = [
    { id: 'pk_1', round: 1, pickNumber: 14, label: 'Rd 1 • Pick 14', prospectId: null },
    { id: 'pk_2', round: 2, pickNumber: 46, label: 'Rd 2 • Pick 46', prospectId: null },
    { id: 'pk_3', round: 3, pickNumber: 78, label: 'Rd 3 • Pick 78', prospectId: null },
    { id: 'pk_4', round: 4, pickNumber: 110, label: 'Rd 4 • Pick 110', prospectId: null },
  ];

  const defaultAlerts: DraftAlert[] = [
    {
      id: 'al_default_cb',
      label: 'CB Starter (80+) Available',
      type: 'custom_threshold',
      position: 'CB',
      minGrade: 80,
      enabled: true,
    },
  ];

  return {
    id: 'sample_normal_01',
    ownerId: '',
    name: sampleClassJson.name,
    season: sampleClassJson.season,
    status: 'scouting',
    prospects: rawProspects,
    teamNeeds: defaultNeeds,
    myPicks: defaultPicks,
    alerts: defaultAlerts,
    settings: createDefaultSettings(),
    createdAt: now,
    updatedAt: now,
  };
}

export default function App() {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authFallbackUrl, setAuthFallbackUrl] = useState<string | null>(null);
  const [banner, setBanner] = useState<{ kind: 'info' | 'warn' | 'error' | 'success'; text: string } | null>(null);

  // Shared read-only mode (?share=<id>)
  const [sharedBoard, setSharedBoard] = useState<SharedBoardDoc | null>(null);
  const [loadingShared, setLoadingShared] = useState(false);

  // Cloud saved classes & active working class
  const [savedClasses, setSavedClasses] = useState<DraftClassDoc[]>([]);
  const [activeClass, setActiveClass] = useState<DraftClassDoc>(() => buildInitialSampleClass());
  const [hasUnsavedChanges, setHasUnsavedChanges] = useState(false);
  const [saving, setSaving] = useState(false);

  // Navigation & Modals
  const [activeTab, setActiveTab] = useState<ActiveTab>('big-board');
  const [selectedProspectId, setSelectedProspectId] = useState<string | null>(null);
  const [modalMode, setModalMode] = useState<{ open: boolean; tab: 'scout' | 'import'; editing: Prospect | null }>({
    open: false,
    tab: 'scout',
    editing: null,
  });
  const [shareModalOpen, setShareModalOpen] = useState(false);
  const [newClassModalOpen, setNewClassModalOpen] = useState(false);
  const [shareUrl, setShareUrl] = useState<string | null>(null);
  const [shareMetaMap, setShareMetaMap] = useState<Record<string, { id: string; createdAt: string }>>({});
  const [publishingShare, setPublishingShare] = useState(false);

  const autoLoadedUserClasses = useRef(false);

  // Detect ?share= parameter on load
  useEffect(() => {
    const params = new URLSearchParams(window.location.search);
    const shareParam = params.get('share');
    if (shareParam) {
      setLoadingShared(true);
      fetchSharedBoard(shareParam)
        .then((doc) => {
          if (doc) {
            setSharedBoard(doc);
          } else {
            setBanner({ kind: 'error', text: 'Shared draft board link was not found or has been revoked.' });
          }
        })
        .catch(() => {
          setBanner({ kind: 'error', text: 'Could not load shared draft board.' });
        })
        .finally(() => setLoadingShared(false));
    }
  }, []);

  // Auth listener + gated Firestore onSnapshot
  useEffect(() => {
    let unsubClasses: (() => void) | null = null;
    const unsubAuth = subscribeAuth((u) => {
      setUser(u);
      setAuthReady(true);
      unsubClasses?.();
      unsubClasses = null;

      if (!u) {
        setSavedClasses([]);
        autoLoadedUserClasses.current = false;
        return;
      }

      unsubClasses = subscribeUserDraftClasses(
        u.uid,
        (list) => {
          setSavedClasses(list);
          if (!autoLoadedUserClasses.current && list.length > 0) {
            autoLoadedUserClasses.current = true;
            setActiveClass(list[0]);
            setHasUnsavedChanges(false);
          }
        },
        (err) => {
          setBanner({
            kind: 'error',
            text: err instanceof Error ? err.message : 'Unable to sync your saved draft classes.',
          });
        }
      );
    });

    return () => {
      unsubClasses?.();
      unsubAuth();
    };
  }, []);

  const readOnly = Boolean(sharedBoard);

  const displayProspects = useMemo(() => {
    const src = sharedBoard ? sharedBoard.prospects : activeClass.prospects;
    const cfg = sharedBoard ? sharedBoard.settings : activeClass.settings;
    return scoreProspectList(src, cfg);
  }, [sharedBoard, activeClass.prospects, activeClass.settings]);

  const displayNeeds = sharedBoard ? sharedBoard.teamNeeds : activeClass.teamNeeds;
  const displaySettings = sharedBoard ? sharedBoard.settings : activeClass.settings;
  const displayName = sharedBoard ? sharedBoard.name : activeClass.name;

  const selectedProspect: ScoredProspect | null = useMemo(
    () => displayProspects.find((p) => p.id === selectedProspectId) ?? null,
    [displayProspects, selectedProspectId]
  );

  // Trigger Google Sign-In
  const handleSignIn = async (): Promise<User | null> => {
    setAuthFallbackUrl(null);
    const res = await signInWithGoogle();
    if (res.user) {
      setBanner({ kind: 'success', text: `Signed in as ${res.user.displayName || res.user.email}.` });
      return res.user;
    }
    if (res.popupFallbackUrl) {
      setAuthFallbackUrl(res.popupFallbackUrl);
    }
    if (res.errorMessage) {
      setBanner({ kind: 'warn', text: res.errorMessage });
    }
    return null;
  };

  // Persist helper (deferred sign-in on first save!)
  const persistClass = async (clsToSave: DraftClassDoc, forceNewId = false) => {
    let activeUser = user;
    if (!activeUser) {
      activeUser = await handleSignIn();
      if (!activeUser) return;
    }

    setSaving(true);
    try {
      const now = new Date().toISOString();
      const isSampleId = clsToSave.id === 'sample_normal_01';
      const id =
        forceNewId || isSampleId
          ? `cls_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`
          : clsToSave.id;
      const docToWrite: DraftClassDoc = {
        ...clsToSave,
        id,
        ownerId: activeUser.uid,
        createdAt: isSampleId || forceNewId ? now : clsToSave.createdAt || now,
        updatedAt: now,
      };
      await saveDraftClassDoc(docToWrite);
      setActiveClass(docToWrite);
      setHasUnsavedChanges(false);
      setBanner({ kind: 'success', text: `Saved "${docToWrite.name}" to your war room.` });
    } catch (err) {
      setBanner({
        kind: 'error',
        text: err instanceof Error ? err.message : 'Failed to save draft class.',
      });
    } finally {
      setSaving(false);
    }
  };

  // Mutate active class in state, auto-saving immediately if signed in and already a saved class
  const updateWorkingClass = (updater: (prev: DraftClassDoc) => DraftClassDoc) => {
    if (readOnly) return;
    setActiveClass((prev) => {
      const next = { ...updater(prev), updatedAt: new Date().toISOString() };
      if (user && prev.ownerId === user.uid && prev.id !== 'sample_normal_01') {
        void saveDraftClassDoc(next).catch((err) => {
          setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'Auto-save failed.' });
        });
      } else {
        setHasUnsavedChanges(true);
      }
      return next;
    });
  };

  const handleSetDraftStatus = (prospectId: string, status: DraftStatus, pickId?: string) => {
    updateWorkingClass((prev) => {
      const nextPicks = prev.myPicks.map((pk) => {
        if (status === 'Me' && pickId && pk.id === pickId) {
          return { ...pk, prospectId };
        }
        if (status !== 'Me' && pk.prospectId === prospectId) {
          return { ...pk, prospectId: null };
        }
        return pk;
      });
      const nextProspects = prev.prospects.map((p) =>
        p.id === prospectId ? { ...p, drafted: status } : p
      );
      return { ...prev, prospects: nextProspects, myPicks: nextPicks };
    });
  };

  const handleSaveNotes = (prospectId: string, notes: string) => {
    updateWorkingClass((prev) => ({
      ...prev,
      prospects: prev.prospects.map((p) => (p.id === prospectId ? { ...p, notes } : p)),
    }));
  };

  const handleSaveProspect = (prospect: Prospect) => {
    updateWorkingClass((prev) => {
      const exists = prev.prospects.some((p) => p.id === prospect.id);
      const nextProspects = exists
        ? prev.prospects.map((p) => (p.id === prospect.id ? prospect : p))
        : [prospect, ...prev.prospects];
      return { ...prev, prospects: nextProspects };
    });
  };

  const handleDeleteProspect = (prospectId: string) => {
    updateWorkingClass((prev) => ({
      ...prev,
      prospects: prev.prospects.filter((p) => p.id !== prospectId),
      myPicks: prev.myPicks.map((pk) => (pk.prospectId === prospectId ? { ...pk, prospectId: null } : pk)),
    }));
  };

  const handleImportClass = async (name: string, prospects: Prospect[]) => {
    const now = new Date().toISOString();
    const newCls: DraftClassDoc = {
      id: `cls_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      ownerId: user?.uid ?? '',
      name: name.slice(0, 95),
      season: `Imported ${now.slice(0, 10)}`,
      status: 'scouting',
      prospects: prospects.slice(0, 450),
      teamNeeds: activeClass.teamNeeds,
      myPicks: activeClass.myPicks.map((pk) => ({ ...pk, prospectId: null })),
      alerts: activeClass.alerts,
      settings: activeClass.settings,
      createdAt: now,
      updatedAt: now,
    };
    setActiveClass(newCls);
    setHasUnsavedChanges(true);
    setActiveTab('big-board');
    if (user) {
      await persistClass(newCls, false);
    } else {
      setBanner({
        kind: 'info',
        text: `Imported ${prospects.length} prospects into "${newCls.name}". Click Save Class to sign in and keep it synced across devices.`,
      });
    }
  };

  const handleCreateNewClass = async (opts: {
    name: string;
    season: string;
    keepSettings: boolean;
    keepNeedsAndPicks: boolean;
  }) => {
    const now = new Date().toISOString();
    const newCls: DraftClassDoc = {
      id: `cls_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 6)}`,
      ownerId: user?.uid ?? '',
      name: opts.name.slice(0, 100),
      season: opts.season.slice(0, 60),
      status: 'scouting',
      prospects: [],
      teamNeeds: opts.keepNeedsAndPicks ? activeClass.teamNeeds : [],
      myPicks: opts.keepNeedsAndPicks
        ? activeClass.myPicks.map((pk) => ({ ...pk, prospectId: null }))
        : [],
      alerts: [],
      settings: opts.keepSettings ? activeClass.settings : createDefaultSettings(),
      createdAt: now,
      updatedAt: now,
    };
    setActiveClass(newCls);
    setSelectedProspectId(null);
    setActiveTab('big-board');
    if (user) {
      await persistClass(newCls, false);
    } else {
      setHasUnsavedChanges(true);
      setBanner({
        kind: 'info',
        text: `Started blank draft class "${newCls.name}". Click Save Class to sign in and sync your scouts across devices.`,
      });
    }
  };

  const handleDeleteClass = async (classId: string) => {
    try {
      await deleteDraftClassDoc(classId);
      if (activeClass.id === classId) {
        const remaining = savedClasses.filter((c) => c.id !== classId);
        setActiveClass(remaining[0] ?? buildInitialSampleClass());
      }
      setBanner({ kind: 'info', text: 'Draft class deleted.' });
    } catch (err) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'Failed to delete class.' });
    }
  };

  const handlePublishShare = async () => {
    let activeUser = user;
    if (!activeUser) {
      activeUser = await handleSignIn();
      if (!activeUser) return;
    }
    setPublishingShare(true);
    try {
      const now = new Date().toISOString();
      const existing = shareMetaMap[activeClass.id];
      const shareId = existing?.id || `shr_${Date.now().toString(36)}_${Math.random().toString(36).slice(2, 7)}`;
      const createdAt = existing?.createdAt || now;
      const payload: SharedBoardDoc = {
        id: shareId,
        ownerId: activeUser.uid,
        sourceClassId: activeClass.id,
        ownerDisplayName: (activeUser.displayName || 'Scout').slice(0, 80),
        isPublic: true,
        name: activeClass.name.slice(0, 100),
        season: activeClass.season.slice(0, 60),
        prospects: activeClass.prospects.slice(0, 450),
        teamNeeds: activeClass.teamNeeds.slice(0, 25),
        settings: activeClass.settings,
        createdAt,
        updatedAt: now,
      };
      await publishSharedBoard(payload);
      setShareMetaMap((m) => ({ ...m, [activeClass.id]: { id: shareId, createdAt } }));
      const url = new URL(window.location.href);
      url.search = `?share=${shareId}`;
      setShareUrl(url.toString());
    } catch (err) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'Could not publish share link.' });
    } finally {
      setPublishingShare(false);
    }
  };

  const handleRevokeShare = async () => {
    const existing = shareMetaMap[activeClass.id];
    if (!existing) return;
    setPublishingShare(true);
    try {
      await deleteSharedBoard(existing.id);
      setShareMetaMap((m) => {
        const copy = { ...m };
        delete copy[activeClass.id];
        return copy;
      });
      setShareUrl(null);
      setBanner({ kind: 'info', text: 'Shared link revoked.' });
    } catch (err) {
      setBanner({ kind: 'error', text: err instanceof Error ? err.message : 'Failed to revoke share link.' });
    } finally {
      setPublishingShare(false);
    }
  };

  const sleeperCount = useMemo(() => displayProspects.filter((p) => p.isSleeper).length, [displayProspects]);
  const availCount = useMemo(() => displayProspects.filter((p) => p.drafted === 'N/A').length, [displayProspects]);

  return (
    <div className="app-shell">
      <header className="topbar">
        <div className="topbar-inner">
          <div className="brand">
            <div className="brand-mark">M27</div>
            <div>
              <h1 className="brand-title">Scouting War Room</h1>
              <div className="brand-sub">
                {sharedBoard
                  ? `Shared Read-Only Board by ${sharedBoard.ownerDisplayName}`
                  : 'Custom 5-Season Franchise Valuation Engine'}
              </div>
            </div>
          </div>

          <div className="topbar-controls">
            {!readOnly && (
              <>
                <select
                  id="class-switcher"
                  className="class-select"
                  value={activeClass.id}
                  onChange={(e) => {
                    const val = e.target.value;
                    if (val === 'sample_normal_01') {
                      setActiveClass(buildInitialSampleClass());
                      setHasUnsavedChanges(false);
                    } else {
                      const found = savedClasses.find((c) => c.id === val);
                      if (found) {
                        setActiveClass(found);
                        setHasUnsavedChanges(false);
                      }
                    }
                  }}
                >
                  {savedClasses.map((c) => (
                    <option key={c.id} value={c.id}>
                      {c.name} ({c.prospects.length})
                    </option>
                  ))}
                  {!savedClasses.some((c) => c.id === activeClass.id) && (
                    <option value={activeClass.id}>
                      {activeClass.name} ({activeClass.prospects.length})
                    </option>
                  )}
                  {activeClass.id !== 'sample_normal_01' && (
                    <option value="sample_normal_01">M27 Sample Class — Normal #01 (Test)</option>
                  )}
                </select>

                <button
                  id="header-new-class-btn"
                  className="btn btn-sm"
                  onClick={() => setNewClassModalOpen(true)}
                >
                  <FolderPlus size={14} /> New Class
                </button>

                <button
                  id="header-import-btn"
                  className="btn btn-sm"
                  onClick={() => setModalMode({ open: true, tab: 'import', editing: null })}
                >
                  <Upload size={14} /> Import
                </button>

                <button
                  id="header-save-btn"
                  className={`btn btn-sm ${hasUnsavedChanges || activeClass.id === 'sample_normal_01' ? 'btn-primary' : ''}`}
                  disabled={saving}
                  onClick={() => persistClass(activeClass, activeClass.id === 'sample_normal_01')}
                >
                  <Save size={14} /> {saving ? 'Saving...' : 'Save Class'}
                </button>

                <button
                  id="header-share-btn"
                  className="btn btn-sm"
                  onClick={() => {
                    const existing = shareMetaMap[activeClass.id];
                    if (existing) {
                      const u = new URL(window.location.href);
                      u.search = `?share=${existing.id}`;
                      setShareUrl(u.toString());
                    } else {
                      setShareUrl(null);
                    }
                    setShareModalOpen(true);
                  }}
                >
                  <Share2 size={14} /> Share
                </button>
              </>
            )}

            {readOnly ? (
              <button
                className="btn btn-primary btn-sm"
                onClick={() => {
                  const u = new URL(window.location.href);
                  u.search = '';
                  window.location.href = u.toString();
                }}
              >
                Open My War Room
              </button>
            ) : authReady && user ? (
              <button className="btn btn-ghost btn-sm" onClick={signOutUser} title={`Signed in as ${user.email}`}>
                <LogOut size={14} /> {user.displayName?.split(' ')[0] || 'Account'}
              </button>
            ) : (
              <button id="header-signin-btn" className="btn btn-sm" onClick={handleSignIn}>
                <LogIn size={14} /> Sign in with Google
              </button>
            )}
          </div>
        </div>

        <nav className="nav-strip" aria-label="War room sections">
          <div className="nav-inner">
            <button
              id="nav-big-board"
              className={`nav-tab ${activeTab === 'big-board' ? 'active' : ''}`}
              onClick={() => setActiveTab('big-board')}
            >
              <ListOrdered size={15} /> Big Board <span className="nav-count">{displayProspects.length}</span>
            </button>
            <button
              id="nav-position-boards"
              className={`nav-tab ${activeTab === 'position-boards' ? 'active' : ''}`}
              onClick={() => setActiveTab('position-boards')}
            >
              <Layers size={15} /> Position Boards
            </button>
            <button
              id="nav-team-needs"
              className={`nav-tab ${activeTab === 'team-needs' ? 'active' : ''}`}
              onClick={() => setActiveTab('team-needs')}
            >
              <Target size={15} /> Team Needs &amp; Picks <span className="nav-count">{displayNeeds.length}</span>
            </button>
            <button
              id="nav-draft-day"
              className={`nav-tab ${activeTab === 'draft-day' ? 'active' : ''}`}
              onClick={() => setActiveTab('draft-day')}
            >
              <Radio size={15} /> Draft Day Mode <span className="nav-count">{availCount}</span>
            </button>
            <button
              id="nav-sleepers"
              className={`nav-tab ${activeTab === 'sleepers' ? 'active' : ''}`}
              onClick={() => setActiveTab('sleepers')}
            >
              <Sparkles size={15} /> Sleeper Finder <span className="nav-count">{sleeperCount}</span>
            </button>
            <button
              id="nav-insights"
              className={`nav-tab ${activeTab === 'insights' ? 'active' : ''}`}
              onClick={() => setActiveTab('insights')}
            >
              <BarChart3 size={15} /> Class Insights
            </button>
            {!readOnly && (
              <button
                id="nav-history"
                className={`nav-tab ${activeTab === 'history' ? 'active' : ''}`}
                onClick={() => setActiveTab('history')}
              >
                <Archive size={15} /> History & Formula Lab
              </button>
            )}
          </div>
        </nav>
      </header>

      <main className="main-container">
        {loadingShared && (
          <div className="status-banner info">Loading shared draft board...</div>
        )}

        {banner && (
          <div className={`status-banner ${banner.kind}`} role="alert">
            <span>{banner.text}</span>
            <div style={{ display: 'flex', gap: 10, alignItems: 'center' }}>
              {authFallbackUrl && (
                <a
                  href={authFallbackUrl || getStandaloneUrl()}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="btn btn-primary btn-xs"
                  style={{ textDecoration: 'none' }}
                >
                  <ExternalLink size={12} /> Open in Browser to Sign In
                </a>
              )}
              <button className="btn btn-ghost btn-xs" onClick={() => setBanner(null)}>
                Dismiss
              </button>
            </div>
          </div>
        )}

        {!readOnly && activeClass.id === 'sample_normal_01' && (
          <div className="status-banner info">
            <div>
              <strong>Calibration Test Class Loaded ({activeClass.name})</strong> — Inspect how prospects split into{' '}
              <strong>Elite (89+)</strong>, <strong>Starter (75–88)</strong>, <strong>Depth (&lt;75)</strong>, and{' '}
              <strong>Sleepers (after Rd 3)</strong>, tune thresholds in <em>History & Formula Lab</em>, or drop in your own Excel sheet.
            </div>
            <div style={{ display: 'flex', gap: 8, flexWrap: 'wrap' }}>
              <button className="btn btn-primary btn-xs" onClick={() => setNewClassModalOpen(true)}>
                <FolderPlus size={12} /> Start Blank Class
              </button>
              <button className="btn btn-xs" onClick={() => setModalMode({ open: true, tab: 'import', editing: null })}>
                <Upload size={12} /> Import Your Sheet
              </button>
            </div>
          </div>
        )}

        {activeTab === 'big-board' && (
          <BigBoardView
            prospects={displayProspects}
            teamNeeds={displayNeeds}
            readOnly={readOnly}
            onSelectProspect={(p) => setSelectedProspectId(p.id)}
            onSetDraftStatus={(id, st) => handleSetDraftStatus(id, st)}
            onOpenAddModal={() => setModalMode({ open: true, tab: 'scout', editing: null })}
            onOpenImportModal={() => setModalMode({ open: true, tab: 'import', editing: null })}
            onOpenTeamNeeds={() => setActiveTab('team-needs')}
          />
        )}

        {activeTab === 'position-boards' && (
          <PositionBoardsView
            prospects={displayProspects}
            settings={displaySettings}
            teamNeeds={displayNeeds}
            readOnly={readOnly}
            onSelectProspect={(p) => setSelectedProspectId(p.id)}
            onSetDraftStatus={(id, st) => handleSetDraftStatus(id, st)}
          />
        )}

        {activeTab === 'team-needs' && (
          <TeamNeedsView
            prospects={displayProspects}
            teamNeeds={displayNeeds}
            myPicks={activeClass.myPicks}
            readOnly={readOnly}
            onSelectProspect={(p) => setSelectedProspectId(p.id)}
            onUpdateNeeds={(teamNeeds) => updateWorkingClass((prev) => ({ ...prev, teamNeeds }))}
            onUpdatePicks={(myPicks) => updateWorkingClass((prev) => ({ ...prev, myPicks }))}
          />
        )}

        {activeTab === 'draft-day' && (
          <DraftDayView
            prospects={displayProspects}
            teamNeeds={displayNeeds}
            myPicks={activeClass.myPicks}
            alerts={activeClass.alerts}
            readOnly={readOnly}
            onSelectProspect={(p) => setSelectedProspectId(p.id)}
            onSetDraftStatus={handleSetDraftStatus}
            onUpdateNeeds={(teamNeeds) => updateWorkingClass((prev) => ({ ...prev, teamNeeds }))}
            onUpdatePicks={(myPicks) => updateWorkingClass((prev) => ({ ...prev, myPicks }))}
            onUpdateAlerts={(alerts) => updateWorkingClass((prev) => ({ ...prev, alerts }))}
          />
        )}

        {activeTab === 'sleepers' && (
          <SleeperFinderView
            prospects={displayProspects}
            teamNeeds={displayNeeds}
            readOnly={readOnly}
            onSelectProspect={(p) => setSelectedProspectId(p.id)}
            onSetDraftStatus={(id, st) => handleSetDraftStatus(id, st)}
          />
        )}

        {activeTab === 'insights' && <ClassInsightsView prospects={displayProspects} />}

        {activeTab === 'history' && !readOnly && (
          <HistoryLabView
            savedClasses={savedClasses}
            activeClassId={activeClass.id}
            activeClassName={activeClass.name}
            prospects={displayProspects}
            settings={displaySettings}
            isSignedIn={Boolean(user)}
            readOnly={readOnly}
            onSelectClass={(id) => {
              const found = savedClasses.find((c) => c.id === id);
              if (found) {
                setActiveClass(found);
                setHasUnsavedChanges(false);
              }
            }}
            onDeleteClass={handleDeleteClass}
            onUpdateSettings={(settings: FormulaSettings) =>
              updateWorkingClass((prev) => ({ ...prev, settings }))
            }
            onUpdatePostDraft={(prospectId, ovr, note) =>
              updateWorkingClass((prev) => ({
                ...prev,
                prospects: prev.prospects.map((p) =>
                  p.id === prospectId ? { ...p, postDraftOvr: ovr, postDraftNote: note } : p
                ),
              }))
            }
            onSaveAsNewClass={() => persistClass(activeClass, true)}
          />
        )}
      </main>

      <ProspectDrawer
        prospect={selectedProspect}
        settings={displaySettings}
        savedClasses={savedClasses}
        activeClassId={activeClass.id}
        readOnly={readOnly}
        onClose={() => setSelectedProspectId(null)}
        onSetDraftStatus={(id, st) => handleSetDraftStatus(id, st)}
        onSaveNotes={handleSaveNotes}
        onEditProspect={(p) => {
          setSelectedProspectId(null);
          setModalMode({ open: true, tab: 'scout', editing: p });
        }}
        onDeleteProspect={handleDeleteProspect}
      />

      {modalMode.open && !readOnly && (
        <ScoutImportModal
          initialTab={modalMode.tab}
          editingProspect={modalMode.editing}
          settings={displaySettings}
          currentClassName={displayName}
          currentScoredProspects={displayProspects}
          onClose={() => setModalMode({ open: false, tab: 'scout', editing: null })}
          onSaveProspect={handleSaveProspect}
          onImportClass={handleImportClass}
          onLoadSampleClass={() => {
            setActiveClass(buildInitialSampleClass());
            setHasUnsavedChanges(false);
            setActiveTab('big-board');
          }}
        />
      )}

      {shareModalOpen && !readOnly && (
        <ShareModal
          className={displayName}
          shareUrl={shareUrl}
          publishing={publishingShare}
          onClose={() => setShareModalOpen(false)}
          onPublish={handlePublishShare}
          onRevoke={handleRevokeShare}
        />
      )}

      {newClassModalOpen && !readOnly && (
        <NewClassModal
          defaultKeepNeeds={activeClass.id !== 'sample_normal_01'}
          onClose={() => setNewClassModalOpen(false)}
          onCreate={handleCreateNewClass}
        />
      )}
    </div>
  );
}
