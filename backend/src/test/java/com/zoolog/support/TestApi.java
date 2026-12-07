package com.zoolog.support;

import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.csrf;
import static org.springframework.security.test.web.servlet.request.SecurityMockMvcRequestPostProcessors.oidcLogin;

import java.time.ZoneId;
import org.springframework.test.web.servlet.request.RequestPostProcessor;
import tools.jackson.databind.json.JsonMapper;

// API 테스트 공용 준비물
public final class TestApi {

    // 운영과 같은 시간대 (application.yaml zoolog.zone)
    public static final ZoneId SEOUL = ZoneId.of("Asia/Seoul");

    private static final JsonMapper JSON = JsonMapper.builder().build();

    private TestApi() {
    }

    // 소유자 쓰기 요청: Google 로그인 상태 + CSRF 토큰
    public static RequestPostProcessor owner() {
        return (request) -> csrf().postProcessRequest(oidcLogin().postProcessRequest(request));
    }

    // 요청 본문 JSON: 실제 요청 record를 직렬화해 따옴표·역슬래시가 들어 있어도 깨지지 않음
    public static String json(Object body) {
        return JSON.writeValueAsString(body);
    }
}
