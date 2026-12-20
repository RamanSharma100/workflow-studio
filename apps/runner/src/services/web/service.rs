use base64::engine::general_purpose::STANDARD;
use base64::Engine;

use serde_json::{json, Value};

use std::sync::Arc;

use thirtyfour::prelude::*;

use crate::services::web::capabilities::create_capabilities;
use crate::services::web::provisioning::ChromiumProvisioner;
use crate::services::web::session_manager::SessionManager;

use crate::types::{
    OrchestratorError,
    WorkflowStep,
};

fn to_xpath_literal(s: &str) -> String {
    if !s.contains('\'') {
        return format!("'{}'", s);
    }
    if !s.contains('"') {
        return format!("\"{}\"", s);
    }
    let mut parts = Vec::new();
    let mut current = String::new();
    for c in s.chars() {
        if c == '\'' {
            if !current.is_empty() {
                parts.push(format!("'{}'", current));
                current.clear();
            }
            parts.push("\"'\"".to_string());
        } else {
            current.push(c);
        }
    }
    if !current.is_empty() {
        parts.push(format!("'{}'", current));
    }
    format!("concat({})", parts.join(", "))
}

pub struct WebService {
    pub session_manager: Arc<SessionManager>,
    pub provisioner: ChromiumProvisioner,
}

impl WebService {
    pub async fn new() -> Result<Self, OrchestratorError> {
        let browser_dir = std::env::temp_dir()
            .join("workflow-browser");

        let provisioner = ChromiumProvisioner::new(
            browser_dir
                .to_string_lossy()
                .to_string(),
        )?;

        provisioner.ensure_installed().await?;

        Ok(Self {
            session_manager: Arc::new(
                SessionManager::new(),
            ),
            provisioner,
        })
    }

    pub async fn capture_screenshot(&self, session_id: &str) -> Option<String> {
        let driver = self.get_driver(session_id).await.ok()?;
        let bytes = driver.screenshot_as_png().await.ok()?;
        use base64::{engine::general_purpose::STANDARD, Engine as _};
        Some(STANDARD.encode(bytes))
    }

    pub async fn get_any_session_id(&self) -> Option<String> {
        self.session_manager.get_any_session_id().await
    }

    pub async fn get_session_id_or_fallback(
        &self,
        step_session_id: Option<&str>,
    ) -> Result<String, OrchestratorError> {
        if let Some(sid) = step_session_id {
            return Ok(sid.to_string());
        }
        self.session_manager
            .get_any_session_id()
            .await
            .ok_or_else(|| {
                OrchestratorError::Action(
                    "No active browser session found. Make sure to run 'Open Browser' first.".into(),
                )
            })
    }

    pub async fn create_session(
        &self,
        browser: &str,
        headless: bool,
    ) -> Result<String, OrchestratorError> {
        let chrome_binary =
            if browser == "chrome" {
                Some(
                    self.provisioner
                        .chrome_binary(),
                )
            } else {
                None
            };

        let caps = create_capabilities(
            browser,
            headless,
            chrome_binary.as_deref(),
        )?;

        let session_id = self
            .session_manager
            .create_session(
                caps,
                &self
                    .provisioner
                    .driver_binary(),
            )
            .await?;

        Ok(session_id)
    }

    pub async fn get_driver(
        &self,
        session_id: &str,
    ) -> Result<WebDriver, OrchestratorError> {
        self.session_manager
            .get_driver(session_id)
            .await
    }

