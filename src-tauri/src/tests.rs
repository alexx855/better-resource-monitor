use super::*;
use crate::i18n;
use std::sync::{Mutex, OnceLock};

const UPDATE_INTERVAL_ENV: &str = "SILICON_UPDATE_INTERVAL";

fn env_lock() -> &'static Mutex<()> {
    static LOCK: OnceLock<Mutex<()>> = OnceLock::new();
    LOCK.get_or_init(|| Mutex::new(()))
}

struct EnvVarRestore {
    key: &'static str,
    previous: Option<std::ffi::OsString>,
}

impl Drop for EnvVarRestore {
    fn drop(&mut self) {
        if let Some(value) = &self.previous {
            std::env::set_var(self.key, value);
        } else {
            std::env::remove_var(self.key);
        }
    }
}

fn with_update_interval_env<R>(value: Option<&str>, assertion: impl FnOnce() -> R) -> R {
    let _guard = env_lock().lock().expect("env lock poisoned");
    let _restore = EnvVarRestore {
        key: UPDATE_INTERVAL_ENV,
        previous: std::env::var_os(UPDATE_INTERVAL_ENV),
    };

    if let Some(value) = value {
        std::env::set_var(UPDATE_INTERVAL_ENV, value);
    } else {
        std::env::remove_var(UPDATE_INTERVAL_ENV);
    }

    assertion()
}

fn base_render_config<'a>() -> tray_render::RenderConfig<'a> {
    tray_render::RenderConfig {
        sizing: APP_SIZING,
        cpu_usage: 50.0,
        mem_percent: 50.0,
        storage_available_str: "0.0 KB",
        storage_available_bytes: None,
        gpu_usage: 0.0,
        down_str: "0 KB",
        up_str: "0 KB",
        show_cpu: true,
        show_mem: true,
        show_storage: false,
        show_gpu: false,
        show_net: false,
        show_alerts: true,
        use_light_icons: true,
        background: None,
    }
}

fn assert_render_size(buffer: &[u8], width: u32, height: u32, expected_width: u32) {
    assert_eq!(width, expected_width);
    assert_eq!(height, APP_SIZING.icon_height);
    assert_eq!(buffer.len(), (width * height * 4) as usize);
}

/// Return the visible gap and the minimum gap imposed by the icon's clip box.
fn icon_text_gaps(
    buffer: &[u8],
    image_width: u32,
    image_height: u32,
    segment_left: u32,
    segment_width: u32,
    icon_width: u32,
) -> (u32, u32) {
    let icon_right = (segment_left..segment_left + icon_width)
        .rev()
        .find(|&x| (0..image_height).any(|y| buffer[((y * image_width + x) * 4 + 3) as usize] > 0))
        .expect("rendered icon must contain visible pixels");
    let text_left = (segment_left + icon_width..segment_left + segment_width)
        .find(|&x| (0..image_height).any(|y| buffer[((y * image_width + x) * 4 + 3) as usize] > 0))
        .expect("rendered label must contain visible pixels");

    let visible = text_left
        .checked_sub(icon_right + 1)
        .expect("rendered label must not overlap its icon");
    let minimum = segment_left + icon_width - (icon_right + 1);
    (visible, minimum)
}

fn assert_sizing(sizing: tray_render::Sizing, expected: (u32, u32, u32, u32, u32, u32, f32)) {
    let (
        segment_width,
        segment_width_storage,
        segment_width_net,
        edge_padding,
        segment_gap,
        icon_height,
        font_size,
    ) = expected;

    assert_eq!(sizing.segment_width, segment_width);
    assert_eq!(sizing.segment_width_storage, segment_width_storage);
    assert_eq!(sizing.segment_width_net, segment_width_net);
    assert_eq!(sizing.edge_padding, edge_padding);
    assert_eq!(sizing.segment_gap, segment_gap);
    assert_eq!(sizing.icon_height, icon_height);
    assert_eq!(sizing.font_size, font_size);
}

#[test]
fn test_cap_percent() {
    for (input, expected) in [
        (0.0, 0.0),
        (50.0, 50.0),
        (99.0, 99.0),
        (100.0, 99.0),
        (150.0, 99.0),
        (-10.0, 0.0),
    ] {
        assert_eq!(tray_render::cap_percent(input), expected, "input={input}");
    }
}

#[test]
fn test_metric_display_update_uses_visibility_threshold_and_alert_state() {
    for (visible, previous, current, show_alerts, expected) in [
        (true, 10.0, 12.0, true, true),
        (true, 10.0, 8.0, true, true),
        (true, 10.0, 12.001, true, true),
        (true, 10.0, 11.9, true, false),
        (true, 10.0, 9.1, true, false),
        (true, 10.0, 10.0, true, false),
        // A hidden metric must not force repeated redraws from its initial or old value.
        (false, -100.0, 0.0, true, false),
        (false, 60.0, 0.0, true, false),
        (true, -100.0, 0.0, true, true),
        // Warning transitions redraw even when the value change is below hysteresis.
        (true, 80.5, 81.0, true, true),
        (true, 81.0, 80.5, true, true),
        (true, 80.5, 81.0, false, false),
        (true, 81.0, 80.5, false, false),
        (false, 80.5, 81.0, true, false),
    ] {
        assert_eq!(
            metric_display_needs_update(visible, previous, current, show_alerts),
            expected,
            "visible={visible}, previous={previous}, current={current}, show_alerts={show_alerts}"
        );
    }
}

#[test]
fn test_tray_update_retries_failed_frames_until_applied() {
    let mut updates = TrayUpdateTracker::default();
    assert!(!updates.begin_if_needed(false));
    assert!(updates.begin_if_needed(true));

    // Failed frames remain pending even after the sampled values stop changing.
    assert!(updates.begin_if_needed(false));
    assert!(updates.begin_if_needed(false));

    updates.mark_applied();
    assert!(!updates.begin_if_needed(false));
    assert!(updates.begin_if_needed(true));
    updates.mark_applied();
    assert!(!updates.begin_if_needed(false));
}

#[test]
fn test_normalize_metric_flags() {
    for (input, expected) in [
        (
            (false, false, true, false, false, true),
            (false, false, true, false, false),
        ),
        (
            (false, false, false, true, false, true),
            (false, false, false, true, false),
        ),
        (
            (false, false, false, true, false, false),
            (true, false, false, false, false),
        ),
        (
            (false, true, false, true, false, false),
            (false, true, false, false, false),
        ),
        (
            (false, false, false, false, false, true),
            (true, false, false, false, false),
        ),
        (
            (false, false, false, false, false, false),
            (true, false, false, false, false),
        ),
    ] {
        let (cpu, mem, storage, gpu, net, gpu_available) = input;
        assert_eq!(
            normalize_metric_flags(cpu, mem, storage, gpu, net, gpu_available),
            expected,
            "input={input:?}"
        );
    }
}

fn settings_test_app() -> tauri::App<tauri::test::MockRuntime> {
    tauri::test::mock_builder()
        .plugin(tauri_plugin_store::Builder::default().build())
        .build(tauri::test::mock_context(tauri::test::noop_assets()))
        .expect("mock app")
}

fn with_settings_store(
    assertion: impl FnOnce(&tauri_plugin_store::Store<tauri::test::MockRuntime>, &std::path::Path),
) {
    let directory = tempfile::tempdir().expect("temporary settings directory");
    let path = directory.path().join(SETTINGS_FILE);
    let app = settings_test_app();
    let store = tauri_plugin_store::StoreBuilder::new(&app, &path)
        .disable_auto_save()
        .build()
        .expect("settings store");
    assertion(&store, &path);
}

#[test]
fn test_fresh_storage_default_survives_unrelated_metric_save_and_reload() {
    for key in [
        menu_id::SHOW_CPU,
        menu_id::SHOW_MEM,
        menu_id::SHOW_GPU,
        menu_id::SHOW_NET,
    ] {
        with_settings_store(|store, path| {
            assert!(load_settings_from_store(Some(store)).show_storage);
            let persisted: serde_json::Value =
                serde_json::from_slice(&std::fs::read(path).unwrap()).unwrap();
            assert_eq!(persisted[menu_id::SHOW_STORAGE], true);
            // A metric toggle saves only that metric; the migration must already be durable.
            store.set(key, json!(false));
            store.save().unwrap();
            store.reload_ignore_defaults().unwrap();
            assert!(
                load_settings_from_store(Some(store)).show_storage,
                "key={key}"
            );
            let persisted: serde_json::Value =
                serde_json::from_slice(&std::fs::read(path).unwrap()).unwrap();
            assert_eq!(persisted[menu_id::SHOW_STORAGE], true);
        });
    }
}

#[test]
fn test_legacy_storage_default_is_persisted() {
    for key in [
        menu_id::SHOW_CPU,
        menu_id::SHOW_MEM,
        menu_id::SHOW_GPU,
        menu_id::SHOW_NET,
    ] {
        for value in [false, true] {
            with_settings_store(|store, path| {
                store.set(key, json!(value));
                store.save().unwrap();
                assert!(!load_settings_from_store(Some(store)).show_storage);
                let persisted: serde_json::Value =
                    serde_json::from_slice(&std::fs::read(path).unwrap()).unwrap();
                assert_eq!(persisted[menu_id::SHOW_STORAGE], false);
                assert_eq!(persisted[key], value);

                // Removing the old key must not change the already migrated choice.
                store.delete(key);
                store.save().unwrap();
                store.reload_ignore_defaults().unwrap();
                assert!(!load_settings_from_store(Some(store)).show_storage);
            });
        }
    }
}

