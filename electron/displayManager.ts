import { BrowserWindow, screen, Display } from 'electron';
import path from 'path';
import { DisplayAssignments, DisplayInfo, DisplayStatus, OutputRole } from './types';

export class DisplayManager {
  private outputWindows: Record<OutputRole, BrowserWindow | null> = {
    tv: null,
    monitor: null,
  };
  private identifyWindows: BrowserWindow[] = [];
  private identifyTimer: NodeJS.Timeout | null = null;
  private assignments: DisplayAssignments = {
    tvDisplayId: null,
    monitorDisplayId: null,
    windowedPreview: false,
  };
  private onStatusChange: (status: DisplayStatus) => void;
  private getOutputUrl: (role: OutputRole) => string;
  private preloadPath: string;
  private isShuttingDown = false;

  constructor(options: {
    preloadPath: string;
    getOutputUrl: (role: OutputRole) => string;
    onStatusChange: (status: DisplayStatus) => void;
  }) {
    this.preloadPath = options.preloadPath;
    this.getOutputUrl = options.getOutputUrl;
    this.onStatusChange = options.onStatusChange;

    this.autoAssignDisplays();
    this.attachScreenListeners();
  }

  private attachScreenListeners(): void {
    const handleDisplayChange = () => {
      this.reconcileAssignments();
      this.repositionOpenOutputs();
      this.emitStatus();
    };

    screen.on('display-added', handleDisplayChange);
    screen.on('display-removed', handleDisplayChange);
    screen.on('display-metrics-changed', handleDisplayChange);
  }

  private getSortedDisplays(): Display[] {
    const primaryId = screen.getPrimaryDisplay().id;
    return [...screen.getAllDisplays()].sort((a, b) => {
      if (a.id === primaryId) return -1;
      if (b.id === primaryId) return 1;
      if (a.bounds.x !== b.bounds.x) return a.bounds.x - b.bounds.x;
      return a.bounds.y - b.bounds.y;
    });
  }

  public getDisplayInfos(): DisplayInfo[] {
    const primaryId = screen.getPrimaryDisplay().id;
    return this.getSortedDisplays().map((d, idx) => {
      const isPrimary = d.id === primaryId;
      const rawLabel = d.label && d.label.trim().length > 0 ? d.label.trim() : `Display ${idx + 1}`;
      return {
        id: d.id,
        index: idx + 1,
        label: isPrimary ? `${rawLabel} (Primary)` : rawLabel,
        isPrimary,
        bounds: { ...d.bounds },
        scaleFactor: d.scaleFactor,
      };
    });
  }

  private autoAssignDisplays(): void {
    const primaryId = screen.getPrimaryDisplay().id;
    const externals = this.getSortedDisplays().filter((d) => d.id !== primaryId);

    if (externals.length >= 2) {
      this.assignments = {
        tvDisplayId: externals[0].id,
        monitorDisplayId: externals[1].id,
        windowedPreview: false,
      };
    } else if (externals.length === 1) {
      this.assignments = {
        tvDisplayId: externals[0].id,
        monitorDisplayId: null,
        windowedPreview: false,
      };
    } else {
      // Single-display laptop: default to windowed preview outputs so operator can test safely
      this.assignments = {
        tvDisplayId: null,
        monitorDisplayId: null,
        windowedPreview: true,
      };
    }
  }

  private reconcileAssignments(): void {
    const validIds = new Set(screen.getAllDisplays().map((d) => d.id));
    const primaryId = screen.getPrimaryDisplay().id;
    const externals = this.getSortedDisplays().filter((d) => d.id !== primaryId);

    if (this.assignments.tvDisplayId !== null && !validIds.has(this.assignments.tvDisplayId)) {
      this.assignments.tvDisplayId = externals[0]?.id ?? null;
    }
    if (
      this.assignments.monitorDisplayId !== null &&
      !validIds.has(this.assignments.monitorDisplayId)
    ) {
      this.assignments.monitorDisplayId =
        externals.find((d) => d.id !== this.assignments.tvDisplayId)?.id ?? null;
    }

    // If new external displays were plugged in while unassigned, adopt them automatically
    if (this.assignments.tvDisplayId === null && externals.length >= 1) {
      this.assignments.tvDisplayId = externals[0].id;
      this.assignments.windowedPreview = false;
    }
    if (this.assignments.monitorDisplayId === null && externals.length >= 2) {
      const candidate = externals.find((d) => d.id !== this.assignments.tvDisplayId);
      if (candidate) {
        this.assignments.monitorDisplayId = candidate.id;
      }
    }
  }

  public getStatus(): DisplayStatus {
    return {
      displays: this.getDisplayInfos(),
      assignments: { ...this.assignments },
      outputsActive: {
        tv: this.isWindowAlive(this.outputWindows.tv),
        monitor: this.isWindowAlive(this.outputWindows.monitor),
      },
      isElectron: true,
    };
  }