    fn get_locator<'a>(
        &self,
        selector: &'a str,
        selector_type: Option<&'a str>,
        storage: &'a mut String,
    ) -> By {
        match selector_type.unwrap_or("css") {
            "xpath" => By::XPath(selector),
            "id" => By::Id(selector),
            "name" => By::Name(selector),
            "linkText" | "link_text" => By::LinkText(selector),
            "tagName" | "tag_name" => By::Tag(selector),
            "className" | "class_name" => By::ClassName(selector),
            "text" | "containsText" | "contains_text" | "custom" | "customText" => {
                if selector.starts_with('/') || selector.starts_with('(') || selector.starts_with("./") {
                    By::XPath(selector)
                } else {
                    let literal_orig = to_xpath_literal(selector);
                    let lower_selector = selector.to_lowercase();
                    let literal_lower = to_xpath_literal(&lower_selector);
                    *storage = format!(
                        "//*[contains(text(), {0}) or contains(translate(text(), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), {1}) or contains(normalize-space(.), {0}) or contains(translate(normalize-space(.), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), {1}) or contains(@value, {0}) or contains(translate(@value, 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', 'abcdefghijklmnopqrstuvwxyz'), {1})]",
                        literal_orig, literal_lower
                    );
                    By::XPath(storage.as_str())
                }
            }
            _ => By::Css(selector),
        }
    }

    async fn navigate(
        &self,
        session_id: &str,
        url: &str,
    ) -> Result<Value, OrchestratorError> {
        let driver =
            self.get_driver(session_id).await?;

        driver
            .goto(url)
            .await
            .map_err(|e| {
                OrchestratorError::Action(
                    e.to_string(),
                )
            })?;

        Ok(json!({
            "ok": true
        }))
    }

    async fn click(
        &self,
        session_id: &str,
        selector: &str,
        selector_type: Option<&str>,
    ) -> Result<Value, OrchestratorError> {
        let driver =
            self.get_driver(session_id).await?;

        let mut buf = String::new();
        let element = driver
            .query(self.get_locator(selector, selector_type, &mut buf))
            .first()
            .await
            .map_err(|e| {
                OrchestratorError::Action(
                    e.to_string(),
                )
            })?;

        element
            .click()
            .await
            .map_err(|e| {
                OrchestratorError::Action(
                    e.to_string(),
                )
            })?;

        Ok(json!({
            "ok": true
        }))
    }

    async fn type_text(
        &self,
        session_id: &str,
        selector: &str,
        selector_type: Option<&str>,
        text: &str,
        clear: bool,
    ) -> Result<Value, OrchestratorError> {
        let driver =
            self.get_driver(session_id).await?;

        let mut buf = String::new();
        let element = driver
            .query(self.get_locator(selector, selector_type, &mut buf))
            .first()
            .await
            .map_err(|e| {
                OrchestratorError::Action(
                    e.to_string(),
                )
            })?;

        if clear {
            element
                .clear()
                .await
                .map_err(|e| {
                    OrchestratorError::Action(
                        e.to_string(),
                    )
                })?;
        }

        element.scroll_into_view().await.ok();

        element
            .click()
            .await
            .map_err(|e| {
                OrchestratorError::Action(
                    e.to_string(),
                )
            })?;

        let (typed_text, should_submit) = if text.ends_with('\n') {
            (&text[..text.len() - 1], true)
        } else {
            (text, false)
        };

        element
            .send_keys(typed_text)
            .await
            .map_err(|e| {
                OrchestratorError::Action(
                    e.to_string(),
                )
            })?;

        if should_submit {
            driver
                .execute("arguments[0].form.submit();", vec![json!(element)])
                .await
                .map_err(|e| {
                    OrchestratorError::Action(
                        e.to_string(),
                    )
                })?;
        }

        Ok(json!({
            "ok": true
        }))
    }

    async fn screenshot(
        &self,
        session_id: &str,
    ) -> Result<Value, OrchestratorError> {
        let driver =
            self.get_driver(session_id).await?;

        let bytes = driver
            .screenshot_as_png()
            .await
            .map_err(|e| {
                OrchestratorError::Action(
                    e.to_string(),
                )
            })?;

        Ok(json!({
            "ok": true,
            "base64": STANDARD.encode(bytes)
        }))
    }

    async fn wait_for_selector(
        &self,
        session_id: &str,
        selector: &str,
        selector_type: Option<&str>,
    ) -> Result<Value, OrchestratorError> {
        let driver =
            self.get_driver(session_id).await?;

        let mut buf = String::new();
        driver
            .query(self.get_locator(selector, selector_type, &mut buf))
            .first()
            .await
            .map_err(|e| {
                OrchestratorError::Action(
                    e.to_string(),
                )
            })?;

        Ok(json!({
            "ok": true
        }))
    }

    async fn close_session(
        &self,
        session_id: &str,
    ) -> Result<Value, OrchestratorError> {
        self.session_manager
            .close_session(session_id)
            .await?;

        Ok(json!({
            "ok": true
        }))
    }

    async fn scrape(
        &self,
        session_id: &str,
        selector: &str,
        selector_type: Option<&str>,
        property: &str,
    ) -> Result<Value, OrchestratorError> {
        let driver = self.get_driver(session_id).await?;
        let mut buf = String::new();
        let element = match driver
            .query(self.get_locator(selector, selector_type, &mut buf))
            .first()
            .await {
                Ok(el) => el,
                Err(e) => {
                    return Ok(json!({
                        "ok": false,
                        "value": Value::Null,
                        "error": e.to_string()
                    }));
                }
            };

        let script = r#"
            const el = arguments[0];
            const prop = arguments[1];
            if (prop === 'text') return el.innerText || el.textContent;
            if (prop === 'html') return el.innerHTML;
            if (prop === 'xhtml' || prop === 'outerHTML') return el.outerHTML;
            return el.getAttribute(prop) || el[prop] || null;
        "#;
        let res = driver
            .execute(script, vec![json!(element), json!(property)])
            .await
            .map_err(|e| {
                OrchestratorError::Action(
                    e.to_string(),
                )
            })?;
        Ok(json!({
            "ok": true,
            "value": res.json().clone()
        }))
    }

    pub async fn handle_step(
        &self,
        step: &WorkflowStep,
    ) -> Result<Value, OrchestratorError> {
        let browser = step
            .config
            .get("browser")
            .and_then(|v| v.as_str())
            .unwrap_or("chrome");

        let headless = step
            .config
            .get("headless")
            .and_then(|v| v.as_bool())
            .unwrap_or(false);

        let session_id = if step.action != "open" {
            let step_session_id = step
                .config
                .get("sessionId")
                .or_else(|| step.config.get("session_id"))
                .and_then(|v| v.as_str());
            Some(self.get_session_id_or_fallback(step_session_id).await?)
        } else {
            None
        };

        match step.action.as_str() {
            "open" => {
                let session_id = self
                    .create_session(
                        browser,
                        headless,
                    )
                    .await?;

               println!(
                    "Created new session: {}",
                    session_id
                );
                
                Ok(json!({
                    "ok": true,
                    "sessionId": session_id
                }))
            }

            "navigate" => {
                let url = step
                    .config
                    .get("url")
                    .and_then(|v| v.as_str())
                    .ok_or(
                        OrchestratorError::Action(
                            "Missing url"
                                .into(),
                        ),
                    )?;

                self.navigate(
                    session_id.as_ref().unwrap(),
                    url,
                )
                .await
            }

            "click" => {
                let selector = step
                    .config
                    .get("selector")
                    .and_then(|v| v.as_str())
                    .ok_or(
                        OrchestratorError::Action(
                            "Missing selector"
                                .into(),
                        ),
                    )?;

                let selector_type = step
                    .config
                    .get("selectorType")
                    .or_else(|| step.config.get("selector_type"))
                    .and_then(|v| v.as_str());

                self.click(
                    session_id.as_ref().unwrap(),
                    selector,
                    selector_type,
                )
                .await
            }

            "type" => {
                let selector = step
                    .config
                    .get("selector")
                    .and_then(|v| v.as_str())
                    .ok_or(
                        OrchestratorError::Action(
                            "Missing selector"
                                .into(),
                        ),
                    )?;

                let selector_type = step
                    .config
                    .get("selectorType")
                    .or_else(|| step.config.get("selector_type"))
                    .and_then(|v| v.as_str());

                let text = step
                    .config
                    .get("text")
                    .and_then(|v| v.as_str())
                    .unwrap_or("");

                let clear = step
                    .config
                    .get("clear")
                    .and_then(|v| v.as_bool())
                    .unwrap_or(true);

                self.type_text(
                    session_id.as_ref().unwrap(),
                    selector,
                    selector_type,
                    text,
                    clear,
                )
                .await
            }

            "waitForSelector" => {
                let selector = step
                    .config
                    .get("selector")
                    .and_then(|v| v.as_str())
                    .ok_or(
                        OrchestratorError::Action(
                            "Missing selector"
                                .into(),
                        ),
                    )?;

                let selector_type = step
                    .config
                    .get("selectorType")
                    .or_else(|| step.config.get("selector_type"))
                    .and_then(|v| v.as_str());

                self.wait_for_selector(
                    session_id.as_ref().unwrap(),
                    selector,
                    selector_type,
                )
                .await
            }

            "screenshot" => {
                self.screenshot(
                    session_id.as_ref().unwrap(),
                )
                .await
            }

            "close" => {
                self.close_session(
                    session_id.as_ref().unwrap(),
                )
                .await
            }

            "evaluate" => {
                let script = step
                    .config
                    .get("script")
                    .and_then(|v| v.as_str())
                    .ok_or(
                        OrchestratorError::Action(
                            "Missing script"
                                .into(),
                        ),
                    )?;

                let args = step
                    .config
                    .get("args")
                    .and_then(|v| v.as_array())
                    .cloned()
                    .unwrap_or_default();

                let driver = self.get_driver(session_id.as_ref().unwrap()).await?;

                let trimmed = script.trim();
                let has_explicit_return = trimmed.split(|c: char| !c.is_alphanumeric() && c != '_').any(|tok| tok == "return");
                let exec_script = if !has_explicit_return && !trimmed.contains(';') {
                    format!("return ({});", trimmed)
                } else {
                    script.to_string()
                };

                let res = match driver.execute(&exec_script, args.clone()).await {
                    Ok(v) => v,
                    Err(first_err) if exec_script != script => driver
                        .execute(script, args)
                        .await
                        .map_err(|_| OrchestratorError::Action(first_err.to_string()))?,
                    Err(e) => {
                        return Err(OrchestratorError::Action(e.to_string()));
                    }
                };

                Ok(res.json().clone())
            }

            "scrape" => {
                let selector = step
                    .config
                    .get("selector")
                    .and_then(|v| v.as_str())
                    .ok_or(
                        OrchestratorError::Action(
                            "Missing selector".into(),
                        ),
                    )?;

                let selector_type = step
                    .config
                    .get("selectorType")
                    .or_else(|| step.config.get("selector_type"))
                    .and_then(|v| v.as_str());

                let property = step
                    .config
                    .get("property")
                    .and_then(|v| v.as_str())
                    .unwrap_or("text");

                self.scrape(
                    session_id.as_ref().unwrap(),
                    selector,
                    selector_type,
                    property,
                )
                .await
            }

            "keyPress" | "key_press" => {
                let keys = step
                    .config
                    .get("keys")
                    .and_then(|v| v.as_array())
                    .ok_or(
                        OrchestratorError::Action(
                            "Missing keys array"
                                .into(),
                        ),
                    )?;

                let selector = step
                    .config
                    .get("selector")
                    .and_then(|v| v.as_str());

                let selector_type = step
                    .config
                    .get("selectorType")
                    .or_else(|| step.config.get("selector_type"))
                    .and_then(|v| v.as_str());

                self.web_key_press(
                    session_id.as_ref().unwrap(),
                    selector,
                    selector_type,
                    keys,
                )
                .await
            }

            "select" => {
                let selector = step
                    .config
                    .get("selector")
                    .and_then(|v| v.as_str())
                    .ok_or(OrchestratorError::Action("Missing selector for select".into()))?;
                let selector_type = step
                    .config
                    .get("selectorType")
                    .or_else(|| step.config.get("selector_type"))
                    .and_then(|v| v.as_str());
                let value = step
                    .config
                    .get("value")
                    .and_then(|v| v.as_str())
                    .ok_or(OrchestratorError::Action("Missing value for select".into()))?;
                self.web_select(session_id.as_ref().unwrap(), selector, selector_type, value).await
            }

            "hover" => {
                let selector = step
                    .config
                    .get("selector")
                    .and_then(|v| v.as_str())
                    .ok_or(OrchestratorError::Action("Missing selector for hover".into()))?;
                let selector_type = step
                    .config
                    .get("selectorType")
                    .or_else(|| step.config.get("selector_type"))
                    .and_then(|v| v.as_str());
                self.web_hover(session_id.as_ref().unwrap(), selector, selector_type).await
            }

            "scroll" => {
                let selector = step
                    .config
                    .get("selector")
                    .and_then(|v| v.as_str());
                let selector_type = step
                    .config
                    .get("selectorType")
                    .or_else(|| step.config.get("selector_type"))
                    .and_then(|v| v.as_str());
                let direction = step
                    .config
                    .get("direction")
                    .and_then(|v| v.as_str());
                let y = step.config.get("y").and_then(|v| v.as_i64()).unwrap_or(500);
                self.web_scroll(session_id.as_ref().unwrap(), selector, selector_type, direction, y).await
            }

            "assertElement" | "assert_element" => {
                let selector = step
                    .config
                    .get("selector")
                    .and_then(|v| v.as_str())
                    .ok_or(OrchestratorError::Action("Missing selector for assertElement".into()))?;
                let selector_type = step
                    .config
                    .get("selectorType")
                    .or_else(|| step.config.get("selector_type"))
                    .and_then(|v| v.as_str());
                let expected = step
                    .config
                    .get("expectedText")
                    .or_else(|| step.config.get("expected"))
                    .and_then(|v| v.as_str());
                self.web_assert_element(session_id.as_ref().unwrap(), selector, selector_type, expected).await
            }

            "getAttribute" | "get_attribute" => {
                let selector = step
                    .config
                    .get("selector")
                    .and_then(|v| v.as_str())
                    .ok_or(OrchestratorError::Action("Missing selector for getAttribute".into()))?;
                let selector_type = step
                    .config
                    .get("selectorType")
                    .or_else(|| step.config.get("selector_type"))
                    .and_then(|v| v.as_str());
                let attr = step
                    .config
                    .get("attribute")
                    .and_then(|v| v.as_str())
                    .unwrap_or("href");
                self.web_get_attribute(session_id.as_ref().unwrap(), selector, selector_type, attr).await
            }

            _ => Err(
                OrchestratorError::Action(
                    format!(
                        "Unsupported action: {}",
                        step.action
                    ),
                ),
            ),
        }
    }

    pub async fn web_key_press(
        &self,
        session_id: &str,
        selector: Option<&str>,
        selector_type: Option<&str>,
        keys: &[Value],
    ) -> Result<Value, OrchestratorError> {
        let driver = self.get_driver(session_id).await?;

        let element = if let Some(sel) = selector {
            let mut buf = String::new();
            driver
                .query(self.get_locator(sel, selector_type, &mut buf))
                .first()
                .await
                .map_err(|e| {
                    OrchestratorError::Action(
                        e.to_string(),
                    )
                })?
        } else {
            driver.active_element().await.map_err(|e| {
                OrchestratorError::Action(
                    e.to_string(),
                )
            })?
        };

        let is_single_enter = keys.len() == 1 && keys[0].as_str().map(|s| {
            let s_low = s.to_lowercase();
            s_low == "enter" || s_low == "return"
        }).unwrap_or(false);

        if is_single_enter {
            let _ = element.send_keys("\u{E007}").await;
            let js_enter = r#"
                const el = arguments[0] || document.activeElement;
                if (el) {
                    el.dispatchEvent(new KeyboardEvent('keydown', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
                    el.dispatchEvent(new KeyboardEvent('keypress', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
                    el.dispatchEvent(new KeyboardEvent('keyup', { key: 'Enter', code: 'Enter', keyCode: 13, which: 13, bubbles: true }));
                    const form = el.form || el.closest('form');
                    if (form) {
                        try { form.submit(); } catch(e){}
                    } else {
                        const btn = document.querySelector('input[type="submit"], button[type="submit"], input[name="btnK"]');
                        if (btn) btn.click();
                    }
                }
            "#;
            driver.execute(js_enter, vec![json!(element)]).await.ok();
            return Ok(json!({ "ok": true }));
        }

        if selector.is_some() {
            element.click().await.ok();
        }

        let mut key_chars = vec![];
        for key_val in keys {
            let key_str = key_val.as_str().ok_or_else(|| {
                OrchestratorError::InvalidConfig("Key must be string".into())
            })?;
            if let Some(c) = map_webdriver_key(key_str) {
                key_chars.push(c);
            } else {
                return Err(OrchestratorError::InvalidConfig(format!(
                    "Unsupported webdriver key: {}",
                    key_str
                )));
            }
        }

        let mut chain = driver.action_chain();
        let mut pressed_modifiers = vec![];

        for &c in &key_chars {
            let is_modifier = c == '\u{E009}' || c == '\u{E008}' || c == '\u{E00A}' || c == '\u{E03D}';
            if is_modifier {
                chain = chain.key_down(c);
                pressed_modifiers.push(c);
            } else {
                chain = chain.key_down(c).key_up(c);
            }
        }

        for &c in pressed_modifiers.iter().rev() {
            chain = chain.key_up(c);
        }

        chain.perform().await.map_err(|e| {
            OrchestratorError::Action(e.to_string())
        })?;

        Ok(json!({
            "ok": true
        }))
    }

    async fn find_element(
        &self,
        driver: &WebDriver,
        selector: &str,
        selector_type: Option<&str>,
    ) -> Result<WebElement, OrchestratorError> {
        let mut buf = String::new();
        driver
            .query(self.get_locator(selector, selector_type, &mut buf))
            .first()
            .await
            .map_err(|e| OrchestratorError::Action(e.to_string()))
    }

    pub async fn web_select(
        &self,
        session_id: &str,
        selector: &str,
        selector_type: Option<&str>,
        value: &str,
    ) -> Result<Value, OrchestratorError> {
        let driver = self.get_driver(session_id).await?;
        let el = self.find_element(&driver, selector, selector_type).await?;
        driver
            .execute(
                r#"
                const el = arguments[0];
                const val = arguments[1];
                el.value = val;
                for (const opt of el.options || []) {
                    if (opt.value === val || opt.text.trim() === val) {
                        opt.selected = true;
                        el.value = opt.value;
                        break;
                    }
                }
                el.dispatchEvent(new Event('input', { bubbles: true }));
                el.dispatchEvent(new Event('change', { bubbles: true }));
                "#,
                vec![el.to_json().map_err(|e| OrchestratorError::Action(e.to_string()))?, json!(value)],
            )
            .await
            .map_err(|e| OrchestratorError::Action(format!("Select failed: {}", e)))?;

        Ok(json!({ "ok": true, "selected": value }))
    }

    pub async fn web_hover(
        &self,
        session_id: &str,
        selector: &str,
        selector_type: Option<&str>,
    ) -> Result<Value, OrchestratorError> {
        let driver = self.get_driver(session_id).await?;
        let el = self.find_element(&driver, selector, selector_type).await?;
        el.scroll_into_view().await.ok();
        driver
            .execute(
                r#"
                const el = arguments[0];
                el.dispatchEvent(new MouseEvent('mouseover', { bubbles: true }));
                el.dispatchEvent(new MouseEvent('mouseenter', { bubbles: true }));
                "#,
                vec![el.to_json().map_err(|e| OrchestratorError::Action(e.to_string()))?],
            )
            .await
            .map_err(|e| OrchestratorError::Action(format!("Hover failed: {}", e)))?;

        Ok(json!({ "ok": true }))
    }

    pub async fn web_scroll(
        &self,
        session_id: &str,
        selector: Option<&str>,
        selector_type: Option<&str>,
        direction: Option<&str>,
        y: i64,
    ) -> Result<Value, OrchestratorError> {
        let driver = self.get_driver(session_id).await?;
        if let Some(sel) = selector.filter(|s| !s.trim().is_empty()) {
            let el = self.find_element(&driver, sel, selector_type).await?;
            el.scroll_into_view()
                .await
                .map_err(|e| OrchestratorError::Action(format!("Scroll to element failed: {}", e)))?;
        } else {
            let script = match direction.unwrap_or("down") {
                "top" => "window.scrollTo({ top: 0, behavior: 'smooth' });".to_string(),
                "bottom" => "window.scrollTo({ top: document.body.scrollHeight, behavior: 'smooth' });".to_string(),
                "up" => format!("window.scrollBy({{ top: -{}, behavior: 'smooth' }});", y.abs()),
                _ => format!("window.scrollBy({{ top: {}, behavior: 'smooth' }});", y.abs()),
            };
            driver
                .execute(&script, vec![])
                .await
                .map_err(|e| OrchestratorError::Action(format!("Scroll failed: {}", e)))?;
        }
        Ok(json!({ "ok": true }))
    }

    pub async fn web_assert_element(
        &self,
        session_id: &str,
        selector: &str,
        selector_type: Option<&str>,
        expected: Option<&str>,
    ) -> Result<Value, OrchestratorError> {
        let driver = self.get_driver(session_id).await?;
        let el = self.find_element(&driver, selector, selector_type).await?;
        let actual_text = el.text().await.unwrap_or_default();
        if let Some(exp) = expected.filter(|s| !s.trim().is_empty()) {
            if !actual_text.contains(exp) {
                return Err(OrchestratorError::Action(format!(
                    "Assertion failed on '{}': expected text containing '{}', got '{}'",
                    selector, exp, actual_text
                )));
            }
        }
        Ok(json!({ "ok": true, "text": actual_text }))
    }

    pub async fn web_get_attribute(
        &self,
        session_id: &str,
        selector: &str,
        selector_type: Option<&str>,
        attribute: &str,
    ) -> Result<Value, OrchestratorError> {
        let driver = self.get_driver(session_id).await?;
        let el = self.find_element(&driver, selector, selector_type).await?;
        let val = el
            .attr(attribute)
            .await
            .map_err(|e| OrchestratorError::Action(format!("getAttribute failed: {}", e)))?
            .unwrap_or_default();
        Ok(json!({ "ok": true, "data": val }))
    }
}

fn map_webdriver_key(key_str: &str) -> Option<char> {
    match key_str.to_lowercase().as_str() {
        "control" | "ctrl" => Some('\u{E009}'),
        "shift" => Some('\u{E008}'),
        "alt" => Some('\u{E00A}'),
        "meta" | "win" | "command" | "cmd" => Some('\u{E03D}'),
        "enter" | "return" => Some('\u{E007}'),
        "escape" | "esc" => Some('\u{E00C}'),
        "tab" => Some('\u{E004}'),
        "backspace" => Some('\u{E003}'),
        "space" => Some('\u{E00D}'),
        "up" => Some('\u{E013}'),
        "down" => Some('\u{E015}'),
        "left" => Some('\u{E012}'),
        "right" => Some('\u{E014}'),
        s if s.len() == 1 => Some(s.chars().next().unwrap()),
        _ => None,
    }
}