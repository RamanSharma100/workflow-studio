use serde::{Deserialize, Serialize};

#[derive(Debug, Serialize, Deserialize)]
#[serde(rename_all = "lowercase")]
#[derive(PartialEq, Eq)]
pub enum OsType {
    Linux,
    MacOS,
    Windows,
}
