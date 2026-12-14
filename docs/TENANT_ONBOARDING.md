# Company (tenant) registration

**Status:** Binding for product behavior. Frontend prototype implements Super Admin mock provisioning; production uses the Phase 1 sign-up API (PRD).

## Who creates the company

| Actor | Role | Can create a company? |
|-------|------|------------------------|
| Platform owner | **Super Administrator** | Yes — provisions the tenant |
| Future public sign-up | API + Celery (PRD Phase 1) | Yes — same provisioning result |
| Organization Administrator | Tenant admin | No — configures an existing company |
| HR / employees | Tenant users | No |

Super Administrators are **not** part of a customer’s daily work. They manage tenants, module/feature entitlements, and plans.

## Provisioning result (one step)

Creating a company must produce:

1. **Tenant** record (`id`, `name`, branding defaults)
2. **Default roles** available in the tenant
3. **First Organization Administrator** user (welcome email in production)
4. **Default module + feature entitlements** (platform defaults; Super Admin can change later)
5. **Storage folder** (production); mock only in the frontend

Employees, HR, and Org Admins **cannot** register a new company.

## After the company exists

The **Organization Administrator** owns the company profile:

- Legal name, address, industry, timezone, branding
- Departments and Head of Department appointments
- Inviting users and assigning roles

Super Admin only decides **which services and features** the tenant may use. They do not edit the company’s people data day to day.

## Not employee profile self-service (F2)

Employee profile edits are records **inside** an existing tenant. Sensitive fields need HR approval. That flow never creates a company.

| Account | Who creates it | Who maintains the profile |
|---------|----------------|---------------------------|
| Company (tenant) | Super Administrator, or future sign-up API | Organization Administrator |
| Employee | Org Admin / HR invite | Employee, with HR approval on sensitive fields |

## Prototype

- Settings → **Tenants** (`features.entitle` / Super Admin): create tenant + first Org Admin (mock).
- Seeded tenants: NORF Industries, Apex Logistics.
- No public self-serve company sign-up UI yet; that remains a production API concern documented in `SERVER_ENFORCEMENT.md`.
