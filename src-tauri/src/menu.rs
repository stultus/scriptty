//! The app's menu bar.
//!
//! Every item of ours has an id. Clicking it sends the event `menu-<id>` to the
//! frontend, which does the work. An id can carry a value after a colon:
//! `theme:dark` sends the event `menu-theme` with the text `dark`.
//!
//! The frontend calls `update_menu` whenever something changes, so items that
//! cannot be used right now are greyed out and the ticks are right.

use std::collections::HashMap;
use std::sync::Mutex;

use tauri::menu::{
    CheckMenuItem, IsMenuItem, Menu, MenuEvent, MenuItem, MenuItemKind, PredefinedMenuItem, Submenu,
};
use tauri::{App, AppHandle, Emitter, Manager, State, Wry};

/// Which items are greyed out and which are ticked, as lists of item ids.
#[derive(Default)]
struct MenuState {
    disabled: Vec<String>,
    checked: Vec<String>,
}

/// Our own menu items by id, kept so they can be changed later.
/// `Mutex` is a lock: only one thread can read or change the state at a time.
pub struct AppMenu {
    items: HashMap<String, MenuItemKind<Wry>>,
    state: Mutex<MenuState>,
}

impl AppMenu {
    /// Apply the last known state to every item. `&self` means we only borrow
    /// the menu; the items change inside the operating system.
    fn refresh(&self) {
        // `lock()` fails only if another thread crashed while holding the lock.
        let Ok(state) = self.state.lock() else { return };
        for (id, item) in &self.items {
            let enabled = !state.disabled.contains(id);
            // `let _ =` ignores the result: a menu that cannot be updated is not
            // worth stopping the app for.
            match item {
                MenuItemKind::MenuItem(item) => {
                    let _ = item.set_enabled(enabled);
                }
                MenuItemKind::Check(item) => {
                    let _ = item.set_enabled(enabled);
                    let _ = item.set_checked(state.checked.contains(id));
                }
                _ => {}
            }
        }
    }
}

/// Grey out and tick menu items. Both lists hold item ids; every item that is
/// not listed becomes available and unticked.
#[tauri::command]
pub fn update_menu(menu: State<'_, AppMenu>, disabled: Vec<String>, checked: Vec<String>) {
    if let Ok(mut state) = menu.state.lock() {
        *state = MenuState { disabled, checked };
    }
    menu.refresh();
}

/// Makes menu items and remembers them by id.
/// `'a` is a lifetime: the builder may not outlive the app it borrows.
struct Builder<'a> {
    app: &'a App,
    items: HashMap<String, MenuItemKind<Wry>>,
}

impl Builder<'_> {
    /// An ordinary item. An empty `keys` means no keyboard shortcut.
    fn item(&mut self, id: &str, text: &str, keys: &str) -> tauri::Result<MenuItemKind<Wry>> {
        // `then_some` gives `Some(keys)` when the test is true, otherwise `None`.
        let keys = (!keys.is_empty()).then_some(keys);
        let item = MenuItemKind::MenuItem(MenuItem::with_id(self.app, id, text, true, keys)?);
        // `clone` here copies a handle to the same menu item, not the item itself.
        self.items.insert(id.to_string(), item.clone());
        Ok(item)
    }

    /// An item that can have a tick beside it.
    fn check(&mut self, id: &str, text: &str, keys: &str) -> tauri::Result<MenuItemKind<Wry>> {
        let keys = (!keys.is_empty()).then_some(keys);
        let item = MenuItemKind::Check(CheckMenuItem::with_id(
            self.app, id, text, true, false, keys,
        )?);
        self.items.insert(id.to_string(), item.clone());
        Ok(item)
    }

    /// A line between groups of items.
    fn line(&self) -> tauri::Result<MenuItemKind<Wry>> {
        Ok(MenuItemKind::Predefined(PredefinedMenuItem::separator(
            self.app,
        )?))
    }

    /// A menu holding the given items.
    fn menu(&self, text: &str, items: &[MenuItemKind<Wry>]) -> tauri::Result<Submenu<Wry>> {
        // Tauri wants a list of references to "anything that is a menu item".
        // `dyn` says the exact type is only known while the app runs.
        let items: Vec<&dyn IsMenuItem<Wry>> = items.iter().map(|i| i as _).collect();
        Submenu::with_items(self.app, text, true, &items)
    }
}

