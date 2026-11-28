use std::collections::{HashMap, HashSet};
use std::io::{self, Read};
use std::path::{Component, Path, PathBuf};

const MAX_EXPANDED_BYTES: u64 = 1024 * 1024 * 1024;
const MAX_FILE_BYTES: u64 = 256 * 1024 * 1024;
const MAX_ENTRIES: usize = 50_000;
const MAX_EXTENSION_BYTES: u64 = 16 * 1024;

struct LimitedReader<R> {
    inner: R,
    remaining: u64,
}

impl<R: Read> Read for LimitedReader<R> {
    fn read(&mut self, buffer: &mut [u8]) -> io::Result<usize> {
        if buffer.is_empty() {
            return Ok(0);
        }
        if self.remaining == 0 {
            let mut probe = [0_u8; 1];
            return if self.inner.read(&mut probe)? == 0 {
                Ok(0)
            } else {
                Err(io::Error::other(
                    "Update archive expanded size exceeds limit",
                ))
            };
        }
        let limit = buffer.len().min(self.remaining as usize);
        let count = self.inner.read(&mut buffer[..limit])?;
        self.remaining -= count as u64;
        Ok(count)
    }
}

pub(crate) fn validate_update_archive(bytes: &[u8], platform: &str) -> Result<(), String> {
    if platform == "macos" || (platform == "linux" && bytes.starts_with(&[0x1f, 0x8b])) {
        validate_tar(
            bytes,
            platform,
            MAX_EXPANDED_BYTES,
            MAX_FILE_BYTES,
            MAX_ENTRIES,
        )
    } else if platform == "windows" && bytes.starts_with(b"PK") {
        validate_windows_zip(bytes, MAX_EXPANDED_BYTES, MAX_FILE_BYTES, MAX_ENTRIES)
    } else {
        Ok(())
    }
}

fn windows_zip_path(name: &str) -> Result<PathBuf, String> {
    if name.contains('\\')
        || name
            .chars()
            .any(|character| character.is_control() || "<>:\"|?*".contains(character))
        || name.split('/').any(|part| part == "." || part == "..")
    {
        return Err("Update ZIP contains an unsafe Windows path".into());
    }
    let path = archive_path(Path::new(name))?;
    for component in path.components() {
        let name = component
            .as_os_str()
            .to_str()
            .ok_or("Invalid update ZIP path")?;
        let stem = name.split('.').next().unwrap_or("").to_ascii_uppercase();
        if name.ends_with([' ', '.'])
            || matches!(
                stem.as_str(),
                "CON" | "PRN" | "AUX" | "NUL" | "CONIN$" | "CONOUT$"
            )
            || (stem.len() == 4
                && (stem.starts_with("COM") || stem.starts_with("LPT"))
                && matches!(stem.as_bytes()[3], b'1'..=b'9'))
        {
            return Err("Update ZIP contains a reserved Windows path".into());
        }
    }
    Ok(path)
}