#[test]
fn test_explicit_storage_setting_is_preserved_without_rewriting_store() {
    for value in [false, true] {
        for legacy in [false, true] {
            with_settings_store(|store, path| {
                store.set(menu_id::SHOW_STORAGE, json!(value));
                store.set(menu_id::COMPACT, json!(!value));
                store.set("unrelated", json!("preserve me"));
                if legacy {
                    store.set(menu_id::SHOW_CPU, json!(false));
                }
                store.save().unwrap();
                let before = std::fs::read(path).unwrap();
                store.reload_ignore_defaults().unwrap();
                let settings = load_settings_from_store(Some(store));
                assert_eq!(settings.show_storage, value);
                assert_eq!(settings.compact, !value);
                assert_eq!(std::fs::read(path).unwrap(), before);
            });
        }
    }
}

#[test]
fn test_storage_migration_preserves_file_after_deserialization_failure() {
    for contents in [
        r#"{"show_storage":false,"show_cpu":false,"autostart":true} trailing"#,
        "[]",
    ] {
        let directory = tempfile::tempdir().unwrap();
        let path = directory.path().join(SETTINGS_FILE);
        std::fs::write(&path, contents).unwrap();
        let app = settings_test_app();
        let store = tauri_plugin_store::StoreBuilder::new(&app, &path)
            .disable_auto_save()
            .build()
            .expect("the plugin suppresses its initial load error");
        assert!(store.is_empty());
        assert!(store.reload().is_err());

        for _ in 0..2 {
            assert!(load_settings_from_store(Some(&store)).show_storage);
            assert!(
                store.is_empty(),
                "failed loads must not queue migration writes"
            );
            assert_eq!(std::fs::read(&path).unwrap(), contents.as_bytes());
        }

        // A later successful load must recover the actual explicit choices.
        std::fs::write(
            &path,
            r#"{"show_storage":false,"show_cpu":false,"autostart":true}"#,
        )
        .unwrap();
        let settings = load_settings_from_store(Some(&store));
        assert!(!settings.show_storage);
        assert!(!settings.show_cpu);
        assert!(settings.autostart);
    }
}

#[cfg(unix)]
#[test]
fn test_storage_migration_preserves_write_only_settings_file() {
    use std::os::unix::fs::PermissionsExt;

    let directory = tempfile::tempdir().unwrap();
    let path = directory.path().join(SETTINGS_FILE);
    let contents = r#"{"show_storage":false,"show_cpu":false,"autostart":true}"#;
    std::fs::write(&path, contents).unwrap();
    std::fs::set_permissions(&path, std::fs::Permissions::from_mode(0o200)).unwrap();
    if unsafe { libc::geteuid() } == 0 {
        eprintln!("write-only file test requires an unprivileged user");
        return;
    }
    assert_eq!(
        std::fs::read(&path).unwrap_err().kind(),
        std::io::ErrorKind::PermissionDenied
    );
    let app = settings_test_app();
    let store = tauri_plugin_store::StoreBuilder::new(&app, &path)
        .disable_auto_save()
        .build()
        .expect("the plugin suppresses its initial read error");
    assert!(store.is_empty());
    assert!(load_settings_from_store(Some(&store)).show_storage);
    assert!(store.is_empty());
    std::fs::set_permissions(&path, std::fs::Permissions::from_mode(0o600)).unwrap();
    assert_eq!(std::fs::read_to_string(&path).unwrap(), contents);
    let settings = load_settings_from_store(Some(&store));
    assert!(!settings.show_storage);
    assert!(!settings.show_cpu);
    assert!(settings.autostart);
}

#[test]
fn test_storage_migration_save_failure_keeps_resolved_value_in_memory() {
    let directory = tempfile::tempdir().unwrap();
    let path = directory.path().join(SETTINGS_FILE);
    let app = settings_test_app();
    let store = tauri_plugin_store::StoreBuilder::new(&app, &path)
        .disable_auto_save()
        .serialize(|_| Err(std::io::Error::other("save failure").into()))
        .build()
        .unwrap();
    assert!(load_settings_from_store(Some(&store)).show_storage);
    assert_eq!(store.get(menu_id::SHOW_STORAGE), Some(json!(true)));
    assert!(store.save().is_err());
    store.set(menu_id::SHOW_CPU, json!(false));
    assert!(load_settings_from_store(Some(&store)).show_storage);
    assert!(!path.exists());
}

#[test]
fn test_unavailable_settings_store_uses_defaults() {
    let settings = load_settings_from_store::<tauri::test::MockRuntime>(None);
    assert!(settings.show_storage);
    assert!(settings.show_cpu && settings.show_mem && settings.show_gpu && settings.show_net);
    assert!(settings.show_alerts);
    assert!(!settings.compact);
    assert!(!settings.autostart);
}

#[test]
fn test_fresh_install_defaults_to_full_without_writing_compact() {
    with_settings_store(|store, path| {
        assert!(!load_settings_from_store(Some(store)).compact);
        let persisted: serde_json::Value =
            serde_json::from_slice(&std::fs::read(path).unwrap()).unwrap();
        assert_eq!(persisted[menu_id::SHOW_STORAGE], true);
        assert!(persisted.get(menu_id::COMPACT).is_none());
        store.reload_ignore_defaults().unwrap();
        assert!(!load_settings_from_store(Some(store)).compact);
    });
}

#[test]
fn test_customized_metrics_keep_the_full_strip() {
    for key in [
        menu_id::SHOW_CPU,
        menu_id::SHOW_MEM,
        menu_id::SHOW_GPU,
        menu_id::SHOW_NET,
    ] {
        with_settings_store(|store, path| {
            store.set(menu_id::SHOW_STORAGE, json!(true));
            store.set(key, json!(false));
            store.save().unwrap();
            assert!(!load_settings_from_store(Some(store)).compact, "key={key}");
            let persisted: serde_json::Value =
                serde_json::from_slice(&std::fs::read(path).unwrap()).unwrap();
            assert!(persisted.get(menu_id::COMPACT).is_none());
            assert_eq!(persisted[menu_id::SHOW_STORAGE], true);
        });
    }
}

#[test]
fn test_storage_only_customization_keeps_the_full_strip() {
    // Show storage was added after the other metric toggles, so an install that
    // only turned it off stores show_storage: false and none of the older flags.
    with_settings_store(|store, path| {
        store.set(menu_id::SHOW_STORAGE, json!(false));
        store.save().unwrap();
        let settings = load_settings_from_store(Some(store));
        assert!(!settings.show_storage);
        assert!(!settings.compact);
        let persisted: serde_json::Value =
            serde_json::from_slice(&std::fs::read(path).unwrap()).unwrap();
        assert!(persisted.get(menu_id::COMPACT).is_none());
        assert_eq!(persisted[menu_id::SHOW_STORAGE], false);

        // The resolved layout survives reloads.
        store.reload_ignore_defaults().unwrap();
        assert!(!load_settings_from_store(Some(store)).compact);
    });
}

#[test]
fn test_default_upgrade_keeps_full_without_rewriting_settings() {
    with_settings_store(|store, path| {
        store.set(menu_id::SHOW_STORAGE, json!(true));
        store.save().unwrap();
        let original = std::fs::read(path).unwrap();

        let settings = load_settings_from_store(Some(store));
        assert!(settings.show_storage);
        assert!(!settings.compact);
        assert_eq!(std::fs::read(path).unwrap(), original);
    });
}

#[test]
fn test_explicit_compact_choices_survive_reloads_and_metric_changes() {
    with_settings_store(|store, _| {
        for compact in [true, false] {
            store.set(menu_id::COMPACT, json!(compact));
            store.set(menu_id::SHOW_GPU, json!(false));
            store.save().unwrap();
            store.reload_ignore_defaults().unwrap();
            let settings = load_settings_from_store(Some(store));
            assert_eq!(settings.compact, compact);
            assert!(!settings.show_gpu);
        }
    });
}

#[test]
fn test_tray_metric_flags() {
    // Order: CPU, memory, storage, GPU, network.
    let all = [true; 5];
    let none = [false; 5];

    assert_eq!(tray_metric_flags(false, all, none, [false; 5]), all);
    assert_eq!(
        tray_metric_flags(
            false,
            [true, false, true, false, true],
            [false, true, true, false, false],
            [false; 5]
        ),
        [true, false, true, false, true]
    );

    assert_eq!(
        tray_metric_flags(true, all, none, [false; 5]),
        [true, false, false, false, false]
    );
    assert_eq!(
        tray_metric_flags(true, [false, true, true, true, true], none, [false; 5]),
        [false, true, false, false, false]
    );
    // GPU comes before storage.
    assert_eq!(
        tray_metric_flags(true, [false, false, true, true, true], none, [false; 5]),
        [false, false, false, true, false]
    );
    assert_eq!(
        tray_metric_flags(true, [false, false, false, false, true], none, [false; 5]),
        [false, false, false, false, true]
    );

    // A metric in its warning state takes the slot so the warning stays visible.
    assert_eq!(
        tray_metric_flags(true, all, [false, true, false, false, false], [false; 5]),
        [false, true, false, false, false]
    );
    assert_eq!(
        tray_metric_flags(true, all, [false, false, true, true, false], [false; 5]),
        [false, false, false, true, false]
    );
    // Metrics the user hid never take the slot.
    assert_eq!(
        tray_metric_flags(
            true,
            [true, false, false, false, false],
            [false, true, true, true, false],
            [false; 5]
        ),
        [true, false, false, false, false]
    );
}

