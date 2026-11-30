<?php
/**
 * Plugin Name:       Go-Wheels Refine
 * Description:       Visual and usability refinement layer for the existing Go-Wheels Elementor site. Adds styling, a mobile action bar and link fixes without changing any page content. Deactivate to restore the previous look.
 * Version:           1.1.0
 * Requires at least: 6.0
 * Requires PHP:      7.4
 * Author:            Go-Wheels Car Hire & Sales Ltd
 * License:           GPL-2.0-or-later
 * Text Domain:       gowheels-refine
 */

if ( ! defined( 'ABSPATH' ) ) {
	exit;
}

define( 'GW_REFINE_VERSION', '1.1.0' );
define( 'GW_REFINE_URL', plugin_dir_url( __FILE__ ) );
define( 'GW_REFINE_DIR', plugin_dir_path( __FILE__ ) );

/**
 * Contact details used by the mobile action bar.
 *
 * These are the values already published on the site. They are not new
 * details. Change them here or through the `gowheels_refine_contacts` filter.
 */
function gw_refine_contacts() {
	return apply_filters(
		'gowheels_refine_contacts',
		array(
			'phone'        => '+254793373705',
			// WhatsApp needs the international number without "+" or the trunk "0".
			'whatsapp'     => '254793373705',
			// Same greeting the existing Social Chat button pre-fills.
			'wa_message'   => 'Hello 👋 Go-Wheels – I’m interested in your car hire services.',
			'booking_url'  => home_url( '/hire-a-car/' ),
			'show_mobile_bar' => true,
		)
	);
}

/**
 * Front-end assets. They load after Elementor so they can refine its output.
 */
add_action(
	'wp_enqueue_scripts',
	function () {
		if ( is_admin() || gw_refine_is_elementor_editor() ) {
			return;
		}

		wp_enqueue_style(
			'gowheels-refine-fonts',
			'https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Inter:wght@400;500;600&family=Poppins:wght@500;600;700&display=swap',
			array(),
			null
		);

		wp_enqueue_style(
			'gowheels-refine',
			GW_REFINE_URL . 'assets/css/gowheels-refine.css',
			array( 'gowheels-refine-fonts' ),
			gw_refine_asset_version( 'assets/css/gowheels-refine.css' )
		);

		wp_enqueue_script(
			'gowheels-refine',
			GW_REFINE_URL . 'assets/js/gowheels-refine.js',
			array(),
			gw_refine_asset_version( 'assets/js/gowheels-refine.js' ),
			array(
				'in_footer' => true,
				'strategy'  => 'defer',
			)
		);
	},
	999
);

/**
 * Elementor loads Poppins and Inter with all 18 weights and italics each.
 * The request above replaces them with only the weights the refined design
 * uses. Only those two handles are dropped. Lexend (the kit's global font,
 * served locally) and Outfit (used in two spots) are left alone, so no
 * element falls back to a different typeface. Front end only, never the
 * Elementor editor.
 */
add_filter(
	'style_loader_tag',
	function ( $tag, $handle ) {
		if ( is_admin() || gw_refine_is_elementor_editor() ) {
			return $tag;
		}
		if ( 'elementor-gf-poppins' === $handle || 'elementor-gf-inter' === $handle ) {
			return '';
		}
		return $tag;
	},
	10,
	2
);

add_filter(
	'wp_resource_hints',
	function ( $urls, $relation ) {
		if ( 'preconnect' === $relation ) {
			$urls[] = 'https://fonts.googleapis.com';
			$urls[] = array(
				'href'        => 'https://fonts.gstatic.com',
				'crossorigin' => 'anonymous',
			);
		}
		return $urls;
	},
	10,
	2
);

add_filter(
	'body_class',
	function ( $classes ) {
		if ( ! gw_refine_is_elementor_editor() ) {
			$classes[] = 'gw-refine';
		}
		return $classes;
	}
);

/**
 * Safety net for the Social Chat (qlwapp) contact phone.
 *
 * The stored number is "2540793373705" (country code plus trunk 0), which
 * WhatsApp rejects. This normalises it as it is read. The permanent fix is
 * to correct it in Social Chat → Contacts; this filter then does nothing.
 */
add_filter( 'option_qlwapp_contacts', 'gw_refine_fix_qlwapp_contacts' );
function gw_refine_fix_qlwapp_contacts( $contacts ) {
	if ( ! is_array( $contacts ) ) {
		return $contacts;
	}
	foreach ( $contacts as $i => $contact ) {
		if ( is_array( $contact ) && ! empty( $contact['phone'] ) ) {
			$contacts[ $i ]['phone'] = gw_refine_normalise_ke_number( $contact['phone'] );
		}
	}
	return $contacts;
}

/**
 * "+254 0793…" / "2540793…" / "0793…" → "254793…". Other numbers are returned as they are.
 */
