package com.zoolog.news;

import java.util.ArrayList;
import java.util.Arrays;
import java.util.Comparator;
import java.util.HashSet;
import java.util.List;
import java.util.Set;
import java.util.stream.IntStream;
import java.util.stream.Stream;

// Claude 없이 IT·취업 기사 고르기 (2026-10-13 소유자 결정: API 별도 결제 대신 무료 규칙)
// 주가·광고성 기사는 빼고, 채용(가장 높게)·클라우드 같은 단어와 IT 대기업 이름이 많이 나온 기사를 우선, 같은 소식은 하나만
final class NewsRanker {

    // 제목에 있으면 제외: 주가 등락·증시·광고성 기사
    private static final List<String> EXCLUDE = List.of(
            "주가", "특징주", "급등", "급락", "상한가", "하한가", "목표가", "목표주가", "코스피", "코스닥", "증시", "시황",
            "매수", "매도", "52주", "광고", "이벤트", "할인", "프로모션", "경품", "부고", "인사]", "[인사");
    // 채용 소식 (제목 3점, 요약 1점): 취업 준비생에게 가장 직접적인 기사
    private static final List<String> HIRING = List.of("채용", "공채", "신입", "인턴");
    // 취업 준비에 쓸 만한 주제 (제목 2점, 요약 1점)
    private static final List<String> TOPICS = List.of(
            "개발자", "엔지니어", "클라우드", "AWS", "Azure", "데이터센터", "인프라", "AI",
            "인공지능", "반도체", "보안", "SW", "소프트웨어", "플랫폼", "투자", "인수", "신사업", "출범", "오픈소스");
    // 국내외 IT 대기업 (제목·요약 1점)
    private static final List<String> COMPANIES = List.of(
            "삼성", "SK", "네이버", "카카오", "LG", "쿠팡", "토스", "배민", "우아한형제들", "라인", "KT", "아마존",
            "마이크로소프트", "MS", "구글", "엔비디아", "애플", "메타", "오픈AI", "OpenAI");
    // 어떤 기사에나 붙는 말: 이것만 겹치면 같은 소식으로 보지 않음
    private static final List<String> FILLER = List.of(
            "강화", "확대", "추진", "발표", "본격화", "시대", "국내", "올해", "내년", "기업", "시장", "경쟁", "전망", "위해");
    // 제목 낱말이 이만큼 겹치면 같은 사건으로 봄
    private static final double SIMILAR = 0.5;
    // 제목 + 기사 앞부분에서 흔한 말을 뺀 낱말이 이만큼 겹치면 제목이 달라도 같은 소식 (같은 보도자료를 언론사마다 다른 제목으로 씀)
    // 2026-12 실제 메일 기사 46건(1,035쌍)으로 맞춘 값: 같은 소식 3쌍은 0.38 이상, 4개 이상 겹친 다른 소식은 0.21 이하
    private static final double SAME_STORY = 0.3;
    // 제목에서 2개 이상, 기사 앞부분까지 4개 이상 겹쳐도 같은 소식 (앞부분이 서로 다른 문단에서 잘려 온 경우)
    private static final int SAME_TITLE_WORDS = 2;
    private static final int SAME_TOTAL_WORDS = 4;
    // 낱말 뒤에 붙는 조사 길이 (무신사 = 무신사가, 게이트키퍼 = 게이트키퍼로)
    private static final int PARTICLE = 2;

    private NewsRanker() {
    }

    // 점수 높은 순(같으면 목록 앞쪽 = 최신), 같은 소식은 건너뜀
    static List<NewsArticle> top(List<NewsArticle> candidates, int count) {
        List<Integer> order = IntStream.range(0, candidates.size())
                .filter((i) -> !excluded(candidates.get(i)))
                .boxed()
                .sorted(Comparator.comparingInt((Integer i) -> -score(candidates.get(i))).thenComparingInt((i) -> i))
                .toList();
        List<NewsArticle> picked = new ArrayList<>();
        for (int i : order) {
            NewsArticle article = candidates.get(i);
            if (picked.stream().noneMatch((p) -> sameStory(p, article))) {
                picked.add(article);
            }
            if (picked.size() == count) {
                break;
            }
        }
        return picked;
    }

