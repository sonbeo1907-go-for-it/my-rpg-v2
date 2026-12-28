import { test, expect, type Page } from "@playwright/test";
import { loadContent } from "../scripts/load-content.mjs";
import { createGameSave, encodeGameSave } from "../src/core/game-save.js";
import { settleVerifiedCoreOrder } from "../src/core/prisma-core-orders.js";
const content: any = await loadContent();
async function seed(
  page: Page,
  balances: {coins:number; prisma:number; recruitmentShards:number; prismaCore?:number; crimsonPrisma?:number} = {coins:3000,prisma:0,recruitmentShards:120},
) {
  const save = createGameSave(content);save.recruitmentTickets=1;
  Object.assign(save, balances);
  save.gacha.totalPulls = 17;
  save.gacha.pity.standard = 17;
  await page.addInitScript(
    (raw) => {
      if (!localStorage.getItem("northern-prisma.campaign.v4"))
        localStorage.setItem("northern-prisma.campaign.v4", raw);
      sessionStorage.setItem("northern-prisma.entered", "1");
      Math.random = () => 0;
    },
    encodeGameSave(save, content),
  );
}
test("desktop dev shop grants a test pack and checks permission again at checkout", async ({ page }) => {
  const save = createGameSave(content);
  save.coins = 42;
  await page.addInitScript(raw => {
    sessionStorage.setItem("northern-prisma.entered", "1");
    sessionStorage.setItem("northern-prisma.active-profile", "1");
    if (!localStorage.getItem("test.dev-save")) localStorage.setItem("test.dev-save", raw);
    let revision = 0;
    const entry = () => ({
      id: 1, username: "Arthur", text: localStorage.getItem("test.dev-save"),
      revision: String(revision), updatedAt: 1,
    });
    Object.assign(window, {
      isTauri: true,
      __TAURI_INTERNALS__: {
        invoke: async (command: string, args: { id: number; saveId: string; text: string }) => {
          if (command === "save_directory") return "C:/Test/NorthernPrisma/saves";
          if (command === "list_profiles") return [entry()];
          if (command === "read_profile") return entry();
          if (command === "write_profile") {
            revision++;
            localStorage.setItem("test.dev-save", args.text);
            return entry();
          }
          if (command === "developer_access") {
            return localStorage.getItem("test.dev-revoked") !== "1" &&
              args.id === 1 && args.saveId === JSON.parse(entry().text!).save_id;
          }
          throw new Error("Unexpected command " + command);
        },
      },
    });
  }, encodeGameSave(save, content));
  await page.goto("/shop?tab=core");
  await page.getByRole("button", { name: "Nhận thử 13 Core" }).click();
  await expect(page.locator(".core-wallet")).toContainText("13");
  await page.getByRole("button", { name: "Nhận thử thẻ tháng" }).click();
  await expect(page.locator(".core-wallet")).toContainText("14");
  await expect(page.getByRole("button", { name: "Nhận thử thẻ tháng" })).toBeDisabled();
  await page.evaluate(() => localStorage.setItem("test.dev-revoked", "1"));
  await page.getByRole("button", { name: "Nhận thử 1 Core", exact: true }).click();
  await expect(page.getByText("Hồ sơ này chưa được cấp quyền mua thử.")).toBeVisible();
  const updated = await page.evaluate(() => JSON.parse(localStorage.getItem("test.dev-save")!));
  expect(updated.coins).toBe(42);
  expect(updated.prismaCore).toBe(14);
  expect(updated.save_id).toBe(save.save_id);
  await page.reload();
  await expect(page.locator(".core-wallet")).toContainText("14");
  await expect(page.getByRole("button", { name: /Nhận thử/ })).toHaveCount(0);
});

const saved = (page: Page) =>
  page.evaluate(() =>
    JSON.parse(JSON.parse(localStorage.getItem("northern-prisma.profiles.v1")!).entries[0].text),
  );

