// 防漂移守卫：前端 update.ts 的 OWNER/REPO 注释承诺「必须与 Rust 侧一致」，
// 但 1.0.1-X 发版时正是靠人肉改，漏了这份 ⇒ 「打开发布页」跳去了旧仓库。
// 这里把承诺变成断言：任何一侧改了另一侧没跟上，vitest 直接红。

import { readFileSync } from "node:fs";
import { dirname, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { describe, expect, it } from "vitest";

import { GITHUB_OWNER, GITHUB_REPO } from "./update";

const RUST_SRC = resolve(
  dirname(fileURLToPath(import.meta.url)),
  "../../crates/wb-switch-core/src/modules/update.rs",
);

describe("update 源常量前后端一致", () => {
  const src = readFileSync(RUST_SRC, "utf8");
  const owner = src.match(/pub const GITHUB_OWNER: &str = "([^"]+)"/)?.[1];
  const repo = src.match(/pub const GITHUB_REPO: &str = "([^"]+)"/)?.[1];

  it("Rust 侧常量存在", () => {
    expect(owner).toBeTruthy();
    expect(repo).toBeTruthy();
  });

  it("前端 OWNER 与 Rust 一致", () => {
    expect(GITHUB_OWNER).toBe(owner);
  });

  it("前端 REPO 与 Rust 一致", () => {
    expect(GITHUB_REPO).toBe(repo);
  });
});