    static boolean excluded(NewsArticle article) {
        return EXCLUDE.stream().anyMatch(article.title()::contains);
    }

    static int score(NewsArticle article) {
        int score = 0;
        for (String word : HIRING) {
            score += article.title().contains(word) ? 3 : article.summary().contains(word) ? 1 : 0;
        }
        for (String word : TOPICS) {
            score += article.title().contains(word) ? 2 : article.summary().contains(word) ? 1 : 0;
        }
        for (String word : COMPANIES) {
            score += article.title().contains(word) || article.summary().contains(word) ? 1 : 0;
        }
        return score;
    }

    // 같은 소식인지: 채용·개발자·AI처럼 기사마다 나오는 말만 겹치면 다른 소식으로 봄
    static boolean sameStory(NewsArticle a, NewsArticle b) {
        if (similar(a.title(), b.title()) && common(titleWords(a, List.of()), titleWords(b, List.of())) > 0) {
            return true;
        }
        Set<String> wordsA = specificWords(a.title() + " " + a.summary(), COMPANIES);
        Set<String> wordsB = specificWords(b.title() + " " + b.summary(), COMPANIES);
        int common = common(wordsA, wordsB);
        if (common < SAME_TOTAL_WORDS) {
            return false;
        }
        return (double) common / Math.min(wordsA.size(), wordsB.size()) >= SAME_STORY
                || common(titleWords(a, COMPANIES), titleWords(b, COMPANIES)) >= SAME_TITLE_WORDS;
    }

    private static Set<String> titleWords(NewsArticle article, List<String> alsoCommon) {
        return specificWords(article.title(), alsoCommon);
    }

    // 채용·주제 단어, 어디에나 붙는 말, 숫자를 뺀 낱말. alsoCommon: 함께 뺄 단어 (기사 앞부분에는 AWS·구글 같은 회사 이름이 배경 설명으로 늘 나옴)
    private static Set<String> specificWords(String text, List<String> alsoCommon) {
        Set<String> words = words(text);
        words.removeIf((word) -> Character.isDigit(word.charAt(0)) && Character.isDigit(word.charAt(word.length() - 1))
                || Stream.of(HIRING, TOPICS, FILLER, alsoCommon).flatMap(List::stream).anyMatch(word::startsWith));
        return words;
    }

    // 겹치는 낱말 수. 뒤에 조사가 붙은 낱말도 같은 낱말로 봄
    private static int common(Set<String> a, Set<String> b) {
        Set<String> smaller = a.size() <= b.size() ? a : b;
        Set<String> larger = smaller == a ? b : a;
        return (int) smaller.stream().filter((word) -> larger.stream().anyMatch((other) -> sameWord(word, other))).count();
    }

    private static boolean sameWord(String a, String b) {
        return Math.abs(a.length() - b.length()) <= PARTICLE && (a.startsWith(b) || b.startsWith(a));
    }

    static boolean similar(String a, String b) {
        Set<String> wordsA = words(a);
        Set<String> wordsB = words(b);
        if (wordsA.isEmpty() || wordsB.isEmpty()) {
            return false;
        }
        Set<String> common = new HashSet<>(wordsA);
        common.retainAll(wordsB);
        return (double) common.size() / Math.min(wordsA.size(), wordsB.size()) >= SIMILAR;
    }

    private static Set<String> words(String title) {
        Set<String> words = new HashSet<>(Arrays.asList(title.replaceAll("[^\\p{L}\\p{N} ]", " ").split("\\s+")));
        words.removeIf((word) -> word.length() < 2);
        return words;
    }
}
