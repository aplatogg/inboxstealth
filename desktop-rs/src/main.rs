#![cfg_attr(not(debug_assertions), windows_subsystem = "windows")]

use std::path::PathBuf;
use tao::{
    dpi::LogicalSize,
    event::{Event, WindowEvent},
    event_loop::{ControlFlow, EventLoopBuilder},
    window::{Icon, WindowBuilder},
};
use url::Url;
use wry::{WebContext, WebViewBuilder};

const ICON_RGBA: &[u8] = include_bytes!("../assets/icon.rgba");
const DEFAULT_URL: &str = "https://menyurat.me";

fn is_internal_url(parsed: &Url, custom_origin: Option<&(String, String, Option<u16>)>) -> bool {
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
    if let Some((c_scheme, c_host, c_port)) = custom_origin {
        if scheme == c_scheme && h == *c_host && parsed.port_or_known_default() == *c_port {
            return true;
        }
    }
    #[cfg(debug_assertions)]
    if (h == "localhost" || h == "127.0.0.1") && (scheme == "http" || scheme == "https") {
        return true;
    }
    false
}

fn sanitize_filename(name: &str) -> String {
    let cleaned: String = name
        .chars()
        .filter(|c| !c.is_control())
        .map(|c| match c {
            '\\' | '/' | ':' | '*' | '?' | '"' | '<' | '>' | '|' => '_',
            _ => c,
        })
        .collect();
    let trimmed = cleaned.trim().trim_end_matches(|c| c == '.' || c == ' ');
    let base = if trimmed.is_empty() { "menyurat-download" } else { trimmed };
    let stem = base.split('.').next().unwrap_or("").trim_end();
    let is_reserved = matches!(
        stem.to_ascii_uppercase().as_str(),
        "CON" | "PRN" | "AUX" | "NUL"
            | "COM1" | "COM2" | "COM3" | "COM4" | "COM5" | "COM6" | "COM7" | "COM8" | "COM9"
            | "LPT1" | "LPT2" | "LPT3" | "LPT4" | "LPT5" | "LPT6" | "LPT7" | "LPT8" | "LPT9"
    );
    let mut final_name = if is_reserved {
        format!("_{base}")
    } else {
        base.to_string()
    };
    if final_name.chars().count() > 180 {
        if let Some(dot) = final_name.rfind('.') {
            let ext = &final_name[dot..];
            let ext_len = ext.chars().count();
            if dot > 0 && ext_len <= 16 {
                let stem_trunc: String = final_name[..dot]
                    .chars()
                    .take(180 - ext_len)
                    .collect();
                let safe_stem = stem_trunc.trim_end_matches(|c| c == '.' || c == ' ');
                let prefix = if safe_stem.is_empty() {
                    "menyurat-download"
                } else {
                    safe_stem
                };
                final_name = format!("{prefix}{ext}");
            } else {
                let trunc: String = final_name.chars().take(180).collect();
                let safe = trunc.trim_end_matches(|c| c == '.' || c == ' ');
                final_name = if safe.is_empty() {
                    "menyurat-download".to_string()
                } else {
                    safe.to_string()
                };
            }
        } else {
            let trunc: String = final_name.chars().take(180).collect();
            let safe = trunc.trim_end_matches(|c| c == '.' || c == ' ');
            final_name = if safe.is_empty() {
                "menyurat-download".to_string()
            } else {
                safe.to_string()
            };
        }
    }
    final_name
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

    let mut safe_name = sanitize_filename(&filename);
    const DANGEROUS_EXTS: &[&str] = &[
        ".exe", ".msi", ".msp", ".mst", ".bat", ".cmd", ".ps1", ".ps2", ".psm1", ".psd1",
        ".vbs", ".vbe", ".js", ".jse", ".wsf", ".wsh", ".scr", ".com", ".pif", ".lnk",
        ".url", ".hta", ".cpl", ".reg", ".msc", ".chm", ".iso", ".img", ".vhd", ".vhdx",
        ".msix", ".appx", ".jar", ".dll", ".xll", ".scf", ".inf", ".svg", ".htm", ".html",
        ".mht", ".mhtml",
    ];
    let lower_name = safe_name.to_ascii_lowercase();
    if DANGEROUS_EXTS.iter().any(|ext| lower_name.ends_with(ext)) {
        safe_name.push_str(".download");
    }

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
        let mut found = false;
        for idx in 1..1000 {
            let candidate = base_dir.join(format!("{stem} ({idx}){ext}"));
            if !candidate.exists() {
                target = candidate;
                found = true;
                break;
            }
        }
        if !found {
            let ts = std::time::SystemTime::now()
                .duration_since(std::time::UNIX_EPOCH)
                .map(|d| d.as_millis())
                .unwrap_or(0);
            target = base_dir.join(format!("{stem}-{ts}{ext}"));
        }
    }
    target
}

