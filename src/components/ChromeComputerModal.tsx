import { useEffect, useState, type FC } from 'react';
import type { HudSnapshot } from '../game/types';

interface ChromeComputerModalProps {
  hud: HudSnapshot;
  onOpenCrafting: () => void;
  onClose: () => void;
}

interface SearchResult {
  title: string;
  url: string;
  snippet: string;
  source: string;
}

interface ReaderPage {
  url: string;
  title: string;
  excerpt?: string;
  paragraphs: string[];
  links: Array<{ text: string; url: string }>;
}

const BOOKMARKS: Array<{ label: string; queryOrUrl: string; icon: string }> = [
  { label: 'Google Home', queryOrUrl: 'survival guide wilderness first aid', icon: '🌐' },
  { label: 'Wikipedia: Hypothermia', queryOrUrl: 'https://en.wikipedia.org/wiki/Hypothermia', icon: '📖' },
  { label: 'Wikipedia: Heart', queryOrUrl: 'https://en.wikipedia.org/wiki/Cardiac_arrest', icon: '💓' },
  { label: 'Roblox History', queryOrUrl: 'https://en.wikipedia.org/wiki/Roblox', icon: '🧱' },
  { label: 'Pine Forests', queryOrUrl: 'https://en.wikipedia.org/wiki/Pine', icon: '🌲' },
];

