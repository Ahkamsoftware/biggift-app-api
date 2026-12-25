import { test, expect } from "../../fixtures";

test.describe("vendor API (read-only + permissions)", () => {
  test("vendor can read own profile, stats, orders and requests", async ({ vendorApi }) => {
    const endpoints = [
      "/api/v1/vendor/me/profile",
      "/api/v1/vendor/me/stats",
      "/api/v1/vendor/orders",
      "/api/v1/vendor/product-requests/",
    ];
    for (const path of endpoints) {
      const res = await vendorApi.get(path);
      expect(res.ok(), `${path}: HTTP ${res.status()}`).toBeTruthy();
    }
  });

  test("vendor cannot access admin endpoints", async ({ vendorApi }) => {
    expect((await vendorApi.get("/api/v1/admin/orders")).status()).toBe(403);
  });
});

test.describe("customer API (read-only + permissions)", () => {
  test("customer can read own profile, orders, wishlist and cart", async ({ customerApi }) => {
    const endpoints = [
      "/api/v1/customer/profile/me",
      "/api/v1/customer/orders/me",
      "/api/v1/customer/wishlist/",
      "/api/v1/customer/cart",
    ];
    for (const path of endpoints) {
      const res = await customerApi.get(path);
      expect(res.ok(), `${path}: HTTP ${res.status()}`).toBeTruthy();
    }
  });

  test("customer cannot access admin endpoints", async ({ customerApi }) => {
    expect((await customerApi.get("/api/v1/admin/users")).status()).toBe(403);
  });
});

test.describe("employee API", () => {
  test("employee can read own profile and browse the vendor catalog", async ({ employeeApi }) => {
    expect((await employeeApi.get("/api/v1/customer/profile/me")).ok()).toBeTruthy();
    expect((await employeeApi.get("/api/v1/vendor/catalog/browse")).ok()).toBeTruthy();
  });
});
