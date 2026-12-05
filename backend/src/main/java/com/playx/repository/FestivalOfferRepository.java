package com.playx.repository;

import com.playx.entity.FestivalOffer;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;

public interface FestivalOfferRepository extends JpaRepository<FestivalOffer, Long> {

    List<FestivalOffer> findAllByOrderByCreatedAtDesc();

    @Query("""
        SELECT o FROM FestivalOffer o
        WHERE o.active = true
          AND o.endTime > :now
          AND (o.startTime IS NULL OR o.startTime <= :now)
        ORDER BY o.discountPercent DESC, o.createdAt DESC
    """)
    List<FestivalOffer> findCurrentlyActive(@Param("now") LocalDateTime now);
}