test("Shop is accessible from tavern/header, currencies have distinct colors and summon information moves below the banner", async ({
  page,
}) => {
  await seed(page);
  await page.goto("/home");
  await expect(page.locator(".header-shop")).toBeVisible();
  await expect(page.locator('.home-menu-link[href="/shop"]')).toBeVisible();
  const crimson = await page
    .locator(".utility-wallet [data-currency=crimson]")
    .boundingBox();
  const coin = await page
    .locator(".utility-wallet [data-currency=coin]")
    .boundingBox();
  expect(coin!.x).toBeLessThan(crimson!.x);
  const colors = await page
    .locator(".utility-wallet")
    .evaluate((node) =>
      Array.from(node.querySelectorAll(".currency-amount")).map(
        (item) => getComputedStyle(item).color,
      ),
    );
  expect(new Set(colors).size).toBe(3);
  await page.goto("/recruitment?banner=standard");
  const standardBanner = page.locator(".recruitment-stage.standard-stage");
  await expect(standardBanner.getByRole("heading", {name:"Chiêu Mộ Cơ Bản"})).toBeVisible();
  await expect(standardBanner.locator(".faction-artwork")).toBeVisible();
  await expect(standardBanner.locator(".standard-rewards")).toContainText("93,5%");
  await standardBanner.screenshot({path:"test-results/prisma-standard-desktop.png"});
  await expect(page.locator(".banner-sidebar")).not.toContainText("Bảo hiểm");
  await expect(page.locator(".banner-sidebar .currency-amount")).toHaveCount(0);
  await expect(page.locator(".recruitment-status")).toContainText(
    "17 lượt đã quay",
  );
  await expect(page.locator(".recruitment-status .pity-panel")).toContainText("17/100");
  await expect(
    page.getByRole("heading", { name: "Đổi mảnh chiêu mộ" }),
  ).toHaveCount(0);
  await page.locator(".recruitment-status summary").first().click();
  await expect(page.locator(".recruitment-status details").first()).toContainText(
    "Trang bị cấp thấp · 23,5%",
  );
  await page.getByText("Nhân vật chính thức · 12 nhân vật",{exact:true}).click();
  const standardPool=page.locator("details").filter({hasText:"Nhân vật chính thức · 12 nhân vật"}).last().locator(".banner-pool");
  await expect(page.locator(".recruitment-status details").first()).toContainText("5% nhân vật phổ thông");
  await page.getByText(/^Nhân vật phổ thông · \d+/).click();
  await expect(page.locator(".banner-pool:visible")).toHaveCount(2);
  await expect(standardPool).toContainText("Garrek");
  await expect(standardPool).toContainText("Elaine");
  await expect(standardPool).not.toContainText("Flynn");
  await page.screenshot({
    path: "test-results/visual-prisma-recruitment.png",
    fullPage: true,
  });
});