#[test]
fn test_compact_warning_keeps_the_slot_until_it_recovers() {
    // Order: CPU, memory, storage, GPU, network.
    let all = [true; 5];
    let memory = [false, true, false, false, false];
    let cpu = [true, false, false, false, false];
    let gpu = [false, false, false, true, false];

    // Memory warns first and takes the slot.
    let held = tray_metric_flags(true, all, memory, cpu);
    assert_eq!(held, memory);

    // CPU also warns. Memory still warns, so it keeps the slot even though
    // CPU comes first in the priority order.
    let both = [true, true, false, false, false];
    assert_eq!(tray_metric_flags(true, all, both, held), memory);

    // Memory recovers, so the remaining warning (CPU) takes over.
    assert_eq!(tray_metric_flags(true, all, cpu, held), cpu);

    // Hiding the warning metric hands the slot to another warning.
    let memory_hidden = [true, false, true, true, true];
    assert_eq!(
        tray_metric_flags(true, memory_hidden, [false, true, false, true, false], held),
        gpu
    );

    // With no warnings left the slot goes back to the first shown metric.
    assert_eq!(tray_metric_flags(true, all, [false; 5], held), cpu);

    // A metric that held the slot without a warning has no claim to keep it.
    assert_eq!(tray_metric_flags(true, all, gpu, cpu), gpu);
}

fn sample_readings() -> Readings<'static> {
    Readings {
        cpu_usage: 23.4,
        mem_percent: 61.6,
        storage_available: "120 GB",
        gpu_usage: 100.0,
        down: "1.2 MB",
        up: "30 KB",
    }
}

#[test]
fn test_reading_rows() {
    let english = i18n::Language::English.translations();
    assert!(reading_rows(false, [true; 5], &sample_readings(), english).is_empty());

    let rows = reading_rows(true, [true; 5], &sample_readings(), english);
    let texts: Vec<&str> = rows.iter().map(|row| row.text.as_str()).collect();
    assert_eq!(
        texts,
        [
            "Memory: 62%",
            "CPU: 23%",
            "Free storage: 120 GB",
            "GPU: 99%",
            "Network: \u{2193} 1.2 MB/s  \u{2191} 30 KB/s",
        ]
    );

    let rows = reading_rows(
        true,
        [true, false, false, false, true],
        &sample_readings(),
        i18n::Language::Polish.translations(),
    );
    let texts: Vec<&str> = rows.iter().map(|row| row.text.as_str()).collect();
    assert_eq!(
        texts,
        ["CPU: 23%", "Sieć: \u{2193} 1.2 MB/s  \u{2191} 30 KB/s"]
    );
    assert_eq!(rows[0].id, "reading_cpu");
    assert_eq!(rows[1].id, "reading_net");
}

#[test]
fn test_compact_translations_match_supported_locales() {
    let expected = [
        (
            i18n::Language::English,
            [
                "Compact menu bar",
                "CPU",
                "Memory",
                "GPU",
                "Free storage",
                "Network",
            ],
        ),
        (
            i18n::Language::Spanish,
            [
                "Barra de menús compacta",
                "CPU",
                "Memoria",
                "GPU",
                "Almacenamiento libre",
                "Red",
            ],
        ),
        (
            i18n::Language::Portuguese,
            [
                "Barra de menus compacta",
                "CPU",
                "Memória",
                "GPU",
                "Armazenamento livre",
                "Rede",
            ],
        ),
        (
            i18n::Language::Chinese,
            ["紧凑菜单栏", "CPU", "内存", "GPU", "可用存储空间", "网络"],
        ),
        (
            i18n::Language::Polish,
            [
                "Kompaktowy pasek menu",
                "CPU",
                "Pamięć",
                "GPU",
                "Wolne miejsce",
                "Sieć",
            ],
        ),
    ];

    for (language, expected) in expected {
        let t = language.translations();
        assert_eq!(
            [
                t.compact_menu_bar,
                t.cpu,
                t.memory,
                t.gpu,
                t.free_storage,
                t.network
            ],
            expected,
            "language={language:?}"
        );
    }
}

/// macOS draws the tray image 18 points tall, so this is its width in points.
fn menu_bar_points(width: u32, height: u32) -> f32 {
    width as f32 * 18.0 / height as f32
}

#[test]
fn test_compact_tray_is_a_fraction_of_the_full_strip() {
    let font = load_system_font().expect("test font required");
    let mut buffer = Vec::new();
    let mut renderer = tray_render::TrayRenderer::new();
    let all = [true; 5];
    let render = |renderer: &mut tray_render::TrayRenderer,
                  buffer: &mut Vec<u8>,
                  [cpu, mem, storage, gpu, net]: [bool; 5]| {
        let (width, height, _) = renderer.render_tray_icon_into(
            &font,
            buffer,
            &tray_render::RenderConfig {
                sizing: tray_render::SIZING_MACOS,
                storage_available_str: "999.9 GB",
                down_str: "999.9 MB",
                up_str: "999.9 MB",
                show_cpu: cpu,
                show_mem: mem,
                show_storage: storage,
                show_gpu: gpu,
                show_net: net,
                ..base_render_config()
            },
        );
        menu_bar_points(width, height)
    };

    let full = render(
        &mut renderer,
        &mut buffer,
        tray_metric_flags(false, all, [false; 5], [false; 5]),
    );
    let compact = render(
        &mut renderer,
        &mut buffer,
        tray_metric_flags(true, all, [false; 5], [false; 5]),
    );
    assert!(full > 400.0, "full strip is {full} pt");
    assert!(compact < 70.0, "compact item is {compact} pt");
}

#[test]
fn test_storage_sample_validates_and_clamps_available_bytes() {
    let sample = storage::sample_from_bytes(1_000, 250).expect("valid sample");
    assert_eq!(sample.available_bytes, 250);

    assert_eq!(storage::sample_from_bytes(0, 0), None);
    assert_eq!(storage::sample_from_bytes(0, 1_000), None);

    let clamped = storage::sample_from_bytes(1_000, 2_000).expect("clamped sample");
    assert_eq!(clamped.available_bytes, 1_000);

    let full = storage::sample_from_bytes(1_000, 0).expect("full filesystem");
    assert_eq!(full.available_bytes, 0);

    let huge = storage::sample_from_bytes(u128::MAX, u128::MAX).expect("bounded sample");
    assert_eq!(huge.available_bytes, u64::MAX);
}

#[test]
fn test_storage_block_math() {
    let sample = storage::sample_from_blocks(10, 4, 1024, 512).expect("valid statvfs sample");
    assert_eq!(sample.available_bytes, 4 * 1024);

    let fallback = storage::sample_from_blocks(10, 4, 0, 512).expect("block size fallback");
    assert_eq!(fallback.available_bytes, 4 * 512);

    assert_eq!(storage::sample_from_blocks(10, 4, 0, 0), None);
    assert_eq!(storage::sample_from_blocks(0, 4, 1024, 512), None);

    let clamped = storage::sample_from_blocks(10, 20, 1024, 512).expect("clamped blocks");
    assert_eq!(clamped.available_bytes, 10 * 1024);

    let huge = storage::sample_from_blocks(u128::MAX, u128::MAX / 2, u128::MAX, 0)
        .expect("huge values saturate");
    assert_eq!(huge.available_bytes, u64::MAX);
}

#[cfg(any(target_os = "macos", target_os = "linux"))]
#[test]
fn test_storage_sample_reads_home_filesystem() {
    storage::sample_at(&storage::home_path_or_root()).expect("home filesystem storage sample");
}

fn volume(label: &str, mount_point: &str) -> storage::Volume {
    storage::Volume {
        label: label.to_string(),
        mount_point: PathBuf::from(mount_point),
    }
}

fn selectable(
    raw: &[(&str, &str)],
    home: &str,
    layout: storage::MountLayout,
) -> Vec<storage::Volume> {
    storage::selectable_volumes(
        raw.iter()
            .map(|(name, mount)| (std::ffi::OsStr::new(*name), Path::new(*mount))),
        Path::new(home),
        layout,
    )
}

#[test]
fn test_selectable_mount_points_per_layout() {
    use storage::MountLayout::{Linux, MacOs};
    let cases = [
        ("/Volumes/Backup", MacOs, true),
        ("/Volumes/My Passport", MacOs, true),
        ("/Volumes", MacOs, false),
        ("/", MacOs, false),
        ("/System/Volumes/Data", MacOs, false),
        ("/System/Volumes/VM", MacOs, false),
        ("/VolumesBackup", MacOs, false),
        ("/", Linux, true),
        ("/home", Linux, true),
        ("/mnt/data", Linux, true),
        ("/media/adam/USB", Linux, true),
        ("/run/media/adam/USB", Linux, true),
        ("/boot", Linux, false),
        ("/boot/efi", Linux, false),
        ("/efi", Linux, false),
        ("/snap/core22/1380", Linux, false),
        ("/var/snap/lxd/common", Linux, false),
        ("relative/path", Linux, false),
    ];
    for (mount_point, layout, expected) in cases {
        assert_eq!(
            storage::is_selectable_mount_point(Path::new(mount_point), layout),
            expected,
            "mount_point={mount_point} layout={layout:?}"
        );
    }
}

