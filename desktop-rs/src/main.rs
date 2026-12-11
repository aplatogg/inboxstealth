#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::path::PathBuf;
use tao::{
    dpi::LogicalSize,
    event::{Event, WindowEvent},
    event_loop::{ControlFlow, EventLoop},
    window::{Icon, WindowBuilder},
};
use url::Url;
use wry::{WebContext, WebViewBuilder};

const ICON_RGBA: &[u8] = include_bytes!("../assets/icon.rgba");
const DEFAULT_URL: &str = "https://menyurat.me";

fn is_internal_url(parsed: &Url) -> bool {
    let scheme = parsed.scheme();
    let Some(host) = parsed.host_str() else {
        return false;
    };
    let h = host.to_ascii_lowercase();
    let is_prod = h == "menyurat.me"
        || h.ends_with(".menyurat.me")
        || h == "challenges.cloudflare.com";
    if is_prod {
        return scheme == "https";
    }
    #[cfg(debug_assertions)]
    if (h == "localhost" || h == "127.0.0.1") && (scheme == "http" || scheme == "https") {
        return true;
    }
    false
}

fn sanitize_filename(name: &str) -> String {
    name.chars()
        .map(|c| match c {
            '\\' | '/' | ':' | '*' | '?' | '"' | '<' | '>' | '|' => '_',
            _ => c,
        })
        .collect()
}

fn suggest_download_path(url_str: &str, default_path: &std::path::Path) -> PathBuf {
    let base_dir = dirs::download_dir()
        .or_else(dirs::desktop_dir)
        .unwrap_or_else(|| PathBuf::from("."));

    let filename = default_path
        .file_name()
        .and_then(|s| s.to_str())
        .map(|s| s.trim().to_string())
        .filter(|s| !s.is_empty())
        .or_else(|| {
            Url::parse(url_str).ok().and_then(|u| {
                u.path_segments()
                    .and_then(|mut s| s.next_back())
                    .map(|seg| seg.trim().to_string())
                    .filter(|s| !s.is_empty())
            })
        })
        .unwrap_or_else(|| "menyurat-download".to_string());

    let safe_name = sanitize_filename(&filename);

    let mut target = base_dir.join(&safe_name);
    if target.exists() {
        let stem = target
            .file_stem()
            .and_then(|s| s.to_str())
            .unwrap_or("download")
            .to_string();
        let ext = target
            .extension()
            .and_then(|s| s.to_str())
            .map(|e| format!(".{e}"))
            .unwrap_or_default();
        for idx in 1..1000 {
            let candidate = base_dir.join(format!("{stem} ({idx}){ext}"));
            if !candidate.exists() {
                target = candidate;
                break;
            }
        }
    }
    target
}

fn main() -> wry::Result<()> {
    let target_url = std::env::var("MENYURAT_URL").unwrap_or_else(|_| DEFAULT_URL.to_string());

    let data_dir = dirs::data_local_dir()
        .unwrap_or_else(std::env::temp_dir)
        .join("Menyurat")
        .join("WebView2");
    let _ = std::fs::create_dir_all(&data_dir);

    let event_loop = EventLoop::new();
    let icon = Icon::from_rgba(ICON_RGBA.to_vec(), 64, 64).ok();

    let window = WindowBuilder::new()
        .with_title("Menyurat")
        .with_inner_size(LogicalSize::new(1280.0, 820.0))
        .with_min_inner_size(LogicalSize::new(420.0, 600.0))
        .with_window_icon(icon)
        .build(&event_loop)
        .expect("failed to build window");

    let mut web_context = WebContext::new(Some(data_dir));

    let _webview = WebViewBuilder::with_web_context(&mut web_context)
        .with_url(&target_url)
        .with_clipboard(true)
        .with_navigation_handler(|nav_url: String| {
            if nav_url == "about:blank" || nav_url.starts_with("blob:") || nav_url.starts_with("data:") {
                return true;
            }
            if let Ok(parsed) = Url::parse(&nav_url) {
                if is_internal_url(&parsed) {
                    return true;
                }
                if matches!(parsed.scheme(), "http" | "https" | "mailto") {
                    let _ = open::that(&nav_url);
                }
            }
            false
        })
        .with_new_window_req_handler(|req_url: String| {
            if let Ok(parsed) = Url::parse(&req_url) {
                if is_internal_url(&parsed) {
                    return true;
                }
                if matches!(parsed.scheme(), "http" | "https" | "mailto") {
                    let _ = open::that(&req_url);
                }
            }
            false
        })
        .with_download_started_handler(|req_url, default_path| {
            *default_path = suggest_download_path(&req_url, default_path);
            true
        })
        .build(&window)?;

    event_loop.run(move |event, _, control_flow| {
        *control_flow = ControlFlow::Wait;
        if let Event::WindowEvent {
            event: WindowEvent::CloseRequested,
            ..
        } = event
        {
            *control_flow = ControlFlow::Exit;
        }
    });
}
