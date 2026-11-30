# Installing the Go-Wheels refinement

`gowheels-refine` is a small WordPress plugin. It changes how the existing site looks and adds a few usability touches. It does not change any page text, image, menu, product, form or setting. **Turn it off and the site is exactly as it was.**

## Before you start
1. **Take a backup** (hosting panel, or UpdraftPlus / All-in-One WP Migration): files and database.
2. Best practice: try it on a staging copy first. If your host has no staging, install it on the live site outside busy hours. Rollback takes about 30 seconds (see below).

## Install
1. Zip the `gowheels-refine` folder (the folder itself, so the zip contains `gowheels-refine/gowheels-refine.php`).
2. WordPress admin → **Plugins → Add New → Upload Plugin** → choose the zip → **Install Now** → **Activate**.
3. Clear caches: your caching plugin (if any), Elementor → **Tools → Regenerate CSS & Data**, and the host or CDN cache.
4. Open the site in a private window and look at Home, Hire A Car, a vehicle category, Kenya Travel Packages and Contact. Open the site on a phone too.

## Roll back
**Plugins → Installed Plugins → Go-Wheels Refine → Deactivate** and clear caches. Nothing else was changed, so nothing else needs undoing.

## What the plugin does
- Adds one stylesheet and one small script (no libraries). Both load after Elementor.
- Loads Cormorant Garamond (serif, for display headings), Poppins (500/600/700) and Inter (400/500/600) instead of the 18 weights and italics Elementor loads for Poppins and Inter, to cut font downloads.
- Applies the **premium theme**: ink and champagne-gold surfaces, serif display headings, tracked uppercase buttons, sharper corners and hairline gold details. All text, prices, links and features are unchanged.
- Corrects the WhatsApp number in the browser (see below).
- On phones, shows a slim **Call · WhatsApp · Book a car** bar at the bottom and hides the floating chat bubble, which was covering text. Tablets and desktops keep the bubble.
- Adds accessible names to icon-only buttons, a visible keyboard focus ring and AA contrast on gold buttons.
- Does nothing inside the Elementor editor, so editing works as before.

### Settings you can change
The numbers on the mobile bar are in `gowheels-refine.php` (`gw_refine_contacts()`). To change them without editing the plugin, add this to a code-snippets plugin:

```php
add_filter( 'gowheels_refine_contacts', function ( $c ) {
	$c['phone']    = '+254793373705';
	$c['whatsapp'] = '254793373705';
	return $c;
} );
```
To hide the mobile bar, set `$c['show_mobile_bar'] = false;` in the same way.

## Fixes that need to be made in WordPress itself
The plugin patches these at display time so they work today, but the stored values are wrong and should be corrected. See `AUDIT.md` section 5 for the full list.
1. **WhatsApp number.** Social Chat → Contacts → Phone → `254793373705` (no `+`, no extra `0`). On **Kenya Travel Packages**, the 9 WhatsApp buttons use `+2540793373705`; replace with `https://wa.me/254793373705?text=…`. Please confirm 0793 373 705 is the WhatsApp line.
2. Replace the **FAQs** and **Testimonials** pages' placeholder text, or unpublish them.
3. Point the three homepage service-card buttons (they currently link to `#`) at the right pages, and give **Short-Term Rentals** its own description.
4. Confirm the customer count, founding year, address and opening hours (`AUDIT.md` 5.4 to 5.6).

## Browser support
The stylesheet uses CSS nesting, which is supported in Chrome/Edge 120+, Safari 17.2+ and Firefox 117+ (all released in 2023). In an older browser the whole stylesheet is ignored and the visitor sees the original design, still fully working. Nothing breaks.

## What was tested
Tested against the live site by injecting the plugin's CSS and JS into the real pages in Chromium (desktop 1440px and phone 390px), for the Home, About, Hire a Car, vehicle category, Kenya Travel Packages, Earn With My Car, Rent to Own, Contact, Blog and car detail pages:
- No links lost (compared before and after), form fields unchanged, all buttons present.
- The Book Now popup opens with all 14 fields; the mobile menu opens and closes; the mobile bar hides while the menu is open.
- No new low-contrast text; the 9 WhatsApp links resolve to a valid number.
- PHP lints clean.

**Not tested here:** the PHP running inside a real WordPress install (no WordPress was available), so the plugin has not been activated on a live or staging site yet. The mobile bar was tested with equivalent markup. Please check these on staging: the mobile bar's appearance, and that the Social Chat button opens WhatsApp with the corrected number.

## Before and after
Screenshots from the tests are in `docs/screenshots/` (home desktop, Hire a Car and home mobile).
