//! Linux tray tint. GTK publishes changes on the main loop, while the
//! monitoring thread only needs the latest value when drawing the tray.

#[cfg(target_os = "linux")]
use std::sync::atomic::{AtomicBool, Ordering::Relaxed};

#[cfg(target_os = "linux")]
static LIGHT_ICONS: AtomicBool = AtomicBool::new(true);

#[cfg(target_os = "linux")]
pub(crate) fn light_icons() -> bool {
    LIGHT_ICONS.load(Relaxed)
}

fn use_light_icons(desktop: &str, prefers_dark: bool) -> bool {
    let desktop = desktop.to_ascii_lowercase();
    prefers_dark
        || !(desktop.contains("xfce") || desktop.contains("elementary") || desktop.contains("kde"))
}

#[cfg(target_os = "linux")]
pub(crate) fn watch() {
    use gtk::prelude::GtkSettingsExt;

    let desktop = std::env::var("XDG_CURRENT_DESKTOP").unwrap_or_default();
    let update = move |prefers_dark| {
        LIGHT_ICONS.store(use_light_icons(&desktop, prefers_dark), Relaxed);
    };

    // This is a GtkSettings property. No GNOME schema or gsettings binary
    // is required. The display owns the settings for the life of the tray.
    if let Some(settings) = gtk::Settings::default() {
        update(settings.is_gtk_application_prefer_dark_theme());
        settings.connect_gtk_application_prefer_dark_theme_notify(move |settings| {
            update(settings.is_gtk_application_prefer_dark_theme());
        });
    } else {
        update(false);
    }
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn dark_preference_overrides_light_panel_defaults() {
        for desktop in ["Xfce", "Pantheon:elementary", "KDE"] {
            assert!(!use_light_icons(desktop, false));
            assert!(use_light_icons(desktop, true));
        }
    }

    #[test]
    fn other_or_missing_desktops_default_to_light_icons() {
        for desktop in ["GNOME", "sway", ""] {
            assert!(use_light_icons(desktop, false));
            assert!(use_light_icons(desktop, true));
        }
    }
}