  private isWindowAlive(win: BrowserWindow | null): boolean {
    return Boolean(win && !win.isDestroyed());
  }

  private emitStatus(): void {
    this.onStatusChange(this.getStatus());
  }

  public setAssignments(partial: Partial<DisplayAssignments>): DisplayStatus {
    this.assignments = {
      ...this.assignments,
      ...partial,
    };

    // Prevent both outputs from colliding on the exact same physical display
    if (
      partial.tvDisplayId !== undefined &&
      partial.tvDisplayId !== null &&
      partial.tvDisplayId === this.assignments.monitorDisplayId
    ) {
      this.assignments.monitorDisplayId = null;
    } else if (
      partial.monitorDisplayId !== undefined &&
      partial.monitorDisplayId !== null &&
      partial.monitorDisplayId === this.assignments.tvDisplayId
    ) {
      this.assignments.tvDisplayId = null;
    }

    this.repositionOpenOutputs();
    this.emitStatus();
    return this.getStatus();
  }

  public swapDisplays(): DisplayStatus {
    const prevTv = this.assignments.tvDisplayId;
    this.assignments.tvDisplayId = this.assignments.monitorDisplayId;
    this.assignments.monitorDisplayId = prevTv;
    this.repositionOpenOutputs();
    this.emitStatus();
    return this.getStatus();
  }

  public setOutputsLive(active: boolean): DisplayStatus {
    if (active) {
      this.openOutput('tv');
      this.openOutput('monitor');
    } else {
      this.closeOutput('tv');
      this.closeOutput('monitor');
    }
    this.emitStatus();
    return this.getStatus();
  }

  public toggleSingleOutput(role: OutputRole, active: boolean): DisplayStatus {
    if (active) {
      this.openOutput(role);
    } else {
      this.closeOutput(role);
    }
    this.emitStatus();
    return this.getStatus();
  }

  private getAssignedDisplay(role: OutputRole): Display | null {
    if (this.assignments.windowedPreview) return null;
    const targetId = role === 'tv' ? this.assignments.tvDisplayId : this.assignments.monitorDisplayId;
    if (targetId === null) return null;
    return screen.getAllDisplays().find((d) => d.id === targetId) ?? null;
  }

  private openOutput(role: OutputRole): void {
    const existing = this.outputWindows[role];
    if (this.isWindowAlive(existing)) {
      this.applyWindowGeometry(role, existing!);
      existing!.showInactive();
      return;
    }

    const display = this.getAssignedDisplay(role);
    const primary = screen.getPrimaryDisplay();

    // If no physical display is assigned and windowedPreview is off, open a preview window
    // rather than silently doing nothing so the operator always gets predictable feedback.
    const isPhysicalFullscreen = Boolean(display && !this.assignments.windowedPreview);

    const previewWidth = 640;
    const previewHeight = 360;
    const previewX = Math.max(
      primary.workArea.x + 24,
      primary.workArea.x + primary.workArea.width - previewWidth - 28
    );
    const previewY =
      role === 'tv'
        ? primary.workArea.y + 28
        : primary.workArea.y + 28 + previewHeight + 48;

    const win = new BrowserWindow({
      x: isPhysicalFullscreen ? display!.bounds.x : previewX,
      y: isPhysicalFullscreen ? display!.bounds.y : previewY,
      width: isPhysicalFullscreen ? display!.bounds.width : previewWidth,
      height: isPhysicalFullscreen ? display!.bounds.height : previewHeight,
      title: role === 'tv' ? 'Sanctuary — TV (Congregation)' : 'Sanctuary — Monitor (Choir)',
      backgroundColor: '#000000',
      frame: !isPhysicalFullscreen,
      resizable: !isPhysicalFullscreen,
      movable: !isPhysicalFullscreen,
      minimizable: !isPhysicalFullscreen,
      maximizable: !isPhysicalFullscreen,
      skipTaskbar: isPhysicalFullscreen,
      focusable: !isPhysicalFullscreen,
      autoHideMenuBar: true,
      show: false,
      webPreferences: {
        preload: this.preloadPath,
        contextIsolation: true,
        nodeIntegration: false,
      },
    });

    if (isPhysicalFullscreen) {
      win.setAlwaysOnTop(true, 'screen-saver');
      win.setVisibleOnAllWorkspaces(true, { visibleOnFullScreen: true });

      const keepOutputLockedOnTop = () => {
        if (this.isShuttingDown || this.outputWindows[role] !== win || win.isDestroyed()) {
          return;
        }
        const currentDisplay = this.getAssignedDisplay(role) ?? display;
        if (win.isMinimized()) {
          win.restore();
        }
        if (currentDisplay) {
          win.setBounds(currentDisplay.bounds);
        }
        win.setAlwaysOnTop(true, 'screen-saver');
        if (!win.isVisible()) {
          win.showInactive();
        }
      };

      // Prevent Win+D ("Show Desktop"), Alt+Tab, or other apps from hiding or covering the church TV / Monitor
      win.on('minimize', keepOutputLockedOnTop);
      win.on('hide', keepOutputLockedOnTop);
      win.on('blur', () => {
        if (!this.isShuttingDown && this.outputWindows[role] === win && !win.isDestroyed()) {
          win.setAlwaysOnTop(true, 'screen-saver');
        }
      });
    }

    win.once('ready-to-show', () => {
      if (!win.isDestroyed()) {
        if (isPhysicalFullscreen) {
          win.setBounds(display!.bounds);
        }
        win.showInactive();
      }
    });

    win.on('closed', () => {
      this.outputWindows[role] = null;
      if (!this.isShuttingDown) {
        this.emitStatus();
      }
    });

    this.outputWindows[role] = win;
    void win.loadURL(this.getOutputUrl(role));
  }

