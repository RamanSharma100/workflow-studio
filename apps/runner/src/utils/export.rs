use serde_json::{json, Value};
use std::path::PathBuf;

const MAX_INLINE_ARTIFACT_BYTES: usize = 512 * 1024;
const MAX_INLINE_ROWS: usize = 250;

pub fn sanitize_filename(raw: &str, default_ext: &str) -> String {
    let trimmed = raw.trim();
    let base = trimmed
        .rsplit(['/', '\\'])
        .next()
        .unwrap_or("scraped_data")
        .chars()
        .map(|c| {
            if c.is_ascii_alphanumeric() || c == '-' || c == '_' || c == '.' {
                c
            } else {
                '_'
            }
        })
        .collect::<String>();

    let clean = base.trim_matches('.').to_string();
    let stem = if clean.is_empty() {
        "scraped_data".to_string()
    } else {
        clean
    };

    let lower = stem.to_ascii_lowercase();
    if lower.ends_with(".csv")
        || lower.ends_with(".xls")
        || lower.ends_with(".xlsx")
        || lower.ends_with(".json")
    {
        if lower.ends_with(".xlsx") && default_ext == "xls" {
            format!("{}.xls", &stem[..stem.len() - 5])
        } else {
            stem
        }
    } else {
        format!("{}.{}", stem, default_ext)
    }
}

fn value_to_cell(val: &Value) -> String {
    match val {
        Value::Null => String::new(),
        Value::Bool(b) => b.to_string(),
        Value::Number(n) => n.to_string(),
        Value::String(s) => s.clone(),
        other => other.to_string(),
    }
}

fn csv_escape(cell: &str) -> String {
    if cell.contains([',', '"', '\n', '\r']) {
        format!("\"{}\"", cell.replace('"', "\"\""))
    } else {
        cell.to_string()
    }
}

fn xml_escape(cell: &str) -> String {
    cell.replace('&', "&amp;")
        .replace('<', "&lt;")
        .replace('>', "&gt;")
        .replace('"', "&quot;")
        .replace('\'', "&apos;")
}

pub fn normalize_rows(data: &Value) -> (Vec<String>, Vec<Vec<String>>, Value) {
    match data {
        Value::Array(items) => {
            if items.is_empty() {
                return (vec![], vec![], json!([]));
            }
            let has_objects = items.iter().any(|v| v.is_object());
            if has_objects {
                let mut headers: Vec<String> = Vec::new();
                for item in items {
                    if let Value::Object(map) = item {
                        for k in map.keys() {
                            if !headers.contains(k) {
                                headers.push(k.clone());
                            }
                        }
                    }
                }
                if headers.is_empty() {
                    headers.push("value".to_string());
                }
                let rows: Vec<Vec<String>> = items
                    .iter()
                    .map(|item| match item {
                        Value::Object(map) => headers
                            .iter()
                            .map(|h| map.get(h).map(value_to_cell).unwrap_or_default())
                            .collect(),
                        other => headers
                            .iter()
                            .enumerate()
                            .map(|(i, _)| if i == 0 { value_to_cell(other) } else { String::new() })
                            .collect(),
                    })
                    .collect();
                let preview: Vec<Value> = items.iter().take(MAX_INLINE_ROWS).cloned().collect();
                (headers, rows, Value::Array(preview))
            } else {
                let headers = vec!["value".to_string()];
                let rows: Vec<Vec<String>> = items.iter().map(|v| vec![value_to_cell(v)]).collect();
                let preview: Vec<Value> = items
                    .iter()
                    .take(MAX_INLINE_ROWS)
                    .map(|v| json!({ "value": v }))
                    .collect();
                (headers, rows, Value::Array(preview))
            }
        }
        Value::Object(map) => {
            if let Some(inner) = map.get("value") {
                if inner.is_array() || inner.is_object() {
                    return normalize_rows(inner);
                }
            }
            let headers: Vec<String> = map.keys().cloned().collect();
            let row: Vec<String> = headers
                .iter()
                .map(|k| map.get(k).map(value_to_cell).unwrap_or_default())
                .collect();
            (headers, vec![row], Value::Array(vec![data.clone()]))
        }
        scalar => (
            vec!["value".to_string()],
            vec![vec![value_to_cell(scalar)]],
            json!([{ "value": scalar }]),
        ),
    }
}

