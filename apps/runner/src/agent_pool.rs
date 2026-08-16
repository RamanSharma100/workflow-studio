use std::collections::HashMap;
use std::sync::Mutex;

use once_cell::sync::Lazy;
use tokio::sync::{mpsc, oneshot};

use crate::agent;
use crate::types::RunReq;

#[derive(Clone)]
struct AgentWorkerHandle {
	sender: mpsc::Sender<AgentJob>,
}

struct AgentJob {
	req: RunReq,
	api_url: String,
	token: String,
	runner_id: String,
	done: oneshot::Sender<()>,
}

static AGENT_WORKERS: Lazy<Mutex<HashMap<String, AgentWorkerHandle>>> =
    Lazy::new(|| Mutex::new(HashMap::new()));

async fn get_or_create_worker(agent_id: &str) -> mpsc::Sender<AgentJob> {
	if let Some(handle) = AGENT_WORKERS
		.lock()
		.expect("agent worker registry lock poisoned")
		.get(agent_id)
		.cloned()
	{
		return handle.sender;
	}

	let (sender, mut receiver) = mpsc::channel::<AgentJob>(8);
	let worker_id = agent_id.to_string();

	AGENT_WORKERS
		.lock()
		.expect("agent worker registry lock poisoned")
		.insert(
			worker_id.clone(),
			AgentWorkerHandle {
				sender: sender.clone(),
			},
		);

	tokio::spawn(async move {
		while let Some(job) = receiver.recv().await {
			println!("⚙️ Worker '{}' starting job (workflow ID: {:?})...", worker_id, job.req.workflow.id);
			let _ = agent::execute_workflow(
				axum::Json(job.req),
				&job.api_url,
				&job.token,
				&job.runner_id,
				&worker_id,
			)
			.await;

			println!("✅ Worker '{}' finished job execution.", worker_id);
			let _ = job.done.send(());
		}
	});

	sender
}

pub async fn dispatch_workflow(req: RunReq, api_url: String, token: String, runner_id: String) {
	let target_agents = if req.agent_ids.is_empty() {
		vec![runner_id.clone()]
	} else {
		req.agent_ids.clone()
	};

	let futures = target_agents.into_iter().map(|agent_id| {
		let req = req.clone();
		let api_url = api_url.clone();
		let token = token.clone();
		let runner_id = runner_id.clone();

		async move {
			let sender = get_or_create_worker(&agent_id).await;
			let (done_tx, done_rx) = oneshot::channel();

			if sender
				.send(AgentJob {
					req,
					api_url,
					token,
					runner_id,
					done: done_tx,
				})
				.await
				.is_err()
			{
				eprintln!("❌ Failed to dispatch job to agent worker: {}", agent_id);
				return;
			}

			let _ = done_rx.await;
		}
	});

	let _ = futures_util::future::join_all(futures).await;
}