/**
 * @license
 * SPDX-License-Identifier: Apache-2.0
 */

import React, { useState, useEffect, useRef, lazy, Suspense, useMemo } from 'react';
import { motion } from 'motion/react';
import {
  Target,
  Sparkles,
  Trophy,
  Shield,
  Scale,
  Play,
  Calendar,
  Palette,
  Heart,
  Flame,
  ShieldCheck,
  BookOpen,
  Sword,
  Crown,
  Music,
  CheckCircle2,
  Circle,
  Trash2,
  Edit2,
  Save,
  Plus,
  Wrench,
  ChevronDown,
  ChevronUp,
  ChevronRight,
  Info,
  RefreshCw,
  Clock,
  History,
  CloudLightning,
  AlertCircle,
  Cloud,
  Check,
  Sun,
  Moon,
  Download,
  Upload,
  TrendingUp,
  TrendingDown,
  Bell,
  MoreHorizontal,
  UserRound,
  Swords,
  Sprout,
  FlaskConical,
  Lock,
  Volume2,
  VolumeX,
  Leaf,
  Compass
} from 'lucide-react';

import { Quest, LedgerEntry, UserClass, StatType, STATS, CLASSES, FrictionItem, Debuff, TriggerEvent, TraitGoal, CustomPath, TraitId, TraitCheckin, FocusSession } from './types';
import Sigil from './components/Sigil';
import RadarChart from './components/RadarChart';
import Chronicle from './components/Chronicle';
import TaskSkillTree from './components/TaskSkillTree';
import PathsView from './components/PathsView';
import SwipeRow from './components/SwipeRow';
import PhoneFold from './components/PhoneFold';
import ClassPicker from './components/ClassPicker';
import ClassHero from './components/ClassHero';
import { NODES } from './data/lifeTree';
import { lifeNodeId, nodeSetsFromQuests, MAX_PATHS } from './utils/paths';
import { getFeel, setFeel as persistFeel, FeelSettings, celebrateCompletion, celebrateStreak, playSfx, buzz } from './utils/feedback';
import { computeShields, shieldedStreak, streakMilestoneReached, streakMilestoneLine, SHIELD_CAP } from './utils/shields';
import DiagnosticsPanel from './components/DiagnosticsPanel';
import DebuffPanel from './components/DebuffPanel';
import TraitPanel from './components/TraitPanel';
import DawnRitual from './components/DawnRitual';
import Campfire from './components/Campfire';
import { pushActiveHere, disablePush } from './utils/push';
import { pickBounty, bountyClaimed, daysAway, comebackQuest, COMEBACK_DAYS } from './utils/retention';
import WeeklyRecap from './components/WeeklyRecap';
import LegendCard from './components/LegendCard';
import JourneyCard from './components/JourneyCard';
import BuddyCard from './components/BuddyCard';
import ShadowLairs, { ReplacementPlan } from './components/ShadowLairs';
import PactsCard from './components/PactsCard';
import IdentityCard from './components/IdentityCard';
import { willpower as countWillpower, SURF_XP, HONEST_XP, pactDue, identityOf, identityVotes, graduationReady, nextDifficulty } from './utils/cure';
import { needsMedicalNotice } from './utils/safety';
import ArmoryCard, { gearOf } from './components/ArmoryCard';
import RenownCard from './components/RenownCard';
import { duelHistory, liveDuel, vowOpen } from './utils/renown';
import { ArmoryState, EMPTY_ARMORY, cleanArmory, ArmoryProgress, perfectDays as countPerfectDays, renownOf, activeSet, collectionCount, Vow, boonsOf, applyBoons, wardBonus, fireLevel, isUnlocked } from './utils/armory';
import { ALL_ARMORY, Slot, itemById } from './data/armory';
import { JOURNEY, journeyState, oathTrack, closestTrack } from './utils/journey';
import { buildNudge } from './utils/nudge';
import type { Nudge } from '../supabase/functions/hq-push/messages';
import { legendFor, legendStats, legendProgress, legendEvents, LegendTiers, Tier } from './utils/legends';
import { resolveLook } from './data/classHeroes';
import {
  loadReminders,
  saveReminders,
  loadFired,
  markFired,
  dueReminders,
  REMINDER_META,
  ReminderSettings,
  ReminderKey,
} from './utils/reminders';
import { ACHIEVEMENTS } from './utils/achievements';
import { useIsDesktop, useMediaQuery, useStickyTop } from './utils/useMedia';
import FocusPanel, { FocusBar, FocusChip, FocusRowButton, FocusTitle, FocusView } from './components/FocusTimer';
import {
  FocusRun, loadRun, saveRun, startRun, pauseRun, resumeRun, remainingMs, elapsedMinutes, makeSession, nextBlockNumber,
  loadLastBlock, saveLastBlock, breakMinutes, breakIdea, focusMinutesOn, formatMinutes, showsFocus, DEFAULT_FOCUS_MINUTES,
} from './utils/focus';

// Split out of the initial bundle — a modal and a one-off overlay that only
// mount on demand, so their code (and confetti) loads when first needed.
const AddQuestModal = lazy(() => import('./components/AddQuestModal'));
const ForgePathModal = lazy(() => import('./components/ForgePathModal'));
const MasteryCelebration = lazy(() => import('./components/MasteryCelebration'));
// Screens that only open on demand load in their own chunks, so the first
// paint has less to download. Resist is fetched while idle right after
// start-up and then rendered directly (no Suspense pause), so it still
// opens instantly when an urge hits.
type ResistFlowType = typeof import('./components/ResistFlow').default;
let resistReady: ResistFlowType | null = null;
const loadResist = () => import('./components/ResistFlow').then((m) => { resistReady = m.default; return m; });
const ResistFlowLazy = lazy(loadResist);
const RemindersModal = lazy(() => import('./components/RemindersModal'));
const WelcomeBack = lazy(() => import('./components/WelcomeBack'));
const ChapterMoment = lazy(() => import('./components/ChapterMoment'));
const OathMoment = lazy(() => import('./components/OathMoment'));
const GraduationMoment = lazy(() => import('./components/GraduationMoment'));
const IntroTour = lazy(() => import('./components/IntroTour'));
const QuickIntro = lazy(() => import('./components/QuickIntro'));

// Real-world Supabase Sync client and service
import { supabase } from './utils/supabase';
import { registerCharacter, signInCharacter, idFromUser, pullSave, pushSave, mergeSaves, SaveStateData } from './utils/syncService';
import { migrate } from './utils/migrate';
import { uid } from './utils/id';
import { trackDay, metricsOn, setMetricsOn } from './utils/metrics';
import { buildLocalSave, buildCloudSave } from './utils/saveState';

import {
  toDateStr,
  getMonday,
  getDaysAgoStr,
  getPreviousDateStr,
  getNextDateStr,
  getPreviousWeekMonday,
  calculateQuestXp,
  getLevelAndProgress,
  getCharacterTitle,
  getStatRank,
  getDailyQuestStreak,
  getWeeklyQuestStreak,
  getAppWideStreak,
  getMockSaveData,
  getUnlockProgress,
  getAutomaticity,
  getAutomaticityState,
  getDayPhase,
  REFLECTION_XP,
  daysBetween,
} from './utils/logic';
import {
  buildCompletionEntry,
  removeDayCompletions,
  removeOneCompletion,
  removeAllCompletions,
  updateQuestInList,
} from './utils/questActions';

const SAVE_KEY = 'habitquest:save:v1';

// A one-time environment change (friction item) is worth a flat XP reward.
const FRICTION_XP = 25;

// Inline input for adding a friction item to a quest.
function FrictionAddRow({ onAdd }: { onAdd: (text: string, kind: 'reduce' | 'add') => void }) {
  const [text, setText] = useState('');
  const [kind, setKind] = useState<'reduce' | 'add'>('reduce');
  const submit = () => {
    if (!text.trim()) return;
    onAdd(text, kind);
    setText('');
  };
  return (
    <div className="flex items-center gap-1.5 pt-1">
      <button
        type="button"
        onClick={() => setKind(kind === 'reduce' ? 'add' : 'reduce')}
        className={`font-mono text-[8px] uppercase tracking-wider px-1.5 py-1 rounded border shrink-0 cursor-pointer ${
          kind === 'reduce'
            ? 'text-emerald-400 border-emerald-500/30'
            : 'text-rose-400 border-rose-500/30'
        }`}
        title="Reduce friction makes the good habit easier; add friction makes a bad one harder"
      >
        {kind}
      </button>
      <input
        value={text}
        onChange={(e) => setText(e.target.value)}
        onKeyDown={(e) => {
          if (e.key === 'Enter') {
            e.preventDefault();
            submit();
          }
        }}
        placeholder="one change to your surroundings…"
        className="flex-1 min-w-0 bg-[#050510]/60 border border-white/5 focus:border-[#d4af37]/40 rounded px-2 py-1 text-[11px] text-slate-200 placeholder-slate-600 outline-none"
      />
      <button
        type="button"
        onClick={submit}
        className="text-slate-500 hover:text-[#d4af37] cursor-pointer shrink-0"
        title="Add"
      >
        <Plus className="w-3.5 h-3.5" />
      </button>
    </div>
  );
}

