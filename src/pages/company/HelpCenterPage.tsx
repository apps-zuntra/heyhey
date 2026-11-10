import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  BarChart3,
  BookOpen,
  CreditCard,
  HelpCircle,
  Mail,
  MessageSquare,
  QrCode,
  Search,
  Settings,
  Shield,
  Sparkles,
  Users,
} from 'lucide-react';
import { SiteHeader } from '../../components/marketing/SiteHeader';
import { SiteFooter } from '../../components/marketing/SiteFooter';
import './help-center.css';

type Article = {
  id: string;
  title: string;
  summary: string;
  steps: string[];
  updated: string;
};

type HelpCollection = {
  id: string;
  title: string;
  description: string;
  icon: React.ComponentType<{ size?: number; strokeWidth?: number }>;
  tone: string;
  articles: Article[];
};

const collections: HelpCollection[] = [
  {
    id: 'getting-started',
    title: 'Getting started',
    description: 'Create your account, build your first card, and learn the essentials.',
    icon: Sparkles,
    tone: 'coral',
    articles: [
      { id: 'create-first-card', title: 'Create your first HeyHeyy card', summary: 'Set up a complete digital card and publish it in a few minutes.', updated: 'Updated this week', steps: ['Create an account or sign in to your workspace.', 'Choose Create Card and select a template that fits your role.', 'Add your name, job title, photo, company, and the contact channels you want to share.', 'Review the live phone preview, then save and open your public card link.'] },
      { id: 'choose-template', title: 'Choose and customize a card template', summary: 'Understand layouts, colors, photos, and live previews.', updated: 'Updated this week', steps: ['Open the card editor or HeyHeyy Studio.', 'Browse Professional, Creative, Sales, and Local business templates.', 'Choose a template and set your brand colors and artwork.', 'Check the phone preview at mobile size before saving.'] },
      { id: 'profile-photo', title: 'Add a profile photo and company logo', summary: 'Prepare images that stay clear across cards and signatures.', updated: 'Updated recently', steps: ['Use a square portrait with the face centered and room around the edges.', 'Upload the portrait from Edit Profile & Photo.', 'Workspace owners can add the company logo in workspace settings.', 'Preview both the card and email signature before publishing.'] },
    ],
  },
  {
    id: 'digital-cards',
    title: 'Digital business cards',
    description: 'Edit card details, privacy controls, templates, and contact actions.',
    icon: CreditCard,
    tone: 'blue',
    articles: [
      { id: 'edit-card', title: 'Edit a digital business card', summary: 'Update identity, contact channels, biography, and design.', updated: 'Updated this week', steps: ['Open Workspace and select Cards.', 'Choose the card you want to update and open Edit.', 'Change the details, links, visibility, or template.', 'Save your changes. The same public link and QR code will show the update.'] },
      { id: 'contact-visibility', title: 'Control which contact details are visible', summary: 'Choose exactly what a visitor can see and tap.', updated: 'Updated recently', steps: ['Open the card editor and find Contact channels.', 'Turn email, phone, website, WhatsApp, LinkedIn, or calendar on or off.', 'Use the live preview to verify the public result.', 'Save the card. Hidden values are excluded from the public card and exports.'] },
      { id: 'save-contact', title: 'How Save contact works', summary: 'Explain the app-free contact save experience for recipients.', updated: 'Updated recently', steps: ['A visitor opens your card in any modern browser.', 'They select Save contact.', 'HeyHeyy generates a standard vCard file with the details you made public.', 'The visitor confirms the save in Apple Contacts, Google Contacts, or Outlook.'] },
    ],
  },
  {
    id: 'sharing',
    title: 'Sharing and QR codes',
    description: 'Share by link, QR code, NFC card, wallet, or meeting background.',
    icon: QrCode,
    tone: 'yellow',
    articles: [
      { id: 'share-card', title: 'Share your HeyHeyy card', summary: 'Use the link, QR code, or native share sheet.', updated: 'Updated this week', steps: ['Open your live card.', 'Select Share card to open the device share options.', 'Send the link in a message, email, social profile, or chat.', 'The recipient can view and save it without installing an app.'] },
      { id: 'qr-reveal', title: 'Show and scan your card QR code', summary: 'Use the pull-down QR interaction and full-screen code.', updated: 'Updated this week', steps: ['Open a Scan & Share card.', 'Pull the card content down or select Show QR code.', 'Increase brightness and hold the screen steady.', 'The other person scans with their normal camera and opens the card link.'] },
      { id: 'nfc-write', title: 'Write your HeyHeyy link to an NFC card', summary: 'Program a compatible NFC tag with your permanent card URL.', updated: 'Updated recently', steps: ['Copy the public card link from your card.', 'Open a trusted NFC writing app on your phone.', 'Create a URL record, paste the link, and write it to an unlocked NTAG213, NTAG215, or NTAG216 tag.', 'Test the NFC card on another phone before using it.'] },
    ],
  },
  {
    id: 'email-signatures',
    title: 'Email signatures',
    description: 'Design, copy, download, and install branded email signatures.',
    icon: Mail,
    tone: 'pink',
    articles: [
      { id: 'create-signature', title: 'Create a HeyHeyy email signature', summary: 'Build a branded signature connected to your live card.', updated: 'Updated today', steps: ['Open HeyHeyy Studio and select Email Signature.', 'Choose the cardholder, layout, font, theme, size, and visible contact fields.', 'Add an optional campaign banner or change the Save contact label.', 'Select Copy formatted signature when the preview is ready.'] },
      { id: 'install-gmail', title: 'Install your signature in Gmail', summary: 'Paste the formatted signature into Gmail settings.', updated: 'Updated today', steps: ['Copy the formatted signature from HeyHeyy.', 'In Gmail, open Settings, then See all settings.', 'Under General, find Signature and create a new signature.', 'Paste, choose the defaults for new emails and replies, then save changes.'] },
      { id: 'install-outlook-apple', title: 'Install in Outlook or Apple Mail', summary: 'Add the same signature to desktop and web mail clients.', updated: 'Updated today', steps: ['Copy the formatted signature from HeyHeyy.', 'In Outlook, use Settings → Mail → Compose and reply. In Apple Mail, use Settings → Signatures.', 'Paste the signature into the editor and select the account.', 'Send yourself a test email to verify images, spacing, and links.'] },
    ],
  },
  {
    id: 'workspace-admin',
    title: 'Workspace and team admin',
    description: 'Manage cards, members, roles, departments, and brand settings.',
    icon: Users,
    tone: 'green',
    articles: [
      { id: 'invite-members', title: 'Invite people to a workspace', summary: 'Add teammates and choose the right access role.', updated: 'Updated recently', steps: ['Open Workspace settings and select Members.', 'Choose Invite member and enter their work email.', 'Assign Member, Admin, or Owner access based on what they need to manage.', 'Send the invitation and check its status in the member list.'] },
      { id: 'team-cards', title: 'Create and manage team cards', summary: 'Keep team identity consistent from one workspace.', updated: 'Updated recently', steps: ['Open Cards in the admin workspace.', 'Create a card and assign the cardholder and department.', 'Apply the approved template, company logo, and brand colors.', 'Review the public link before making the card active.'] },
      { id: 'roles-permissions', title: 'Understand workspace roles', summary: 'Know what owners, admins, and members can change.', updated: 'Updated recently', steps: ['Owners control billing, workspace deletion, roles, and all content.', 'Admins manage cards, contacts, events, and most workspace settings.', 'Members access the cards and tools assigned to them.', 'Review roles whenever responsibilities or employment change.'] },
    ],
  },
  {
    id: 'contacts-leads',
    title: 'Contacts and lead capture',
    description: 'Collect details, organize follow-up, export contacts, and measure results.',
    icon: BarChart3,
    tone: 'violet',
    articles: [
      { id: 'exchange-details', title: 'Collect details with Exchange contact', summary: 'Let visitors share their information back with you.', updated: 'Updated this week', steps: ['The visitor opens your card and selects Exchange details.', 'They add their name and at least one contact method.', 'After submission, the contact appears in your workspace Contacts list.', 'Assign an owner, add a follow-up date, and move it through your pipeline.'] },
      { id: 'export-contacts', title: 'Export workspace contacts', summary: 'Download clean contact data for follow-up or migration.', updated: 'Updated recently', steps: ['Open Contacts in the workspace.', 'Apply any filters needed for the export.', 'Choose Export and select CSV or vCard where available.', 'Open the downloaded file and confirm the fields before importing elsewhere.'] },
      { id: 'analytics', title: 'Understand card and QR analytics', summary: 'Read views, scans, saves, shares, and link interactions.', updated: 'Updated recently', steps: ['Open Analytics from the workspace navigation.', 'Choose the date range and card or event you want to review.', 'Compare views with saves, exchanges, shares, and link clicks.', 'Use source and device breakdowns to improve where and how you share.'] },
    ],
  },
  {
    id: 'account-security',
    title: 'Account and security',
    description: 'Sign in, recover access, protect data, and manage account settings.',
    icon: Shield,
    tone: 'navy',
    articles: [
      { id: 'sign-in-recovery', title: 'Sign in or recover account access', summary: 'Use the recovery flow when a password is unavailable.', updated: 'Updated recently', steps: ['Open Sign in and enter the email connected to your account.', 'If needed, choose the recovery option and enter your recovery code.', 'Set a new password after the recovery check succeeds.', 'Store the newly issued recovery code somewhere secure and private.'] },
      { id: 'privacy-security', title: 'How HeyHeyy protects card and contact data', summary: 'Understand public fields, private workspace data, and safe links.', updated: 'Updated recently', steps: ['Only fields enabled on a card are returned to its public view.', 'Workspace contacts and administration remain behind authenticated access.', 'Links and exports are sanitized before they are rendered or downloaded.', 'Review card visibility and member roles regularly.'] },
      { id: 'delete-account', title: 'Delete your HeyHeyy account', summary: 'Prepare data and remove an account safely.', updated: 'Updated recently', steps: ['Export any contacts or card information you need to keep.', 'Cancel an active paid subscription before deletion.', 'Open account settings and choose Delete account.', 'Confirm the account password and review the permanent deletion notice.'] },
    ],
  },
  {
    id: 'billing',
    title: 'Plans and billing',
    description: 'Understand plan limits, seats, invoices, and subscription changes.',
    icon: Settings,
    tone: 'sand',
    articles: [
      { id: 'plans', title: 'Compare HeyHeyy plans', summary: 'Choose the right card and workspace features for your needs.', updated: 'Updated recently', steps: ['Visit the Pricing page for the current plan comparison.', 'Check card, seat, team management, and analytics limits.', 'Choose an individual plan or a workspace plan based on who will manage cards.', 'Contact sales when you need enterprise onboarding or custom terms.'] },
      { id: 'manage-subscription', title: 'Manage your subscription', summary: 'Review status, renewal timing, seats, and cancellation.', updated: 'Updated recently', steps: ['Open Billing in your workspace settings.', 'Review the plan, billing interval, seat limit, and renewal date.', 'Make the required subscription change through the billing controls.', 'Keep the confirmation for your records.'] },
      { id: 'billing-help', title: 'Get help with a billing question', summary: 'Send support the information needed to investigate quickly.', updated: 'Updated recently', steps: ['Open Contact support from the Help Center.', 'Use the billing category and identify the workspace.', 'Describe the charge or subscription issue without sharing full payment card details.', 'Include the invoice date or reference when available.'] },
    ],
  },
];