#[test]
fn test_mount_point_containing_picks_the_deepest_mount() {
    let mounts = [
        Path::new("/"),
        Path::new("/home"),
        Path::new("/home/adam/data"),
    ];
    let containing = |path: &str| storage::mount_point_containing(Path::new(path), mounts);
    assert_eq!(containing("/home/adam"), Some(Path::new("/home")));
    assert_eq!(
        containing("/home/adam/data/x"),
        Some(Path::new("/home/adam/data"))
    );
    assert_eq!(containing("/etc"), Some(Path::new("/")));
    // Path::starts_with compares whole components, so /homework is not /home.
    assert_eq!(containing("/homework"), Some(Path::new("/")));
    assert_eq!(storage::mount_point_containing(Path::new("/x"), []), None);
}

#[test]
fn test_selectable_volumes_on_macos() {
    let volumes = selectable(
        &[
            ("Macintosh HD", "/"),
            ("Macintosh HD - Data", "/System/Volumes/Data"),
            ("Untitled", "/Volumes/Untitled"),
            ("backup", "/Volumes/backup"),
            ("Untitled", "/Volumes/Untitled 1"),
            ("Photos", "/Volumes/Photos"),
            ("Photos", "/Volumes/Photos"),
        ],
        "/Users/adam",
        storage::MountLayout::MacOs,
    );

    assert_eq!(
        volumes,
        vec![
            volume("backup", "/Volumes/backup"),
            volume("Photos", "/Volumes/Photos"),
            // Same name twice: told apart by the mount point macOS picked.
            volume("Untitled", "/Volumes/Untitled"),
            volume("Untitled 1", "/Volumes/Untitled 1"),
        ]
    );
}

#[test]
fn test_selectable_volumes_on_linux() {
    let volumes = selectable(
        &[
            ("/dev/nvme0n1p2", "/"),
            ("/dev/nvme0n1p3", "/home"),
            ("/dev/nvme0n1p1", "/boot/efi"),
            ("/dev/loop3", "/snap/core22/1380"),
            ("/dev/sdb1", "/media/adam/USB"),
            ("", "/mnt/scratch"),
        ],
        "/home/adam",
        storage::MountLayout::Linux,
    );

    // /home holds the home folder, so "Startup disk" already covers it.
    assert_eq!(
        volumes,
        vec![
            volume("/", "/"),
            volume("scratch", "/mnt/scratch"),
            volume("USB", "/media/adam/USB"),
        ]
    );
}

#[test]
fn test_network_file_systems_are_not_offered() {
    use std::ffi::OsStr;

    // Checking capacity on these can block for minutes when the server is gone.
    for file_system in [
        "nfs",
        "nfs4",
        "cifs",
        "smb3",
        "9p",
        "ceph",
        "afpfs",
        "webdav",
        "fuse.sshfs",
        "fuse.rclone",
        "fuse.gvfsd-fuse",
        "fuse.ceph-fuse",
        "fuse.juicefs",
        "FUSE.SSHFS",
    ] {
        assert!(
            storage::is_network_file_system(OsStr::new(file_system)),
            "{file_system} should count as a network file system"
        );
    }

    // Local disks, including FUSE ones such as NTFS drives and mergerfs pools,
    // stay in the menu.
    for file_system in [
        "ext4",
        "btrfs",
        "xfs",
        "vfat",
        "exfat",
        "apfs",
        "hfs",
        "fuseblk",
        "fuse.mergerfs",
        "fuse.gocryptfs",
        "",
    ] {
        assert!(
            !storage::is_network_file_system(OsStr::new(file_system)),
            "{file_system:?} should count as a local file system"
        );
    }
}

#[test]
fn test_resolve_sample_path_falls_back_to_home() {
    let home = Path::new("/Users/adam");
    let volumes = [volume("Backup", "/Volumes/Backup")];

    assert_eq!(storage::resolve_sample_path(None, &volumes, home), home);
    assert_eq!(
        storage::resolve_sample_path(Some(Path::new("/Volumes/Backup")), &volumes, home),
        Path::new("/Volumes/Backup")
    );
    // Unplugged: show the home folder's disk until it comes back.
    assert_eq!(
        storage::resolve_sample_path(Some(Path::new("/Volumes/Gone")), &volumes, home),
        home
    );
    assert_eq!(
        storage::resolve_sample_path(Some(Path::new("/Volumes/Backup")), &[], home),
        home
    );
}

#[test]
fn test_label_for_mount_point() {
    assert_eq!(
        storage::label_for_mount_point(Path::new("/Volumes/Backup")),
        "Backup"
    );
    assert_eq!(storage::label_for_mount_point(Path::new("/")), "/");
}

#[cfg(any(target_os = "macos", target_os = "linux"))]
#[test]
fn test_volume_watcher_lists_mounted_volumes() {
    let mut watcher = storage::VolumeWatcher::new();
    let volumes = watcher.refresh();

    for volume in &volumes {
        assert!(volume.mount_point.is_absolute(), "{volume:?}");
        assert!(!volume.label.is_empty(), "{volume:?}");
        assert!(
            storage::is_selectable_mount_point(&volume.mount_point, storage::CURRENT_MOUNT_LAYOUT),
            "{volume:?}"
        );
        assert!(
            storage::sample_at(&volume.mount_point).is_some(),
            "listed volume can be sampled: {volume:?}"
        );
    }
    // A second refresh with nothing plugged in or out gives the same list.
    assert_eq!(watcher.refresh(), volumes);
}

#[test]
fn test_storage_sampler_reuses_worker_and_retires_it_when_hidden() {
    use std::cell::RefCell;
    use std::sync::mpsc;
    use std::time::{Duration, Instant};

    // Keeping a sender in thread-local storage lets us observe the worker exit.
    thread_local! {
        static LIFETIME: RefCell<Option<mpsc::Sender<()>>> = const { RefCell::new(None) };
    }
    let mut sampler = storage::StorageSampler::default();
    let path = Path::new("/Volumes/A");
    let (alive, exited) = mpsc::channel();
    let (worker, ids) = mpsc::channel();
    let timeout = Duration::from_secs(2);

    // A failed read must clear the display without preventing a later retry.
    for bytes in [Some(250), None, Some(500)] {
        let sample = bytes.and_then(|n| storage::sample_from_bytes(1_000, n));
        let worker = worker.clone();
        let alive = alive.clone();
        sampler.poll_with(path, true, move |_| {
            LIFETIME.set(Some(alive));
            worker.send(std::thread::current().id()).unwrap();
            sample
        });
        let deadline = Instant::now() + timeout;
        while sampler.poll_with(path, false, |_| panic!("unexpected read")) != sample {
            assert!(Instant::now() < deadline, "disk read did not complete");
            std::thread::yield_now();
        }
    }
    let first = ids.recv_timeout(timeout).unwrap();
    assert_eq!(ids.recv_timeout(timeout).unwrap(), first);
    assert_eq!(ids.recv_timeout(timeout).unwrap(), first);
    drop(alive);
    sampler.pause();
    assert_eq!(
        exited.recv_timeout(timeout),
        Err(mpsc::RecvTimeoutError::Disconnected)
    );
}

#[test]
fn test_storage_sampler_rejects_previous_disk_and_failed_reads() {
    use std::sync::mpsc;
    use std::time::{Duration, Instant};

    let mut sampler = storage::StorageSampler::default();
    let disk_a = Path::new("/Volumes/A");
    let disk_b = Path::new("/Volumes/B");
    let sample_a = storage::sample_from_bytes(1_000, 250).unwrap();
    let (release_a, blocked_a) = mpsc::channel();
    assert_eq!(
        sampler.poll_with(disk_a, true, move |_| {
            blocked_a.recv().unwrap();
            Some(sample_a)
        }),
        None
    );
    // Hiding storage and switching disks must not forget a blocked read.
    sampler.pause();
    assert_eq!(sampler.poll_with(disk_b, true, |_| None), None);
    // A blocked read must neither block polling nor start duplicate workers.
    let (duplicate, duplicates) = mpsc::channel();
    for _ in 0..10 {
        let duplicate = duplicate.clone();
        assert_eq!(
            sampler.poll_with(disk_a, true, move |_| {
                duplicate.send(()).unwrap();
                None
            }),
            None
        );
    }
    assert_eq!(
        duplicates.recv_timeout(Duration::from_millis(100)),
        Err(mpsc::RecvTimeoutError::Timeout)
    );
    assert_eq!(sampler.poll_with(disk_b, true, |_| None), None);
    release_a.send(()).unwrap();
    // A's late result must never appear while B is selected.
    let deadline = Instant::now() + Duration::from_millis(100);
    while Instant::now() < deadline {
        assert_eq!(sampler.poll_with(disk_b, false, |_| None), None);
        std::thread::yield_now();
    }
    let deadline = Instant::now() + Duration::from_secs(2);
    loop {
        if sampler.poll_with(disk_a, false, move |_| Some(sample_a)) == Some(sample_a) {
            break;
        }
        assert!(
            Instant::now() < deadline,
            "background disk read did not complete"
        );
        std::thread::yield_now();
    }
    // Even after A was displayed successfully, a failing B clears its value.
    assert_eq!(sampler.poll_with(disk_b, false, |_| None), None);
}

