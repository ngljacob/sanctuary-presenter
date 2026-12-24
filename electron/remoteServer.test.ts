import fs from 'fs';
import os from 'os';
import path from 'path';
import { afterEach, describe, expect, it } from 'vitest';
import { PhoneRemoteServer, RemoteCommand } from './remoteServer';

describe('PhoneRemoteServer (local Wi-Fi phone controller)', () => {
  let server: PhoneRemoteServer | null = null;
  let tempFile: string | null = null;

  afterEach(async () => {
    if (server) {
      await server.stop();
      server = null;
    }
    if (tempFile && fs.existsSync(tempFile)) {
      fs.unlinkSync(tempFile);
      tempFile = null;
    }
  });

  it('starts cleanly, generates a QR code data URL, enforces PIN auth, proxies local TV/Monitor media, and forwards commands', async () => {
    const received: RemoteCommand[] = [];
    server = new PhoneRemoteServer({
      onCommand: (cmd) => received.push(cmd),
      onStatusChange: () => {},
    });

    const status = await server.start(0);
    expect(status.running).toBe(true);
    expect(status.port).toBeGreaterThan(0);
    expect(status.pin).toMatch(/^\d{4}$/);
    expect(status.qrDataUrl).toMatch(/^data:image\/png;base64,/);

    const base = `http://127.0.0.1:${status.port}`;

    // Mobile remote HTML loads cleanly with both TV and Monitor screens
    const htmlResp = await fetch(`${base}/`);
    expect(htmlResp.status).toBe(200);
    const html = await htmlResp.text();
    expect(html).toContain('SANCTUARY REMOTE');
    expect(html).toContain('TV (CONGREGATION)');
    expect(html).toContain('MONITOR');

    // API rejects missing or wrong PIN with 401
    const unauthResp = await fetch(`${base}/api/state`);
    expect(unauthResp.status).toBe(401);

    const wrongPinResp = await fetch(`${base}/api/command?pin=0000`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'NEXT_SLIDE' }),
    });
    expect(wrongPinResp.status).toBe(401);
    expect(received.length).toBe(0);

    // Create a tiny temp image file referenced via sanctuary-media://
    tempFile = path.join(os.tmpdir(), `sanctuary-remote-test-${Date.now()}.png`);
    const sampleBytes = Buffer.from('SANCTUARY_MEDIA_OK');
    fs.writeFileSync(tempFile, sampleBytes);
    const mediaUrl = `sanctuary-media://local?path=${encodeURIComponent(tempFile)}`;

    // Authorized state & command succeed, including TV + Monitor previews
    server.updateState({
      churchName: 'Redeemed Community Baptist Church',
      emergency: 'none',
      isPlaying: false,
      choirClickerEnabled: false,
      activeRoute: 'both',
      liveItemId: 'svc-message',
      liveSlideIndex: 0,
      liveItemTitle: 'Message',
      liveSlideLabel: 'Title',
      liveHeading: 'Sunday Message',
      liveLines: ['1 John 1:5'],
      liveIsVideo: false,
      liveIsChoir: false,
      tvPreview: {
        kind: 'image',
        badge: 'LIVE',
        itemTitle: 'Message',
        slideLabel: 'Slide 1',
        lines: [],
        backgroundCss: '#000',
        textColor: '#fff',
        accentColor: '#d9a441',
        mutedTextColor: '#94a3b8',
        headingFontCss: 'Georgia, serif',
        bodyFontCss: 'sans-serif',
        textShadowCss: 'none',
        imageUrl: mediaUrl,
      },
      monitorPreview: {
        kind: 'choir-video',
        badge: 'Choir Video',
        itemTitle: 'Season of Light',
        slideLabel: 'V1',
        lines: [],
        backgroundCss: '#000',
        textColor: '#fff',
        accentColor: '#d9a441',
        mutedTextColor: '#94a3b8',
        headingFontCss: 'Georgia, serif',
        bodyFontCss: 'sans-serif',
        textShadowCss: 'none',
        videoUrl: mediaUrl,
      },
      activeItemSlides: [{ index: 0, label: 'Title', preview: 'Sunday Message' }],
      items: [],
      program: [],
    });

    const stateResp = await fetch(`${base}/api/state?pin=${status.pin}`);
    expect(stateResp.status).toBe(200);
    const stateJson = (await stateResp.json()) as {
      churchName: string;
      liveHeading: string;
      tvPreview?: { imageUrl?: string };
      monitorPreview?: { badge?: string; videoUrl?: string };
    };
    expect(stateJson.churchName).toBe('Redeemed Community Baptist Church');
    expect(stateJson.liveHeading).toBe('Sunday Message');
    expect(stateJson.tvPreview?.imageUrl).toMatch(/^\/api\/media\?id=/);
    expect(stateJson.monitorPreview?.badge).toBe('Choir Video');

    // Local media proxy requires PIN and serves bytes cleanly
    const proxiedPath = stateJson.tvPreview!.imageUrl!;
    const mediaUnauth = await fetch(`${base}${proxiedPath}`);
    expect(mediaUnauth.status).toBe(401);
    const mediaAuth = await fetch(`${base}${proxiedPath}&pin=${status.pin}`);
    expect(mediaAuth.status).toBe(200);
    expect(await mediaAuth.text()).toBe('SANCTUARY_MEDIA_OK');

    const cmdResp = await fetch(`${base}/api/command?pin=${status.pin}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ type: 'SET_OUTPUT_ROUTE', route: 'monitor' }),
    });
    expect(cmdResp.status).toBe(200);
    expect(received).toEqual([{ type: 'SET_OUTPUT_ROUTE', route: 'monitor' }]);
  });
});
