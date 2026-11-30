# Go-Wheels website audit and refinement plan

Audit date: 30 November 2026. Source: the live site at https://gowheels.co.ke/, read page by page. The GitHub repository was empty, so the site's code is not here: it lives in WordPress.

---

## 1. What the site is built on

| Layer | What is in use |
|---|---|
| CMS | WordPress 6.9 |
| Theme | Hello Elementor (no child theme) |
| Page builder | Elementor 4.0.8 with Elementor Pro (popups, forms, motion effects, sticky) |
| Add-ons | ElementsKit Lite (header menu, tabs, accordion, testimonials, blog grid), JetEngine, "Skyboot" custom icons |
| Fleet / booking | WooCommerce 10.7 (cars are products), a price/brand/fuel filter plugin on **Hire a Car**, Elementor Pro popup #1125 used as the **Book Now** form on the category pages |
| Forms | Elementor Pro forms (Contact, Rent to Own, Car Import, Booking popup) and Contact Form 7 (Earn With My Car) |
| WhatsApp | "Social Chat" (`wp-whatsapp-chat`, the `.qlwapp` floating button) and FormyChat (`social-contact-form`) |
| Analytics | Google Site Kit and Google Tag Manager (GTM-NSR2HSMV) with consent mode |

All page content (text, images, layout) is stored in the WordPress database as Elementor data, not in files. So I am **not** rebuilding pages or exporting them to another stack. The upgrade is a small WordPress plugin, **`gowheels-refine`**, that sits on top of the existing site:

- It adds one stylesheet and one small script after Elementor's own.
- It changes no page content, menu, form, product or setting in the database.
- Deactivating it puts the site back exactly as it is today.

### Brand tokens found in Elementor's global kit (post 14)

- Primary `#C8A951` (champagne gold), secondary `#A47C1B` (ochre gold), grey `#555555`
- On the pages: black `#000`, warm cream section backgrounds (about `#F6F1EA`), white cards
- Global font is **Lexend**, but the pages also load **Poppins, Inter and Outfit**. Each of those comes in all 18 weights and italics, so 4 font families are downloaded on every page.
- Global headings use `text-transform: capitalize`, which is why the hero reads "Hire A Car, List Your Car And Earn, Or Rent A Car To Own".

---

## 2. Page inventory (current structure, kept as is)

Main navigation is **Home · Hire A Car · Kenya Travel Packages · Earn with My Car**, plus a **Contact Us** button.
Footer has **Quick Links**, **Policies**, **Contact Info** and social links (LinkedIn, Instagram, X, TikTok).

| Page | URL | Sections (in order) |
|---|---|---|
| Home | `/` | Hero (social proof, headline, Booking Now / Get in Touch) → About Us → Amazing Car Hire Services (Airport Transfers, Short-Term Rentals, Long-Term Rentals as sticky stacking cards) → "Drive The Journey You Deserve" banner → How It Works (4 tabs) → Customer Reviews slider → FAQ accordion (5) → Latest News & Insights (3 posts) → footer |
| About Us | `/about-us/` | Page title → About Go-Wheels + 5 stats → Certifications → Meet Our Top Drivers → CTA banner |
| Hire a Car | `/hire-a-car/` | Page title → filter sidebar (price, category, brand, fuel, transmission) → "Cars Collection" WooCommerce grid (55 products) |
| Vehicle categories | `/1️⃣-town-economy-cars/`, `/corporate-executive-cars/` (Economy Sedans), `/3️⃣-safari-tour-cars/`, `/4️⃣-family-group-travel-suvs-vans/`, `/5️⃣-buses-shuttles/`, `/6️⃣-pickups-utility-vehicles/`, `/7️⃣-weddings-events-cars/` | Category title → car cards (code, name, seats, cc, fuel, gearbox, day/month price, **Book Now** → booking popup) |
| Car detail | `/product/{car}/` | WooCommerce single product (price, variations, Add to cart, description, reviews) |
| Kenya Travel Packages | `/kenya-travel-car-hire-packages/` | Hero with WhatsApp CTA → package cards (Airport + Hotel, Safari, 4x4, Camping, Car + Bike, City & Corporate, Cross-Country, Overland), each with **Request Quote** and **Plan This Trip** (WhatsApp) |
| Earn With My Car | `/earn-with-my-car/` | Car Leasing intro → How it works (4 steps) → Benefits → What we lease (6 groups) → Sample earnings table → CF7 submission form |
| Rent to Own | `/rent-to-own-page/` | Intro → How it works → Ideal for → 4 trust points → 6-step strip → quote form → contact strip |
| Car Import | `/car-import-services/` | Hero → We Import From / Services Include → booking form |
| FAQs | `/faqs/` | **Template placeholder content** (see 5.1) |
| Testimonials | `/testimonials/` | **Template placeholder content** (see 5.1) |
| Blog | `/blog/` | Post archive (69 posts), paginated |
| Contact | `/contact/` | Phone, email, hours → Google Map → contact form |
| Terms & Policies | `/terms-and-policies/`, `/go-wheels-car-hire-sales-ltd/` | Long-form agreement |

