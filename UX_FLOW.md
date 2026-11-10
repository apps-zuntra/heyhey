# Zuntra product and UX structure

Zuntra is one account with multiple workspaces. A workspace is either personal or organizational. Both workspace types can create every Zuntra product; choosing a product during signup only selects the first creation flow.

## Product model

| Product | Content created | Primary public action | Workspace follow-up |
|---|---|---|---|
| Business 3.0 | Professional and employee identity pages | Save contact or share details | Contacts and engagement |
| Summit Pass | Public speaker/VIP profiles and operational events | View profile, schedule, register, or present a pass | Registration and check-in |
| Showcase | Property or product presentations | Enquire, book, or request information | Qualified enquiries |
| Creator 3D | Creator identities and portfolios | Explore work or request a commission | Enquiries and connections |

A public speaker profile is content. A private admission credential belongs to an event registration. These remain separate so freely shared profiles never expose access credentials.

## Public website

The home page introduces the promise first, then the four products. Every product provides two next steps: create it or explore its designs. “Create” preserves the product selection through signup.

The workspace choice is presented after the products:

- Personal is for an individual's content and contacts.
- Organization adds shared access, people, departments, brand defaults, and event operations.

Public pages never require the recipient to create an account. The recipient can save contact information, submit their own details, enquire, or follow the product-specific action.

## Authentication

Authentication is fully custom and does not use Supabase Auth. Passwords are hashed with bcrypt through PostgreSQL `pgcrypto`; random session tokens are stored server-side and validated before protected UI appears.

Signup asks for identity, workspace type, and the first product. It creates the account and first workspace together. The user is shown a recovery code once and must save it before continuing.

Signed-out recovery requires the account email, saved recovery code, and a new password. Only the recovery-code digest is stored. Successful recovery rotates the code and revokes every existing session. Five failed login or recovery attempts lock the account for fifteen minutes.

## Workspace shell

Shared navigation:

1. Home
2. Content
3. Contacts
4. Events
5. Insights

Personal workspace management contains Brand & workspace and Publishing defaults. Organization admins additionally see People & access and Departments. Members see daily workspace tools without administrative settings.

The mobile shell uses Home, Content, Contacts, and Events in the bottom navigation. Administrative destinations remain in the menu.

## Home

Home answers “what should I do next?” A published primary item appears first with its QR code and share action. A draft instead offers Review & publish. The four product creation choices follow, then contact and workspace summaries.

## Content library

Content is the common home for cards, event profiles, showcases, and portfolios. Users can filter by type, search, open, edit, publish, or share. Status is always Draft or Published.

Creation uses one three-stage pattern:

1. Details — product-specific content and contact destination.
2. Appearance — imagery, theme, and live preview.
3. Review & publish — visibility, public URL, and publication.

Publishing leads to the item's overview and sharing screen. Draft saving is available throughout. Leaving with unsaved changes requires confirmation.

## Product creation

### Business 3.0

Name, role, company, contact channels, professional links, imagery, theme, review, publish, and share.

### Summit Pass

Public event profile creation asks for the person's identity, event, role, dates, venue, and schedule. Operational event setup handles registration types, attendee credentials, and staff check-in.

### Showcase

Creation asks for the listing or product name, description, price guide, highlights, location, brochure, media, and enquiry destination.

### Creator 3D

Creation asks for creator identity, discipline, studio, introduction, featured work, portfolio, social destinations, and commission/booking link.

## Contacts and context

Every exchange remains linked to its source content. A contact therefore retains the person or item that generated it, the content type, the time, and the submitted note. Event registration records remain in Events and can be associated with contacts later without mixing access credentials into the contact record.

## Organization access

An account may belong to many workspaces.

| Role | Access |
|---|---|
| Owner | All workspace content, settings, members, and role changes |
| Admin | Content, contacts, events, insights, invitations, brand, and departments |
| Member | Content, contacts, events, and insights |

Inviting an existing Zuntra email activates access immediately. Inviting a new email creates a pending membership that activates when the same email registers. Content profiles do not automatically grant workspace access.

## Routes

| Destination | Route |
|---|---|
| Home | `/` |
| Sign in / signup | `/login`, `/signup` |
| Account recovery | `/reset-password` |
| Workspace home | `/app/:workspaceId/home` |
| Content | `/app/:workspaceId/content` |
| Create content | `/app/:workspaceId/content/new-:product` |
| Content overview | `/app/:workspaceId/content/:id` |
| Edit / share | `/app/:workspaceId/content/:id/edit`, `/share` |
| Contacts | `/app/:workspaceId/contacts` |
| Events | `/app/:workspaceId/events` |
| Insights | `/app/:workspaceId/insights` |
| People & access | `/app/:workspaceId/people` |
| Brand & workspace | `/app/:workspaceId/settings/brand` |
| Public content | `/card/:slug` |
| Public registration | `/event/:slug` |
| Staff check-in | `/checkin/:eventId` |

Existing `/admin` and `/app/:workspaceId/cards` links resolve into the new workspace structure so bookmarks can move forward safely.
