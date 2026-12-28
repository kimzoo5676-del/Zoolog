package com.zoolog.news;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.client.match.MockRestRequestMatchers.queryParam;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withStatus;
import static org.springframework.test.web.client.response.MockRestResponseCreators.withSuccess;

import com.zoolog.support.TestApi;
import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.time.ZonedDateTime;
import java.time.format.DateTimeFormatter;
import java.util.ArrayList;
import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.test.web.client.MockRestServiceServer;
import org.springframework.web.client.RestClient;
import tools.jackson.databind.json.JsonMapper;

class NaverNewsClientTest {

    @Test
    @DisplayName("검색 결과의 강조 태그와 HTML 문자를 일반 글자로 바꾸고 원문 주소와 사이트 이름을 쓴다")
    void toArticle() {
        var item = new NaverNewsClient.SearchResponse.Item(
                "<b>AWS</b> 서울 리전 &quot;확장&quot;",
                "https://www.example.co.kr/news/1",
                "https://n.news.naver.com/article/1",
                "아마존웹서비스(<b>AWS</b>)가 &amp; 데이터센터를...",
                "Tue, 13 Oct 2026 15:50:00 +0900");

        assertThat(NaverNewsClient.toArticle(item)).isEqualTo(new NewsArticle(
                "AWS 서울 리전 \"확장\"", "example.co.kr", "https://www.example.co.kr/news/1",
                "아마존웹서비스(AWS)가 & 데이터센터를..."));
    }

    @Test
    @DisplayName("원문 주소가 없으면 네이버 뉴스 주소를 쓴다")
    void fallbackToNaverLink() {
        var item = new NaverNewsClient.SearchResponse.Item("제목", "", "https://n.news.naver.com/article/1", "요약",
                "Tue, 13 Oct 2026 15:50:00 +0900");

        assertThat(NaverNewsClient.toArticle(item).link()).isEqualTo("https://n.news.naver.com/article/1");
    }

    @Test
    @DisplayName("주소 형식이 잘못된 기사도 오류 없이 언론사 칸만 비운다")
    void malformedLink() {
        var item = new NaverNewsClient.SearchResponse.Item("제목", "https://bad host/news 1", "", "요약",
                "Tue, 13 Oct 2026 15:50:00 +0900");

        assertThat(NaverNewsClient.toArticle(item).source()).isEmpty();
    }

    @Test
    @DisplayName("NAVER API HUB 응답(모르는 칸 포함)을 글자로 받아 기사 목록으로 읽는다")
    void parseResponse() {
        String body = """
                {"lastBuildDate":"Wed, 14 Oct 2026 06:00:00 +0900","total":2,"start":1,"display":1,
                 "items":[{"title":"<b>AWS</b> 채용","originallink":"https://a.co.kr/1","link":"https://n.news.naver.com/1",
                 "description":"요약","pubDate":"Wed, 14 Oct 2026 05:50:00 +0900"}]}
                """;

        var items = NaverNewsClient.parse(body, JsonMapper.builder().build());

        assertThat(items).hasSize(1);
        assertThat(NaverNewsClient.toArticle(items.get(0)).title()).isEqualTo("AWS 채용");
    }

    // 2026-12-28 06:00 한국 시각
    private final Clock clock = Clock.fixed(Instant.parse("2026-12-27T21:00:00Z"), TestApi.SEOUL);
    private final RestClient.Builder builder = RestClient.builder();
    private final MockRestServiceServer naver = MockRestServiceServer.bindTo(builder).build();
    private final NaverNewsClient client = new NaverNewsClient("id", "secret", clock, JsonMapper.builder().build(),
            builder.build(), Duration.ZERO);

    @Test
    @DisplayName("최신순 정렬 없이 관련도순 20개씩 요청하고, 하루 안 기사만 최신순으로 돌려준다")
    void recentSortsByDateItself() {
        List<String> firstPage = new ArrayList<>();
        firstPage.add(item("두 시간 전", 2));
        firstPage.add(item("이틀 전", 48));
        firstPage.add(item("한 시간 전", 1));
        while (firstPage.size() < NaverNewsClient.PAGE_SIZE) {
            firstPage.add(item("오래된 기사 " + firstPage.size(), 100));
        }
        expectPage(1, firstPage);
        expectPage(21, List.of(item("세 시간 전", 3)));

        var articles = client.recent(List.of("AWS"), 10, 40);

        assertThat(articles).extracting(NewsArticle::title).containsExactly("한 시간 전", "두 시간 전", "세 시간 전");
        naver.verify();
    }

    @Test
    @DisplayName("하루 안 기사를 충분히 모으면 다음 쪽을 부르지 않는다")
    void stopWhenEnough() {
        List<String> page = new ArrayList<>();
        for (int i = 0; i < NaverNewsClient.PAGE_SIZE; i++) {
            page.add(item("기사 " + i, 1));
        }
        expectPage(1, page);

        assertThat(client.recent(List.of("AWS"), 10, 40)).hasSize(10);
        naver.verify();
    }

    @Test
    @DisplayName("하루 안 기사가 없어도 정해진 쪽수(start 81)까지만 요청한다")
    void stopAtMaxPages() {
        List<String> oldPage = new ArrayList<>();
        for (int i = 0; i < NaverNewsClient.PAGE_SIZE; i++) {
            oldPage.add(item("오래된 기사 " + i, 100));
        }
        for (int start : List.of(1, 21, 41, 61, 81)) {
            expectPage(start, oldPage);
        }

        assertThat(client.recent(List.of("AWS"), 10, 40)).isEmpty();
        naver.verify();
    }

    @Test
    @DisplayName("뒤쪽 요청이 한도 초과(429)로 실패하면 그때까지 모은 기사로 계속한다")
    void keepArticlesWhenLaterPageFails() {
        List<String> page = new ArrayList<>();
        page.add(item("한 시간 전", 1));
        while (page.size() < NaverNewsClient.PAGE_SIZE) {
            page.add(item("오래된 기사 " + page.size(), 100));
        }
        expectPage(1, page);
        naver.expect(queryParam("start", "21")).andRespond(withStatus(HttpStatus.TOO_MANY_REQUESTS));

        assertThat(client.recent(List.of("AWS"), 10, 40)).extracting(NewsArticle::title).containsExactly("한 시간 전");
    }

    private void expectPage(int start, List<String> items) {
        // NAVER API HUB는 JSON을 text/plain으로 보냄
        naver.expect(queryParam("sort", "sim"))
                .andExpect(queryParam("display", "20"))
                .andExpect(queryParam("start", String.valueOf(start)))
                .andRespond(withSuccess("{\"items\":[" + String.join(",", items) + "]}",
                        MediaType.parseMediaType("text/plain;charset=UTF-8")));
    }

    private String item(String title, int hoursAgo) {
        String pubDate = DateTimeFormatter.RFC_1123_DATE_TIME.format(ZonedDateTime.now(clock).minusHours(hoursAgo));
        return """
                {"title":"%s","originallink":"https://a.co.kr/1","link":"","description":"요약","pubDate":"%s"}
                """.formatted(title, pubDate);
    }
}
