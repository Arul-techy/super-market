# Marudham Market · Neumorphic design system

Use the UX/UI Design Specification for flows, screens, states and accessibility; use the Product Blueprint for feature, role and tier decisions. Visual mood is not a layout or content reference. These tokens override the specification where they conflict.

| Token | Value |
| --- | --- |
| Page, sidebar, top bar, cards, fields and dialogs | `#E6E9F4` |
| Field edge | `#A0A7C1` |
| Accent gradient / navy | `#4F5DF5` to `#3730A3` / `#1E1B4B` |
| Primary / supporting text | `#1E1B4B` / `#4B5563` |
| Success / warning / error / info | `#166534` / `#92400E` / `#B91C1C` / `#075985` |
| AI | `#6D28D9`, always visibly labelled **AI** |
| Raised shadow | `10px 10px 22px #BEC3D9, -10px -10px 22px #FFFFFF` |
| Small raised shadow | `5px 5px 10px #BEC3D9, -5px -5px 10px #FFFFFF` |
| Pressed shadow | `inset 5px 5px 10px #BEC3D9, inset -5px -5px 10px #FFFFFF` |
| Radius | 28 px cards, 18 px controls, circular icon buttons |
| Spacing | 4 px scale |

- Use relief and spacing instead of card borders, divider lines or white panels. Sidebar, product tiles, bill lines and summary are raised. Active sidebar navigation, POS categories, steppers and inputs are inset.
- Use 64 px for scan/search and the glossy checkout action. Place Total payable in a deep navy gradient with large white figures. At 1366 × 768 only bill lines scroll on the main POS; keep total and payment visible on desktop and use a compact sticky checkout bar on narrow screens.
- Target WCAG 2.2 AA. Use icon plus text for status, labelled inputs with faint edges, strong contrast, visible focus, clear errors, keyboard focus management and at least 44 px interaction targets. Respect reduced motion.
- Use Inter and Noto Sans Tamil, tabular numerals, English/Tamil switching, INR with Indian digit grouping, UPI and kg/g/L. Use realistic Tamil Nadu fixtures, never lorem ipsum.
- Stage 1 is a frontend prototype: branch-scoped session state, mock scanners and tenders, no authentication, real payments, or durable records. Never show a paid receipt until the demo confirmation step succeeds. Reuse Stage 1 tokens and components in later stages.

## Shared components and motion

- Build new screens with `Page`, `Card`, `Button`, `Input`, `Textarea`, `Toggle`, `Segments` (including tabs), `Sidebar`, `Drawer`, `Dropdown`, `Modal`, `ListRow`, `MotionList`, `TableRow`, `Skeleton` and `Toast` from `src/UI.tsx`. Keep depth, colours, timing, and focus effects in `src/index.css`; don't redefine them in screens.
- Pages fade and rise 12 px over 220 ms. Pass a zero-based `index` to cards in reading order: only the first eight enter, staggered by 40 ms. Set `clickable` only for interactive cards; they lift 3 px on hover.
- Buttons sink in 120 ms; focus rings fade in without hiding focus. Sidebar and segment pills slide in 300 ms. Non-POS dialogs, drawers and dropdowns fade and slide in and out in 250 ms. Use non-looping skeletons for loading and toasts that slide in and fade out.
- Use animated list rows for changing non-POS collections: new rows slide in, exiting rows collapse and become inert immediately. Preserve stable keys for data visualisations so changing values morph rather than remounting. Bars, progress fills and gauges reveal once in 600 ms and morph in 300 ms.
- No bounce, loops, counting-up currency or delayed state changes. Use ease-out and respect reduced motion. Use `instant` for the POS page, its cards and operational modals, including scanning and all payment states. Billing line changes and totals apply immediately; only press effects and brief highlights provide feedback. Held-bill review and Help can animate without delaying billing or resume.

## Analytics visuals

- Reuse `src/DataVisuals.tsx`: `CapsuleComparison` for paired series, `DataMini` for KPI accents, `DataDonut` for category shares, `DataProgress` for ranks, and `RingGauge` for percentages. Use raised rows with inset round icon wells.
- Put current-period bars in pressed tracks, use thinner muted capsules for comparison, and keep the plot free of hard gridlines. Provide dark labels, explicit legends and exact values on pointer, touch and keyboard interaction. Keep a table alternative for the comparison chart. Decorative mini charts must not replace text.

## Back-office operations