const featuredIds = ['create-first-card', 'create-signature', 'share-card', 'team-cards'];

export const HelpCenterPage: React.FC = () => {
  const [query, setQuery] = useState('');
  const [selectedArticle, setSelectedArticle] = useState<Article | null>(null);
  const searchRef = useRef<HTMLInputElement>(null);
  const allArticles = useMemo(() => collections.flatMap((collection) => collection.articles.map((article) => ({ article, collection }))), []);
  const featured = featuredIds.map((id) => allArticles.find((item) => item.article.id === id)).filter(Boolean) as typeof allArticles;
  const normalizedQuery = query.trim().toLowerCase();
  const results = normalizedQuery
    ? allArticles.filter(({ article, collection }) => [article.title, article.summary, collection.title].some((value) => value.toLowerCase().includes(normalizedQuery)))
    : [];

  useEffect(() => {
    const previousTitle = document.title;
    document.title = 'HeyHeyy Help Center | Guides and Support';
    const onKeyDown = (event: KeyboardEvent) => {
      if ((event.metaKey || event.ctrlKey) && event.key.toLowerCase() === 'k') {
        event.preventDefault();
        searchRef.current?.focus();
      }
      if (event.key === 'Escape' && selectedArticle) setSelectedArticle(null);
    };
    window.addEventListener('keydown', onKeyDown);
    return () => { document.title = previousTitle; window.removeEventListener('keydown', onKeyDown); };
  }, [selectedArticle]);

  const openArticle = (article: Article) => {
    setSelectedArticle(article);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  return (
    <div className="marketing site help-center-page">
      <SiteHeader />
      <main>
        <section className="help-hero">
          <div className="help-hero__inner">
            <span className="help-kicker"><BookOpen size={15} /> HeyHeyy Help Center</span>
            <h1>{selectedArticle ? 'A clear answer, right when you need it.' : 'How can we help?'}</h1>
            <p>{selectedArticle ? 'Follow the guide below, or search the full support library.' : 'Find setup guides, sharing tips, workspace instructions, and answers for every HeyHeyy tool.'}</p>
            <div className="help-search">
              <Search size={21} />
              <input ref={searchRef} type="search" value={query} onChange={(event) => setQuery(event.target.value)} placeholder="Search for articles and guides…" aria-label="Search the HeyHeyy Help Center" />
              <kbd>⌘ K</kbd>
            </div>
            {normalizedQuery && (
              <div className="help-search-results" role="region" aria-label="Search results">
                <div className="help-search-results__heading">{results.length ? results.length + ' helpful result' + (results.length === 1 ? '' : 's') : 'No matching articles yet'}</div>
                {results.slice(0, 8).map(({ article, collection }) => (
                  <button key={article.id} type="button" onClick={() => { openArticle(article); setQuery(''); }}>
                    <span><strong>{article.title}</strong><small>{collection.title}</small></span><ArrowRight size={16} />
                  </button>
                ))}
                {!results.length && <p>Try “QR”, “signature”, “contact”, or “workspace”.</p>}
              </div>
            )}
          </div>
        </section>

        {selectedArticle ? (
          <ArticleView article={selectedArticle} allArticles={allArticles} onBack={() => setSelectedArticle(null)} onOpen={openArticle} />
        ) : (
          <>
            <section className="help-featured">
              <div className="help-section-heading"><div><span>Start here</span><h2>Popular guides</h2></div><p>The quickest paths through the most common HeyHeyy tasks.</p></div>
              <div className="help-featured__grid">
                {featured.map(({ article, collection }, index) => (
                  <button key={article.id} type="button" onClick={() => openArticle(article)}>
                    <span className="help-featured__number">0{index + 1}</span>
                    <div><small>{collection.title}</small><strong>{article.title}</strong><p>{article.summary}</p></div>
                    <ArrowRight size={18} />
                  </button>
                ))}
              </div>
            </section>

            <section className="help-collections">
              <div className="help-section-heading"><div><span>Browse by topic</span><h2>Help collections</h2></div><p>Original guides written around the features available in HeyHeyy.</p></div>
              <div className="help-collections__grid">
                {collections.map((collection) => {
                  const Icon = collection.icon;
                  return (
                    <article key={collection.id} className={'help-collection help-collection--' + collection.tone}>
                      <div className="help-collection__top"><span><Icon size={22} strokeWidth={1.8} /></span><small>{collection.articles.length} articles</small></div>
                      <h3>{collection.title}</h3>
                      <p>{collection.description}</p>
                      <div className="help-collection__articles">
                        {collection.articles.map((article) => (
                          <button key={article.id} type="button" onClick={() => openArticle(article)}><span>{article.title}</span><ArrowRight size={14} /></button>
                        ))}
                      </div>
                    </article>
                  );
                })}
              </div>
            </section>
          </>
        )}

        <section className="help-contact">
          <div><span><MessageSquare size={21} /></span><div><small>Still need a hand?</small><h2>Talk to the HeyHeyy team.</h2><p>Tell us what you are trying to do and where you got stuck.</p></div></div>
          <a href="/contact">Contact support <ArrowRight size={16} /></a>
        </section>
      </main>
      <SiteFooter />
    </div>
  );
};

const ArticleView: React.FC<{
  article: Article;
  allArticles: { article: Article; collection: HelpCollection }[];
  onBack: () => void;
  onOpen: (article: Article) => void;
}> = ({ article, allArticles, onBack, onOpen }) => {
  const parent = allArticles.find((item) => item.article.id === article.id)?.collection;
  const related = (parent?.articles || []).filter((item) => item.id !== article.id).slice(0, 3);
  return (
    <section className="help-article">
      <button type="button" className="help-article__back" onClick={onBack}><ArrowLeft size={16} /> All help collections</button>
      <div className="help-article__layout">
        <article className="help-article__content">
          <div className="help-article__meta"><span>{parent?.title}</span><span>{article.updated}</span></div>
          <h2>{article.title}</h2>
          <p className="help-article__summary">{article.summary}</p>
          <div className="help-article__note"><HelpCircle size={20} /><p>Before you begin, sign in to the workspace that owns the card or content you want to change.</p></div>
          <h3>Follow these steps</h3>
          <ol>{article.steps.map((step, index) => <li key={step}><span>{index + 1}</span><p>{step}</p></li>)}</ol>
          <div className="help-article__done"><strong>You’re all set</strong><p>Your changes should appear immediately. Refresh the public card or email preview if it was already open.</p></div>
          <div className="help-article__feedback"><span>Did this answer your question?</span><div><button type="button" aria-label="This article was not helpful">Needs work</button><button type="button" aria-label="This article was helpful">Yes, it helped</button></div></div>
        </article>
        <aside className="help-article__aside">
          <span>In this collection</span>
          <h3>{parent?.title}</h3>
          {related.map((item) => <button key={item.id} type="button" onClick={() => onOpen(item)}>{item.title}<ArrowRight size={14} /></button>)}
          <a href="/contact"><MessageSquare size={16} /> Contact support</a>
        </aside>
      </div>
    </section>
  );
};

export default HelpCenterPage;
