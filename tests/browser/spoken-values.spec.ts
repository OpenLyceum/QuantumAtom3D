/** What a screen reader is told: value text, group names and results, checked against the display. */
import { expect, type Locator, type Page, test } from "@playwright/test";

test.use({
  viewport: { width: 1366, height: 768 },
  launchOptions: { ...(process.env["QUANTUM_CHROME"] && { executablePath: process.env["QUANTUM_CHROME"] }) },
});
const model = "window.phet.joist.sim.selectedScreenProperty.value.model";
const viewport = "window.phet.joist.sim.selectedScreenProperty.value.view.viewport";

async function openScreen(page: Page, index: number): Promise<void> {
  await page.goto(`/?screens=${index}&forceCpu=true&ea&quality=low`);
  await page.getByRole("button", { name: "Reset All" }).waitFor();
}
const slider = (page: Page, name: string) => page.getByRole("slider", { name, exact: true });
/** aria-valuetext without the hair spaces scenery appends to make a repeated value speak again. */
const spoken = async (locator: Locator) => (await locator.getAttribute("aria-valuetext"))?.replaceAll("\u200A", "");

test("state selectors speak the displayed index and the quantum state", async ({ page }) => {
  await openScreen(page, 4);
  const upper = slider(page, "Upper level");
  expect(await spoken(upper)).toBe("2 of 9: l = 1, m = -1");
  await upper.press("ArrowRight");
  expect(await spoken(upper)).toBe("3 of 9: l = 1, m = 0");
  await page.getByRole("radio", { name: "Anomalous (fine structure)", exact: true }).press("Space");
  expect(await spoken(upper)).toContain("3 of 18: l = 1, j = 0.5");

  await openScreen(page, 5);
  expect(await spoken(slider(page, "Cartesian state (nₓ,nᵧ,n_z)"))).toMatch(/^1 of 3: \(/);
  expect(await spoken(slider(page, "Spherical state (nᵣ,l,m)"))).toMatch(/^2 of 3: \(/);
});

test("the field slider speaks the field after the cap changes", async ({ page }) => {
  await openScreen(page, 4);
  const field = slider(page, "Magnetic field");
  expect(await spoken(field)).toBe("0.5000 tesla");
  const expectSpokenField = async () => {
    const text = (await spoken(field)) ?? "";
    expect(text).toMatch(/^[\d.]+ tesla$/);
    expect(Number.parseFloat(text) / Number(await field.getAttribute("aria-valuenow"))).toBeCloseTo(1, 2);
  };
  await page.getByRole("radio", { name: "Anomalous (fine structure)", exact: true }).press("Space");
  await expectSpokenField();
  await page.getByRole("radio", { name: "Lyα (2 → 1)", exact: true }).press("Space");
  await expectSpokenField();
  await slider(page, "Nuclear charge Z").press("ArrowRight");
  await expectSpokenField();
  await field.press("Home");
  await field.press("Shift+ArrowRight");
  await expectSpokenField();
});

test("the Zeeman screen describes the Larmor period and the selected transitions", async ({ page }) => {
  await openScreen(page, 4);
  const body = page.locator("body");
  await expect(body).toContainText("Larmor period: 142.9 ps");
  await expect(body).toContainText("Transitions from the selected upper level: ");
  await expect(body).toContainText("sigma minus to l = 0, m = 0");
  await slider(page, "Upper level").press("ArrowRight");
  await expect(body).toContainText("pi to l = 0, m = 0");
  await page.getByRole("radio", { name: "Along B (σ only)", exact: true }).press("Space");
  await expect(body).not.toContainText("pi to l = 0, m = 0");
});

test("the superposition status is spoken and never contradicts the mean position", async ({ page }) => {
  await openScreen(page, 2);
  const body = page.locator("body");
  await expect(body).toContainText("beat period 0.405 femtoseconds");
  await page.getByRole("button", { name: "Rotating", exact: true }).press("Space");
  await expect(body).toContainText("; ⟨z⟩ = 0");
  const setTerms = (terms: number[][]) =>
    page.evaluate(
      `(()=>{const m=${model};const t=${JSON.stringify(terms)};m.termCountProperty.value=t.length;t.forEach(([n,l,q],i)=>m.rows[i].set({n,l,m:q,re:1,im:0}));})()`,
    );
  await setTerms([
    [1, 0, 0],
    [2, 1, 1],
    [2, 1, 0],
  ]);
  expect(Math.abs(await page.evaluate<number>(`${model}.expectationsProperty.value.z`))).toBeGreaterThan(0.4);
  await expect(body).not.toContainText("; ⟨z⟩ = 0");
  await expect(body).toContainText("Other terms also contribute.");
  await setTerms([
    [2, 0, 0],
    [2, 1, 0],
    [3, 2, 0],
  ]);
  await expect(body).toContainText("so the density still beats");
  await page.getByRole("button", { name: "sp³", exact: true }).press("Space");
  await expect(body).toContainText("Stationary density");
});

test("orbital readouts, slider units and radio groups have context", async ({ page }) => {
  await openScreen(page, 1);
  await expect(page.locator("body")).toContainText("Root-mean-square radius 5.48 a₀. Most probable radius 4.00 a₀.");
  expect(await spoken(slider(page, "Azimuth"))).toMatch(/^-?\d+ degrees$/);
  const probe = slider(page, "Probe radius");
  await probe.press("End");
  const halfWidth = await page.evaluate<number>(`${model}.viewHalfWidthProperty.value`);
  expect(await spoken(probe)).toBe(`${halfWidth.toFixed(2)} a₀`);
  await page.getByRole("button", { name: "1s", exact: true }).press("Space");
  expect(await spoken(probe)).not.toBe(`${halfWidth.toFixed(2)} a₀`);

  for (const [index, names] of [
    [1, ["3D rendering mode", "Detail view"]],
    [2, ["3D rendering mode"]],
    [3, ["Total angular momentum j"]],
    [4, ["Zeeman model", "Spectral line", "Viewing direction"]],
    [5, ["3D rendering mode", "Basis shown in the 3D view"]],
  ] as const) {
    await openScreen(page, index);
    if (index === 3) {
      await page.getByRole("checkbox", { name: "Include spin (s = ½)", exact: true }).press("Space");
    }
    for (const name of names) {
      // Scenery titles a radio group with the heading just before it.
      const heading = page.getByRole("heading", { name, exact: true });
      await expect(heading).toBeAttached();
      expect(await heading.evaluate((element) => element.nextElementSibling?.getAttribute("role"))).toBe("radiogroup");
    }
  }
});

test("hovering the 3D view or the chart leaves the chosen probe radius alone", async ({ page }) => {
  await openScreen(page, 1);
  await page.evaluate(`${model}.probeFractionProperty.value = 0.3`);
  const displayed = () => page.evaluate<number>(`${model}.displayedProbeFractionProperty.value`);
  const bounds = await page.evaluate<{ left: number; top: number; width: number }>(
    `(()=>{const b=${viewport}.globalBounds;return {left:b.minX,top:b.minY,width:b.width};})()`,
  );
  await page.mouse.move(bounds.left + 0.9 * bounds.width, bounds.top + bounds.width / 2);
  await expect.poll(displayed).toBeCloseTo(0.8, 1);
  expect(await page.evaluate(`${model}.probeFractionProperty.value`)).toBe(0.3);
  await page.mouse.move(bounds.left + bounds.width / 2, bounds.top - 40);
  await expect.poll(displayed).toBe(0.3);
  // Across the radial chart and out over its top edge.
  await page.mouse.move(bounds.left + 1.5 * bounds.width, bounds.top + 60);
  await expect.poll(displayed).not.toBe(0.3);
  await page.mouse.move(bounds.left + 1.5 * bounds.width, bounds.top - 30);
  await expect.poll(displayed).toBe(0.3);
});