export const ChromeComputerModal: FC<ChromeComputerModalProps> = ({
  hud,
  onOpenCrafting,
  onClose,
}) => {
  const hasKeyboard = hud.creativeMode || (hud.craftedCounts['rec_chrome_keyboard'] ?? 0) > 0;
  const hasMouse = hud.creativeMode || (hud.craftedCounts['rec_chrome_mouse'] ?? 0) > 0;

  const [addressInput, setAddressInput] = useState('wilderness survival forest shelter');
  const [mode, setMode] = useState<'search' | 'reader' | 'iframe'>('search');
  const [loading, setLoading] = useState(false);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [results, setResults] = useState<SearchResult[]>([]);
  const [activeQuery, setActiveQuery] = useState('');
  const [readerPage, setReaderPage] = useState<ReaderPage | null>(null);
  const [iframeUrl, setIframeUrl] = useState('https://www.wikipedia.org');

  async function runSearch(query: string): Promise<void> {
    const trimmed = query.trim();
    if (!trimmed) return;
    setLoading(true);
    setErrorMsg(null);
    setMode('search');
    setActiveQuery(trimmed);
    setAddressInput(trimmed);
    try {
      const resp = await fetch(`/api/chrome-search?q=${encodeURIComponent(trimmed)}`);
      const data = (await resp.json()) as { results?: SearchResult[]; error?: string };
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
    setAddressInput(normalized);
    setIframeUrl(normalized);
    if (useIframe) {
      setMode('iframe');
      return;
    }
    setLoading(true);
    setErrorMsg(null);
    setMode('reader');
    try {
      const resp = await fetch(`/api/chrome-fetch?url=${encodeURIComponent(normalized)}`);
      const data = (await resp.json()) as ReaderPage & { error?: string };
      if (!resp.ok || data.error) {
        throw new Error(data.error || 'Could not load webpage');
      }
      setReaderPage(data);
    } catch (err) {
      setErrorMsg(err instanceof Error ? err.message : 'Failed to fetch webpage');
    } finally {
      setLoading(false);
    }
  }

  function handleNavigate(inputStr: string, viaBookmarkOrClick = false): void {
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
    if (/^https?:\/\//i.test(val) || /^[a-z0-9-]+\.[a-z]{2,}/i.test(val)) {
      void openUrl(val);
    } else {
      void runSearch(val);
    }
  }

  useEffect(() => {
    void runSearch('wilderness survival pine forest');
  }, []);

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center bg-[#020408]/88 p-2 sm:p-5">
      <div className="w-full max-w-5xl h-[88vh] flex flex-col bg-[#202124] border-2 border-[#5f6368] rounded-lg overflow-hidden shadow-[0_24px_70px_rgba(0,0,0,0.95)]">
        {/* Google Chrome Tab Strip */}
        <div className="flex flex-wrap items-center justify-between gap-2 px-3 pt-2 pb-1.5 bg-[#202124] border-b border-[#3c4043]">
          <div className="flex flex-wrap items-center gap-2">
            {/* Chrome Multi-Color SVG Logo */}
            <svg viewBox="0 0 24 24" className="w-5 h-5 shrink-0" aria-hidden="true">
              <circle cx="12" cy="12" r="10" fill="#fbbc04" />
              <path d="M12 2a10 10 0 0 1 8.66 5H12a5 5 0 0 0-4.33 2.5L4.3 4.7A9.96 9.96 0 0 1 12 2Z" fill="#ea4335" />
              <path d="M2.2 9.4A10 10 0 0 0 11 22l3.8-6.6A5 5 0 0 1 7.6 9.5L4.3 4.7A9.97 9.97 0 0 0 2.2 9.4Z" fill="#34a853" />
              <circle cx="12" cy="12" r="4.3" fill="#ffffff" />
              <circle cx="12" cy="12" r="3.3" fill="#4285f4" />
            </svg>
            <div className="px-3 py-1 bg-[#35363a] rounded-t-md font-sans text-xs text-[#e8eaed] font-medium flex items-center gap-2">
              <span>Google Chrome — Field Terminal</span>
            </div>

            {/* Live Peripheral Hardware Badges */}
            <span
              data-testid="chrome-keyboard-status"
              className="px-2 py-0.5 rounded font-mono-hud text-[10px] font-bold border"
              style={{
                backgroundColor: hasKeyboard ? 'rgba(22,163,74,0.2)' : 'rgba(185,28,28,0.22)',
                borderColor: hasKeyboard ? '#4ade80' : '#f87171',
                color: hasKeyboard ? '#86efac' : '#fecaca',
              }}
            >
              ⌨️ KEYBOARD: {hasKeyboard ? 'CONNECTED' : 'MISSING'}
            </span>
            <span
              data-testid="chrome-mouse-status"
              className="px-2 py-0.5 rounded font-mono-hud text-[10px] font-bold border"
              style={{
                backgroundColor: hasMouse ? 'rgba(22,163,74,0.2)' : 'rgba(185,28,28,0.22)',
                borderColor: hasMouse ? '#4ade80' : '#f87171',
                color: hasMouse ? '#86efac' : '#fecaca',
              }}
            >
              🖱️ MOUSE: {hasMouse ? 'CONNECTED' : 'MISSING'}
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="px-3 py-1 rounded bg-[#ea4335] hover:bg-[#f25c50] text-white font-mono-hud text-xs font-bold cursor-pointer"
          >
            ✕ POWER OFF · PC: [ESC] | Mobile: [TAP]
          </button>
        </div>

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
                ? 'Search Google or type a URL (e.g. wikipedia.org)...'
                : '⌨️ Craft Tactile Field Keyboard in Workbench to type...'
            }
            className="flex-1 min-w-[200px] px-3.5 py-1.5 rounded-full bg-[#202124] border border-[#5f6368] text-sm text-[#e8eaed] focus:outline-none focus:border-[#8ab4f8] disabled:opacity-60"
          />

          <button
            type="submit"
            disabled={!hasMouse || !hasKeyboard}
            className="px-4 py-1.5 rounded-full bg-[#4285f4] hover:bg-[#5a95f5] disabled:opacity-45 disabled:cursor-not-allowed text-white text-xs font-bold cursor-pointer"
          >
            SEARCH / GO
          </button>

          {readerPage && (
            <button
              type="button"
              onClick={() => {
                if (!hasMouse) return;
                setMode(mode === 'iframe' ? 'reader' : 'iframe');
              }}
              className="px-3 py-1.5 rounded bg-[#202124] border border-[#5f6368] text-xs text-[#8ab4f8] font-medium cursor-pointer"
            >
              {mode === 'iframe' ? '📄 READER VIEW' : '🖼️ EMBED VIEW'}
            </button>
          )}
        </form>

        {/* Bookmarks Strip */}
        <div className="flex flex-wrap items-center gap-1.5 px-3 py-1.5 bg-[#292a2d] border-b border-[#3c4043] text-xs">
          {BOOKMARKS.map((bm) => (
            <button
              key={bm.label}
              type="button"
              onClick={() => handleNavigate(bm.queryOrUrl, true)}
              className="px-2.5 py-0.5 rounded hover:bg-[#3c4043] text-[#bdc1c6] cursor-pointer"
            >
              {bm.icon} {bm.label}
            </button>
          ))}
        </div>

        {/* Viewport Content */}
        <div className="flex-1 overflow-y-auto bg-[#ffffff] text-[#202124]">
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

              <div className="flex flex-col gap-4">
                {results.map((r, i) => (
                  <div key={`${r.url}-${i}`} className="border-b border-[#e8eaed] pb-3.5">
                    <div className="text-[11px] text-[#3c4043] truncate">{r.source} · {r.url}</div>
                    <button
                      type="button"
                      onClick={() => void openUrl(r.url)}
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
            <div className="max-w-3xl mx-auto p-5 sm:p-8">
              <div className="text-xs text-[#188038] truncate mb-1">{readerPage.url}</div>
              <h1 className="text-2xl font-bold text-[#202124] mb-4">{readerPage.title}</h1>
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
                        onClick={() => void openUrl(lk.url)}
                        className="px-2.5 py-1 rounded bg-[#f1f3f4] hover:bg-[#e8eaed] text-xs text-[#1a0dab] cursor-pointer"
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
              <div className="px-3 py-1 bg-[#fef7e0] text-[#b06000] text-xs border-b border-[#fdd663]">
                Note: Some websites block iframe embedding; switch back to 📄 Reader View anytime if blank.
              </div>
              <iframe
                src={iframeUrl}
                title="Chrome Terminal Webpage"
                className="w-full flex-1 border-0 bg-white"
                sandbox="allow-scripts allow-same-origin allow-forms"
              />
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