export default function App() {
  // ---------------------------------------------------------
  // CORE STATE
  // ---------------------------------------------------------
  const [userName, setUserName] = useState<string>('Abdallah');
  const [userClass, setUserClass] = useState<UserClass>('scholar');
  const [heroLook, setHeroLook] = useState<string>('');
  const [armory, setArmory] = useState<ArmoryState>(EMPTY_ARMORY);
  const [quests, setQuests] = useState<Quest[]>([]);
  const [ledger, setLedger] = useState<LedgerEntry[]>([]);
  const [frictionItems, setFrictionItems] = useState<FrictionItem[]>([]);
  const [expandedFriction, setExpandedFriction] = useState<Set<string>>(new Set());
  const [debuffs, setDebuffs] = useState<Debuff[]>([]);
  const [triggerEvents, setTriggerEvents] = useState<TriggerEvent[]>([]);
  const [traitGoals, setTraitGoals] = useState<TraitGoal[]>([]);
  const [customPaths, setCustomPaths] = useState<CustomPath[]>([]);
  // Focus timer blocks (see utils/focus) — saved and synced, no XP of their own.
  const [focusSessions, setFocusSessions] = useState<FocusSession[]>([]);
  // Soft-delete tombstones so a sync can't resurrect a record deleted here.
  const [deletedIds, setDeletedIds] = useState<string[]>([]);
  // Real users track the real date; the demo mockup keeps its frozen clock.
  const [liveClock, setLiveClock] = useState<boolean>(false);
  // The debuff module's data is the most sensitive in the app — kept on this
  // device by default, and only synced if the user turns it on.
  const [debuffLocalOnly, setDebuffLocalOnly] = useState<boolean>(true);
  const [currentMockDate, setCurrentMockDate] = useState<string>('2026-07-18'); // Saturdays match the mockup
  const [timeframe, setTimeframe] = useState<'7' | '30' | 'all'>('30');
  
  // Character Onboarding Screen States
  const [hasCreatedCharacter, setHasCreatedCharacter] = useState<boolean>(() => {
    const saved = localStorage.getItem(SAVE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        return parsed.hasCreatedCharacter ?? true;
      } catch {
        return false;
      }
    }
    return false;
  });
  const [creationName, setCreationName] = useState('');
  const [creationClass, setCreationClass] = useState<UserClass>('warrior');
  const [creationLook, setCreationLook] = useState<string>('');
  const [showSyncInline, setShowSyncInline] = useState(false);
  const [creationEmail, setCreationEmail] = useState('');
  const [isSyncingLanding, setIsSyncingLanding] = useState(false);

  // UI states
  const [questViewMode, setQuestViewMode] = useState<'list' | 'tree' | 'paths'>('tree');
  // Forge a Path modal: open with no path = forge new; with a path = reforge it.
  const [isForgeOpen, setIsForgeOpen] = useState(false);
  const [editingPath, setEditingPath] = useState<CustomPath | null>(null);
  const [mainTab, setMainTab] = useState<'quests' | 'character' | 'growth'>('character');
  // PC layout: the side column sticks while the main column scrolls.
  const isDesktop = useIsDesktop();
  // Phones and tablets can keep the earlier ("classic") design. PC always
  // uses the current one, so `classic` is only ever true below 1024px.
  const LOOK_KEY = 'habitquest:look';
  const [look, setLook] = useState<'new' | 'classic'>(() => {
    try { return localStorage.getItem(LOOK_KEY) === 'classic' ? 'classic' : 'new'; } catch { return 'new'; }
  });
  const classic = look === 'classic' && !isDesktop;
  useEffect(() => {
    try { localStorage.setItem(LOOK_KEY, look); } catch { /* private mode: keep it for this visit */ }
  }, [look]);
  useEffect(() => {
    document.documentElement.classList.toggle('look-classic', classic);
  }, [classic]);
  const isWide = useMediaQuery('(min-width: 1536px)');
  const sideRef = useRef<HTMLDivElement>(null);
  const sideTop = useStickyTop(sideRef, 28, isDesktop && mainTab !== 'growth');
  // The walk-through after creating a hero. 'pending' survives a reload mid-tour.
  const TOUR_KEY = 'habitquest:tour';
  const [tour, setTour] = useState(() => {
    try {
      return localStorage.getItem('habitquest:tour') === 'pending';
    } catch {
      return false;
    }
  });
  const startTour = () => {
    try { localStorage.setItem(TOUR_KEY, 'pending'); } catch { /* still show it this time */ }
    // Clear the stage: nothing may sit over the app while the tour points at it.
    setIsEditingCharacter(false);
    setIsSyncOpen(false);
    setIsMoreOpen(false);
    setIsRemindersOpen(false);
    setIsDiagOpen(false);
    setIsAddQuestOpen(false);
    setIsForgeOpen(false);
    setResist(null);
    setTour(true);
  };
  // The short first-run introduction (before the optional full tour). 'pending' survives a reload.
  const INTRO_KEY = 'habitquest:intro';
  const [intro, setIntro] = useState(() => {
    try {
      return localStorage.getItem('habitquest:intro') === 'pending';
    } catch {
      return false;
    }
  });
  const endIntro = (then: 'explore' | 'tour') => {
    try { localStorage.removeItem(INTRO_KEY); } catch { /* fine */ }
    setIntro(false);
    if (then === 'tour') startTour();
    else {
      setMainTab('quests');
      window.scrollTo({ top: 0 });
    }
  };
  const endTour = (finished: boolean) => {
    try { localStorage.removeItem(TOUR_KEY); } catch { /* fine */ }
    setTour(false);
    if (finished) setMainTab('quests');
    window.scrollTo({ top: 0 });
  };
  const [questFilter, setQuestFilter] = useState<'all' | StatType>('all');
  const [isAddQuestOpen, setIsAddQuestOpen] = useState(false);
  const [editingQuest, setEditingQuest] = useState<Quest | null>(null);
  const [isRemindersOpen, setIsRemindersOpen] = useState(false);
  // Phone header: secondary actions live in a ⋯ menu; diagnostics opens as a sheet.
  const [isMoreOpen, setIsMoreOpen] = useState(false);
  // Quest rows: the PC row whose details are open, and the phone details sheet.
  // (Hooks stay up here, above the character-creation early return.)
  const [openRow, setOpenRow] = useState<string | null>(null);
  const [sheetId, setSheetId] = useState<string | null>(null);
  useEffect(() => {
    if (!sheetId) return;
    const onKey = (e: KeyboardEvent) => { if (e.key === 'Escape') setSheetId(null); };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [sheetId]);
  const [isDiagOpen, setIsDiagOpen] = useState(false);
  // Phones list unlocked achievements and fold the locked ones behind a toggle (classic design).
  const [showLockedAch, setShowLockedAch] = useState(false);
  // PC badge grid: the badge being pointed at (or tapped), shown below the grid.
  const [achFocus, setAchFocus] = useState<string | null>(null);
  const [reminders, setReminders] = useState<ReminderSettings>(() => loadReminders());
  const [isEditingCharacter, setIsEditingCharacter] = useState(false);
  const [editName, setEditName] = useState('Abdallah');
  const [editClass, setEditClass] = useState<UserClass>('scholar');
  const [editLook, setEditLook] = useState<string>('');
  const [hoveredAchievement, setHoveredAchievement] = useState<string | null>(null);
  const [toastMessage, setToastMessage] = useState<string | null>(null);
  // Full-screen celebration shown when a quest crosses into "mastered".
  const [mastery, setMastery] = useState<{ title: string; subtitle: string } | null>(null);
  // Feel layer (per device): sound is opt-in, Calm mode tones effects down.
  const [feel, setFeelState] = useState<FeelSettings>(() => getFeel());
  const updateFeel = (patch: Partial<FeelSettings>) => {
    const next = { ...feel, ...patch };
    persistFeel(next);
    setFeelState(next);
    if (patch.sound) playSfx('tick');
  };
  // A day-streak milestone banner (7 / 30 / 100 / 365) and the quest that was
  // just completed (drives the ring pop + flame flare on its card).
  const [streakBanner, setStreakBanner] = useState<number | null>(null);
  const [justDone, setJustDone] = useState<string | null>(null);

  // Cloud Sync Real State
  const [isSyncOpen, setIsSyncOpen] = useState(false);
  const [syncEmail, setSyncEmail] = useState<string | null>(null);
  const [emailInput, setEmailInput] = useState('');
  const [isSyncing, setIsSyncing] = useState(false);
  // Character ID + password sync (shared by the header and onboarding forms).
  const [syncPw, setSyncPw] = useState('');
  // Anonymous retention counts (per device, opt-out; see utils/metrics).
  const [metricsEnabled, setMetricsEnabled] = useState(() => metricsOn());
  const [syncMode, setSyncMode] = useState<'signin' | 'create'>('signin');

  // PWA Install State
  const [deferredPrompt, setDeferredPrompt] = useState<any>(null);

  useEffect(() => {
    const handleBeforeInstallPrompt = (e: any) => {
      // Prevent the mini-infobar from appearing on mobile
      e.preventDefault();
      // Stash the event so it can be triggered later.
      setDeferredPrompt(e);
    };

    window.addEventListener('beforeinstallprompt', handleBeforeInstallPrompt);

    return () => {
      window.removeEventListener('beforeinstallprompt', handleBeforeInstallPrompt);
    };
  }, []);

  const handleInstallApp = async () => {
    if (!deferredPrompt) {
      showToast('App installation is only available on supported browsers or if not already installed.');
      return;
    }
    // Show the install prompt
    deferredPrompt.prompt();
    // Wait for the user to respond to the prompt
    const { outcome } = await deferredPrompt.userChoice;
    // We've used the prompt, and can't use it again, throw it away
    setDeferredPrompt(null);
  };

  // Retention counts: once a day, and again when today's quest count changes.
  const todayLogs = ledger.reduce((n, e) => (e.date === currentMockDate ? n + 1 : n), 0);
  const pingRef = useRef({ day: currentMockDate, logs: todayLogs, signedIn: !!syncEmail, live: liveClock });
  pingRef.current = { day: currentMockDate, logs: todayLogs, signedIn: !!syncEmail, live: liveClock };
  useEffect(() => {
    if (!metricsEnabled) return;
    const t = setTimeout(() => { const { live, ...ping } = pingRef.current; void trackDay(ping, live); }, 2000);
    return () => clearTimeout(t);
  }, [metricsEnabled, liveClock, currentMockDate, todayLogs, syncEmail]);
  useEffect(() => {
    const onShow = () => {
      if (document.visibilityState !== 'visible' || !metricsEnabled) return;
      const { live, ...ping } = pingRef.current;
      void trackDay(ping, live);
    };
    document.addEventListener('visibilitychange', onShow);
    return () => document.removeEventListener('visibilitychange', onShow);
  }, [metricsEnabled]);

  const handleExportData = () => {
    // Export the complete, current-schema save (the old version-1 export dropped
    // friction, debuffs, traits, tombstones and dates — a lossy backup).
    const data = buildLocalSave({
      userName, userClass, heroLook, armory, quests, ledger, frictionItems, debuffs, triggerEvents,
      traitGoals, customPaths, focusSessions, deletedIds, liveClock, debuffLocalOnly, currentMockDate, hasCreatedCharacter, syncEmail,
    });
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `habitquest-save-${new Date().toISOString().split('T')[0]}.json`;
    document.body.appendChild(a);
    a.click();
    document.body.removeChild(a);
    URL.revokeObjectURL(url);
    showToast('Save data exported successfully!');
  };

  // Import a previously-exported save: parse → validate → migrate → apply.
  // Overwrites the current character, so it confirms first and never crashes
  // on a bad file.
  const importInputRef = useRef<HTMLInputElement>(null);

  const handleImportData = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reset = () => { if (importInputRef.current) importInputRef.current.value = ''; };
    const reader = new FileReader();
    reader.onload = () => {
      try {
        const parsed = JSON.parse(String(reader.result));
        if (!parsed || typeof parsed !== 'object' || !Array.isArray(parsed.quests) || !Array.isArray(parsed.ledger)) {
          showToast("That file doesn't look like a Habit-Life-Quest save.");
          reset();
          return;
        }
        if (!window.confirm('Importing replaces your current character and all progress on this device. Continue?')) {
          reset();
          return;
        }
        const migrated = migrate(parsed);
        const isLive = migrated.liveClock ?? Boolean(migrated.hasCreatedCharacter);
        const today = toDateStr(new Date());
        const fields = {
          userName: migrated.userName || 'Adventurer',
          userClass: migrated.userClass || 'scholar',
          heroLook: migrated.heroLook || '',
          armory: cleanArmory(migrated.armory),
          quests: migrated.quests || [],
          ledger: migrated.ledger || [],
          frictionItems: migrated.frictionItems || [],
          debuffs: migrated.debuffs || [],
          triggerEvents: migrated.triggerEvents || [],
          traitGoals: migrated.traitGoals || [],
          customPaths: migrated.customPaths || [],
          focusSessions: migrated.focusSessions || [],
          deletedIds: migrated.deletedIds || [],
          liveClock: isLive,
          debuffLocalOnly: migrated.debuffLocalOnly ?? debuffLocalOnly,
          currentMockDate: isLive ? today : (migrated.currentMockDate || today),
          hasCreatedCharacter: true,
          syncEmail,
        };
        setUserName(fields.userName);
        setUserClass(fields.userClass as UserClass);
        setHeroLook(fields.heroLook);
        setArmory(cleanArmory(fields.armory));
        setQuests(fields.quests);
        setLedger(fields.ledger);
        setFrictionItems(fields.frictionItems);
        setDebuffs(fields.debuffs);
        setTriggerEvents(fields.triggerEvents);
        setTraitGoals(fields.traitGoals);
        setCustomPaths(fields.customPaths);
        setFocusSessions(fields.focusSessions);
        setDeletedIds(fields.deletedIds);
        setLiveClock(fields.liveClock);
        setDebuffLocalOnly(fields.debuffLocalOnly);
        setCurrentMockDate(fields.currentMockDate);
        setHasCreatedCharacter(true);
        localStorage.setItem(SAVE_KEY, JSON.stringify(buildLocalSave(fields)));
        showToast(`Save imported — welcome back, ${fields.userName}.`);
      } catch {
        showToast("Couldn't read that file — is it a valid save export?");
      } finally {
        reset();
      }
    };
    reader.onerror = () => { showToast('Failed to read the file.'); reset(); };
    reader.readAsText(file);
  };

  // Theme State
  const [theme, setTheme] = useState<'dark' | 'light'>(() => {
    const saved = localStorage.getItem('habitquest:theme');
    return (saved as 'dark' | 'light') || 'dark';
  });

  useEffect(() => {
    localStorage.setItem('habitquest:theme', theme);
    if (theme === 'light') {
      document.documentElement.classList.add('light-theme');
    } else {
      document.documentElement.classList.remove('light-theme');
    }
  }, [theme]);

  // Day/night cycle — driven by the wall clock, re-checked each minute so the
  // page shifts phase (and the Campfire theme) without a reload.
  const [nowHour, setNowHour] = useState<number>(() => new Date().getHours());
  useEffect(() => {
    const tick = () => setNowHour(new Date().getHours());
    const t = setInterval(tick, 60_000);
    return () => clearInterval(t);
  }, []);
  const dayPhase = getDayPhase(nowHour);

  // Which top-level cards show, by tab. Splitting the one long page into
  // Quests / Character / Growth is the main lever against visual overload.
  const show = (tab: 'quests' | 'character' | 'growth') => (mainTab === tab ? '' : 'hidden');

  // After 8 PM the ambient warms toward firelight (only once a real character
  // exists, so onboarding isn't tinted).
  useEffect(() => {
    document.documentElement.classList.toggle(
      'campfire',
      dayPhase === 'campfire' && hasCreatedCharacter,
    );
  }, [dayPhase, hasCreatedCharacter]);

  // Welcome back: after a few days away, open on a warm screen once that day.
  // Waits for the ledger and any cloud merge to settle, so a stale device
  // doesn't greet someone who was active elsewhere yesterday.
  const [welcomeDays, setWelcomeDays] = useState(0);
  useEffect(() => {
    if (!hasCreatedCharacter || isSyncing) return;
    const t = setTimeout(() => {
      const d = daysAway(ledger, currentMockDate);
      if (d < COMEBACK_DAYS) return;
      const KEY = 'habitquest:welcome-back';
      try {
        if (localStorage.getItem(KEY) === currentMockDate) return;
        localStorage.setItem(KEY, currentMockDate);
      } catch {
        /* still show it */
      }
      setWelcomeDays(d);
    }, 1500);
    return () => clearTimeout(t);
  }, [hasCreatedCharacter, isSyncing, ledger, currentMockDate]);

  // Deep links from notifications: /?view=recap (Sunday recap), /?view=legend ("almost unlocked").
  useEffect(() => {
    const open = () => {
      const params = new URLSearchParams(window.location.search);
      const view = params.get('view');
      if (view !== 'recap' && view !== 'legend' && view !== 'quests') return;
      if (view === 'quests') setMainTab('quests');
      else {
        setMainTab('character');
        const target = view === 'recap' ? 'weekly-recap' : 'legend-card';
        setTimeout(() => document.getElementById(target)?.scrollIntoView({ behavior: 'smooth', block: 'start' }), 350);
      }
      params.delete('view');
      const q = params.toString();
      window.history.replaceState(null, '', window.location.pathname + (q ? `?${q}` : '') + window.location.hash);
    };
    open();
    // An already-open app is told by the service worker when the notification is tapped.
    const onMsg = (e: MessageEvent) => {
      if (e.data?.type !== 'hq-open' || typeof e.data.url !== 'string') return;
      window.history.replaceState(null, '', e.data.url);
      open();
    };
    navigator.serviceWorker?.addEventListener('message', onMsg);
    return () => navigator.serviceWorker?.removeEventListener('message', onMsg);
  }, []);

  // Persist reminder settings.
  useEffect(() => {
    saveReminders(reminders);
  }, [reminders]);

  // Fire due reminders while the app is open/backgrounded. Local only — real
  // closed-app push needs a server. Checked on mount and every 30s.
  useEffect(() => {
    if (!reminders.enabled) return;
    const fire = async (key: ReminderKey) => {
      const meta = REMINDER_META[key];
      const opts: NotificationOptions = {
        body: meta.body,
        tag: `hlq-${key}`,
        icon: '/logo-192.png',
        badge: '/logo-192.png',
        data: { url: meta.url || '/' },
      };
      try {
        const reg = await navigator.serviceWorker?.ready;
        if (reg && 'showNotification' in reg) {
          await reg.showNotification(meta.title, opts);
        } else if (typeof Notification !== 'undefined') {
          new Notification(meta.title, opts);
        }
      } catch {
        /* ignore */
      }
    };
    const check = () => {
      if (typeof Notification === 'undefined' || Notification.permission !== 'granted') return;
      // Closed-app push is on for this device: the server sends these, so stand down.
      if (pushActiveHere()) return;
      const now = new Date();
      const todayStr = toDateStr(now);
      dueReminders(reminders, now, loadFired(), todayStr).forEach((key) => {
        markFired(key, todayStr);
        fire(key);
      });
    };
    check();
    const t = setInterval(check, 30_000);
    return () => clearInterval(t);
  }, [reminders]);


  // Helper to pull remote save state, merge with local state, and push back
  const handleInitialMerge = async (userId: string, email: string) => {
    setIsSyncing(true);
    setIsSyncingLanding(true);
    try {
      const res = await pullSave(userId);
      if (res.success && res.saveState) {
        let localState: SaveStateData = buildCloudSave({
          userName, userClass, heroLook, armory, quests, ledger, frictionItems, debuffs, triggerEvents,
          traitGoals, customPaths, focusSessions, deletedIds, liveClock, debuffLocalOnly, currentMockDate, hasCreatedCharacter: true,
        });
        
        const saved = localStorage.getItem(SAVE_KEY);
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            const migrated = migrate(parsed);
            localState = buildCloudSave({
              userName: migrated.userName,
              userClass: migrated.userClass,
              heroLook: migrated.heroLook || '',
          armory: cleanArmory(migrated.armory),
              quests: migrated.quests,
              ledger: migrated.ledger,
              frictionItems: migrated.frictionItems || [],
              debuffs: migrated.debuffs || [],
              triggerEvents: migrated.triggerEvents || [],
              traitGoals: migrated.traitGoals || [],
          customPaths: migrated.customPaths || [],
          focusSessions: migrated.focusSessions || [],
              deletedIds: migrated.deletedIds || [],
              liveClock: migrated.liveClock ?? Boolean(migrated.hasCreatedCharacter),
              debuffLocalOnly,
              currentMockDate: migrated.currentMockDate,
              hasCreatedCharacter: true,
            });
          } catch (e) {
            console.error('Error parsing local storage before merge:', e);
          }
        }
        
        const merged = mergeSaves(localState, res.saveState);
        
        // Update local React states
        setUserName(merged.userName);
        setUserClass(merged.userClass as UserClass);
        setHeroLook(merged.heroLook || '');
        setArmory(cleanArmory(merged.armory));
        setQuests(merged.quests);
        setLedger(merged.ledger);
        setFrictionItems(merged.frictionItems || []);
        setTraitGoals(merged.traitGoals || []);
        setCustomPaths(merged.customPaths || []);
        setFocusSessions(merged.focusSessions || []);
        setDeletedIds(merged.deletedIds || []);
        const mergedLive = merged.liveClock ?? Boolean(merged.hasCreatedCharacter);
        setLiveClock(mergedLive);
        if (!debuffLocalOnly) {
          setDebuffs(merged.debuffs || []);
          setTriggerEvents(merged.triggerEvents || []);
        }
        if (mergedLive) {
          setCurrentMockDate(toDateStr(new Date()));
        } else if (merged.currentMockDate) {
          setCurrentMockDate(merged.currentMockDate);
        }
        setHasCreatedCharacter(true);
        setSyncEmail(email);
        
        // Push merged state back to Supabase
        await pushSave(userId, email, merged);
        showToast('Save merged with cloud storage!');
      } else if (res.success) {
        // No remote save exists, push current local state to cloud
        let localState: SaveStateData = buildCloudSave({
          userName, userClass, heroLook, armory, quests, ledger, frictionItems, debuffs, triggerEvents,
          traitGoals, customPaths, focusSessions, deletedIds, liveClock, debuffLocalOnly, currentMockDate, hasCreatedCharacter: true,
        });
        
        const saved = localStorage.getItem(SAVE_KEY);
        if (saved) {
          try {
            const parsed = JSON.parse(saved);
            const migrated = migrate(parsed);
            localState = buildCloudSave({
              userName: migrated.userName,
              userClass: migrated.userClass,
              heroLook: migrated.heroLook || '',
          armory: cleanArmory(migrated.armory),
              quests: migrated.quests,
              ledger: migrated.ledger,
              frictionItems: migrated.frictionItems || [],
              debuffs: migrated.debuffs || [],
              triggerEvents: migrated.triggerEvents || [],
              traitGoals: migrated.traitGoals || [],
          customPaths: migrated.customPaths || [],
          focusSessions: migrated.focusSessions || [],
              deletedIds: migrated.deletedIds || [],
              liveClock: migrated.liveClock ?? Boolean(migrated.hasCreatedCharacter),
              debuffLocalOnly,
              currentMockDate: migrated.currentMockDate,
              hasCreatedCharacter: true,
            });
          } catch (e) {
            console.error('Error parsing local storage before push:', e);
          }
        }
        
        await pushSave(userId, email, localState);
        setSyncEmail(email);
        showToast('Initial backup complete. Live sync active!');
      } else {
        showToast(`Sync warning: ${res.error || 'could not fetch cloud save'}`);
      }
    } catch (err) {
      console.error('Merge error:', err);
    } finally {
      setIsSyncing(false);
      setIsSyncingLanding(false);
    }
  };

  // ---------------------------------------------------------
  // INITIAL LOAD & SCHEMA MIGRATION
  // ---------------------------------------------------------
  useEffect(() => {
    const saved = localStorage.getItem(SAVE_KEY);
    if (saved) {
      try {
        const parsed = JSON.parse(saved);
        
        // Simple schema migration function
        // Keeps old saves alive forever across schema changes v1 -> v4
        const migrated = migrate(parsed);
        
        setUserName(migrated.userName);
        setUserClass(migrated.userClass);
        setHeroLook(migrated.heroLook || '');
        setArmory(cleanArmory(migrated.armory));
        setQuests(migrated.quests);
        setLedger(migrated.ledger);
        setFrictionItems(migrated.frictionItems || []);
        setDebuffs(migrated.debuffs || []);
        setTriggerEvents(migrated.triggerEvents || []);
        setTraitGoals(migrated.traitGoals || []);
        setCustomPaths(migrated.customPaths || []);
        setFocusSessions(migrated.focusSessions || []);
        setDeletedIds(migrated.deletedIds || []);
        const isLive = migrated.liveClock ?? Boolean(migrated.hasCreatedCharacter);
        setLiveClock(isLive);
        if (migrated.debuffLocalOnly !== undefined) setDebuffLocalOnly(migrated.debuffLocalOnly);
        // A live-clock user's "today" is the real today, not the stored date.
        if (isLive) {
          setCurrentMockDate(toDateStr(new Date()));
        } else if (migrated.currentMockDate) {
          setCurrentMockDate(migrated.currentMockDate);
        }
        if (migrated.hasCreatedCharacter !== undefined) {
          setHasCreatedCharacter(migrated.hasCreatedCharacter);
        } else {
          setHasCreatedCharacter(true);
        }
        if (migrated.syncEmail) {
          setSyncEmail(migrated.syncEmail);
        }
      } catch (err) {
        console.error('Failed to parse save state, loading default mockup state', err);
        loadMockupState();
      }
    } else {
      loadMockupState();
    }
  }, []);

  // Listen to Supabase auth changes
  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => {
      if (session) {
        setSyncEmail(idFromUser(session.user));
        handleInitialMerge(session.user?.id, idFromUser(session.user));
      }
    });

    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      if (session) {
        setSyncEmail(idFromUser(session.user));
      } else {
        setSyncEmail(null);
      }
    });

    return () => {
      subscription.unsubscribe();
    };
  }, []);

  // Save changes to localStorage whenever core state updates
  useEffect(() => {
    if (quests.length > 0 || ledger.length > 0 || customPaths.length > 0) {
      const stateToSave = buildLocalSave({
        userName, userClass, heroLook, armory, quests, ledger, frictionItems, debuffs, triggerEvents,
        traitGoals, customPaths, focusSessions, deletedIds, liveClock, debuffLocalOnly, currentMockDate, hasCreatedCharacter, syncEmail,
      });
      localStorage.setItem(SAVE_KEY, JSON.stringify(stateToSave));
    }
  }, [userName, userClass, heroLook, armory, quests, ledger, frictionItems, debuffs, triggerEvents, traitGoals, customPaths, focusSessions, deletedIds, liveClock, debuffLocalOnly, currentMockDate, hasCreatedCharacter, syncEmail]);

  // Automatic background push to Supabase on state change (if signed in).
  // Debounced: a burst of edits (toggling several quests, typing) collapses
  // into a single trailing write instead of one full-blob upsert per change.
  const pushTimer = useRef<ReturnType<typeof setTimeout> | null>(null);
  // Set further down, once the legend and journey are derived; read at push
  // time (the push is debounced, so it always sees the latest value).
  const nudgeRef = useRef<Nudge | null>(null);
  useEffect(() => {
    const triggerPush = async () => {
      const { data: { session } } = await supabase.auth.getSession();
      if (session?.user) {
        const stateToSave = buildCloudSave({
          userName, userClass, heroLook, armory, quests, ledger, frictionItems, debuffs, triggerEvents,
          traitGoals, customPaths, focusSessions, deletedIds, liveClock, debuffLocalOnly, currentMockDate, hasCreatedCharacter,
          nudge: nudgeRef.current,
        });
        await pushSave(session.user.id, session.user.email || '', stateToSave);
      }
    };

    if (quests.length > 0 || ledger.length > 0 || customPaths.length > 0) {
      if (pushTimer.current) clearTimeout(pushTimer.current);
      pushTimer.current = setTimeout(triggerPush, 1200);
    }
    return () => {
      if (pushTimer.current) clearTimeout(pushTimer.current);
    };
  }, [userName, userClass, heroLook, armory, quests, ledger, frictionItems, debuffs, triggerEvents, traitGoals, customPaths, focusSessions, deletedIds, liveClock, debuffLocalOnly, currentMockDate, hasCreatedCharacter]);


  const handleHardReset = () => {
    localStorage.removeItem(SAVE_KEY);
    setUserName('');
    setUserClass('scholar');
    setHeroLook('');
    setArmory(EMPTY_ARMORY);
    setQuests([]);
    setLedger([]);
    setFrictionItems([]);
    setDebuffs([]);
    setTriggerEvents([]);
    setHasCreatedCharacter(false);
    setIsEditingCharacter(false);
    setTraitGoals([]);
    setCustomPaths([]);
    setFocusSessions([]);
    setFocusRun(null);
    setDeletedIds([]);
    setLiveClock(false);
    setCurrentMockDate(toDateStr(new Date()));
    showToast('Save Data Wiped. Beginning anew.');
  };

  const loadMockupState = () => {
    const mock = getMockSaveData('2026-07-18');
    setUserName(mock.userName);
    setUserClass(mock.userClass);
    setHeroLook('');
    setArmory(EMPTY_ARMORY);
    setQuests(mock.quests);
    setLedger(mock.ledger);
    setFrictionItems(mock.frictionItems || []);
    setDebuffs([]);
    setTriggerEvents([]);
    setTraitGoals([]);
    setCustomPaths([]);
    setFocusSessions([]);
    setFocusRun(null);
    setDeletedIds([]);
    // The demo's seeded history is anchored to a fixed date — freeze the clock.
    setLiveClock(false);
    setCurrentMockDate('2026-07-18');
    showToast('Loaded Original Mockup State!');
  };

  // Helper to trigger small status popups
  const showToast = (msg: string) => {
    setToastMessage(msg);
    setTimeout(() => setToastMessage(null), 3000);
  };
  /** Switch phones and tablets between the current and the earlier design. */
  const switchLook = (next: 'new' | 'classic') => {
    setLook(next);
    setIsMoreOpen(false);
    setSheetId(null);
    window.scrollTo({ top: 0 });
    showToast(next === 'classic' ? 'Classic design on. Switch back any time from the ⋯ menu.' : 'New design on. The classic one is under More.');
  };

  // ---------------------------------------------------------
  // DYNAMIC DERIVATION ENGINE (No totals stored!)
  // ---------------------------------------------------------
  
  // Total XP sum
  const totalXp = ledger.reduce((sum, entry) => sum + entry.xp, 0);

  // Level & level progress bounds
  const levelProgress = getLevelAndProgress(totalXp);
  const characterTitle = getCharacterTitle(levelProgress.level);

  // Total completions count
  const totalCleared = ledger.filter((e) => e.kind !== 'friction' && e.kind !== 'debuff' && e.kind !== 'trait').length;

  // App-wide active day streak (consecutive days with completions)
  const ledgerDates = ledger.map((e) => e.date);
  // Streak shields: a perfect week earns one, a missed day spends one. Derived
  // from the history, so nothing extra is stored or synced.
  const shields = useMemo(() => computeShields(ledger.map((e) => e.date), currentMockDate), [ledger, currentMockDate]);
  const appWideStreak = shieldedStreak(ledgerDates, shields.shieldedDates, currentMockDate);

  // Daily bounty: one repeatable quest a day pays +50% XP (see utils/retention).
  const bountyQuest = useMemo(
    () => (hasCreatedCharacter ? pickBounty(quests, currentMockDate, userName) : null),
    [hasCreatedCharacter, quests, currentMockDate, userName],
  );
  const bountyDone = bountyClaimed(ledger, currentMockDate);

  // Hero legend: each default hero's three upgrades, derived from the ledger.
  const lookId = resolveLook(userClass, heroLook).id;
  // The Starting Fire (first-week journey), also derived from the ledger. Its
  // Oath grants the closest legend upgrade its first piece.
  const journey = useMemo(() => journeyState(ledger, currentMockDate), [ledger, currentMockDate]);
  const { legend, grantTrack, nudge } = useMemo(() => {
    const l = legendFor(lookId);
    if (!l) return { legend: null, grantTrack: null, nudge: buildNudge(journey, null, null) };
    const stats = legendStats(ledger, currentMockDate, quests);
    const sworn = oathTrack(l, ledger, quests, journey);
    const progress = legendProgress(l, stats, sworn);
    return {
      legend: progress,
      grantTrack: sworn ?? closestTrack(legendProgress(l, stats)),
      nudge: buildNudge(journey, progress, stats),
    };
  }, [lookId, ledger, currentMockDate, quests, journey]);
  nudgeRef.current = hasCreatedCharacter ? nudge : null;
  const legendTiers = legend?.tiers ?? null;
  // The Starting Fire grows with every day logged and never goes out.
  const heroFire = hasCreatedCharacter ? fireLevel(ledger, currentMockDate) : 0;
  // Armory: what's worn, tempered by fitting quests since it was put on.
  const heroGear = useMemo(() => gearOf(armory, ledger, currentMockDate), [armory, ledger, currentMockDate]);
  const boons = useMemo(
    () => boonsOf(armory, Object.fromEntries(Object.entries(heroGear).map(([k, v]) => [k, v!.tier])) as Partial<Record<Slot, number>>),
    [armory, heroGear],
  );
  const equip = (slot: Slot, id: string | null) => {
    setArmory((a) => ({
      equipped: { ...a.equipped, [slot]: id ?? undefined },
      since: { ...a.since, [slot]: id ? currentMockDate : undefined },
    }));
    const item = itemById(id ?? undefined);
    if (item) showToast(`Equipped ${item.name}. Temper it with ${item.stat} quests.`);
  };

  // Legend moments: a new chapter gets the full-screen moment, a single
  // upgrade gets a toast. Progress is remembered per look as the highest tiers
  // seen, so first sight of an old history (or an undo and redo) stays quiet.
  const [chapterMoment, setChapterMoment] = useState(false);
  const [oathMoment, setOathMoment] = useState(false);
  useEffect(() => {
    if (!hasCreatedCharacter || isSyncing) return;
    // Wait for loading and any cloud merge to settle: on boot the app briefly
    // runs with placeholder state, which must neither be celebrated nor saved.
    const timer = setTimeout(() => {
      // The Starting Fire first: its steps outrank a legend toast, and the
      // Oath's own moment covers the piece it grants.
      let journeyCelebrated = false;
      try {
        const JKEY = 'habitquest:journey-seen';
        const raw = localStorage.getItem(JKEY);
        const seen = raw === null ? null : Number(raw);
        if (seen === null || journey.step > seen) localStorage.setItem(JKEY, String(journey.step));
        if (seen !== null && journey.step > seen) {
          journeyCelebrated = true;
          if (journey.step >= JOURNEY.length) setOathMoment(true);
          else {
            const s = JOURNEY[journey.step - 1];
            showToast(`🔥 ${s.title} — ${s.reward}`);
            playSfx('seal');
          }
        }
      } catch {
        /* storage unavailable: skip the journey fanfare */
      }
      if (!legend) return;
      const KEY = `habitquest:legend-seen:${legend.legend.lookId}`;
      let prev: LegendTiers | null = null;
      try {
        const raw = localStorage.getItem(KEY);
        if (raw) prev = JSON.parse(raw);
      } catch {
        /* treat as unseen */
      }
      const events = legendEvents(prev, legend);
      const best = (prev ? legend.tiers.map((t, i) => Math.max(t, prev![i])) : legend.tiers) as LegendTiers;
      try {
        localStorage.setItem(KEY, JSON.stringify(best));
      } catch {
        /* ignore */
      }
      if (journeyCelebrated) {
        /* already celebrated above */
      } else if (events.some((e) => e.type === 'chapter')) {
        setChapterMoment(true);
      } else {
        const piece = events.find((e) => e.type === 'piece');
        if (piece && piece.type === 'piece') {
          showToast(`✦ ${piece.track.label} upgraded: ${piece.track.names[piece.tier as Tier]}`);
          playSfx('seal');
        }
      }
    }, 900);
    return () => clearTimeout(timer);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [legend?.legend.lookId, legend?.tiers.join(','), journey.step, hasCreatedCharacter, isSyncing]);

  const [resist, setResist] = useState<{ shadowId: string | null } | null>(null);
  const [graduating, setGraduating] = useState<string | null>(null);

  // Graduation: a habit automatic enough becomes a permanent trait.
  useEffect(() => {
    if (!hasCreatedCharacter || isSyncing || graduating) return;
    const t = setTimeout(() => {
      const q = quests.find((x) => graduationReady(x, ledger, currentMockDate));
      if (!q) return;
      // One ceremony a day: a veteran with many automatic habits gets a run of
      // daily rewards rather than a wall of them.
      try {
        if (localStorage.getItem('habitquest:graduation-day') === currentMockDate) return;
        localStorage.setItem('habitquest:graduation-day', currentMockDate);
      } catch {
        /* storage unavailable: still show it */
      }
      setGraduating(q.id);
    }, 1200);
    return () => clearTimeout(t);
  }, [quests, ledger, currentMockDate, hasCreatedCharacter, isSyncing, graduating]);
  const graduate = (raise: boolean) => {
    setQuests((qs) => qs.map((q) => (q.id === graduating ? { ...q, graduatedOn: currentMockDate, difficulty: raise ? nextDifficulty(q.difficulty) : q.difficulty } : q)));
    setGraduating(null);
  };

  // Deep link from the home-screen shortcut: /?resist=1 opens Resist straight away.
  useEffect(() => {
    if (!hasCreatedCharacter) return;
    const params = new URLSearchParams(window.location.search);
    if (params.get('resist') !== '1') return;
    setResist({ shadowId: null });
    params.delete('resist');
    const q = params.toString();
    window.history.replaceState(null, '', window.location.pathname + (q ? `?${q}` : '') + window.location.hash);
  }, [hasCreatedCharacter]);

  const renderBountyBadge = (q: Quest) =>
    bountyQuest?.id === q.id ? (
      <span className="ml-1.5 inline-flex items-center rounded border border-[#d4af37]/40 bg-[#d4af37]/10 px-1 align-middle font-mono text-[8px] font-bold uppercase tracking-wider text-[#d4af37]">
        {bountyDone ? 'Bounty ✓' : 'Bounty +50%'}
      </span>
    ) : null;

  // Tell the user once (per device) when a shield is earned or used.
  useEffect(() => {
    if (!hasCreatedCharacter) return;
    const lastUsed = shields.usedOn[shields.usedOn.length - 1] || '';
    const lastEarned = shields.earnedOn[shields.earnedOn.length - 1] || '';
    const KEY = 'habitquest:shield-seen';
    let seen: { used: string; earned: string } | null = null;
    try {
      seen = JSON.parse(localStorage.getItem(KEY) || 'null');
    } catch {
      seen = null;
    }
    const remember = () => {
      try {
        localStorage.setItem(KEY, JSON.stringify({ used: lastUsed, earned: lastEarned }));
      } catch {
        /* ignore */
      }
    };
    if (!seen) {
      remember();
      return;
    }
    if (lastUsed > seen.used) {
      const weekday = new Date(`${lastUsed}T00:00:00`).toLocaleDateString('en-US', { weekday: 'long' });
      showToast(`A streak shield covered ${weekday}. Your streak holds.`);
      playSfx('shield');
    } else if (lastEarned > seen.earned) {
      showToast(`Perfect week — you earned a streak shield (${shields.bank}/${SHIELD_CAP}).`);
      playSfx('shield');
    }
    if (lastUsed !== seen.used || lastEarned !== seen.earned) remember();
  }, [shields, hasCreatedCharacter]);

  // Cues resisted — surfaced on the dashboard so the win is visible without
  // opening the debuff panel. A resisted cue is any trigger not acted on.
  const cuesResistedToday = triggerEvents.filter((t) => t.acted === false && t.at === currentMockDate).length;
  const resistStreak = getAppWideStreak(
    Array.from(new Set(triggerEvents.filter((t) => t.acted === false).map((t) => t.at))),
    currentMockDate,
  );

  // 7-day trend calculations
  const xpLast7Days = ledger
    .filter(e => e.date >= getDaysAgoStr(currentMockDate, 6) && e.date <= currentMockDate)
    .reduce((sum, e) => sum + e.xp, 0);
  
  const xpPrev7Days = ledger
    .filter(e => e.date < getDaysAgoStr(currentMockDate, 6) && e.date >= getDaysAgoStr(currentMockDate, 13))
    .reduce((sum, e) => sum + e.xp, 0);
  
  const xpTrend = xpLast7Days - xpPrev7Days;

  // Streak trend (classic phone ledger card)
  const streak7DaysAgo = getAppWideStreak([...ledgerDates, ...shields.shieldedDates], getDaysAgoStr(currentMockDate, 7));
  const streakTrend = appWideStreak - streak7DaysAgo;

  // Per-stat totals
  const getStatXp = (stat: StatType): number => {
    return ledger.filter((entry) => entry.stat === stat).reduce((sum, e) => sum + e.xp, 0);
  };

  const statXps: Record<StatType, number> = {
    body: getStatXp('body'),
    mind: getStatXp('mind'),
    spirit: getStatXp('spirit'),
    career: getStatXp('career'),
    hobby: getStatXp('hobby'),
  };

  // Per-stat ranks
  const statRanks: Record<StatType, number> = {
    body: getStatRank(statXps.body),
    mind: getStatRank(statXps.mind),
    spirit: getStatRank(statXps.spirit),
    career: getStatRank(statXps.career),
    hobby: getStatRank(statXps.hobby),
  };

  // Helper to compute progress bar info for per-stat ranks
  // Rank 0 needs 100 XP. Rank 1 needs 150. Rank 2 needs 200, etc.
  const getStatRankProgress = (stat: StatType) => {
    const xp = statXps[stat];
    let rank = 0;
    let costForNextRank = 100;
    let accumulatedXp = 0;

    while (true) {
      if (xp >= accumulatedXp + costForNextRank) {
        accumulatedXp += costForNextRank;
        rank++;
        costForNextRank += 50;
      } else {
        const progressInRank = xp - accumulatedXp;
        const percent = Math.min(100, Math.round((progressInRank / costForNextRank) * 100));
        return {
          current: progressInRank,
          target: costForNextRank,
          percentage: percent,
        };
      }
    }
  };

  // Helper to calculate a single quest's current streak
  const getQuestStreak = (q: Quest): number => {
    const questCompletions = ledger.filter((e) => e.questId === q.id).map((e) => e.date);
    if (q.type === 'daily') {
      return getDailyQuestStreak(questCompletions, currentMockDate);
    } else if (q.type === 'weekly') {
      return getWeeklyQuestStreak(questCompletions, q.target, currentMockDate);
    }
    return 0; // Milestones do not have streaks
  };

  // Dual ring for a quest's completion control: streak (inner, stat colour)
  // toward the 30-day checkpoint + automaticity (outer, gold) toward 100.
  const renderAutomaticityRings = (q: Quest) => {
    const auto = getAutomaticity(q, ledger, currentMockDate);
    const streak = getQuestStreak(q);
    const config = STATS[q.stat];
    const cOuter = 2 * Math.PI * 20;
    const cInner = 2 * Math.PI * 15;
    return (
      <svg className="absolute inset-0 w-full h-full pointer-events-none" viewBox="0 0 44 44">
        <g transform="rotate(-90 22 22)">
          <circle cx="22" cy="22" r="20" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="2.5" />
          <circle cx="22" cy="22" r="20" fill="none" stroke="#d4af37" strokeWidth="2.5" strokeLinecap="round"
            strokeDasharray={cOuter} strokeDashoffset={cOuter * (1 - Math.min(auto, 100) / 100)} />
          <circle cx="22" cy="22" r="15" fill="none" stroke="rgba(255,255,255,0.07)" strokeWidth="2.5" />
          <circle cx="22" cy="22" r="15" fill="none" stroke={config.color} strokeWidth="2.5" strokeLinecap="round"
            strokeDasharray={cInner} strokeDashoffset={cInner * (1 - Math.min(streak / 30, 1))} />
        </g>
      </svg>
    );
  };

  // State pill: Forming (<40) → Sticking (40–79) → Automatic (80+).
  const renderAutoState = (q: Quest) => {
    if (q.type === 'milestone') return null;
    const auto = getAutomaticity(q, ledger, currentMockDate);
    const state = getAutomaticityState(auto);
    const label = state === 'automatic' ? 'Automatic' : state === 'sticking' ? 'Sticking' : 'Forming';
    const cls =
      state === 'automatic'
        ? 'text-emerald-400 border-emerald-500/40 bg-emerald-500/10'
        : state === 'sticking'
        ? 'text-amber-400 border-amber-500/40 bg-amber-500/10'
        : 'text-slate-500 border-white/10';
    return (
      <span className={`px-1.5 py-[1px] rounded-full border font-bold normal-case ${cls}`} title="Automaticity — how ingrained the habit is (0–100)">
        {label} · {auto}
      </span>
    );
  };

  // ---------------------------------------------------------
  // FRICTION LEDGER — per-quest environment changes.
  // ---------------------------------------------------------
  const addFriction = (questId: string, text: string, kind: 'reduce' | 'add' = 'reduce') => {
    const t = text.trim();
    if (!t) return;
    const item: FrictionItem = {
      id: uid('fr'),
      questId,
      text: t,
      done: false,
      kind,
    };
    setFrictionItems([...frictionItems, item]);
  };

  const toggleFriction = (item: FrictionItem) => {
    const nowDone = !item.done;
    setFrictionItems(frictionItems.map((f) => (f.id === item.id ? { ...f, done: nowDone } : f)));
    const xpId = `friction_${item.id}`;
    if (nowDone) {
      const quest = quests.find((q) => q.id === item.questId);
      const entry: LedgerEntry = {
        id: xpId,
        date: currentMockDate,
        questId: xpId,
        questTitle: `Friction: ${item.text}`,
        xp: FRICTION_XP,
        stat: quest?.stat ?? 'body',
        difficulty: 'easy',
        type: 'milestone',
        kind: 'friction',
      };
      setLedger([...ledger.filter((e) => e.id !== xpId), entry]);
      showToast(`Environment changed — +${FRICTION_XP} XP. A change beats a day of resisting.`);
    } else {
      setLedger(ledger.filter((e) => e.id !== xpId));
    }
  };

  const deleteFriction = (id: string) => {
    setFrictionItems(frictionItems.filter((f) => f.id !== id));
    setLedger(ledger.filter((e) => e.id !== `friction_${id}`));
    setDeletedIds((prev) => [...prev, id, `friction_${id}`]);
  };

  const toggleFrictionExpand = (questId: string) => {
    setExpandedFriction((prev) => {
      const next = new Set(prev);
      if (next.has(questId)) next.delete(questId);
      else next.add(questId);
      return next;
    });
  };

  // ---------------------------------------------------------
  // DEBUFF ENGINE — behaviors to remove.
  // ---------------------------------------------------------
  const grantDebuffXp = (amount: number, note: string) => {
    const entry: LedgerEntry = {
      id: uid('debuff'),
      date: currentMockDate,
      questId: 'debuff_xp',
      questTitle: note,
      xp: amount,
      stat: 'spirit',
      difficulty: 'normal',
      type: 'milestone',
      kind: 'debuff',
    };
    setLedger((l) => [...l, entry]);
  };

  const handleAddDebuff = (name: string, lapsePlan: string, needsMedical: boolean, scene: string) => {
    const d: Debuff = {
      id: uid('db'),
      name,
      scene,
      stage: 'mapping',
      cueRemovals: [],
      mode: 'abstinence',
      cleanSince: currentMockDate,
      totalCleanDays: 0,
      lapsePlan,
      needsMedicalNotice: needsMedical,
      createdAt: currentMockDate,
    };
    setDebuffs((prev) => [...prev, d]);
    showToast(`Mapping "${name}" — log triggers for two weeks.`);
  };

  const handleUpdateDebuff = (id: string, patch: Partial<Debuff>) => {
    setDebuffs((prev) => prev.map((d) => (d.id === id ? { ...d, ...patch } : d)));
  };

  const handleDeleteDebuff = (id: string) => {
    const orphanedTriggers = triggerEvents.filter((t) => t.debuffId === id).map((t) => t.id);
    setDebuffs((prev) => prev.filter((d) => d.id !== id));
    setTriggerEvents((prev) => prev.filter((t) => t.debuffId !== id));
    setDeletedIds((prev) => [...prev, id, ...orphanedTriggers]);
  };

  const handleAddTrigger = (t: Omit<TriggerEvent, 'id'>) => {
    const ev: TriggerEvent = { ...t, id: uid('te') };
    setTriggerEvents((prev) => [...prev, ev]);
  };

  // ---------------------------------------------------------
  // THE CURE — Resist, shadow lairs, replacement quests, pacts, graduation.
  // ---------------------------------------------------------

  // A shadow named mid-craving: fight first, map it later.
  const quickAddShadow = (name: string, scene: string): string => {
    const d: Debuff = {
      id: uid('db'), name, scene, stage: 'mapping', cueRemovals: [], mode: 'abstinence', cleanSince: currentMockDate,
      totalCleanDays: 0, lapsePlan: '', needsMedicalNotice: needsMedicalNotice(name), createdAt: currentMockDate,
    };
    setDebuffs((prev) => [...prev, d]);
    return d.id;
  };

  const resistWin = (debuffId: string, before: 1 | 2 | 3 | 4 | 5) => {
    handleAddTrigger({ debuffId, at: currentMockDate, place: '', mood: '', precededBy: 'urge', acted: false, intensity: before });
    grantDebuffXp(wardBonus(SURF_XP, boons.ward), 'Urge surfed');
  };
  // Optional, after a win: how strong the urge is now (charts the drop).
  const resistRateAfter = (debuffId: string, after: 1 | 2 | 3 | 4 | 5) => {
    setTriggerEvents((prev) => {
      const i = prev.map((t) => t.debuffId === debuffId && !t.acted && t.precededBy === 'urge').lastIndexOf(true);
      if (i < 0) return prev;
      const next = [...prev];
      next[i] = { ...next[i], intensityAfter: after };
      return next;
    });
  };

  // A lost round: logged honestly like a lapse — the clean run restarts, but
  // the cumulative clean days and every win stay.
  const resistLose = (debuffId: string, before: 1 | 2 | 3 | 4 | 5) => {
    const d = debuffs.find((x) => x.id === debuffId);
    if (d && d.stage !== 'mapping') {
      const current = Math.max(0, daysBetween(d.cleanSince, currentMockDate));
      handleUpdateDebuff(d.id, { totalCleanDays: d.totalCleanDays + current, cleanSince: currentMockDate });
    }
    handleAddTrigger({ debuffId, at: currentMockDate, place: '', mood: '', precededBy: 'lapse', acted: true, intensity: before });
    grantDebuffXp(HONEST_XP, 'Logged honestly');
  };

  // Replace, don't remove: the need it serves, a swap with the same cue, and
  // the player's own plan for a lost round — optionally as a daily quest.
  const handlePlan = (p: ReplacementPlan) => {
    const patch = { function: p.need, replacement: p.swap.title, lapsePlan: p.lapsePlan };
    const existing = p.debuffId ? debuffs.find((d) => d.id === p.debuffId) : null;
    if (existing) {
      handleUpdateDebuff(existing.id, existing.stage === 'mapping' ? { ...patch, stage: 'active', cleanSince: currentMockDate } : patch);
    } else {
      const d: Debuff = {
        id: uid('db'), name: p.name, stage: 'active', cueRemovals: [], mode: 'abstinence', cleanSince: currentMockDate, totalCleanDays: 0,
        needsMedicalNotice: needsMedicalNotice(p.name), createdAt: currentMockDate, scene: p.scene, ...patch,
      };
      setDebuffs((prev) => [...prev, d]);
    }
    if (p.makeQuest) {
      handleAddQuest({ title: p.swap.title, stat: p.swap.stat, difficulty: 'easy', type: 'daily', target: 1, intention: { cue: p.cue, location: 'wherever it hits', minVersion: p.swap.min } });
    } else {
      showToast(`Trap set for "${p.name}". Fight it with Resist when it strikes.`);
    }
  };

  const setQuestPact = (questId: string, pact: Quest['pact']) => {
    setQuests((qs) => qs.map((q) => (q.id === questId ? { ...q, pact } : q)));
    if (pact) showToast('Pact signed. Your words, your rule.');
  };
  const payPact = (questId: string) => {
    setQuests((qs) => qs.map((q) => (q.id === questId && q.pact ? { ...q, pact: { ...q.pact, paidOn: currentMockDate } } : q)));
    grantDebuffXp(15, 'Pact honoured');
    showToast('Pact honoured. +15 XP — the slate is clean.');
  };

  // ---------------------------------------------------------
  // TRAIT ENGINE — the slow, deliberate reshaping of personality.
  // ---------------------------------------------------------
  const grantTraitXp = (amount: number, note: string) => {
    const entry: LedgerEntry = {
      id: uid('trait'),
      date: currentMockDate,
      questId: 'trait_xp',
      questTitle: note,
      xp: amount,
      stat: 'mind',
      difficulty: 'normal',
      type: 'milestone',
      kind: 'trait',
    };
    setLedger((l) => [...l, entry]);
  };

  const handleAddTraitGoal = (trait: TraitId, facet: string, role: string, questIds: string[]) => {
    const g: TraitGoal = {
      id: uid('tg'),
      trait,
      facet,
      role,
      questIds,
      checkins: [],
      createdAt: currentMockDate,
    };
    setTraitGoals((prev) => [...prev, g]);
    grantTraitXp(25, `Trait goal: ${facet}`);
    showToast(`Forging ${facet}. Rehearse it — the first check-in is six weeks out.`);
  };

  const handleUpdateTraitGoal = (id: string, patch: Partial<TraitGoal>) => {
    setTraitGoals((prev) => prev.map((g) => (g.id === id ? { ...g, ...patch } : g)));
  };

  const handleDeleteTraitGoal = (id: string) => {
    setTraitGoals((prev) => prev.filter((g) => g.id !== id));
    setDeletedIds((prev) => [...prev, id]);
  };

  const handleAddTraitCheckin = (goalId: string, score: 1 | 2 | 3 | 4 | 5) => {
    const c: TraitCheckin = { id: uid('tc'), at: currentMockDate, score };
    setTraitGoals((prev) => prev.map((g) => (g.id === goalId ? { ...g, checkins: [...g.checkins, c] } : g)));
    grantTraitXp(40, 'Six-week trait check-in');
    showToast('Check-in logged. Slow change is still change. +40 XP.');
  };

  const renderFrictionSection = (q: Quest) => {
    const items = frictionItems.filter((f) => f.questId === q.id);
    const doneCount = items.filter((f) => f.done).length;
    const isOpen = expandedFriction.has(q.id);
    return (
      <div className="mt-1.5">
        <button
          type="button"
          onClick={() => toggleFrictionExpand(q.id)}
          className="font-mono text-[8px] uppercase tracking-wider text-slate-500 hover:text-[#d4af37] flex items-center gap-1 cursor-pointer transition-colors"
        >
          <Wrench className="w-2.5 h-2.5" /> Environment{items.length ? ` · ${doneCount}/${items.length}` : ''}
          {isOpen ? <ChevronUp className="w-2.5 h-2.5" /> : <ChevronDown className="w-2.5 h-2.5" />}
        </button>
        {isOpen && (
          <div className="mt-1.5 space-y-1.5 border-l border-white/10 pl-2.5">
            {items.length === 0 && (
              <p className="font-mono text-[9px] text-slate-600 leading-snug">
                What one change to your surroundings makes this easier?
              </p>
            )}
            {items.map((f) => (
              <div key={f.id} className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={() => toggleFriction(f)}
                  className={`w-3.5 h-3.5 rounded border flex items-center justify-center shrink-0 cursor-pointer ${
                    f.done ? 'bg-emerald-500/15 border-emerald-500/50 text-emerald-400' : 'border-white/20 text-transparent'
                  }`}
                >
                  <Check className="w-2.5 h-2.5" />
                </button>
                <span className={`text-[11px] flex-1 min-w-0 break-words ${f.done ? 'line-through text-slate-500' : 'text-slate-300'}`}>{f.text}</span>
                <span
                  className={`font-mono text-[7px] uppercase px-1 rounded border shrink-0 ${
                    f.kind === 'reduce' ? 'text-emerald-400/70 border-emerald-500/20' : 'text-rose-400/70 border-rose-500/20'
                  }`}
                >
                  {f.kind}
                </span>
                <button
                  type="button"
                  onClick={() => deleteFriction(f.id)}
                  className="text-slate-600 hover:text-rose-400 cursor-pointer shrink-0"
                  title="Remove"
                >
                  <Trash2 className="w-3 h-3" />
                </button>
              </div>
            ))}
            <FrictionAddRow onAdd={(text, kind) => addFriction(q.id, text, kind)} />
          </div>
        )}
      </div>
    );
  };

  // Shows the quest's implementation intention (cue · location) when set.
  const renderIntention = (q: Quest) => {
    if (!q.intention?.cue) return null;
    return (
      <p className="font-mono text-[9px] text-slate-500 mt-1 flex items-start gap-1 lowercase leading-snug">
        <span className="text-[#d4af37]/70 not-italic">⟳</span>
        <span>
          {q.intention.cue}
          {q.intention.location ? ` · ${q.intention.location}` : ''}
        </span>
      </p>
    );
  };

  // Renders a quest's progress toward "unlocking" (30 consistent days / 4 weeks
  // / one milestone completion). Once unlocked, shows a Mastered badge instead.
  const renderUnlockBar = (q: Quest) => {
    const p = getUnlockProgress(q, ledger, currentMockDate);
    const config = STATS[q.stat];

    if (p.unlocked) {
      return (
        <div className="flex items-center gap-1 mt-1.5 font-mono text-[9px] font-bold uppercase tracking-wider text-[#d4af37]">
          <Sparkles className="w-2.5 h-2.5" />
          <span>Unlocked · Mastered</span>
        </div>
      );
    }

    return (
      <div className="mt-1.5">
        <div className="flex justify-between items-center font-mono text-[8px] text-slate-500 uppercase tracking-wider mb-0.5">
          <span>Unlock progress</span>
          <span>
            {p.current}/{p.target} {p.unit}
          </span>
        </div>
        <div className="w-full bg-[#0c0c1b] h-1 rounded overflow-hidden border border-white/5">
          <motion.div
            className="h-full rounded-r-sm"
            initial={{ width: 0 }}
            animate={{ width: `${p.percent}%` }}
            transition={{ type: 'spring', bounce: 0.2, duration: 0.8 }}
            style={{ backgroundColor: config.color }}
          />
        </div>
      </div>
    );
  };

  // Fires the mastery celebration only when a new completion pushes a quest
  // across its unlock threshold (was not unlocked before, is now).
  const maybeCelebrateMastery = (q: Quest, newEntry: LedgerEntry) => {
    const before = getUnlockProgress(q, ledger, currentMockDate).unlocked;
    const after = getUnlockProgress(q, [...ledger, newEntry], currentMockDate).unlocked;
    if (!before && after) {
      const subtitle =
        q.type === 'weekly'
          ? 'Mastered — four weeks on target.'
          : q.type === 'milestone'
          ? 'Milestone conquered.'
          : 'Mastered — thirty days of consistency.';
      setMastery({ title: q.title, subtitle });
      playSfx('mastery');
      buzz([30, 60, 30, 60, 80]);
    }
  };

  // "Max 3 active nodes" guardrail: a recurring quest only stops counting once
  // it's Automatic (80+). Milestones are one-off and don't count.
  const habitQuests = quests.filter((q) => q.active && q.type !== 'milestone');
  const automaticCount = habitQuests.filter(
    (q) => getAutomaticity(q, ledger, currentMockDate) >= 80,
  ).length;
  const buildingCount = habitQuests.length - automaticCount;

  // Titles of quests already on the board, and of those already mastered —
  // drives the skill tree's progressive reveal (a tier unlocks once a node
  // from the tier before it is mastered).
  const unlockedQuestIds = new Set(
    quests.filter((q) => getUnlockProgress(q, ledger, currentMockDate).unlocked).map((q) => q.id),
  );
  const activeTitles = new Set(quests.filter((q) => q.active).map((q) => q.title));
  const masteredTitles = new Set(quests.filter((q) => unlockedQuestIds.has(q.id)).map((q) => q.title));
  // Stable node-id links (built-in tree + custom Paths). A renamed quest still
  // counts for the node it came from.
  const { masteredNodeIds, activeNodeIds } = nodeSetsFromQuests(quests, (q) => unlockedQuestIds.has(q.id));

  // Armory unlocks, all from real habits.
  const duels = useMemo(() => duelHistory(ledger, currentMockDate, armory.vows), [ledger, currentMockDate, armory.vows]);
  const { armoryProgress, renownParts } = useMemo(() => {
    const st = legendStats(ledger, currentMockDate, quests);
    const perfect = countPerfectDays(quests, ledger, currentMockDate);
    const active = new Set(ledger.filter((e) => e.date <= currentMockDate).map((e) => e.date)).size;
    const base = {
      shadows: countWillpower(triggerEvents),
      mastered: unlockedQuestIds.size,
      perfectWeeks: st.perfectWeeks,
      perfectDays: perfect,
      level: levelProgress.level,
      streak: st.longestStreak,
      reflections: st.reflections,
      renown: renownOf(active, perfect, duels.lp),
      journey: journey.step >= 5,
      legend: legend?.chapter === 3,
      fire: fireLevel(ledger, currentMockDate),
      duels: duels.wins,
      relics: armory.relics ?? [],
    };
    return {
      armoryProgress: { ...base, collection: collectionCount(base) } as ArmoryProgress,
      renownParts: { active: active * 5, perfect: perfect * 10, duels: duels.lp },
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ledger, quests, currentMockDate, triggerEvents, unlockedQuestIds.size, levelProgress.level, journey.step, legend?.chapter, duels, armory.relics]);
  const live = liveDuel(ledger, currentMockDate, armory.vows?.[getMonday(currentMockDate)]);
  const setVow = (v: Vow | null) => {
    const m = getMonday(currentMockDate);
    setArmory((a) => {
      const vows = { ...(a.vows ?? {}) };
      if (v) vows[m] = v;
      else delete vows[m];
      return { ...a, vows };
    });
  };
  const heroAura = activeSet(armory)?.color ?? null;

  // Relics: finishing your current hero's legend makes its mark yours for good.
  useEffect(() => {
    if (!hasCreatedCharacter || isSyncing || legend?.chapter !== 3) return;
    if ((armory.relics ?? []).includes(lookId)) return;
    setArmory((a) => ({ ...a, relics: [...new Set([...(a.relics ?? []), lookId])] }));
    showToast(`🏺 Relic earned: ${itemById(`relic-${lookId}`)?.name.replace('Relic: ', '') ?? 'a legend'} — any hero may carry it.`);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [legend?.chapter, lookId, hasCreatedCharacter, isSyncing]);
  const armoryOpenCount = ALL_ARMORY.filter((i) => isUnlocked(i, armoryProgress)).length;

  // "New in the Armory" — remembered per device; first sight stays quiet.
  useEffect(() => {
    if (!hasCreatedCharacter || isSyncing) return;
    const t = setTimeout(() => {
      const open = ALL_ARMORY.filter((i) => isUnlocked(i, armoryProgress)).map((i) => i.id);
      try {
        const KEY = 'habitquest:armory-seen';
        const raw = localStorage.getItem(KEY);
        const seen: string[] | null = raw ? JSON.parse(raw) : null;
        const fresh = seen ? open.filter((id) => !seen.includes(id)) : [];
        localStorage.setItem(KEY, JSON.stringify([...new Set([...(seen ?? []), ...open])]));
        if (fresh.length) {
          const first = itemById(fresh[0])!;
          showToast(`🛡 New in the Armory: ${first.name}${fresh.length > 1 ? ` (+${fresh.length - 1} more)` : ''}`);
          playSfx('seal');
        }
      } catch {
        /* storage unavailable */
      }
    }, 1400);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [armoryOpenCount, hasCreatedCharacter, isSyncing]);
  for (const n of NODES) {
    const id = lifeNodeId(n);
    if (masteredNodeIds.has(id)) masteredTitles.add(n.title);
    if (activeNodeIds.has(id)) activeTitles.add(n.title);
  }

  // Check achievements unlocks
  const achievementStates = ACHIEVEMENTS.map((ach) => ({
    ach,
    isUnlocked: ach.check({
      ledger,
      quests,
      level: levelProgress.level,
      statRanks,
      getQuestStreak,
      frictionItems,
      debuffs,
      triggerEvents,
      traitGoals,
      resistStreak,
    }),
  }));
  const unlockedAchievementsCount = achievementStates.filter((a) => a.isUnlocked).length;

  // Calculate effort distribution for Radar & Balance Chart based on timeframe
  const getEffortForTimeframe = (daysLimit: number | null) => {
    let filteredEntries = ledger;
    if (daysLimit !== null) {
      const boundaryDate = getDaysAgoStr(currentMockDate, daysLimit - 1);
      filteredEntries = ledger.filter((entry) => entry.date >= boundaryDate && entry.date <= currentMockDate);
    }

    const timeframeTotals: Record<StatType, number> = {
      body: 0,
      mind: 0,
      spirit: 0,
      career: 0,
      hobby: 0,
    };

    for (const entry of filteredEntries) {
      timeframeTotals[entry.stat] += entry.xp;
    }

    const sumXp = Object.values(timeframeTotals).reduce((sum, v) => sum + v, 0);

    const effort: Record<StatType, { xp: number; percentage: number }> = {
      body: { xp: timeframeTotals.body, percentage: 0 },
      mind: { xp: timeframeTotals.mind, percentage: 0 },
      spirit: { xp: timeframeTotals.spirit, percentage: 0 },
      career: { xp: timeframeTotals.career, percentage: 0 },
      hobby: { xp: timeframeTotals.hobby, percentage: 0 },
    };

    if (sumXp > 0) {
      for (const key in effort) {
        const s = key as StatType;
        effort[s].percentage = Math.round((timeframeTotals[s] / sumXp) * 100);
      }
    }

    return { effort, sumXp };
  };

  const activeTimeframeDays = timeframe === '7' ? 7 : timeframe === '30' ? 30 : null;
  const { effort: timeframeEffort, sumXp: timeframeTotalXp } = getEffortForTimeframe(activeTimeframeDays);

  // Generate dynamic caption
  const generateBalanceCaption = () => {
    if (timeframeTotalXp === 0) {
      return 'No quests logged in this timeframe. Set forth on your habits to trace your aura!';
    }

    const effortArray = (Object.keys(timeframeEffort) as StatType[]).map((s) => ({
      stat: s,
      ...timeframeEffort[s],
    }));

    // Sort by percentage descending
    effortArray.sort((a, b) => b.percentage - a.percentage);

    const highest = effortArray[0];
    const lowest = effortArray[effortArray.length - 1];

    const tfLabel = timeframe === '7' ? '7 days' : timeframe === '30' ? '30 days' : 'all time';

    return (
      <>
        <span className={`${STATS[highest.stat].textClass} font-semibold capitalize`}>{STATS[highest.stat].name}</span> takes the most of you in the last {tfLabel} at <span className="font-mono text-white font-bold">{highest.percentage}%</span> of your XP. <span className={`${STATS[lowest.stat].textClass} font-semibold capitalize`}>{STATS[lowest.stat].name}</span> gets the least, at <span className="font-mono text-white font-bold">{lowest.percentage}%</span>.
      </>
    );
  };

  // ---------------------------------------------------------
  // CORE ACTION LOGIC (Checkboxes, Toggles, and Appends)
  // ---------------------------------------------------------
  
  // Is quest completed today?
  const isLoggedToday = (questId: string): boolean => {
    return ledger.some((entry) => entry.questId === questId && entry.date === currentMockDate);
  };

  // Count completions in the current week (Monday to Sunday)
  const getWeeklyCompletionsCount = (questId: string): number => {
    const mondayStr = getMonday(currentMockDate);
    const sundayStr = getDaysAgoStr(mondayStr, -6); // Monday + 6 days = Sunday
    return ledger.filter(
      (entry) => entry.questId === questId && entry.date >= mondayStr && entry.date <= sundayStr
    ).length;
  };

  // Is a weekly quest satisfied right now?
  const isWeeklySatisfied = (q: Quest): boolean => {
    return getWeeklyCompletionsCount(q.id) >= q.target;
  };

  // Is a milestone quest satisfied?
  const isMilestoneSatisfied = (questId: string): boolean => {
    return ledger.some((entry) => entry.questId === questId);
  };

  // Identity votes: every completion is a vote for who you're becoming.
  const voteLine = (q: Quest, entry: LedgerEntry) => {
    const id = identityOf(q);
    const n = identityVotes(quests, [...ledger, entry]).find((v) => v.identity === id)?.votes ?? 1;
    return ` · Vote ${n} for “${id}”`;
  };

  // Feel layer for a completion: spark + "+XP" at the tapped control, a ring
  // pop + flame flare on the card, and a banner when the day streak crosses
  // 7 / 30 / 100 / 365 days.
  const afterComplete = (q: Quest, entry: LedgerEntry) => {
    celebrateCompletion(entry.xp, STATS[q.stat].color, entry.kind === 'minimum' ? 'minimum' : 'full');
    setJustDone(q.id);
    setTimeout(() => setJustDone((id) => (id === q.id ? null : id)), 1000);
    if (ledgerDates.includes(entry.date)) return; // today already counted
    const dates = [...ledgerDates, entry.date];
    const after = shieldedStreak(dates, computeShields(dates, currentMockDate).shieldedDates, currentMockDate);
    const m = streakMilestoneReached(appWideStreak, after);
    if (!m) return;
    setStreakBanner(m);
    setTimeout(() => {
      const r = document.getElementById('streak-banner')?.getBoundingClientRect();
      celebrateStreak(r ? r.left + 30 : window.innerWidth / 2, r ? r.top + r.height / 2 : 90);
    }, 80);
    setTimeout(() => setStreakBanner((cur) => (cur === m ? null : cur)), 4500);
  };

  // Gear boons on a logged quest: Might (hard quests), Resolve (first quest
  // after a missed day) and a Fortune crit. Mutates the new entry before it's saved.
  const boostEntry = (entry: LedgerEntry, q: Quest) => {
    const hit = applyBoons(entry, q.difficulty, ledger, currentMockDate, boons);
    Object.assign(entry, { xp: hit.xp }, hit.crit ? { crit: true } : {}, hit.might ? { might: hit.might } : {}, hit.comeback ? { comeback: hit.comeback } : {});
    const extra = [hit.might ? `⚔ Might +${hit.might}%. ` : '', hit.comeback ? `♥ Comeback strike +${hit.comeback}%. ` : ''].join('');
    return { crit: hit.crit, extra };
  };

  // Click handler for check circle: "did I log this today?"
  const handleToggleCheckCircle = (q: Quest) => {
    const alreadyLoggedToday = isLoggedToday(q.id);

    const logComplete = (toast: (xp: number) => string) => {
      const entry = buildCompletionEntry({
        quest: q,
        quests,
        ledger,
        userClass,
        date: currentMockDate,
        id: uid('log'),
        bountyQuestId: bountyQuest?.id,
      });
      const { crit, extra } = boostEntry(entry, q);
      setLedger([...ledger, entry]);
      maybeCelebrateMastery(q, entry);
      afterComplete(q, entry);
      showToast(`${crit ? '⚡ Critical success! ' : ''}${extra}${entry.bounty ? `🎯 Bounty claimed! +${entry.xp} XP for "${q.title}"` : toast(entry.xp)}${voteLine(q, entry)}`);
    };

    if (q.type === 'daily') {
      if (alreadyLoggedToday) {
        setLedger(removeDayCompletions(ledger, q.id, currentMockDate));
        playSfx('undo');
        showToast(`Removed today's log for "${q.title}"`);
      } else {
        logComplete((xp) => `Earned +${xp} XP! "${q.title}" logged`);
      }
    } else if (q.type === 'weekly') {
      // Weekly quests can be logged several times a week; clicking again undoes
      // one of today's logs.
      if (alreadyLoggedToday) {
        setLedger(removeOneCompletion(ledger, q.id, currentMockDate));
        playSfx('undo');
        showToast(`Undone today's log for "${q.title}"`);
      } else {
        logComplete((xp) => `Earned +${xp} XP! "${q.title}" logged today`);
      }
    } else if (q.type === 'milestone') {
      // Milestones are done once and cleared forever.
      if (isMilestoneSatisfied(q.id)) {
        setLedger(removeAllCompletions(ledger, q.id));
        playSfx('undo');
        showToast(`Reset milestone "${q.title}" to unfinished`);
      } else {
        logComplete((xp) => `Milestone Complete! Earned +${xp} XP!`);
      }
    }
  };

  // Never-zero: log the quest's minimum version instead of missing. Earns
  // reduced XP but preserves the streak, and is recorded distinctly.
  const handleLogMinimum = (q: Quest) => {
    if (q.type === 'milestone') return;
    if (isLoggedToday(q.id)) {
      showToast(`"${q.title}" is already logged today.`);
      return;
    }
    const entry = buildCompletionEntry({
      quest: q,
      quests,
      ledger,
      userClass,
      date: currentMockDate,
      id: uid('log'),
      kind: 'minimum',
    });
    const { crit, extra } = boostEntry(entry, q);
    setLedger([...ledger, entry]);
    maybeCelebrateMastery(q, entry);
    afterComplete(q, entry);
    const min = q.intention?.minVersion;
    showToast(`${crit ? '⚡ Critical success! ' : ''}${extra}${min ? `Never zero — did the minimum: ${min}. +${entry.xp} XP, streak kept.` : `Never zero — minimum logged. +${entry.xp} XP, streak kept.`}${voteLine(q, entry)}`);

    // After two scaled-down days in a row, ask whether the quest is mis-scoped.
    const prev1 = getPreviousDateStr(currentMockDate);
    const prev2 = getPreviousDateStr(prev1);
    const wasMin = (d: string) => ledger.some((e) => e.questId === q.id && e.date === d && e.kind === 'minimum');
    if (wasMin(prev1) && wasMin(prev2)) {
      setTimeout(() => showToast(`That's three minimum days for "${q.title}" — consider making it easier.`), 1700);
    }
  };

  // ---------------------------------------------------------
  // FOCUS — a Pomodoro timer for quests that take time (see utils/focus).
  // A block earns no XP; finishing one offers to log the quest as usual.
  // ---------------------------------------------------------
  const [focusRun, setFocusRun] = useState<FocusRun | null>(() => loadRun());
  const [focusView, setFocusView] = useState<FocusView | null>(null);
  useEffect(() => { saveRun(focusRun); }, [focusRun]);

  const focusAlert = (title: string, body: string) => {
    playSfx('bell');
    buzz([180, 90, 180]);
    if (typeof document !== 'undefined' && document.hidden && typeof Notification !== 'undefined' && Notification.permission === 'granted') {
      navigator.serviceWorker?.ready
        .then((reg) => reg.showNotification(title, { body, tag: 'hq-focus', icon: '/logo-192.png', badge: '/logo-192.png', data: { url: '/' } }))
        .catch(() => { /* ignore */ });
    }
  };

  const focusLength = (questId?: string) => quests.find((x) => x.id === questId)?.focusMinutes || DEFAULT_FOCUS_MINUTES;

  const startFocusBlock = (questId: string | undefined, title: string, minutes: number) => {
    const now = Date.now();
    setFocusRun(startRun({ minutes, block: nextBlockNumber(loadLastBlock(), now), questId, title }, now));
    setFocusView({ kind: 'run' });
  };

  // The clock ran out: count the block (or end the break) and say so.
  const finishFocus = (run: FocusRun) => {
    const now = Date.now();
    setFocusRun(null);
    if (run.mode === 'focus') {
      setFocusSessions((list) => [...list, makeSession({ date: currentMockDate, minutes: run.minutes, planned: run.minutes, questId: run.questId })]);
      saveLastBlock(run.block, now);
      setFocusView({ kind: 'done', minutes: run.minutes, block: run.block, questId: run.questId, title: run.title });
      focusAlert('Block done ✓', `${run.minutes} minutes on "${run.title}".`);
    } else {
      setFocusView({ kind: 'breakover', questId: run.questId, title: run.title, planned: focusLength(run.questId) });
      focusAlert('Break over', `Ready for another block on "${run.title}"?`);
    }
  };
  const finishFocusRef = useRef(finishFocus);
  finishFocusRef.current = finishFocus;
  useEffect(() => {
    if (!focusRun || focusRun.pausedLeft != null) return;
    const check = () => { if (remainingMs(focusRun, Date.now()) <= 0) finishFocusRef.current(focusRun); };
    const t = setTimeout(check, remainingMs(focusRun, Date.now()) + 50);
    // Background tabs throttle timers; check again the moment the page is back.
    document.addEventListener('visibilitychange', check);
    return () => { clearTimeout(t); document.removeEventListener('visibilitychange', check); };
  }, [focusRun]);

  const handleFocusClick = (q: Quest) => {
    if (focusRun) { setFocusView({ kind: 'run' }); return; }
    if (q.focusMinutes) startFocusBlock(q.id, q.title, q.focusMinutes);
    else setFocusView({ kind: 'pick', questId: q.id, title: q.title });
  };
  const handleFocusPick = (minutes: number) => {
    if (focusView?.kind !== 'pick') return;
    const { questId, title } = focusView;
    setQuests((list) => list.map((x) => (x.id === questId ? { ...x, focusMinutes: minutes } : x)));
    startFocusBlock(questId, title, minutes);
  };
  const handleFocusStop = () => {
    if (!focusRun) return;
    setFocusRun(null);
    if (focusRun.mode === 'break') {
      setFocusView({ kind: 'breakover', questId: focusRun.questId, title: focusRun.title, planned: focusLength(focusRun.questId) });
      return;
    }
    const minutes = elapsedMinutes(focusRun, Date.now());
    if (minutes > 0) setFocusSessions((list) => [...list, makeSession({ date: currentMockDate, minutes, planned: focusRun.minutes, questId: focusRun.questId })]);
    setFocusView({ kind: 'stopped', minutes, questId: focusRun.questId, title: focusRun.title });
  };
  const focusQuest = (questId?: string) => quests.find((x) => x.id === questId && x.active);
  const canFocusLog = (questId?: string, minimum = false) => {
    const q = focusQuest(questId);
    if (!q || isLoggedToday(q.id)) return false;
    return minimum ? q.type !== 'milestone' : true;
  };
  const focusToday = focusMinutesOn(focusSessions, currentMockDate);

  useEffect(() => {
    const go = () => { loadResist().catch(() => {}); };
    const w = window as Window & { requestIdleCallback?: (cb: () => void, o?: { timeout: number }) => number };
    if (w.requestIdleCallback) w.requestIdleCallback(go, { timeout: 4000 });
    else setTimeout(go, 2500);
  }, []);

  const greeting = (() => { const h = new Date().getHours(); return h < 12 ? 'Good morning' : h < 18 ? 'Good afternoon' : 'Good evening'; })();

  // Switch tabs from the PC sidebar or a shortcut; back to the top of the page.
  const goTab = (t: 'quests' | 'character' | 'growth') => {
    if (mainTab !== t) { setMainTab(t); window.scrollTo({ top: 0 }); }
  };
  // PC keyboard shortcuts: 1/2/3 tabs, N new quest, R Resist. Ignored while
  // typing or while any dialog is open.
  const shortcutRef = useRef<(e: KeyboardEvent) => void>(() => {});
  shortcutRef.current = (e: KeyboardEvent) => {
    if (!isDesktop || !hasCreatedCharacter || e.metaKey || e.ctrlKey || e.altKey) return;
    const el = e.target as HTMLElement | null;
    if (el && (el.isContentEditable || /^(INPUT|TEXTAREA|SELECT)$/.test(el.tagName))) return;
    if (document.querySelector('[role="dialog"], [aria-modal="true"]') || resist || focusView || isAddQuestOpen || editingQuest) return;
    const k = e.key.toLowerCase();
    if (k === '1') goTab('quests');
    else if (k === '2') goTab('character');
    else if (k === '3') goTab('growth');
    else if (k === 'n') { goTab('quests'); setIsAddQuestOpen(true); }
    else if (k === 'r') setResist({ shadowId: null });
    else return;
    e.preventDefault();
  };
  useEffect(() => {
    const on = (e: KeyboardEvent) => shortcutRef.current(e);
    window.addEventListener('keydown', on);
    return () => window.removeEventListener('keydown', on);
  }, []);


  // Mind. One per day: submitting replaces it, empty text clears it. Modelled as
  // a ledger entry so it persists and syncs like any other XP.
  const handleReflect = (text: string, stat: StatType) => {
    const id = `reflection_${currentMockDate}`;
    const t = text.trim();
    if (!t) {
      setLedger(ledger.filter((e) => e.id !== id));
      return;
    }
    const entry: LedgerEntry = {
      id,
      date: currentMockDate,
      questId: id,
      questTitle: `Campfire: ${t}`,
      xp: REFLECTION_XP,
      stat,
      difficulty: 'easy',
      type: 'milestone',
      kind: 'reflection',
    };
    setLedger([...ledger.filter((e) => e.id !== id), entry]);
    showToast(`Day banked — +${REFLECTION_XP} ${STATS[stat].name} XP. Rest well.`);
  };

  // Add a new quest (skips an exact-title duplicate that's already on the board)
  const handleAddQuest = (questData: Omit<Quest, 'id' | 'createdAt' | 'active'>) => {
    if (quests.some((q) => q.active && (q.title === questData.title || (questData.nodeId && q.nodeId === questData.nodeId)))) {
      showToast(`"${questData.title}" is already on your board.`);
      return;
    }
    const newQuest: Quest = {
      ...questData,
      id: uid('quest'),
      createdAt: currentMockDate,
      active: true,
    };
    setQuests([...quests, newQuest]);
    showToast(`Drafted new Quest: "${newQuest.title}"`);
  };

  // Edit an existing quest in place — keeps its id, createdAt, active flag,
  // phase and ledger history, so its streak/automaticity/unlock progress
  // survive a title/difficulty/stat change.
  const handleUpdateQuest = (id: string, data: Omit<Quest, 'id' | 'createdAt' | 'active'>) => {
    if (quests.some((q) => q.active && q.id !== id && q.title === data.title)) {
      showToast(`"${data.title}" is already on your board.`);
      return;
    }
    setQuests(updateQuestInList(quests, id, data));
    showToast(`Updated "${data.title}".`);
    setEditingQuest(null);
  };

  // Quick-add a ritual step — a low-friction daily quest tagged to a phase.
  // One step makes a single "routine" checkbox; several make a checklist. This
  // is what lets the user choose how granular their Dawn/Campfire ritual is.
  const handleAddRitualStep = (phase: 'dawn' | 'campfire', title: string, chosenStat?: StatType) => {
    const t = title.trim();
    if (!t) return;
    if (quests.some((q) => q.active && q.title === t)) {
      showToast(`"${t}" is already on your board.`);
      return;
    }
    // The step feeds the stat the user picked (defaults: Dawn → Body, Campfire → Spirit).
    const stat: StatType = chosenStat ?? (phase === 'dawn' ? 'body' : 'spirit');
    const newQuest: Quest = {
      id: uid('quest'),
      title: t,
      stat,
      difficulty: 'easy',
      type: 'daily',
      target: 1,
      active: true,
      createdAt: currentMockDate,
      phase,
    };
    setQuests([...quests, newQuest]);
    showToast(`Added to your ${phase === 'dawn' ? 'Dawn Ritual' : 'Campfire'}.`);
  };

  // Load a ready-made set of quests at once (a plan stage or the Minimum Viable Day), skipping any already active.
  const handleLoadSet = (
    drafts: Omit<Quest, 'id' | 'createdAt' | 'active'>[],
    label: string,
  ) => {
    const activeTitles = new Set(quests.filter((q) => q.active).map((q) => q.title));
    const toAdd = drafts.filter((d) => !activeTitles.has(d.title));
    if (toAdd.length === 0) {
      showToast(`${label} is already on your board.`);
      return;
    }
    const newQuests: Quest[] = toAdd.map((d) => ({
      ...d,
      id: uid('quest'),
      createdAt: currentMockDate,
      active: true,
    }));
    setQuests([...quests, ...newQuests]);
    showToast(`${label} loaded — ${newQuests.length} quest${newQuests.length > 1 ? 's' : ''} added.`);
  };

  // Custom Paths — save (create or reforge) and abandon. Abandoning a path
  // tombstones it so a sync can't bring it back; its quests and XP stay.
  const handleSavePath = (path: CustomPath) => {
    const exists = customPaths.some((p) => p.id === path.id);
    if (!exists && customPaths.length >= MAX_PATHS) {
      showToast(`You can walk at most ${MAX_PATHS} paths at once.`);
      return;
    }
    setCustomPaths(exists ? customPaths.map((p) => (p.id === path.id ? path : p)) : [...customPaths, path]);
    setIsForgeOpen(false);
    setEditingPath(null);
    showToast(exists ? `"${path.name}" reforged.` : `"${path.name}" forged — its first tier is open.`);
  };

  // Paths read from an import file — already validated, renamed-safe and
  // capped by importPaths(); just append them.
  const handleImportPaths = (imported: CustomPath[]) => {
    setCustomPaths((prev) => [...prev, ...imported]);
  };

  const handleDeletePath = (id: string) => {
    const name = customPaths.find((p) => p.id === id)?.name ?? 'Path';
    setCustomPaths(customPaths.filter((p) => p.id !== id));
    setDeletedIds((prev) => [...prev, id]);
    setIsForgeOpen(false);
    setEditingPath(null);
    showToast(`"${name}" abandoned. Its quests and XP remain.`);
  };

  // Archive/delete quest (keeping XP ledger intact!)
  const handleDeleteQuest = (questId: string) => {
    setQuests(quests.map((q) => (q.id === questId ? { ...q, active: false } : q)));
    showToast('Quest removed. Historical XP remains in your ledger.');
  };

  // Edit character profile
  const handleSaveCharacter = (e: React.FormEvent) => {
    e.preventDefault();
    const name = editName.trim();
    if (!name) {
      showToast('Your character needs a name.');
      return;
    }
    setUserName(name);
    setUserClass(editClass);
    setHeroLook(editLook);
    setIsEditingCharacter(false);
    showToast(`Profile updated to ${name} the ${CLASSES[editClass].name}!`);
  };

  // Cloud sync via Character ID + password (header popover).
  const handleCloudSync = async (e: React.FormEvent) => {
    e.preventDefault();
    const field = emailInput.trim();
    // Create: derive the ID from the character's name (the field overrides it).
    // Sign in: the field is the typed Character ID and is required.
    if (!syncPw || (syncMode === 'signin' && !field)) return;

    setIsSyncing(true);
    try {
      const res = syncMode === 'create'
        ? await registerCharacter(field || userName || 'Hero', syncPw)
        : await signInCharacter(field, syncPw);
      if (res.success && res.session) {
        const label = idFromUser(res.session.user);
        setIsSyncOpen(false);
        setSyncPw('');
        showToast(
          syncMode === 'create'
            ? `Your Character ID is ${res.assignedId || label} — save it to sign in on other devices.`
            : `Signed in as "${label}". Sync active.`,
        );
        await handleInitialMerge(res.session.user.id, label);
      } else {
        showToast(res.error || 'Sign-in failed.');
      }
    } catch (err) {
      console.error(err);
      showToast('An unexpected authentication error occurred.');
    } finally {
      setIsSyncing(false);
    }
  };

  // Handle character creation submission on landing page
  const handleBeginAdventure = (e: React.FormEvent) => {
    e.preventDefault();
    const name = creationName.trim();
    if (!name) {
      showToast('Your character needs a name.');
      return;
    }
    
    const today = toDateStr(new Date());
    setUserName(name);
    setUserClass(creationClass);
    setHeroLook(creationLook);
    setHasCreatedCharacter(true);
    // A real character runs on the real calendar, not the demo's frozen date.
    setLiveClock(true);
    setCurrentMockDate(today);
    // Start from a clean slate — the fresh-load path seeds a demo mockup, and a
    // brand-new hero shouldn't inherit that character's quests or history.
    setQuests([]);
    setLedger([]);
    setFrictionItems([]);
    setDebuffs([]);
    setTriggerEvents([]);
    setTraitGoals([]);
    setCustomPaths([]);
    setFocusSessions([]);
    setFocusRun(null);
    setDeletedIds([]);
    // Persist the clean slate immediately: the length-guarded autosave won't
    // fire on an empty board, so without this the mockup would reload.
    localStorage.setItem(
      SAVE_KEY,
      JSON.stringify(
        buildLocalSave({
          userName: name,
          userClass: creationClass,
          heroLook: creationLook,
          quests: [],
          ledger: [],
          frictionItems: [],
          debuffs: [],
          triggerEvents: [],
          traitGoals: [],
          customPaths: [],
          focusSessions: [],
          deletedIds: [],
          liveClock: true,
          debuffLocalOnly,
          currentMockDate: today,
          hasCreatedCharacter: true,
          syncEmail,
        }),
      ),
    );
    showToast(`Welcome, ${name} the ${CLASSES[creationClass].name}! Your quest begins.`);
    // A short introduction first; the full tour is the player's choice at its end.
    try { localStorage.setItem(INTRO_KEY, 'pending'); } catch { /* still show it this time */ }
    setIntro(true);
  };

  // Cloud sync via Character ID + password (onboarding screen).
  const handleSyncLanding = async (e: React.FormEvent) => {
    e.preventDefault();
    const field = creationEmail.trim();
    // Create: the field is the new character's name (ID is auto-assigned).
    // Sign in: the field is the typed Character ID and is required.
    if (!syncPw || (syncMode === 'signin' && !field)) return;

    setIsSyncingLanding(true);
    try {
      const name = field || creationName.trim() || userName || 'Hero';
      const res = syncMode === 'create'
        ? await registerCharacter(name, syncPw)
        : await signInCharacter(field, syncPw);
      if (res.success && res.session) {
        const label = idFromUser(res.session.user);
        setSyncPw('');
        if (syncMode === 'create') setUserName(name);
        showToast(
          syncMode === 'create'
            ? `Your Character ID is ${res.assignedId || label} — save it to sign in on other devices.`
            : `Signed in as "${label}". Character synced.`,
        );
        await handleInitialMerge(res.session.user.id, label);
        setHasCreatedCharacter(true);
      } else {
        showToast(res.error || 'Sign-in failed.');
      }
    } catch (err) {
      console.error(err);
      showToast('An unexpected authentication error occurred.');
    } finally {
      setIsSyncingLanding(false);
    }
  };

  // ---------------------------------------------------------
  // MOCK SYSTEM UTILITIES (Temporals, Freebies, Resets)
  // ---------------------------------------------------------
  const handleAddFreeXp = (xp: number) => {
    // We add free XP by creating a historical dummy entry on today's date
    const dummyEntry: LedgerEntry = {
      id: uid('free'),
      date: currentMockDate,
      questId: 'free_xp_grant',
      questTitle: 'Astral XP Infusion',
      xp,
      stat: 'spirit', // Infuse into Spirit
      difficulty: 'hard',
      type: 'milestone',
    };
    setLedger([...ledger, dummyEntry]);
    showToast(`Granted +${xp} XP free bounty!`);
  };

  const handleAdvanceDay = () => {
    const nextDate = getNextDateStr(currentMockDate);
    setCurrentMockDate(nextDate);
    showToast(`Time warped 1 day forward to ${nextDate}`);
  };

  const handleAdvanceWeek = () => {
    const d = new Date(currentMockDate + 'T12:00:00');
    d.setDate(d.getDate() + 7);
    const nextDate = toDateStr(d);
    setCurrentMockDate(nextDate);
    showToast(`Time warped 1 week forward to ${nextDate}`);
  };

  // Group active quests
  const allActiveQuests = quests.filter((q) => q.active);
  const activeQuests = allActiveQuests.filter(q => questFilter === 'all' || q.stat === questFilter);
  const activeDailies = activeQuests.filter((q) => q.type === 'daily');
  const activeWeeklies = activeQuests.filter((q) => q.type === 'weekly');
  const activeMilestones = activeQuests.filter((q) => q.type === 'milestone');

  // Day/night ritual groupings. Dawn/Campfire quests live in their own panels
  // (not the stat filter) and are pulled out of the ordinary daily list so they
  // don't show twice. `daytimeDailies` is what the main Daily section renders.
  const dawnQuests = allActiveQuests.filter((q) => q.type === 'daily' && q.phase === 'dawn');
  const campfireQuests = allActiveQuests.filter((q) => q.type === 'daily' && q.phase === 'campfire');
  const daytimeDailies = activeDailies.filter((q) => !q.phase);
  const countDaytimeClearedToday = daytimeDailies.filter((q) => isLoggedToday(q.id)).length;
  const todaysReflection = ledger.find((e) => e.id === `reflection_${currentMockDate}`);

  // Fractions for fractions displays in UI:
  // 1. Standing quest count satisfied right now
  const countStandingSatisfied = activeQuests.filter((q) => {
    if (q.type === 'daily') return isLoggedToday(q.id);
    if (q.type === 'weekly') return isWeeklySatisfied(q);
    return isMilestoneSatisfied(q.id); // Milestone
  }).length;

  // 2. Dailies completed today
  const countDailiesClearedToday = activeDailies.filter((q) => isLoggedToday(q.id)).length;

  // 3. Weeklies met targets this week
  const countWeekliesSatisfiedThisWeek = activeWeeklies.filter((q) => isWeeklySatisfied(q)).length;

  // 4. Milestones cleared
  const countMilestonesCleared = activeMilestones.filter((q) => isMilestoneSatisfied(q.id)).length;

  const formatDateLabel = (dateStr: string) => {
    const d = new Date(dateStr + 'T12:00:00');
    return d.toLocaleDateString('en-US', {
      weekday: 'long',
      month: 'long',
      day: 'numeric',
    });
  };

  // Compact date for small screens so the header never overflows the viewport.
  const formatShortDate = (dateStr: string) => {
    const d = new Date(dateStr + 'T12:00:00');
    return d.toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
    });
  };

  if (!hasCreatedCharacter) {
    return (
      <div className="min-h-screen bg-[#050510] text-[#e0e0e0] font-sans pb-12 antialiased selection:bg-[#d4af37]/30 selection:text-white flex flex-col justify-between">
        {/* Toast Alert popups */}
        {toastMessage && (
          <div className="fixed top-5 left-1/2 -translate-x-1/2 z-50 bg-[#15152a] border border-[#d4af37]/30 text-[#d4af37] px-5 py-3 rounded-lg shadow-2xl font-mono text-xs flex items-center gap-2.5 animate-bounce">
            <Sparkles className="w-4 h-4 text-[#d4af37] animate-pulse" />
            <span>{toastMessage}</span>
          </div>
        )}

        <div className="flex-1 flex flex-col items-center justify-center py-12 px-4">
          {/* Logo and Intro text */}
          <div className="text-center max-w-2xl mx-auto mb-10">
            <div className="flex items-center justify-center gap-3.5 mb-4">
              <div className="w-5 h-5 bg-gradient-to-r from-[#d4af37] to-[#aa7c11] rounded-sm rotate-45 border border-[#d4af37]/30 shadow-md glow-active" />
              <h1 className="font-serif text-3xl md:text-5xl font-bold tracking-[0.25em] text-[#d4af37] uppercase select-none cursor-default">
                HABITQUEST
              </h1>
            </div>
            <p className="font-serif text-sm md:text-base italic text-slate-400 leading-relaxed max-w-xl mx-auto">
              Your habits are quests. Clearing them earns XP. Keep at it and the character on the page becomes a record of the one at the keyboard.
            </p>
          </div>

          {/* MAIN CARD */}
          <div className="w-full max-w-xl bg-[#15152a] border border-[#d4af37]/20 rounded-2xl p-5 sm:p-8 shadow-[0_0_50px_rgba(212,175,55,0.08)]">
            {!showSyncInline ? (
              /* CREATE YOUR CHARACTER FORM */
              <form onSubmit={handleBeginAdventure} className="space-y-6">
                <div className="text-center mb-6">
                  <h2 className="font-serif text-lg font-bold text-[#d4af37] uppercase tracking-widest">
                    CREATE YOUR CHARACTER
                  </h2>
                </div>

                {/* NAME INPUT */}
                <div>
                  <label className="block font-mono text-[10px] text-slate-400 uppercase tracking-widest mb-2 font-bold">
                    NAME
                  </label>
                  <input
                    type="text"
                    required
                    maxLength={24}
                    placeholder="What should we call you?"
                    value={creationName}
                    onChange={(e) => setCreationName(e.target.value)}
                    className="w-full bg-[#1a1a2e] border border-white/5 focus:border-[#d4af37]/50 rounded-lg py-3 px-4 text-sm text-[#e0e0e0] placeholder-slate-600 outline-none transition-all font-sans"
                  />
                </div>

                {/* CLASS GRID */}
                <div>
                  <label className="block font-mono text-[10px] text-slate-400 uppercase tracking-widest mb-3 font-bold">
                    CLASS
                  </label>
                  <ClassPicker value={creationClass} onChange={setCreationClass} look={creationLook} onLookChange={setCreationLook} />
                </div>

                {/* BEGIN BUTTON */}
                <div className="flex justify-end pt-2">
                  <button
                    type="submit"
                    className="bg-gradient-to-r from-[#aa7c11] to-[#d4af37] hover:from-[#d4af37] hover:to-[#f3e5ab] text-slate-950 font-sans font-bold text-xs uppercase tracking-widest py-3 px-8 rounded-md shadow-lg transition-all cursor-pointer"
                  >
                    BEGIN
                  </button>
                </div>
              </form>
            ) : (
              /* SIGN IN TO SYNC FORM — Character ID + password */
              <form onSubmit={handleSyncLanding} className="space-y-5">
                <div className="text-center mb-6">
                  <h2 className="font-serif text-lg font-bold text-[#d4af37] uppercase tracking-widest">
                    {syncMode === 'create' ? 'CREATE A CHARACTER' : 'SIGN IN TO SYNC'}
                  </h2>
                  <p className="font-sans text-xs text-slate-400 mt-1.5 leading-normal">
                    {syncMode === 'create'
                      ? "Name your character and pick a password — we'll assign you an ID like shadowknight#4821. Use it to carry your hero to any device. No email needed."
                      : 'Enter your Character ID (like shadowknight#4821) and password to pull this hero onto this device.'}
                  </p>
                </div>

                {/* Mode toggle */}
                <div className="flex bg-[#1a1a2e] border border-white/5 rounded-lg p-1 gap-1">
                  <button
                    type="button"
                    onClick={() => setSyncMode('signin')}
                    className={`flex-1 font-mono text-[10px] uppercase tracking-wider py-2 rounded-md transition-all cursor-pointer ${syncMode === 'signin' ? 'bg-[#d4af37] text-[#050510] font-bold' : 'text-slate-400 hover:text-slate-200'}`}
                  >
                    Sign In
                  </button>
                  <button
                    type="button"
                    onClick={() => setSyncMode('create')}
                    className={`flex-1 font-mono text-[10px] uppercase tracking-wider py-2 rounded-md transition-all cursor-pointer ${syncMode === 'create' ? 'bg-[#d4af37] text-[#050510] font-bold' : 'text-slate-400 hover:text-slate-200'}`}
                  >
                    Create New
                  </button>
                </div>

                <div>
                  <label className="block font-mono text-[10px] text-slate-400 uppercase tracking-widest mb-2 font-bold">
                    {syncMode === 'create' ? 'CHARACTER NAME' : 'CHARACTER ID'}
                  </label>
                  <input
                    type="text"
                    required
                    autoCapitalize="none"
                    autoCorrect="off"
                    spellCheck={false}
                    placeholder={syncMode === 'create' ? 'e.g. Shadow Knight' : 'e.g. shadowknight#4821'}
                    value={creationEmail}
                    onChange={(e) => setCreationEmail(e.target.value)}
                    className={`w-full bg-[#1a1a2e] border border-white/5 focus:border-[#d4af37]/50 rounded-lg py-3 px-4 text-sm text-[#e0e0e0] placeholder-slate-600 outline-none transition-all font-mono ${syncMode === 'create' ? '' : 'lowercase placeholder:normal-case'}`}
                  />
                  {syncMode === 'create' && (
                    <p className="font-sans text-[10px] text-slate-500 mt-1.5">Your ID is assigned automatically, e.g. <span className="text-slate-400 font-mono">shadowknight#4821</span>.</p>
                  )}
                </div>

                <div>
                  <label className="block font-mono text-[10px] text-slate-400 uppercase tracking-widest mb-2 font-bold">
                    PASSWORD
                  </label>
                  <input
                    type="password"
                    required
                    placeholder={syncMode === 'create' ? 'At least 6 characters' : 'Enter your password'}
                    value={syncPw}
                    onChange={(e) => setSyncPw(e.target.value)}
                    className="w-full bg-[#1a1a2e] border border-white/5 focus:border-[#d4af37]/50 rounded-lg py-3 px-4 text-sm text-[#e0e0e0] placeholder-slate-600 outline-none transition-all font-sans"
                  />
                </div>

                <div className="flex gap-3 pt-2">
                  <button
                    type="button"
                    onClick={() => setShowSyncInline(false)}
                    className="flex-1 border border-white/5 text-slate-400 font-mono text-[10px] uppercase tracking-wider py-2.5 rounded-md hover:bg-[#1a1a2e] transition-colors cursor-pointer"
                  >
                    Back to Character Creation
                  </button>
                  <button
                    type="submit"
                    disabled={isSyncingLanding}
                    className="flex-1 bg-gradient-to-r from-[#aa7c11] to-[#d4af37] hover:from-[#d4af37] hover:to-[#f3e5ab] text-[#050510] font-sans font-bold text-xs uppercase tracking-widest py-2.5 rounded-md shadow-lg transition-all cursor-pointer flex items-center justify-center gap-1.5"
                  >
                    {isSyncingLanding ? (
                      <>
                        <RefreshCw className="w-3.5 h-3.5 animate-spin" /> {syncMode === 'create' ? 'Creating...' : 'Signing in...'}
                      </>
                    ) : (
                      syncMode === 'create' ? 'Create & Sync' : 'Sign In'
                    )}
                  </button>
                </div>
              </form>
            )}
          </div>

          {/* SIGN IN TO SYNC FOOTER LINK */}
          {!showSyncInline && (
            <p className="text-center font-mono text-[10px] text-slate-500 mt-8 select-none">
              Already have a character on another device?{' '}
              <button
                type="button"
                onClick={() => setShowSyncInline(true)}
                className="text-[#d4af37] hover:text-[#f3e5ab] font-bold tracking-wider cursor-pointer uppercase transition-colors"
              >
                SIGN IN TO SYNC
              </button>
            </p>
          )}
        </div>

        {/* Diagnostics Panel under landing screen — top-right on phones so it
            doesn't sit on the class cards, bottom-right from sm up. */}
        <div className="fixed top-[calc(env(safe-area-inset-top)+0.75rem)] right-3 sm:top-auto sm:bottom-4 sm:right-4 z-50">
          <DiagnosticsPanel
            currentMockDate={currentMockDate}
            onSetMockDate={setCurrentMockDate}
            onAdvanceDay={handleAdvanceDay}
            onAdvanceWeek={handleAdvanceWeek}
            onAddFreeXp={handleAddFreeXp}
            onResetToMockup={loadMockupState}
            onHardReset={handleHardReset}
          />
        </div>

        {/* Footer */}
        <footer className="text-center border-t border-white/5 pt-6 font-mono text-[9px] text-slate-600 uppercase select-none">
          <p>Every shaded day holds the memory of your discipline.</p>
          <p className="mt-1 text-[8px] text-slate-700">Habit Quest © 2026 · Local-First RPG Ledger System</p>
        </footer>
      </div>
    );
  }

  // The day's tools (first-week journey, pacts, Dawn and Campfire rituals,
  // today's bounty): above the quests on phones, in the side column on PC.
  // ▶ Focus on a quest row — only for quests that take a stretch of time.
  const renderFocusButton = (q: Quest, done: boolean) => {
    const mine = focusRun?.mode === 'focus' && focusRun.questId === q.id;
    if (!mine && (done || !showsFocus(q))) return null;
    return (
      <div className="mb-1 sm:mb-0 sm:mr-1.5">
        <FocusRowButton run={focusRun} questId={q.id} onClick={() => handleFocusClick(q)} />
      </div>
    );
  };

  // ---------------------------------------------------------
  // PC QUEST ROW — one clean line per quest: check, title, one meta line,
  // XP. Edit/delete show on hover; the cue, minimum and environment open in
  // place on click. Phones get renderPhoneRow + a details sheet (below).
  // ---------------------------------------------------------
  const renderDeskRow = (q: Quest, o: { done: boolean; streak?: number; extra?: React.ReactNode; todayIsMin?: boolean }) => {
    const config = STATS[q.stat];
    const auto = q.type === 'milestone' ? null : getAutomaticity(q, ledger, currentMockDate);
    const state = auto == null ? null : getAutomaticityState(auto);
    const unlock = getUnlockProgress(q, ledger, currentMockDate);
    const xp = calculateQuestXp(q.difficulty, q.type, q.stat, userClass);
    const earned = ledger.filter((e) => e.questId === q.id && (q.type === 'milestone' || e.date === currentMockDate)).reduce((n, e) => n + e.xp, 0);
    const open = openRow === q.id;
    const streak = o.streak ?? 0;
    const unit = q.type === 'weekly' ? (streak === 1 ? 'week' : 'weeks') : streak === 1 ? 'day' : 'days';
    return (
      <div key={q.id} data-desk-row={q.id} className={`group rounded-lg transition-colors hover:bg-white/[0.025] ${open ? 'bg-white/[0.02]' : ''}`}>
        <div className="grid grid-cols-[36px_minmax(0,1fr)_auto] items-center gap-3.5 px-3 py-2.5">
          <button
            type="button"
            onClick={() => handleToggleCheckCircle(q)}
            className="relative grid h-9 w-9 place-items-center cursor-pointer"
            title={o.done ? 'Undo today’s log' : 'Log a full completion'}
            aria-label={o.done ? `Undo ${q.title}` : `Complete ${q.title}`}
            aria-pressed={o.done}
          >
            {q.type !== 'milestone' && renderAutomaticityRings(q)}
            {o.done ? (
              <CheckCircle2 className={`relative h-5 w-5 ${justDone === q.id ? 'animate-pop' : ''}`} style={{ color: config.color }} />
            ) : (
              <Circle className="relative h-5 w-5 transition-transform group-hover:scale-105" style={{ color: config.color }} />
            )}
          </button>
          <button type="button" onClick={() => setOpenRow(open ? null : q.id)} aria-expanded={open} className="min-w-0 text-left cursor-pointer" title={open ? 'Hide details' : 'Show details'}>
            <span className={`block text-[14px] font-medium leading-snug ${o.done ? 'text-slate-400' : 'text-slate-100'}`}>
              {q.title}
              {renderBountyBadge(q)}
            </span>
            <span className="mt-0.5 flex flex-wrap items-center gap-x-3 gap-y-1 text-[12.5px] text-slate-500">
              <span className="inline-flex items-center gap-1.5 text-slate-400"><span className="h-[7px] w-[7px] rounded-full" style={{ backgroundColor: config.color }} />{config.name}</span>
              {o.extra}
              {streak > 0 && <span className={`inline-flex items-center gap-1 font-medium text-[#d4af37] ${justDone === q.id ? 'animate-flare' : ''}`}><Flame className="h-3 w-3" />{streak} {unit}</span>}
              {state && (
                <span className={`rounded-md px-1.5 text-[11.5px] font-semibold ${state === 'automatic' ? 'bg-emerald-500/10 text-emerald-300' : state === 'sticking' ? 'bg-amber-500/10 text-amber-300' : 'bg-white/5 text-slate-400'}`} title="How automatic the habit is (0–100)">
                  {state === 'automatic' ? 'Automatic' : state === 'sticking' ? 'Sticking' : 'Forming'} · {auto}
                </span>
              )}
              {unlock.unlocked ? <span>Mastered</span> : <span className="tabular-nums">{unlock.current}/{unlock.target} {unlock.unit} to unlock</span>}
              {o.done && o.todayIsMin && <span>Minimum today</span>}
            </span>
          </button>
          <div className="flex items-center gap-1.5">
            {renderFocusButton(q, o.done)}
            {!o.done && q.type !== 'milestone' && (
              <button
                type="button"
                onClick={() => handleLogMinimum(q)}
                className="rounded-lg border border-white/10 px-2.5 py-1 text-[12.5px] font-medium text-slate-400 transition-colors hover:border-white/20 hover:text-slate-100 cursor-pointer"
                title={q.intention?.minVersion ? `Never zero: ${q.intention.minVersion} (40% XP, keeps the streak)` : 'Log the minimum version: 40% XP, keeps the streak'}
              >
                Minimum
              </button>
            )}
            <div className="flex opacity-0 transition-opacity group-hover:opacity-100 group-focus-within:opacity-100">
              <button type="button" onClick={() => setEditingQuest(q)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-white/5 hover:text-slate-100 cursor-pointer" title="Edit quest" aria-label={`Edit ${q.title}`}>
                <Edit2 className="h-4 w-4" />
              </button>
              <button type="button" onClick={() => handleDeleteQuest(q.id)} className="grid h-8 w-8 place-items-center rounded-lg text-slate-500 hover:bg-white/5 hover:text-rose-300 cursor-pointer" title="Abandon quest" aria-label={`Abandon ${q.title}`}>
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
            <span className={`w-16 text-right text-[12.5px] tabular-nums ${o.done ? 'font-medium text-[#d4af37]' : 'text-slate-600'}`}>{o.done ? `+${earned} XP` : `${xp} XP`}</span>
          </div>
        </div>
        {open && (
          <div className="grid grid-cols-3 gap-2.5 pb-3 pl-[64px] pr-3 text-[12.5px] text-slate-400" data-testid="row-details">
            <div className="rounded-lg border border-white/[0.07] bg-[#0a0a13] px-3 py-2.5">
              <span className="mb-0.5 block text-[12px] font-semibold text-slate-500">When and where</span>
              {q.intention?.cue ? `${q.intention.cue}${q.intention.location ? ` · ${q.intention.location}` : ''}` : 'Not set. Edit the quest to add a cue.'}
            </div>
            <div className="rounded-lg border border-white/[0.07] bg-[#0a0a13] px-3 py-2.5">
              <span className="mb-0.5 block text-[12px] font-semibold text-slate-500">Minimum version</span>
              {q.intention?.minVersion || 'Not set.'}
            </div>
            <div className="rounded-lg border border-white/[0.07] bg-[#0a0a13] px-3 py-2.5">
              <span className="mb-0.5 block text-[12px] font-semibold text-slate-500">About</span>
              {q.description || 'No notes.'}
            </div>
            <div className="col-span-3">{renderUnlockBar(q)}{renderFrictionSection(q)}</div>
          </div>
        )}
      </div>
    );
  };

  // ---------------------------------------------------------
  // PHONE QUEST ROW — the same single line, still swipeable (right = done,
  // left = minimum). Tap the title for a sheet with every action and detail.
  // ---------------------------------------------------------
  const autoLabel = (auto: number) => {
    const st = getAutomaticityState(auto);
    return st === 'automatic' ? { text: 'Automatic', cls: 'bg-emerald-500/10 text-emerald-300' } : st === 'sticking' ? { text: `Sticking ${auto}`, cls: 'bg-amber-500/10 text-amber-300' } : { text: `Forming ${auto}`, cls: 'bg-white/[0.06] text-slate-400' };
  };
  const renderPhoneRow = (q: Quest, o: { done: boolean; streak?: number; extra?: React.ReactNode; todayIsMin?: boolean }) => {
    const config = STATS[q.stat];
    const auto = q.type === 'milestone' ? null : getAutomaticity(q, ledger, currentMockDate);
    const tag = auto == null ? null : autoLabel(auto);
    const xp = calculateQuestXp(q.difficulty, q.type, q.stat, userClass);
    const earned = ledger.filter((e) => e.questId === q.id && (q.type === 'milestone' || e.date === currentMockDate)).reduce((n, e) => n + e.xp, 0);
    const streak = o.streak ?? 0;
    const unit = q.type === 'weekly' ? (streak === 1 ? 'week' : 'weeks') : streak === 1 ? 'day' : 'days';
    const running = focusRun?.mode === 'focus' && focusRun.questId === q.id;
    return (
      <SwipeRow key={q.id} disabled={o.done} onComplete={() => handleToggleCheckCircle(q)} onMinimum={q.type === 'milestone' ? undefined : () => handleLogMinimum(q)}>
        <div data-phone-row={q.id} className="grid grid-cols-[38px_minmax(0,1fr)_auto] items-center gap-3 bg-[#12121e] py-2.5 pl-2.5 pr-3">
          <button
            type="button"
            onClick={() => handleToggleCheckCircle(q)}
            className="relative grid h-[38px] w-[38px] place-items-center cursor-pointer"
            aria-label={o.done ? `Undo ${q.title}` : `Complete ${q.title}`}
            aria-pressed={o.done}
          >
            {q.type !== 'milestone' && renderAutomaticityRings(q)}
            {o.done ? (
              <CheckCircle2 className={`relative h-[22px] w-[22px] ${justDone === q.id ? 'animate-pop' : ''}`} style={{ color: config.color }} />
            ) : (
              <Circle className="relative h-[22px] w-[22px]" style={{ color: config.color }} />
            )}
          </button>
          <button type="button" onClick={() => setSheetId(q.id)} className="min-w-0 text-left cursor-pointer" aria-haspopup="dialog">
            <span className={`block truncate text-[15px] font-medium leading-snug ${o.done ? 'text-slate-400' : 'text-slate-100'}`}>{q.title}</span>
            <span className="mt-0.5 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[12.5px] text-slate-500">
              {bountyQuest?.id === q.id && <span className="rounded-md bg-[#d4af37]/15 px-1.5 text-[11.5px] font-semibold text-[#f0d77a]">Bounty +50%</span>}
              {o.extra ?? <span className="inline-flex items-center gap-1.5 text-slate-400"><span className="h-[7px] w-[7px] rounded-full" style={{ backgroundColor: config.color }} />{config.name}</span>}
              {streak > 0 && <span className={`inline-flex items-center gap-1 font-medium text-[#d4af37] ${justDone === q.id ? 'animate-flare' : ''}`}><Flame className="h-3 w-3" />{streak} {unit}</span>}
              {tag && <span className={`rounded-md px-1.5 text-[11.5px] font-semibold ${tag.cls}`}>{tag.text}</span>}
              {o.done && o.todayIsMin && <span>Minimum today</span>}
            </span>
          </button>
          {running ? (
            renderFocusButton(q, o.done)
          ) : o.done ? (
            <span className="text-[12.5px] font-medium tabular-nums text-[#d4af37]">+{earned} XP</span>
          ) : q.type === 'milestone' ? (
            <span className="text-[12.5px] tabular-nums text-slate-600">{xp} XP</span>
          ) : (
            <button
              type="button"
              onClick={() => handleLogMinimum(q)}
              className="rounded-lg border border-white/[0.11] px-2.5 py-1.5 text-[12.5px] font-medium text-slate-300 active:bg-white/10 cursor-pointer"
              aria-label={`Log the minimum for ${q.title}`}
            >
              Min
            </button>
          )}
        </div>
      </SwipeRow>
    );
  };

  // ---------------------------------------------------------
  // CLASSIC PHONE CARDS — the earlier phone design, kept for players who
  // switch back to it (More → Classic design).
  // ---------------------------------------------------------
  const renderClassicDaily = (q: Quest, completedToday: boolean, streak: number, todayIsMin: boolean) => {
    const config = STATS[q.stat];
    const baseChanceXp = calculateQuestXp(q.difficulty, q.type, q.stat, userClass);
      return (
        <SwipeRow key={q.id} disabled={completedToday} onComplete={() => handleToggleCheckCircle(q)} onMinimum={() => handleLogMinimum(q)}>
        <div
          className={`flex items-start sm:items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-lg border transition-all ${
            completedToday
              ? 'bg-[#0c0c1b]/85 border-white/5 opacity-65'
              : 'bg-[#1a1a2e] hover:bg-[#1e1e36] border-white/5 hover:border-[#d4af37]/30'
          }`}
          style={{
            borderLeftWidth: '4px',
            borderLeftColor: config.color,
          }}
        >
          {/* Left: complete (full) or log the minimum — ring shows streak + automaticity */}
          <div className="flex flex-col items-center gap-1 shrink-0">
            <div className="relative w-11 h-11 flex items-center justify-center">
              {renderAutomaticityRings(q)}
              <button
                onClick={() => handleToggleCheckCircle(q)}
                className="relative text-slate-500 hover:text-[#d4af37] transition-colors cursor-pointer"
                title="Log a full completion"
              >
                {completedToday ? (
                  <CheckCircle2 className={`w-5 h-5 ${justDone === q.id ? 'animate-pop' : ''}`} style={{ color: config.color }} />
                ) : (
                  <Circle className="w-5 h-5 hover:scale-105 transition-transform" style={{ color: config.color }} />
                )}
              </button>
            </div>
            {completedToday ? (
              todayIsMin && <span className="font-mono text-[7px] uppercase tracking-wider text-[#d4af37]/60">min</span>
            ) : (
              <button
                onClick={() => handleLogMinimum(q)}
                className="font-mono text-[7px] uppercase tracking-wider text-slate-600 hover:text-[#d4af37] transition-colors cursor-pointer"
                title={q.intention?.minVersion ? `Never zero: ${q.intention.minVersion} (40% XP, keeps streak)` : 'Log the minimum version — 40% XP, keeps the streak'}
              >
                min
              </button>
            )}
          </div>

          {/* Middle: Details */}
          <div className="flex-1 min-w-0 text-left">
            <h4
              className={`font-sans text-xs font-semibold leading-snug ${
                completedToday ? 'text-slate-400 line-through' : 'text-slate-100'
              }`}
            >
              {q.title}
              {renderBountyBadge(q)}
            </h4>
            {q.description && (
              <p className="font-sans text-[10px] text-slate-500 leading-snug mt-0.5">{q.description}</p>
            )}
            {renderIntention(q)}
            {renderUnlockBar(q)}
            {renderFrictionSection(q)}
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 mt-1 font-mono text-[9px] text-slate-500 uppercase">
              {renderAutoState(q)}
              <span className="font-bold" style={{ color: config.color }}>{config.name}</span>
              <span className="meta-sep">{baseChanceXp} XP</span>
              <span className="meta-sep">{q.difficulty}</span>
              {streak > 0 && (
                <>
                  <span className={`meta-sep text-[#d4af37]/90 flex items-center gap-0.5 lowercase font-bold ${justDone === q.id ? 'animate-flare' : ''}`}>
                    <Flame className="w-2.5 h-2.5" /> {streak} {streak === 1 ? 'day' : 'days'}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Right: edit + delete actions — stacked on phones to give the text room */}
          <div className="flex flex-col sm:flex-row items-center -mr-1 sm:mr-0 shrink-0">
            {renderFocusButton(q, completedToday)}
            <button
              onClick={() => setEditingQuest(q)}
              className="p-1.5 text-slate-600 hover:text-[#d4af37] transition-colors cursor-pointer"
              title="Edit Quest"
            >
              <Edit2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleDeleteQuest(q.id)}
              className="p-1.5 text-slate-600 hover:text-rose-400 transition-colors cursor-pointer"
              title="Abandon Quest"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
        </SwipeRow>
      );
  };
  const renderClassicWeekly = (q: Quest, loggedToday: boolean, satisfiedThisWeek: boolean, streak: number, currentWeekCount: number, todayIsMin: boolean) => {
    const config = STATS[q.stat];
    const baseChanceXp = calculateQuestXp(q.difficulty, q.type, q.stat, userClass);
      return (
        <SwipeRow key={q.id} disabled={loggedToday} onComplete={() => handleToggleCheckCircle(q)} onMinimum={() => handleLogMinimum(q)}>
        <div
          className={`flex items-start sm:items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-lg border transition-all ${
            satisfiedThisWeek
              ? 'bg-[#0c0c1b]/85 border-white/5 opacity-65 font-light'
              : 'bg-[#1a1a2e] hover:bg-[#1e1e36] border-white/5 hover:border-[#d4af37]/30'
          }`}
          style={{
            borderLeftWidth: '4px',
            borderLeftColor: config.color,
          }}
        >
          {/* Left: complete (full) or log the minimum — ring shows streak + automaticity */}
          <div className="flex flex-col items-center gap-1 shrink-0">
            <div className="relative w-11 h-11 flex items-center justify-center">
              {renderAutomaticityRings(q)}
              <button
                onClick={() => handleToggleCheckCircle(q)}
                className="relative text-slate-500 hover:text-[#d4af37] transition-colors cursor-pointer"
                title="Log a full completion"
              >
                {loggedToday ? (
                  <CheckCircle2 className={`w-5 h-5 ${justDone === q.id ? 'animate-pop' : ''}`} style={{ color: config.color }} />
                ) : satisfiedThisWeek ? (
                  <CheckCircle2 className="w-5 h-5 opacity-50" style={{ color: config.color }} />
                ) : (
                  <Circle className="w-5 h-5 hover:scale-105 transition-transform" style={{ color: config.color }} />
                )}
              </button>
            </div>
            {loggedToday ? (
              todayIsMin && <span className="font-mono text-[7px] uppercase tracking-wider text-[#d4af37]/60">min</span>
            ) : (
              <button
                onClick={() => handleLogMinimum(q)}
                className="font-mono text-[7px] uppercase tracking-wider text-slate-600 hover:text-[#d4af37] transition-colors cursor-pointer"
                title={q.intention?.minVersion ? `Never zero: ${q.intention.minVersion} (40% XP, keeps streak)` : 'Log the minimum version — 40% XP, keeps the streak'}
              >
                min
              </button>
            )}
          </div>

          {/* Middle: Info */}
          <div className="flex-1 min-w-0 text-left">
            <h4
              className={`font-sans text-xs font-semibold leading-snug ${
                satisfiedThisWeek ? 'text-slate-400 line-through' : 'text-slate-100'
              }`}
            >
              {q.title}
              {renderBountyBadge(q)}
            </h4>
            {q.description && (
              <p className="font-sans text-[10px] text-slate-500 leading-snug mt-0.5">{q.description}</p>
            )}
            {renderIntention(q)}
            {renderUnlockBar(q)}
            {renderFrictionSection(q)}
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 mt-1 font-mono text-[9px] text-slate-500 uppercase">
              {renderAutoState(q)}
              <span className="font-bold" style={{ color: config.color }}>{config.name}</span>
              <span className="meta-sep">{baseChanceXp} XP</span>
              <span className="meta-sep">{q.difficulty}</span>
              <span className={`meta-sep ${currentWeekCount >= q.target ? 'text-emerald-400 font-bold' : 'text-slate-400'}`}>
                {currentWeekCount} of {q.target} this week
              </span>
              {streak > 0 && (
                <>
                  <span className={`meta-sep text-[#d4af37]/90 flex items-center gap-0.5 lowercase font-bold ${justDone === q.id ? 'animate-flare' : ''}`}>
                    <Flame className="w-2.5 h-2.5" /> {streak} {streak === 1 ? 'week' : 'weeks'}
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Right: edit + delete actions — stacked on phones to give the text room */}
          <div className="flex flex-col sm:flex-row items-center -mr-1 sm:mr-0 shrink-0">
            {renderFocusButton(q, loggedToday)}
            <button
              onClick={() => setEditingQuest(q)}
              className="p-1.5 text-slate-600 hover:text-[#d4af37] transition-colors cursor-pointer"
              title="Edit Quest"
            >
              <Edit2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleDeleteQuest(q.id)}
              className="p-1.5 text-slate-600 hover:text-rose-400 transition-colors cursor-pointer"
              title="Abandon Quest"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
        </SwipeRow>
      );
  };
  const renderClassicMilestone = (q: Quest, cleared: boolean) => {
    const config = STATS[q.stat];
    const baseChanceXp = calculateQuestXp(q.difficulty, q.type, q.stat, userClass);
      return (
        <SwipeRow key={q.id} disabled={cleared} onComplete={() => handleToggleCheckCircle(q)}>
        <div
          className={`flex items-start sm:items-center gap-3 sm:gap-4 p-3 sm:p-4 rounded-lg border transition-all ${
            cleared
              ? 'bg-[#0c0c1b]/85 border-white/5 opacity-65 font-light'
              : 'bg-[#1a1a2e] hover:bg-[#1e1e36] border-white/5 hover:border-[#d4af37]/30'
          }`}
          style={{
            borderLeftWidth: '4px',
            borderLeftColor: config.color,
          }}
        >
          {/* Left check box toggles clearance */}
          <button
            onClick={() => handleToggleCheckCircle(q)}
            className="text-slate-500 hover:text-[#d4af37] transition-colors cursor-pointer"
          >
            {cleared ? (
              <CheckCircle2 className={`w-5.5 h-5.5 ${justDone === q.id ? 'animate-pop' : ''}`} style={{ color: config.color }} />
            ) : (
              <Circle className="w-5.5 h-5.5 hover:scale-105 transition-transform" style={{ color: config.color }} />
            )}
          </button>

          {/* Middle: details */}
          <div className="flex-1 min-w-0 text-left">
            <h4
              className={`font-sans text-xs font-semibold leading-snug ${
                cleared ? 'text-slate-400 line-through' : 'text-slate-100'
              }`}
            >
              {q.title}
              {renderBountyBadge(q)}
            </h4>
            {q.description && (
              <p className="font-sans text-[10px] text-slate-500 leading-snug mt-0.5">{q.description}</p>
            )}
            {renderIntention(q)}
            {renderUnlockBar(q)}
            {renderFrictionSection(q)}
            <div className="flex flex-wrap items-center gap-x-1.5 gap-y-1 mt-1 font-mono text-[9px] text-slate-500 uppercase">
              {renderAutoState(q)}
              <span className="font-bold" style={{ color: config.color }}>{config.name}</span>
              <span className="meta-sep">{baseChanceXp} XP</span>
              <span className="meta-sep">{q.difficulty}</span>
              {cleared && (
                <>
                  <span className="meta-sep text-[#d4af37]/80 font-bold lowercase">
                    ◆ cleared
                  </span>
                </>
              )}
            </div>
          </div>

          {/* Right: edit + delete actions — stacked on phones to give the text room */}
          <div className="flex flex-col sm:flex-row items-center -mr-1 sm:mr-0 shrink-0">
            {renderFocusButton(q, cleared)}
            <button
              onClick={() => setEditingQuest(q)}
              className="p-1.5 text-slate-600 hover:text-[#d4af37] transition-colors cursor-pointer"
              title="Edit Quest"
            >
              <Edit2 className="w-4 h-4" />
            </button>
            <button
              onClick={() => handleDeleteQuest(q.id)}
              className="p-1.5 text-slate-600 hover:text-rose-400 transition-colors cursor-pointer"
              title="Abandon Quest"
            >
              <Trash2 className="w-4 h-4" />
            </button>
          </div>
        </div>
        </SwipeRow>
      );
  };

  const renderQuestSheet = () => {
    const q = sheetId ? quests.find((x) => x.id === sheetId) : null;
    if (!q || isDesktop || classic) return null;
    const config = STATS[q.stat];
    const done = q.type === 'milestone' ? isMilestoneSatisfied(q.id) : isLoggedToday(q.id);
    const auto = q.type === 'milestone' ? null : getAutomaticity(q, ledger, currentMockDate);
    const tag = auto == null ? null : autoLabel(auto);
    const unlock = getUnlockProgress(q, ledger, currentMockDate);
    const xp = calculateQuestXp(q.difficulty, q.type, q.stat, userClass);
    const streak = getQuestStreak(q);
    const unit = q.type === 'weekly' ? (streak === 1 ? 'week' : 'weeks') : streak === 1 ? 'day' : 'days';
    const canFocus = !done && (showsFocus(q) || (focusRun?.mode === 'focus' && focusRun.questId === q.id));
    const close = () => setSheetId(null);
    const cadence = q.type === 'daily' ? 'Daily' : q.type === 'weekly' ? `Weekly · ${q.target}× a week` : 'Milestone';
    const diff = q.difficulty.charAt(0).toUpperCase() + q.difficulty.slice(1);
    return (
      <div className="lg:hidden fixed inset-0 z-50" role="dialog" aria-modal="true" aria-labelledby="quest-sheet-title">
        <div className="absolute inset-0 bg-[#04040a]/60 animate-fade-in" onClick={close} aria-hidden />
        <div data-testid="quest-sheet" className="absolute inset-x-0 bottom-0 mx-auto max-h-[88vh] max-w-lg overflow-y-auto rounded-t-[22px] border-t border-white/[0.11] bg-[#151523] px-[18px] pt-2.5 pb-[calc(env(safe-area-inset-bottom)+1.25rem)] animate-sheet-up">
          <button type="button" onClick={close} className="mx-auto mb-3 block h-1 w-10 rounded-full bg-white/20 cursor-pointer" aria-label="Close" />
          <p className="flex items-center gap-2 text-[13px] text-slate-500">
            <span className="h-[7px] w-[7px] rounded-full" style={{ backgroundColor: config.color }} />
            {config.name} · {cadence} · {diff}
            {bountyQuest?.id === q.id && <span className="ml-auto rounded-md bg-[#d4af37]/15 px-1.5 text-[11.5px] font-semibold text-[#f0d77a]">Bounty +50%</span>}
          </p>
          <h2 id="quest-sheet-title" className="mt-1 font-serif text-[24px] font-semibold leading-tight text-slate-50">{q.title}</h2>
          <p className="mt-1 flex flex-wrap items-center gap-x-2.5 gap-y-1 text-[13px] text-slate-500">
            {streak > 0 && <span className="inline-flex items-center gap-1 font-medium text-[#d4af37]"><Flame className="h-3.5 w-3.5" />{streak} {unit}</span>}
            {tag && <span className={`rounded-md px-1.5 text-[11.5px] font-semibold ${tag.cls}`}>{tag.text}</span>}
            <span>{unlock.unlocked ? 'Mastered' : `${unlock.current} of ${unlock.target} ${unlock.unit} to unlock`}</span>
          </p>
          {!unlock.unlocked && (
            <div className="mt-2.5 h-1.5 overflow-hidden rounded bg-white/[0.07]"><div className="h-full rounded" style={{ width: `${unlock.percent}%`, backgroundColor: config.color }} /></div>
          )}
          <div className={`mt-4 grid gap-2 ${!done && q.type !== 'milestone' ? (canFocus ? 'grid-cols-[1.4fr_1fr_1fr]' : 'grid-cols-[1.4fr_1fr]') : canFocus ? 'grid-cols-[1.4fr_1fr]' : 'grid-cols-1'}`}>
            <button
              type="button"
              onClick={() => { handleToggleCheckCircle(q); close(); }}
              className={`rounded-[11px] py-3 text-[14px] font-semibold cursor-pointer ${done ? 'border border-white/[0.11] text-slate-300' : 'bg-gradient-to-b from-[#e2bf4a] to-[#b8921f] text-[#1a1405] shadow-[inset_0_1px_0_rgba(255,255,255,0.25)]'}`}
            >
              {done ? 'Undo today' : `Done · ${xp} XP`}
            </button>
            {!done && q.type !== 'milestone' && (
              <button type="button" onClick={() => { handleLogMinimum(q); close(); }} className="rounded-[11px] border border-white/[0.11] py-3 text-[14px] font-semibold text-slate-200 cursor-pointer">
                Minimum
              </button>
            )}
            {canFocus && (
              <button type="button" data-testid="sheet-focus" onClick={() => { handleFocusClick(q); close(); }} className="inline-flex items-center justify-center gap-1.5 rounded-[11px] border border-[#d4af37]/40 py-3 text-[14px] font-semibold text-[#f0d77a] cursor-pointer">
                <Play className="h-3.5 w-3.5" fill="currentColor" /> Focus
              </button>
            )}
          </div>
          <div className="mt-4 grid gap-2.5 text-[14px]">
            {[
              { label: 'When and where', value: q.intention?.cue ? `${q.intention.cue}${q.intention.location ? ` · ${q.intention.location}` : ''}` : 'Not set. Edit the quest to add a cue.' },
              { label: 'Minimum version', value: q.intention?.minVersion || 'Not set.' },
              { label: 'About', value: q.description || 'No notes.' },
            ].map((d) => (
              <div key={d.label} className="rounded-[11px] border border-white/[0.07] bg-[#0a0a13] px-3 py-2.5">
                <span className="mb-0.5 block text-[12px] font-semibold text-slate-500">{d.label}</span>
                <span className="text-slate-200">{d.value}</span>
              </div>
            ))}
          </div>
          <div className="mt-3">{renderFrictionSection(q)}</div>
          <div className="mt-4 flex items-center justify-end gap-5 text-[14px] font-medium">
            <button type="button" onClick={() => { setEditingQuest(q); close(); }} className="inline-flex items-center gap-1.5 text-slate-300 cursor-pointer"><Edit2 className="h-4 w-4" /> Edit</button>
            <button type="button" onClick={() => { handleDeleteQuest(q.id); close(); }} className="inline-flex items-center gap-1.5 text-rose-300 cursor-pointer"><Trash2 className="h-4 w-4" /> Abandon</button>
          </div>
        </div>
      </div>
    );
  };

  const journeyEl = hasCreatedCharacter && journey.show ? (
    <JourneyCard journey={journey} legend={legend} grantTrack={grantTrack} userClass={userClass} heroLook={heroLook} />
  ) : null;
  // The day's tools, in pieces so phones can put the live ritual on top.
  // ---- Glance strip: the tiles under the greeting show what the player set
  // themselves to track (the ghost duel and their pacts), each opening its card.
  const jumpTo = (tab: 'quests' | 'character' | 'growth', selector: string) => {
    setMainTab(tab);
    setTimeout(() => {
      const el = [...document.querySelectorAll<HTMLElement>(selector)].find((e) => e.offsetParent !== null);
      el?.scrollIntoView({ behavior: 'smooth', block: 'center' });
    }, 80);
  };
  type GlanceTile = { label: string; value: string; note: string; good?: boolean; warn?: boolean; phoneValue?: string; phoneNote?: string; phoneLabel?: string; pcOnly?: boolean; onClick?: () => void; testId?: string; title?: string };
  const thisVow = armory.vows?.[getMonday(currentMockDate)];
  const glanceDuel: GlanceTile = (() => {
    const days = thisVow === 'defensive';
    const me = days ? live.me.days : live.me.xp;
    const ghost = days ? live.ghost.days : live.ghost.xp;
    const unit = days ? (Math.abs(me - ghost) === 1 ? ' day' : ' days') : ' XP';
    const diff = me - ghost;
    const fresh = live.me.xp === 0 && live.ghost.xp === 0;
    return {
      label: 'Ghost duel',
      value: fresh ? '—' : `${me} vs ${ghost}${days ? ' days' : ''}`,
      phoneValue: fresh ? '—' : diff === 0 ? 'Level' : `${diff > 0 ? '+' : '−'}${Math.abs(diff)}${unit}`,
      note: fresh ? 'Starts with your first quest' : live.leading ? 'Ahead of last week' : thisVow === 'aggressive' && diff > 0 ? 'Need 10% more to win' : 'Last week leads',
      phoneNote: fresh ? 'Log a quest' : live.leading ? 'You lead' : 'Ghost leads',
      good: !fresh && live.leading,
      onClick: () => jumpTo('character', '#renown-card'),
      testId: 'glance-duel',
      title: 'This week against your own last week, up to the same day',
    };
  })();
  const glancePacts: GlanceTile = (() => {
    const dailies = quests.filter((q) => q.active && q.type === 'daily');
    const withPacts = dailies.filter((q) => q.pact);
    const due = withPacts.filter((q) => pactDue(q, ledger, currentMockDate));
    const open = () => jumpTo('quests', '#pacts');
    if (due.length) return { label: 'Pact due', value: due.length === 1 ? '1 due' : `${due.length} due`, note: `You owe ${due[0].pact!.owe}`, phoneNote: due[0].pact!.owe.replace(/^./, (c) => c.toUpperCase()), warn: true, onClick: open, testId: 'glance-pacts' };
    if (withPacts.length) return { label: 'Pacts', value: 'All clear', note: `${withPacts.length} active`, phoneValue: 'Clear', onClick: open, testId: 'glance-pacts' };
    return { label: 'Pacts', value: 'None yet', phoneValue: 'None', note: dailies.length ? 'Make one with yourself' : 'Add a daily quest first', phoneNote: dailies.length ? 'Make one' : 'Add a daily', onClick: dailies.length ? open : undefined, testId: 'glance-pacts' };
  })();

  const pactsEl = hasCreatedCharacter ? <PactsCard quests={quests} ledger={ledger} today={currentMockDate} onSetPact={setQuestPact} onPay={payPact} /> : null;
  const dawnEl = (
    <DawnRitual key="dawn" quests={dawnQuests} ledger={ledger} currentDate={currentMockDate} phase={dayPhase} userClass={userClass} isLoggedToday={isLoggedToday} onToggle={handleToggleCheckCircle} onAddStep={(t, st) => handleAddRitualStep('dawn', t, st)} onDeleteStep={handleDeleteQuest} />
  );
  const campEl = (
    <Campfire key="campfire" quests={campfireQuests} currentDate={currentMockDate} phase={dayPhase} userClass={userClass} isLoggedToday={isLoggedToday} onToggle={handleToggleCheckCircle} todaysReflection={todaysReflection} onReflect={handleReflect} onAddStep={(t, st) => handleAddRitualStep('campfire', t, st)} onDeleteStep={handleDeleteQuest} />
  );
  const bountyEl = (
    <>
      {/* TODAY'S BOUNTY */}
      {bountyQuest && (
        <div data-testid="bounty-banner" className="mb-6 flex items-center gap-3 rounded-xl border border-[#d4af37]/30 bg-gradient-to-r from-[#d4af37]/10 to-transparent px-3 py-2.5">
          <Target className={`h-5 w-5 shrink-0 text-[#d4af37] ${bountyDone ? '' : 'animate-pulse'}`} />
          <div className="min-w-0 flex-1">
            <p className="font-mono text-[9px] font-bold uppercase tracking-widest text-[#d4af37]">Today's bounty · +50% XP</p>
            <p className="truncate text-xs text-slate-200">{bountyQuest.title}</p>
          </div>
          <span className={`shrink-0 font-mono text-[9px] font-bold uppercase tracking-wider ${bountyDone ? 'text-emerald-300' : 'text-slate-500'}`}>
            {bountyDone ? 'Claimed ✓' : 'Open'}
          </span>
        </div>
      )}
    </>
  );
  /** The ritual that is live right now leads the phone screen: the Campfire
   *  every evening, the Dawn Ritual once it has steps (before that it is
   *  only a set-up form, which can wait below the list). */
  const liveRitual = dayPhase === 'dawn' && dawnQuests.length > 0 ? 'dawn' : dayPhase === 'campfire' ? 'campfire' : null;
  // DAY / NIGHT RITUALS — shown above both views so the active ritual is
  // front-and-center: Dawn before 9 AM, Campfire after 8 PM.
  const dayTools = (
    <>
      {pactsEl}
      {dayPhase === 'campfire' ? [campEl, dawnEl] : [dawnEl, campEl]}
      {bountyEl}
    </>
  );
  /** Phones, below the list: everything except the live ritual. */
  const phoneExtras = (
    <>
      {liveRitual !== 'dawn' && liveRitual !== 'campfire' ? (dayPhase === 'campfire' ? [campEl, dawnEl] : [dawnEl, campEl]) : liveRitual === 'dawn' ? campEl : dawnEl}
      {bountyEl}
      {pactsEl}
    </>
  );
  const questTools = (
    <>
      {journeyEl}
      {dayTools}
    </>
  );

  return (
    <div className={`${classic ? '' : 'pc-ui '}min-h-screen bg-[#050510] text-[#e0e0e0] font-sans pb-[calc(9.5rem+env(safe-area-inset-bottom))] lg:pb-28 lg:pl-[248px] antialiased selection:bg-[#d4af37]/30 selection:text-white`}>
      
      {/* Toast Alert popups */}
      {toastMessage && (
        <div role="status" className="fixed top-[calc(env(safe-area-inset-top)+0.75rem)] left-1/2 -translate-x-1/2 lg:top-auto lg:bottom-6 lg:left-[calc(50%+124px)] z-50 w-[calc(100%-2rem)] sm:w-auto max-w-md bg-[#15152a] border border-[#d4af37]/30 text-[#d4af37] px-4 sm:px-5 py-3 rounded-lg shadow-2xl font-mono text-xs flex items-center gap-2.5 animate-fade-in">
          <Sparkles className="w-4 h-4 text-[#d4af37] shrink-0" />
          <span>{toastMessage}</span>
        </div>
      )}

      {/* Mastery celebration overlay */}
      {mastery && (
        <Suspense fallback={null}>
          <MasteryCelebration
            title={mastery.title}
            subtitle={mastery.subtitle}
            onDone={() => setMastery(null)}
          />
        </Suspense>
      )}

      {/* STREAK MILESTONE BANNER — medium celebration (7 / 30 / 100 / 365 days) */}
      {streakBanner && (
        <div
          id="streak-banner"
          role="status"
          className="fixed top-[calc(env(safe-area-inset-top)+4.25rem)] left-1/2 -translate-x-1/2 lg:top-6 lg:left-[calc(50%+124px)] z-50 w-[calc(100%-2rem)] sm:w-auto max-w-md flex items-center gap-3 rounded-xl border border-orange-500/45 bg-[#1a0f0a]/95 px-4 py-3 shadow-[0_0_28px_rgba(234,88,12,0.25)] animate-fade-in"
        >
          <Flame className="w-6 h-6 text-orange-400 shrink-0" />
          <div className="min-w-0">
            <p className="font-mono text-[10px] font-bold uppercase tracking-[0.14em] text-orange-300">{streakBanner}-day streak</p>
            <p className="font-serif italic text-sm text-orange-100">{streakMilestoneLine(streakBanner)}</p>
          </div>
        </div>
      )}

      {/* HEADER BAR */}
      <header className={`${classic ? 'border-b border-[#d4af37]/30 bg-[#15152a]/90' : 'border-b border-white/[0.07] bg-[#0a0a13]/90'} backdrop-blur-md sticky top-0 z-30 pt-[env(safe-area-inset-top)] lg:fixed lg:inset-y-0 lg:left-0 lg:w-[248px] lg:border-b-0 lg:border-r lg:border-white/[0.07] lg:bg-[#0d0d18] lg:backdrop-blur-none lg:pt-0`}>
        <div className={`relative max-w-7xl 2xl:max-w-[1500px] mx-auto px-4 h-14 ${classic ? 'sm:h-16' : ''} flex items-center justify-between gap-2 lg:h-full lg:max-w-none lg:mx-0 lg:flex-col lg:items-stretch lg:justify-start lg:gap-0 lg:px-3.5 lg:pt-5 lg:pb-4`}>
          
          {/* Logo */}
          <div className="flex items-center gap-2 min-w-0 lg:order-1 lg:gap-2.5 lg:px-2 lg:pb-6">
            <img src="/logo-192.png" alt="Habit Quest Logo" className={`w-7 h-7 ${classic ? 'sm:w-8 sm:h-8' : 'lg:w-8 lg:h-8'} shrink-0 object-contain rounded-md drop-shadow-md glow-active`} onError={(e) => {
              // Fallback to the CSS sigil if image is missing
              e.currentTarget.style.display = 'none';
              if (e.currentTarget.nextElementSibling) {
                (e.currentTarget.nextElementSibling as HTMLElement).style.display = 'block';
              }
            }} />
            <div className="w-3.5 h-3.5 bg-gradient-to-r from-[#d4af37] to-[#aa7c11] rounded-sm rotate-45 border border-[#d4af37]/30 shadow-md glow-active hidden" />
            {classic ? (
            <h1 className="max-[359px]:sr-only font-serif text-[15px] sm:text-lg font-bold tracking-[0.1em] sm:tracking-[0.25em] text-[#d4af37] uppercase select-none cursor-default whitespace-nowrap">
              HABITQUEST
            </h1>
            ) : (
            <h1 className="max-[319px]:sr-only font-serif text-[17px] lg:text-lg font-semibold tracking-[0.01em] lg:tracking-[0.045em] text-[#f0d77a] select-none cursor-default whitespace-nowrap">
              Habit Quest
            </h1>
            )}
          </div>

          {/* Primary navigation on PC — in the bar, so it stays in view. */}
          <nav aria-label="Primary" className="hidden lg:flex lg:order-2 flex-col gap-0.5">
            {([
              { key: 'quests', label: 'Quests', icon: Swords, k: '1' },
              { key: 'character', label: 'Character', icon: UserRound, k: '2' },
              { key: 'growth', label: 'Growth', icon: Sprout, k: '3' },
            ] as const).map((t) => (
              <button
                key={t.key}
                data-tour={`tab-${t.key}`}
                onClick={() => goTab(t.key)}
                aria-current={mainTab === t.key ? 'page' : undefined}
                className={`flex items-center gap-3 rounded-[9px] px-2.5 py-2 text-left text-[14px] font-medium transition-colors cursor-pointer ${
                  mainTab === t.key ? 'bg-[#d4af37]/10 text-[#f0d77a]' : 'text-slate-400 hover:bg-white/[0.04] hover:text-slate-100'
                }`}
              >
                <t.icon className="h-[18px] w-[18px] shrink-0" aria-hidden />
                {t.label}
                <kbd className="ml-auto rounded-[5px] border border-white/10 px-1.5 font-sans text-[11px] font-medium text-slate-600" aria-hidden>{t.k}</kbd>
              </button>
            ))}
          </nav>

          {/* Controls & Sync — a row in the top bar on phones; on PC the pieces
              spread down the sidebar (lg:contents + lg:order-*). */}
          <div className="flex items-center gap-1.5 sm:gap-3.5 shrink-0 lg:contents">
            {/* Small tools: a row at the foot of the sidebar on PC; no box on phones. */}
            <div className="contents lg:order-8 lg:flex lg:items-center lg:justify-between lg:px-1 lg:pt-2">
            {/* PWA Install */}
            <button
              onClick={handleInstallApp}
              className={`${classic ? 'hidden sm:block' : 'hidden lg:block'} p-1.5 rounded-full border border-white/10 bg-[#1a1a2e]/50 text-[#e0e0e0]/70 hover:border-[#d4af37]/40 hover:text-[#d4af37] transition-all cursor-pointer lg:p-2 lg:rounded-lg lg:border-0 lg:bg-transparent lg:hover:bg-white/5`}
              title="Install App"
            >
              <Download className="w-4 h-4" />
            </button>

            {/* Reminders */}
            <button
              onClick={() => setIsRemindersOpen(true)}
              className={`${classic ? 'hidden sm:block' : 'hidden lg:block'} p-1.5 rounded-full border bg-[#1a1a2e]/50 transition-all cursor-pointer lg:p-2 lg:rounded-lg lg:border-0 lg:bg-transparent lg:hover:bg-white/5 ${
                reminders.enabled
                  ? 'border-[#d4af37]/40 text-[#d4af37]'
                  : 'border-white/10 text-[#e0e0e0]/70 hover:border-[#d4af37]/40 hover:text-[#d4af37]'
              }`}
              title="Reminders"
              data-tour="reminders"
            >
              <Bell className="w-4 h-4" />
            </button>

            {/* Sound + Calm (tablet/desktop; phones use the ⋯ menu) */}
            <button
              onClick={() => updateFeel({ sound: !feel.sound })}
              aria-pressed={feel.sound}
              className={`${classic ? 'hidden sm:block' : 'hidden lg:block'} p-1.5 rounded-full border bg-[#1a1a2e]/50 transition-all cursor-pointer lg:p-2 lg:rounded-lg lg:border-0 lg:bg-transparent lg:hover:bg-white/5 ${
                feel.sound ? 'border-[#d4af37]/40 text-[#d4af37]' : 'border-white/10 text-[#e0e0e0]/70 hover:border-[#d4af37]/40 hover:text-[#d4af37]'
              }`}
              title={feel.sound ? 'Sound on' : 'Sound off'}
            >
              {feel.sound ? <Volume2 className="w-4 h-4" /> : <VolumeX className="w-4 h-4" />}
            </button>
            <button
              onClick={() => updateFeel({ calm: !feel.calm })}
              aria-pressed={feel.calm}
              className={`${classic ? 'hidden sm:block' : 'hidden lg:block'} p-1.5 rounded-full border bg-[#1a1a2e]/50 transition-all cursor-pointer lg:p-2 lg:rounded-lg lg:border-0 lg:bg-transparent lg:hover:bg-white/5 ${
                feel.calm ? 'border-[#d4af37]/40 text-[#d4af37]' : 'border-white/10 text-[#e0e0e0]/70 hover:border-[#d4af37]/40 hover:text-[#d4af37]'
              }`}
              title={feel.calm ? 'Calm mode on — fewer effects' : 'Calm mode off'}
            >
              <Leaf className="w-4 h-4" />
            </button>

            {/* Replay the walk-through */}
            <button
              onClick={startTour}
              className={`${classic ? 'hidden sm:block' : 'hidden lg:block'} p-1.5 rounded-full border border-white/10 bg-[#1a1a2e]/50 text-[#e0e0e0]/70 hover:border-[#d4af37]/40 hover:text-[#d4af37] transition-all cursor-pointer lg:p-2 lg:rounded-lg lg:border-0 lg:bg-transparent lg:hover:bg-white/5`}
              title="App tour"
              aria-label="App tour"
            >
              <Compass className="w-4 h-4" />
            </button>

            {/* Theme Toggle */}
            <button
              onClick={() => setTheme(theme === 'dark' ? 'light' : 'dark')}
              className={`${classic ? 'hidden sm:block lg:hidden' : 'hidden'} p-1.5 rounded-full border border-white/10 bg-[#1a1a2e]/50 text-[#e0e0e0]/70 hover:border-[#d4af37]/40 hover:text-[#d4af37] transition-all cursor-pointer`}
              title="Toggle Theme"
            >
              {theme === 'dark' ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>
            {classic && (
              <button
                onClick={() => switchLook('new')}
                className="hidden sm:block lg:hidden p-1.5 rounded-full border border-white/10 bg-[#1a1a2e]/50 text-[#e0e0e0]/70 hover:border-[#d4af37]/40 hover:text-[#d4af37] transition-all cursor-pointer"
                title="Switch to the new design"
                aria-label="Switch to the new design"
              >
                <Palette className="w-4 h-4" />
              </button>
            )}
            </div>

            {/* Sync trigger button */}
            <button
              onClick={() => {
                setIsSyncOpen(!isSyncOpen);
                setIsMoreOpen(false);
                setEmailInput(syncEmail || '');
              }}
              data-tour="sync"
              title={syncEmail ? `Sync active — ${syncEmail}` : 'Cloud sync'}
              aria-label={syncEmail ? 'Sync active' : 'Cloud sync'}
              className={`${classic ? 'flex items-center gap-1.5 sm:gap-2 px-2 sm:px-3 py-1.5 rounded-full border text-[10px] font-mono uppercase tracking-wider cursor-pointer transition-all shrink-0 lg:order-7 lg:mt-3 lg:rounded-lg lg:border-0 lg:bg-transparent lg:px-2 lg:normal-case lg:tracking-normal lg:font-sans lg:text-[12.5px] lg:hover:bg-white/5' : 'ml-auto flex items-center gap-2 px-3 py-1.5 rounded-full border text-[12.5px] lg:text-[12px] font-medium lg:font-semibold lg:tracking-[0.045em] lg:tabular-nums cursor-pointer transition-all shrink-0 lg:ml-0 lg:order-7 lg:mt-3 lg:rounded-lg lg:border-0 lg:bg-transparent lg:px-2 lg:hover:bg-white/5'} ${
                syncEmail
                  ? 'border-emerald-500/30 bg-emerald-500/5 text-emerald-400'
                  : 'border-white/10 bg-[#1a1a2e]/50 text-[#e0e0e0]/70 hover:border-[#d4af37]/40 hover:text-white'
              }`}
            >
              <div className={`w-1.5 h-1.5 rounded-full ${syncEmail ? 'bg-emerald-500 animate-pulse' : 'bg-slate-600'}`} />
              {classic ? (
                <>
                  <Cloud className="w-3.5 h-3.5 sm:hidden" aria-hidden />
                  <span className="hidden sm:inline">{syncEmail ? 'SYNC ACTIVE' : 'SYNC'}</span>
                </>
              ) : (
                <span>{syncEmail ? 'Sync on' : 'Not synced'}</span>
              )}
              {!syncEmail && <span className="hidden lg:inline ml-auto font-medium text-[#d4af37]">Turn on sync</span>}
            </button>

            {/* Sync dropdown popover */}
            {isSyncOpen && (
              <div className="absolute top-full mt-2 left-3 right-3 sm:left-auto sm:right-20 sm:w-72 lg:top-auto lg:mt-0 lg:bottom-14 lg:left-[calc(100%+10px)] lg:right-auto bg-[#15152a] border border-[#d4af37]/30 rounded-xl sm:rounded-lg p-4 shadow-2xl z-40 animate-fade-in">
                <h4 className="font-serif text-xs font-bold text-[#d4af37] uppercase mb-1">
                  Optional Cloud Sync
                </h4>
                <p className="font-sans text-[10px] text-slate-400 leading-normal mb-3">
                  Back up and mirror your habits across devices with a Character ID and password. Works fully offline by merging logs.
                </p>

                {syncEmail ? (
                  <div className="space-y-3">
                    <div className="bg-[#1a1a2e] border border-white/5 p-2.5 rounded text-left">
                      <span className="font-mono text-[8px] text-slate-500 uppercase block">Character ID:</span>
                      <span className="font-mono text-xs text-emerald-400 font-bold block overflow-ellipsis overflow-hidden">{syncEmail}</span>
                    </div>
                    <div className="flex gap-2">
                      <button
                        onClick={async () => {
                          const { data: { session } } = await supabase.auth.getSession();
                          if (session?.user) {
                            await handleInitialMerge(session.user.id, idFromUser(session.user));
                          }
                        }}
                        disabled={isSyncing}
                        className="flex-1 bg-emerald-600/20 border border-emerald-500/30 hover:border-emerald-400/50 text-emerald-400 font-mono text-[9px] uppercase tracking-wider py-1.5 rounded cursor-pointer transition-all flex items-center justify-center gap-1"
                      >
                        {isSyncing ? (
                          <RefreshCw className="w-2.5 h-2.5 animate-spin" />
                        ) : null}
                        <span>Sync Now</span>
                      </button>
                      <button
                        onClick={async () => {
                          // Stop this device's push reminders while still signed in to do so.
                          await disablePush();
                          const { error } = await supabase.auth.signOut();
                          if (error) {
                            showToast(`Logout error: ${error.message}`);
                          } else {
                            setSyncEmail(null);
                            setSyncPw('');
                            showToast('Offline mode active. Connection severed.');
                          }
                        }}
                        className="flex-1 bg-[#1a1a2e] border border-white/10 hover:border-rose-500/30 text-rose-400 font-mono text-[9px] uppercase tracking-wider py-1.5 rounded cursor-pointer transition-all"
                      >
                        Sever
                      </button>
                    </div>
                  </div>
                ) : (
                  <form onSubmit={handleCloudSync} className="space-y-3">
                    <div className="flex bg-[#1a1a2e] border border-white/5 rounded p-0.5 gap-0.5">
                      <button
                        type="button"
                        onClick={() => { setSyncMode('signin'); setEmailInput(''); }}
                        className={`flex-1 font-mono text-[9px] uppercase tracking-wider py-1.5 rounded transition-all cursor-pointer ${syncMode === 'signin' ? 'bg-[#d4af37] text-[#050510] font-bold' : 'text-slate-400 hover:text-slate-200'}`}
                      >
                        Sign In
                      </button>
                      <button
                        type="button"
                        onClick={() => { setSyncMode('create'); setEmailInput(userName || ''); }}
                        className={`flex-1 font-mono text-[9px] uppercase tracking-wider py-1.5 rounded transition-all cursor-pointer ${syncMode === 'create' ? 'bg-[#d4af37] text-[#050510] font-bold' : 'text-slate-400 hover:text-slate-200'}`}
                      >
                        Create New
                      </button>
                    </div>
                    <input
                      type="text"
                      required
                      autoCapitalize="none"
                      autoCorrect="off"
                      spellCheck={false}
                      placeholder={syncMode === 'create' ? 'Character name' : 'Character ID (e.g. hero#4821)'}
                      value={emailInput}
                      onChange={(e) => setEmailInput(e.target.value)}
                      className={`w-full bg-[#1a1a2e] border border-white/10 focus:border-[#d4af37]/40 rounded py-1.5 px-2.5 text-xs text-slate-200 outline-none font-mono ${syncMode === 'create' ? '' : 'lowercase placeholder:normal-case'}`}
                    />
                    {syncMode === 'create' && (
                      <p className="font-sans text-[9px] text-slate-500 -mt-1">You'll be assigned an ID like <span className="font-mono text-slate-400">name#4821</span>.</p>
                    )}
                    <input
                      type="password"
                      required
                      placeholder={syncMode === 'create' ? 'Password (min 6 chars)' : 'Password'}
                      value={syncPw}
                      onChange={(e) => setSyncPw(e.target.value)}
                      className="w-full bg-[#1a1a2e] border border-white/10 focus:border-[#d4af37]/40 rounded py-1.5 px-2.5 text-xs text-slate-200 outline-none"
                    />
                    <button
                      type="submit"
                      disabled={isSyncing}
                      className="w-full bg-[#d4af37] hover:bg-[#f3e5ab] text-[#050510] font-mono text-[9px] font-bold uppercase py-1.5 rounded cursor-pointer transition-all flex items-center justify-center gap-1.5"
                    >
                      {isSyncing ? (
                        <>
                          <RefreshCw className="w-3 h-3 animate-spin" /> {syncMode === 'create' ? 'Creating...' : 'Signing in...'}
                        </>
                      ) : (
                        syncMode === 'create' ? 'Create & Sync' : 'Sign In'
                      )}
                    </button>
                  </form>
                )}

                {/* Local backup — works with or without cloud sync */}
                <div className="mt-3 pt-3 border-t border-white/5">
                  <span className="font-mono text-[8px] text-slate-500 uppercase tracking-widest block mb-1.5">
                    Local backup
                  </span>
                  <div className="flex gap-2">
                    <button
                      onClick={handleExportData}
                      className="flex-1 bg-[#1a1a2e] border border-white/10 hover:border-[#d4af37]/40 text-slate-300 hover:text-[#d4af37] font-mono text-[9px] uppercase tracking-wider py-1.5 rounded cursor-pointer transition-all flex items-center justify-center gap-1"
                    >
                      <Download className="w-2.5 h-2.5" /> Export
                    </button>
                    <button
                      onClick={() => importInputRef.current?.click()}
                      className="flex-1 bg-[#1a1a2e] border border-white/10 hover:border-[#d4af37]/40 text-slate-300 hover:text-[#d4af37] font-mono text-[9px] uppercase tracking-wider py-1.5 rounded cursor-pointer transition-all flex items-center justify-center gap-1"
                    >
                      <Upload className="w-2.5 h-2.5" /> Import
                    </button>
                  </div>
                  <p className="font-mono text-[8px] text-slate-600 mt-1.5 leading-relaxed">
                    Download a JSON backup, or restore one on a new device. Import replaces this device's data.
                  </p>
                  <input
                    ref={importInputRef}
                    type="file"
                    accept="application/json,.json"
                    className="hidden"
                    onChange={handleImportData}
                  />
                </div>

                {/* Anonymous retention counts — opt-out */}
                <div className="mt-3 pt-3 border-t border-white/5">
                  <label className="flex items-start gap-2 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={metricsEnabled}
                      onChange={(e) => { setMetricsOn(e.target.checked); setMetricsEnabled(e.target.checked); }}
                      className="mt-0.5 accent-[#d4af37]"
                      aria-describedby="metrics-note"
                    />
                    <span className="font-mono text-[8px] text-slate-400 uppercase tracking-widest">Share anonymous usage counts</span>
                  </label>
                  <p id="metrics-note" className="font-mono text-[8px] text-slate-600 mt-1.5 leading-relaxed">
                    Once a day: a random ID made on this device, the date and how many quests you logged. No name, no account, no habit names. It shows whether players come back.
                  </p>
                </div>
              </div>
            )}

            {/* Focus timer while it runs, hidden — a candle chip next to Resist */}
            {hasCreatedCharacter && focusRun && !focusView && <FocusChip run={focusRun} onOpen={() => setFocusView({ kind: 'run' })} />}

            {/* Resist on PC — high in the sidebar, always one click away */}
            {hasCreatedCharacter && <p className="hidden lg:block lg:order-3 px-2 pt-6 pb-2 text-[12px] font-medium text-slate-600">When an urge hits</p>}
            {hasCreatedCharacter && (
              <button
                type="button"
                id="resist-btn"
                onClick={() => setResist({ shadowId: null })}
                className="hidden lg:flex lg:order-3 items-center justify-center gap-2 rounded-[10px] border border-orange-400/55 bg-gradient-to-b from-[#c2551c] to-[#9a3f12] px-3.5 py-2.5 font-sans text-[14px] font-semibold text-orange-50 shadow-[0_6px_18px_-6px_rgba(234,122,47,0.55)] transition-all hover:brightness-110 cursor-pointer shrink-0"
                aria-label="Resist an urge"
              >
                <svg viewBox="0 0 24 24" className="h-4 w-4" aria-hidden="true"><path d="M12 2 L20 6 V12 Q20 18 12 22 Q4 18 4 12 V6Z" fill="#1a0d05" stroke="#fb923c" strokeWidth="1.6" /><path d="M12 7 Q15 11 14 14 Q13 16 12 16 Q10 16 10 14 Q9.5 11 12 7Z" fill="#fb923c" /></svg>
                Resist
                <kbd className="ml-1 rounded-[5px] border border-white/25 px-1.5 font-sans text-[11px] font-medium text-orange-100/80" aria-hidden>R</kbd>
              </button>
            )}

            {/* PC: the rest of the sidebar — room, then who you are */}
            <div className="hidden lg:block lg:order-5 lg:flex-1 lg:min-h-6" aria-hidden />
            {hasCreatedCharacter && (
              <button
                type="button"
                onClick={() => goTab('character')}
                className="hidden lg:flex lg:order-6 items-center gap-2.5 rounded-[10px] border border-white/[0.07] bg-[#12121e] p-2.5 text-left transition-colors hover:border-white/15 cursor-pointer"
                title="Open your character"
              >
                <ClassHero cls={userClass} look={heroLook} tiers={legendTiers} bust backdrop={false} className="h-9 w-9 shrink-0 rounded-full border border-[#d4af37]/40 bg-[#0c0c1b]" />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-[13px] font-semibold text-slate-100">{userName}</span>
                  <span className="block text-[12px] text-slate-500">{CLASSES[userClass].name} · Level {levelProgress.level}</span>
                  <span className="mt-1.5 block h-1 overflow-hidden rounded bg-white/[0.07]"><span className="block h-full rounded bg-[#d4af37]" style={{ width: `${Math.min(100, (levelProgress.currentXp / levelProgress.nextLevelCost) * 100)}%` }} /></span>
                </span>
              </button>
            )}


            {classic && (
              <>
            {/* Current Date Display */}
            <div
              className="flex items-center gap-1.5 px-2 sm:px-3 py-1.5 border border-white/5 bg-[#1a1a2e] rounded-md font-mono text-[10px] text-[#e0e0e0] cursor-default select-none uppercase tracking-wider shrink-0 lg:hidden"
              title={formatDateLabel(currentMockDate)}
            >
              <Calendar className="w-3.5 h-3.5 text-[#d4af37] shrink-0" />
              <span className="hidden sm:inline lg:hidden xl:inline">{formatDateLabel(currentMockDate)}</span>
              <span className="sm:hidden lg:inline xl:hidden whitespace-nowrap">{formatShortDate(currentMockDate)}</span>
            </div>

            {/* ⋯ More — phones only: install, reminders, theme, diagnostics */}
            <button
              onClick={() => { setIsMoreOpen((o) => !o); setIsSyncOpen(false); }}
              className={`sm:hidden p-1.5 rounded-full border bg-[#1a1a2e]/50 transition-all cursor-pointer ${
                isMoreOpen ? 'border-[#d4af37]/50 text-[#d4af37]' : 'border-white/10 text-[#e0e0e0]/70'
              }`}
              title="More"
              data-tour="reminders"
              aria-label="More options"
              aria-expanded={isMoreOpen}
            >
              <MoreHorizontal className="w-4 h-4" />
            </button>
            {isMoreOpen && (
              <>
                <div className="sm:hidden fixed inset-0 z-30" onClick={() => setIsMoreOpen(false)} aria-hidden />
                <div className="sm:hidden absolute top-full mt-2 right-3 w-56 bg-[#15152a] border border-[#d4af37]/30 rounded-xl shadow-2xl z-40 overflow-hidden animate-fade-in" role="menu">
                  {[
                    { icon: Download, label: 'Install app', onClick: handleInstallApp },
                    { icon: Bell, label: reminders.enabled ? 'Reminders · on' : 'Reminders', onClick: () => setIsRemindersOpen(true), active: reminders.enabled },
                    { icon: theme === 'dark' ? Sun : Moon, label: theme === 'dark' ? 'Light theme' : 'Dark theme', onClick: () => setTheme(theme === 'dark' ? 'light' : 'dark') },
                    { icon: feel.sound ? Volume2 : VolumeX, label: feel.sound ? 'Sound · on' : 'Sound · off', onClick: () => updateFeel({ sound: !feel.sound }), active: feel.sound },
                    { icon: Leaf, label: feel.calm ? 'Calm mode · on' : 'Calm mode · off', onClick: () => updateFeel({ calm: !feel.calm }), active: feel.calm },
                    { icon: Compass, label: 'App tour', onClick: startTour },
                    { icon: FlaskConical, label: 'Diagnostics', onClick: () => setIsDiagOpen(true) },
                    { icon: Palette, label: 'New design', onClick: () => switchLook('new') },
                  ].map(({ icon: Icon, label, onClick, active }) => (
                    <button
                      key={label}
                      role="menuitem"
                      onClick={() => { setIsMoreOpen(false); onClick(); }}
                      className="w-full flex items-center gap-3 px-4 py-3 text-left font-sans text-sm text-slate-200 hover:bg-white/5 active:bg-white/10 border-b border-white/5 last:border-b-0 cursor-pointer"
                    >
                      <Icon className={`w-4 h-4 ${active ? 'text-[#d4af37]' : 'text-slate-400'}`} />
                      {label}
                    </button>
                  ))}
                </div>
              </>
            )}
              </>
            )}
          </div>
        </div>
      </header>

      {/* CORE LAYOUT */}
      <main className="max-w-7xl 2xl:max-w-[1500px] mx-auto px-3 sm:px-4 mt-4 sm:mt-6 lg:mt-8 lg:px-10">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          {/* Page header: what this tab is about, at a glance (phone and PC) */}
          {hasCreatedCharacter && !classic && (
            // Kept mounted on Character (hidden) so the app tour can count its step.
            <div className={mainTab === 'character' ? 'hidden' : 'contents'}>
            <div data-testid="page-head" className="order-first lg:col-span-12">
              <div className="flex items-end gap-3 lg:gap-6">
                <div className="min-w-0">
                  <p className="text-[13px] font-medium text-slate-500">{mainTab === 'quests' ? formatDateLabel(currentMockDate) : 'Growth'}</p>
                  <h1 className="mt-0.5 font-serif text-[24px] lg:text-[30px] font-semibold leading-tight tracking-[-0.01em] text-slate-50">
                    {mainTab === 'quests' ? `${greeting}, ${userName}` : 'Less of what pulls you down'}
                  </h1>
                  <p className="mt-1 text-[14px] text-slate-400">
                    {mainTab === 'quests'
                      ? daytimeDailies.length === 0
                        ? 'No daily quests yet. Add one to get going.'
                        : countDaytimeClearedToday >= daytimeDailies.length
                          ? daytimeDailies.length === 1 ? 'Your daily quest is done today.' : `All ${daytimeDailies.length} daily quests done today.`
                          : `${countDaytimeClearedToday} of ${daytimeDailies.length} daily quests done today.`
                      : isDesktop
                        ? 'Name what you want less of, see what it gives you, and pick a swap. Then press Resist when it strikes.'
                        : 'Name it, see what it gives you, pick a swap. Then press Resist when it strikes.'}
                  </p>
                </div>
                {mainTab === 'quests' && (
                  <button
                    type="button"
                    onClick={() => setIsAddQuestOpen(true)}
                    aria-label="New quest"
                    className="ml-auto inline-flex h-10 w-10 shrink-0 items-center justify-center gap-2 rounded-[12px] bg-gradient-to-b from-[#e2bf4a] to-[#b8921f] text-[13px] font-semibold text-[#1a1405] shadow-[inset_0_1px_0_rgba(255,255,255,0.25)] transition hover:brightness-110 cursor-pointer lg:h-auto lg:w-auto lg:rounded-[9px] lg:px-4 lg:py-2"
                  >
                    <Plus className="h-5 w-5 lg:h-4 lg:w-4" /><span className="hidden lg:inline">New quest</span>
                    <kbd className="hidden lg:inline rounded-[5px] border border-black/20 px-1.5 text-[11px] font-medium text-[#1a1405]/70" aria-hidden>N</kbd>
                  </button>
                )}
              </div>
              <div data-tour="stats" className={`mt-4 grid grid-cols-3 gap-2 lg:mt-5 lg:gap-3 ${mainTab === 'quests' ? 'lg:grid-cols-4' : ''}`}>
                {(mainTab === 'quests'
                  ? [
                      { label: 'Day streak', value: String(appWideStreak), note: shields.bank > 0 ? `${shields.bank} shield${shields.bank > 1 ? 's' : ''} ready` : '', phoneNote: shields.bank > 0 ? `${shields.bank} shield${shields.bank > 1 ? 's' : ''}` : '' },
                      glanceDuel,
                      glancePacts,
                      { label: 'Focus today', value: formatMinutes(focusToday), note: focusToday > 0 ? '' : 'Start one from any quest', pcOnly: true },
                    ]
                  : [
                      { label: 'Willpower', value: String(countWillpower(triggerEvents)), note: '' },
                      { label: 'Urges resisted today', phoneLabel: 'Today', value: String(cuesResistedToday), note: '' },
                      { label: 'Resist streak', phoneLabel: 'Streak', value: `${resistStreak} ${resistStreak === 1 ? 'day' : 'days'}`, note: '' },
                    ]
                ).map((k: GlanceTile) => {
                  const body = (
                    <>
                      <p className={`truncate text-[12px] lg:text-[12.5px] font-medium ${k.warn ? 'text-orange-200' : 'text-slate-400'}`}>{isDesktop ? k.label : k.phoneLabel ?? k.label}</p>
                      <p className="mt-0.5 lg:mt-1 whitespace-nowrap text-[19px] lg:text-[24px] font-semibold leading-tight tabular-nums tracking-[-0.01em] text-slate-50">{isDesktop ? k.value : k.phoneValue ?? k.value}</p>
                      <p className={`mt-0.5 min-h-[16px] lg:min-h-[18px] truncate text-[11.5px] lg:text-[12px] font-medium ${k.warn ? 'text-orange-300' : k.good ? 'text-emerald-300' : 'text-slate-500'}`}>{isDesktop ? k.note : k.phoneNote ?? k.note}</p>
                    </>
                  );
                  const cls = `min-w-0 rounded-xl border px-3 py-2.5 lg:px-4 lg:py-3.5 ${k.warn ? 'border-orange-400/40 bg-[#1a120b]' : 'border-white/[0.07] bg-[#12121e]'} ${k.pcOnly ? 'hidden lg:block' : ''}`;
                  return k.onClick ? (
                    <button key={k.label} type="button" onClick={k.onClick} data-testid={k.testId} title={k.title}
                      className={`${cls} text-left transition hover:border-white/15 cursor-pointer`}>{body}</button>
                  ) : (
                    <div key={k.label} className={cls}>{body}</div>
                  );
                })}
              </div>
            </div>
            </div>
          )}

          {/* Character banner: the hero, who you are, and your ranks (phone and PC) */}
          {hasCreatedCharacter && !classic && (
            <div className={mainTab === 'character' ? 'contents' : 'hidden'}>
            <div data-testid="hero-banner" className="order-first lg:col-span-12 relative grid grid-cols-[108px_minmax(0,1fr)] lg:grid-cols-[150px_minmax(0,1fr)] xl:grid-cols-[200px_minmax(0,1fr)_minmax(300px,380px)] items-center gap-x-3 gap-y-4 lg:gap-x-8 lg:gap-y-5 overflow-hidden rounded-[18px] lg:rounded-2xl border border-[#d4af37]/20 py-3.5 pl-2 pr-4 lg:px-7 lg:py-5 bg-[radial-gradient(260px_220px_at_18%_30%,rgba(59,110,220,0.18),transparent_70%)] lg:bg-[radial-gradient(600px_260px_at_12%_40%,rgba(59,110,220,0.16),transparent_70%),radial-gradient(500px_200px_at_90%_0%,rgba(212,175,55,0.07),transparent_70%)] bg-[#12121e]">
              <ClassHero cls={userClass} look={heroLook} tiers={legendTiers} fire={heroFire} gear={heroGear} aura={heroAura} idle className="lg:row-span-2 xl:row-span-1 mx-auto -my-2 lg:-my-3 w-[108px] lg:w-[140px] xl:w-[170px] aspect-[2/3]" title="Your hero" />
              <div className="min-w-0">
                <p className="flex items-center gap-2 text-[13px] font-semibold text-[#d4af37]">
                  {CLASSES[userClass].name}
                  <button
                    type="button"
                    onClick={() => { setEditName(userName); setEditClass(userClass); setEditLook(heroLook); setIsEditingCharacter(true); }}
                    className="rounded-md p-1 text-slate-500 hover:bg-white/5 hover:text-slate-100 cursor-pointer"
                    title="Edit profile"
                    aria-label="Edit profile"
                  >
                    <Edit2 className="h-3.5 w-3.5" />
                  </button>
                </p>
                <h1 className="truncate font-serif text-[28px] lg:text-[40px] font-semibold leading-[1.05] tracking-[-0.01em] text-slate-50">{userName}</h1>
                <p className="mt-1 text-[13px] lg:text-[14px] text-slate-400">
                  {characterTitle} · {appWideStreak}-day streak · {totalXp.toLocaleString()} XP{isDesktop ? ` · ${totalCleared.toLocaleString()} quests cleared · ${unlockedAchievementsCount} of ${ACHIEVEMENTS.length} achievements` : ''}
                </p>
                <div className="mt-3 lg:mt-5 max-w-[440px]">
                  <div className="mb-1.5 flex justify-between text-[13px]">
                    <span className="font-semibold text-slate-100">Level {levelProgress.level}</span>
                    <span className="tabular-nums text-slate-500">{levelProgress.currentXp} / {levelProgress.nextLevelCost} XP</span>
                  </div>
                  <div className="h-[7px] overflow-hidden rounded bg-white/[0.07]">
                    <div className="h-full rounded bg-gradient-to-r from-[#b8921f] to-[#f0d77a]" style={{ width: `${Math.min(100, (levelProgress.currentXp / levelProgress.nextLevelCost) * 100)}%` }} />
                  </div>
                </div>
              </div>
              <div className="col-span-2 ml-2 border-t border-white/[0.07] pt-3.5 lg:col-span-1 lg:ml-0 lg:border-0 lg:pt-0 lg:col-start-2 xl:col-start-auto grid max-w-[440px] xl:max-w-none gap-3 lg:gap-2.5">
                {(Object.keys(STATS) as StatType[]).map((st) => (
                  <div key={st} className="grid grid-cols-[60px_minmax(0,1fr)_56px] lg:grid-cols-[64px_minmax(0,1fr)_56px] items-center gap-3 text-[13.5px] lg:text-[13px]" title={`${statXps[st]} XP total · ${STATS[st].covers}`}>
                    <span className="text-slate-400">{STATS[st].name}</span>
                    <div className="h-[5px] overflow-hidden rounded bg-white/[0.07]"><div className="h-full rounded" style={{ width: `${getStatRankProgress(st).percentage}%`, backgroundColor: STATS[st].color }} /></div>
                    <span className={`text-right font-semibold tabular-nums ${statRanks[st] > 0 ? 'text-slate-100' : 'text-slate-600'}`}>Rank {statRanks[st]}</span>
                  </div>
                ))}
              </div>
            </div>
            </div>
          )}
          
          {/* =========================================================
              LEFT COLUMN (CHARACTER, LEDGER, ACHIEVEMENTS)
              order-2 on phones so it drops below the quest board.
              ========================================================= */}
          <div
            ref={sideRef}
            style={isDesktop && mainTab !== 'growth' ? { top: sideTop } : undefined}
            className={`contents ${mainTab === 'quests' ? 'lg:order-2' : 'lg:order-1'} ${mainTab === 'growth' ? 'lg:grid lg:grid-cols-2 lg:gap-6 lg:items-start lg:col-span-12' : 'lg:block lg:space-y-6 lg:col-span-4 lg:sticky lg:self-start'}`}
          >

            {/* CHARACTER CARD — classic phone design */}
            <div id="character-panel" className={`order-1 lg:order-none lg:hidden ${classic ? '' : 'hidden'} bg-[#15152a] border border-[#d4af37]/20 rounded-xl p-4 sm:p-5 shadow-[0_0_15px_rgba(212,175,55,0.05)] relative overflow-hidden ${show('character')}`}>
              <div className="flex justify-between items-center mb-4">
                <span className="font-mono text-[10px] text-slate-500 uppercase tracking-widest">
                  CHARACTER
                </span>
                
                <div className="flex items-center gap-1">
                  <ClassHero cls={userClass} look={heroLook} tiers={legendTiers} bust backdrop={false} className="w-6 h-6 rounded-full bg-[#0c0c1b] border border-[#d4af37]/40" />
                  <span className="font-mono text-[10px] text-[#d4af37] font-semibold uppercase tracking-wider">
                    {CLASSES[userClass].name}
                  </span>
                  {!isEditingCharacter && (
                    <button
                      onClick={() => {
                        setEditName(userName);
                        setEditClass(userClass);
                        setEditLook(heroLook);
                        setIsEditingCharacter(true);
                      }}
                      className="p-1 text-slate-500 hover:text-[#d4af37] transition-colors cursor-pointer"
                      title="Edit Profile"
                    >
                      <Edit2 className="w-3.5 h-3.5" />
                    </button>
                  )}
                </div>
              </div>

              {/* Character display mode */}
              <>
                {/* The dynamic engraved Sigil SVG */}
                <Sigil userClass={userClass} statXps={statXps} level={levelProgress.level} />

                <div className="text-center mt-3 mb-5">
                  <h2 className="font-serif text-2xl font-bold text-[#d4af37] uppercase tracking-wide">
                    {userName}
                  </h2>
                  <span className="font-mono text-[10px] text-[#d4af37]/80 uppercase tracking-widest block mt-0.5 font-bold">
                    {characterTitle}
                  </span>
                </div>

                {/* Level Progress Bar */}
                <div className="space-y-1.5 pt-2 border-t border-white/5">
                  <div className="flex justify-between items-center font-mono text-[10px]">
                    <span className="text-slate-300 font-bold">Level {levelProgress.level}</span>
                    <span className="text-slate-500">
                      <span className="text-[#d4af37] font-semibold">{levelProgress.currentXp}</span> / {levelProgress.nextLevelCost} XP
                    </span>
                  </div>
                  <div className="w-full bg-[#1a1a2e] h-2 rounded overflow-hidden border border-white/5 shadow-inner">
                    <motion.div
                      className="h-full bg-gradient-to-r from-[#aa7c11] to-[#d4af37] rounded-r-sm shadow-[0_0_8px_rgba(212,175,55,0.8)]"
                      initial={{ width: 0 }}
                      animate={{ width: `${Math.min(100, (levelProgress.currentXp / levelProgress.nextLevelCost) * 100)}%` }}
                      transition={{ type: "spring", bounce: 0.25, duration: 0.8 }}
                    />
                  </div>
                </div>

                {/* Stat-specific ranks progress section */}
                <div className="space-y-3 pt-5 mt-5 border-t border-white/5">
                  {(Object.keys(STATS) as StatType[]).map((s) => {
                    const config = STATS[s];
                    const rank = statRanks[s];
                    const rankProgress = getStatRankProgress(s);
                    return (
                      <div key={s} className="space-y-1">
                        <div className="flex justify-between items-center text-[10px] font-mono">
                          <span className="text-slate-400 capitalize font-medium">{config.name}</span>
                          <span className={`${config.textClass} font-bold`}>Rank {rank}</span>
                        </div>
                        {/* Mini Stat Rank Progress Bar */}
                        <div className="w-full bg-[#1a1a2e] h-1.5 rounded overflow-hidden border border-white/5 relative">
                          <motion.div
                            className="h-full rounded-r-sm"
                            initial={{ width: 0 }}
                            animate={{ width: `${rankProgress.percentage}%` }}
                            transition={{ type: "spring", bounce: 0.2, duration: 0.8 }}
                            style={{
                              backgroundColor: config.color,
                            }}
                          />
                        </div>
                        {/* Progress text on hover / detail */}
                        <div className="flex justify-between text-[8px] font-mono text-slate-600 uppercase tracking-wider">
                          <span>{config.covers}</span>
                          <span>{statXps[s]} XP total</span>
                        </div>
                      </div>
                    );
                  })}
                </div>
              </>
            </div>

            {/* LEDGER CARD — classic phone design */}
            <div id="ledger-stats-panel" className={`order-4 lg:order-none lg:hidden ${classic ? '' : 'hidden'} bg-[#15152a] border border-[#d4af37]/20 rounded-xl p-4 sm:p-5 shadow-[0_0_15px_rgba(212,175,55,0.05)] ${show('quests')}`}>
              <h3 className="font-mono text-[10px] text-slate-500 uppercase tracking-widest mb-4">
                LEDGER
              </h3>
              
              <div className="grid grid-cols-3 gap-2.5 text-center">
                
                {/* Total XP */}
                <div className="bg-[#1a1a2e] border border-white/5 rounded-md p-3 relative group">
                  <div className="flex items-center justify-center gap-1">
                    <span className="font-mono text-[22px] font-bold text-[#d4af37] block">
                      {totalXp}
                    </span>
                    {xpTrend !== 0 && (
                      <span className={`text-[10px] font-bold flex items-center ${xpTrend > 0 ? 'text-emerald-400' : 'text-rose-400'}`} title={`XP gain this week vs last week (${xpTrend > 0 ? '+' : ''}${xpTrend})`}>
                        {xpTrend > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[8px] text-slate-500 uppercase tracking-wider block mt-0.5">
                    TOTAL XP
                  </span>
                </div>

                {/* Cleared Count */}
                <div className="bg-[#1a1a2e] border border-white/5 rounded-md p-3">
                  <span className="font-mono text-[22px] font-bold text-slate-200 block">
                    {totalCleared}
                  </span>
                  <span className="font-mono text-[8px] text-slate-500 uppercase tracking-wider block mt-0.5">
                    CLEARED
                  </span>
                </div>

                {/* Day Streak */}
                <div className="bg-[#1a1a2e] border border-white/5 rounded-md p-3 relative group">
                  <div className="flex items-center justify-center gap-1">
                    <span className="font-mono text-[22px] font-bold text-[#d4af37] block">
                      {appWideStreak}
                    </span>
                    <Flame className={`w-4 h-4 text-[#d4af37] ${appWideStreak > 0 ? 'animate-pulse' : 'opacity-30'}`} />
                    {shields.bank > 0 && (
                      <span
                        className="inline-flex items-center gap-0.5 font-mono text-[10px] font-bold text-sky-300"
                        title={`${shields.bank} streak shield${shields.bank > 1 ? 's' : ''} ready — a missed day uses one automatically`}
                        aria-label={`${shields.bank} streak shield${shields.bank > 1 ? 's' : ''} ready`}
                      >
                        <Shield className="w-3 h-3" />
                        {shields.bank}
                      </span>
                    )}
                    {streakTrend !== 0 && (
                      <span className={`text-[10px] font-bold flex items-center ${streakTrend > 0 ? 'text-emerald-400' : 'text-rose-400'}`} title={`Streak compared to 7 days ago (${streakTrend > 0 ? '+' : ''}${streakTrend})`}>
                        {streakTrend > 0 ? <TrendingUp className="w-3 h-3" /> : <TrendingDown className="w-3 h-3" />}
                      </span>
                    )}
                  </div>
                  <span className="font-mono text-[8px] text-slate-500 uppercase tracking-wider block mt-0.5">
                    DAY STREAK
                  </span>
                </div>

              </div>

              {/* Focus today — only once a block has been counted today */}
              {focusToday > 0 && (
                <div data-testid="focus-today" className="mt-2.5 flex items-center justify-between bg-[#1a1a2e] border border-[#d4af37]/15 rounded-md px-3 py-2">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <svg viewBox="0 0 12 14" className="h-4 w-3.5 shrink-0" aria-hidden="true"><path d="M6 0 C8 3 8 5 6 6 C4 5 4 3 6 0Z" fill="#f59e0b" /><rect x="3.5" y="7" width="5" height="7" rx="1" fill="#f3e5ab" /></svg>
                    <span className="font-mono text-[16px] font-bold text-[#f3e5ab] tabular-nums">{formatMinutes(focusToday)}</span>
                    <span className="font-mono text-[8px] text-slate-500 uppercase tracking-wider">focus today</span>
                  </span>
                </div>
              )}

              {/* Cues resisted — only when the debuff module is in use */}
              {debuffs.length > 0 && (
                <div className="mt-2.5 flex items-center justify-between bg-[#1a1a2e] border border-emerald-500/15 rounded-md px-3 py-2">
                  <span className="flex items-center gap-1.5 min-w-0">
                    <ShieldCheck className="w-4 h-4 text-emerald-400 shrink-0" />
                    <span className="font-mono text-[16px] font-bold text-emerald-400 tabular-nums">{cuesResistedToday}</span>
                    <span className="font-mono text-[8px] text-slate-500 uppercase tracking-wider">cues resisted today</span>
                  </span>
                  {resistStreak > 0 && (
                    <span className="flex items-center gap-1 font-mono text-[10px] text-[#d4af37] shrink-0" title={`${resistStreak}-day resist streak`}>
                      <Flame className="w-3.5 h-3.5" /> {resistStreak}d
                    </span>
                  )}
                </div>
              )}
            </div>

            {/* PC: the day's tools sit beside the quest list */}
            {isDesktop && mainTab === 'quests' && (
              <div data-testid="quest-side-tools" className="[&>*:last-child]:mb-0">{questTools}</div>
            )}

            {/* ACHIEVEMENTS CARD */}
            <div id="achievements-panel" className={`order-5 lg:order-none bg-[#15152a] border border-[#d4af37]/20 rounded-xl p-4 sm:p-5 shadow-[0_0_15px_rgba(212,175,55,0.05)] relative ${show('character')}`}>
              <div className="flex justify-between items-center mb-4">
                <span className="font-mono text-[10px] text-slate-500 uppercase tracking-widest">
                  ACHIEVEMENTS
                </span>
                <span className="font-mono text-[10px] text-[#d4af37] font-bold uppercase">
                  {unlockedAchievementsCount} / {ACHIEVEMENTS.length}
                </span>
              </div>
              <div className="h-1 bg-[#1a1a2e] rounded-full overflow-hidden mb-4 -mt-2">
                <div
                  className="h-full bg-gradient-to-r from-[#aa7c11] to-[#d4af37] rounded-full transition-all"
                  style={{ width: `${Math.round((unlockedAchievementsCount / ACHIEVEMENTS.length) * 100)}%` }}
                />
              </div>

              {/* Classic phones: a list (locked ones folded away) */}
              {classic && (
              <div className="space-y-2.5">
                {achievementStates.map(({ ach, isUnlocked }) => {

                  return (
                    <div
                      key={ach.id}
                      className={`relative items-center gap-3 p-2 rounded border group ${
                        isUnlocked ? 'flex bg-[#1a1a2e]/60 border-white/5' : `${showLockedAch ? 'flex' : 'hidden'} bg-[#0c0c1b]/40 border-white/[0.03]`
                      }`}
                    >
                      {/* Roman Numeral / Custom Icon Circle */}
                      <div
                        className={`w-7 h-7 rounded-full border flex items-center justify-center font-mono text-[9px] font-bold shadow-md transition-all ${
                          isUnlocked
                            ? 'border-[#d4af37]/50 bg-[#d4af37]/10 text-[#d4af37]'
                            : 'border-white/5 bg-[#050510]/50 text-slate-600'
                        }`}
                      >
                        {isUnlocked ? ach.numIcon || 'I' : <Lock className="w-3 h-3" aria-label="Locked" />}
                      </div>

                      {/* Title & Criteria */}
                      <div className="flex-1 text-left">
                        <h4
                          className={`font-sans text-[11px] font-semibold transition-colors duration-200 ${
                            isUnlocked ? 'text-slate-200' : 'text-slate-500'
                          }`}
                        >
                          {ach.title}
                        </h4>
                        <p className={`font-sans text-[9px] leading-normal ${isUnlocked ? 'text-slate-500' : 'text-slate-600'}`}>
                          {ach.description}
                        </p>
                      </div>

                      {/* Unlocked lock/checkmark marker */}
                      {isUnlocked && (
                        <div className="w-2 h-2 rounded-full bg-[#d4af37] shadow-[0_0_8px_rgba(212,175,55,0.8)]" />
                      )}
                    </div>
                  );
                })}
              </div>
              )}

              {/* A badge grid; point at, tap or click a badge for its name and goal */}
              {!classic && (() => {
                const focus = achievementStates.find((a) => a.ach.id === achFocus);
                return (
                  <div data-testid="achievement-badges">
                    <div className="grid grid-cols-5 gap-2.5" onMouseLeave={() => setAchFocus(null)}>
                      {achievementStates.map(({ ach, isUnlocked }) => (
                        <button
                          key={ach.id}
                          type="button"
                          onMouseEnter={() => setAchFocus(ach.id)}
                          onFocus={() => setAchFocus(ach.id)}
                          onClick={() => setAchFocus(ach.id)}
                          aria-label={`${ach.title}${isUnlocked ? '' : ' (locked)'}: ${ach.description}`}
                          title={`${ach.title} — ${ach.description}`}
                          className={`aspect-square w-full max-w-14 justify-self-center rounded-full border flex items-center justify-center font-mono text-[10px] font-bold transition-all cursor-pointer ${
                            isUnlocked
                              ? 'border-[#d4af37]/55 bg-[radial-gradient(circle,rgba(212,175,55,0.18),rgba(212,175,55,0.04)_70%)] text-[#d4af37] shadow-[0_0_10px_rgba(212,175,55,0.12)] hover:shadow-[0_0_14px_rgba(212,175,55,0.35)]'
                              : 'border-white/[0.07] bg-[#0c0c1b]/50 text-slate-600 hover:border-white/20 hover:text-slate-400'
                          } ${achFocus === ach.id ? 'ring-2 ring-[#d4af37]/60 ring-offset-2 ring-offset-[#15152a]' : ''}`}
                        >
                          {isUnlocked ? ach.numIcon || 'I' : <Lock className="w-3.5 h-3.5" aria-hidden />}
                        </button>
                      ))}
                    </div>
                    <div className="mt-4 min-h-[3.25rem] rounded-lg border border-white/5 bg-[#1a1a2e]/60 px-3 py-2.5" aria-live="polite">
                      {focus ? (
                        <>
                          <p className={`font-sans text-xs font-semibold ${focus.isUnlocked ? 'text-slate-100' : 'text-slate-400'}`}>
                            {focus.ach.title}
                            <span className={`ml-2 font-mono text-[9px] uppercase tracking-wider ${focus.isUnlocked ? 'text-[#d4af37]' : 'text-slate-500'}`}>{focus.isUnlocked ? 'Earned' : 'Locked'}</span>
                          </p>
                          <p className="font-sans text-[11px] leading-snug text-slate-400 mt-0.5">{focus.ach.description}</p>
                        </>
                      ) : (
                        <p className="font-sans text-[11px] leading-snug text-slate-500 pt-1.5">{isDesktop ? 'Point at a badge to see its name and goal.' : 'Tap a badge to see its name and goal.'}</p>
                      )}
                    </div>
                  </div>
                );
              })()}
              {classic && unlockedAchievementsCount < ACHIEVEMENTS.length && (
                <button
                  type="button"
                  onClick={() => setShowLockedAch((v) => !v)}
                  className="mt-3 w-full border border-white/5 hover:border-[#d4af37]/30 rounded-lg py-2.5 font-mono text-[9px] uppercase tracking-wider text-slate-400 hover:text-[#d4af37] transition-colors cursor-pointer"
                >
                  {showLockedAch ? 'Hide locked' : `Show ${ACHIEVEMENTS.length - unlockedAchievementsCount} locked`}
                </button>
              )}
            </div>

            {/* DEBUFFS PANEL — addiction interruption */}
            <div className={`order-6 lg:order-none ${mainTab === 'growth' ? 'lg:contents' : ''} ${show('growth')}`}>
              {/* PC: shadows across the top, Debuffs and Traits side by side below */}
              <div className="lg:col-span-2 lg:[&>section]:mb-0">
                <ShadowLairs debuffs={debuffs} triggers={triggerEvents} today={currentMockDate} onFight={(id) => setResist({ shadowId: id })} onPlan={handlePlan} onScene={(id, scene) => handleUpdateDebuff(id, { scene })} />
              </div>
              <DebuffPanel
                debuffs={debuffs}
                triggerEvents={triggerEvents}
                currentDate={currentMockDate}
                localOnly={debuffLocalOnly}
                onToggleLocalOnly={() => setDebuffLocalOnly((v) => !v)}
                onAddDebuff={handleAddDebuff}
                onUpdateDebuff={handleUpdateDebuff}
                onDeleteDebuff={handleDeleteDebuff}
                onAddTrigger={handleAddTrigger}
                grantXp={grantDebuffXp}
                showToast={showToast}
              />
            </div>

            {/* TRAITS PANEL — the slow reshaping of personality */}
            <div className={`order-7 lg:order-none ${show('growth')}`}>
              <TraitPanel
                traitGoals={traitGoals}
                quests={quests}
                currentDate={currentMockDate}
                onAddGoal={handleAddTraitGoal}
                onUpdateGoal={handleUpdateTraitGoal}
                onDeleteGoal={handleDeleteTraitGoal}
                onAddCheckin={handleAddTraitCheckin}
                onAddQuest={handleAddQuest}
                showToast={showToast}
              />
            </div>

          </div>

          {/* =========================================================
              RIGHT COLUMN (QUEST LOG, BALANCE, CHRONICLE)
              order-1 on phones so the quest board leads the page.
              ========================================================= */}
          <div className={`${mainTab === 'growth' ? 'hidden' : 'contents lg:block'} ${mainTab === 'quests' ? 'lg:order-1' : 'lg:order-2'} lg:col-span-8 lg:space-y-6`}>

            {/* QUEST LOG CARD */}
            <div id="quest-log-card" className={`${dayPhase === 'day' ? 'order-3' : 'order-first'} lg:order-none bg-[#15152a] border border-[#d4af37]/20 rounded-xl p-4 sm:p-6 shadow-[0_0_15px_rgba(212,175,55,0.05)] relative ${classic ? '' : 'max-lg:!border-0 max-lg:!bg-transparent max-lg:!p-0 max-lg:!shadow-none'} ${show('quests')}`}>
              <div className={`flex flex-col gap-3 sm:flex-row sm:justify-between sm:items-center mb-5 sm:mb-6 border-b border-white/5 pb-3 ${classic ? '' : 'max-lg:!mb-3 max-lg:!border-0 max-lg:!pb-0'}`}>
                <div className={classic ? 'min-w-0' : 'hidden lg:block min-w-0'}>
                  <h2 className="font-serif text-base sm:text-lg font-bold text-[#d4af37] uppercase tracking-widest whitespace-nowrap lg:normal-case lg:tracking-normal lg:font-semibold lg:text-slate-100">
                    <span className="lg:hidden">{questViewMode === 'list' ? 'QUEST LOG' : questViewMode === 'paths' ? 'MY PATHS' : 'TASK SKILL TREE'}</span>
                    <span className="hidden lg:inline">{questViewMode === 'list' ? 'Quest log' : questViewMode === 'paths' ? 'My paths' : 'Skill tree'}</span>
                  </h2>
                  <p className="font-mono text-[9px] text-slate-500 uppercase mt-0.5 lg:hidden">
                    {questViewMode === 'list' ? 'Your Current Habits and Milestones' : questViewMode === 'paths' ? 'Skill Trees Forged by Your Hand' : 'Path of Progression'}
                  </p>
                </div>
                <div className="flex items-center gap-2 sm:gap-3 flex-wrap sm:justify-end">
                  {(buildingCount > 0 || automaticCount > 0) && (
                    <div
                      className={`font-mono text-[10px] py-1.5 px-3 rounded border ${
                        buildingCount > 3
                          ? 'bg-amber-500/10 border-amber-500/30 text-amber-400'
                          : 'bg-[#1a1a2e] border-white/5 text-slate-300'
                      }`}
                      title={
                        buildingCount > 3
                          ? 'Run no more than 3 habits at once — a habit only frees a slot once it becomes Automatic (80+).'
                          : 'Habits still forming. Once one is Automatic it stops counting against your 3.'
                      }
                    >
                      Focus <span className="font-bold">{buildingCount}</span>/3
                      {automaticCount > 0 && (
                        <span className="text-emerald-400"> · {automaticCount} automatic</span>
                      )}
                    </div>
                  )}
                  {/* View switch — full-width segmented control on phones */}
                  <div role="tablist" aria-label="Quest view" data-tour="quest-views" className={`order-first sm:order-none w-full sm:w-auto grid grid-cols-3 sm:flex items-center bg-[#1a1a2e] rounded-lg sm:rounded border border-white/5 p-1 ${classic ? '' : 'max-lg:!rounded-[10px] max-lg:!bg-[#12121e] max-lg:!p-[3px]'}`}>
                    <button
                      role="tab"
                      aria-selected={questViewMode === 'tree'}
                      onClick={() => setQuestViewMode('tree')}
                      className={`px-3 py-1.5 sm:py-1 text-[10px] font-mono rounded transition-all cursor-pointer ${classic ? '' : 'max-lg:!rounded-lg max-lg:!py-2 max-lg:!text-[13px] max-lg:font-medium'} ${
                        questViewMode === 'tree' ? 'bg-white/10 text-[#d4af37]' : 'text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      {classic ? 'TREE' : 'Skill tree'}
                    </button>
                    <button
                      role="tab"
                      aria-selected={questViewMode === 'paths'}
                      onClick={() => setQuestViewMode('paths')}
                      className={`px-3 py-1.5 sm:py-1 text-[10px] font-mono rounded transition-all cursor-pointer ${classic ? '' : 'max-lg:!rounded-lg max-lg:!py-2 max-lg:!text-[13px] max-lg:font-medium'} ${
                        questViewMode === 'paths' ? 'bg-white/10 text-[#d4af37]' : 'text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      {classic ? 'PATHS' : 'My paths'}
                    </button>
                    <button
                      role="tab"
                      aria-selected={questViewMode === 'list'}
                      onClick={() => setQuestViewMode('list')}
                      className={`px-3 py-1.5 sm:py-1 text-[10px] font-mono rounded transition-all cursor-pointer ${classic ? '' : 'max-lg:!rounded-lg max-lg:!py-2 max-lg:!text-[13px] max-lg:font-medium'} ${
                        questViewMode === 'list' ? 'bg-white/10 text-[#d4af37]' : 'text-slate-500 hover:text-slate-300'
                      }`}
                    >
                      {classic ? 'LIST' : 'List'}
                    </button>
                  </div>
                  {classic && questViewMode === 'list' && (
                    <div className="font-mono text-[10px] text-slate-300 bg-[#1a1a2e] border border-white/5 py-1.5 px-3 rounded">
                      <span className="text-[#d4af37] font-bold">{countStandingSatisfied}</span> of {activeQuests.length} standing cleared
                    </div>
                  )}
                </div>
              </div>

              {/* The day's tools: in the side column on PC. On phones the
                  first-week card stays on top; Pacts, the rituals and the
                  bounty sit below the list during the day, and on top at
                  dawn and at the campfire, when the ritual is the point. */}
              {classic && questTools}
              {!isDesktop && !classic && journeyEl}
              {!isDesktop && !classic && liveRitual === 'dawn' && dawnEl}
              {!isDesktop && !classic && liveRitual === 'campfire' && campEl}

              {questViewMode === 'tree' ? (
                <TaskSkillTree
                  onAddQuest={handleAddQuest}
                  onLoadSet={handleLoadSet}
                  masteredTitles={masteredTitles}
                  activeTitles={activeTitles}
                />
              ) : questViewMode === 'paths' ? (
                <PathsView
                  paths={customPaths}
                  masteredNodeIds={masteredNodeIds}
                  activeNodeIds={activeNodeIds}
                  onAddQuest={handleAddQuest}
                  onForge={() => { setEditingPath(null); setIsForgeOpen(true); }}
                  onEdit={(p) => { setEditingPath(p); setIsForgeOpen(true); }}
                  onImportPaths={handleImportPaths}
                  userClass={userClass}
                />
              ) : (
                <>
                  {/* CATEGORY FILTER */}
                  <div className={`flex flex-wrap gap-2 mb-6 ${classic ? '' : 'max-lg:!flex-nowrap max-lg:overflow-x-auto max-lg:!mb-4 max-lg:-mx-3 max-lg:px-3 sm:max-lg:-mx-4 sm:max-lg:px-4 hide-scrollbar'}`}>
                    <button
                      onClick={() => setQuestFilter('all')}
                      className={`px-3 py-1 text-[10px] font-mono rounded-full border transition-all cursor-pointer shrink-0 ${classic ? '' : 'max-lg:!px-3.5 max-lg:!py-1.5 max-lg:!text-[13px]'} ${
                        questFilter === 'all' 
                          ? 'bg-slate-800 text-white border-slate-600' 
                          : 'bg-transparent text-slate-500 border-white/5 hover:border-white/20 hover:text-slate-300'
                      }`}
                    >
                      {classic ? 'ALL' : <><span className="lg:hidden">All</span><span className="hidden lg:inline">ALL</span></>}
                    </button>
                    {(Object.keys(STATS) as StatType[]).map((stat) => (
                      <button
                        key={stat}
                        onClick={() => setQuestFilter(stat)}
                        className={`px-3 py-1 text-[10px] font-mono rounded-full border transition-all cursor-pointer shrink-0 ${classic ? '' : 'max-lg:!px-3.5 max-lg:!py-1.5 max-lg:!text-[13px]'} capitalize ${
                          questFilter === stat 
                            ? '' 
                            : 'bg-transparent text-slate-500 border-white/5 hover:border-white/20 hover:text-slate-300'
                        }`}
                        style={questFilter === stat ? { 
                          backgroundColor: `${STATS[stat].color}20`,
                          color: STATS[stat].color,
                          borderColor: `${STATS[stat].color}50`
                        } : {}}
                      >
                        {STATS[stat].name}
                      </button>
                    ))}
                  </div>

              {/* DAILY QUESTS CONTAINER — dimmed at the Campfire so the day's
                  unfinished quests recede while you wind down. */}
              <div className={`${classic ? 'space-y-4 mb-8' : 'space-y-2 lg:space-y-4 mb-6 lg:mb-8'} transition-opacity duration-500 ${dayPhase === 'campfire' ? 'opacity-50' : ''}`}>
                <div className={classic ? 'flex justify-between items-center border-b border-white/5 pb-1.5' : 'flex justify-between items-baseline lg:items-center px-0.5 lg:px-0 lg:border-b lg:border-[var(--pc-line)] lg:pb-1.5'}>
                  {classic ? (
                  <h3 className="font-mono text-[10px] text-slate-500 font-bold uppercase tracking-wider">DAILY QUESTS</h3>
                  ) : (
                  <h3 className="font-mono text-[14px] lg:text-[12px] font-semibold text-slate-200 lg:text-[#9391a0] lg:tracking-[0.045em]">Daily</h3>
                  )}
                  <span className={classic ? 'font-mono text-[9px] text-slate-500 uppercase' : 'font-mono font-normal lg:font-semibold text-[12.5px] lg:text-[11.5px] text-slate-500'}>
                    {countDaytimeClearedToday} of {daytimeDailies.length} cleared today
                  </span>
                </div>

                {daytimeDailies.length === 0 ? (
                  <p className="font-mono text-[10px] text-slate-600 py-2">No standing daily quests. Click "+ Add a Quest" to establish one!</p>
                ) : (
                  <div className={classic ? 'space-y-3' : 'overflow-hidden rounded-[14px] border border-white/[0.07] divide-y divide-white/[0.07] lg:overflow-visible lg:rounded-none lg:border-0 lg:divide-white/[0.06]'}>
                    {daytimeDailies.map((q) => {
                      const completedToday = isLoggedToday(q.id);
                      const streak = getQuestStreak(q);
                      const todayIsMin = ledger.some((e) => e.questId === q.id && e.date === currentMockDate && e.kind === 'minimum');

                      return isDesktop ? renderDeskRow(q, { done: completedToday, streak, todayIsMin }) : classic ? renderClassicDaily(q, completedToday, streak, todayIsMin) : renderPhoneRow(q, { done: completedToday, streak, todayIsMin });
                    })}
                  </div>
                )}
              </div>

              {/* WEEKLY QUESTS CONTAINER */}
              <div className={classic ? 'space-y-4 mb-8' : 'space-y-2 lg:space-y-4 mb-6 lg:mb-8'}>
                <div className={classic ? 'flex justify-between items-center border-b border-white/5 pb-1.5' : 'flex justify-between items-baseline lg:items-center px-0.5 lg:px-0 lg:border-b lg:border-[var(--pc-line)] lg:pb-1.5'}>
                  {classic ? (
                  <h3 className="font-mono text-[10px] text-slate-500 font-bold uppercase tracking-wider">WEEKLY QUESTS</h3>
                  ) : (
                  <h3 className="font-mono text-[14px] lg:text-[12px] font-semibold text-slate-200 lg:text-[#9391a0] lg:tracking-[0.045em]">Weekly</h3>
                  )}
                  <span className={classic ? 'font-mono text-[9px] text-slate-500 uppercase' : 'font-mono font-normal lg:font-semibold text-[12.5px] lg:text-[11.5px] text-slate-500'}>
                    {countWeekliesSatisfiedThisWeek} of {activeWeeklies.length} on target this week
                  </span>
                </div>

                {activeWeeklies.length === 0 ? (
                  <p className="font-mono text-[10px] text-slate-600 py-2">No standing weekly quests. Click "+ Add a Quest" to establish one!</p>
                ) : (
                  <div className={classic ? 'space-y-3' : 'overflow-hidden rounded-[14px] border border-white/[0.07] divide-y divide-white/[0.07] lg:overflow-visible lg:rounded-none lg:border-0 lg:divide-white/[0.06]'}>
                    {activeWeeklies.map((q) => {
                      const loggedToday = isLoggedToday(q.id);
                      const satisfiedThisWeek = isWeeklySatisfied(q);
                      const streak = getQuestStreak(q);
                      const currentWeekCount = getWeeklyCompletionsCount(q.id);
                      const todayIsMin = ledger.some((e) => e.questId === q.id && e.date === currentMockDate && e.kind === 'minimum');

                      return isDesktop ? renderDeskRow(q, {
                        done: loggedToday,
                        streak,
                        todayIsMin,
                        extra: <span className={`tabular-nums font-medium ${satisfiedThisWeek ? 'text-emerald-300' : 'text-slate-400'}`}>{currentWeekCount} of {q.target} this week</span>,
                      }) : classic ? renderClassicWeekly(q, loggedToday, satisfiedThisWeek, streak, currentWeekCount, todayIsMin) : renderPhoneRow(q, {
                        done: loggedToday,
                        streak,
                        todayIsMin,
                        extra: <span className={`tabular-nums font-medium ${satisfiedThisWeek ? 'text-emerald-300' : 'text-slate-400'}`}>{currentWeekCount} of {q.target} this week</span>,
                      });
                    })}
                  </div>
                )}
              </div>

              {/* MILESTONES CONTAINER */}
              <div className={classic ? 'space-y-4 mb-4' : 'space-y-2 lg:space-y-4 mb-4'}>
                <div className={classic ? 'flex justify-between items-center border-b border-white/5 pb-1.5' : 'flex justify-between items-baseline lg:items-center px-0.5 lg:px-0 lg:border-b lg:border-[var(--pc-line)] lg:pb-1.5'}>
                  {classic ? (
                  <h3 className="font-mono text-[10px] text-slate-500 font-bold uppercase tracking-wider">MILESTONES</h3>
                  ) : (
                  <h3 className="font-mono text-[14px] lg:text-[12px] font-semibold text-slate-200 lg:text-[#9391a0] lg:tracking-[0.045em]">Milestones</h3>
                  )}
                  <span className={classic ? 'font-mono text-[9px] text-slate-500 uppercase' : 'font-mono font-normal lg:font-semibold text-[12.5px] lg:text-[11.5px] text-slate-500'}>
                    {countMilestonesCleared} of {activeMilestones.length} cleared
                  </span>
                </div>

                {activeMilestones.length === 0 ? (
                  <p className="font-mono text-[10px] text-slate-600 py-2">No standing milestone quests. Click "+ Add a Quest" to declare a grand task!</p>
                ) : (
                  <div className={classic ? 'space-y-3' : 'overflow-hidden rounded-[14px] border border-white/[0.07] divide-y divide-white/[0.07] lg:overflow-visible lg:rounded-none lg:border-0 lg:divide-white/[0.06]'}>
                    {activeMilestones.map((q) => {
                      const cleared = isMilestoneSatisfied(q.id);

                      return isDesktop ? renderDeskRow(q, { done: cleared }) : classic ? renderClassicMilestone(q, cleared) : renderPhoneRow(q, { done: cleared });
                    })}
                  </div>
                )}
              </div>

              {/* "+ ADD A QUEST" dotted button */}
              <button
                onClick={() => setIsAddQuestOpen(true)}
                className={`w-full border-2 border-dashed border-white/10 hover:border-[#d4af37]/40 text-slate-400 hover:text-[#d4af37] py-3 rounded-lg flex items-center justify-center gap-2 mt-6 cursor-pointer font-mono text-[10px] uppercase tracking-wider transition-all select-none hover:bg-[#d4af37]/5 ${classic ? '' : 'max-lg:!mt-3 max-lg:!rounded-[14px] max-lg:!border max-lg:normal-case max-lg:!tracking-normal max-lg:!text-[14px] max-lg:!font-medium'}`}
              >
                <Plus className="w-4 h-4" />
                <span>{classic ? 'Add a Quest' : 'Add a quest'}</span>
              </button>
              </>
              )}
              {!isDesktop && !classic && (
                <div data-testid="todays-extras" className="mt-7">
                  <h3 className="mb-2 px-0.5 text-[14px] font-semibold text-slate-200">Today's extras</h3>
                  {phoneExtras}
                </div>
              )}
            </div>

            {/* BALANCE CARD (Radar Chart and effort progress bars) */}
            <PhoneFold fold={!isDesktop && !classic} forceOpen={!!tour} className={`order-2 ${show('character')}`} testId="fold-balance" tint="rgba(212,175,55,0.12)" icon={<Scale className="h-[17px] w-[17px] text-[#f0d77a]" />} title="Balance" note="Where your effort goes">
            <div id="balance-panel" className={`order-2 lg:order-none bg-[#15152a] border border-[#d4af37]/20 rounded-xl p-4 sm:p-6 shadow-[0_0_15px_rgba(212,175,55,0.05)] ${show('character')}`}>
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 mb-6 border-b border-white/5 pb-3">
                <div>
                  <h3 className="font-serif text-sm tracking-widest text-[#d4af37] uppercase">
                    BALANCE
                  </h3>
                  <p className="font-mono text-[10px] text-slate-400 uppercase mt-0.5">
                    Where your effort goes
                  </p>
                </div>

                {/* Filter Tabs */}
                <div className="flex bg-[#1a1a2e] border border-white/5 rounded p-1 font-mono text-[9px]">
                  {(['7', '30', 'all'] as const).map((t) => {
                    const isActive = timeframe === t;
                    const label = t === '7' ? '7 DAYS' : t === '30' ? '30 DAYS' : 'ALL TIME';
                    return (
                      <button
                        key={t}
                        onClick={() => setTimeframe(t)}
                        className={`px-3 py-1 rounded text-center transition-all cursor-pointer uppercase ${
                          isActive
                            ? 'bg-[#d4af37]/15 text-[#d4af37] font-bold shadow-md'
                            : 'text-slate-500 hover:text-slate-400'
                        }`}
                      >
                        {label}
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Side by side: Radar and Vertical Bars */}
              <div className="grid grid-cols-1 md:grid-cols-12 gap-8 items-center py-2">
                
                {/* Left: Custom SVG Radar Chart */}
                <div className="md:col-span-5 flex justify-center">
                  <RadarChart statEffort={timeframeEffort} />
                </div>

                {/* Right: progress bars for each stat */}
                <div className="md:col-span-7 space-y-4">
                  {(Object.keys(STATS) as StatType[]).map((s) => {
                    const config = STATS[s];
                    const val = timeframeEffort[s];
                    return (
                      <div key={s} className="space-y-1.5 text-left">
                        <div className="flex justify-between items-center text-[10px] font-mono">
                          <span className="text-slate-300 font-medium capitalize">{config.name}</span>
                          <span className="text-slate-400">
                            <span className="text-slate-100 font-bold">{val.xp} XP</span> · <span className={`${config.textClass} font-bold`}>{val.percentage}%</span>
                          </span>
                        </div>
                        {/* Static Horizontal progress bar */}
                        <div className="w-full bg-[#1a1a2e] h-2 rounded overflow-hidden border border-white/5 shadow-inner">
                          <motion.div
                            className="h-full rounded-r-sm"
                            initial={{ width: 0 }}
                            animate={{ width: `${val.percentage}%` }}
                            transition={{ type: "spring", bounce: 0.2, duration: 0.8 }}
                            style={{
                              backgroundColor: config.color,
                            }}
                          />
                        </div>
                      </div>
                    );
                  })}
                </div>

              </div>

              {/* Bottom Caption interpretation reading */}
              <div className="border-t border-white/5 pt-4 mt-6 text-center font-serif text-xs italic text-slate-400 leading-relaxed max-w-xl mx-auto">
                {generateBalanceCaption()}
              </div>
            </div>
            </PhoneFold>

            {/* CHRONICLE PANEL (with the weekly recap above it) */}
            <div className={`order-8 lg:order-none ${show('character')}`}>
              <PhoneFold fold={!isDesktop && !classic} forceOpen={!!tour} className="mb-3" testId="fold-legend" tint="rgba(96,165,250,0.12)" icon={<BookOpen className="h-[17px] w-[17px] text-blue-300" />} title="Legend" note="Your hero's story, chapter by chapter">
                <LegendCard progress={legend} userClass={userClass} heroLook={heroLook} fire={heroFire} gear={heroGear} aura={heroAura} />
              </PhoneFold>
              <PhoneFold fold={!isDesktop && !classic} forceOpen={!!tour} className="mb-6" testId="fold-armory" tint="rgba(255,255,255,0.06)" icon={<Shield className="h-[17px] w-[17px] text-slate-300" />} title="Armory" note="Gear earned by real habits">
              <ArmoryCard state={armory} progress={armoryProgress} ledger={ledger} today={currentMockDate} userClass={userClass} heroLook={heroLook} tiers={legendTiers} fire={heroFire} onEquip={equip} />
              </PhoneFold>
              {/* Wide screens: the smaller cards sit side by side in pairs */}
              <div className="xl:grid xl:grid-cols-2 xl:gap-x-6 xl:items-stretch xl:[&>*]:h-[calc(100%-1.5rem)]">
              {(() => {
                const renownCard = (
                  <RenownCard key="renown" renown={armoryProgress.renown} parts={renownParts} duelWins={duels.wins} live={live} vow={armory.vows?.[getMonday(currentMockDate)]} canVow={vowOpen(currentMockDate)} onVow={setVow} />
                );
                const recapCard = (
                  <WeeklyRecap key="recap" ledger={ledger} todayStr={currentMockDate} shieldsEarnedOn={shields.earnedOn} />
                );
                const buddyCard = (
                  <BuddyCard
                    key="buddy"
                    signedIn={!!syncEmail}
                    today={currentMockDate}
                    name={userName}
                    hero={{ cls: userClass, look: resolveLook(userClass, heroLook).id, tiers: legendTiers, fire: heroFire, gear: heroGear, aura: heroAura }}
                    showedUp={ledger.some((e) => e.date === currentMockDate)}
                    streak={appWideStreak}
                    onOpenSync={() => { setIsSyncOpen(true); setIsMoreOpen(false); window.scrollTo({ top: 0 }); }}
                    onToast={showToast}
                  />
                );
                const identityCard = (
                  <IdentityCard key="identity" quests={quests} ledger={ledger} />
                );
                // Phones keep their order; PC pairs cards of a similar height.
                return isDesktop
                  ? [renownCard, recapCard, buddyCard, identityCard]
                  : [renownCard, buddyCard, identityCard, recapCard];
              })()}
              </div>
              <Chronicle ledger={ledger} todayStr={currentMockDate} shieldedDates={shields.shieldedDates} shieldBank={shields.bank} weeks={isWide ? 34 : isDesktop ? 26 : 15} fill={isDesktop} />
            </div>

          </div>
        </div>
      </main>

      {/* FOOTER CODA */}
      <footer className="mt-16 text-center border-t border-white/5 pt-6 font-mono text-[9px] text-slate-600 uppercase select-none">
        <p>Every shaded day holds the memory of your discipline.</p>
        <p className="mt-1 text-[8px] text-slate-700">Habit Quest © 2026 · Local-First RPG Ledger System</p>
      </footer>

      {/* ADD QUEST OVERLAY MODAL — mounted only while open so its chunk is lazy */}
      {(isAddQuestOpen || editingQuest) && (
        <Suspense fallback={null}>
          <AddQuestModal
            isOpen={true}
            editQuest={editingQuest ?? undefined}
            onClose={() => {
              setIsAddQuestOpen(false);
              setEditingQuest(null);
            }}
            onAdd={handleAddQuest}
            onUpdate={handleUpdateQuest}
            userClass={userClass}
          />
        </Suspense>
      )}

      {isForgeOpen && (
        <Suspense fallback={null}>
          <ForgePathModal
            editing={editingPath ?? undefined}
            masteredNodeIds={masteredNodeIds}
            defaultStat={CLASSES[userClass].bonusStat}
            onSave={handleSavePath}
            onDelete={handleDeletePath}
            onClose={() => { setIsForgeOpen(false); setEditingPath(null); }}
          />
        </Suspense>
      )}

      {hasCreatedCharacter && focusRun && !focusView && !resist && (
        <FocusBar classic={classic} run={focusRun} onOpen={() => setFocusView({ kind: 'run' })} onTogglePause={() => setFocusRun((r) => (r ? (r.pausedLeft != null ? resumeRun(r, Date.now()) : pauseRun(r, Date.now())) : r))} />
      )}
      <FocusTitle run={focusRun} />
      {focusView && (
        <FocusPanel
          view={focusView}
          run={focusRun}
          canLog={canFocusLog}
          breakIdea={breakIdea(quests, isLoggedToday)}
          onPick={handleFocusPick}
          onTogglePause={() => setFocusRun((r) => (r ? (r.pausedLeft != null ? resumeRun(r, Date.now()) : pauseRun(r, Date.now())) : r))}
          onStop={handleFocusStop}
          onHide={() => setFocusView(null)}
          onUrge={() => setResist({ shadowId: null })}
          onLog={() => {
            const q = focusView.kind === 'done' || focusView.kind === 'stopped' ? focusQuest(focusView.questId) : undefined;
            if (q && canFocusLog(q.id)) handleToggleCheckCircle(q);
            setFocusView((v) => (v && v.kind === 'done' ? { ...v, logged: true } : v));
          }}
          onLogMinimum={() => {
            const q = focusView.kind === 'stopped' ? focusQuest(focusView.questId) : undefined;
            if (q && canFocusLog(q.id, true)) handleLogMinimum(q);
            setFocusView((v) => (v && v.kind === 'stopped' ? { ...v, logged: true } : v));
          }}
          onBreak={() => {
            if (focusView.kind !== 'done') return;
            setFocusRun(startRun({ mode: 'break', minutes: breakMinutes(focusView.block), block: focusView.block, questId: focusView.questId, title: focusView.title }, Date.now()));
            setFocusView({ kind: 'run' });
          }}
          onNextBlock={() => {
            if (focusView.kind !== 'done' && focusView.kind !== 'breakover') return;
            startFocusBlock(focusView.questId, focusView.title, focusView.kind === 'done' ? focusLength(focusView.questId) : focusView.planned);
          }}
          onClose={() => setFocusView(null)}
        />
      )}

      {classic && hasCreatedCharacter && !resist && (
        <button
          type="button"
          id="resist-fab"
          onClick={() => setResist({ shadowId: null })}
          className="fixed right-4 z-40 flex items-center gap-2 rounded-full border border-orange-300 bg-gradient-to-br from-orange-900 to-orange-700 px-4 py-3 font-sans text-xs font-bold uppercase tracking-[0.12em] text-orange-50 shadow-[0_0_22px_rgba(251,146,60,0.5)] transition-transform hover:scale-105 cursor-pointer bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] lg:hidden"
          aria-label="Resist an urge"
        >
          <svg viewBox="0 0 24 24" className="h-5 w-5" aria-hidden="true"><path d="M12 2 L20 6 V12 Q20 18 12 22 Q4 18 4 12 V6Z" fill="#1a0d05" stroke="#fb923c" strokeWidth="1.6" /><path d="M12 7 Q15 11 14 14 Q13 16 12 16 Q10 16 10 14 Q9.5 11 12 7Z" fill="#fb923c" /></svg>
          Resist
        </button>
      )}
      <Suspense fallback={null}>
        {resist && (() => { const ResistFlow = resistReady ?? ResistFlowLazy; return (
          <ResistFlow
            shadows={debuffs}
            triggers={triggerEvents}
            today={currentMockDate}
            initialShadowId={resist.shadowId}
            willpower={countWillpower(triggerEvents)}
            userClass={userClass}
            heroLook={heroLook}
            tiers={legendTiers}
            fire={heroFire}
            gear={heroGear}
            winXp={wardBonus(SURF_XP, boons.ward)}
            onNewShadow={quickAddShadow}
            onWin={resistWin}
            onRateAfter={resistRateAfter}
            onLose={resistLose}
            onClose={() => setResist(null)}
          />
        ); })()}
      </Suspense>
      <Suspense fallback={null}>
        {hasCreatedCharacter && intro && !tour && !resist && (
          <QuickIntro
            name={userName}
            cls={userClass}
            look={heroLook}
            quests={quests.filter((q) => q.active)}
            isLoggedToday={isLoggedToday}
            onAddQuest={handleAddQuest}
            onLog={(q) => { if (!isLoggedToday(q.id)) handleToggleCheckCircle(q); }}
            onExplore={() => endIntro('explore')}
            onTour={() => endIntro('tour')}
          />
        )}
      </Suspense>
      <Suspense fallback={null}>
        {hasCreatedCharacter && tour && !resist && (
          <IntroTour name={userName} cls={userClass} look={heroLook} onTab={setMainTab} onDone={endTour} />
        )}
      </Suspense>
      <Suspense fallback={null}>
        {graduating && quests.find((q) => q.id === graduating) && (
          <GraduationMoment quest={quests.find((q) => q.id === graduating)!} onRaise={() => graduate(true)} onKeep={() => graduate(false)} />
        )}
      </Suspense>
      <Suspense fallback={null}>
        {oathMoment && (
          <OathMoment progress={legend} grantTrack={grantTrack} userClass={userClass} heroLook={heroLook} onClose={() => setOathMoment(false)} />
        )}
      </Suspense>
      <Suspense fallback={null}>
        {chapterMoment && legend && (
          <ChapterMoment progress={legend} userClass={userClass} heroLook={heroLook} fire={heroFire} gear={heroGear} onClose={() => setChapterMoment(false)} />
        )}
      </Suspense>

      <Suspense fallback={null}>
        {welcomeDays > 0 && (
          <WelcomeBack
            days={welcomeDays}
            userName={userName}
            userClass={userClass}
            heroLook={heroLook}
            tiers={legendTiers}
            fire={heroFire}
            gear={heroGear}
            level={levelProgress.level}
            quest={comebackQuest(quests, bountyQuest)}
            isBounty={!!bountyQuest && comebackQuest(quests, bountyQuest)?.id === bountyQuest.id}
            onDo={(q) => {
              setWelcomeDays(0);
              if (!isLoggedToday(q.id)) handleToggleCheckCircle(q);
            }}
            onClose={() => setWelcomeDays(0)}
          />
        )}
      </Suspense>

      <Suspense fallback={null}>
        {isRemindersOpen && (
          <RemindersModal
            isOpen
            onClose={() => setIsRemindersOpen(false)}
            settings={reminders}
            onChange={setReminders}
            signedIn={!!syncEmail}
          />
        )}
      </Suspense>

      {/* EDIT CHARACTER OVERLAY MODAL */}
      {isEditingCharacter && (
        <div className="fixed inset-0 bg-[#050510]/80 backdrop-blur-sm z-50 flex items-center justify-center p-4 overflow-y-auto">
          {/* MAIN CARD */}
          <div className="w-full max-w-xl bg-[#15152a] border border-[#d4af37]/20 rounded-2xl p-5 sm:p-8 shadow-[0_0_50px_rgba(212,175,55,0.08)] animate-fade-in">
            <form onSubmit={handleSaveCharacter} className="space-y-6">
              <div className="text-center mb-6">
                <h2 className="font-serif text-lg font-bold text-[#d4af37] uppercase tracking-widest">
                  EDIT YOUR CHARACTER
                </h2>
              </div>

              {/* NAME INPUT */}
              <div>
                <label className="block font-mono text-[10px] text-slate-400 uppercase tracking-widest mb-2 font-bold">
                  NAME
                </label>
                <input
                  type="text"
                  required
                  maxLength={24}
                  placeholder="What should we call you?"
                  value={editName}
                  onChange={(e) => setEditName(e.target.value)}
                  className="w-full bg-[#1a1a2e] border border-white/5 focus:border-[#d4af37]/50 rounded-lg py-3 px-4 text-sm text-[#e0e0e0] placeholder-slate-600 outline-none transition-all font-sans"
                />
              </div>

              {/* CLASS GRID */}
              <div>
                <label className="block font-mono text-[10px] text-slate-400 uppercase tracking-widest mb-3 font-bold">
                  CLASS
                </label>
                <ClassPicker value={editClass} onChange={setEditClass} look={editLook} onLookChange={setEditLook} />
              </div>

              {/* DANGER ZONE - RESET PROGRESS */}
              <div className="border-t border-white/5 pt-5 mt-4">
                <h4 className="font-mono text-[10px] text-rose-400 font-bold uppercase tracking-widest mb-1.5">
                  DANGER ZONE
                </h4>
                <p className="text-[10px] text-slate-500 font-mono mb-3.5 leading-relaxed">
                  Permanently clear your ledger, resetting your character level to 0 and all stat points back to 0. Your current quests and settings will be preserved.
                </p>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm("Are you absolutely sure you want to reset all your levels and points? This will wipe your ledger history and start you back at Level 0 with 0 XP. This action cannot be undone.")) {
                      setLedger([]);
                      setIsEditingCharacter(false);
                      showToast("All levels, ranks, and points have been reset!");
                    }
                  }}
                  className="w-full bg-rose-950/20 hover:bg-rose-900/30 border border-rose-500/30 hover:border-rose-400/50 text-rose-400 font-mono text-[10px] uppercase tracking-wider py-2.5 rounded-md cursor-pointer transition-all text-center font-bold mb-2"
                >
                  Reset Levels & Points
                </button>
                <button
                  type="button"
                  onClick={() => {
                    if (window.confirm("Are you sure you want to completely wipe your save data? This will clear everything including your name, class, and quests. This cannot be undone.")) {
                      handleHardReset();
                    }
                  }}
                  className="w-full bg-red-950/20 hover:bg-red-900/30 border border-red-600/40 hover:border-red-500/60 text-red-500 font-mono text-[10px] uppercase tracking-wider py-2.5 rounded-md cursor-pointer transition-all text-center font-bold"
                >
                  Hard Reset (Start from Scratch)
                </button>
              </div>

              {/* ACTION BUTTONS */}
              <div className="flex gap-3 pt-4">
                <button
                  type="button"
                  onClick={() => setIsEditingCharacter(false)}
                  className="flex-1 border border-white/5 text-slate-400 font-mono text-[10px] uppercase tracking-wider py-2.5 rounded-md hover:bg-[#1a1a2e] transition-colors cursor-pointer"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="flex-1 bg-gradient-to-r from-[#aa7c11] to-[#d4af37] hover:from-[#d4af37] hover:to-[#f3e5ab] text-[#050510] font-sans font-bold text-xs uppercase tracking-widest py-2.5 rounded-md shadow-lg transition-all cursor-pointer"
                >
                  Save Changes
                </button>
              </div>
            </form>
          </div>
        </div>
      )}

      {/* DEVELOPER SANCTUM DIAGNOSTICS & CONTROL PANEL — desktop: the flask
          button as before; phones: opened from the ⋯ menu as a sheet so no
          floating button sits on top of content. */}
      <div className="hidden lg:block">
        <DiagnosticsPanel
          currentMockDate={currentMockDate}
          onSetMockDate={(d) => setCurrentMockDate(d)}
          onResetToMockup={loadMockupState}
          onHardReset={handleHardReset}
          onAddFreeXp={handleAddFreeXp}
          onAdvanceDay={handleAdvanceDay}
          onAdvanceWeek={handleAdvanceWeek}
        />
      </div>
      {isDiagOpen && (
        <div className="lg:hidden fixed right-3 bottom-[calc(5rem+env(safe-area-inset-bottom))] z-50">
          <DiagnosticsPanel
            open
            onOpenChange={setIsDiagOpen}
            hideTrigger
            currentMockDate={currentMockDate}
            onSetMockDate={(d) => setCurrentMockDate(d)}
            onResetToMockup={loadMockupState}
            onHardReset={handleHardReset}
            onAddFreeXp={handleAddFreeXp}
            onAdvanceDay={handleAdvanceDay}
            onAdvanceWeek={handleAdvanceWeek}
          />
        </div>
      )}

      {renderQuestSheet()}

      {/* PHONE MORE SHEET — settings that sit in the PC sidebar */}
      {isMoreOpen && !classic && (
        <>
          <div className="lg:hidden fixed inset-0 z-[35] bg-[#04040a]/55" onClick={() => setIsMoreOpen(false)} aria-hidden />
          <div className="lg:hidden fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+5.25rem)] z-50 mx-auto max-w-md overflow-hidden rounded-2xl border border-white/[0.11] bg-[#151523] shadow-2xl animate-fade-in" role="menu" aria-label="More">
            {[
              { icon: Download, label: 'Install app', onClick: handleInstallApp },
              { icon: Bell, label: reminders.enabled ? 'Reminders · on' : 'Reminders', onClick: () => setIsRemindersOpen(true), active: reminders.enabled },
              { icon: feel.sound ? Volume2 : VolumeX, label: feel.sound ? 'Sound · on' : 'Sound · off', onClick: () => updateFeel({ sound: !feel.sound }), active: feel.sound },
              { icon: Leaf, label: feel.calm ? 'Calm mode · on' : 'Calm mode · off', onClick: () => updateFeel({ calm: !feel.calm }), active: feel.calm },
              { icon: Compass, label: 'App tour', onClick: startTour },
              { icon: FlaskConical, label: 'Diagnostics', onClick: () => setIsDiagOpen(true) },
              { icon: Palette, label: 'Classic design', onClick: () => switchLook('classic') },
            ].map(({ icon: Icon, label, onClick, active }) => (
              <button
                key={label}
                role="menuitem"
                onClick={() => { setIsMoreOpen(false); onClick(); }}
                className="flex w-full items-center gap-3 border-b border-white/[0.06] px-4 py-3.5 text-left text-[15px] text-slate-200 last:border-b-0 hover:bg-white/5 active:bg-white/10 cursor-pointer"
              >
                <Icon className={`h-[18px] w-[18px] ${active ? 'text-[#d4af37]' : 'text-slate-400'}`} />
                {label}
              </button>
            ))}
          </div>
        </>
      )}

      {classic ? (
      <>
      {/* PHONE TAB BAR — native-style primary navigation, thumb-reachable and
          always visible. On PC the tabs sit in the header bar. */}
      <nav
        aria-label="Primary"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-[#d4af37]/20 bg-[#0d0d1f]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-3 max-w-md mx-auto">
          {([
            { key: 'character', label: 'Character', icon: UserRound },
            { key: 'quests', label: 'Quests', icon: Swords },
            { key: 'growth', label: 'Growth', icon: Sprout },
          ] as const).map(({ key, label, icon: Icon }) => {
            const active = mainTab === key;
            return (
              <button
                key={key}
                data-tour={`tab-${key}`}
                onClick={() => {
                  if (active) window.scrollTo({ top: 0, behavior: 'smooth' });
                  else { setMainTab(key); window.scrollTo({ top: 0 }); }
                }}
                aria-current={active ? 'page' : undefined}
                className={`relative flex flex-col items-center justify-center gap-1 pt-2.5 pb-2 min-h-[56px] transition-colors cursor-pointer ${
                  active ? 'text-[#d4af37]' : 'text-slate-500 active:text-slate-300'
                }`}
              >
                <span className={`absolute top-0 h-0.5 w-10 rounded-full transition-all ${active ? 'bg-[#d4af37]' : 'bg-transparent'}`} />
                <Icon className="w-5 h-5" strokeWidth={active ? 2.2 : 1.8} />
                <span className="font-mono text-[9px] font-bold uppercase tracking-wider">{label}</span>
              </button>
            );
          })}
        </div>
      </nav>
      </>
      ) : (
      <>
      {/* PHONE TAB BAR — Quests · Character · Resist · Growth · More.
          Resist sits in the middle, one tap away, without covering content.
          On PC the tabs and Resist live in the sidebar. */}
      <nav
        aria-label="Primary"
        className="lg:hidden fixed bottom-0 inset-x-0 z-40 border-t border-white/[0.07] bg-[#0d0d18]/95 backdrop-blur-md pb-[env(safe-area-inset-bottom)]"
      >
        <div className="grid grid-cols-5 max-w-md mx-auto">
          {([
            { key: 'quests', label: 'Quests', icon: Swords },
            { key: 'character', label: 'Character', icon: UserRound },
            { key: 'resist', label: 'Resist', icon: Shield },
            { key: 'growth', label: 'Growth', icon: Sprout },
            { key: 'more', label: 'More', icon: MoreHorizontal },
          ] as const).map(({ key, label, icon: Icon }) => {
            if (key === 'resist') {
              return (
                <button
                  key={key}
                  type="button"
                  id="resist-fab"
                  onClick={() => { setIsMoreOpen(false); setResist({ shadowId: null }); }}
                  className="flex flex-col items-center gap-1 pb-2 text-[11px] font-medium text-orange-300 cursor-pointer"
                  aria-label="Resist an urge"
                >
                  <span className="-mt-5 grid h-14 w-14 place-items-center rounded-full border border-orange-400/60 bg-gradient-to-b from-[#c95a1f] to-[#9a3f12] shadow-[0_8px_20px_-6px_rgba(234,122,47,0.65),0_0_0_5px_#0a0a13] transition-transform active:scale-95">
                    <Icon className="h-6 w-6 text-orange-50" strokeWidth={2} />
                  </span>
                  {label}
                </button>
              );
            }
            const active = key === 'more' ? isMoreOpen : mainTab === key && !isMoreOpen;
            return (
              <button
                key={key}
                type="button"
                data-tour={key === 'more' ? 'reminders' : `tab-${key}`}
                onClick={() => {
                  if (key === 'more') { setIsMoreOpen((o) => !o); setIsSyncOpen(false); return; }
                  setIsMoreOpen(false);
                  if (mainTab === key) window.scrollTo({ top: 0, behavior: 'smooth' });
                  else { setMainTab(key); window.scrollTo({ top: 0 }); }
                }}
                aria-current={key !== 'more' && mainTab === key ? 'page' : undefined}
                aria-expanded={key === 'more' ? isMoreOpen : undefined}
                aria-label={key === 'more' ? 'More options' : undefined}
                className={`flex flex-col items-center justify-center gap-1 pt-2.5 pb-2 min-h-[58px] text-[11px] font-medium transition-colors cursor-pointer ${
                  active ? 'text-[#f0d77a]' : 'text-slate-500 active:text-slate-300'
                }`}
              >
                <Icon className="w-[22px] h-[22px]" strokeWidth={active ? 2.1 : 1.8} />
                {label}
              </button>
            );
          })}
        </div>
      </nav>
      </>
      )}

    </div>
  );
}