- Use one raised container per operational table, a pressed header, and simple comfortable rows. Keep dense tables horizontally scrollable within their labelled region; do not make the page scroll sideways or add a shadow to every row.
- Separate sellable on-hand, reserved, available, quarantined damage and purchase quantities in transit. Show when the branch stock ledger was last updated. Never invent expiry dates when a label is missing.
- Put barcode entry before receiving lines. Use icon **and** text for shortages, excess and damage. Post inventory only after a clean receipt or manager approval; invoice matching updates the supplier demo statement, not physical stock.
- Stage 3 uses shared in-memory mock records scoped by branch where applicable. Use the demo role switch and state selector to preview access, loading, empty and error states. These are not production security or persistence controls.

## Customer grocery app

- Give the customer role its own mobile shell: navy wave header, soft circular category wells, raised product cards and a floating navigation bar with a raised centre cart. Present it in a phone frame on desktop.
- Show the store and fulfilment details alongside product pricing. Keep one store per cart, confirm before replacing it, and separate GST, delivery and packaging at checkout. Let each cart line record substitution consent.
- Store zones, availability and payment outcomes are simulated. Use browser location only after the customer asks, offer manual entry, and never retain coordinates. Customer order tracking reads the shared fulfilment record.

## Fulfilment and delivery

- Use a scan-friendly queue beside order detail on desktop. Group pick lines by aisle and use large labelled check-off targets. A changed item must have a recorded customer decision before packing; show the updated total and label refunds as simulated.
- Give partner screens one dominant, solid accent action of at least 56 px. Use dark text, visible status icons with labels, timestamped updates, and explicit expiry, offline and error states. Show only the drop area before dispatch.
- Verify the pickup code and package count before the store confirms handover. Confirm delivery only after OTP or photo proof, and record earnings only after delivery is confirmed.
- Stage 5 is session-only across customer, store and partner roles. Sign-in, KYC review, QR scan, routes, refunds and earnings are mock workflows, not real integrations.

## Access and setup

- Keep the access and setup prototype separate from the finished retail screens. Label demo accounts and challenges; use `123456` for the demo OTP and MFA. No messages are sent, payment details collected, or server sessions created.
- Keep the checklist visible while editing each setup step. Save only after explicit confirmation, and present role restrictions and recoverable loading, empty and error states.
- List plans from Basic through Enterprise Complete without preselecting a tier. Show prices, quotas, renewal dates and legal requirements as unconfigured where applicable. Explain retained data and lost entitlements before a simulated downgrade or cancellation.

## Store modules

- Share confirmed POS receipts with branch finance and attached-customer history; never post held or failed bills. State the date range and GST basis, and keep discounts, refunds, taxes and estimated product costs separate.
- Keep credit repayments, approvals, reconciliation, payroll inputs, compliance checks and recall flags local. Match recalls by branch, product and batch code; show the flag beside the lot without silently changing quantities or blocking checkout.

## Intelligence and control

- Use the Finance ledger for period sales and margin, and current inventory for availability. Name the GST basis and source period, and treat sparse sales as insufficient evidence for forecasts or dead-stock claims.
- Label scripted answers and forecasts as AI demos. Keep suggested actions reviewable; approval records a local note, not an automatic purchasing or inventory action.
- Gate only the new control views by role and demo tier. Post a branch transfer to both shared stock ledgers while preserving the lot code and expiry; prevent recalled or expired lots from moving in this view.

## Supplier and platform administration

- Keep Supplier and Platform Admin in separate demo workspaces behind the login screen. Scope supplier lists to the signed-in supplier. Keep status text visible, and make queues searchable, filterable and paginated.
- Release only approved purchase orders to the supplier. Supplier acknowledgement, packing and dispatch update the same PO without posting inventory; only store receiving can post stock. Match sample invoices against posted receipt records before marking them settled.
- Ask for a reason and confirmation on sensitive actions. Store application approval creates an active demo store record; audit events record the actor, action, target, time and reason. Flag commercial inputs as illustrative or unconfigured. No invoices, documents, payments or notices are sent externally.

## Cross-role demo checks

- Start each demo role from the common sign-in screen. Switching roles returns there for verification. Inventory staff can count and receive stock; manager review, PO approval, and invoice matching stay in the manager and owner workspaces.
- Purchasing sends a quotation request to the sample supplier from Compare quotes. A submitted quote can prefill a PO, but does not bypass store approval. Customer and delivery support actions create local tickets in Platform Admin.
- Check Tamil text with Noto Sans Tamil loaded at narrow widths. Give bill item names room to wrap without shrinking the quantity and remove targets. Wide tables scroll in their labelled regions; page controls and floating navigation must stay within the viewport.
