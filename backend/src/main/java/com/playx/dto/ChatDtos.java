package com.playx.dto;

import lombok.*;

import java.math.BigDecimal;
import java.util.List;

public class ChatDtos {

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ChatTurn {
        private String role; // "user" or "assistant"
        private String text;
    }

    @Data
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ChatRequest {
        private String message;
        private List<ChatTurn> history;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ChatProductCard {
        private Long id;
        private String name;
        private String brandName;
        private String categoryName;
        private BigDecimal price;
        private BigDecimal originalPrice;
        private Double rating;
        private String imageUrl;
        private Integer stockQuantity;
    }

    @Data
    @Builder
    @NoArgsConstructor
    @AllArgsConstructor
    public static class ChatResponse {
        private String reply;
        private List<ChatProductCard> products;
        private List<String> suggestions;
        private String poweredBy;
    }
}
