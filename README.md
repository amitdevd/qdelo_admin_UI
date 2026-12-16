# AD_UI · Admin Panel (Expo)

AD_UI admin panel by Andy Dev Design (restaurant · grocery · pharmacy · parcel delivery), built with **Expo + Expo Router + TypeScript**.
Runs on **web** (main target), Android and iOS from one codebase.

## Run

```bash
npm install
npm run web        # opens http://localhost:8081
# or: npx expo start  (press w / a / i)
```

Demo login: any valid email + a 6+ character password.

## Milestones

The 393-screen wireframe (Qdelo admin 11.0, 12 Nov) is split into 10 milestones.
Only modules from delivered milestones appear in the app (see `RELEASED` in `src/navigation/menu.ts`).

| # | Milestone | Status |
|---|-----------|--------|
| M1 | Foundation, Auth & Dashboard | ✅ Delivered |
| M2 | Admin Setup & Content (Geofence, Sub-admins, Logs, Account, CMS) | ✅ Delivered |
| M3 | Customer Management | ✅ Delivered |
| M4 | Restaurant Management | ✅ Delivered |
| M5 | Grocery & Pharmacy Stores (+ drug types) | ✅ Delivered |
| M6 | Delivery Fleet (boys, teams, shifts, allocation, safety, bonus, perks) | ✅ Delivered |
| M7 | Catalogue & Pricing (categories, vehicles, fare, products, commission) | ✅ Delivered |
| M8 | Orders & Live Ops (orders, schedule orders, create order, heat map) | ✅ Delivered |
| M9 | Marketing & Engagement (coupons, offers, banners, flash sale, loyalty…) | ✅ Delivered |
| M10 | Finance, Support & Reports | ✅ Delivered |

## Structure

```
src/
  app/                    routes (Expo Router); app/index.tsx is the public landing page
    (auth)/               login, forgot-password, verify-otp, set-password
    (panel)/              dashboard, geofence, sub-admins/, sub-admin-logs/, account, cms, customers/, restaurants/,
                          grocery-stores/, pharmacy-stores/, drug-types,
                          delivery-boys/, delivery-teams, shifts, allocation,
                          driver-safety/, driver-bonus, driver-perks,
                          [module] (sends unbuilt module URLs back to the dashboard)
  components/ui/          Button, Input, Select, DataTable, Modals, Tabs, StatCard…
  components/shell/       Sidebar, TopBar, AuthCard, Logo, SupportChatPopup
  navigation/menu.ts      side menu (50 modules) + milestone tag + wireframe pages
  data/                   dashboard + customer mock data
  features/               screens and popups shared by modules
                          (customers/modals, vendors/: list, form, timings, branches, revenue —
                          shared by restaurants, grocery and pharmacy stores;
                          StoreCatalogue = category → sub-category → item for stores)
  context/store.tsx       in-memory demo data shared by screens (areas, sub-admins, CMS…)
  context/fleet.tsx       delivery fleet demo data (drivers, teams, shifts, bonus, perks)
  context/catalog.tsx     catalogue & pricing demo data (categories, vehicles, fares, products, commission)
  context/orders.tsx      orders & live ops demo data (store, parcel and schedule orders)
  context/marketing.tsx   marketing demo data (coupons, offers, flash sales, banners, plans, loyalty…)
  context/support.tsx     finance & support demo data (withdrawals, payouts, tickets, reasons, ratings, chats…)
  theme/                  colors, gradients, radius, shadows
```

### Adding a module in the next milestone
Create `src/app/(panel)/<slug>.tsx` (slug from `navigation/menu.ts`). The real file replaces the
`[module].tsx` redirect automatically. Then add the milestone to `RELEASED` in `src/navigation/menu.ts`
so its modules appear in the side menu.

### Hooking up the API
All API points are marked with `// Replace with …` comments (login, send/verify OTP, reset password, dashboard data).