pub fn to_csv(headers: &[String], rows: &[Vec<String>]) -> String {
    let mut lines = Vec::with_capacity(rows.len() + 1);
    if !headers.is_empty() {
        lines.push(headers.iter().map(|h| csv_escape(h)).collect::<Vec<_>>().join(","));
    }
    for row in rows {
        lines.push(row.iter().map(|c| csv_escape(c)).collect::<Vec<_>>().join(","));
    }
    format!("\u{FEFF}{}", lines.join("\r\n"))
}

pub fn to_excel_xml(headers: &[String], rows: &[Vec<String>]) -> String {
    let mut out = String::from(
        "<?xml version=\"1.0\"?>\n\
         <?mso-application progid=\"Excel.Sheet\"?>\n\
         <Workbook xmlns=\"urn:schemas-microsoft-com:office:spreadsheet\"\n\
          xmlns:ss=\"urn:schemas-microsoft-com:office:spreadsheet\">\n\
         <Worksheet ss:Name=\"ScrapedData\">\n<Table>\n",
    );

    if !headers.is_empty() {
        out.push_str("<Row>");
        for h in headers {
            out.push_str(&format!(
                "<Cell><Data ss:Type=\"String\">{}</Data></Cell>",
                xml_escape(h)
            ));
        }
        out.push_str("</Row>\n");
    }

    for row in rows {
        out.push_str("<Row>");
        for cell in row {
            out.push_str(&format!(
                "<Cell><Data ss:Type=\"String\">{}</Data></Cell>",
                xml_escape(cell)
            ));
        }
        out.push_str("</Row>\n");
    }

    out.push_str("</Table>\n</Worksheet>\n</Workbook>");
    out
}

pub fn build_export_artifact(
    data: &Value,
    raw_filename: &str,
    raw_format: &str,
    save_to_disk: bool,
) -> Result<(Value, Value), String> {
    let fmt_lower = raw_format.trim().to_ascii_lowercase();
    let (canonical_fmt, default_ext, mime) = match fmt_lower.as_str() {
        "excel" | "xls" | "xlsx" => ("xls", "xls", "application/vnd.ms-excel"),
        "json" => ("json", "json", "application/json"),
        _ => ("csv", "csv", "text/csv;charset=utf-8"),
    };

    let filename = sanitize_filename(raw_filename, default_ext);
    let (headers, rows, preview_rows) = normalize_rows(data);
    let row_count = rows.len();

    let content = match canonical_fmt {
        "json" => serde_json::to_string_pretty(data).unwrap_or_else(|_| "[]".to_string()),
        "xls" => to_excel_xml(&headers, &rows),
        _ => to_csv(&headers, &rows),
    };

    let mut local_path: Option<String> = None;
    if save_to_disk {
        let base_dir: PathBuf = dirs::download_dir()
            .or_else(|| std::env::current_dir().ok())
            .unwrap_or_else(std::env::temp_dir);
        let full_path = base_dir.join(&filename);
        std::fs::write(&full_path, content.as_bytes())
            .map_err(|e| format!("Failed writing export file '{}': {}", full_path.display(), e))?;
        local_path = Some(full_path.to_string_lossy().to_string());
    }

    let inline_content = if content.len() <= MAX_INLINE_ARTIFACT_BYTES {
        Some(content)
    } else {
        None
    };

    let mut artifact = json!({
        "filename": filename,
        "format": canonical_fmt,
        "mimeType": mime,
        "rowCount": row_count,
        "rows": preview_rows,
    });

    if let Some(obj) = artifact.as_object_mut() {
        if let Some(c) = inline_content {
            obj.insert("content".to_string(), json!(c));
        }
        if let Some(path) = local_path {
            obj.insert("localPath".to_string(), json!(path));
        }
    }

    Ok((artifact, preview_rows))
}