fn validate_windows_zip(
    bytes: &[u8],
    expanded_limit: u64,
    file_limit: u64,
    entry_limit: usize,
) -> Result<(), String> {
    let start = bytes.len().saturating_sub(65_557);
    let end = (start..bytes.len().saturating_sub(21))
        .rev()
        .find(|offset| {
            bytes[*offset..].starts_with(b"PK\x05\x06")
                && *offset
                    + 22
                    + u16::from_le_bytes([bytes[*offset + 20], bytes[*offset + 21]]) as usize
                    == bytes.len()
        })
        .ok_or("Invalid update ZIP directory")?;
    let entries = u16::from_le_bytes([bytes[end + 10], bytes[end + 11]]) as usize;
    let directory_size = u32::from_le_bytes(bytes[end + 12..end + 16].try_into().unwrap());
    let directory_offset = u32::from_le_bytes(bytes[end + 16..end + 20].try_into().unwrap());
    if entries == u16::MAX as usize || entries > entry_limit || directory_size > 4 * 1024 * 1024 {
        return Err("Update ZIP directory exceeds its limits".into());
    }
    if bytes[end + 4..end + 8] != [0, 0, 0, 0]
        || bytes[end + 8..end + 10] != bytes[end + 10..end + 12]
    {
        return Err("Multi-disk update ZIP is unsupported".into());
    }
    if directory_offset as u64 + directory_size as u64 != end as u64
        || (directory_size as usize) < entries.saturating_mul(46)
    {
        return Err("Update ZIP directory bounds are inconsistent".into());
    }
    let mut archive =
        zip::ZipArchive::new(io::Cursor::new(bytes)).map_err(|_| "Invalid update ZIP")?;
    if archive.len() > entry_limit || archive.len() != entries {
        return Err("Update ZIP entry count is invalid".into());
    }
    let mut paths = HashSet::new();
    let mut files = HashSet::new();
    let mut total = 0_u64;
    let mut installers = 0;
    for index in 0..archive.len() {
        let mut entry = archive
            .by_index(index)
            .map_err(|_| "Invalid update ZIP entry")?;
        let name = entry.name().map_err(|_| "Invalid update ZIP file name")?;
        let path = windows_zip_path(&name)?;
        let key = path.to_string_lossy().to_lowercase();
        if !paths.insert(key.clone()) || entry.encrypted() || entry.is_symlink() {
            return Err("Update ZIP contains duplicate, encrypted or linked entries".into());
        }
        let kind = entry.unix_mode().unwrap_or(0) & 0o170000;
        if kind != 0 && kind != 0o100000 && kind != 0o040000 {
            return Err("Update ZIP contains a special file".into());
        }
        if entry.size() > file_limit || entry.size() > expanded_limit.saturating_sub(total) {
            return Err("Update ZIP expanded size exceeds limit".into());
        }
        if entry.is_file() {
            files.insert(key);
            if path.components().count() == 1
                && matches!(
                    path.extension().and_then(|extension| extension.to_str()),
                    Some("exe" | "msi")
                )
            {
                installers += 1;
            }
        }
        let mut bounded = LimitedReader {
            inner: &mut entry,
            remaining: file_limit.min(expanded_limit.saturating_sub(total)),
        };
        let read = io::copy(&mut bounded, &mut io::sink())
            .map_err(|_| "Invalid or oversized update ZIP content")?;
        if read != entry.size() {
            return Err("Update ZIP entry size mismatch".into());
        }
        total += read;
    }
    for path in &paths {
        for ancestor in Path::new(path).ancestors().skip(1) {
            if files.contains(ancestor.to_string_lossy().as_ref()) {
                return Err("Update ZIP entry traverses a file".into());
            }
        }
    }
    if installers != 1 {
        return Err("Update ZIP requires exactly one root installer".into());
    }
    Ok(())
}

fn archive_path(path: &Path) -> Result<PathBuf, String> {
    if path.as_os_str().len() > 4096 {
        return Err("Update archive path exceeds limit".into());
    }
    if path.components().count() > 64 {
        return Err("Update archive path depth exceeds limit".into());
    }
    let mut normalized = PathBuf::new();
    for component in path.components() {
        match component {
            Component::Normal(name) => normalized.push(name),
            Component::CurDir => {}
            _ => return Err("Update archive path escapes its root".into()),
        }
    }
    if normalized.as_os_str().is_empty() {
        return Err("Update archive contains an empty path".into());
    }
    Ok(normalized)
}

fn link_target(path: &Path, target: &Path, hard_link: bool) -> Result<PathBuf, String> {
    let mut resolved = if hard_link {
        PathBuf::new()
    } else {
        path.parent().unwrap_or(Path::new("")).to_path_buf()
    };
    for component in target.components() {
        match component {
            Component::Normal(name) => resolved.push(name),
            Component::CurDir => {}
            Component::ParentDir => {
                if !resolved.pop() {
                    return Err("Update archive link escapes its root".into());
                }
            }
            _ => return Err("Update archive link has an absolute target".into()),
        }
    }
    if resolved.components().next() != path.components().next() {
        return Err("Update archive link escapes its bundle".into());
    }
    Ok(resolved)
}

