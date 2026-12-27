use serde::{Deserialize, Serialize};
use serde_json::Value;
use std::{
    fs,
    io::Write,
    path::{Path, PathBuf},
};

#[derive(Debug, Deserialize, Serialize)]
#[serde(rename_all = "camelCase", deny_unknown_fields)]
pub(crate) struct Promotion {
    group_id: String,
    featured: Option<[String; 3]>,
}

// Only a binary running in its own checkout may update the source default.
// Distributed builds already carry that default in the compiled UI.
fn location(saves: &Path) -> PathBuf {
    let manifest = Path::new(env!("CARGO_MANIFEST_DIR"));
    if let (Ok(exe), Ok(project)) = (std::env::current_exe(), dunce::canonicalize(manifest)) {
        if exe.starts_with(&project) {
            return project
                .parent()
                .unwrap()
                .join("data/promotional-banner.json");
        }
    }
    saves.with_file_name("promotional-banner.json")
}

impl Promotion {
    fn valid(&self) -> bool {
        let banners: Value = serde_json::from_str(include_str!("../../data/banners.json")).unwrap();
        let economy: Value = serde_json::from_str(include_str!("../../data/economy.json")).unwrap();
        let base = &banners[0];
        let Some(group) = base["rateUpRotation"]["groups"]
            .as_array()
            .unwrap()
            .iter()
            .find(|g| g["id"] == self.group_id)
        else {
            return false;
        };
        let Some(ids) = &self.featured else {
            return true;
        };
        ids.iter().enumerate().all(|(i, id)| {
            !ids[..i].contains(id)
                && base["characterPool"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .any(|v| v == id)
                && !economy[0]["starterCharacters"]
                    .as_array()
                    .unwrap()
                    .iter()
                    .any(|v| v == id)
                && !group["excluded"]
                    .as_array()
                    .is_some_and(|list| list.iter().any(|v| v == id))
        })
    }
}

pub(crate) fn read(saves: &Path) -> Option<Promotion> {
    let path = location(saves);
    let meta = path.symlink_metadata().ok()?;
    if !meta.is_file() || meta.len() > 4096 {
        return None;
    }
    serde_json::from_slice::<Promotion>(&fs::read(path).ok()?)
        .ok()
        .filter(Promotion::valid)
}

pub(crate) fn write(saves: &Path, config: Promotion) -> Result<(), String> {
    if !config.valid() {
        return Err("Cấu hình Chiêu Mộ không hợp lệ.".into());
    }
    let path = location(saves);
    let temp = path.with_extension("json.tmp");
    let mut file = fs::OpenOptions::new()
        .write(true)
        .create_new(true)
        .open(&temp)
        .map_err(|e| e.to_string())?;
    let result = (|| {
        writeln!(file, "{}", serde_json::to_string_pretty(&config).unwrap())?;
        file.sync_all()?;
        drop(file);
        fs::rename(&temp, path)
    })();
    if result.is_err() {
        let _ = fs::remove_file(&temp);
    }
    result.map_err(|e: std::io::Error| e.to_string())
}

#[cfg(test)]
mod tests {
    use super::*;
    #[test]
    fn only_known_groups_and_three_distinct_eligible_characters() {
        let mut cfg: Promotion =
            serde_json::from_str(include_str!("../../data/promotional-banner.json")).unwrap();
        assert!(cfg.valid());
        cfg.group_id = "moon".into();
        cfg.featured = Some(["luna".into(), "bianca".into(), "flynn".into()]);
        assert!(cfg.valid());
        cfg.group_id = "nobles".into();
        assert!(!cfg.valid());
        cfg.featured = Some(["luna".into(), "luna".into(), "flynn".into()]);
        assert!(!cfg.valid());
        cfg.featured = None;
        cfg.group_id = "unknown".into();
        assert!(!cfg.valid());
    }
}
