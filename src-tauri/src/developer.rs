use serde::Deserialize;
use std::{ffi::OsStr, fs::File, io::Read, path::Path};

const MAX_CONFIG_BYTES: u64 = 64 * 1024;

#[derive(Deserialize)]
struct DeveloperFile {
    save_ids: Vec<String>,
}

#[derive(Deserialize)]
struct SaveIdentity {
    save_id: String,
}

fn valid_save_id(id: &str) -> bool {
    id.len() == 36 && id.bytes().enumerate().all(|(index, value)| match index {
        8 | 13 | 18 | 23 => value == b'-',
        14 => value == b'4',
        19 => matches!(value, b'8' | b'9' | b'a' | b'b'),
        _ => value.is_ascii_digit() || matches!(value, b'a'..=b'f'),
    })
}

pub(crate) fn access(path: Option<&OsStr>, saved_text: Option<&str>, requested_id: &str) -> bool {
    let Some(path) = path.map(Path::new).filter(|path| path.is_absolute() && path.is_file()) else {
        return false;
    };
    if !valid_save_id(requested_id) {
        return false;
    }
    let Some(identity) = saved_text.and_then(|text| {
        serde_json::from_str::<SaveIdentity>(text.trim_start_matches('\u{feff}')).ok()
    }) else {
        return false;
    };
    if identity.save_id != requested_id {
        return false;
    }

    let Ok(file) = File::open(path) else { return false };
    let mut text = String::new();
    if file.take(MAX_CONFIG_BYTES + 1).read_to_string(&mut text).is_err()
        || text.len() as u64 > MAX_CONFIG_BYTES
    {
        return false;
    }
    serde_json::from_str::<DeveloperFile>(text.trim_start_matches('\u{feff}')).is_ok_and(|config| {
        config.save_ids.iter().all(|id| valid_save_id(id))
            && config.save_ids.iter().any(|id| id == requested_id)
    })
}

#[cfg(test)]
mod tests {
    use super::*;
    use serde_json::json;
    use std::fs;

    #[test]
    fn only_a_listed_id_on_the_current_save_enables_access() {
        let folder = tempfile::tempdir().unwrap();
        let path = folder.path().join("developer.json");
        let listed = "00000000-0000-4000-8000-000000000001";
        let other = "00000000-0000-4000-8000-000000000002";
        let current = json!({"version": 7, "save_id": listed}).to_string();
        let different = json!({"version": 7, "save_id": other}).to_string();
        let file = Some(path.as_os_str());
        assert!(!access(file, Some(&current), listed));
        fs::write(&path, json!({"save_ids": [listed]}).to_string()).unwrap();
        assert!(access(file, Some(&current), listed));
        assert!(!access(None, Some(&current), listed));
        assert!(!access(file, Some(&different), listed));
        assert!(!access(file, Some(&different), other));
        fs::write(&path, "{invalid}").unwrap();
        assert!(!access(file, Some(&current), listed));
    }
}
