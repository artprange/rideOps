import { expect, test } from "@playwright/test";

const password = process.env.DEMO_PASSWORD;

if (!password) {
  throw new Error("The browser test runner must provide DEMO_PASSWORD.");
}

test("signs in, creates a ride, views it, and persists edits", async ({
  page,
}) => {
  const title = "Playwright morning ride";
  const updatedTitle = "Playwright updated ride";

  await page.goto("/login");

  await page.getByLabel("Email", { exact: true }).fill("demo@example.invalid");
  await page.getByLabel("Password", { exact: true }).fill(password);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();

  await expect(
    page.getByRole("heading", { name: "Your rides", exact: true }),
  ).toBeVisible();

  const ridesList = page.getByRole("list", {
    name: "Your rides",
    exact: true,
  });

  await expect(ridesList.getByRole("listitem")).toHaveCount(10);

  await page.getByRole("link", { name: "New ride", exact: true }).click();

  await page.getByLabel("Title", { exact: true }).fill(title);
  await page
    .getByLabel("Start date and time", { exact: true })
    .fill("2026-11-15T07:30");
  await page.getByLabel("Distance (km)", { exact: true }).fill("30");
  await page
    .getByLabel("Duration (minutes, optional)", {
      exact: true,
    })
    .fill("90");
  await page
    .getByLabel("Elevation gain (meters, optional)", {
      exact: true,
    })
    .fill("0");
  await page
    .getByLabel("Notes (optional)", { exact: true })
    .fill("Created through the browser.");

  await page.getByRole("button", { name: "Save ride", exact: true }).click();

  const createdRideLink = page.getByRole("link", {
    name: title,
    exact: true,
  });

  await expect(createdRideLink).toBeVisible();
  await expect(ridesList.getByRole("listitem")).toHaveCount(11);

  await createdRideLink.click();

  await expect(
    page.getByRole("heading", { name: title, exact: true }),
  ).toBeVisible();
  await expect(page.getByText("30 km", { exact: true })).toBeVisible();
  await expect(page.getByText("1h 30m 0s", { exact: true })).toBeVisible();
  await expect(page.getByText("0 m", { exact: true })).toBeVisible();

  const detailsUrl = page.url();

  await page.getByRole("link", { name: "Edit ride", exact: true }).click();

  await expect(
    page.getByRole("heading", { name: "Edit ride", exact: true }),
  ).toBeVisible();

  await page.getByLabel("Title", { exact: true }).fill(updatedTitle);
  await page.getByLabel("Distance (km)", { exact: true }).fill("42.75");
  await page
    .getByLabel("Duration: whole minutes (optional)", {
      exact: true,
    })
    .fill("105");
  await page
    .getByLabel("Duration: remaining seconds (optional)", {
      exact: true,
    })
    .fill("30");
  await page
    .getByLabel("Notes (optional)", { exact: true })
    .fill("Updated through the browser.");

  await page
    .getByRole("button", {
      name: "Save changes",
      exact: true,
    })
    .click();

  await expect(page).toHaveURL(detailsUrl);
  await expect(
    page.getByRole("heading", { name: updatedTitle, exact: true }),
  ).toBeVisible();

  await page.reload();

  await expect(
    page.getByRole("heading", { name: updatedTitle, exact: true }),
  ).toBeVisible();
  await expect(page.getByText("42.75 km", { exact: true })).toBeVisible();
  await expect(page.getByText("1h 45m 30s", { exact: true })).toBeVisible();
  await expect(
    page.getByText("Updated through the browser.", { exact: true }),
  ).toBeVisible();

  const persistedRide = await page.request.get(
    `/api${new URL(detailsUrl).pathname}`,
  );

  expect(persistedRide.status()).toBe(200);
  expect(await persistedRide.json()).toMatchObject({
    title: updatedTitle,
    source: "MANUAL",
    startedAt: "2026-11-15T10:30:00.000Z",
    distanceMeters: 42750,
    elapsedSeconds: 6330,
    elevationGainMeters: 0,
    notes: "Updated through the browser.",
  });

  await page
    .getByRole("link", {
      name: "Back to rides",
      exact: true,
    })
    .click();

  await expect(
    page.getByRole("link", { name: updatedTitle, exact: true }),
  ).toBeVisible();
  await expect(
    page.getByRole("link", { name: title, exact: true }),
  ).toHaveCount(0);
});
