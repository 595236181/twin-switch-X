// 后台任务 → 界面的事件桥。
//
// 背景：自动签到（启动 8 秒 / 每 10 分钟定时）和积分快照（默认每小时）都在
// Rust 后台循环里跑，跑完只写磁盘缓存。界面此前全靠「进页面时拉一次」，
// 于是页面一直开着数字就永远是旧的 —— 后台明明刷新了，用户只能手动点刷新。
// 后端现在跑完会 emit 下面两个事件，这里把订阅收敛成一处，组件卸载自动退订。
//
// ⚠️ `listen()` 是异步的：注册完成前组件若已卸载（React StrictMode 首轮清理），
// 必须把拿到的退订立刻调用，否则监听器泄漏 —— 与 TraeCleanupPage 等页面
// 处理进度事件时踩过的坑相同。

import { listen } from "@tauri-apps/api/event";

/** 后台积分快照 / 签到入账后发出；载荷 `{ reason }`，订阅方直接重拉即可。 */
export const EV_CREDITS_UPDATED = "credits-updated";

/** 后台自动签到真的执行了平台后发出；载荷是 `maybe_run` 的返回。 */
export const EV_AUTO_CHECKIN_RESULT = "auto-checkin-result";

export interface CreditsUpdatedPayload {
  reason: string;
}

export interface AutoCheckinResultPayload {
  ran: string[];
  skipped: string[];
  // 后端 `auto_checkin::state()` 的返回，消费方按 AutoCheckinState 断言。
  state: unknown;
}

function subscribe<T>(event: string, fn: (payload: T) => void): () => void {
  let un: (() => void) | null = null;
  let disposed = false;
  void listen<T>(event, (e) => fn(e.payload))
    .then((u) => {
      if (disposed) u();
      else un = u;
    })
    .catch(() => {
      // 事件系统不可用（纯浏览器 dev）：静默，功能退化为「进页面才刷新」
    });
  return () => {
    disposed = true;
    un?.();
  };
}

/** 订阅「积分已被后台刷新」。返回退订函数。 */
export function onCreditsUpdated(fn: (p: CreditsUpdatedPayload) => void): () => void {
  return subscribe(EV_CREDITS_UPDATED, fn);
}

/** 订阅「后台自动签到完成」。返回退订函数。 */
export function onAutoCheckinResult(fn: (p: AutoCheckinResultPayload) => void): () => void {
  return subscribe(EV_AUTO_CHECKIN_RESULT, fn);
}
