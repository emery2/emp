# EMP Frontend Progress

Last updated: 2026-12-15 (evaluations + in-app notification popups)

## Source of truth

| Doc | Location |
|-----|----------|
| PRD v3.1 | `docs/PRD.md` |
| Design | `docs/design.md` |
| Module packaging | `docs/MODULE_MODEL.md` |
| Tenant onboarding | `docs/TENANT_ONBOARDING.md` |
| Server enforcement | `docs/SERVER_ENFORCEMENT.md` |

**Conflict rule:** PRD wins on existing behavior. MODULE_MODEL wins on packaging. F-series prompt wins on goals/evals/profile/signatures/feature customisation.

---

## Milestone table — F-series

| ID | Name | Status | Date | Notes |
|----|------|--------|------|-------|
| **F0** | Audit | **Done** | 2026-11-03 | |
| **F1** | Feature framework + entitlements | **Done** | 2026-11-03 | |
| **F2** | Profile self-service + HR approval | **Done** | 2026-11-03 | |
| Tenant onboarding | Super Admin company registration (mock) | **Done** | 2026-12-10 | Docs + provision UI; not a public sign-up form |
| **F3** | Employee goal setting + HoD approval + locking | Not started | — | |
| **F4** | Evaluation cycles + appeal | **Partial** | 2026-12-15 | Custom questionnaires + rating bars + reviewer SoD; no goal-link / appeals yet |
| **F5** | Digital signatures | Not started | — | |
| **F6** | Integration + hardening | Not started | — | |

---

## Evaluations questionnaire (this increment)

**Feature:** `hr.evaluations`. Permissions: `evaluations.respond` | `evaluations.release` | `evaluations.view.hr`.

**Custom questionnaire:** HR builds questions (rating bar / text, required) on release — not a fixed default-only form.

**Rating UX:** segmented rating bars (config min–max + labels), not dropdowns.

**Who reviews whom (SoD, frozen on submit):**

| Subject | Reviewer |
|---------|----------|
| Employee (non-HR) | HR Officer |
| HR Officer | **HR Head** |
| HR Head | **Org Admin** (CEO fallback) |

No self-review. HR Head may oversee employee + HR officer queues; Org Admin sees HR Head submissions (`evaluations.view.hr` on admin + CEO).

### Try it

1. `hr@norf.example` → Evaluations (HR) → edit questions → Release
2. `employee@norf.example` → My evaluations → rating bars → submit (reviewer = Mei Tanaka)
3. `hr@norf.example` → My evaluations → submit → reviewed by HR Head (Ava)
4. `hr.head@norf.example` / `admin@norf.example` → open release → see assigned queue only

### Verification

| Command | Result |
|---------|--------|
| `npm run test` | **Pass** — 11 files, **67** tests |

**Notifications:** in-app toast popups + bell feed on eval release/submit (`hr.evaluation_*` routing on by default). Switch demo user to see queued popups.
| `npm run lint` | (existing warnings only) |
| `npm run build` | **Pass** |

---

## Next increment

**Awaiting go** — finish F4 (goal-linked cycles + appeals) or start **F3** goal setting.
