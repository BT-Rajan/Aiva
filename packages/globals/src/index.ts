import { Settings } from './settings';

class AivaGlobal {
  private static instance: AivaGlobal;

  #id = Date.now();

  private dataMap: Map<string, any>;

  private constructor(initData?: Record<string, any>) {
    this.dataMap = new Map();
    if (initData) {
      for (const [key, value] of Object.entries(initData)) {
        this.dataMap.set(key, value);
      }
    }
  }

  public static getInstance(initData?: Record<string, any>): AivaGlobal {
    if (!AivaGlobal.instance) {
      AivaGlobal.instance = new AivaGlobal(initData);
    }
    return AivaGlobal.instance;
  }

  public set(key: string, value: any): void {
    this.dataMap.set(key, value);
  }

  public get<T = any>(key: string): T | undefined {
    return this.dataMap.get(key);
  }

  public has(key: string): boolean {
    return this.dataMap.has(key);
  }

  public delete(key: string): boolean {
    return this.dataMap.delete(key);
  }

  public clear(): void {
    this.dataMap.clear();
  }

  public toJSON(): Record<string, any> {
    return { ...Object.fromEntries([...this.dataMap.entries()].filter(([key]) => key !== 'PRESETS')), id: this.#id };
  }

  static set settings(settings: Settings) {
    AivaGlobal.getInstance().set('settings', settings);
  }
  static get settings(): Settings {
    return AivaGlobal.getInstance().get('settings')!;
  }
}

export default AivaGlobal;

export type { Settings };