/// Wrap one of the system's own items, such as Copy, so it fits in our lists.
fn system(item: tauri::Result<PredefinedMenuItem<Wry>>) -> tauri::Result<MenuItemKind<Wry>> {
    // `?` returns early with the error, if there is one.
    Ok(MenuItemKind::Predefined(item?))
}

/// Build the menu bar and show it.
pub fn setup(app: &App) -> tauri::Result<()> {
    // macOS keeps About, Settings and Quit in a menu named after the app, and
    // always shows the first menu under that name. Windows and Linux have no such
    // menu, so there the same items go in File, Edit and Help.
    let mac = cfg!(target_os = "macos");
    let mut b = Builder {
        app,
        items: HashMap::new(),
    };
    // `mut` because the menus are added one by one.
    let mut bar: Vec<Submenu<Wry>> = Vec::new();

    if mac {
        let items = [
            b.item("about", "About Scriptty", "")?,
            b.item("check-updates", "Check for Updates…", "")?,
            b.line()?,
            b.item("settings", "Settings…", "CmdOrCtrl+,")?,
            b.line()?,
            system(PredefinedMenuItem::services(app, None))?,
            b.line()?,
            system(PredefinedMenuItem::hide(app, Some("Hide Scriptty")))?,
            system(PredefinedMenuItem::hide_others(app, None))?,
            system(PredefinedMenuItem::show_all(app, None))?,
            b.line()?,
            // Our own Quit, so the frontend can ask about unsaved changes first.
            b.item("quit", "Quit Scriptty", "CmdOrCtrl+Q")?,
        ];
        bar.push(b.menu("Scriptty", &items)?);
    }

    let mut file = vec![
        b.item("new-film", "New Film…", "CmdOrCtrl+N")?,
        b.item("new-series", "New Series…", "CmdOrCtrl+Shift+N")?,
        b.item("open", "Open…", "CmdOrCtrl+O")?,
        b.item("import-screenplay", "Import Screenplay…", "")?,
        b.line()?,
        // Goes back to the welcome screen. With no script open it closes the
        // window, as ⌘W does in other apps.
        b.item("close-script", "Close Script", "CmdOrCtrl+W")?,
        b.item("close-window", "Close Window", "CmdOrCtrl+Shift+W")?,
        b.line()?,
        b.item("save", "Save", "CmdOrCtrl+S")?,
        b.item("save-as", "Save As…", "CmdOrCtrl+Shift+S")?,
        b.line()?,
        b.item("edit-meta", "Title Page…", "")?,
        b.item("export", "Export…", "CmdOrCtrl+Shift+E")?,
    ];
    if !mac {
        file.push(b.line()?);
        file.push(b.item("quit", "Exit", "CmdOrCtrl+Q")?);
    }
    bar.push(b.menu("File", &file)?);

    let mut edit = vec![
        // Our own Undo and Redo: the system's do not know the script's history.
        b.item("undo", "Undo", "CmdOrCtrl+Z")?,
        b.item("redo", "Redo", "CmdOrCtrl+Shift+Z")?,
        b.line()?,
        system(PredefinedMenuItem::cut(app, None))?,
        system(PredefinedMenuItem::copy(app, None))?,
        system(PredefinedMenuItem::paste(app, None))?,
        system(PredefinedMenuItem::select_all(app, None))?,
        b.line()?,
        b.item("find", "Find…", "CmdOrCtrl+F")?,
        b.item("find-replace", "Find and Replace…", "CmdOrCtrl+Shift+H")?,
    ];
    if !mac {
        edit.push(b.line()?);
        edit.push(b.item("settings", "Settings…", "CmdOrCtrl+,")?);
    }
    bar.push(b.menu("Edit", &edit)?);

    let keyboards = [
        b.check("scheme:mozhi", "Mozhi", "")?,
        b.check("scheme:inscript2", "Inscript 2", "")?,
        b.check("scheme:inscript1", "Inscript 1", "")?,
    ];
    let format = [
        // The line type at the cursor is ticked.
        b.check("element-type:scene_heading", "Scene Heading", "CmdOrCtrl+1")?,
        b.check("element-type:action", "Action", "CmdOrCtrl+2")?,
        b.check("element-type:character", "Character", "CmdOrCtrl+3")?,
        b.check("element-type:dialogue", "Dialogue", "CmdOrCtrl+4")?,
        b.check("element-type:parenthetical", "Parenthetical", "CmdOrCtrl+5")?,
        b.check("element-type:transition", "Transition", "CmdOrCtrl+Shift+T")?,
        b.line()?,
        b.item("bold", "Bold", "CmdOrCtrl+B")?,
        b.item("italic", "Italic", "CmdOrCtrl+I")?,
        b.item("underline", "Underline", "CmdOrCtrl+U")?,
        b.line()?,
        // Ctrl+Space does this too. It is left out here because every text box
        // already listens for it, and two listeners would switch twice.
        b.check("malayalam", "Type in Malayalam", "")?,
        MenuItemKind::Submenu(b.menu("Malayalam Keyboard", &keyboards)?),
    ];
    bar.push(b.menu("Format", &format)?);

    let themes = [
        b.check("theme:light", "Light", "")?,
        b.check("theme:dark", "Dark", "")?,
        b.check("theme:system", "Match System", "")?,
    ];
    let view = [
        b.check("view-writing", "Writing", "CmdOrCtrl+Shift+J")?,
        b.check("scene-cards", "Cards", "CmdOrCtrl+Shift+K")?,
        b.check("story-mode", "Story", "CmdOrCtrl+Shift+L")?,
        b.line()?,
        b.check("toggle-sidebar", "Sidebar", "CmdOrCtrl+\\")?,
        b.check("outline", "Outline Strip", "CmdOrCtrl+Shift+O")?,
        b.check("notes", "Notes Beside the Page", "CmdOrCtrl+Shift+A")?,
        b.line()?,
        b.item("statistics", "Statistics…", "CmdOrCtrl+Shift+I")?,
        b.item("commands", "Commands…", "CmdOrCtrl+K")?,
        b.line()?,
        MenuItemKind::Submenu(b.menu("Appearance", &themes)?),
        if mac {
            system(PredefinedMenuItem::fullscreen(app, None))?
        } else {
            b.item("full-screen", "Full Screen", "F11")?
        },
    ];
    bar.push(b.menu("View", &view)?);

    if mac {
        let items = [
            system(PredefinedMenuItem::minimize(app, None))?,
            system(PredefinedMenuItem::maximize(app, Some("Zoom")))?,
        ];
        bar.push(b.menu("Window", &items)?);
    }

    let mut help = vec![
        b.item("help-guide", "How to Use Scriptty", "")?,
        b.line()?,
        b.item("report-issue", "Report a Problem", "")?,
        b.item("view-github", "Scriptty on GitHub", "")?,
    ];
    if !mac {
        help.push(b.line()?);
        help.push(b.item("check-updates", "Check for Updates…", "")?);
        help.push(b.item("about", "About Scriptty", "")?);
    }
    bar.push(b.menu("Help", &help)?);

    let menus: Vec<&dyn IsMenuItem<Wry>> = bar.iter().map(|m| m as _).collect();
    app.set_menu(Menu::with_items(app, &menus)?)?;

    // `manage` hands the menu over to Tauri, so `update_menu` can get at it.
    app.manage(AppMenu {
        items: b.items,
        state: Mutex::new(MenuState::default()),
    });
    app.on_menu_event(on_click);
    Ok(())
}

/// Runs when any menu item is clicked or its shortcut is pressed.
fn on_click(app: &AppHandle, event: MenuEvent) {
    use tauri_plugin_opener::OpenerExt;
    let id = event.id().as_ref();
    let Some(menu) = app.try_state::<AppMenu>() else {
        return;
    };
    // Items such as Copy are not in our list. The system handles those itself.
    if !menu.items.contains_key(id) {
        return;
    }
    match id {
        "report-issue" => {
            let _ = app
                .opener()
                .open_url("https://github.com/stultus/scriptty/issues", None::<&str>);
        }
        "view-github" => {
            let _ = app
                .opener()
                .open_url("https://github.com/stultus/scriptty", None::<&str>);
        }
        "full-screen" => {
            if let Some(window) = app.get_webview_window("main") {
                let on = window.is_fullscreen().unwrap_or(false);
                let _ = window.set_fullscreen(!on);
            }
        }
        _ => {
            let _ = match id.split_once(':') {
                Some((name, value)) => app.emit(&format!("menu-{name}"), value),
                None => app.emit(&format!("menu-{id}"), ()),
            };
        }
    }
    // The system flips the tick by itself on a click. Put it back; the frontend
    // calls `update_menu` if the click really changed something.
    menu.refresh();
}
