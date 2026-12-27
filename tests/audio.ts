import type { Page } from '@playwright/test';

/// Measure what reaches the loudspeaker. Call it before the page is opened
export const meter = (page: Page) => page.addInitScript(() => {
  const connect = AudioNode.prototype.connect as any;
  const analysers = new Map<BaseAudioContext, AnalyserNode>();
  (AudioNode.prototype as any).connect = function (this: AudioNode, target: any, ...rest: any[]) {
    if (target instanceof AudioDestinationNode && !(this.context instanceof OfflineAudioContext)) {
      if (!analysers.has(this.context))
        analysers.set(this.context, this.context.createAnalyser());
      connect.call(this, analysers.get(this.context));
    }
    return connect.call(this, target, ...rest);
  };
  (window as any).peak = () => Math.max(0, ...[...analysers.values()].filter(a => a.context.state === 'running').map(a => {
    const samples = new Float32Array(a.fftSize);
    a.getFloatTimeDomainData(samples);
    return Math.max(...samples);
  }));
});

export const peak = (page: Page): Promise<number> => page.evaluate(() => (window as any).peak());