#[test]
fn test_storage_sampler_can_switch_away_from_a_blocked_disk() {
    use std::sync::mpsc;
    use std::time::{Duration, Instant};

    let mut sampler = storage::StorageSampler::default();
    let (release, blocked) = mpsc::channel();
    let stuck = Path::new("/Volumes/Stuck");
    let home = Path::new("/home/test");
    let sample = storage::sample_from_bytes(10_000, 8_000).unwrap();
    sampler.poll_with(stuck, true, move |_| {
        blocked.recv().unwrap();
        None
    });
    assert_eq!(sampler.poll_with(home, true, move |_| Some(sample)), None);
    let deadline = Instant::now() + Duration::from_secs(2);
    loop {
        if sampler.poll_with(home, false, |_| panic!("unexpected read")) == Some(sample) {
            break;
        }
        assert!(
            Instant::now() < deadline,
            "healthy disk was blocked by old disk"
        );
        std::thread::yield_now();
    }
    release.send(()).unwrap();
}

#[test]
fn test_storage_volume_menu_ids_round_trip() {
    assert_eq!(
        storage_volume_from_menu_id(STORAGE_VOLUME_STARTUP_ID),
        Some(None)
    );
    let id = storage_volume_menu_id(Path::new("/Volumes/My Passport"));
    assert_eq!(id, "storage_volume:/Volumes/My Passport");
    assert_eq!(
        storage_volume_from_menu_id(&id),
        Some(Some(PathBuf::from("/Volumes/My Passport")))
    );
    assert_eq!(storage_volume_from_menu_id(menu_id::SHOW_STORAGE), None);
    assert_eq!(storage_volume_from_menu_id(menu_id::QUIT), None);
    assert_eq!(storage_volume_from_menu_id("storage_volume:relative"), None);
}

#[test]
fn test_storage_menu_entries() {
    let t = i18n::Language::English.translations();
    let volumes = [
        volume("Backup", "/Volumes/Backup"),
        volume("Photos", "/Volumes/Photos"),
    ];
    let entry = |id: &str, label: &str, checked: bool, enabled: bool| StorageMenuEntry {
        id: id.to_string(),
        label: label.to_string(),
        checked,
        enabled,
    };

    // Hidden while storage is off, and when the startup disk is the only choice.
    assert!(storage_menu_entries(false, &volumes, None, t).is_empty());
    assert!(storage_menu_entries(true, &[], None, t).is_empty());

    assert_eq!(
        storage_menu_entries(true, &volumes, None, t),
        vec![
            entry(STORAGE_VOLUME_STARTUP_ID, "Startup disk", true, true),
            entry("storage_volume:/Volumes/Backup", "Backup", false, true),
            entry("storage_volume:/Volumes/Photos", "Photos", false, true),
        ]
    );

    assert_eq!(
        storage_menu_entries(true, &volumes, Some(Path::new("/Volumes/Photos")), t),
        vec![
            entry(STORAGE_VOLUME_STARTUP_ID, "Startup disk", false, true),
            entry("storage_volume:/Volumes/Backup", "Backup", false, true),
            entry("storage_volume:/Volumes/Photos", "Photos", true, true),
        ]
    );

    // An unplugged choice stays listed and greyed out, and the check mark
    // moves to the startup disk the tray falls back to.
    assert_eq!(
        storage_menu_entries(true, &volumes[..1], Some(Path::new("/Volumes/Photos")), t),
        vec![
            entry(STORAGE_VOLUME_STARTUP_ID, "Startup disk", true, true),
            entry("storage_volume:/Volumes/Backup", "Backup", false, true),
            entry(
                "storage_volume:/Volumes/Photos",
                "Photos (not connected)",
                false,
                false
            ),
        ]
    );
    assert_eq!(
        storage_menu_entries(true, &[], Some(Path::new("/Volumes/Photos")), t).len(),
        2,
        "an unplugged choice keeps the submenu visible so it can be cleared"
    );
}

#[test]
fn test_storage_disk_translations_match_supported_locales() {
    let expected = [
        (
            i18n::Language::English,
            ["Storage disk", "Startup disk", "not connected"],
        ),
        (
            i18n::Language::Spanish,
            [
                "Disco de almacenamiento",
                "Disco de arranque",
                "no conectado",
            ],
        ),
        (
            i18n::Language::Portuguese,
            [
                "Disco de armazenamento",
                "Disco de inicialização",
                "não conectado",
            ],
        ),
        (i18n::Language::Chinese, ["存储磁盘", "启动磁盘", "未连接"]),
        (
            i18n::Language::Polish,
            ["Dysk", "Dysk startowy", "niepodłączony"],
        ),
    ];

    for (language, expected) in expected {
        let t = language.translations();
        assert_eq!(
            [
                t.storage_disk,
                t.storage_disk_startup,
                t.storage_disk_not_connected
            ],
            expected,
            "language={language:?}"
        );
    }
}

#[cfg(target_os = "macos")]
#[test]
fn test_macos_process_lock_path_is_per_user() {
    assert_eq!(
        macos_process_lock_path(501),
        std::path::PathBuf::from("/tmp/dev.alexpedersen.better-resource-monitor.501.lock")
    );
}

#[cfg(target_os = "macos")]
#[test]
fn test_supported_macos_bundle_runtime() {
    const TRASH_PATH: &str = "/Users/xeliapedersen/.Trash/Better Resource Monitor.app/Contents/MacOS/better-resource-monitor";

    for (bundle_id, executable_path, has_receipt, is_direct, should_exit) in [
        // App Store build: receipt at the supported path.
        (
            Some(MACOS_BUNDLE_ID),
            MACOS_SUPPORTED_EXECUTABLE_PATH,
            true,
            false,
            false,
        ),
        // Stray copy in the Trash exits even with a receipt.
        (Some(MACOS_BUNDLE_ID), TRASH_PATH, true, false, true),
        // Non-direct build without a receipt exits (existing behavior).
        (
            Some(MACOS_BUNDLE_ID),
            MACOS_SUPPORTED_EXECUTABLE_PATH,
            false,
            false,
            true,
        ),
        // Direct-distribution build: no receipt, supported path — allowed.
        (
            Some(MACOS_BUNDLE_ID),
            MACOS_SUPPORTED_EXECUTABLE_PATH,
            false,
            true,
            false,
        ),
        // Direct-distribution build in the Trash still exits.
        (Some(MACOS_BUNDLE_ID), TRASH_PATH, false, true, true),
        // Other bundle ids are never the guard's business.
        (None, "/tmp/better-resource-monitor", false, false, false),
    ] {
        assert_eq!(
            should_exit_unsupported_macos_bundle(
                bundle_id,
                std::path::Path::new(executable_path),
                has_receipt,
                is_direct
            ),
            should_exit,
            "executable_path={executable_path} has_receipt={has_receipt} is_direct={is_direct}"
        );
    }
}

#[cfg(target_os = "macos")]
#[test]
fn test_macos_receipt_path_for_executable_uses_bundle_contents() {
    assert_eq!(
        macos_receipt_path_for_executable(std::path::Path::new(MACOS_SUPPORTED_EXECUTABLE_PATH))
            .as_deref(),
        Some(std::path::Path::new(
            "/Applications/Better Resource Monitor.app/Contents/_MASReceipt/receipt"
        ))
    );
}

#[test]
fn test_format_speed() {
    for (input, expected) in [
        (0.0, "0.0 KB"),
        (500.0, "0.5 KB"),
        (1_500.0, "1.5 KB"),
        (9_000.0, "9.0 KB"),
        (9_900.0, "9.9 KB"),
        (9_950.0, "9.9 KB"),
        (100_000.0, "100 KB"),
        (500_000.0, "500 KB"),
        (999_000.0, "999 KB"),
        (999_500.0, "1.0 MB"),
        (1_500_000.0, "1.5 MB"),
        (9_900_000.0, "9.9 MB"),
        (9_950_000.0, "9.9 MB"),
        (10_000_000.0, "10 MB"),
        (100_000_000.0, "100 MB"),
        (500_000_000.0, "500 MB"),
        (999_000_000.0, "999 MB"),
        (999_500_000.0, "1.0 GB"),
        (1_500_000_000.0, "1.5 GB"),
        (9_900_000_000.0, "9.9 GB"),
        (50_000_000_000.0, "50 GB"),
        (1e-10, "0.0 KB"),
        (0.001, "0.0 KB"),
        (0.5, "0.0 KB"),
        (999_000_000_000.0, "999 GB"),
        (999_500_000_000.0, "1.0 TB"),
        (1_500_000_000_000.0, "1.5 TB"),
        (999_500_000_000_000.0, "1.0 PB"),
        (1_500_000_000_000_000.0, "1.5 PB"),
        (1e18, "1000 PB"),
        (1e20, ">99999 PB"),
        (-100.0, "-0.1 KB"),
    ] {
        assert_eq!(format_speed(input), expected, "input={input}");
    }

    assert_eq!(format_storage_available(0), "0.0 KB");
    assert_eq!(format_storage_available(9_949_999_999), "9.9 GB");
    assert_eq!(format_storage_available(9_950_000_000), "9.9 GB");
    assert_eq!(format_storage_available(9_999_999_999), "<10 GB");
    assert_eq!(format_storage_available(10_000_000_000), "10.0 GB");
    assert_eq!(format_storage_available(19_500_000_000), "19.5 GB");
    assert_eq!(format_storage_available(u64::MAX), "18.4 EB");
}

