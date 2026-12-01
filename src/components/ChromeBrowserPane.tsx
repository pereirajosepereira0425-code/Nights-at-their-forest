import { useEffect, useState, type FC } from 'react';
import { DEAD_TIMBER_APP_URL } from '../game/pcSetups';

export interface SearchResult {
  title: string;
  url: string;
  snippet: string;
  source: string;
}

export interface ReaderPage {
  url: string;
  title: string;
  excerpt?: string;
  paragraphs: string[];
  links: Array<{ text: string; url: string }>;
  embedUrl?: string;
}

interface HistoryEntry {
  mode: 'search' | 'reader' | 'iframe';
  address: string;
  query?: string;
  results?: SearchResult[];
  readerPage?: ReaderPage | null;
}

interface ChromeBrowserPaneProps {
  hasKeyboard: boolean;
  hasMouse: boolean;
  onOpenCrafting: () => void;
  initialUrlOrQuery?: string;
}

const BOOKMARKS: Array<{ label: string; queryOrUrl: string; icon: string; directEmbed?: boolean }> = [
  { label: 'Google', queryOrUrl: 'https://www.google.com/', icon: '🔍' },
  { label: 'YouTube', queryOrUrl: 'https://www.youtube.com/', icon: '📺' },
  { label: 'Dead Timber (Game)', queryOrUrl: DEAD_TIMBER_APP_URL, icon: '🌲', directEmbed: true },
  { label: 'Roblox', queryOrUrl: 'https://www.roblox.com/', icon: '🧱' },
  { label: 'Wikipedia: Heart', queryOrUrl: 'https://en.wikipedia.org/wiki/Cardiac_arrest', icon: '💓' },
  { label: 'Pine Forests', queryOrUrl: 'https://en.wikipedia.org/wiki/Pine', icon: '🌲' },
];

async function safeParseJson<T>(resp: Response): Promise<T | null> {
  try {
    const raw = await resp.text();
    if (!raw || !raw.trim().startsWith('{')) return null;
    return JSON.parse(raw) as T;
  } catch {
    return null;
  }
}