test("Shop converts at 600 Coin per Prisma and recruits for one ticket without changing pity", async ({
  page,
}) => {
  await seed(page, { coins: 1800, prisma: 0, recruitmentShards: 120 });
  await page.goto("/shop");
  await expect.poll(() => page.locator('.shop-scene img').evaluate((node: HTMLImageElement) => node.complete && node.naturalWidth > 0)).toBe(true);
  const stock = await page.locator('.shop-stock').boundingBox();
  const keeper = await page.locator('.shop-keeper').boundingBox();
  expect(stock!.x + stock!.width).toBeLessThan(keeper!.x);
  expect(stock!.width / (stock!.width + keeper!.width)).toBeCloseTo(.6, 1);
  const greeting = await page.locator('.witch-dialogue p').textContent();
  await page.getByRole('button', { name: 'Nghe lời chào tiếp theo' }).click();
  await expect(page.locator('.witch-dialogue p')).not.toHaveText(greeting!);
  await expect(page.locator(".prisma-exchange").getByRole("spinbutton")).toHaveCount(0);
  await page
    .getByRole("button", { name: "Chuyển đổi Prisma", exact: true })
    .click();
  await page.getByRole("dialog").getByRole("spinbutton", {name:"Số lượng"}).fill("2");
  await expect(page.getByRole("dialog").locator(".shop-exchange-quote [data-currency=coin]"))
    .toHaveAttribute("aria-label","1.200 Coin");
  await page
    .getByRole("button", { name: "Xác nhận chuyển đổi", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  expect((await saved(page)).coins).toBe(600);
  expect((await saved(page)).prisma).toBe(2);
  await page.reload();
  await expect(
    page.locator(".prisma-on-hand [data-currency=prisma]"),
  ).toContainText("2");
  await page.screenshot({
    path: "test-results/visual-prisma-shop.png",
    fullPage: true,
  });
  await page.locator('.shop-tabs a[href="/shop?tab=recruitment"]').click();
  await page.getByRole("button", { name: /Dain/ }).click();
  await expect(page.getByRole("dialog")).toContainText("1 Vé Chiêu Mộ");
  await page
    .getByRole("button", { name: "Chiêu mộ bằng Vé Chiêu Mộ", exact: true })
    .click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  const state = await saved(page);
  expect(state.recruitmentShards).toBe(120);expect(state.recruitmentTickets).toBe(0);
  expect(state.prisma).toBe(2);
  expect(state.coins).toBe(600);
  expect(state.unlockedCharacterIds).toContain("dain");
  expect(state.gacha.pity.standard).toBe(17);
  await expect(page.getByRole("button", { name: /Dain/ })).toHaveCount(0);
  await page.screenshot({
    path: "test-results/visual-pure-prisma-shop.png",
    fullPage: true,
  });
  await page.setViewportSize({ width: 390, height: 844 });
  for (const route of [
    "/home",
    "/shop",
    "/shop?tab=recruitment",
    "/recruitment",
  ]) {
    await page.goto(route);
    await expect(page.locator("main")).toBeVisible();
    expect(
      await page.evaluate(
        () => document.documentElement.scrollWidth <= innerWidth + 1,
      ),
      route,
    ).toBe(true);
    if (route.startsWith('/shop')) {
      await expect(page.locator('.witch-dialogue')).toBeVisible();
      await page.screenshot({path: `test-results/shop-phone-${route.includes('?') ? 'recruitment' : 'prisma'}.png`, fullPage: true});
    }
  }
  await page.screenshot({
    path: "test-results/visual-prisma-phone.png",
    fullPage: true,
  });
});

test("a summon shortfall confirms only missing Prisma; cancel is free and conversion plus rewards save once", async ({
  page,
}) => {
  await seed(page, { coins: 6000, prisma: 3, recruitmentShards: 0 });
  await page.goto("/recruitment");
  const before = await saved(page);
  await page.getByRole("button", { name: /Chiêu mộ 10 lần/ }).click();
  await expect(page.getByRole("dialog").locator(".conversion-quote [data-currency=prisma]")).toHaveAttribute("aria-label","7 Prisma");
  await expect(page.getByRole("dialog")).toContainText("4.200");
  await page.getByRole("button", { name: "Hủy", exact: true }).click();
  expect(await saved(page)).toEqual(before);
  await page.getByRole("button", { name: /Chiêu mộ 10 lần/ }).click();
  await page
    .getByRole("button", { name: "Đổi và quay 10 lần", exact: true })
    .click();
  await expect(page.locator(".stone-awakening")).toBeVisible();
  await page.getByRole("button", { name: "Bỏ qua → Kết quả" }).click();
  await expect(page.locator(".summon-result")).toHaveCount(10);
  const after = await saved(page);
  expect(after.coins).toBe(1800);
  expect(after.prisma).toBe(0);
  expect(after.gacha.totalPulls).toBe(27);
  await page.reload();
  await expect(page.locator(".summon-result")).toHaveCount(10);
  expect(await saved(page)).toEqual(after);
});

test("insufficient Coin and a failed save cannot partially convert currency or grant summon results", async ({
  page,
}) => {
  await seed(page, { coins: 599, prisma: 0, recruitmentShards: 0 });
  await page.goto("/recruitment");
  const before = await saved(page);
  await page.getByRole("button", { name: /Chiêu mộ 1 lần/ }).click();
  await expect(page.getByRole("dialog").locator(".warning [data-currency=coin]")).toHaveAttribute("aria-label","1 Coin");
  await expect(
    page.getByRole("button", { name: "Đổi và quay 1 lần", exact: true }),
  ).toBeDisabled();
  await page.getByRole("button", { name: "Hủy", exact: true }).click();
  expect(await saved(page)).toEqual(before);
  await page.evaluate(() => {
    const key = "northern-prisma.profiles.v1";
    const bundle = JSON.parse(localStorage.getItem(key)!);
    const value = JSON.parse(bundle.entries[0].text);
    value.coins = 600;
    bundle.entries[0].text = JSON.stringify(value);bundle.entries[0].revision = 'external-change';
    localStorage.setItem(key, JSON.stringify(bundle));
  });
  await page.reload();
  const funded = await saved(page);
  await page.evaluate(() => {
    const original = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === "northern-prisma.profiles.v1")
        throw new DOMException("Quota exceeded", "QuotaExceededError");
      return original.call(this, key, value);
    };
  });
  await page.getByRole("button", { name: /Chiêu mộ 1 lần/ }).click();
  await page
    .getByRole("button", { name: "Đổi và quay 1 lần", exact: true })
    .click();
  await expect(page.locator(".notice")).toContainText("Quota exceeded");
  await expect(page.locator(".stone-awakening")).toHaveCount(0);
  expect(await saved(page)).toEqual(funded);
});


