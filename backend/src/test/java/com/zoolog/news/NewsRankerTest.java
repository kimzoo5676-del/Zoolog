package com.zoolog.news;

import static org.assertj.core.api.Assertions.assertThat;

import java.util.List;
import org.junit.jupiter.api.DisplayName;
import org.junit.jupiter.api.Test;

class NewsRankerTest {

    private static NewsArticle article(String title, String summary) {
        return new NewsArticle(title, "", "https://" + title.hashCode(), summary);
    }

    @Test
    @DisplayName("주가·광고성 기사는 빼고 채용 소식, 취업 주제, IT 대기업이 많이 나온 기사 순으로 고른다")
    void rankByTopics() {
        var stock = article("삼성전자 주가 급등, 목표가 상향", "AI 반도체 기대");
        var weather = article("내일 전국 비 소식", "");
        var cloud = article("AWS, 서울 리전 데이터센터 투자 확대", "클라우드 인프라");
        var hiring = article("네이버 하반기 신입 개발자 공채 시작", "채용 규모");

        assertThat(NewsRanker.top(List.of(stock, weather, cloud, hiring), 2)).containsExactly(hiring, cloud);
    }

    @Test
    @DisplayName("같은 사건을 다룬 비슷한 제목은 하나만 고른다")
    void skipSimilarTitles() {
        var first = article("카카오 AI 신사업 출범 발표", "");
        var same = article("카카오, AI 신사업 출범…플랫폼 강화", "");
        var other = article("SK하이닉스 신입 엔지니어 채용", "");

        var picked = NewsRanker.top(List.of(first, same, other), 2);

        assertThat(picked).hasSize(2).contains(other);
        assertThat(picked.contains(first) ^ picked.contains(same)).isTrue();
    }

    @Test
    @DisplayName("점수가 같으면 목록 앞쪽(최신) 기사를 고른다")
    void keepOrderOnTie() {
        var newer = article("LG CNS 클라우드 사업 확대", "");
        var older = article("KT 클라우드 사업 개편", "");

        assertThat(NewsRanker.top(List.of(newer, older), 1)).containsExactly(newer);
    }

    // 2026-12-29 메일에 함께 온 실제 기사 (같은 보도자료)
    private static final NewsArticle MUSINSA = article("무신사, 신입 개발자 '무키즈' 2기 공채…AI 네이티브 개발 인재 확보 나...",
            "ⓒ무신사 무신사가 신입 개발자 채용에 프로덕트 엔지니어(Product Engineer·PE) 직군 체계를 도입하고 인공지능(AI) 활용 역량을 갖춘 "
                    + "개발 인재 확보에 나선다. 무신사는 신입 개발자 '무키즈(MUKIEs·무신사 루키즈)' 2기를...");
    private static final NewsArticle MUSINSA_OTHER_PRESS = article("학력보다 AI 역량…무신사, 내년 1월 신입 개발자 공개채용",
            "무신사가 내년 1월 4일부터 인공지능(AI) 활용 역량을 갖춘 신입 개발자 '무키즈' 2기를 공개 채용한다고 오늘(28일) 밝혔습니다. "
                    + "무신사는 최근 서버·웹·모바일로 나뉘어 있던 개발 직군을 프로덕트 엔지니어(PE)로...");

    @Test
    @DisplayName("제목이 달라도 같은 보도자료를 다룬 기사는 하나만 고르고 다음 소식으로 채운다")
    void skipSameStoryWithDifferentTitle() {
        var next = article("내년 AI 투자? 엇갈리는 월가 전망",
                "아마존웹서비스(AWS)와 구글 클라우드, MS 애저 등 주요 클라우드 서비스의 수주잔고가 1조5000억달러를 넘어선 점도...");

        assertThat(NewsRanker.top(List.of(MUSINSA, MUSINSA_OTHER_PRESS, next), 2)).hasSize(2).contains(next);
    }

