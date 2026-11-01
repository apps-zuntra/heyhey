# HeyHeyy CMS

Separate production CMS for HeyHeyy's public website. It uses the main project's
Supabase instance but has its own staff roles, content tables and deployment.

## Included

- Blog, page, FAQ, pricing, navigation and media content models
- Draft, review, scheduled, published and archived workflows
- Role-based access: editor, reviewer, publisher, admin and owner
- Staff administration and an immutable activity log
- Version history and rollback to a new draft
- SEO fields, automatic slugs and public content delivery
- Protected media uploads to the `cms-media` Storage bucket
- Scheduled items become public at their scheduled timestamp
- The HeyHeyy blog, FAQ and pricing pages consume published CMS records and use
  their existing hard-coded content only when no CMS records exist
- Owner-only platform operations for customers, companies, cards, captured
  contacts, events, registrations, subscriptions and website inquiries
- Audited controls to activate/deactivate cards, show/hide events and unlock
  accounts; Stripe remains the source of truth for payment state

## Run locally

From the repository root:

```bash
npm run cms:dev
```

The CMS opens on `http://localhost:5181`. Environment variables are read from
the repository root `.env` or from deployment settings.

## Database setup

1. Apply the three `20261101`–`20261103` CMS migrations (or run
   `supabase db push`).
2. Deploy the protected media function:

```bash
supabase functions deploy cms-media-upload
```

3. Ensure the function has `SUPABASE_URL` and `SUPABASE_SERVICE_ROLE_KEY`.
4. Give an existing HeyHeyy account CMS access in the Supabase SQL editor:

```sql
insert into public.zuntra_cms_staff (user_id, role)
select id, 'owner'
from public.zuntra_user_accounts
where lower(email) = lower('you@example.com');
```

5. Sign in with that existing HeyHeyy account. Additional staff can then be
   managed from **CMS settings**.

CMS roles are intentionally separate from customer workspace roles. Editors can
draft and edit only content they own or are assigned; reviewers can approve or
return work; publishers can schedule or publish approved work; admins and owners
can assign and archive any content. These rules are enforced in PostgreSQL, not
only in the interface.

| Role | Content access |
| --- | --- |
| Editor | Own/assigned drafts; submit for review |
| Reviewer | Review all content; approve or return to draft |
| Publisher | Publish or schedule approved content |
| Admin | Assign, edit and archive any content; manage staff |
| Owner | Full CMS plus customer, billing and platform operations |

## Build and deploy

```bash
npm run cms:build
```

Deploy `cms/dist` as a static application and route all paths back to
`index.html`. A recommended production hostname is `cms.heyheyy.com`.

For Vercel, create a second project with `cms` as its root directory. The
included `vercel.json` handles SPA routing. Add the three variables from
`.env.example` to that project.
