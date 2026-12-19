use std::collections::HashSet;

pub struct Guard {
    allowed_bins: HashSet<&'static str>,
}

impl Guard {
    pub fn new() -> Self {
        let mut allowed_bins = HashSet::new();

        allowed_bins.insert("google-chrome");
        allowed_bins.insert("google-chrome.exe");
        allowed_bins.insert("chrome");
        allowed_bins.insert("chrome.exe");
        allowed_bins.insert("firefox");
        allowed_bins.insert("firefox.exe");
        allowed_bins.insert("xdg-open");
        allowed_bins.insert("code");
        allowed_bins.insert("code.cmd");
        allowed_bins.insert("ls");
        allowed_bins.insert("dir");

        Guard { allowed_bins }
    }

    pub fn validate_app(&self, app: &str) -> Result<(), String> {
        if self.allowed_bins.contains(app) {
            Ok(())
        } else if app.to_ascii_lowercase().contains("python") {
            Err(format!(
                "binary not allowed: {}. Tip: use utility 'exportData' instead of python scripts to export scraped data to CSV/Excel.",
                app
            ))
        } else {
            Err(format!("binary not allowed: {}", app))
        }
    }

    pub fn validate_args(&self, app: &str, args: &[String]) -> Result<Vec<String>, String> {
        // First apply generic sanitization
        let clean = self.sanitize_args(args)?;

        match app {
            "ls" | "dir" => self.validate_ls(&clean),
            "xdg-open" => self.validate_url(&clean),
            "google-chrome" | "google-chrome.exe" | "chrome" | "chrome.exe" => self.validate_url(&clean),
            "firefox" | "firefox.exe" => self.validate_url(&clean),
            "code" | "code.cmd" => self.validate_code(&clean),
            _ => Err("no validation rule for app".into()),
        }
    }

    fn sanitize_args(&self, args: &[String]) -> Result<Vec<String>, String> {
        let mut clean = Vec::new();

        const MAX_ARGS: usize = 10;
        if args.len() > MAX_ARGS {
            return Err(format!("too many arguments: {}", args.len()));
        }

        const UNSAFE_CHARS: &[char] = &[';', '&', '|', '>', '<', '$', '`'];

        for arg in args {
            if arg.chars().any(|c| UNSAFE_CHARS.contains(&c)) {
                return Err(format!("unsafe argument detected: {}", arg));
            }

            if arg.len() > 256 {
                return Err("argument too long".into());
            }

            clean.push(arg.clone());
        }

        Ok(clean)
    }

    fn validate_ls(&self, args: &[String]) -> Result<Vec<String>, String> {
        let allowed_flags = ["-l", "-a", "-la", "-al"];

        for arg in args {
            if !allowed_flags.contains(&arg.as_str()) {
                return Err(format!("invalid ls arg: {}", arg));
            }
        }

        Ok(args.to_vec())
    }

    fn validate_url(&self, args: &[String]) -> Result<Vec<String>, String> {
        if args.is_empty() {
            return Ok(args.to_vec());
        }

        if args.len() != 1 {
            return Err("only one URL allowed".into());
        }

        let url = &args[0];

        if !(url.starts_with("https://") || url.starts_with("http://")) {
            return Err("only http/https URLs allowed".into());
        }

        if url.contains("..") || url.contains("file://") {
            return Err("invalid URL".into());
        }

        Ok(args.to_vec())
    }

    fn validate_code(&self, args: &[String]) -> Result<Vec<String>, String> {
        if args.is_empty() {
            return Ok(args.to_vec());
        }

        if args.len() != 1 {
            return Err("only one path allowed".into());
        }

        let path = &args[0];

        if path.contains("..") {
            return Err("path traversal detected".into());
        }

        if path.starts_with("/") || path.starts_with("./") {
            return Ok(args.to_vec());
        }

        // Support Windows absolute paths (e.g., C:\path or D:/path)
        if cfg!(target_os = "windows") && (path.contains(":\\") || path.contains(":/")) {
            return Ok(args.to_vec());
        }

        Err("invalid path".into())
    }
}
