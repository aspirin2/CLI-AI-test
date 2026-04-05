import { test, expect } from "@playwright/test";

test("run creation happy path is visible on timeline shell", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Run Control Center" })).toBeVisible();

  await page.getByPlaceholder("Run タイトル").fill("E2E Happy Path Run");
  await page
    .getByPlaceholder("依頼内容（例: 競合比較から提案骨子を作成）")
    .fill("競合比較を開始し、承認ゲートまで進める");

  await page.getByRole("button", { name: "新しい Run を作成" }).click();

  await expect(page.getByRole("button", { name: /E2E Happy Path Run/ })).toBeVisible();
  await expect(page.getByText("Run を作成しました。開始ボタンで Intake に進みます。")).toBeVisible();
});