    @Test
    @DisplayName("같은 소식뿐이면 겹치는 기사로 채우지 않고 하나만 고른다")
    void onlyOneWhenAllSameStory() {
        assertThat(NewsRanker.top(List.of(MUSINSA, MUSINSA_OTHER_PRESS), 2)).hasSize(1);
    }

    @Test
    @DisplayName("같은 언론사가 제목만 바꿔 올린 기사와 기사 앞부분이 다르게 잘린 기사도 같은 소식으로 본다")
    void sameStoryExamples() {
        String movie = "영화 제작이 한창이던 시기 오픈AI는 아마존웹서비스(AWS)의 클라우드 서비스를 380억달러 규모 이용하기로 했다. "
                + "기획안을 사들일 때만 해도 흥미로운 영화...";
        assertThat(NewsRanker.sameStory(article("올트먼을 악당으로 그렸더니…투자 파트너 \"영화배급 NO\"", movie),
                article("“누가 돈 대는지 잊었나”…샘 올트먼 ‘악당’ 묘사한 영화, 배급 거...", movie))).isTrue();
        assertThat(NewsRanker.sameStory(
                article("AI 코딩 도구 도입했더니… 글로벌기업 초급 개발자 채용 40% 줄었다",
                        "특히 초급 소프트웨어 개발자 채용은 약 40% 감소했다. AI 확산에 따른 고용시장 충격이 청년층 등 경력이 짧은 인력에게 "
                                + "집중되고 있다는 분석이다. 21일(현지 시간) 미국 뉴욕타임스(NYT)에 따르면 매사추세츠공대(MIT)..."),
                article("AI코딩도구 도입했더니…글로벌기업 기술직 신규채용 29% 감소",
                        "연구진이 지난달 공개한 'AI 보조 프로그래밍과 노동 수요' 논문을 보면 초급 소프트웨어 개발자의 분기별 채용 규모는 약 40% 감소한 "
                                + "반면 경력 개발자나 시스템·인프라 엔지니어 채용에는 뚜렷한 변화가 없었다. AI..."))).isTrue();
    }

    @Test
    @DisplayName("AI·개발자·채용처럼 흔한 말이나 배경 설명의 회사 이름만 겹치는 다른 소식은 지우지 않는다")
    void keepDifferentStories() {
        assertThat(NewsRanker.sameStory(article("SK하이닉스 신입 개발자 채용", "AI 반도체 인재"),
                article("LG CNS 신입 개발자 채용", "클라우드 인재"))).isFalse();
        assertThat(NewsRanker.sameStory(MUSINSA,
                article("무신사, 도쿄에 첫 매장…일본 시장 공략", "무신사가 일본 도쿄 하라주쿠에 첫 오프라인 매장을 연다. 무신사는 현지 브랜드와 협업해...")))
                .isFalse();
        assertThat(NewsRanker.sameStory(
                article("AWS·크라우드스트라이크, AI 보안 강화 '맞손'",
                        "아마존웹서비스(AWS)가 인공지능(AI) 보안 강화를 위해 크라우드스트라이크와 협력을 확대한다. 양사는..."),
                article("팔로알토 네트웍스, 클러치 시큐리티 인수…AI 에이전트 신원 보안 강화",
                        "클러치 플랫폼은 단말기와 서비스형 소프트웨어(SaaS), 클라우드 환경에 퍼진 AI 에이전트들을 찾아내고..."))).isFalse();
        assertThat(NewsRanker.sameStory(
                article("엔스케일 데이터센터 건설 중단...네오클라우드 '빚투' 우려 현실로",
                        "아마존웹서비스(AWS)와 마이크로소프트(MS) 등 기존 클라우드 사업자가 데이터 저장부터 기업용 소프트웨어까지 다양한 서비스를..."),
                article("[마켓인사이드] 실적 우려 씻은 오라클…AI 클라우드 성장으로 반전 시...",
                        "오라클은 아마존웹서비스(AWS), 마이크로소프트 애저, 구글 클라우드 등 기존 강자들과 경쟁하기 위해 대규모 데이터센터 투자를..."))).isFalse();
    }
}
