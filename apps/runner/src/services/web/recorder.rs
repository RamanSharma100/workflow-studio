use reqwest::Client;
use serde_json::{json, Value};
use std::sync::atomic::{AtomicBool, Ordering};
use std::sync::Arc;
use std::time::Duration;
use tokio::sync::Mutex;

use crate::services::web::service::WebService;

const RECORDER_INJECT_SCRIPT: &str = r#"
(function() {
  if (window.__wfRecorderInstalled) return true;
  window.__wfRecorderInstalled = true;
  window.__wfRecordedEvents = window.__wfRecordedEvents || [];

  function buildSelector(el) {
    if (!el || el.nodeType !== 1) return '';
    if (el.id) return '#' + CSS.escape(el.id);
    const testId = el.getAttribute('data-testid') || el.getAttribute('data-test');
    if (testId) return '[data-testid="' + testId.replace(/"/g, '\\"') + '"]';
    if (el.name) return el.tagName.toLowerCase() + '[name="' + el.name.replace(/"/g, '\\"') + '"]';
    const aria = el.getAttribute('aria-label');
    if (aria) return el.tagName.toLowerCase() + '[aria-label="' + aria.replace(/"/g, '\\"') + '"]';
    const parts = [];
    let cur = el;
    while (cur && cur.nodeType === 1 && parts.length < 4) {
      let part = cur.tagName.toLowerCase();
      if (cur.id) {
        parts.unshift('#' + CSS.escape(cur.id));
        break;
      }
      const parent = cur.parentElement;
      if (parent) {
        const siblings = Array.from(parent.children).filter(c => c.tagName === cur.tagName);
        if (siblings.length > 1) {
          part += ':nth-of-type(' + (siblings.indexOf(cur) + 1) + ')';
        }
      }
      parts.unshift(part);
      cur = parent;
    }
    return parts.join(' > ');
  }

  document.addEventListener('click', function(e) {
    const target = e.target && e.target.closest ? (e.target.closest('button, a, input, select, textarea, [role="button"]') || e.target) : e.target;
    if (!target) return;
    const tag = (target.tagName || '').toLowerCase();
    if (tag === 'input' || tag === 'textarea' || tag === 'select') return;
    const selector = buildSelector(target);
    if (!selector) return;
    const label = (target.innerText || target.getAttribute('aria-label') || tag).trim().slice(0, 32);
    window.__wfRecordedEvents.push({
      domain: 'web',
      action: 'click',
      title: 'Click ' + (label || selector),
      config: { selector: selector, selectorType: 'css' }
    });
  }, true);

  document.addEventListener('change', function(e) {
    const target = e.target;
    if (!target) return;
    const tag = (target.tagName || '').toLowerCase();
    const selector = buildSelector(target);
    if (!selector) return;
    if (tag === 'select') {
      window.__wfRecordedEvents.push({
        domain: 'web',
        action: 'select',
        title: 'Select ' + (target.value || 'option'),
        config: { selector: selector, selectorType: 'css', value: target.value || '' }
      });
    } else if (tag === 'input' || tag === 'textarea') {
      window.__wfRecordedEvents.push({
        domain: 'web',
        action: 'type',
        title: 'Type into ' + (target.name || target.placeholder || selector),
        config: { selector: selector, selectorType: 'css', text: target.value || '', clear: true }
      });
    }
  }, true);

  document.addEventListener('keydown', function(e) {
    if (e.key === 'Enter') {
      const target = e.target;
      const selector = target ? buildSelector(target) : '';
      window.__wfRecordedEvents.push({
        domain: 'web',
        action: 'keyPress',
        title: 'Press Enter',
        config: { selector: selector, selectorType: 'css', keys: ['Enter'] }
      });
    }
  }, true);

  return true;
})();
"#;

pub struct WebRecorderHandle {
    stop_flag: Arc<AtomicBool>,
}

impl WebRecorderHandle {
    pub fn stop(&self) {
        self.stop_flag.store(true, Ordering::SeqCst);
    }
}

pub type SharedRecorder = Arc<Mutex<Option<WebRecorderHandle>>>;

async fn emit_recorded_step(
    client: &Client,
    api_url: &str,
    token: &str,
    runner_id: &str,
    workflow_id: &str,
    step: Value,
) {
    let url = format!("{}/api/studio/status", api_url.trim_end_matches('/'));
    let _ = client
        .post(&url)
        .bearer_auth(token)
        .json(&json!({
            "runner_id": runner_id,
            "workflow_id": workflow_id,
            "step_id": "__record__",
            "status": "recorded_step",
            "message": step.get("title").and_then(|v| v.as_str()).unwrap_or("Recorded step"),
            "data": { "step": step }
        }))
        .send()
        .await;
}

pub async fn start_recording(
    shared: SharedRecorder,
    api_url: String,
    token: String,
    runner_id: String,
    workflow_id: String,
    start_url: String,
) {
    {
        let mut guard = shared.lock().await;
        if let Some(prev) = guard.take() {
            prev.stop();
        }
    }

    let stop_flag = Arc::new(AtomicBool::new(false));
    {
        let mut guard = shared.lock().await;
        *guard = Some(WebRecorderHandle {
            stop_flag: stop_flag.clone(),
        });
    }

    tokio::spawn(async move {
        let web_service = match WebService::new().await {
            Ok(ws) => ws,
            Err(e) => {
                eprintln!("❌ [Recorder] Failed to init WebService: {:?}", e);
                return;
            }
        };

        let session_id = match web_service.create_session("chrome", false).await {
            Ok(id) => id,
            Err(e) => {
                eprintln!("❌ [Recorder] Failed to open Chrome: {:?}", e);
                return;
            }
        };

        let driver = match web_service.get_driver(&session_id).await {
            Ok(d) => d,
            Err(e) => {
                eprintln!("❌ [Recorder] Failed to get driver: {:?}", e);
                return;
            }
        };

        let client = Client::new();
        let initial_url = if start_url.trim().is_empty() {
            "https://www.google.com".to_string()
        } else {
            start_url
        };

        let _ = driver.goto(&initial_url).await;
        emit_recorded_step(
            &client,
            &api_url,
            &token,
            &runner_id,
            &workflow_id,
            json!({
                "domain": "web",
                "action": "open",
                "title": "Open Chrome Browser",
                "config": { "browser": "chrome", "headless": false }
            }),
        )
        .await;
        emit_recorded_step(
            &client,
            &api_url,
            &token,
            &runner_id,
            &workflow_id,
            json!({
                "domain": "web",
                "action": "navigate",
                "title": format!("Navigate to {}", initial_url),
                "config": { "url": initial_url }
            }),
        )
        .await;

        let mut last_url = initial_url;
        println!("🎥 [Recorder] Recording started for workflow {} (session {})", workflow_id, session_id);

        while !stop_flag.load(Ordering::SeqCst) {
            if let Ok(curr_url) = driver.current_url().await {
                let curr_str = curr_url.to_string();
                if !curr_str.is_empty() && curr_str != last_url && !curr_str.starts_with("data:") {
                    last_url = curr_str.clone();
                    emit_recorded_step(
                        &client,
                        &api_url,
                        &token,
                        &runner_id,
                        &workflow_id,
                        json!({
                            "domain": "web",
                            "action": "navigate",
                            "title": format!("Navigate to {}", curr_str),
                            "config": { "url": curr_str }
                        }),
                    )
                    .await;
                }
            } else {
                // Browser window closed by user
                break;
            }

            let _ = driver.execute(RECORDER_INJECT_SCRIPT, vec![]).await;
            if let Ok(ret) = driver
                .execute("return (window.__wfRecordedEvents || []).splice(0);", vec![])
                .await
            {
                if let Some(arr) = ret.json().as_array() {
                    for item in arr {
                        emit_recorded_step(
                            &client,
                            &api_url,
                            &token,
                            &runner_id,
                            &workflow_id,
                            item.clone(),
                        )
                        .await;
                    }
                }
            }

            tokio::time::sleep(Duration::from_millis(450)).await;
        }

        println!("⏹️ [Recorder] Stopping recording session {}", session_id);
        let _ = web_service.session_manager.close_session(&session_id).await;
    });
}