#[test]
fn test_storage_display_update_uses_label_and_alert_state() {
    for (previous_label, previous_bytes, current_label, current_bytes, expected) in [
        (None, None, "19.5 GB", Some(19_500_000_000), true),
        (
            Some("19.5 GB"),
            Some(19_500_000_000),
            "19.5 GB",
            Some(19_500_000_000),
            false,
        ),
        (
            Some("10.0 GB"),
            Some(10_010_000_000),
            "10.0 GB",
            Some(9_990_000_000),
            true,
        ),
        (
            Some("9.9 GB"),
            Some(9_950_000_000),
            "9.9 GB",
            Some(9_940_000_000),
            false,
        ),
        (
            Some("19.5 GB"),
            Some(19_500_000_000),
            "20 GB",
            Some(20_000_000_000),
            true,
        ),
    ] {
        assert_eq!(
            storage_display_needs_update(
                previous_label,
                previous_bytes,
                current_label,
                current_bytes,
            ),
            expected,
            "previous_label={previous_label:?}, previous_bytes={previous_bytes:?}, current_label={current_label}, current_bytes={current_bytes:?}"
        );
    }
}

#[test]
fn test_render_svg_icon_valid() {
    let svg = r#"<svg xmlns="http://www.w3.org/2000/svg" width="24" height="24" viewBox="0 0 24 24"><circle cx="12" cy="12" r="10" fill="currentColor"/></svg>"#;
    let result = tray_render::render_svg_icon(svg, 16, (255, 255, 255));

    assert!(!result.is_empty());
    assert_eq!(result.len(), 16 * 16 * 4);
}

#[test]
#[should_panic(expected = "Failed to parse SVG")]
fn test_render_svg_icon_invalid_panics() {
    tray_render::render_svg_icon("not valid svg", 16, (255, 255, 255));
}

#[test]
fn test_icon_buffer_reuse() {
    let font = load_system_font().expect("test font required");
    let mut renderer = tray_render::TrayRenderer::new();
    let mut buffer: Vec<u8> = Vec::with_capacity(4 * 800 * APP_SIZING.icon_height as usize);
    let initial_capacity = buffer.capacity();

    let (width1, height1, _) = renderer.render_tray_icon_into(
        &font,
        &mut buffer,
        &tray_render::RenderConfig {
            mem_percent: 60.0,
            down_str: "1.0 KB",
            up_str: "0.5 KB",
            show_net: true,
            show_alerts: false,
            ..base_render_config()
        },
    );
    assert!(width1 > 0);
    assert_eq!(height1, APP_SIZING.icon_height);
    assert!(!buffer.is_empty());

    let capacity_after_first = buffer.capacity();
    assert!(capacity_after_first >= initial_capacity);

    let (width2, height2, _) = renderer.render_tray_icon_into(
        &font,
        &mut buffer,
        &tray_render::RenderConfig {
            cpu_usage: 70.0,
            mem_percent: 80.0,
            down_str: "2.0 KB",
            up_str: "1.0 KB",
            show_net: true,
            show_alerts: false,
            ..base_render_config()
        },
    );
    assert!(width2 > 0);
    assert_eq!(height2, APP_SIZING.icon_height);
    assert!(buffer.capacity() >= capacity_after_first);
}

#[test]
fn test_alert_colors_all_segments() {
    let font = load_system_font().expect("test font required");
    let mut buffer: Vec<u8> = Vec::new();
    let mut renderer = tray_render::TrayRenderer::new();

    let assert_alert_pixels = |buffer: &[u8], expected_alert: bool| {
        let (background, foreground) = if expected_alert {
            ([209, 71, 21, 255], [255, 255, 255, 255])
        } else {
            ([0, 0, 0, 0], [0, 0, 0, 255])
        };
        assert_eq!(&buffer[..4], &background);
        assert!(buffer.as_chunks::<4>().0.contains(&foreground));
    };

    for (show_cpu, show_mem, show_gpu) in [
        (true, false, false),
        (false, true, false),
        (false, false, true),
    ] {
        for (usage, visible, show_alerts, expected_alert) in [
            (50.0, true, true, false),
            (80.0, true, true, false),
            (81.0, true, true, true),
            (81.0, true, false, false),
            (81.0, false, true, false),
        ] {
            let (_, _, has_alert) = renderer.render_tray_icon_into(
                &font,
                &mut buffer,
                &tray_render::RenderConfig {
                    cpu_usage: usage,
                    mem_percent: usage,
                    gpu_usage: usage,
                    show_cpu: show_cpu && visible,
                    show_mem: show_mem && visible,
                    show_gpu: show_gpu && visible,
                    show_net: true,
                    show_alerts,
                    use_light_icons: false,
                    ..base_render_config()
                },
            );
            assert_eq!(
                has_alert, expected_alert,
                "show_cpu={show_cpu}, show_mem={show_mem}, show_gpu={show_gpu}, usage={usage}, visible={visible}, show_alerts={show_alerts}"
            );
            assert_alert_pixels(&buffer, expected_alert);
        }
    }

    for (storage_available_bytes, show_storage, show_alerts, expected_alert) in [
        (Some(10_000_000_001), true, true, false),
        (Some(10_000_000_000), true, true, false),
        (Some(9_999_999_999), true, true, true),
        (Some(9_999_999_999), true, false, false),
        (Some(9_999_999_999), false, true, false),
        (None, true, true, false),
    ] {
        let (_, _, has_alert) = renderer.render_tray_icon_into(
            &font,
            &mut buffer,
            &tray_render::RenderConfig {
                cpu_usage: 0.0,
                mem_percent: 0.0,
                storage_available_bytes,
                show_cpu: false,
                show_mem: false,
                show_storage,
                show_net: true,
                show_alerts,
                use_light_icons: false,
                ..base_render_config()
            },
        );
        assert_eq!(
            has_alert, expected_alert,
            "storage_available_bytes={storage_available_bytes:?}, show_storage={show_storage}, show_alerts={show_alerts}"
        );
        assert_alert_pixels(&buffer, expected_alert);
    }
}

#[test]
fn test_storage_alert_uses_available_space_instead_of_percentage() {
    let font = load_system_font().expect("test font required");
    let mut buffer = Vec::new();
    let mut renderer = tray_render::TrayRenderer::new();

    for (available, available_bytes, expected_alert) in [
        ("100 GB", Some(100_000_000_000), false),
        ("10.0 GB", Some(10_000_000_000), false),
        ("9.9 GB", Some(9_900_000_000), true),
        (STORAGE_PENDING_LABEL, None, false),
        ("0.0 KB", Some(0), true),
    ] {
        let (_, _, has_alert) = renderer.render_tray_icon_into(
            &font,
            &mut buffer,
            &tray_render::RenderConfig {
                cpu_usage: 0.0,
                mem_percent: 0.0,
                storage_available_str: available,
                storage_available_bytes: available_bytes,
                show_cpu: false,
                show_mem: false,
                show_storage: true,
                show_gpu: false,
                show_net: false,
                show_alerts: true,
                ..base_render_config()
            },
        );
        assert_eq!(
            has_alert, expected_alert,
            "available={available}, available_bytes={available_bytes:?}"
        );
    }
}

#[test]
fn test_sizing_scaled() {
    for (scale, expected) in [
        (2.0, (116, 256, 150, 10, 36, 44, 38.0)),
        (0.5, (29, 64, 38, 3, 9, 11, 9.5)),
        (0.333, (19, 43, 25, 2, 6, 7, 19.0 * 0.333)),
    ] {
        assert_sizing(tray_render::SIZING_LINUX.scaled(scale), expected);
    }
}

#[test]
#[should_panic(expected = "scale must be finite and between 0 and 4")]
fn test_sizing_scaled_panics_on_zero() {
    let _ = tray_render::SIZING_LINUX.scaled(0.0);
}

#[test]
#[should_panic(expected = "scale must be finite and between 0 and 4")]
fn test_sizing_scaled_panics_on_infinity() {
    let _ = tray_render::SIZING_LINUX.scaled(f32::INFINITY);
}

#[test]
#[should_panic(expected = "scale must be finite and between 0 and 4")]
fn test_sizing_scaled_panics_above_safe_limit() {
    let _ = tray_render::SIZING_LINUX.scaled(4.01);
}

#[test]
fn test_get_update_interval_ms() {
    for (value, expected) in [
        (None, UPDATE_INTERVAL_MS),
        (Some("1234"), 1234),
        (Some("abc"), UPDATE_INTERVAL_MS),
        (Some("0"), UPDATE_INTERVAL_MS),
    ] {
        with_update_interval_env(value, || {
            assert_eq!(get_update_interval_ms(), expected, "value={value:?}");
        });
    }
}

