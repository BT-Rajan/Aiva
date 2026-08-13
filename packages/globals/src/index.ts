import { Settings } from './settings';

class AivaGlobal {
  // 私有静态实例
  private static instance: AivaGlobal;

  #id = Date.now();

  // 私有数据存储 Map
  private dataMap: Map<string, any>;

  // 私有构造函数，防止外部 new
  private constructor(initData?: Record<string, any>) {
    this.dataMap = new Map();
    if (initData) {
      for (const [key, value] of Object.entries(initData)) {
        this.dataMap.set(key, value);
      }
    }
  }

  // 获取单例实例
  public static getInstance(initData?: Record<string, any>): AivaGlobal {
    if (!AivaGlobal.instance) {
      AivaGlobal.instance = new AivaGlobal(initData);
    }
    return AivaGlobal.instance;
  }

  // 设置数据
  public set(key: string, value: any): void {
    this.dataMap.set(key, value);
  }

  // 获取数据，找不到返回 undefined
  public get<T = any>(key: string): T | undefined {
    return this.dataMap.get(key);
  }

  // 判断是否存在某个 key
  public has(key: string): boolean {
    return this.dataMap.has(key);
  }

  // 删除某个 key
  public delete(key: string): boolean {
    return this.dataMap.delete(key);
  }

  // 清空所有数据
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