fn main() -> wry::Result<()> {
    let env_url = std::env::var("MENYURAT_URL").ok().map(|s| s.trim().to_string()).filter(|s| !s.is_empty());
    let valid_custom = env_url.as_deref().and_then(|u| {
        Url::parse(u).ok().and_then(|p| {
            let scheme_ok = if cfg!(debug_assertions) {
                matches!(p.scheme(), "http" | "https")
            } else {
                p.scheme() == "https"
            };
            let host_ok = if cfg!(debug_assertions) {
                true
            } else {
                p.host_str().is_some_and(|h| {
                    let hl = h.to_ascii_lowercase();
                    hl == "menyurat.me" || hl.ends_with(".menyurat.me")
                })
            };
            if scheme_ok && host_ok {
                p.host_str().map(|h| (
                    u.to_string(),
                    (p.scheme().to_string(), h.to_ascii_lowercase(), p.port_or_known_default()),
                ))
            } else {
                None
            }
        })
    });
    let target_url = valid_custom
        .as_ref()
        .map(|(u, _)| u.clone())
        .unwrap_or_else(|| DEFAULT_URL.to_string());
    let custom_origin = valid_custom.map(|(_, o)| o);
    let nav_custom_origin = custom_origin.clone();
    let win_custom_origin = custom_origin.clone();
    let dl_custom_origin = custom_origin.clone();

    let data_dir = dirs::data_local_dir()
        .unwrap_or_else(std::env::temp_dir)
        .join("Menyurat")
        .join("WebView2");
    let _ = std::fs::create_dir_all(&data_dir);

    let event_loop = EventLoopBuilder::<String>::with_user_event().build();
    let proxy = event_loop.create_proxy();
    let icon = Icon::from_rgba(ICON_RGBA.to_vec(), 64, 64).ok();

    let window = WindowBuilder::new()
        .with_title("Menyurat")
        .with_inner_size(LogicalSize::new(1280.0, 820.0))
        .with_min_inner_size(LogicalSize::new(420.0, 600.0))
        .with_window_icon(icon)
        .build(&event_loop)
        .expect("failed to build window");

    let mut web_context = WebContext::new(Some(data_dir));

    let webview = WebViewBuilder::with_web_context(&mut web_context)
        .with_url(&target_url)
        .with_clipboard(true)
        .with_devtools(cfg!(debug_assertions))
        .with_navigation_handler(move |nav_url: String| {
            if nav_url == "about:blank" {
                return true;
            }
            let effective = nav_url.strip_prefix("blob:").unwrap_or(&nav_url);
            if let Ok(parsed) = Url::parse(effective) {
                if is_internal_url(&parsed, nav_custom_origin.as_ref()) {
                    return true;
                }
                if !nav_url.starts_with("blob:") && matches!(parsed.scheme(), "http" | "https" | "mailto") {
                    let _ = open::that(&nav_url);
                }
            }
            false
        })
        .with_new_window_req_handler(move |req_url: String| {
            let effective = req_url.strip_prefix("blob:").unwrap_or(&req_url);
            if let Ok(parsed) = Url::parse(effective) {
                let is_cf_challenge = parsed.host_str().is_some_and(|h| h.eq_ignore_ascii_case("challenges.cloudflare.com"));
                let norm_path = parsed.path().to_ascii_lowercase();
                let is_api_path = norm_path.starts_with("/api/") || norm_path.contains("//api/");
                if !req_url.starts_with("blob:") && !is_cf_challenge && !is_api_path && is_internal_url(&parsed, win_custom_origin.as_ref()) {
                    let _ = proxy.send_event(req_url);
                    return false;
                }
                if !is_api_path && !req_url.starts_with("blob:") && matches!(parsed.scheme(), "http" | "https" | "mailto") {
                    let _ = open::that(&req_url);
                }
            }
            false
        })
        .with_download_started_handler(move |req_url, default_path| {
            let effective_url = req_url.strip_prefix("blob:").unwrap_or(&req_url);
            let allowed = Url::parse(effective_url).ok().is_some_and(|p| {
                let is_cf = p.host_str().is_some_and(|h| h.eq_ignore_ascii_case("challenges.cloudflare.com"));
                !is_cf && is_internal_url(&p, dl_custom_origin.as_ref())
            });
            if !allowed {
                return false;
            }
            *default_path = suggest_download_path(&req_url, default_path);
            true
        })
        .build(&window)?;

    event_loop.run(move |event, _, control_flow| {
        *control_flow = ControlFlow::Wait;
        match event {
            Event::UserEvent(url) => {
                let _ = webview.load_url(&url);
            }
            Event::WindowEvent {
                event: WindowEvent::CloseRequested,
                ..
            } => {
                *control_flow = ControlFlow::Exit;
            }
            _ => {}
        }
    });
}
