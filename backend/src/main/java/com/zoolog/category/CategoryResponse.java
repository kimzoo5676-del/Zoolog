package com.zoolog.category;

// parentId가 null이면 큰 주제. 화면이 목록을 받아 2단계 구조로 묶음
public record CategoryResponse(Long id, String name, String slug, Long parentId) {

    public static CategoryResponse from(Category category) {
        return new CategoryResponse(category.getId(), category.getName(), category.getSlug(), category.getParentId());
    }
}
