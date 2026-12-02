// C:\Users\Admin\.gemini\antigravity\scratch\pinterest-ui-research\app\src-tauri\src\lib.rs
use axum::{
    extract::State as AxumState,
    routing::{get, post},
    Json, Router,
};
use chrono::Utc;
use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::collections::HashMap;
use std::fs;
use std::path::PathBuf;
use tauri::{AppHandle, Emitter, Manager, WebviewUrl, WebviewWindowBuilder};
use tower_http::cors::{Any, CorsLayer};
use uuid::Uuid;

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PinItem {
    pub id: String,
    pub title: String,
    #[serde(default)]
    pub description: String,
    pub image_url: String,
    pub source_url: String,
    #[serde(default)]
    pub author: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub board_name: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub dominant_color: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub width: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub height: Option<u32>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub category: Option<String>,
    #[serde(default)]
    pub tags: Vec<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub saved_at: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SelectedReference {
    #[serde(flatten)]
    pub pin: PinItem,
    pub selected_by: String,
    pub selected_at: String,
    #[serde(default)]
    pub note: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub ui_spec: Option<Value>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct ResearchEvent {
    pub id: String,
    pub timestamp: String,
    pub actor: String,
    pub action: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub query: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub category: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub result_count: Option<usize>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub pin_id: Option<String>,
    pub summary: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub results_preview: Option<Vec<PinItem>>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PinterestAuthState {
    pub connected: bool,
    pub mode: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub username: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub account_name: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub avatar_url: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub access_token: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub session_cookie: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub csrf_token: Option<String>,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub updated_at: Option<String>,
}

impl Default for PinterestAuthState {
    fn default() -> Self {
        Self {
            connected: false,
            mode: "none".to_string(),
            username: None,
            account_name: None,
            avatar_url: None,
            access_token: None,
            session_cookie: None,
            csrf_token: None,
            updated_at: None,
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SharedState {
    #[serde(default = "default_version")]
    pub version: u32,
    #[serde(default)]
    pub auth: PinterestAuthState,
    #[serde(default)]
    pub events: Vec<ResearchEvent>,
    #[serde(default)]
    pub selected_references: Vec<SelectedReference>,
    #[serde(default)]
    pub cached_pins: HashMap<String, PinItem>,
    #[serde(default)]
    pub pending_spec_requests: Vec<String>,
}

fn default_version() -> u32 {
    1
}

impl Default for SharedState {
    fn default() -> Self {
        Self {
            version: 1,
            auth: PinterestAuthState::default(),
            events: Vec::new(),
            selected_references: Vec::new(),
            cached_pins: HashMap::new(),
            pending_spec_requests: Vec::new(),
        }
    }
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct SearchResponse {
    pub pins: Vec<PinItem>,
    pub source: String,
    pub query: String,
    #[serde(skip_serializing_if = "Option::is_none")]
    pub next_bookmark: Option<String>,
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct PinterestBoard {
    pub id: String,
    pub name: String,
    pub description: String,
    pub pin_count: u64,
    pub privacy: String,
}

fn state_file_path() -> PathBuf {
    let base = dirs::home_dir().unwrap_or_else(|| PathBuf::from("."));
    base.join(".pinterest-ui-research").join("state.json")
}

fn load_state() -> SharedState {
    let path = state_file_path();
    if let Some(parent) = path.parent() {
        let _ = fs::create_dir_all(parent);
    }
    if !path.exists() {
        let state = SharedState::default();
        let _ = persist_state(&state);
        return state;
    }
    match fs::read_to_string(&path) {
        Ok(raw) => {
            let mut state = serde_json::from_str::<SharedState>(&raw).unwrap_or_default();
            let mut seen_ids = std::collections::HashSet::new();
            let mut seen_imgs = std::collections::HashSet::new();
            state.selected_references.retain(|r| {
                seen_ids.insert(r.pin.id.clone()) && seen_imgs.insert(r.pin.image_url.clone())
            });
            state
        }
        Err(_) => SharedState::default(),
    }
}

fn persist_state(state: &SharedState) -> Result<(), String> {
    let path = state_file_path();
    if let Some(parent) = path.parent() {
        fs::create_dir_all(parent).map_err(|e| e.to_string())?;
    }
    let tmp = path.with_extension("json.tmp");
    let json = serde_json::to_string_pretty(state).map_err(|e| e.to_string())?;
    fs::write(&tmp, json).map_err(|e| e.to_string())?;
    fs::rename(&tmp, &path).map_err(|e| e.to_string())?;
    Ok(())
}

fn emit_state(app: &AppHandle, state: &SharedState) {
    let _ = app.emit("mcp-state-updated", state);
}

fn upgrade_pin_image(url: &str) -> String {
    if url.contains("i.pinimg.com/236x/") {
        url.replace("i.pinimg.com/236x/", "i.pinimg.com/736x/")
    } else if url.contains("i.pinimg.com/474x/") {
        url.replace("i.pinimg.com/474x/", "i.pinimg.com/736x/")
    } else {
        url.to_string()
    }
}

fn pick_best_image(images: &Value) -> (String, Option<u32>, Option<u32>) {
    let preferred = ["orig", "originals", "1200x", "736x", "600x", "564x", "474x", "400x300", "236x"];
    if let Some(map) = images.as_object() {
        for key in preferred {
            if let Some(entry) = map.get(key) {
                if let Some(url) = entry.get("url").and_then(|v| v.as_str()) {
                    let w = entry.get("width").and_then(|v| v.as_u64()).map(|v| v as u32);
                    let h = entry.get("height").and_then(|v| v.as_u64()).map(|v| v as u32);
                    return (upgrade_pin_image(url), w, h);
                }
            }
        }
        for entry in map.values() {
            if let Some(url) = entry.get("url").and_then(|v| v.as_str()) {
                let w = entry.get("width").and_then(|v| v.as_u64()).map(|v| v as u32);
                let h = entry.get("height").and_then(|v| v.as_u64()).map(|v| v as u32);
                return (upgrade_pin_image(url), w, h);
            }
        }
    }
    (String::new(), None, None)
}

fn extract_tags(query: &str, title: &str) -> Vec<String> {
    let combined = format!("{} {}", query, title).to_lowercase();
    let known = [
        "dashboard",
        "mobile",
        "dark ui",
        "light ui",
        "design system",
        "typography",
        "saas",
        "fintech",
        "landing",
        "sidebar",
        "analytics",
        "minimal",
    ];
    let mut tags: Vec<String> = known
        .iter()
        .filter(|t| combined.contains(**t))
        .map(|t| t.to_string())
        .take(4)
        .collect();
    if tags.is_empty() {
        tags = query
            .split_whitespace()
            .filter(|w| w.len() > 2)
            .take(3)
            .map(|w| w.to_lowercase())
            .collect();
    }
    tags
}

async fn run_pinterest_search(
    query: &str,
    category: &str,
    limit: usize,
    access_token: Option<&str>,
    bookmark: Option<&str>,
    exclude_ids: &[String],
) -> Result<(Vec<PinItem>, String, Option<String>), String> {
    let full_query = if !category.is_empty() && category != "all" {
        format!("{} {} ui design", query, category)
    } else if query.to_lowercase().contains("ui") || query.to_lowercase().contains("interface") {
        query.to_string()
    } else {
        format!("{} ui design", query)
    };

    let client = reqwest::Client::builder()
        .user_agent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")
        .build()
        .map_err(|e| e.to_string())?;

    if let Some(token) = access_token {
        if !token.is_empty() {
            let api_url = format!(
                "https://api.pinterest.com/v5/search/pins?query={}&page_size={}",
                urlencoding::encode(&full_query),
                limit.min(50)
            );
            if let Ok(resp) = client
                .get(&api_url)
                .header("Authorization", format!("Bearer {}", token))
                .header("Accept", "application/json")
                .send()
                .await
            {
                if resp.status().is_success() {
                    if let Ok(json) = resp.json::<Value>().await {
                        if let Some(items) = json.get("items").and_then(|v| v.as_array()) {
                            let mut pins = Vec::new();
                            for item in items {
                                let id = item
                                    .get("id")
                                    .and_then(|v| v.as_str())
                                    .unwrap_or_default()
                                    .to_string();
                                if id.is_empty() {
                                    continue;
                                }
                                let images = item
                                    .get("media")
                                    .and_then(|m| m.get("images"))
                                    .unwrap_or(&Value::Null);
                                let (image_url, width, height) = pick_best_image(images);
                                if image_url.is_empty() {
                                    continue;
                                }
                                let title = item
                                    .get("title")
                                    .and_then(|v| v.as_str())
                                    .filter(|s| !s.trim().is_empty())
                                    .or_else(|| item.get("description").and_then(|v| v.as_str()))
                                    .unwrap_or("UI reference")
                                    .chars()
                                    .take(72)
                                    .collect::<String>();
                                let description = item
                                    .get("description")
                                    .and_then(|v| v.as_str())
                                    .unwrap_or_default()
                                    .to_string();
                                let source_url = item
                                    .get("link")
                                    .and_then(|v| v.as_str())
                                    .filter(|s| !s.is_empty())
                                    .map(|s| s.to_string())
                                    .unwrap_or_else(|| format!("https://www.pinterest.com/pin/{}/", id));
                                let dominant_color = item
                                    .get("dominant_color")
                                    .and_then(|v| v.as_str())
                                    .map(|s| s.to_string());

                                pins.push(PinItem {
                                    id,
                                    tags: extract_tags(query, &title),
                                    title,
                                    description,
                                    image_url,
                                    source_url,
                                    author: "Pinterest".to_string(),
                                    board_name: None,
                                    dominant_color,
                                    width,
                                    height,
                                    category: Some(category.to_string()),
                                    saved_at: None,
                                });
                            }
                            if !pins.is_empty() {
                                let next_bm = json
                                    .get("bookmark")
                                    .and_then(|v| v.as_str())
                                    .map(|s| s.to_string());
                                return Ok((pins, "Pinterest API v5".to_string(), next_bm));
                            }
                        }
                    }
                }
            }
        }
    }

    // Public / Webview-session Pinterest search resource with CSRF cookie bootstrap
    let saved_auth = load_state().auth;
    let mut cookie_header = saved_auth.session_cookie.unwrap_or_default();
    let mut csrf_token = saved_auth.csrf_token.unwrap_or_default();

    let source_path = format!("/search/pins/?q={}", urlencoding::encode(&full_query));

    if cookie_header.is_empty() || csrf_token.is_empty() {
        let boot_url = format!("https://www.pinterest.com{}", source_path);
        if let Ok(boot_resp) = client
            .get(&boot_url)
            .header("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8")
            .header("Accept-Language", "en-US,en;q=0.9")
            .send()
            .await
        {
            let mut pairs = Vec::new();
            for val in boot_resp.headers().get_all(reqwest::header::SET_COOKIE) {
                if let Ok(raw) = val.to_str() {
                    if let Some(first) = raw.split(';').next() {
                        let trimmed = first.trim();
                        if !trimmed.is_empty() {
                            pairs.push(trimmed.to_string());
                            if let Some(tok) = trimmed.strip_prefix("csrftoken=") {
                                csrf_token = tok.to_string();
                            }
                        }
                    }
                }
            }
            if !pairs.is_empty() {
                cookie_header = pairs.join("; ");
            }
        }
    }

    let mut options = serde_json::json!({
        "query": full_query,
        "scope": "pins",
        "page_size": limit.min(25)
    });
    if let Some(bm) = bookmark {
        if !bm.trim().is_empty() && bm != "-end-" {
            options["bookmarks"] = serde_json::json!([bm]);
        }
    }
    let data_json = serde_json::json!({
        "options": options,
        "context": {}
    })
    .to_string();

    let url = format!(
        "https://www.pinterest.com/resource/BaseSearchResource/get/?source_url={}&data={}",
        urlencoding::encode(&source_path),
        urlencoding::encode(&data_json)
    );

    let mut req = client
        .get(&url)
        .header("Accept", "application/json, text/javascript, */*; q=0.01")
        .header("X-Requested-With", "XMLHttpRequest")
        .header("X-Pinterest-AppState", "active")
        .header("X-Pinterest-PWS-Handler", "www/search/[scope].js")
        .header("Referer", "https://www.pinterest.com/");

    if !csrf_token.is_empty() {
        req = req.header("X-CSRFToken", &csrf_token);
    }
    if !cookie_header.is_empty() {
        req = req.header("Cookie", &cookie_header);
    }

    let resp = req
        .send()
        .await
        .map_err(|e| format!("Network error querying Pinterest: {}", e))?;

    if !resp.status().is_success() {
        return Err(format!("Pinterest returned HTTP {}", resp.status()));
    }

    let json = resp
        .json::<Value>()
        .await
        .map_err(|e| format!("Invalid JSON from Pinterest: {}", e))?;

    let results = json
        .pointer("/resource_response/data/results")
        .and_then(|v| v.as_array())
        .cloned()
        .unwrap_or_default();

    let next_bookmark = json
        .pointer("/resource_response/bookmark")
        .and_then(|v| v.as_str())
        .filter(|s| !s.is_empty() && *s != "-end-")
        .map(|s| s.to_string());

    let mut pins = Vec::new();
    let mut seen_ids: std::collections::HashSet<String> = exclude_ids.iter().cloned().collect();
    let mut seen_imgs = std::collections::HashSet::new();
    for row in results {
        let id = row
            .get("id")
            .and_then(|v| v.as_str())
            .unwrap_or_default()
            .to_string();
        if id.is_empty() || !seen_ids.insert(id.clone()) {
            continue;
        }
        let images = row.get("images").unwrap_or(&Value::Null);
        let (image_url, width, height) = pick_best_image(images);
        if image_url.is_empty() || !seen_imgs.insert(image_url.clone()) {
            continue;
        }
        let author = row
            .pointer("/pinner/full_name")
            .and_then(|v| v.as_str())
            .or_else(|| row.pointer("/pinner/username").and_then(|v| v.as_str()))
            .unwrap_or("Pinterest creator")
            .to_string();
        let raw_title = row
            .get("grid_title")
            .and_then(|v| v.as_str())
            .filter(|s| !s.trim().is_empty())
            .or_else(|| {
                row.get("title")
                    .and_then(|v| v.as_str())
                    .filter(|s| !s.trim().is_empty())
            })
            .or_else(|| {
                row.get("description")
                    .and_then(|v| v.as_str())
                    .filter(|s| !s.trim().is_empty())
            })
            .map(|s| s.trim().chars().take(72).collect::<String>())
            .unwrap_or_else(|| format!("UI reference — {}", author));
        let title = raw_title;

        let description = row
            .get("description")
            .and_then(|v| v.as_str())
            .unwrap_or_default()
            .trim()
            .to_string();
        let board_name = row
            .pointer("/board/name")
            .and_then(|v| v.as_str())
            .map(|s| s.to_string());
        let dominant_color = row
            .get("dominant_color")
            .and_then(|v| v.as_str())
            .map(|s| s.to_string());
        let source_url = row
            .get("link")
            .and_then(|v| v.as_str())
            .filter(|s| !s.is_empty())
            .map(|s| s.to_string())
            .unwrap_or_else(|| format!("https://www.pinterest.com/pin/{}/", id));

        pins.push(PinItem {
            id,
            tags: extract_tags(query, &title),
            title,
            description,
            image_url,
            source_url,
            author,
            board_name,
            dominant_color,
            width,
            height,
            category: Some(category.to_string()),
            saved_at: None,
        });

        if pins.len() >= limit {
            break;
        }
    }

    Ok((pins, "Pinterest public".to_string(), next_bookmark))
}

// --- Tauri Commands ---

#[tauri::command]
fn get_state() -> SharedState {
    load_state()
}

#[tauri::command]
fn clear_research_history(app: AppHandle) -> Result<SharedState, String> {
    let mut state = load_state();
    state.events.clear();
    state.cached_pins.clear();
    persist_state(&state)?;
    emit_state(&app, &state);
    Ok(state)
}

#[tauri::command]
async fn search_pinterest(
    app: AppHandle,
    query: String,
    category: String,
    limit: Option<usize>,
    bookmark: Option<String>,
    exclude_ids: Option<Vec<String>>,
) -> Result<SearchResponse, String> {
    let mut state = load_state();
    let token = state.auth.access_token.clone();
    let target_limit = limit.unwrap_or(20).clamp(6, 60);
    let mut excluded = exclude_ids.unwrap_or_default();
    let mut current_bm = bookmark;
    let mut pins: Vec<PinItem> = Vec::new();
    let mut source = "Pinterest public".to_string();
    let max_pages = if target_limit > 40 { 3 } else if target_limit > 22 { 2 } else { 1 };

    for _ in 0..max_pages {
        let remaining = target_limit.saturating_sub(pins.len());
        if remaining == 0 {
            break;
        }
        let (batch, batch_source, next_bm) = run_pinterest_search(
            &query,
            &category,
            remaining.min(25),
            token.as_deref(),
            current_bm.as_deref(),
            &excluded,
        )
        .await?;
        source = batch_source;
        for p in &batch {
            excluded.push(p.id.clone());
        }
        pins.extend(batch);
        current_bm = next_bm;
        if current_bm.is_none() {
            break;
        }
    }
    let next_bookmark = current_bm;

    for pin in &pins {
        state.cached_pins.insert(pin.id.clone(), pin.clone());
    }
    let event = ResearchEvent {
        id: Uuid::new_v4().to_string(),
        timestamp: Utc::now().to_rfc3339(),
        actor: "user".to_string(),
        action: "search".to_string(),
        query: Some(query.clone()),
        category: Some(category),
        result_count: Some(pins.len()),
        pin_id: None,
        summary: format!("Searched \"{}\" ({} pins via {})", query, pins.len(), source),
        results_preview: Some(pins.iter().take(6).cloned().collect()),
    };
    state.events.insert(0, event);
    state.events.truncate(120);
    persist_state(&state)?;
    emit_state(&app, &state);

    Ok(SearchResponse {
        pins,
        source,
        query,
        next_bookmark,
    })
}

#[tauri::command]
async fn simulate_ai_search(app: AppHandle, query: String) -> Result<SharedState, String> {
    let mut state = load_state();
    let token = state.auth.access_token.clone();
    let pool = [
        "minimal dark analytics dashboard ui",
        "linear style sidebar desktop app ui",
        "editorial fintech mobile card design",
        "clean saas settings page typography",
        "macos knowledgebase workspace dark ui",
        "modern ai chat interface dark mode",
        "minimalist calendar scheduling app ui",
        "developer tools terminal dashboard ui",
        "crypto portfolio dark mode interface",
        "minimal music player desktop ui",
        "project management kanban dark ui",
        "bento grid saas dashboard design",
        "stripe style billing table ui",
        "minimalist notes app sidebar ui",
        "clean ecommerce checkout mobile ui",
        "design system component library dark",
        "minimal weather app typography ui",
        "crm pipeline table dark dashboard",
        "cloud infrastructure monitoring ui",
        "file manager desktop app dark ui",
    ];

    let seed = (Utc::now().timestamp_millis() as usize + state.events.len()) % pool.len();
    let chosen_query = if query.trim().is_empty() {
        pool[seed].to_string()
    } else {
        query.clone()
    };

    let already_cached: Vec<String> = state.cached_pins.keys().cloned().collect();
    let (mut pins, mut source, _) = run_pinterest_search(
        &chosen_query,
        "all",
        12,
        token.as_deref(),
        None,
        &already_cached,
    )
    .await?;

    // If all pins from this query were already cached, pick a fresh random query without exclusion
    let mut final_query = chosen_query;
    if pins.is_empty() {
        let fallback_query = pool[(seed + 7) % pool.len()].to_string();
        if let Ok((retry_pins, retry_src, _)) =
            run_pinterest_search(&fallback_query, "all", 12, token.as_deref(), None, &[]).await
        {
            pins = retry_pins;
            source = retry_src;
            final_query = fallback_query;
        }
    }

    for pin in &pins {
        state.cached_pins.insert(pin.id.clone(), pin.clone());
    }
    let event = ResearchEvent {
        id: Uuid::new_v4().to_string(),
        timestamp: Utc::now().to_rfc3339(),
        actor: "ai".to_string(),
        action: "search".to_string(),
        query: Some(final_query.clone()),
        category: Some("all".to_string()),
        result_count: Some(pins.len()),
        pin_id: None,
        summary: format!("Searched \"{}\" ({} pins via {})", final_query, pins.len(), source),
        results_preview: Some(pins.iter().take(6).cloned().collect()),
    };
    state.events.insert(0, event);
    state.events.truncate(120);
    persist_state(&state)?;
    emit_state(&app, &state);
    Ok(state)
}

#[tauri::command]
fn toggle_select_reference(
    app: AppHandle,
    pin: PinItem,
    note: String,
    tags: Vec<String>,
) -> Result<SharedState, String> {
    let mut state = load_state();
    let mut updated_pin = pin.clone();
    updated_pin.image_url = upgrade_pin_image(&updated_pin.image_url);
    if updated_pin.title.trim().is_empty() {
        updated_pin.title = format!("UI reference — {}", updated_pin.author);
    }
    if !tags.is_empty() {
        updated_pin.tags = tags;
    }
    state
        .cached_pins
        .insert(updated_pin.id.clone(), updated_pin.clone());

    // Preserve any existing AI ui_spec when toggling/updating
    let existing_spec = state
        .selected_references
        .iter()
        .find(|r| r.pin.id == updated_pin.id || r.pin.image_url == updated_pin.image_url)
        .and_then(|r| r.ui_spec.clone());

    // Deduplicate strictly by BOTH pin.id and pin.image_url so duplicates can never accumulate
    state
        .selected_references
        .retain(|r| r.pin.id != updated_pin.id && r.pin.image_url != updated_pin.image_url);

    state.selected_references.insert(
        0,
        SelectedReference {
            pin: updated_pin.clone(),
            selected_by: "user".to_string(),
            selected_at: Utc::now().to_rfc3339(),
            note,
            ui_spec: existing_spec,
        },
    );

    // Replace any prior select_reference event for this same pin instead of stacking duplicates
    state
        .events
        .retain(|e| !(e.action == "select_reference" && e.pin_id.as_deref() == Some(&updated_pin.id)));

    state.events.insert(
        0,
        ResearchEvent {
            id: Uuid::new_v4().to_string(),
            timestamp: Utc::now().to_rfc3339(),
            actor: "user".to_string(),
            action: "select_reference".to_string(),
            query: None,
            category: None,
            result_count: None,
            pin_id: Some(updated_pin.id.clone()),
            summary: format!("Selected reference \"{}\"", updated_pin.title),
            results_preview: Some(vec![updated_pin]),
        },
    );
    state.events.truncate(120);
    persist_state(&state)?;
    emit_state(&app, &state);
    Ok(state)
}

#[tauri::command]
fn update_reference_note(
    app: AppHandle,
    pin_id: String,
    note: String,
    tags: Vec<String>,
) -> Result<SharedState, String> {
    let mut state = load_state();
    if let Some(existing) = state
        .selected_references
        .iter_mut()
        .find(|r| r.pin.id == pin_id)
    {
        existing.note = note;
        existing.pin.tags = tags;
    }
    persist_state(&state)?;
    emit_state(&app, &state);
    Ok(state)
}

#[tauri::command]
fn remove_reference(app: AppHandle, pin_id: String) -> Result<SharedState, String> {
    let mut state = load_state();
    state.selected_references.retain(|r| r.pin.id != pin_id);
    state.pending_spec_requests.retain(|id| id != &pin_id);
    persist_state(&state)?;
    emit_state(&app, &state);
    Ok(state)
}

#[tauri::command]
fn request_ai_ui_spec(app: AppHandle, pin_id: String) -> Result<SharedState, String> {
    let mut state = load_state();
    if !state.pending_spec_requests.contains(&pin_id) {
        state.pending_spec_requests.insert(0, pin_id.clone());
    }
    let title = state
        .selected_references
        .iter()
        .find(|r| r.pin.id == pin_id)
        .map(|r| r.pin.title.clone())
        .unwrap_or_else(|| pin_id.clone());

    state.events.insert(
        0,
        ResearchEvent {
            id: Uuid::new_v4().to_string(),
            timestamp: Utc::now().to_rfc3339(),
            actor: "user".to_string(),
            action: "inspect_pin".to_string(),
            query: None,
            category: None,
            result_count: None,
            pin_id: Some(pin_id),
            summary: format!("Requested AI JSON UI spec for \"{}\"", title),
            results_preview: None,
        },
    );
    state.events.truncate(120);
    persist_state(&state)?;
    emit_state(&app, &state);
    Ok(state)
}

fn extract_json_string_field(haystack: &str, key: &str) -> Option<String> {
    let needle = format!("\"{}\":\"", key);
    let start = haystack.find(&needle)? + needle.len();
    let rest = &haystack[start..];
    let end = rest.find('"')?;
    let val = &rest[..end];
    if val.is_empty() || val.len() > 120 {
        None
    } else {
        Some(val.to_string())
    }
}

async fn fetch_pinterest_webview_profile(
    cookie_header: &str,
    csrf_token: &str,
) -> Option<(String, String, Option<String>)> {
    let client = reqwest::Client::builder()
        .user_agent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")
        .build()
        .ok()?;

    // 1. Try UserSettingsResource API
    let url = "https://www.pinterest.com/resource/UserSettingsResource/get/?source_url=%2Fsettings%2F&data=%7B%22options%22%3A%7B%7D%2C%22context%22%3A%7B%7D%7D";
    if let Ok(resp) = client
        .get(url)
        .header("Accept", "application/json, text/javascript, */*; q=0.01")
        .header("X-Requested-With", "XMLHttpRequest")
        .header("X-Pinterest-AppState", "active")
        .header("X-Pinterest-PWS-Handler", "www/settings.js")
        .header("X-CSRFToken", csrf_token)
        .header("Referer", "https://www.pinterest.com/settings/")
        .header("Cookie", cookie_header)
        .send()
        .await
    {
        if resp.status().is_success() {
            if let Ok(json) = resp.json::<Value>().await {
                if let Some(data) = json.pointer("/resource_response/data") {
                    if let Some(username) = data
                        .get("username")
                        .and_then(|v| v.as_str())
                        .filter(|s| !s.is_empty() && *s != "pinterest_user")
                    {
                        let full_name = data
                            .get("full_name")
                            .and_then(|v| v.as_str())
                            .filter(|s| !s.is_empty())
                            .map(|s| s.to_string())
                            .unwrap_or_else(|| format!("@{}", username));
                        let avatar = data
                            .get("image_medium_url")
                            .and_then(|v| v.as_str())
                            .map(|s| s.to_string());
                        return Some((username.to_string(), full_name, avatar));
                    }
                }
            }
        }
    }

    // 2. Fallback: fetch /settings/ HTML with the live session cookie and extract username from SSR JSON
    if let Ok(html_resp) = client
        .get("https://www.pinterest.com/settings/")
        .header("Accept", "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8")
        .header("Cookie", cookie_header)
        .send()
        .await
    {
        if html_resp.status().is_success() {
            if let Ok(html) = html_resp.text().await {
                if let Some(username) = extract_json_string_field(&html, "username")
                    .filter(|u| u != "pinterest_user" && !u.contains('\\'))
                {
                    let full_name = extract_json_string_field(&html, "full_name")
                        .unwrap_or_else(|| format!("@{}", username));
                    let avatar = extract_json_string_field(&html, "image_medium_url")
                        .map(|s| s.replace("\\u002F", "/").replace("\\/", "/"));
                    return Some((username, full_name, avatar));
                }
            }
        }
    }

    None
}

#[tauri::command]
async fn open_pinterest_login_window(app: AppHandle) -> Result<(), String> {
    if let Some(existing) = app.get_webview_window("pinterest-login") {
        let _ = existing.destroy();
        tokio::time::sleep(std::time::Duration::from_millis(120)).await;
    }

    let url = "https://www.pinterest.com/login/"
        .parse()
        .map_err(|e: url::ParseError| e.to_string())?;

    let app_for_hook = app.clone();
    let captured = std::sync::Arc::new(std::sync::atomic::AtomicBool::new(false));
    let saw_login_page = std::sync::Arc::new(std::sync::atomic::AtomicBool::new(false));

    // Always use an incognito WebView2 context so the user can sign into any account cleanly
    WebviewWindowBuilder::new(&app, "pinterest-login", WebviewUrl::External(url))
        .title("Sign in to Pinterest")
        .inner_size(980.0, 740.0)
        .center()
        .decorations(true)
        .closable(true)
        .resizable(true)
        .focused(true)
        .incognito(true)
        .user_agent("Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36")
        .on_page_load(move |window, payload| {
            if matches!(payload.event(), tauri::webview::PageLoadEvent::Finished) {
                let current_url = payload.url().as_str().to_string();
                if current_url.contains("pinterest.com/login") || current_url.contains("accounts.google.com") {
                    saw_login_page.store(true, std::sync::atomic::Ordering::SeqCst);
                    return;
                }
                if current_url.contains("pinterest.com")
                    && !current_url.contains("/login")
                    && saw_login_page.load(std::sync::atomic::Ordering::SeqCst)
                    && !captured.load(std::sync::atomic::Ordering::SeqCst)
                {
                    let app_handle = app_for_hook.clone();
                    let win_clone = window.clone();
                    let captured_clone = captured.clone();

                    // Run cookie reading strictly off the WebView2 UI thread to avoid deadlocks
                    tauri::async_runtime::spawn(async move {
                        tokio::time::sleep(std::time::Duration::from_millis(550)).await;
                        if captured_clone.load(std::sync::atomic::Ordering::SeqCst) {
                            return;
                        }
                        let Ok(base_url) = "https://www.pinterest.com/".parse::<url::Url>() else {
                            return;
                        };
                        let Ok(cookies) = win_clone.cookies_for_url(base_url) else {
                            return;
                        };

                        let mut is_authed = false;
                        let mut csrf = String::new();
                        let mut cookie_parts = Vec::new();
                        for c in cookies {
                            let name = c.name().to_string();
                            let value = c.value().to_string();
                            if name == "_auth" && value == "1" {
                                is_authed = true;
                            }
                            if name == "csrftoken" {
                                csrf = value.clone();
                            }
                            cookie_parts.push(format!("{}={}", name, value));
                        }

                        if is_authed && !cookie_parts.is_empty() {
                            let cookie_header = cookie_parts.join("; ");
                            // Only complete & close if Pinterest actually returns a real authenticated user profile
                            if let Some((username, account_name, avatar_url)) =
                                fetch_pinterest_webview_profile(&cookie_header, &csrf).await
                            {
                                if !captured_clone.swap(true, std::sync::atomic::Ordering::SeqCst) {
                                    let mut state = load_state();
                                    state.auth = PinterestAuthState {
                                        connected: true,
                                        mode: "webview_session".to_string(),
                                        username: Some(username),
                                        account_name: Some(account_name),
                                        avatar_url,
                                        access_token: state.auth.access_token,
                                        session_cookie: Some(cookie_header),
                                        csrf_token: if csrf.is_empty() { None } else { Some(csrf) },
                                        updated_at: Some(Utc::now().to_rfc3339()),
                                    };
                                    let _ = persist_state(&state);
                                    emit_state(&app_handle, &state);
                                    let _ = win_clone.destroy();
                                }
                            }
                        }
                    });
                }
            }
        })
        .build()
        .map_err(|e| e.to_string())?;

    Ok(())
}

#[tauri::command]
async fn sync_pinterest_profile(app: AppHandle) -> Result<SharedState, String> {
    let mut state = load_state();
    let cookie = state
        .auth
        .session_cookie
        .clone()
        .ok_or_else(|| "No active Pinterest webview session found".to_string())?;
    let csrf = state.auth.csrf_token.clone().unwrap_or_default();

    let (username, account_name, avatar_url) =
        fetch_pinterest_webview_profile(&cookie, &csrf)
            .await
            .ok_or_else(|| "Could not fetch profile from current session. Please sign in again.".to_string())?;

    state.auth.username = Some(username);
    state.auth.account_name = Some(account_name);
    state.auth.avatar_url = avatar_url;
    state.auth.updated_at = Some(Utc::now().to_rfc3339());
    persist_state(&state)?;
    emit_state(&app, &state);
    Ok(state)
}

#[tauri::command]
fn focus_ai_client(client_id: String) -> Result<(), String> {
    match client_id.as_str() {
        "claude_web" => open_external_url("https://claude.ai/new".to_string()),
        "chatgpt" => open_external_url("https://chatgpt.com/".to_string()),
        _ => {
            #[cfg(target_os = "windows")]
            {
                use std::os::windows::process::CommandExt;
                const CREATE_NO_WINDOW: u32 = 0x08000000;
                let window_hint = match client_id.as_str() {
                    "antigravity" => "Antigravity",
                    "cursor" => "Cursor",
                    "claude_desktop" => "Claude",
                    "windsurf" => "Windsurf",
                    _ => "Antigravity",
                };
                let script = format!(
                    "$ws = New-Object -ComObject WScript.Shell; $p = Get-Process | Where-Object {{ $_.MainWindowTitle -like '*{}*' }} | Select-Object -First 1; if ($p) {{ $ws.AppActivate($p.Id) }}",
                    window_hint
                );
                let _ = std::process::Command::new("powershell")
                    .args(["-NoProfile", "-WindowStyle", "Hidden", "-Command", &script])
                    .creation_flags(CREATE_NO_WINDOW)
                    .spawn();
            }
            Ok(())
        }
    }
}

#[tauri::command]
fn open_external_url(url: String) -> Result<(), String> {
    if !url.starts_with("https://") && !url.starts_with("http://") {
        return Err("Only http/https URLs are allowed".to_string());
    }
    #[cfg(target_os = "windows")]
    {
        use std::os::windows::process::CommandExt;
        const CREATE_NO_WINDOW: u32 = 0x08000000;
        std::process::Command::new("cmd")
            .args(["/C", "start", "", &url])
            .creation_flags(CREATE_NO_WINDOW)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    #[cfg(not(target_os = "windows"))]
    {
        std::process::Command::new("xdg-open")
            .arg(&url)
            .spawn()
            .map_err(|e| e.to_string())?;
    }
    Ok(())
}

#[tauri::command]
fn save_webview_login(app: AppHandle, username: String) -> Result<SharedState, String> {
    let mut state = load_state();
    let clean = username.trim().trim_start_matches('@').to_string();
    state.auth = PinterestAuthState {
        connected: true,
        mode: "webview_session".to_string(),
        username: Some(clean.clone()),
        account_name: Some(format!("@{}", clean)),
        avatar_url: state.auth.avatar_url,
        access_token: state.auth.access_token,
        session_cookie: state.auth.session_cookie,
        csrf_token: state.auth.csrf_token,
        updated_at: Some(Utc::now().to_rfc3339()),
    };
    persist_state(&state)?;
    emit_state(&app, &state);
    Ok(state)
}

#[tauri::command]
async fn connect_pinterest_token(
    app: AppHandle,
    access_token: String,
) -> Result<SharedState, String> {
    let client = reqwest::Client::new();
    let resp = client
        .get("https://api.pinterest.com/v5/user_account")
        .header("Authorization", format!("Bearer {}", access_token))
        .header("Accept", "application/json")
        .send()
        .await
        .map_err(|e| format!("Failed to reach Pinterest API v5: {}", e))?;

    if !resp.status().is_success() {
        return Err(format!(
            "Pinterest API v5 rejected the token (HTTP {}). Check token scopes (user_accounts:read, pins:read, boards:read).",
            resp.status()
        ));
    }

    let profile = resp
        .json::<Value>()
        .await
        .map_err(|e| format!("Failed to parse Pinterest profile: {}", e))?;

    let username = profile
        .get("username")
        .and_then(|v| v.as_str())
        .unwrap_or("pinterest_user")
        .to_string();
    let account_name = profile
        .get("business_name")
        .and_then(|v| v.as_str())
        .filter(|s| !s.is_empty())
        .map(|s| s.to_string())
        .unwrap_or_else(|| format!("@{}", username));
    let avatar_url = profile
        .get("profile_image")
        .and_then(|v| v.as_str())
        .map(|s| s.to_string());

    let mut state = load_state();
    state.auth = PinterestAuthState {
        connected: true,
        mode: "oauth_token".to_string(),
        username: Some(username),
        account_name: Some(account_name),
        avatar_url,
        access_token: Some(access_token),
        session_cookie: state.auth.session_cookie,
        csrf_token: state.auth.csrf_token,
        updated_at: Some(Utc::now().to_rfc3339()),
    };
    persist_state(&state)?;
    emit_state(&app, &state);
    Ok(state)
}

#[tauri::command]
async fn fetch_pinterest_boards() -> Result<Vec<PinterestBoard>, String> {
    let state = load_state();
    let token = match state.auth.access_token {
        Some(t) if !t.is_empty() => t,
        _ => return Ok(Vec::new()),
    };

    let client = reqwest::Client::new();
    let resp = client
        .get("https://api.pinterest.com/v5/boards?page_size=25")
        .header("Authorization", format!("Bearer {}", token))
        .header("Accept", "application/json")
        .send()
        .await
        .map_err(|e| e.to_string())?;

    if !resp.status().is_success() {
        return Err(format!("Pinterest boards request failed ({})", resp.status()));
    }

    let json = resp.json::<Value>().await.map_err(|e| e.to_string())?;
    let items = json
        .get("items")
        .and_then(|v| v.as_array())
        .cloned()
        .unwrap_or_default();

    let boards = items
        .into_iter()
        .map(|b| PinterestBoard {
            id: b.get("id").and_then(|v| v.as_str()).unwrap_or_default().to_string(),
            name: b.get("name").and_then(|v| v.as_str()).unwrap_or("Board").to_string(),
            description: b
                .get("description")
                .and_then(|v| v.as_str())
                .unwrap_or_default()
                .to_string(),
            pin_count: b.get("pin_count").and_then(|v| v.as_u64()).unwrap_or(0),
            privacy: b
                .get("privacy")
                .and_then(|v| v.as_str())
                .unwrap_or("PUBLIC")
                .to_string(),
        })
        .collect();

    Ok(boards)
}

#[tauri::command]
fn disconnect_pinterest(app: AppHandle) -> Result<SharedState, String> {
    let mut state = load_state();
    state.auth = PinterestAuthState::default();
    persist_state(&state)?;
    emit_state(&app, &state);
    Ok(state)
}

#[derive(Debug, Clone, Serialize, Deserialize)]
#[serde(rename_all = "camelCase")]
pub struct UpdateInfo {
    pub current_version: String,
    pub latest_version: String,
    pub has_update: bool,
    pub release_url: String,
    pub installer_url: Option<String>,
    pub release_notes: String,
}

fn parse_semver(tag: &str) -> (u32, u32, u32) {
    let clean = tag.trim().trim_start_matches('v');
    let mut parts = clean.split('.').map(|p| p.parse::<u32>().unwrap_or(0));
    (
        parts.next().unwrap_or(0),
        parts.next().unwrap_or(0),
        parts.next().unwrap_or(0),
    )
}

#[tauri::command]
async fn check_github_update() -> Result<UpdateInfo, String> {
    let current_version = env!("CARGO_PKG_VERSION").to_string();
    let client = reqwest::Client::builder()
        .user_agent("PinScope-UI-Updater/1.0")
        .build()
        .map_err(|e| e.to_string())?;

    let resp = client
        .get("https://api.github.com/repos/RD7Void/pinterest-ui-research/releases/latest")
        .header("Accept", "application/vnd.github+json")
        .send()
        .await
        .map_err(|e| format!("Failed to reach GitHub Releases: {}", e))?;

    if !resp.status().is_success() {
        return Err(format!("GitHub API returned HTTP {}", resp.status()));
    }

    let json = resp
        .json::<Value>()
        .await
        .map_err(|e| format!("Invalid GitHub response: {}", e))?;

    let tag = json
        .get("tag_name")
        .and_then(|v| v.as_str())
        .unwrap_or(&current_version)
        .to_string();
    let latest_version = tag.trim_start_matches('v').to_string();
    let release_url = json
        .get("html_url")
        .and_then(|v| v.as_str())
        .unwrap_or("https://github.com/RD7Void/pinterest-ui-research/releases")
        .to_string();
    let release_notes = json
        .get("body")
        .and_then(|v| v.as_str())
        .unwrap_or("")
        .to_string();

    let installer_url = json
        .get("assets")
        .and_then(|v| v.as_array())
        .and_then(|assets| {
            assets.iter().find_map(|asset| {
                let name = asset.get("name").and_then(|n| n.as_str()).unwrap_or("");
                if name.ends_with("-setup.exe") || name.ends_with(".exe") {
                    asset
                        .get("browser_download_url")
                        .and_then(|u| u.as_str())
                        .map(|s| s.to_string())
                } else {
                    None
                }
            })
        });

    let has_update = parse_semver(&latest_version) > parse_semver(&current_version);

    Ok(UpdateInfo {
        current_version,
        latest_version,
        has_update,
        release_url,
        installer_url,
        release_notes,
    })
}

#[tauri::command]
async fn download_and_install_update(
    app: AppHandle,
    installer_url: String,
) -> Result<String, String> {
    let client = reqwest::Client::builder()
        .user_agent("PinScope-UI-Updater/1.0")
        .build()
        .map_err(|e| e.to_string())?;

    let resp = client
        .get(&installer_url)
        .send()
        .await
        .map_err(|e| format!("Download failed: {}", e))?;

    if !resp.status().is_success() {
        return Err(format!("Installer download returned HTTP {}", resp.status()));
    }

    let bytes = resp.bytes().await.map_err(|e| e.to_string())?;
    let target = std::env::temp_dir().join("PinScope-UI-Update-Setup.exe");
    fs::write(&target, &bytes).map_err(|e| e.to_string())?;

    std::process::Command::new(&target)
        .spawn()
        .map_err(|e| format!("Failed to launch updater: {}", e))?;

    app.exit(0);
    Ok(target.to_string_lossy().to_string())
}

// --- Embedded Local Bridge Server (127.0.0.1:47821) ---

async fn bridge_health() -> Json<Value> {
    Json(serde_json::json!({ "ok": true, "service": "pinterest-ui-research-panel" }))
}

async fn bridge_get_state() -> Json<SharedState> {
    Json(load_state())
}

async fn bridge_post_event(
    AxumState(app): AxumState<AppHandle>,
    Json(_payload): Json<Value>,
) -> Json<Value> {
    let state = load_state();
    emit_state(&app, &state);
    Json(serde_json::json!({ "ok": true }))
}

async fn start_bridge_server(app: AppHandle) {
    let cors = CorsLayer::new()
        .allow_origin(Any)
        .allow_methods(Any)
        .allow_headers(Any);

    let router = Router::new()
        .route("/api/health", get(bridge_health))
        .route("/api/state", get(bridge_get_state))
        .route("/api/events", post(bridge_post_event))
        .route("/api/references", post(bridge_post_event))
        .route("/api/references/remove", post(bridge_post_event))
        .with_state(app)
        .layer(cors);

    if let Ok(listener) = tokio::net::TcpListener::bind("127.0.0.1:47821").await {
        let _ = axum::serve(listener, router).await;
    }
}

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .setup(|app| {
            let handle = app.handle().clone();
            tauri::async_runtime::spawn(async move {
                start_bridge_server(handle).await;
            });
            Ok(())
        })
        .invoke_handler(tauri::generate_handler![
            get_state,
            clear_research_history,
            search_pinterest,
            simulate_ai_search,
            toggle_select_reference,
            update_reference_note,
            remove_reference,
            request_ai_ui_spec,
            focus_ai_client,
            open_pinterest_login_window,
            sync_pinterest_profile,
            open_external_url,
            save_webview_login,
            connect_pinterest_token,
            fetch_pinterest_boards,
            disconnect_pinterest,
            check_github_update,
            download_and_install_update
        ])
        .run(tauri::generate_context!())
        .expect("error while running Pinterest UI Research panel");
}
