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
  const running = () => [...analysers.values()].filter(a => a.context.state === 'running');
  const samples = (a: AnalyserNode) => {
    const data = new Float32Array(a.fftSize);
    a.getFloatTimeDomainData(data);
    return data;
  };
  (window as any).peak = () => Math.max(0, ...running().map(a => Math.max(...samples(a))));
  (window as any).lowest = () => Math.min(0, ...running().map(a => Math.min(...samples(a))));
  (window as any).pitch = () => {
    const [a] = running();
    if (!a)
      return 0;
    a.fftSize = 16384;
    const levels = new Float32Array(a.frequencyBinCount);
    a.getFloatFrequencyData(levels);
    return levels.indexOf(Math.max(...levels)) * a.context.sampleRate / a.fftSize;
  };
  (window as any).contexts = () => [...analysers.keys()].filter(context => context.state !== 'closed').length;

  const workers = new Set<Worker>();
  window.Worker = class extends Worker {
    constructor(...args: ConstructorParameters<typeof Worker>) {
      super(...args);
      workers.add(this);
    }
    terminate() {
      workers.delete(this);
      super.terminate();
    }
  };
  (window as any).workers = () => workers.size;
});

const measure = (name: string) => (page: Page): Promise<number> => page.evaluate(name => (window as any)[name](), name);
export const peak = measure('peak');
export const lowest = measure('lowest');
/// frequency of the loudest tone in Hz
export const pitch = measure('pitch');
/// number of audio contexts that are not closed
export const contexts = measure('contexts');
/// number of running decoders
export const workers = measure('workers');
