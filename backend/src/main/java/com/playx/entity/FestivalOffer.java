package com.playx.entity;

import jakarta.persistence.*;
import lombok.*;

import java.time.LocalDateTime;

@Entity
@Table(name = "festival_offers")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FestivalOffer {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(nullable = false, length = 140)
    private String title;

    @Column(length = 260)
    private String subtitle;

    @Column(nullable = false)
    private Integer discountPercent;

    // ALL, CATEGORY, PRODUCT
    @Column(nullable = false, length = 20)
    private String scopeType;

    private Long targetCategoryId;

    @Column(length = 120)
    private String targetCategoryName;

    private Long targetProductId;

    @Column(length = 180)
    private String targetProductName;

    // DIWALI, HOLI, CHRISTMAS, NEW_YEAR, INDEPENDENCE, FLASH_SALE, NONE
    @Column(nullable = false, length = 30)
    private String festivalTheme;

    private LocalDateTime startTime;

    @Column(nullable = false)
    private LocalDateTime endTime;

    @Column(nullable = false)
    @Builder.Default
    private Boolean active = true;

    @Column(nullable = false, updatable = false)
    private LocalDateTime createdAt;

    @PrePersist
    protected void onCreate() {
        this.createdAt = LocalDateTime.now();
        if (this.active == null) this.active = true;
        if (this.scopeType == null || this.scopeType.isBlank()) this.scopeType = "ALL";
        if (this.festivalTheme == null || this.festivalTheme.isBlank()) this.festivalTheme = "FLASH_SALE";
        if (this.startTime == null) this.startTime = LocalDateTime.now();
    }
}