  private closeOutput(role: OutputRole): void {
    const win = this.outputWindows[role];
    if (this.isWindowAlive(win)) {
      win!.destroy();
    }
    this.outputWindows[role] = null;
  }

  private applyWindowGeometry(role: OutputRole, win: BrowserWindow): void {
    const display = this.getAssignedDisplay(role);
    const shouldBePhysical = Boolean(display && !this.assignments.windowedPreview);
    const currentlyFrameless = !win.isResizable();

    // If switching between physical fullscreen and windowed preview, recreate cleanly
    if (shouldBePhysical !== currentlyFrameless) {
      this.closeOutput(role);
      this.openOutput(role);
      return;
    }

    if (shouldBePhysical && display) {
      win.setBounds(display.bounds);
    }
  }

  private repositionOpenOutputs(): void {
    (['tv', 'monitor'] as OutputRole[]).forEach((role) => {
      const win = this.outputWindows[role];
      if (this.isWindowAlive(win)) {
        this.applyWindowGeometry(role, win!);
      }
    });
  }

  public broadcastToOutputs(channel: string, payload: unknown): void {
    (['tv', 'monitor'] as OutputRole[]).forEach((role) => {
      const win = this.outputWindows[role];
      if (this.isWindowAlive(win)) {
        win!.webContents.send(channel, payload);
      }
    });
  }

  public identifyDisplays(): void {
    this.clearIdentifyWindows();

    const infos = this.getDisplayInfos();
    for (const info of infos) {
      let roleLabel = 'Unassigned';
      let accent = '#94A3B8';
      if (info.id === this.assignments.tvDisplayId) {
        roleLabel = 'TV — Congregation';
        accent = '#EF4444';
      } else if (info.id === this.assignments.monitorDisplayId) {
        roleLabel = 'Monitor — Choir';
        accent = '#38BDF8';
      } else if (info.isPrimary) {
        roleLabel = 'Operator Screen';
        accent = '#D9A441';
      }

      const w = 420;
      const h = 230;
      const x = Math.round(info.bounds.x + (info.bounds.width - w) / 2);
      const y = Math.round(info.bounds.y + (info.bounds.height - h) / 2);

      const overlay = new BrowserWindow({
        x,
        y,
        width: w,
        height: h,
        frame: false,
        transparent: false,
        backgroundColor: '#0F1115',
        alwaysOnTop: true,
        skipTaskbar: true,
        focusable: false,
        resizable: false,
        movable: false,
      });

      const html = `<!doctype html>
      <html>
        <head><meta charset="utf-8" /></head>
        <body style="margin:0;height:100vh;display:flex;flex-direction:column;align-items:center;justify-content:center;background:#0F1115;color:#F8FAFC;font-family:system-ui,-apple-system,sans-serif;border:3px solid ${accent};box-sizing:border-box;">
          <div style="font-size:74px;font-weight:800;line-height:1;color:${accent};">${info.index}</div>
          <div style="font-size:20px;font-weight:700;margin-top:8px;">${roleLabel}</div>
          <div style="font-size:13px;color:#94A3B8;margin-top:6px;">${info.label} · ${info.bounds.width}×${info.bounds.height}</div>
        </body>
      </html>`;

      void overlay.loadURL(`data:text/html;charset=utf-8,${encodeURIComponent(html)}`);
      this.identifyWindows.push(overlay);
    }

    this.identifyTimer = setTimeout(() => {
      this.clearIdentifyWindows();
    }, 2800);
  }

  private clearIdentifyWindows(): void {
    if (this.identifyTimer) {
      clearTimeout(this.identifyTimer);
      this.identifyTimer = null;
    }
    for (const win of this.identifyWindows) {
      if (!win.isDestroyed()) {
        win.destroy();
      }
    }
    this.identifyWindows = [];
  }

  public dispose(): void {
    this.isShuttingDown = true;
    this.clearIdentifyWindows();
    this.closeOutput('tv');
    this.closeOutput('monitor');
  }
}

export function getPreloadPath(): string {
  return path.join(__dirname, 'preload.js');
}