fn validate_tar(
    bytes: &[u8],
    platform: &str,
    expanded_limit: u64,
    file_limit: u64,
    entry_limit: usize,
) -> Result<(), String> {
    let reader = || LimitedReader {
        inner: flate2::read::GzDecoder::new(bytes),
        remaining: expanded_limit,
    };
    let mut raw_archive = tar::Archive::new(reader());
    let mut raw_count = 0;
    for entry in raw_archive
        .entries()
        .map_err(|_| "Invalid update archive")?
        .raw(true)
    {
        let entry = entry.map_err(|_| "Invalid update archive header")?;
        raw_count += 1;
        if raw_count > entry_limit {
            return Err("Update archive has too many entries".into());
        }
        let kind = entry.header().entry_type();
        if kind.is_gnu_sparse() {
            return Err("Update archive sparse files are unsupported".into());
        }
        if (kind.is_gnu_longname() || kind.is_gnu_longlink() || kind.is_pax_local_extensions())
            && entry.size() > MAX_EXTENSION_BYTES
        {
            return Err("Update archive extension exceeds limit".into());
        }
        if kind.is_pax_global_extensions() {
            return Err("Update archive global extensions are unsupported".into());
        }
    }
    let mut archive = tar::Archive::new(reader());
    let mut paths = HashSet::new();
    let mut regular_files = HashSet::new();
    let mut links = HashMap::new();
    let mut root = None;
    let mut count = 0;
    for entry in archive.entries().map_err(|_| "Invalid update archive")? {
        let mut entry = entry.map_err(|_| "Invalid update archive entry")?;
        count += 1;
        if count > entry_limit {
            return Err("Update archive has too many entries".into());
        }
        let path = archive_path(&entry.path().map_err(|_| "Invalid update archive path")?)?;
        let first = path.components().next().unwrap().as_os_str().to_owned();
        if platform == "macos" {
            if Path::new(&first)
                .extension()
                .and_then(|extension| extension.to_str())
                != Some("app")
            {
                return Err("Update archive must contain an application bundle".into());
            }
            if root.as_ref().is_some_and(|existing| existing != &first) {
                return Err("Update archive contains multiple bundle roots".into());
            }
            root = Some(first);
        }
        if !paths.insert(path.clone()) {
            return Err("Update archive contains duplicate paths".into());
        }
        let kind = entry.header().entry_type();
        if kind.is_symlink() || kind.is_hard_link() {
            let target = entry
                .link_name()
                .map_err(|_| "Invalid update link")?
                .ok_or("Update archive link is missing a target")?;
            if target.as_os_str().len() > 4096 {
                return Err("Update archive link target exceeds limit".into());
            }
            links.insert(
                path.clone(),
                link_target(&path, &target, kind.is_hard_link())?,
            );
        } else if kind.is_file() {
            if entry.size() > file_limit {
                return Err("Update archive file exceeds size limit".into());
            }
            regular_files.insert(path.clone());
        } else if !kind.is_dir() {
            return Err("Update archive contains an unsupported file type".into());
        }
        io::copy(&mut entry, &mut io::sink()).map_err(|_| "Invalid or oversized update archive")?;
    }
    let mut directories = HashSet::new();
    for path in &paths {
        for ancestor in path.ancestors().skip(1) {
            directories.insert(ancestor.to_path_buf());
            if links.contains_key(ancestor) || regular_files.contains(ancestor) {
                return Err("Update archive entry traverses a link or file".into());
            }
        }
    }
    for target in links.values() {
        let mut resolved = target.clone();
        let mut visited = HashSet::new();
        loop {
            if visited.len() >= 64 {
                return Err("Update archive link resolution exceeds limit".into());
            }
            if !visited.insert(resolved.clone()) {
                return Err("Update archive contains cyclic links".into());
            }
            if let Some(destination) = links.get(&resolved) {
                resolved = destination.clone();
                continue;
            }
            if let Some(ancestor) = resolved
                .ancestors()
                .skip(1)
                .find(|ancestor| links.contains_key(*ancestor))
            {
                let suffix = resolved.strip_prefix(ancestor).unwrap();
                resolved = links.get(ancestor).unwrap().join(suffix);
                continue;
            }
            if !paths.contains(&resolved) && !directories.contains(&resolved) {
                return Err("Update archive contains a dangling link".into());
            }
            break;
        }
    }
    io::copy(&mut archive.into_inner(), &mut io::sink())
        .map_err(|_| "Invalid or oversized update archive trailer")?;
    if platform == "macos" {
        let root = root.ok_or("Update archive is empty")?;
        let contents = PathBuf::from(root).join("Contents");
        if !regular_files.contains(&contents.join("Info.plist"))
            || !regular_files
                .iter()
                .any(|path| path.starts_with(contents.join("MacOS")))
        {
            return Err("Update archive is missing application contents".into());
        }
    } else if !regular_files
        .iter()
        .any(|path| path.extension().and_then(|extension| extension.to_str()) == Some("AppImage"))
    {
        return Err("Update archive is missing an AppImage".into());
    }
    Ok(())
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn windows_zip_cannot_bypass_archive_validation() {
        assert!(validate_update_archive(b"PK\x03\x04invalid archive", "windows").is_err());
    }

    fn zip_fixture(entries: &[(&str, &[u8])], linked: bool) -> Vec<u8> {
        use std::io::Write;
        let mut archive = zip::ZipWriter::new(io::Cursor::new(Vec::new()));
        let options = zip::write::SimpleFileOptions::default()
            .compression_method(zip::CompressionMethod::Stored);
        for (name, data) in entries {
            archive.start_file(*name, options).unwrap();
            archive.write_all(data).unwrap();
        }
        if linked {
            archive.add_symlink("linked", "setup.exe", options).unwrap();
        }
        archive.finish().unwrap().into_inner()
    }

    #[test]
    fn accepts_stored_windows_zip_with_one_root_installer() {
        for installer in ["setup.exe", "setup.msi"] {
            let bytes = zip_fixture(
                &[
                    (installer, b"synthetic installer"),
                    ("docs/readme.txt", b"readme"),
                ],
                false,
            );
            assert!(validate_update_archive(&bytes, "windows").is_ok());
        }
    }

    #[test]
    fn rejects_windows_paths_links_and_ambiguous_installers() {
        for name in [
            "../escape",
            "/absolute",
            "C:/escape",
            "dir\\escape",
            "file:stream",
            "CON",
            "aux.txt",
            "LPT1.txt",
            "trailing.",
            "trailing ",
        ] {
            let bytes = zip_fixture(&[("setup.exe", b"installer"), (name, b"unsafe")], false);
            assert!(
                validate_update_archive(&bytes, "windows").is_err(),
                "{name}"
            );
        }
        for entries in [
            vec![
                ("setup.exe", b"one".as_slice()),
                ("setup.msi", b"two".as_slice()),
            ],
            vec![("nested/setup.exe", b"nested".as_slice())],
            vec![
                ("setup.exe", b"one".as_slice()),
                ("SETUP.EXE", b"two".as_slice()),
            ],
            vec![
                ("setup.exe", b"one".as_slice()),
                ("dir", b"file".as_slice()),
                ("dir/child", b"child".as_slice()),
            ],
        ] {
            assert!(validate_update_archive(&zip_fixture(&entries, false), "windows").is_err());
        }
        assert!(validate_update_archive(
            &zip_fixture(&[("setup.exe", b"installer")], true),
            "windows"
        )
        .is_err());
    }

    #[test]
    fn windows_zip_checks_declared_and_actual_budgets_and_crc() {
        let bytes = zip_fixture(&[("setup.exe", b"installer"), ("readme", b"readme")], false);
        assert!(validate_windows_zip(&bytes, 1024, 1024, 10).is_ok());
        assert!(validate_windows_zip(&bytes, 8, 1024, 10).is_err());
        assert!(validate_windows_zip(&bytes, 1024, 8, 10).is_err());
        assert!(validate_windows_zip(&bytes, 1024, 1024, 1).is_err());
        let mut corrupt = bytes;
        let offset = corrupt
            .windows(9)
            .position(|part| part == b"installer")
            .unwrap();
        corrupt[offset] ^= 1;
        assert!(validate_update_archive(&corrupt, "windows").is_err());
    }

    #[test]
    fn rejects_windows_zip_directory_limits_and_inconsistent_offsets() {
        let bytes = zip_fixture(&[("setup.exe", b"installer")], false);
        let end = bytes.len() - 22;
        for (offset, replacement) in [
            (end + 10, vec![0xff, 0xff]),
            (end + 12, vec![0xff, 0xff, 0xff, 0x7f]),
            (end + 16, vec![0, 0, 0, 0]),
            (end + 4, vec![1, 0]),
        ] {
            let mut malformed = bytes.clone();
            malformed[offset..offset + replacement.len()].copy_from_slice(&replacement);
            assert!(validate_update_archive(&malformed, "windows").is_err());
        }
    }

    #[test]
    fn local_application_bundle_passes_archive_preflight_when_requested() {
        let Ok(path) = std::env::var("OPENTYPELESS_ARCHIVE_TEST_BUNDLE") else {
            return;
        };
        let path = Path::new(&path);
        assert!(path.is_dir());
        let mut archive = tar::Builder::new(flate2::write::GzEncoder::new(
            Vec::new(),
            flate2::Compression::fast(),
        ));
        archive.follow_symlinks(false);
        archive
            .append_dir_all(path.file_name().unwrap(), path)
            .unwrap();
        let bytes = archive.into_inner().unwrap().finish().unwrap();
        assert!(validate_update_archive(&bytes, "macos").is_ok());
    }

    fn fixture(extra: &[(&str, tar::EntryType, &str, &[u8])]) -> Vec<u8> {
        let mut archive = tar::Builder::new(flate2::write::GzEncoder::new(
            Vec::new(),
            flate2::Compression::default(),
        ));
        for (path, kind, target, data) in [
            (
                "Example.app/Contents/Info.plist",
                tar::EntryType::Regular,
                "",
                b"plist".as_slice(),
            ),
            (
                "Example.app/Contents/MacOS/example",
                tar::EntryType::Regular,
                "",
                b"binary".as_slice(),
            ),
        ]
        .into_iter()
        .chain(extra.iter().copied())
        {
            let mut header = tar::Header::new_gnu();
            header.set_entry_type(kind);
            header.set_mode(0o755);
            header.set_size(data.len() as u64);
            if !target.is_empty() {
                header.set_link_name(target).unwrap();
            }
            header.set_cksum();
            archive.append_data(&mut header, path, data).unwrap();
        }
        archive.into_inner().unwrap().finish().unwrap()
    }

    #[test]
    fn accepts_normal_bundle_and_framework_style_internal_links() {
        let bytes = fixture(&[
            (
                "Example.app/Contents/Frameworks/Demo/Versions/A/Demo",
                tar::EntryType::Regular,
                "",
                b"framework",
            ),
            (
                "Example.app/Contents/Frameworks/Demo/Versions/Current",
                tar::EntryType::Symlink,
                "A",
                b"",
            ),
            (
                "Example.app/Contents/Frameworks/Demo/Demo",
                tar::EntryType::Symlink,
                "Versions/Current/Demo",
                b"",
            ),
        ]);
        assert!(validate_update_archive(&bytes, "macos").is_ok());
    }

    #[test]
    fn rejects_expansion_file_and_entry_budget_overflow() {
        let bytes = fixture(&[]);
        assert!(validate_tar(&bytes, "macos", 64, 1024, 10).is_err());
        assert!(validate_tar(&bytes, "macos", 8192, 4, 10).is_err());
        assert!(validate_tar(&bytes, "macos", 8192, 1024, 1).is_err());
    }

    #[test]
    fn rejects_unsafe_links_duplicates_and_special_files() {
        for extra in [
            vec![(
                "Example.app/escape",
                tar::EntryType::Symlink,
                "../../outside",
                b"".as_slice(),
            )],
            vec![(
                "Example.app/escape",
                tar::EntryType::Symlink,
                "/tmp/outside",
                b"".as_slice(),
            )],
            vec![(
                "Example.app/Contents/Info.plist",
                tar::EntryType::Regular,
                "",
                b"duplicate".as_slice(),
            )],
            vec![("Example.app/pipe", tar::EntryType::Fifo, "", b"".as_slice())],
            vec![
                (
                    "Example.app/link",
                    tar::EntryType::Symlink,
                    "Contents",
                    b"".as_slice(),
                ),
                (
                    "Example.app/link/file",
                    tar::EntryType::Regular,
                    "",
                    b"payload".as_slice(),
                ),
            ],
            vec![
                (
                    "Example.app/first",
                    tar::EntryType::Symlink,
                    "second",
                    b"".as_slice(),
                ),
                (
                    "Example.app/second",
                    tar::EntryType::Symlink,
                    "first",
                    b"".as_slice(),
                ),
            ],
        ] {
            assert!(validate_update_archive(&fixture(&extra), "macos").is_err());
        }
    }

    #[test]
    fn rejects_invalid_roots_missing_contents_and_corrupt_gzip() {
        assert!(validate_update_archive(b"not gzip", "macos").is_err());
        assert!(validate_update_archive(
            &fixture(&[("Other.app/file", tar::EntryType::Regular, "", b"other"),]),
            "macos"
        )
        .is_err());
        let mut bytes = fixture(&[]);
        let last = bytes.len() - 5;
        bytes[last] ^= 0xff;
        assert!(validate_update_archive(&bytes, "macos").is_err());
        assert!(archive_path(Path::new("../outside")).is_err());
        assert!(archive_path(Path::new("/outside")).is_err());
    }

    #[test]
    fn accepts_linux_appimage_archive_and_rejects_archive_without_appimage() {
        let bytes = fixture(&[(
            "Example.AppImage",
            tar::EntryType::Regular,
            "",
            b"synthetic AppImage",
        )]);
        assert!(validate_update_archive(&bytes, "linux").is_ok());
        assert!(validate_update_archive(&fixture(&[]), "linux").is_err());
    }

    #[test]
    fn rejects_empty_bundle_and_oversized_extension_before_parsed_entry_allocation() {
        let empty = tar::Builder::new(flate2::write::GzEncoder::new(
            Vec::new(),
            flate2::Compression::default(),
        ))
        .into_inner()
        .unwrap()
        .finish()
        .unwrap();
        assert!(validate_update_archive(&empty, "macos").is_err());
        let extension = vec![b'x'; MAX_EXTENSION_BYTES as usize + 1];
        let bytes = fixture(&[("extension", tar::EntryType::GNULongName, "", &extension)]);
        assert!(validate_update_archive(&bytes, "macos")
            .unwrap_err()
            .contains("extension exceeds"));
    }
}
