// Declare the commands module for Tauri command handlers (file I/O, export).
mod commands;
// Declare the fonts module for bundled font loading.
mod fonts;
// Declare the menu module, which builds the menu bar.
mod menu;
// Declare the screenplay module so Rust knows about our document types.
mod screenplay;

// The Manager trait gives the app its `path()` and `get_webview_window()` methods.
use tauri::Manager;
use tauri_plugin_window_state::{StateFlags, DEFAULT_FILENAME};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        // Register the dialog plugin so the frontend can open native file dialogs.
        .plugin(tauri_plugin_dialog::init())
        // Register the FS plugin so the frontend can write files (e.g. PDF export).
        .plugin(tauri_plugin_fs::init())
        // Register the opener plugin so we can open URLs in the default browser.
        .plugin(tauri_plugin_opener::init())
        // Register the deep-link plugin for file association handling.
        // This buffers file URLs on cold launch so the frontend can retrieve
        // them after mounting via getCurrent().
        .plugin(tauri_plugin_deep_link::init())
        // Remember the window's size, place, and whether it fills the screen.
        // `|` joins the flags together.
        .plugin(
            tauri_plugin_window_state::Builder::new()
                .with_state_flags(
                    StateFlags::SIZE
                        | StateFlags::POSITION
                        | StateFlags::MAXIMIZED
                        | StateFlags::FULLSCREEN,
                )
                .build(),
        )
        .setup(|app| {
            if cfg!(debug_assertions) {
                app.handle().plugin(
                    tauri_plugin_log::Builder::default()
                        .level(log::LevelFilter::Info)
                        .build(),
                )?;
            }

            menu::setup(app)?;

            // The window starts hidden (see tauri.conf.json) so it is not seen
            // changing size. The window-state plugin has already put it back the
            // way the writer left it. The first time there is nothing to put back,
            // and the window fills the screen.
            // `if let Some(..)` runs only when the window exists.
            if let Some(window) = app.get_webview_window("main") {
                let saved = app.path().app_config_dir()?.join(DEFAULT_FILENAME);
                if !saved.exists() {
                    window.maximize()?;
                }
                window.show()?;
                window.set_focus()?;
            }

            // Check if the app was launched by double-clicking a .screenplay file.
            // The OS passes the file path as a command-line argument.
            // We store it in Tauri's managed state so the frontend can retrieve it
            // after mounting — emitting an event here would be too early (the
            // frontend's `listen()` hasn't been registered yet).
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            menu::update_menu,
            commands::file::new_screenplay,
            commands::file::save_screenplay,
            commands::file::open_screenplay,
            commands::export::export_typst_markup,
            commands::export::export_pdf,
            commands::export::export_pdf_indian,
            commands::export::export_combined_pdf,
            commands::export::export_plaintext,
            commands::export::export_fountain,
            commands::file::open_external_url,
            commands::file::autosave_screenplay,
            commands::file::discard_autosave,
            commands::file::load_autosave,
            commands::import::import_fountain_as_film,
            commands::import::import_fountain_as_episode,
            commands::import::import_fdx_as_film,
            commands::import::import_fdx_as_episode,
        ])
        .build(tauri::generate_context!())
        .expect("error while building tauri application")
        .run(|_app, _event| {
            // The deep-link plugin handles both cold launch and warm launch
            // file open events automatically.
        });
}
