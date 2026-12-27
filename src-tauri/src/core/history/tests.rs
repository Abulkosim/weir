use super::*;
use crate::core::{
    outage::Causes,
    speedtest::{IdleLatency, Speed},
};

const DAY: u64 = 24 * 60 * 60 * 1000;
const NOW: u64 = 400 * DAY;

fn report(at_ms: u64, down: f64) -> Report {
    let speed = |mbps| Speed {
        mbps,
        p10: mbps,
        p90: mbps,
        varied: false,
        capped: false,
        ramped_slowly: false,
        rough: false,
        loaded_ms: Some(40.0),
    };
    Report {
        started_at_ms: at_ms,
        duration_ms: 15_000,
        provider: "Cloudflare".into(),
        colo: Some("FRA".into()),
        latency: Some(IdleLatency {
            median_ms: 12.0,
            jitter_ms: Some(1.5),
            answered: 19,
            sent: 19,
        }),
        download: speed(down),
        upload: Some(speed(down / 10.0)),
        upload_error: None,
        bytes_used: 200_000_000,
        scheduled: false,
    }
}

fn result(at_ms: u64, down: f64) -> Entry {
    Entry::Result {
        report: Box::new(report(at_ms, down)),
    }
}

#[test]
fn parse_reads_what_to_text_writes() {
    let entries = vec![result(DAY, 100.0), result(2 * DAY, 200.0)];
    let text = to_text(&entries).unwrap();
    assert_eq!(parse(&text), Some((entries, 0)));
    assert_eq!(
        parse(r#"{"entries":[{"kind":"result"}]}"#),
        Some((vec![], 1))
    );
    assert_eq!(parse("[]"), None);
    assert_eq!(parse("not json"), None);
}

#[test]
fn speeds_keep_every_bit_through_a_save() {
    let text = to_text(&[result(DAY, 100.0)]).unwrap().replacen(
        "100.0",
        "100.03333333333333333333333333",
        1,
    );
    let (entries, _) = parse(&text).unwrap();
    assert_eq!(parse(&to_text(&entries).unwrap()), Some((entries, 0)));
}

#[test]
fn saves_and_loads_every_entry_in_order() {
    let directory = tempfile::tempdir().unwrap();
    let path = directory.path().join("history.json");
    let (mut history, recovery) = History::load(path.clone(), NOW);
    assert!(history.is_empty() && recovery.is_none());
    history.push(result(NOW - 2 * DAY, 300.0), NOW).unwrap();
    history
        .push(
            Entry::Failed {
                at_ms: NOW - DAY,
                error: TestError::Stalled,
            },
            NOW,
        )
        .unwrap();
    history.push(result(NOW - 3 * DAY, 280.0), NOW).unwrap();
    let (loaded, recovery) = History::load(path.clone(), NOW);
    assert_eq!(recovery, None);
    assert_eq!(loaded.entries(), history.entries());
    assert_eq!(loaded.entries()[0].at_ms(), NOW - 3 * DAY);
    assert_eq!(loaded.last_report().unwrap().download.mbps, 300.0);
    assert_eq!(loaded.last_failure(), Some((NOW - DAY, TestError::Stalled)));
    assert!(!path.with_extension("json.tmp").exists());
}

#[test]
fn keeps_one_year_and_a_bounded_count() {
    let directory = tempfile::tempdir().unwrap();
    let (mut history, _) = History::load(directory.path().join("history.json"), NOW);
    history
        .push(result(NOW - RETENTION_MS - 1, 10.0), NOW)
        .unwrap();
    history
        .push(result(NOW - RETENTION_MS + DAY, 20.0), NOW)
        .unwrap();
    assert_eq!(history.len(), 1);
    for index in 0..MAX_ENTRIES as u64 + 10 {
        history.entries.push(result(NOW - DAY + index, 50.0));
    }
    history.push(result(NOW, 99.0), NOW).unwrap();
    assert_eq!(history.len(), MAX_ENTRIES);
    assert_eq!(history.last_report().unwrap().download.mbps, 99.0);
}

#[test]
fn unreadable_entries_are_skipped_and_counted() {
    let directory = tempfile::tempdir().unwrap();
    let path = directory.path().join("history.json");
    let good = serde_json::to_value(result(NOW - DAY, 120.0)).unwrap();
    let text = serde_json::json!({
        "version": 1,
        "entries": [good, {"kind": "result", "report": {"broken": true}}, {"kind": "mystery"}]
    });
    std::fs::write(&path, text.to_string()).unwrap();
    let (history, recovery) = History::load(path, NOW);
    assert_eq!(history.len(), 1);
    assert_eq!(recovery, Some(Recovery::Skipped(2)));
}

#[test]
fn corrupt_file_is_moved_aside_not_overwritten() {
    let directory = tempfile::tempdir().unwrap();
    let path = directory.path().join("history.json");
    std::fs::write(&path, "{ not json").unwrap();
    let (history, recovery) = History::load(path.clone(), NOW);
    assert!(history.is_empty());
    let Some(Recovery::BackedUp(backup)) = recovery else {
        panic!("{recovery:?}")
    };
    assert_eq!(std::fs::read_to_string(backup).unwrap(), "{ not json");
    assert!(!path.exists());
}

#[test]
fn recent_and_speeds_serve_the_popover_and_estimate() {
    let directory = tempfile::tempdir().unwrap();
    let (mut history, _) = History::load(directory.path().join("history.json"), NOW);
    for (day, down) in [(5, 100.0), (4, 110.0), (3, 90.0), (2, 120.0)] {
        history.push(result(NOW - day * DAY, down), NOW).unwrap();
    }
    history
        .push(
            Entry::Failed {
                at_ms: NOW - DAY,
                error: TestError::Offline,
            },
            NOW,
        )
        .unwrap();
    let recent = history.recent(2);
    assert!(matches!(recent[0], Entry::Failed { .. }));
    assert_eq!(recent[1].report().unwrap().download.mbps, 120.0);
    assert_eq!(
        history.speeds(3),
        vec![(110.0, 11.0), (90.0, 9.0), (120.0, 12.0)]
    );
}

#[test]
fn stored_entries_hold_no_address_or_location() {
    let text = serde_json::to_string(&result(NOW, 300.0)).unwrap();
    for field in ["ip", "city", "asn", "latitude", "longitude", "ssid"] {
        assert!(
            !text.to_lowercase().contains(&format!("\"{field}\"")),
            "{field}"
        );
    }
}

#[test]
fn failed_clear_keeps_entries_for_the_next_save() {
    let directory = tempfile::tempdir().unwrap();
    let path = directory.path().join("history.json");
    let (mut history, _) = History::load(path.clone(), NOW);
    history.push(result(NOW - DAY, 100.0), NOW).unwrap();
    let temporary = path.with_extension("json.tmp");
    std::fs::create_dir(&temporary).unwrap();
    assert!(history.clear().is_err());
    assert_eq!(history.entries(), read_only(&path));
    std::fs::remove_dir(temporary).unwrap();
    history.push(result(NOW, 200.0), NOW).unwrap();
    assert_eq!(
        read_only(&path),
        [result(NOW - DAY, 100.0), result(NOW, 200.0)]
    );
    history.clear().unwrap();
    assert!(history.is_empty());
    assert!(read_only(&path).is_empty());
}

#[test]
fn newer_file_with_an_unknown_layout_is_left_in_place() {
    let directory = tempfile::tempdir().unwrap();
    let path = directory.path().join("history.json");
    let text = r#"{"version":99,"entries":{"tests":[]}}"#;
    std::fs::write(&path, text).unwrap();
    let (mut history, recovery) = History::load(path.clone(), NOW);
    assert_eq!(recovery, Some(Recovery::Newer));
    assert!(history.push(result(NOW, 100.0), NOW).is_err());
    assert_eq!(std::fs::read_to_string(path).unwrap(), text);
}

#[test]
fn newer_file_is_read_but_never_overwritten() {
    let directory = tempfile::tempdir().unwrap();
    let path = directory.path().join("history.json");
    let text =
        r#"{"version":99,"entries":[{"kind":"outage","startMs":1,"endMs":2},{"kind":"future"}]}"#;
    std::fs::write(&path, text).unwrap();
    let (mut history, recovery) = History::load(path.clone(), 3);
    assert_eq!(recovery, Some(Recovery::Newer));
    assert_eq!(history.len(), 1);
    assert!(history.push(result(3, 100.0), 3).is_err());
    assert_eq!(std::fs::read_to_string(&path).unwrap(), text);
}

#[test]
fn file_that_cannot_be_opened_is_left_alone() {
    let directory = tempfile::tempdir().unwrap();
    let path = directory.path().join("history.json");
    std::fs::create_dir(&path).unwrap();
    let (mut history, recovery) = History::load(path.clone(), NOW);
    assert_eq!(recovery, Some(Recovery::Unopened));
    assert!(history.push(result(NOW, 100.0), NOW).is_err());
    assert!(path.is_dir());
}

fn outage(start_ms: u64, causes: Causes) -> Entry {
    Entry::Outage {
        start_ms,
        end_ms: start_ms + 7 * 60_000,
        causes,
    }
}

#[test]
fn outages_from_before_causes_load_without_one() {
    let text = r#"{"version":1,"entries":[{"kind":"outage","startMs":1,"endMs":2}]}"#;
    assert_eq!(
        parse(text),
        Some((
            vec![Entry::Outage {
                start_ms: 1,
                end_ms: 2,
                causes: Causes::default()
            }],
            0
        ))
    );
}

#[test]
fn causes_with_missing_or_unknown_counts_still_load() {
    let text = r#"{"version":1,"entries":[{"kind":"outage","startMs":1,"endMs":2,"causes":{"router":2,"vpn":4}}]}"#;
    let (entries, skipped) = parse(text).unwrap();
    assert_eq!(skipped, 0);
    assert_eq!(
        entries,
        [Entry::Outage {
            start_ms: 1,
            end_ms: 2,
            causes: Causes {
                router: 2,
                ..Causes::default()
            }
        }]
    );
    let saved = to_text(&[outage(DAY, Causes::default())]).unwrap();
    assert!(saved.contains(r#""causes":{"noNetwork":0,"router":0,"pastRouter":0,"unknown":0}"#));
}

/// Weir 0.7.3 reads files this version writes: every entry parses and the file
/// stays writable, so a downgrade loses only the causes.
#[test]
fn weir_0_7_3_reads_and_keeps_writing_new_files() {
    #[derive(Debug, Deserialize)]
    #[serde(tag = "kind", rename_all = "camelCase")]
    #[allow(dead_code)]
    enum Entry073 {
        Result {
            report: Box<Report>,
        },
        #[serde(rename_all = "camelCase")]
        Failed {
            at_ms: u64,
            error: TestError,
        },
        #[serde(rename_all = "camelCase")]
        Outage {
            start_ms: u64,
            end_ms: u64,
        },
    }
    let entries = [
        result(DAY, 100.0),
        Entry::Failed {
            at_ms: 2 * DAY,
            error: TestError::Stalled,
        },
        outage(
            3 * DAY,
            Causes {
                router: 2,
                past_router: 5,
                ..Causes::default()
            },
        ),
    ];
    let text = to_text(&entries).unwrap();
    let raw = serde_json::from_str::<Value>(&text).unwrap()["entries"]
        .as_array()
        .unwrap()
        .clone();
    assert_eq!(raw.len(), 3);
    for value in raw {
        serde_json::from_value::<Entry073>(value.clone())
            .unwrap_or_else(|error| panic!("0.7.3 can't read {value}: {error}"));
    }
    assert!(!is_newer(&text), "0.7.3 must not go read-only");
}