#[test]
fn test_render_with_all_segments_disabled() {
    let font = load_system_font().expect("test font required");
    let mut buffer = Vec::new();
    let mut renderer = tray_render::TrayRenderer::new();

    let (width, height, has_alert) = renderer.render_tray_icon_into(
        &font,
        &mut buffer,
        &tray_render::RenderConfig {
            gpu_usage: 50.0,
            show_cpu: false,
            show_mem: false,
            show_gpu: false,
            show_net: false,
            ..base_render_config()
        },
    );

    assert!(!has_alert);
    assert_render_size(&buffer, width, height, APP_SIZING.edge_padding * 2);
}

#[test]
fn test_render_with_long_network_strings() {
    let font = load_system_font().expect("test font required");
    let mut buffer = Vec::new();
    let mut renderer = tray_render::TrayRenderer::new();
    let long_down = "9".repeat(512);
    let long_up = "8".repeat(512);

    let (width, height, has_alert) = renderer.render_tray_icon_into(
        &font,
        &mut buffer,
        &tray_render::RenderConfig {
            cpu_usage: 0.0,
            mem_percent: 0.0,
            down_str: &long_down,
            up_str: &long_up,
            show_cpu: false,
            show_mem: false,
            show_net: true,
            ..base_render_config()
        },
    );

    let expected_width =
        APP_SIZING.edge_padding * 2 + (APP_SIZING.segment_width_net * 2) + APP_SIZING.segment_gap;

    assert!(!has_alert);
    assert_render_size(&buffer, width, height, expected_width);
}

#[test]
fn test_render_all_default_visible_metrics_width() {
    let font = load_system_font().expect("test font required");
    let mut buffer = Vec::new();
    let mut renderer = tray_render::TrayRenderer::new();

    let (storage_only_width, _, _) = renderer.render_tray_icon_into(
        &font,
        &mut buffer,
        &tray_render::RenderConfig {
            show_cpu: false,
            show_mem: false,
            show_storage: true,
            ..base_render_config()
        },
    );
    let rendered_storage_segment_width = storage_only_width - APP_SIZING.edge_padding * 2;

    let (width, height, has_alert) = renderer.render_tray_icon_into(
        &font,
        &mut buffer,
        &tray_render::RenderConfig {
            show_storage: true,
            show_gpu: true,
            show_net: true,
            ..base_render_config()
        },
    );

    let percent_segments = 3;
    let network_segments = 2;
    let segment_count = percent_segments + 1 + network_segments;
    let expected_width = APP_SIZING.edge_padding * 2
        + (APP_SIZING.segment_width * percent_segments)
        + rendered_storage_segment_width
        + (APP_SIZING.segment_width_net * network_segments)
        + (APP_SIZING.segment_gap * (segment_count - 1));

    assert!(!has_alert);
    assert_render_size(&buffer, width, height, expected_width);
}

#[test]
fn test_storage_visual_geometry_matches_network_and_fits_extremes() {
    let font = load_system_font().expect("test font required");
    let labels = [
        STORAGE_PENDING_LABEL,
        "0.0 KB",
        "999 KB",
        "1.0 MB",
        "999 MB",
        "1.0 GB",
        "<10 GB",
        "38.7 GB",
        "999 GB",
        "1.0 TB",
        "999 TB",
        "1.0 PB",
        "999 PB",
        "1.0 EB",
        "18.4 EB",
    ];

    for sizing in [tray_render::SIZING_MACOS, tray_render::SIZING_LINUX] {
        let mut renderer = tray_render::TrayRenderer::new();
        let mut buffer = Vec::new();

        let (network_width, network_height, _) = renderer.render_tray_icon_into(
            &font,
            &mut buffer,
            &tray_render::RenderConfig {
                sizing,
                show_cpu: false,
                show_mem: false,
                show_storage: false,
                show_gpu: false,
                show_net: true,
                show_alerts: false,
                down_str: "0.0 KB",
                up_str: "0.0 KB",
                ..base_render_config()
            },
        );
        let rendered_network_segment_width =
            (network_width - sizing.edge_padding * 2 - sizing.segment_gap) / 2;
        assert_eq!(network_height, sizing.icon_height);
        let (network_visible_gap, _) = icon_text_gaps(
            &buffer,
            network_width,
            network_height,
            sizing.edge_padding,
            rendered_network_segment_width,
            sizing.icon_height,
        );
        for label in labels {
            let (width, height, has_alert) = renderer.render_tray_icon_into(
                &font,
                &mut buffer,
                &tray_render::RenderConfig {
                    sizing,
                    storage_available_str: label,
                    show_cpu: false,
                    show_mem: false,
                    show_storage: true,
                    show_gpu: false,
                    show_net: false,
                    show_alerts: false,
                    ..base_render_config()
                },
            );
            assert!(!has_alert);
            assert_eq!(height, sizing.icon_height);
            assert_eq!(buffer.len(), (width * height * 4) as usize);

            let rendered_storage_segment_width = width - sizing.edge_padding * 2;
            let storage_available_width =
                (rendered_storage_segment_width - sizing.icon_height) as f32;
            let storage_scale = tray_render::fit_text_scale(
                &font,
                label,
                sizing.font_size,
                storage_available_width,
            );
            let storage_label_width: f32 = font
                .layout(label, storage_scale, rusttype::point(0.0, 0.0))
                .map(|glyph| glyph.unpositioned().h_metrics().advance_width)
                .sum();
            assert!(storage_label_width <= storage_available_width + 0.01);
            let (storage_visible_gap, minimum_gap) = icon_text_gaps(
                &buffer,
                width,
                height,
                sizing.edge_padding,
                rendered_storage_segment_width,
                sizing.icon_height,
            );
            // Text cannot move into the icon box. At 22 px the disk artwork
            // ends two pixels before that boundary, unlike the network arrow.
            let target_gap = network_visible_gap.max(minimum_gap);
            assert!(
                storage_visible_gap.abs_diff(target_gap) <= 1,
                "storage label {label:?} visible gap {storage_visible_gap} must match the achievable gap {target_gap} within one raster pixel (network {network_visible_gap}, minimum {minimum_gap})"
            );

            let ink_columns = buffer
                .as_chunks::<4>()
                .0
                .iter()
                .enumerate()
                .filter_map(|(index, pixel)| (pixel[3] > 0).then_some(index as u32 % width));
            let (leftmost, rightmost) =
                ink_columns.fold((width, 0), |(left, right), x| (left.min(x), right.max(x)));
            assert!(leftmost >= sizing.edge_padding);
            assert!(rightmost < width - sizing.edge_padding);
        }
    }
}

#[test]
fn test_render_buffer_matches_rgba_dimensions() {
    // The monitor loop skips a frame when the rendered buffer is not exactly
    // 4 bytes per pixel; this pins the renderer invariant that check relies on.
    let font = load_system_font().expect("test font required");
    let mut buffer = Vec::new();
    let mut renderer = tray_render::TrayRenderer::new();

    for config in [
        base_render_config(),
        tray_render::RenderConfig {
            show_storage: true,
            show_gpu: true,
            show_net: true,
            ..base_render_config()
        },
    ] {
        let (width, height, _) = renderer.render_tray_icon_into(&font, &mut buffer, &config);
        assert_eq!(
            buffer.len(),
            (4 * width * height) as usize,
            "render buffer must be 4 bytes per pixel for {width}x{height}"
        );
    }
}

#[test]
fn test_rendered_metric_order_is_memory_cpu_gpu_storage() {
    let font = load_system_font().expect("test font required");
    let mut renderer = tray_render::TrayRenderer::new();
    let config = tray_render::RenderConfig {
        mem_percent: 23.0,
        cpu_usage: 45.0,
        gpu_usage: 67.0,
        storage_available_str: "19.5 GB",
        show_mem: true,
        show_cpu: true,
        show_gpu: true,
        show_storage: true,
        ..base_render_config()
    };
    let mut combined = Vec::new();
    let (combined_width, height, _) = renderer.render_tray_icon_into(&font, &mut combined, &config);
    let mut segment = Vec::new();
    let mut segment_left = APP_SIZING.edge_padding;

    for (show_mem, show_cpu, show_gpu, show_storage) in [
        (true, false, false, false),
        (false, true, false, false),
        (false, false, true, false),
        (false, false, false, true),
    ] {
        let (width, segment_height, _) = renderer.render_tray_icon_into(
            &font,
            &mut segment,
            &tray_render::RenderConfig {
                show_mem,
                show_cpu,
                show_gpu,
                show_storage,
                ..config
            },
        );
        assert_eq!(segment_height, height);
        let segment_width = width - APP_SIZING.edge_padding * 2;
        for y in 0..height {
            let combined_start = ((y * combined_width + segment_left) * 4) as usize;
            let segment_start = ((y * width + APP_SIZING.edge_padding) * 4) as usize;
            // Cached icons have exact pixels at every offset. Text layout uses
            // floating point positions whose rounding can vary with the offset.
            let row_bytes = APP_SIZING.icon_height as usize * 4;
            assert_eq!(
                &combined[combined_start..combined_start + row_bytes],
                &segment[segment_start..segment_start + row_bytes],
                "metric at x={segment_left}, row={y}"
            );
        }
        segment_left += segment_width + APP_SIZING.segment_gap;
    }

    assert_eq!(
        segment_left - APP_SIZING.segment_gap + APP_SIZING.edge_padding,
        combined_width
    );
}

