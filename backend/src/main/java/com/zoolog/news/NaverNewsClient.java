package com.zoolog.news;

import java.net.URI;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.time.format.DateTimeParseException;
import java.util.ArrayList;
import java.util.Comparator;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Component;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.util.HtmlUtils;
import org.springframework.web.util.UriComponentsBuilder;
import tools.jackson.databind.json.JsonMapper;

// 네이버 뉴스 검색 API(NAVER API HUB): IT·취업 기사 후보 (기사 앞부분 문장 description을 소개 근거로 사용)
// 인기순 정렬이 없어 최근 기사를 모은 뒤 고르기는 NewsRanker(또는 Claude)
// 개발자센터(openapi.naver.com) 검색 API는 네이버 클라우드 NAVER API HUB로 이관: 주소·인증 헤더만 다르고 요청·응답 형식은 같음
// https://api.ncloud-docs.com/docs/naver-api-hub-search-news
// 2027-01-25 16:00부터 최신순 정렬(sort=date) 미제공, display 최대 20, start 최대 181, 하루 5,000건·초당 20건 (넘으면 오류, 2026-12-24 안내 메일)
// 그래서 관련도순(sim)으로 여러 쪽을 받아 최신순 정렬은 여기서 직접 함
@Component
public class NaverNewsClient {

    private static final Logger log = LoggerFactory.getLogger(NaverNewsClient.class);

    private static final String SEARCH_URL = "https://naverapihub.apigw.ntruss.com/search/v1/news";
    // 보내는 시각 기준 최근 24시간 기사만 (06:00 발송, 못 보낸 날은 그날 다시 보낼 때 기준)
    private static final Duration FRESH = Duration.ofHours(24);
    // 한 번에 받는 개수(display 상한)와 검색어마다 넘겨 볼 쪽수: 최대 100개, start는 81까지
    // 하루 최대 호출: (검색어 9개 x 5쪽 + 핫이슈 1번) x 재시도 18번 = 828건 (한도 5,000건)
    static final int PAGE_SIZE = 20;
    static final int MAX_PAGES = 5;
    // 요청 사이 쉬는 시간: 초당 20건 한도를 넘지 않도록
    private static final Duration PAUSE = Duration.ofMillis(100);

    private final RestClient restClient;
    private final Duration pause;
    private final String clientId;
    private final String clientSecret;
    private final Clock clock;
    private final JsonMapper jsonMapper;

    @Autowired
    public NaverNewsClient(@Value("${zoolog.naver.client-id}") String clientId,
            @Value("${zoolog.naver.client-secret}") String clientSecret, Clock clock, JsonMapper jsonMapper) {
        this(clientId, clientSecret, clock, jsonMapper, HttpClients.withTimeouts(), PAUSE);
    }

    // 테스트에서 가짜 응답을 주는 RestClient로 바꿔 끼우는 용도
    NaverNewsClient(String clientId, String clientSecret, Clock clock, JsonMapper jsonMapper, RestClient restClient,
            Duration pause) {
        this.restClient = restClient;
        this.pause = pause;
        this.clientId = clientId;
        this.clientSecret = clientSecret;
        this.clock = clock;
        this.jsonMapper = jsonMapper;
    }

    public boolean isConfigured() {
        return !clientId.isBlank() && !clientSecret.isBlank();
    }

    // 검색어마다 최신 기사를 모아 하루 안 기사만, 같은 제목은 하나로
    // 한 검색어가 실패해도 나머지로 계속 (모두 실패하면 예외: 메일에 IT 기사 생략 + 오류 로그)
    public List<NewsArticle> recent(List<String> queries, int perQuery, int limit) {
        Map<String, NewsArticle> byTitle = new LinkedHashMap<>();
        Instant since = clock.instant().minus(FRESH);
        int failed = 0;
        RestClientException lastError = null;
        for (String query : queries) {
            List<SearchResponse.Item> items;
            try {
                items = newest(query, since, perQuery);
            } catch (RestClientException e) {
                log.warn("네이버 뉴스 검색 실패 (검색어 {}): {}", query, e.getMessage());
                failed++;
                lastError = e;
                continue;
            }
            for (SearchResponse.Item item : items) {
                NewsArticle article = toArticle(item);
                byTitle.putIfAbsent(article.title(), article);
            }
        }
        if (failed > 0 && failed == queries.size()) {
            throw new IllegalStateException("네이버 뉴스 검색이 모두 실패", lastError);
        }
        return byTitle.values().stream().limit(limit).toList();
    }