export const ChromeBrowserPane: FC<ChromeBrowserPaneProps> = ({
  hasKeyboard,
  hasMouse,
  onOpenCrafting,
  initialUrlOrQuery = 'wilderness survival pine forest',
}) => {
  const [addressInput, setAddressInput] = useState(initialUrlOrQuery);
  const [mode, setMode] = useState<'search' | 'reader' | 'iframe'>('search');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [activeQuery, setActiveQuery] = useState('');
  const [readerPage, setReaderPage] = useState<ReaderPage | null>(null);
  const [iframeUrl, setIframeUrl] = useState(DEAD_TIMBER_APP_URL);
  const [history, setHistory] = useState<HistoryEntry[]>([]);

  function pushCurrentToHistory(): void {
    setHistory((prev) => [
      ...prev.slice(-14),
      {
        mode,
        address: addressInput,
        query: activeQuery,
        results,
        readerPage,
      },
    ]);
  }

  function handleBack(): void {
    if (!hasMouse) {
      setErrorMsg('🖱️ MOUSE NOT CRAFTED! Craft "Optical Field Mouse" to click Back.');
      return;
    }
    setHistory((prev) => {
      if (prev.length === 0) return prev;
      const last = prev[prev.length - 1];
      setMode(last.mode);
      setAddressInput(last.address);
      if (last.query !== undefined) setActiveQuery(last.query);
      if (last.results) setResults(last.results);
      if (last.readerPage !== undefined) setReaderPage(last.readerPage);
      setErrorMsg(null);
      return prev.slice(0, -1);
    });
  }

  async function runSearch(query: string, recordHistory = true): Promise<void> {
    const trimmed = query.trim();
    if (!trimmed) return;
    if (recordHistory && (results.length > 0 || readerPage)) {
      pushCurrentToHistory();
    }
    setLoading(true);
    setErrorMsg(null);
    setMode('search');
    setActiveQuery(trimmed);
    setAddressInput(trimmed);
    try {
      const resp = await fetch(`/api/chrome-search?q=${encodeURIComponent(trimmed)}`);
      const data = await safeParseJson<{ results?: SearchResult[]; error?: string }>(resp);
      if (!data) throw new Error('Search relay returned an invalid response. Please try again.');
      if (!resp.ok && data.error) throw new Error(data.error);
      setResults(data.results ?? []);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Search failed');
    } finally {
      setLoading(false);
    }
  }

  async function openUrl(rawUrl: string, useIframe = false): Promise<void> {
    if (!hasMouse) {
      setErrorMsg('🖱️ MOUSE NOT CRAFTED! Craft "Optical Field Mouse" in Workbench (PC: [C] | Mobile: [CRAFT]) to click links.');
      return;
    }
    const normalized = rawUrl.startsWith('http://') || rawUrl.startsWith('https://')
      ? rawUrl
      : `https://${rawUrl}`;

    if (results.length > 0 || readerPage) {
      pushCurrentToHistory();
    }

    setAddressInput(normalized);
    const resolvedIframeSrc =
      normalized === DEAD_TIMBER_APP_URL && typeof window !== 'undefined'
        ? `${window.location.origin}/?embedded_pc=1`
        : normalized;
    setIframeUrl(resolvedIframeSrc);
    if (useIframe) {
      setMode('iframe');
      setErrorMsg(null);
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    setMode('reader');
    try {
      const resp = await fetch(`/api/chrome-fetch?url=${encodeURIComponent(normalized)}`);
      const data = await safeParseJson<ReaderPage & { error?: string }>(resp);
      if (!data) {
        throw new Error('Could not parse webpage response. Try "OPEN IN REAL TAB" above.');
      }
      if (!resp.ok || data.error) {
        throw new Error(data.error || 'Could not load webpage');
      }
      setReaderPage(data);
      setAddressInput(data.url || normalized);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to fetch webpage');
    } finally {
      setLoading(false);
    }
  }

  function handleNavigate(inputStr: string, viaBookmarkOrClick = false, directEmbed = false): void {
    if (!viaBookmarkOrClick && !hasKeyboard) {
      setErrorMsg('⌨️ KEYBOARD NOT CRAFTED! Craft "Tactile Field Keyboard" in Workbench (PC: [C] | Mobile: [CRAFT]) to type searches or URLs.');
      return;
    }
    if (viaBookmarkOrClick && !hasMouse) {
      setErrorMsg('🖱️ MOUSE NOT CRAFTED! Craft "Optical Field Mouse" in Workbench (PC: [C] | Mobile: [CRAFT]) to click bookmarks & links.');
      return;
    }
    const val = inputStr.trim();
    if (!val) return;
    if (/^https?:\/\//i.test(val) || /^[a-z0-9-]+(\.[a-z0-9-]+)+([/?#].*)?$/i.test(val)) {
      void openUrl(val, directEmbed);
    } else {
      void runSearch(val);
    }
  }

  useEffect(() => {
    if (/^https?:\/\//i.test(initialUrlOrQuery)) {
      void openUrl(initialUrlOrQuery, initialUrlOrQuery === DEAD_TIMBER_APP_URL);
    } else {
      void runSearch(initialUrlOrQuery, false);
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  return (
    <div className="flex-1 min-h-0 flex flex-col">
      {/* Peripheral Craft Banner when Keyboard or Mouse hasn't been crafted yet */}
      {(!hasKeyboard || !hasMouse) && (
        <div className="px-3 py-2 bg-[#451a03] border-b border-[#f59e0b]/60 flex flex-wrap items-center justify-between gap-2">
          <div className="font-mono-hud text-xs text-[#fef3c7]">
            ⚠️ {!hasKeyboard && !hasMouse
              ? 'Craft a Field Keyboard (to type) and Optical Mouse (to click links/buttons) in Workbench!'
              : !hasKeyboard
                ? 'Craft a Tactile Field Keyboard in Workbench to type searches & URLs!'
                : 'Craft an Optical Field Mouse in Workbench to click links & bookmarks!'}
          </div>
          <button
            type="button"
            onClick={onOpenCrafting}
            className="px-3 py-1 bg-[#f59e0b] hover:bg-[#fbbf24] text-[#06080b] font-mono-hud text-xs font-bold uppercase rounded cursor-pointer"
          >
            🔨 OPEN WORKBENCH TO CRAFT (PC: [C] | Mobile: [CRAFT])
          </button>
        </div>
      )}

      {/* Chrome Omnibox Bar */}
      <form
        onSubmit={(e) => {
          e.preventDefault();
          handleNavigate(addressInput, false);
        }}
        className="flex flex-wrap items-center gap-2 px-3 py-2 bg-[#35363a] border-b border-[#4a4d52]"
      >
        <button
          type="button"
          disabled={history.length === 0 || !hasMouse}
          onClick={handleBack}
          className="px-2.5 py-1 rounded bg-[#202124] hover:bg-[#292a2d] disabled:opacity-40 text-[#e8eaed] text-xs font-medium cursor-pointer"
          title="Back"
        >
          ⬅️
        </button>

        <button
          type="button"
          onClick={() => {
            if (!hasMouse) {
              setErrorMsg('🖱️ MOUSE NOT CRAFTED! Craft "Optical Field Mouse" to click toolbar buttons.');
              return;
            }
            setMode('search');
          }}
          className="px-2.5 py-1 rounded bg-[#202124] hover:bg-[#292a2d] text-[#e8eaed] text-xs font-medium cursor-pointer"
          title="Home / Search"
        >
          🏠
        </button>

        <input
          type="text"
          value={addressInput}
          readOnly={!hasKeyboard}
          onChange={(e) => {
            if (hasKeyboard) setAddressInput(e.target.value);
          }}
          placeholder={
            hasKeyboard
              ? 'Search Google or type a URL (e.g. youtube.com, google.com, dead timber)...'
              : '⌨️ Craft Tactile Field Keyboard in Workbench to type...'
          }
          className="flex-1 min-w-[180px] px-3.5 py-1.5 rounded-full bg-[#202124] border border-[#5f6368] text-sm text-[#e8eaed] focus:outline-none focus:border-[#8ab4f8] disabled:opacity-60"
        />

        <button
          type="submit"
          disabled={!hasMouse || !hasKeyboard}
          className="px-4 py-1.5 rounded-full bg-[#4285f4] hover:bg-[#5a95f5] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-bold cursor-pointer"
        >
          SEARCH / GO
        </button>

        {(readerPage || mode === 'iframe') && (
          <>
            <button
              type="button"
              onClick={() => {
                if (!hasMouse) return;
                setMode(mode === 'iframe' ? (readerPage ? 'reader' : 'search') : 'iframe');
              }}
              className="px-3 py-1.5 rounded bg-[#202124] border border-[#5f6368] text-xs text-[#8ab4f8] font-medium cursor-pointer"
            >
              {mode === 'iframe' ? '📄 READER VIEW' : '🖼️ EMBED VIEW'}
            </button>
            <a
              href={mode === 'iframe' ? iframeUrl : readerPage?.url || iframeUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="px-3 py-1.5 rounded bg-[#202124] border border-[#5f6368] text-xs text-[#81c995] hover:bg-[#292a2d] font-medium"
            >
              ↗ REAL TAB
            </a>
          </>
        )}
      </form>

      {/* Bookmarks Strip */}
      <div className="flex flex-wrap items-center gap-1.5 px-3 py-1.5 bg-[#292a2d] border-b border-[#3c4043] text-xs">
        {BOOKMARKS.map((bm) => (
          <button
            key={bm.label}
            type="button"
            onClick={() => handleNavigate(bm.queryOrUrl, true, Boolean(bm.directEmbed))}
            className="px-2.5 py-0.5 rounded hover:bg-[#3c4043] text-[#bdc1c6] cursor-pointer"
          >
            {bm.icon} {bm.label}
          </button>
        ))}
      </div>

      {/* Viewport Content */}
      <div className="flex-1 min-h-0 overflow-y-auto bg-[#ffffff] text-[#202124]">
        {loading && (
          <div className="p-6 text-sm font-medium text-[#5f6368]">
            🌐 Connecting via Pinewood Relay Satellite...
          </div>
        )}

        {errorMsg && (
          <div className="m-4 p-3 rounded bg-[#fce8e6] border border-[#ea4335] text-[#c5221f] text-sm">
            {errorMsg}
          </div>
        )}

        {!loading && mode === 'search' && (
          <div className="max-w-3xl mx-auto p-5 sm:p-7">
            <div className="flex items-baseline gap-1 text-2xl font-bold mb-4 select-none">
              <span className="text-[#4285f4]">G</span>
              <span className="text-[#ea4335]">o</span>
              <span className="text-[#fbbc04]">o</span>
              <span className="text-[#4285f4]">g</span>
              <span className="text-[#34a853]">l</span>
              <span className="text-[#ea4335]">e</span>
              <span className="ml-2 text-xs font-normal text-[#5f6368]">
                Live Field Search · &ldquo;{activeQuery}&rdquo;
              </span>
            </div>

            {/* Featured Quick-Play Dead Timber Inside Dead Timber Card */}
            <div className="mb-4 p-3 rounded border border-[#dadce0] bg-[#f8f9fa] flex flex-wrap items-center justify-between gap-2">
              <div className="min-w-0">
                <div className="text-[11px] text-[#188038] truncate">{DEAD_TIMBER_APP_URL}</div>
                <button
                  type="button"
                  onClick={() => void openUrl(DEAD_TIMBER_APP_URL, true)}
                  className="text-left text-sm sm:text-base font-bold text-[#1a0dab] hover:underline cursor-pointer"
                >
                  🌲 Play DEAD TIMBER Inside Dead Timber (AI Studio App)
                </button>
              </div>
              <a
                href={DEAD_TIMBER_APP_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="px-2.5 py-1 rounded bg-[#15803d] hover:bg-[#16a34a] text-white text-xs font-bold shrink-0"
              >
                ↗ Open Game Tab
              </a>
            </div>

            <div className="flex flex-col gap-4" data-testid="chrome-search-results">
              {results.map((r, i) => (
                <div key={`${r.url}-${i}`} className="border-b border-[#e8eaed] pb-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <div className="text-[11px] text-[#3c4043] truncate">{r.source} · {r.url}</div>
                    <a
                      href={r.url}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="text-[11px] text-[#188038] hover:underline shrink-0"
                    >
                      ↗ Open Tab
                    </a>
                  </div>
                  <button
                    type="button"
                    onClick={() => void openUrl(r.url, r.url.includes('ai.studio/apps/'))}
                    className="text-left text-base sm:text-lg font-medium text-[#1a0dab] hover:underline cursor-pointer mt-0.5"
                  >
                    {r.title}
                  </button>
                  <p className="text-xs sm:text-sm text-[#4d5156] mt-1 leading-relaxed">
                    {r.snippet}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {!loading && mode === 'reader' && readerPage && (
          <div className="max-w-3xl mx-auto p-5 sm:p-8" data-testid="chrome-reader-view">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-1">
              <div className="text-xs text-[#188038] truncate">{readerPage.url}</div>
              <a
                href={readerPage.url}
                target="_blank"
                rel="noopener noreferrer"
                className="text-xs font-medium text-[#1a0dab] hover:underline shrink-0"
              >
                ↗ Open Original Site in New Tab
              </a>
            </div>
            <h1 className="text-2xl font-bold text-[#202124] mb-4">{readerPage.title}</h1>

            {readerPage.embedUrl && (
              <div className="mb-5 w-full aspect-video bg-black rounded overflow-hidden border border-[#dadce0]">
                <iframe
                  src={readerPage.embedUrl}
                  title={readerPage.title}
                  className="w-full h-full border-0"
                  allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture; web-share"
                  allowFullScreen
                />
              </div>
            )}

            <div className="flex flex-col gap-3 text-sm sm:text-base text-[#3c4043] leading-relaxed">
              {readerPage.paragraphs.map((para, idx) => (
                <p key={idx}>{para}</p>
              ))}
            </div>

            {readerPage.links.length > 0 && (
              <div className="mt-6 pt-4 border-t border-[#dadce0]">
                <div className="text-xs font-bold uppercase text-[#5f6368] mb-2">
                  LINKS ON THIS PAGE
                </div>
                <div className="flex flex-wrap gap-2">
                  {readerPage.links.map((lk, idx) => (
                    <button
                      key={idx}
                      type="button"
                      onClick={() => void openUrl(lk.url, lk.url.includes('ai.studio/apps/'))}
                      className="px-2.5 py-1 rounded bg-[#f1f3f4] hover:bg-[#e8eaed] text-xs text-[#1a0dab] cursor-pointer text-left"
                    >
                      {lk.text}
                    </button>
                  ))}
                </div>
              </div>
            )}
          </div>
        )}

        {mode === 'iframe' && (
          <div className="w-full h-full flex flex-col">
            <div className="px-3 py-1 bg-[#fef7e0] text-[#b06000] text-xs border-b border-[#fdd663] flex flex-wrap items-center justify-between gap-2">
              <span>
                Note: Some sites restrict iframe headers; use ↗ REAL TAB or 📄 READER VIEW if needed.
              </span>
              <a
                href={iframeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="font-bold text-[#1a0dab] hover:underline"
              >
                ↗ Open {iframeUrl.includes('ai.studio') ? 'Dead Timber' : 'Page'} in Full Tab
              </a>
            </div>
            <iframe
              src={iframeUrl}
              title="Chrome Terminal Webpage"
              className="w-full flex-1 border-0 bg-white"
              sandbox="allow-scripts allow-same-origin allow-forms allow-popups"
            />
          </div>
        )}
      </div>
    </div>
  );
};