#[test]
fn test_detect_language_does_not_panic() {
    let lang = i18n::detect_language();
    let t = lang.translations();
    assert!(!t.quit.is_empty());
}

#[test]
fn test_detect_language_from_locales_recognizes_supported_tags() {
    for (locales, expected) in [
        (&["es-ES"][..], i18n::Language::Spanish),
        (&["ES_mx"][..], i18n::Language::Spanish),
        (&["pt-BR"][..], i18n::Language::Portuguese),
        (&["zh-Hans"][..], i18n::Language::Chinese),
        (&["pl-PL"][..], i18n::Language::Polish),
        (&["pl"][..], i18n::Language::Polish),
        (&["PL_pl"][..], i18n::Language::Polish),
        (&["en-US"][..], i18n::Language::English),
    ] {
        assert_eq!(
            i18n::detect_language_from_locales(locales.iter().copied()),
            expected,
            "locales={locales:?}"
        );
    }
}

#[test]
fn test_detect_language_from_locales_uses_preference_order() {
    for (locales, expected) in [
        (&["fr-FR", "es-ES"][..], i18n::Language::Spanish),
        (&["en-US", "es-ES"][..], i18n::Language::English),
        (&["de-DE", "pl-PL", "en-US"][..], i18n::Language::Polish),
        (&["fr-FR", "de-DE", ""][..], i18n::Language::English),
    ] {
        assert_eq!(
            i18n::detect_language_from_locales(locales.iter().copied()),
            expected,
            "locales={locales:?}"
        );
    }
}

#[test]
fn test_menu_translations_match_supported_locales() {
    let expected = [
        (
            i18n::Language::English,
            [
                "Start at login",
                "Show memory",
                "Show CPU",
                "Show storage",
                "Show GPU",
                "Show network",
                "Show warning colors",
                "Quit",
                "System monitor",
            ],
        ),
        (
            i18n::Language::Spanish,
            [
                "Abrir al iniciar sesión",
                "Mostrar memoria",
                "Mostrar CPU",
                "Mostrar almacenamiento",
                "Mostrar GPU",
                "Mostrar uso de red",
                "Mostrar colores de advertencia",
                "Salir",
                "Monitor del sistema",
            ],
        ),
        (
            i18n::Language::Portuguese,
            [
                "Iniciar com o sistema",
                "Mostrar memória",
                "Mostrar CPU",
                "Mostrar armazenamento",
                "Mostrar GPU",
                "Mostrar rede",
                "Mostrar cores de aviso",
                "Sair",
                "Monitor do sistema",
            ],
        ),
        (
            i18n::Language::Chinese,
            [
                "登录时启动",
                "显示内存",
                "显示 CPU",
                "显示存储空间",
                "显示 GPU",
                "显示网络",
                "显示警告颜色",
                "退出",
                "系统监控器",
            ],
        ),
        (
            i18n::Language::Polish,
            [
                "Uruchamiaj po zalogowaniu",
                "Pokaż pamięć",
                "Pokaż CPU",
                "Pokaż dysk",
                "Pokaż GPU",
                "Pokaż sieć",
                "Pokaż kolory ostrzeżeń",
                "Zakończ",
                "Monitor systemu",
            ],
        ),
    ];

    for (language, expected) in expected {
        let translations = language.translations();
        let actual = [
            translations.start_at_login,
            translations.show_memory,
            translations.show_cpu,
            translations.show_storage,
            translations.show_gpu,
            translations.show_network,
            translations.show_alert_colors,
            translations.quit,
            translations.system_monitor,
        ];

        assert_eq!(actual, expected, "language={language:?}");
    }
}

#[test]
fn test_thermal_translations_match_supported_locales() {
    let expected = [
        (
            i18n::Language::English,
            [
                "Thermal status",
                "unavailable",
                "nominal",
                "fair",
                "serious",
                "critical",
            ],
        ),
        (
            i18n::Language::Spanish,
            [
                "Estado térmico",
                "no disponible",
                "normal",
                "elevado",
                "alto",
                "crítico",
            ],
        ),
        (
            i18n::Language::Portuguese,
            [
                "Estado térmico",
                "indisponível",
                "normal",
                "elevado",
                "alto",
                "crítico",
            ],
        ),
        (
            i18n::Language::Chinese,
            ["温度状态", "不可用", "正常", "偏高", "高", "危急"],
        ),
        (
            i18n::Language::Polish,
            [
                "Stan termiczny",
                "niedostępny",
                "normalny",
                "podwyższony",
                "wysoki",
                "krytyczny",
            ],
        ),
    ];

    for (language, expected) in expected {
        let translations = language.translations();
        let actual = [
            translations.thermal_status,
            translations.thermal_unavailable,
            translations.thermal_nominal,
            translations.thermal_fair,
            translations.thermal_serious,
            translations.thermal_critical,
        ];

        assert_eq!(actual, expected, "language={language:?}");
    }
}

#[cfg(target_os = "macos")]
#[test]
fn test_thermal_menu_status_text_is_localized_for_every_locale() {
    let expected = [
        (
            i18n::Language::English,
            [
                "Thermal status: nominal",
                "Thermal status: fair",
                "Thermal status: serious",
                "Thermal status: critical",
                "Thermal status: unavailable",
            ],
        ),
        (
            i18n::Language::Spanish,
            [
                "Estado térmico: normal",
                "Estado térmico: elevado",
                "Estado térmico: alto",
                "Estado térmico: crítico",
                "Estado térmico: no disponible",
            ],
        ),
        (
            i18n::Language::Portuguese,
            [
                "Estado térmico: normal",
                "Estado térmico: elevado",
                "Estado térmico: alto",
                "Estado térmico: crítico",
                "Estado térmico: indisponível",
            ],
        ),
        (
            i18n::Language::Chinese,
            [
                "温度状态: 正常",
                "温度状态: 偏高",
                "温度状态: 高",
                "温度状态: 危急",
                "温度状态: 不可用",
            ],
        ),
        (
            i18n::Language::Polish,
            [
                "Stan termiczny: normalny",
                "Stan termiczny: podwyższony",
                "Stan termiczny: wysoki",
                "Stan termiczny: krytyczny",
                "Stan termiczny: niedostępny",
            ],
        ),
    ];

    for (language, expected) in expected {
        let translations = language.translations();
        let actual = [
            thermal_status_text(translations, thermal::ThermalStatus::Nominal),
            thermal_status_text(translations, thermal::ThermalStatus::Fair),
            thermal_status_text(translations, thermal::ThermalStatus::Serious),
            thermal_status_text(translations, thermal::ThermalStatus::Critical),
            thermal_status_text(translations, thermal::ThermalStatus::Unavailable),
        ];

        assert_eq!(actual, expected, "language={language:?}");
    }
}

#[test]
fn network_speed_ignores_loopback_tunnels_and_virtual_bridges() {
    for name in [
        "lo",
        "lo0",
        "utun0",
        "utun12",
        "tun0",
        "tap1",
        "wg0",
        "ipsec0",
        "gif0",
        "stf0",
        "tailscale0",
        "docker0",
        "docker_gwbridge",
        "podman0",
        "podman12",
        "br-3f2a9c1d4e5b",
        "veth12ab34c",
        "virbr0",
        "vmnet8",
        "vmenet0",
        "vboxnet0",
        "bridge100",
        "bridge101",
        "Loopback Pseudo-Interface 1",
    ] {
        assert!(
            !counts_toward_network_speed(name),
            "{name} should be excluded"
        );
    }
}

#[test]
fn network_speed_keeps_physical_and_peer_to_peer_links() {
    for name in [
        "en0",
        "en7",
        "eth0",
        "enp3s0",
        "wlan0",
        "wlp2s0",
        "bridge0",
        "awdl0",
        "llw0",
        "ap1",
        "anpi0",
        "ppp0",
        "Wi-Fi",
        "Ethernet",
        "lowpan0",
        "tunnel-like",
        "wgx",
        "podman-like",
        "docker_gwbridge-uplink",
        "vmenet-uplink",
    ] {
        assert!(
            counts_toward_network_speed(name),
            "{name} should be counted"
        );
    }
}

#[test]
fn network_totals_skip_excluded_interfaces() {
    let interfaces = [
        ("lo0", 19_000_000_000, 19_000_000_000),
        ("en0", 5_000, 700),
        ("utun4", 4_000, 600),
        ("en5", 250, 50),
        ("bridge100", 1_000, 1_000),
        ("vmenet0", 2_000, 2_000),
        ("docker_gwbridge", 3_000, 3_000),
        ("podman0", 4_000, 4_000),
    ];
    assert_eq!(sum_interface_totals(interfaces), (5_250, 750));
}

#[test]
fn network_totals_saturate_instead_of_overflowing() {
    let interfaces = [("en0", u64::MAX, 1), ("en1", 10, u64::MAX)];
    assert_eq!(sum_interface_totals(interfaces), (u64::MAX, u64::MAX));
}

#[test]
fn network_totals_are_zero_with_only_loopback() {
    assert_eq!(sum_interface_totals([("lo0", 123, 456)]), (0, 0));
}
