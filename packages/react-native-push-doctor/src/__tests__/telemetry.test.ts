import type { TelemetryEvent } from '../contract';
import {
  configureTelemetry,
  emitTelemetry,
  flushTelemetry,
  telemetryEnabled,
} from '../telemetry';

const endpoint = 'https://telemetry.example/events';
const event: TelemetryEvent = {
  type: 'fix-attempt',
  intentId: 'test.intent',
  makerKey: null,
  rom: 'android',
  romVersion: '14',
  sdk: 34,
  outcome: 'opened',
  datasetVersion: '0.1.0',
  libraryVersion: '0.1.0',
};

describe('opt-in telemetry', () => {
  const originalFetch = global.fetch;
  const send = jest.fn();

  beforeEach(() => {
    jest.useFakeTimers();
    global.fetch = send.mockReset();
  });

  afterEach(() => {
    configureTelemetry(null);
    // Let any pending timeout clear the module's timer handle.
    jest.runOnlyPendingTimers();
    jest.useRealTimers();
    global.fetch = originalFetch;
  });

  it('keeps an empty configuration disabled', () => {
    configureTelemetry({});
    expect(telemetryEnabled()).toBe(false);
  });

  it('isolates a throwing callback without blocking delivery', async () => {
    const onEvent = jest.fn(() => {
      throw new Error('callback failed');
    });
    send.mockResolvedValueOnce({ ok: true });
    configureTelemetry({ endpoint, onEvent });
    expect(() => emitTelemetry(event)).not.toThrow();
    expect(onEvent).toHaveBeenCalledWith(event);
    await expect(flushTelemetry()).resolves.toBe(1);
  });

  it('resolves to zero when the request rejects', async () => {
    send.mockRejectedValueOnce(new Error('offline'));
    configureTelemetry({ endpoint });
    emitTelemetry(event);
    await expect(flushTelemetry()).resolves.toBe(0);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('resolves to zero for a non-OK response', async () => {
    send.mockResolvedValueOnce({ ok: false });
    configureTelemetry({ endpoint });
    emitTelemetry(event);
    await expect(flushTelemetry()).resolves.toBe(0);
    expect(send).toHaveBeenCalledTimes(1);
  });

  it('sends the queued batch after two seconds without a manual flush', () => {
    send.mockResolvedValueOnce({ ok: true });
    configureTelemetry({ endpoint });
    emitTelemetry(event);
    jest.advanceTimersByTime(1999);
    expect(send).not.toHaveBeenCalled();
    jest.advanceTimersByTime(1);
    expect(send).toHaveBeenCalledTimes(1);
    expect(send).toHaveBeenCalledWith(
      endpoint,
      expect.objectContaining({ body: JSON.stringify([event]) })
    );
  });

  it('drops queued events on opt-out, even if re-enabled before the timer fires', async () => {
    configureTelemetry({ endpoint });
    emitTelemetry(event);
    configureTelemetry(null);
    configureTelemetry({ endpoint });
    jest.advanceTimersByTime(2000);
    await expect(flushTelemetry()).resolves.toBe(0);
    expect(send).not.toHaveBeenCalled();
  });
});
