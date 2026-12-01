fn is_hangul(character: char) -> bool {
    matches!(
        character,
        '\u{1100}'..='\u{11ff}' | '\u{3130}'..='\u{318f}' | '\u{a960}'..='\u{a97f}'
            | '\u{ac00}'..='\u{d7ff}' | '\u{ffa0}'..='\u{ffdc}'
    )
}

fn is_ideograph(character: char) -> bool {
    matches!(
        character,
        '\u{3400}'..='\u{4dbf}' | '\u{4e00}'..='\u{9fff}' | '\u{f900}'..='\u{faff}'
            | '\u{20000}'..='\u{2ee5f}' | '\u{2f800}'..='\u{2fa1f}' | '\u{30000}'..='\u{3347f}'
    )
}

pub(crate) fn uses_korean_punctuation(transcript: &str) -> bool {
    transcript.chars().any(is_hangul)
        && !transcript.chars().any(|character| {
            is_ideograph(character)
                || matches!(character, '\u{3040}'..='\u{30ff}' | '\u{31f0}'..='\u{31ff}' | '\u{ff66}'..='\u{ff9f}')
        })
}

pub(crate) fn preserve_korean_output(transcript: &str, polished: &str) -> String {
    let output = if polished.chars().any(is_ideograph) && !polished.chars().any(is_hangul) {
        tracing::warn!("Polished Korean dictation lost its Hangul; using the transcript");
        transcript
    } else {
        polished
    };
    output
        .chars()
        .map(|character| match character {
            '。' | '．' => '.',
            '、' | '，' => ',',
            '？' => '?',
            '！' => '!',
            '：' => ':',
            character => character,
        })
        .collect()
}

#[cfg(test)]
mod tests {
    use super::*;

    #[test]
    fn keeps_ascii_punctuation_in_korean_and_mixed_english() {
        let transcript = "API 확인됐어?";
        assert!(uses_korean_punctuation(transcript));
        assert_eq!(
            preserve_korean_output(transcript, "API 확인됐어？ 다음 단계： 테스트。"),
            "API 확인됐어? 다음 단계: 테스트."
        );
    }

    #[test]
    fn uses_the_original_when_the_model_replaces_all_hangul_with_chinese() {
        let transcript = "1번 수정할게";
        assert_eq!(preserve_korean_output(transcript, "1. 修改"), transcript);
        assert_eq!(preserve_korean_output("깃허브", "GitHub"), "GitHub");
    }

    #[test]
    fn leaves_chinese_and_intentionally_mixed_east_asian_transcripts_outside_the_guard() {
        assert!(!uses_korean_punctuation("你好吗？"));
        assert!(!uses_korean_punctuation("한글과 漢字"));
        assert!(!uses_korean_punctuation("일본어 こんにちは"));
        assert!(!uses_korean_punctuation("English only."));
    }
}
