package com.playx.repository;

import com.playx.entity.JwtToken;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;

public interface JwtTokenRepository extends JpaRepository<JwtToken, Long> {
    Optional<JwtToken> findByToken(String token);
    List<JwtToken> findAllByUserIdAndRevokedFalse(Long userId);
    void deleteByUserId(Long userId);
}
