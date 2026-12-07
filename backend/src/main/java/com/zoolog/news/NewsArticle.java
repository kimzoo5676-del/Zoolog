package com.zoolog.news;

// 기사 후보 한 건. summary는 기사 앞부분 문장(네이버) 또는 빈 문자열(Google 뉴스)
public record NewsArticle(String title, String source, String link, String summary) {

    // "제목 (언론사)": 메일 본문·Claude에게 주는 후보 목록 공용 (언론사가 없으면 제목만)
    String titleWithSource() {
        return source.isEmpty() ? title : title + " (" + source + ")";
    }
}