    // 관련도순 결과를 20개씩 넘겨 가며 하루 안 기사를 모아 최신순으로 count개
    // 충분히 모았거나 결과가 끝나면 멈춤. 첫 쪽이 실패하면 예외, 뒤쪽이 실패하면 그때까지 모은 기사로 계속
    private List<SearchResponse.Item> newest(String query, Instant since, int count) {
        List<SearchResponse.Item> fresh = new ArrayList<>();
        for (int page = 0; page < MAX_PAGES && fresh.size() < count; page++) {
            List<SearchResponse.Item> items;
            try {
                items = search(query, PAGE_SIZE, page * PAGE_SIZE + 1);
            } catch (RestClientException e) {
                if (page == 0) {
                    throw e;
                }
                log.warn("네이버 뉴스 검색 {}쪽 실패 (검색어 {}): {}", page + 1, query, e.getMessage());
                break;
            }
            items.stream().filter((item) -> hasLink(item) && publishedAt(item.pubDate()).isAfter(since)).forEach(fresh::add);
            if (items.size() < PAGE_SIZE) {
                break;
            }
        }
        log.info("네이버 뉴스 후보 (검색어 {}): 24시간 안 기사 {}개", query, fresh.size());
        return fresh.stream()
                .sorted(Comparator.comparing((SearchResponse.Item item) -> publishedAt(item.pubDate())).reversed())
                .limit(count)
                .toList();
    }

    // 다른 곳(Google 뉴스)에서 고른 기사를 제목으로 검색해 같은 기사의 원문 주소·요약을 찾음 (관련도순 상위 10개 중 제목이 비슷한 첫 기사)
    // Google 뉴스 기사 링크는 휴대폰에서 Google 뉴스 앱으로 열리며 "콘텐츠를 찾을 수 없음"이 뜨는 경우가 있어 원문 주소로 바꾸는 용도
    public Optional<NewsArticle> findSameStory(String title) {
        return search(title, 10, 1).stream()
                .filter(NaverNewsClient::hasLink)
                .map(NaverNewsClient::toArticle)
                .filter((article) -> NewsRanker.similar(article.title(), title))
                .findFirst();
    }

    private List<SearchResponse.Item> search(String query, int display, int start) {
        pause();
        URI uri = UriComponentsBuilder.fromUriString(SEARCH_URL)
                .queryParam("query", query)
                .queryParam("display", display)
                .queryParam("start", start)
                .queryParam("sort", "sim")
                .encode()
                .build()
                .toUri();
        // NAVER API HUB는 JSON 본문을 Content-Type text/plain으로 보냄: body(SearchResponse.class)는 변환기를 못 찾아 실패(2026-10-14 운영)
        // 그래서 글자로 받아 직접 JSON으로 읽음
        String body = restClient.get().uri(uri)
                .header("X-NCP-APIGW-API-KEY-ID", clientId)
                .header("X-NCP-APIGW-API-KEY", clientSecret)
                .retrieve()
                .body(String.class);
        return parse(body, jsonMapper);
    }

    private void pause() {
        try {
            Thread.sleep(pause);
        } catch (InterruptedException e) {
            // 서버 종료 중: 쉬지 않고 진행해 하던 일을 마침
            Thread.currentThread().interrupt();
        }
    }

    static List<SearchResponse.Item> parse(String body, JsonMapper jsonMapper) {
        if (body == null || body.isBlank()) {
            return List.of();
        }
        SearchResponse response = jsonMapper.readValue(body, SearchResponse.class);
        return response.items() == null ? List.of() : response.items();
    }

    // 주소가 하나도 없는 기사는 메일에 넣지 않음
    private static boolean hasLink(SearchResponse.Item item) {
        return !isBlank(item.originallink()) || !isBlank(item.link());
    }

    // 제목·요약의 <b> 강조 태그와 HTML 문자(&quot; 등)를 일반 글자로. 원문 주소가 없으면 네이버 뉴스 주소
    static NewsArticle toArticle(SearchResponse.Item item) {
        String link = isBlank(item.originallink()) ? item.link() : item.originallink();
        return new NewsArticle(clean(item.title()), host(link), link, clean(item.description()));
    }

    // 언론사 칸: 주소의 호스트(www. 제외). 주소 형식이 잘못된 기사 하나 때문에 IT 기사 전체가 빠지지 않도록 빈 값
    private static String host(String link) {
        try {
            String host = link == null ? null : URI.create(link).getHost();
            return host == null ? "" : host.replaceFirst("^www\\.", "");
        } catch (IllegalArgumentException e) {
            return "";
        }
    }

    private static boolean isBlank(String value) {
        return value == null || value.isBlank();
    }

    private static String clean(String html) {
        return html == null ? "" : HtmlUtils.htmlUnescape(html.replaceAll("<[^>]+>", "")).strip();
    }

    private static Instant publishedAt(String pubDate) {
        if (pubDate == null) {
            return Instant.EPOCH;
        }
        try {
            return ZonedDateTime.parse(pubDate, DateTimeFormatter.RFC_1123_DATE_TIME).toInstant();
        } catch (DateTimeParseException e) {
            return Instant.EPOCH;
        }
    }

    record SearchResponse(List<Item> items) {
        record Item(String title, String originallink, String link, String description, String pubDate) {
        }
    }
}
