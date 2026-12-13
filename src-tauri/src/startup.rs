use crate::{storage, HotkeyRegistrationError};
use anyhow::Context;
use std::sync::{Arc, Mutex};
use tauri::Manager;

pub(crate) fn build(
    builder: tauri::Builder<tauri::Wry>,
    context: tauri::Context,
) -> anyhow::Result<tauri::App> {
    let app = builder.build(context)?;
    // Tauri creates configured WebViews before calling the user setup hook.
    // Prepare every state read by the first renderer here, before App::run.
    let directory = app.path().app_data_dir()?;
    std::fs::create_dir_all(&directory)?;
    let database = directory.join("opentypeless.db");
    let config = storage::ConfigManager::new(app.handle().clone());
    tauri::async_runtime::block_on(config.load())
        .context("Failed to initialize startup settings")?;
    let history = storage::HistoryStore::new(database.clone())
        .context("Failed to initialize startup history")?;
    let dictionary = storage::DictionaryStore::new(database)
        .context("Failed to initialize startup dictionary")?;

    app.manage(config);
    app.manage(history);
    app.manage(dictionary);
    app.manage(HotkeyRegistrationError(Arc::new(Mutex::new(None))));
    Ok(app)
}