test("a Crimson shortfall converts Core and summons in one save with purple filler", async ({page}) => {
  await seed(page, {coins:100,prisma:2,recruitmentShards:0,crimsonPrisma:3,prismaCore:8});
  await page.clock.setFixedTime(new Date("2026-12-13T08:00:00+07:00"));
  await page.goto("/recruitment?banner=characters");
  await expect(page.locator(".rateup-stage")).toBeVisible();
  const before = await saved(page);
  const draw = page.getByRole("button", {name:/Chiêu mộ 10 lần/});
  await draw.click();
  const dialog = page.getByRole("dialog", {name:"Chiêu mộ 10 lần"});
  const confirm = dialog.getByRole("button", {name:"Đổi và quay 10 lần"});
  await expect(dialog.locator(".summon-balance dd").last().locator("[data-currency=core]")).toHaveAttribute("aria-label","1 Prisma Core");
  await dialog.screenshot({path:"test-results/conversion-funded.png"});
  await expect(dialog.locator(".conversion-quote [data-currency=core]")).toHaveAttribute("aria-label","7 Prisma Core");
  await expect(dialog.locator(".conversion-quote [data-currency=crimson]")).toHaveAttribute("aria-label","7 Crimson Prisma");
  await dialog.getByRole("button", {name:"Hủy"}).click();
  expect(await saved(page)).toEqual(before);
  await draw.click();
  await page.evaluate(() => {
    Math.random = () => .9;
    const original = Storage.prototype.setItem;
    (window as any).restoreTestWrites = () => { Storage.prototype.setItem = original; };
    Storage.prototype.setItem = function (key, value) {
      if (key === "northern-prisma.profiles.v1") throw new Error("Crimson test disk failure");
      return original.call(this, key, value);
    };
  });
  await confirm.click();
  await expect(page.locator(".notice")).toContainText("Crimson test disk failure");
  expect(await saved(page)).toEqual(before);
  await page.evaluate(() => (window as any).restoreTestWrites());
  await confirm.click();
  const awakening = page.locator(".stone-awakening");
  await expect(awakening).toHaveAttribute("data-rarity","filler");
  await expect.poll(() => awakening.evaluate(node => getComputedStyle(node).getPropertyValue("--rarity-color").trim())).toBe("#bd8bff");
  await page.getByRole("button", {name:"Bỏ qua → Kết quả"}).click();
  await expect(page.locator(".summon-result")).toHaveCount(10);
  const after = await saved(page);
  expect(after.prismaCore).toBe(1);
  expect(after.crimsonPrisma).toBe(0);
  expect(after.coins).toBe(before.coins);
  expect(after.prisma).toBe(before.prisma);
  expect(after.gacha.totalPulls).toBe(before.gacha.totalPulls+10);
  expect(after.gacha.lastSummon.results.every((result: any) => result.filler)).toBe(true);
});