Airport Transfers, Short-Term Rentals and Long-Term Rentals have **no pages of their own**. They exist only as the three service cards on the homepage, and those cards' buttons point to `#` (see 5.2).

---

## 3. What I intend to improve

### Visual layer (CSS only; no content changes)
1. **Typography.** Headings use **Poppins** (already the visible face of the brand) and body text uses **Inter**. Only the weights in use are loaded (Poppins 500/600/700, Inter 400/500/600) instead of all 18 weights and italics of each, which removes about 36 font files per page. Lexend (the kit's global font, served locally) and Outfit (two small uses) are left as they are. Headings get tighter tracking and proper sentence case: the capitalize transform is removed, but the stored text is untouched. The type scale is fluid, so headings don't jump between breakpoints.
2. **Colour.** Same palette, used with more discipline. Ochre gold is for actions and accents only, near-black ink is for type and the footer, and warm cream/paper are for section rhythm. Button gold is deepened slightly (`#A47C1B` → `#8F6C17`) so white button text passes WCAG AA. It reads as the same colour.
3. **Spacing and alignment.** Consistent section padding, max line length on body copy, and an even gap between cards.
4. **Buttons.** One button system: solid gold primary, ink-outline secondary, quiet hover lift and a visible keyboard focus ring. Elementor's "wobble" hover animation is replaced with a calmer one.
5. **Header.** A sharper white bar with a hairline border, gold underline for the active and hovered menu item, and a stronger **Contact Us** button. The bar gets a soft shadow once the page scrolls.
6. **Service cards (home).** The sticky stacking effect is kept. The cards get larger image ratios, better type and a hairline frame.
7. **Fleet cards** (Hire a Car grid, category pages, related products). Consistent image ratio on a soft studio-grey backdrop, clearer price ("KSh 3,500 / day"), full-width Book Now, gentle hover lift. The filter sidebar gets calmer chips.
8. **How It Works tabs, FAQ accordion, reviews slider, blog cards.** Same widgets, refined borders, states and type.
9. **Forms.** All Elementor, CF7 and WooCommerce inputs share one style, with larger touch targets, clear focus states and a gold submit button.
10. **Footer.** Ink background with a fine gold top rule, better column rhythm, muted link colour with a gold hover, and the logo given a proper light plate instead of a hard white box.
11. **Motion.** One subtle reveal-on-scroll for section content, plus hover transitions. Everything is off when the visitor has "reduce motion" turned on.

### Usability
12. **Mobile action bar.** On phones a slim bar is fixed to the bottom with **Call**, **WhatsApp** and **Book a car**, using the existing number and the existing `/hire-a-car/` page. The floating WhatsApp bubble is hidden on phones only, because it covered body text. It stays on tablet and desktop.
13. **Broken WhatsApp links fixed.** See 5.3. Every `wa.me` link and the floating chat button currently point to `2540793373705`. The plugin corrects the format to `254793373705` in the browser as a safety net. The permanent fix is a one-line settings change (see DEPLOY.md).
14. **Mobile layout bugs.** The second About image no longer slides off the left edge, the hero type no longer crowds, and tap targets are at least 44px.
15. **Accessibility.** Visible focus outlines, AA contrast on buttons and muted text, `aria-label`s on icon-only buttons (hamburger, slider arrows, social icons), and the "Skip to content" link styled so it works.

### Performance
16. Trim the Google Fonts payload (item 1), preconnect to the font host, and lazy-load images below the fold that WordPress missed. There are no new libraries and no jQuery dependency.

## 4. Existing components I will keep

Everything functional stays exactly as it is wired today:

- Header (Elementor template 248) and the ElementsKit nav menu, including the mobile hamburger
- Footer (Elementor template 283)
- Every homepage section, including the hero, the progress bars (pending your decision, see 5.4), the sticky stacking service cards, the How It Works tabs, the testimonial slider, the FAQ accordion and the blog grid
- WooCommerce products, the Hire a Car filters, product pages and the cart/checkout path
- Category pages and their **Book Now → popup #1125** booking form
- All Elementor Pro and Contact Form 7 forms, their fields and where they send
- Social Chat WhatsApp widget (restyled, not replaced) and FormyChat
- Google Site Kit, GTM and consent mode
- All URLs, menus and page slugs (nothing is renamed or redirected)

## 5. Inconsistencies that need the owner's confirmation

I have **not** changed any of these. Each needs a decision from Go-Wheels. They are listed by priority.

### 5.1 Placeholder (template) content is live
- **`/faqs/`**: Lorem ipsum headings and answers such as "How to Change my Photo from Admin Dashboard?" and "How to Change my Subscription Plan using PayPal". *Suggest:* move the five real FAQs from the homepage here, or unpublish the page.
- **`/testimonials/`**: Lorem ipsum reviews attributed to "Ashik Bro – ceo", "Shadin Biswas" and "Mukti Biswas". *Suggest:* replace them with the three real homepage reviews or genuine Google reviews, or unpublish the page. Fake-looking reviews hurt trust.
- **`/car-import-services/`**: Lorem ipsum under "Book Your Best Cars here", "Odiovi verra tincidunt tristique ullamcor" under "More Locations", a car dropdown offering "Bmw / Toyota / Honda / Tata", and a breadcrumb that reads "Booking".
- **About Us → Meet Our Top Drivers**: the same driver card ("Shantel Shanny – Airport Transfer Specialist") appears three times.
- **About Us → Certifications**: the heading has no visible certifications under it.
- `/hello-world/` (WordPress default post), `/hire-a-car-old/`, `/cars/`, `/listings/` and `/404-2/` are published and indexable. `/cars/` and `/listings/` are empty pages. (A header block hidden on all devices still contains "Hire a car Old" and a "View All → /cars" button; visitors can't see it, but it can be deleted.)

### 5.2 Dead or misdirected buttons
- Homepage service cards: **Airport Transfers → "View Service" → `#`**, **Short-Term Rentals → "View Service" → `#`**, **Long-Term Rentals → "View Project" → `#`**. There is no page for these services. Please confirm where each should go. Possible targets are `/kenya-travel-car-hire-packages/` (Airport), `/hire-a-car/` (Short-term) and `/earn-with-my-car/` or a monthly-rental page (Long-term). "View Project" should probably read "View Service".
- The Short-Term Rentals card shows the **Airport Transfers description word for word** ("On-time airport transfers in Nairobi & Mombasa…"). It needs its own sentence.

### 5.3 WhatsApp number is malformed (high priority, affects enquiries)
- The Social Chat floating button and all 9 "Plan This Trip / Plan My Trip on WhatsApp" links use **`+2540793373705`**. WhatsApp needs the country code without the leading 0: **`254793373705`**. As configured, these links open "phone number shared via url is invalid".
- The plugin rewrites these in the browser so they work now. Please also fix the source:
  - **Social Chat → Contacts → Phone**: `254793373705`
  - **Kenya Travel Packages**: edit the 9 button links in Elementor
- Please confirm that **0793 373 705** is the WhatsApp line, not 0723 630 231.

### 5.4 Statistics that conflict
| Claim | Where |
|---|---|
| **100+** satisfied customers | Home hero |
| **10k+ / 10,000+** satisfied customers | Footer text, About Us, Car Import page |
| **6+ years** in business | About Us |
| **© 2022** ("Go wheels © 2022 – Design and Developed by frontnineadvisory.com") | Hidden footer block |
| **Excellent 4.8/5 rating** | Home hero. No source is given (Google? how many reviews?) |
| **95% "Confirm and Pay" / 92% "Complete Reservation"** | Home About progress bars. It is not clear what these measure. *Suggest:* remove them or relabel them as real metrics. |
| **200+** car owners | Earn With My Car and About Us (these agree) |

Please confirm the true customer count and founding year.

### 5.5 Location and address conflicts
- Footer (visible on most pages): **"Northern Bypass, off Kiambu Road, near Glee Hotel, Runda, Nairobi."**
- Travel Kenya with Ease page footer, and a hidden home footer block: **"\*Muthaiga N. \*Kahawa Sukari Opposite Quickmart."**
- Contact page map pin: about −1.2156, 36.8318 (the Muthaiga North / Runda area)

Please confirm whether there are two branches (Runda and Kahawa Sukari) or one current address.

- Towns served: the About page says "Nairobi, Mombasa, Nanyuki, and **Nanyuki**". Every other page says Nairobi, Mombasa, Nanyuki and **Naivasha**.

### 5.6 Working hours conflict
- Hidden footer: "06:00 AM – 22:00 PM" (and "22:00 PM" mixes 24-hour and 12-hour formats)
- Contact page: "Mon – Thu: 6am – 10pm, Sat – Sun: 6am – **9am**". **Friday is missing**, and 9am is probably meant to be 9pm.
- Rent to Own page: "Available 24/7"

### 5.7 Copyright and credits
- The visible footer says "©Copyright 2026 | All Rights Reserved". The hidden block says "© 2022". The plugin does not alter either.

### 5.8 Smaller copy issues (all visible)
- Contact page breadcrumb: "Home – **Contct**"
- Footer services list: "**Mis** Suvs" (probably "Mid SUVs"), "Executive Vans **&B**uses", "Family & Group Travel **( Vans)**"
- Hero button reads "**Booking Now**" (probably "Book Now")
- The Rent to Own page shows its SEO title as visible text: "Rent to Own a Car in Kenya | Flexible Car Ownership Plans | Go-Wheels"
- Category page 2 has the slug `/corporate-executive-cars/` but the title "Economy Sedans". Category slugs contain emoji (`1️⃣`), which become `%ef%b8%8f%e2%83%a3` in links and look broken when shared.
- Hire a Car filters show empty options: "Economy Cars (0)", "BMW (0)", "Electric (0)"
- Nissan Sylphy card lists both "Petrol" and "Diesel", where the other cards show the gearbox
- Duplicate blog posts: `top-5-most-reliable-executive-cars-for-business-travelers` and `…-2`
- Social Chat contact name is still the plugin default ("John Doe").
- The live homepage logs a JavaScript error, `gsap is not defined` (found without the plugin installed). Some script expects the GSAP animation library and it isn't loaded. Nothing visible breaks, but it should be checked.

---

## 6. Recommended visual changes (summary)

| Area | Before | After |
|---|---|---|
| Type | 4 families, 36+ font files, Title Case Everywhere | Poppins headings and Inter body with sentence case, 6 font files for those two |
| Buttons | Mixed gold, white, black and wobble animation | One primary (deep gold), one secondary (ink outline), calm lift on hover, AA contrast |
| Sections | Flat white/cream blocks | Alternating paper/cream rhythm with fine hairlines. Dark ink for the CTA banner and footer. |
| Cards | Thin grey border, mixed ratios | Hairline frame, consistent image ratio, refined price and CTA, soft hover depth |
| Mobile | WhatsApp bubble over text, image off-canvas, small taps | Bottom action bar (Call · WhatsApp · Book), fixed overflow, 44px targets |
| Footer | Black slab, white logo box | Ink with a gold hairline, tidy columns, muted links, gold hover |

The deliberate restraint keeps the site from looking template-made: no gradients on text, glassmorphism, emoji or stock icon sets are added, and nothing about the content or layout order changes.

---

## 7. Update: v1.1 (re-audit, 30 November 2026)

Re-tested every page against the live site with the plugin applied (desktop 1440px, tablet 820px, phone 390px).

### Plugin bugs found and fixed
| Problem | Fix |
|---|---|
| A 58px ivory strip sat above every hero, pushing pages down. A padding rule meant for plain WordPress templates matched Elementor pages too. | The rule now applies only to pages not built with Elementor (blog, posts, policies). |
| Removing the kit's Title Case exposed inconsistent stored text ("Amazing car hire Services", "How it works Car Rental Process"). | The site's own heading case is kept. Sentence case would read more premium, but the stored headings must be edited first (owner action). |
| White text on champagne buttons (Contact "Send", category "Book Now") measured 2.3:1. | Ink text on champagne (9.6:1). |
| Category page banners kept the old gold wash while other inner pages used ink. | Same ink band on all inner pages. |
| The WhatsApp bubble covered the Hire a Car filters and body copy. | Moved to the bottom-right on tablet/desktop. It stays WhatsApp green. Phones keep the action bar. |
| On tablet the menu button floated about 120px from the edge (the hidden Contact Us column still took space). | That column collapses on tablet only. |
| "View Service" links on the service cards were 9px tall to tap. | 55px invisible tap area. The look is unchanged. |

### Still needs the owner's confirmation
Everything in section 5 is still live (checked 30 Nov 2026). One new item:
- The menu links to `/about-us/%20` (a trailing space in the URL). It redirects (301) to `/about-us/`, so it works, but the menu item's URL should be corrected in **Appearance → Menus**.

### Tests (before vs after, 16 pages × desktop and phone)
- No links, form fields or buttons lost; no horizontal scroll; no new JavaScript errors.
- The only link changes are the 9 Kenya Travel Packages WhatsApp links, now corrected to `254793373705`.
- Working: Book Now booking popup, How It Works tabs, FAQ accordion, contact form validation, mobile menu open/close, and the mobile action bar (Call, WhatsApp, Book a car), which hides while the menu is open.
