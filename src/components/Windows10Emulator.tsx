import { useEffect, useRef, useState, type ChangeEvent, type FC } from 'react';
import { V86, type Event as V86Event, type V86Options } from 'v86';
import type { PcSetupProfile } from '../game/pcSetups';

interface Windows10EmulatorProps {
  setup: PcSetupProfile;
  hasKeyboard: boolean;
  hasMouse: boolean;
  onOpenCrafting: () => void;
  onSwitchToWebsiteOnly: () => void;
  onCloseComputer: () => void;
}

type VmOsProfile = 'reactos' | 'win2' | 'kolibri' | 'freedos' | 'custom_iso' | 'custom_hda';

export const Windows10Emulator: FC<Windows10EmulatorProps> = ({
  setup,
  hasKeyboard,
  hasMouse,
  onOpenCrafting,
  onSwitchToWebsiteOnly,
  onCloseComputer,
}) => {
  const screenRef = useRef<HTMLDivElement | null>(null);
  const emuRef = useRef<V86 | null>(null);
  const isoInputRef = useRef<HTMLInputElement | null>(null);
  const imgInputRef = useRef<HTMLInputElement | null>(null);

  const [osProfile, setOsProfile] = useState<VmOsProfile>('reactos');
  const [customFile, setCustomFile] = useState<File | null>(null);
  const [bootNonce, setBootNonce] = useState(0);
  const [vmStatus, setVmStatus] = useState('Initializing v86 WebAssembly x86 CPU...');
  const [downloadPct, setDownloadPct] = useState<number | null>(null);
  const [mouseLocked, setMouseLocked] = useState(false);
  const [vboxMenu, setVboxMenu] = useState<'machine' | 'devices' | null>(null);
  const [screenSizeText, setScreenSizeText] = useState('800x600');

  useEffect(() => {
    const container = screenRef.current;
    if (!container) return;

    let disposed = false;
    setDownloadPct(null);
    setVmStatus('Starting SeaBIOS & v86 x86 WebAssembly VM...');

    const ramMb =
      osProfile === 'reactos'
        ? 512
        : osProfile === 'custom_iso' || osProfile === 'custom_hda'
          ? setup.tier === 'poor'
            ? 128
            : 512
          : 64;

    // Reset screen_container with pristine text div + canvas for each VM boot
    container.innerHTML = '';
    const textScreen = document.createElement('div');
    textScreen.style.whiteSpace = 'pre';
    textScreen.style.fontFamily = 'monospace';
    textScreen.style.fontSize = '14px';
    textScreen.style.lineHeight = '1.1';
    textScreen.style.color = '#e2e8f0';
    const canvasScreen = document.createElement('canvas');
    canvasScreen.style.display = 'none';
    canvasScreen.style.maxWidth = '100%';
    canvasScreen.style.maxHeight = '100%';
    canvasScreen.style.objectFit = 'contain';
    container.appendChild(textScreen);
    container.appendChild(canvasScreen);

    const options: V86Options = {
      wasm_path: '/v86/v86.wasm',
      screen_container: container,
      bios: { url: '/v86/seabios.bin' },
      vga_bios: { url: '/v86/vgabios.bin' },
      memory_size: ramMb * 1024 * 1024,
      vga_memory_size: 16 * 1024 * 1024,
      autostart: true,
      disable_keyboard: !hasKeyboard,
      disable_mouse: !hasMouse,
      disable_speaker: false,
    };

    if (osProfile === 'reactos') {
      options.acpi = true;
      (options as V86Options & { mac_address_translation?: boolean }).mac_address_translation = true;
      options.net_device = { type: 'virtio' };
      options.initial_state = { url: '/api/v86-asset/reactos_state-v3.bin.zst' };
      options.hda = {
        url: '/api/v86-asset/reactos-v3/.img',
        async: true,
        size: 734003200,
        use_parts: true,
        fixed_chunk_size: 1048576,
      };
    } else if (osProfile === 'win2') {
      options.hda = { url: '/api/v86-asset/windows2.img', async: false };
    } else if (osProfile === 'kolibri') {
      options.fda = { url: '/v86/kolibri.img', async: false };
    } else if (osProfile === 'freedos') {
      options.fda = { url: '/api/v86-asset/freedos722.img', async: false };
    } else if (osProfile === 'custom_iso' && customFile) {
      // Browser File objects are supported directly by v86 runtime loader
      options.cdrom = { buffer: customFile as unknown as ArrayBuffer };
      options.acpi = true;
    } else if (osProfile === 'custom_hda' && customFile) {
      options.hda = { buffer: customFile as unknown as ArrayBuffer };
      options.acpi = true;
    }

    let emulator: V86 | null = null;
    try {
      emulator = new V86(options);
      emuRef.current = emulator;

      emulator.add_listener('download-progress', (e: V86Event['download-progress']) => {
        if (disposed) return;
        if (e.total > 0) {
          const pct = Math.min(100, Math.round((e.loaded / e.total) * 100));
          setDownloadPct(pct);
          const mbLoaded = (e.loaded / (1024 * 1024)).toFixed(1);
          const mbTotal = (e.total / (1024 * 1024)).toFixed(1);
          setVmStatus(`Loading ${e.file_name || 'VM Image'}: ${mbLoaded} / ${mbTotal} MB (${pct}%)`);
        } else {
          setVmStatus(`Fetching ${e.file_name || 'VM Image'}...`);
        }
      });

      emulator.add_listener('download-error', (e: V86Event['download-error']) => {
        if (disposed) return;
        setVmStatus(`Download error (${e.file_name}) — try KolibriOS (Instant Local) or load a local .ISO`);
      });

      emulator.add_listener('emulator-ready', () => {
        if (disposed) return;
        setDownloadPct(null);
        setVmStatus(
          osProfile === 'reactos'
            ? 'Running ReactOS (Open-Source Windows NT x86 OS) · Click screen to capture mouse'
            : osProfile === 'win2'
              ? 'Running Microsoft Windows 2.03 (Real x86 Disk) · Click screen to interact'
              : osProfile === 'kolibri'
                ? 'Running KolibriOS (Real x86 Assembly Desktop) · Click screen to interact'
                : osProfile === 'freedos'
                  ? 'Running FreeDOS (Real x86 DOS) · Type commands'
                  : `Booting ${customFile?.name || 'Custom Disk'} on SeaBIOS...`,
        );
      });

      emulator.add_listener('screen-set-size', ([w, h]: V86Event['screen-set-size']) => {
        if (disposed) return;
        if (w > 0 && h > 0) setScreenSizeText(`${w}x${h}`);
      });

      emulator.add_listener('mouse-enable', (enabled: V86Event['mouse-enable']) => {
        if (!disposed) setMouseLocked(enabled);
      });
    } catch (err) {
      setVmStatus(err instanceof Error ? err.message : 'Failed to start v86 emulator');
    }

    return () => {
      disposed = true;
      if (emuRef.current === emulator) emuRef.current = null;
      try {
        emulator?.destroy();
      } catch {
        // Ignore teardown errors
      }
    };
  }, [osProfile, customFile, bootNonce, hasKeyboard, hasMouse, setup.tier]);

  function handleCustomIso(e: ChangeEvent<HTMLInputElement>): void {
    const file = e.target.files?.[0];
    if (!file) return;
    setCustomFile(file);
    setOsProfile('custom_iso');
    setBootNonce((n) => n + 1);
    setVboxMenu(null);
  }

  function handleCustomImg(e: ChangeEvent<HTMLInputElement>): void {
    const file = e.target.files?.[0];
    if (!file) return;
    setCustomFile(file);
    setOsProfile('custom_hda');
    setBootNonce((n) => n + 1);
    setVboxMenu(null);
  }

  return (
    <div
      data-testid="win10-virtualbox"
      className="relative flex-1 min-h-0 flex flex-col overflow-hidden bg-[#e2e8f0] text-[#0f172a]"
    >
      {/* Hidden local ISO / IMG file pickers for real VirtualBox disk mounting */}
      <input ref={isoInputRef} type="file" accept=".iso" className="hidden" onChange={handleCustomIso} />
      <input ref={imgInputRef} type="file" accept=".img,.bin,.ima" className="hidden" onChange={handleCustomImg} />

      {/* Oracle VM VirtualBox Top Menu Bar */}
      <div className="bg-[#e2e8f0] border-b border-[#94a3b8] px-2.5 py-1 flex flex-wrap items-center justify-between gap-2 text-xs shrink-0 relative z-30">
        <div className="flex flex-wrap items-center gap-1.5">
          <span className="px-1.5 py-0.5 rounded bg-[#0284c7] text-white font-bold text-[10px]">
            📦 Real x86 VirtualBox (v86 Wasm)
          </span>
          <span className="font-semibold text-[#1e293b]">
            {osProfile === 'reactos'
              ? 'ReactOS / Windows NT [Running]'
              : osProfile === 'win2'
                ? 'Windows 2.03 [Running]'
                : osProfile === 'kolibri'
                  ? 'KolibriOS [Running]'
                  : osProfile === 'freedos'
                    ? 'FreeDOS [Running]'
                    : `${customFile?.name || 'Custom OS'} [Running]`}
          </span>
        </div>

        <div className="flex flex-wrap items-center gap-1 relative">
          <button
            type="button"
            onClick={() => setVboxMenu((m) => (m === 'machine' ? null : 'machine'))}
            className="px-2 py-0.5 rounded hover:bg-[#cbd5e1] font-medium cursor-pointer"
          >
            Machine
          </button>
          <button
            type="button"
            onClick={() => setVboxMenu((m) => (m === 'devices' ? null : 'devices'))}
            className="px-2 py-0.5 rounded hover:bg-[#cbd5e1] font-medium cursor-pointer"
          >
            Devices (Mount .ISO)
          </button>
          <button
            type="button"
            onClick={() => {
              if (!hasMouse) return;
              try {
                emuRef.current?.lock_mouse();
              } catch {
                // Pointer lock can only activate on direct user gesture
              }
            }}
            className="px-2 py-0.5 rounded bg-[#0284c7] hover:bg-[#0369a1] text-white font-bold text-[10px] cursor-pointer"
          >
            🖱️ Capture Mouse
          </button>
          <button
            type="button"
            onClick={() => setBootNonce((n) => n + 1)}
            className="px-2 py-0.5 rounded bg-[#cbd5e1] hover:bg-[#94a3b8] font-bold text-[10px] cursor-pointer"
          >
            🔄 Reset VM
          </button>

          {vboxMenu === 'machine' && (
            <div className="absolute right-0 top-7 w-60 bg-white border border-[#94a3b8] shadow-xl py-1 z-50 text-xs">
              <button
                type="button"
                onClick={() => {
                  // Send Ctrl+Alt+Del scancodes (0x1D, 0x38, 0x53 and break codes)
                  emuRef.current?.keyboard_send_scancodes([0x1d, 0x38, 0xe0, 0x53, 0xe0, 0xd3, 0xb8, 0x9d]);
                  setVboxMenu(null);
                }}
                className="w-full text-left px-3 py-1.5 hover:bg-[#e0f2fe] cursor-pointer"
              >
                ⌨️ Insert Ctrl+Alt+Del
              </button>
              <button
                type="button"
                onClick={() => {
                  setBootNonce((n) => n + 1);
                  setVboxMenu(null);
                }}
                className="w-full text-left px-3 py-1.5 hover:bg-[#e0f2fe] cursor-pointer"
              >
                🔄 Cold Reset VM (Reboot SeaBIOS)
              </button>
              <button
                type="button"
                onClick={() => {
                  setVboxMenu(null);
                  onSwitchToWebsiteOnly();
                }}
                className="w-full text-left px-3 py-1.5 hover:bg-[#e0f2fe] cursor-pointer"
              >
                🌐 Switch to Website Only (Chrome)
              </button>
              <button
                type="button"
                onClick={onCloseComputer}
                className="w-full text-left px-3 py-1.5 hover:bg-[#fee2e2] text-[#b91c1c] cursor-pointer"
              >
                ⏻ Power Off Machine
              </button>
            </div>
          )}

          {vboxMenu === 'devices' && (
            <div className="absolute right-0 top-7 w-64 bg-white border border-[#94a3b8] shadow-xl py-1.5 px-2 z-50 text-xs space-y-1">
              <div className="px-1 font-bold text-[#0f172a]">Boot Real x86 OS / Disk Image</div>
              <button
                type="button"
                onClick={() => {
                  setOsProfile('reactos');
                  setBootNonce((n) => n + 1);
                  setVboxMenu(null);
                }}
                className="w-full text-left px-2 py-1 rounded hover:bg-[#e0f2fe] cursor-pointer"
              >
                🪟 ReactOS (Real Windows NT OS)
              </button>
              <button
                type="button"
                onClick={() => {
                  setOsProfile('win2');
                  setBootNonce((n) => n + 1);
                  setVboxMenu(null);
                }}
                className="w-full text-left px-2 py-1 rounded hover:bg-[#e0f2fe] cursor-pointer"
              >
                🪟 Windows 2.03 (Real Microsoft Disk)
              </button>
              <button
                type="button"
                onClick={() => {
                  setOsProfile('kolibri');
                  setBootNonce((n) => n + 1);
                  setVboxMenu(null);
                }}
                className="w-full text-left px-2 py-1 rounded hover:bg-[#e0f2fe] cursor-pointer"
              >
                💿 KolibriOS (Instant Local GUI)
              </button>
              <button
                type="button"
                onClick={() => {
                  setOsProfile('freedos');
                  setBootNonce((n) => n + 1);
                  setVboxMenu(null);
                }}
                className="w-full text-left px-2 py-1 rounded hover:bg-[#e0f2fe] cursor-pointer"
              >
                💾 FreeDOS 1.2 (Real x86 DOS)
              </button>
              <hr className="border-[#e2e8f0]" />
              <button
                type="button"
                onClick={() => isoInputRef.current?.click()}
                className="w-full text-left px-2 py-1 rounded bg-[#f1f5f9] hover:bg-[#bae6fd] font-bold cursor-pointer"
              >
                📀 Mount Local .ISO (CD/DVD)...
              </button>
              <button
                type="button"
                onClick={() => imgInputRef.current?.click()}
                className="w-full text-left px-2 py-1 rounded bg-[#f1f5f9] hover:bg-[#bae6fd] font-bold cursor-pointer"
              >
                💽 Mount Local .IMG (Hard Disk)...
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Quick OS Switcher + Honest Hardware Note */}
      <div className="bg-[#f8fafc] border-b border-[#cbd5e1] px-2.5 py-1 flex flex-wrap items-center justify-between gap-2 text-[11px]">
        <div className="flex flex-wrap items-center gap-1">
          {(
            [
              { id: 'reactos', label: '🪟 ReactOS (WinNT)' },
              { id: 'win2', label: '🪟 Windows 2.03' },
              { id: 'kolibri', label: '💿 KolibriOS (Fast)' },
              { id: 'freedos', label: '💾 FreeDOS' },
            ] as const
          ).map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => {
                setOsProfile(item.id);
                setBootNonce((n) => n + 1);
              }}
              className="px-2 py-0.5 rounded border font-bold cursor-pointer"
              style={{
                backgroundColor: osProfile === item.id ? '#0284c7' : '#ffffff',
                borderColor: osProfile === item.id ? '#0369a1' : '#cbd5e1',
                color: osProfile === item.id ? '#ffffff' : '#334155',
              }}
            >
              {item.label}
            </button>
          ))}
          <button
            type="button"
            onClick={() => isoInputRef.current?.click()}
            className="px-2 py-0.5 rounded border border-[#64748b] bg-[#ffffff] hover:bg-[#e2e8f0] font-bold text-[#0f172a] cursor-pointer"
          >
            📀 Load .ISO
          </button>
        </div>

        <span className="text-[10px] text-[#475569]">
          Real 32-bit x86 Wasm CPU (Windows 10 x64 requires native KVM/VirtualBox + Microsoft ISO).
        </span>
      </div>

      {/* Peripheral warning if Keyboard or Mouse not crafted */}
      {(!hasKeyboard || !hasMouse) && (
        <div className="px-3 py-1.5 bg-[#451a03] border-b border-[#f59e0b]/60 flex flex-wrap items-center justify-between gap-2">
          <div className="font-mono-hud text-xs text-[#fef3c7]">
            ⚠️ USB Passthrough locked: Craft Keyboard & Optical Mouse in Workbench to control the VM!
          </div>
          <button
            type="button"
            onClick={onOpenCrafting}
            className="px-2.5 py-0.5 bg-[#f59e0b] text-[#06080b] font-mono-hud text-[11px] font-bold rounded cursor-pointer"
          >
            🔨 CRAFT PERIPHERALS
          </button>
        </div>
      )}

      {/* Download / Boot Progress Bar */}
      {downloadPct !== null && (
        <div className="h-1.5 w-full bg-[#cbd5e1]">
          <div
            className="h-full bg-[#0284c7] transition-all duration-150"
            style={{ width: `${downloadPct}%` }}
          />
        </div>
      )}

      {/* Real v86 VGA / Text-Mode Hardware Display */}
      <div
        className="flex-1 min-h-0 bg-black flex items-center justify-center overflow-auto p-2 cursor-crosshair"
        onClick={() => {
          setVboxMenu(null);
          if (hasMouse) {
            try {
              emuRef.current?.lock_mouse();
            } catch {
              // Ignore if browser rejects pointer lock
            }
          }
        }}
      >
        <div
          ref={screenRef}
          data-testid="v86-screen-container"
          className="flex items-center justify-center max-w-full max-h-full"
        />
      </div>

      {/* VirtualBox Bottom Hardware Status Bar */}
      <div className="bg-[#e2e8f0] border-t border-[#94a3b8] px-3 py-1 flex flex-wrap items-center justify-between gap-2 font-mono-hud text-[10px] text-[#334155] shrink-0">
        <span className="truncate font-semibold text-[#0f172a]">{vmStatus}</span>
        <div className="flex items-center gap-3 shrink-0">
          <span>VGA: {screenSizeText}</span>
          <span>USB KB: {hasKeyboard ? 'ON' : 'OFF'}</span>
          <span>Mouse: {mouseLocked ? 'CAPTURED (ESC)' : hasMouse ? 'READY' : 'OFF'}</span>
          <span>Rig: {setup.badge}</span>
        </div>
      </div>
    </div>
  );
};