function gw_refine_normalise_ke_number( $number ) {
	$digits = preg_replace( '/\D+/', '', (string) $number );
	if ( preg_match( '/^2540(\d{9})$/', $digits, $m ) ) {
		return '254' . $m[1];
	}
	if ( preg_match( '/^0(\d{9})$/', $digits, $m ) ) {
		return '254' . $m[1];
	}
	return $number;
}

/**
 * Before the WhatsApp widget script boots, correct the contact data it reads
 * from the page. This covers the case where the option name differs between
 * plugin versions.
 */
add_action(
	'wp_footer',
	function () {
		if ( gw_refine_is_elementor_editor() ) {
			return;
		}
		?>
<script id="gowheels-refine-wa-fix">
(function(){var fix=function(s){return String(s).replace(/(wa\.me\/|phone=|"phone":")\+?2540(\d{9})/g,'$1254$2');};
document.querySelectorAll('.qlwapp[data-contacts]').forEach(function(el){el.setAttribute('data-contacts',fix(el.getAttribute('data-contacts')));});
document.querySelectorAll('a[href*="wa.me/"],a[href*="whatsapp.com/send"]').forEach(function(a){a.setAttribute('href',fix(a.getAttribute('href')));});})();
</script>
		<?php
	},
	19 // Footer scripts (including Social Chat) print at priority 20.
);

/**
 * Mobile action bar: Call · WhatsApp · Book a car.
 * Shown below 768px only, via CSS.
 */
add_action(
	'wp_footer',
	function () {
		if ( gw_refine_is_elementor_editor() ) {
			return;
		}
		$c = gw_refine_contacts();
		if ( empty( $c['show_mobile_bar'] ) ) {
			return;
		}
		$wa = 'https://wa.me/' . rawurlencode( $c['whatsapp'] ) . '?text=' . rawurlencode( $c['wa_message'] );
		?>
<nav class="gw-actionbar" aria-label="<?php esc_attr_e( 'Quick contact', 'gowheels-refine' ); ?>">
	<a class="gw-actionbar__item" href="tel:<?php echo esc_attr( $c['phone'] ); ?>">
		<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path fill="none" stroke="currentColor" stroke-width="1.6" stroke-linejoin="round" d="M5 3.5h3.2l1.6 4.3-2.1 1.4a11 11 0 0 0 7.1 7.1l1.4-2.1 4.3 1.6V19a1.5 1.5 0 0 1-1.6 1.5A16.5 16.5 0 0 1 3.5 5.1 1.5 1.5 0 0 1 5 3.5Z"/></svg>
		<span><?php esc_html_e( 'Call', 'gowheels-refine' ); ?></span>
	</a>
	<a class="gw-actionbar__item" href="<?php echo esc_url( $wa ); ?>" target="_blank" rel="noopener">
		<svg aria-hidden="true" viewBox="0 0 24 24" width="20" height="20"><path fill="currentColor" d="M12 2.2a9.7 9.7 0 0 0-8.3 14.8L2.3 21.8l4.9-1.3A9.7 9.7 0 1 0 12 2.2Zm0 17.7a8 8 0 0 1-4.1-1.1l-.3-.2-2.9.8.8-2.8-.2-.3A8 8 0 1 1 12 19.9Zm4.4-6c-.2-.1-1.4-.7-1.7-.8-.2-.1-.4-.1-.5.1l-.8 1c-.1.2-.3.2-.5.1a6.6 6.6 0 0 1-3.3-2.9c-.2-.4.2-.4.7-1.3.1-.1 0-.3 0-.4l-.8-1.8c-.2-.5-.4-.4-.5-.4h-.5a.9.9 0 0 0-.7.3 2.8 2.8 0 0 0-.9 2.1 5 5 0 0 0 1 2.6 11.2 11.2 0 0 0 4.3 3.8c1.6.7 2.2.7 3 .6.5-.1 1.4-.6 1.6-1.1.2-.6.2-1 .1-1.1l-.5-.2Z"/></svg>
		<span><?php esc_html_e( 'WhatsApp', 'gowheels-refine' ); ?></span>
	</a>
	<a class="gw-actionbar__item gw-actionbar__item--primary" href="<?php echo esc_url( $c['booking_url'] ); ?>">
		<span><?php esc_html_e( 'Book a car', 'gowheels-refine' ); ?></span>
		<svg aria-hidden="true" viewBox="0 0 24 24" width="18" height="18"><path fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" d="M5 12h14m-5-5 5 5-5 5"/></svg>
	</a>
</nav>
		<?php
	},
	30
);

function gw_refine_is_elementor_editor() {
	if ( isset( $_GET['elementor-preview'] ) || ( isset( $_GET['action'] ) && 'elementor' === $_GET['action'] ) ) { // phpcs:ignore WordPress.Security.NonceVerification
		return true;
	}
	return false;
}

function gw_refine_asset_version( $rel ) {
	$file = GW_REFINE_DIR . $rel;
	return file_exists( $file ) ? GW_REFINE_VERSION . '.' . filemtime( $file ) : GW_REFINE_VERSION;
}