test("Prisma Core shows packs, the monthly pass and a saved whole-unit exchange", async ({page}) => {
  await seed(page, {coins:0,prisma:0,recruitmentShards:0,prismaCore:3});
  await page.goto("/shop?tab=core");
  await expect(page.getByRole("heading",{name:"Mua Prisma Core"})).toBeVisible();
  await expect(page.locator(".core-offers")).toContainText("10.000");
  await expect(page.locator(".core-offers")).toContainText("110.000");
  await expect(page.locator(".core-offers")).toContainText("Chưa mở thanh toán");
  await expect(page.locator(".core-offers [data-currency=core]")).toContainText("3");
  await expect(page.locator(".core-exchange")).toHaveCount(0);
  const tabs = page.locator(".shop-tabs a");
  const tabWidths = async () => tabs.evaluateAll(links => links.map(link => link.getBoundingClientRect().width));
  const coreWidths = await tabWidths();
  expect(Math.max(...coreWidths) - Math.min(...coreWidths)).toBeLessThan(1);
  const pass = page.locator(".core-pass");
  expect((await pass.boundingBox())!.height).toBeGreaterThan(150);
  await page.screenshot({path:"test-results/prisma-core-shop-desktop.png"});
  await page.getByRole("link", {name:"Đổi Core →"}).click();
  await expect(page).toHaveURL(/\/shop#core-exchange$/);
  await expect(page.locator(".shop-tabs [aria-current=page]")).toHaveText("Đổi thông thường");
  expect(await tabWidths()).toEqual(coreWidths);
  const exchangeCards = page.locator("#core-exchange .core-exchange-item");
  await expect(exchangeCards).toHaveCount(3);
  await expect(page.locator("#core-exchange").getByRole("spinbutton")).toHaveCount(0);
  for (const [kind, name, amount] of [
    ["crimson", "Crimson Prisma", "1"],
    ["pure", "Pure Prisma", "5"],
  ]) {
    await exchangeCards.filter({has:page.getByRole("heading",{name,exact:true})})
      .getByRole("button",{name:"Đổi "+name,exact:true}).click();
    const dialog = page.getByRole("dialog");
    await expect(dialog.locator(".shop-exchange-quote [data-currency="+kind+"]")).toHaveAttribute("aria-label",amount+" "+name);
    await dialog.getByRole("button",{name:"Hủy",exact:true}).click();
  }
  await exchangeCards.locator('button[aria-label="Đổi Original Prisma"]').click();
  const dialog = page.getByRole("dialog");
  await expect(dialog.locator(".shop-exchange-quote [data-currency=core]")).toHaveAttribute("aria-label","2 Prisma Core");
  await dialog.getByRole("spinbutton",{name:"Số lượng"}).fill("2");
  await expect(dialog.getByRole("button",{name:"Xác nhận đổi"})).toBeDisabled();
  await dialog.getByRole("button",{name:"Tối đa",exact:true}).click();
  await expect(dialog.getByRole("spinbutton",{name:"Số lượng"})).toHaveValue("1");
  await dialog.getByRole("button",{name:"Xác nhận đổi",exact:true}).click();
  await expect(page.getByRole("dialog")).toHaveCount(0);
  await expect(page.locator(".notice")).toHaveText("Đã đổi Prisma Core.");
  await expect(page.locator(".notice")).toHaveCount(0,{timeout:6000});
  await page.reload();
  await expect(page.locator(".core-exchange-wallet [data-currency=core]")).toContainText("1");
  expect((await saved(page)).originalPrisma).toBe(1);
  for (const width of [768,390,320]) {
    await page.setViewportSize({width,height:844});
    expect(await page.evaluate(()=>document.documentElement.scrollWidth<=innerWidth+1), "Overflow at " + width + " px").toBe(true);
    const widths = await tabWidths();
    expect(Math.max(...widths) - Math.min(...widths)).toBeLessThan(1);
    if (width===390) await page.locator("#core-exchange").screenshot({path:"test-results/prisma-core-exchange-mobile.png"});
  }
  await page.getByRole("link",{name:"Xem banner nhân vật →"}).click();
  await expect(page.locator(".rateup-stage")).toBeVisible();
});

test("an active monthly pass pays once when the player returns on the next Vietnam day", async ({page}) => {
  const start = new Date("2026-12-12T20:00:00+07:00");
  const initial = settleVerifiedCoreOrder(createGameSave(content),content,
    {id:"test_month",offerId:"core_monthly",priceVnd:110000},start);
  await page.clock.setFixedTime(new Date("2026-12-13T00:00:01+07:00"));
  await page.addInitScript(raw=>{
    if (!localStorage.getItem("northern-prisma.profiles.v1")) localStorage.setItem("northern-prisma.campaign.v4",raw);
    sessionStorage.setItem("northern-prisma.entered","1");
  },encodeGameSave(initial,content));
  await page.goto("/shop?tab=core");
  await expect(page.locator(".core-offers [data-currency=core]")).toContainText("2");
  await expect(page.locator(".core-offers")).toContainText("Đã nhận 2/30 ngày");
  const reward = page.getByRole("status", {name:"Thưởng đăng nhập Thẻ tháng"});
  await expect(reward).toContainText("+1 Prisma Core");
  await expect(reward).toContainText("Đã nhận 2/30 ngày");
  await reward.screenshot({path:"test-results/prisma-core-login.png"});
  await expect(reward).toHaveCount(0,{timeout:6500});
  await page.reload();
  await expect(reward).toHaveCount(0);
  await expect(page.locator(".core-offers [data-currency=core]")).toContainText("2");
  expect((await saved(page)).prismaCore).toBe(2);
});

test("reveal music plays during the awakening screen and continues into results", async ({page}) => {
  await seed(page, {coins:0,prisma:0,recruitmentShards:0,crimsonPrisma:10});
  await page.addInitScript(() => {
    localStorage.setItem("northern-prisma.settings.v1", JSON.stringify({musicEnabled:true,controlMode:"mouse"}));
    const play = HTMLMediaElement.prototype.play;
    const players = new Set<HTMLMediaElement>();
    (window as any).gachaPlayers = players;
    HTMLMediaElement.prototype.play = function() {
      if (this.src.includes("/bgm/gacha_")) players.add(this);
      return play.call(this);
    };
  });
  const playing = () => page.evaluate(()=>Array.from((window as any).gachaPlayers as Set<HTMLMediaElement>)
    .filter(a=>!a.paused && a.currentTime>0).map(a=>new URL(a.src).pathname));
  await page.goto("/recruitment?banner=characters");
  await page.getByRole("button",{name:/Chiêu mộ 10 lần/}).click();
  await expect(page.locator(".stone-awakening")).toBeVisible();
  await expect.poll(playing,{timeout:1400}).toEqual(["/bgm/gacha_reveal_ost.mp3"]);
  const cursor = () => page.evaluate(()=>Array.from((window as any).gachaPlayers as Set<HTMLMediaElement>)
    .find(a=>a.src.endsWith("/gacha_reveal_ost.mp3"))!.currentTime);
  await expect.poll(cursor,{timeout:650}).toBeGreaterThan(1.67);
  const elapsed=await cursor();
  await expect(page.locator(".stone-awakening")).toBeVisible();
  expect(await playing()).toEqual(["/bgm/gacha_reveal_ost.mp3"]);
  await page.getByRole("button",{name:"Bỏ qua → Kết quả"}).click();
  await expect(page.locator(".summon-result")).toHaveCount(10);
  expect(await playing()).toEqual(["/bgm/gacha_reveal_ost.mp3"]);
  expect(await cursor()).toBeGreaterThan(elapsed);
});

test("summon exchange fits compact and scaled windows with a real shortfall", async ({page})=>{
  await seed(page,{coins:0,prisma:0,crimsonPrisma:0,prismaCore:0,recruitmentShards:0});
  await page.goto("/recruitment?banner=characters");
  await page.getByRole("button",{name:/Chiêu mộ 1 lần/}).click();
  const dialog=page.getByRole("dialog");
  for(const [width,height] of [[1707,960],[768,720],[390,780],[320,568]]){
    await page.setViewportSize({width,height});
    await dialog.screenshot({path:"test-results/conversion-"+width+".png"});
    expect((await dialog.boundingBox())!.width).toBeLessThanOrEqual(540);
    expect(await dialog.evaluate(d=>d.clientWidth>=d.scrollWidth && d.clientHeight>=d.scrollHeight)).toBe(true);
  }
  await expect(dialog.getByRole("link",{name:/Xem gói Core/})).toHaveAttribute("href","/shop?tab=core");
  await dialog.getByRole("link",{name:/Xem gói Core/}).click();
  await expect(page.getByRole("heading",{name:"Mua Prisma Core"})).toBeVisible();
  expect((await saved(page)).gacha.totalPulls).toBe(17);
});
