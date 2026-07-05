use crate::services::web::session::BrowserSession;
use crate::types::OrchestratorError;

use rand::Rng;
use std::collections::HashMap;
use tokio::sync::Mutex;

use thirtyfour::{Capabilities, WebDriver};

use uuid::Uuid;

pub struct SessionManager {
    sessions: Mutex<HashMap<String, BrowserSession>>,
}

impl SessionManager {
    pub fn new() -> Self {
        Self {
            sessions: Mutex::new(HashMap::new()),
        }
    }

    pub async fn create_session(
        &self,
        caps: Capabilities,
        driver_binary: &str,
    ) -> Result<String, OrchestratorError> {
        let session_id = Uuid::new_v4().to_string();

        let port = Self::allocate_port();

        let session = BrowserSession::new(
            session_id.clone(),
            port,
            driver_binary,
            caps,
        )
        .await?;

        self.sessions
            .lock()
            .await
            .insert(session_id.clone(), session);

        Ok(session_id)
    }

    pub async fn get_driver(
        &self,
        session_id: &str,
    ) -> Result<WebDriver, OrchestratorError> {
        let guard = self.sessions.lock().await;

        guard
            .get(session_id)
            .map(|s| s.driver.clone())
            .ok_or(OrchestratorError::Service(format!(
                "Session not found: {}",
                session_id
            )))
    }

    pub async fn get_any_session_id(&self) -> Option<String> {
        let guard = self.sessions.lock().await;
        guard.keys().next().cloned()
    }

    pub async fn close_session(
        &self,
        session_id: &str,
    ) -> Result<(), OrchestratorError> {
        let session = self.sessions.lock().await.remove(session_id);

        if let Some(session) = session {
            session.close().await;
        }

        Ok(())
    }

    fn allocate_port() -> u16 {
        rand::thread_rng().gen_range(4500..9000)
    }
}