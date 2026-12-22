package com.example.claims.repository;

import com.example.claims.model.Claim;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface ClaimRepository extends JpaRepository<Claim, Long> {
    boolean existsByClaimNumber(String claimNumber);
    List<Claim> findByCreatedBy(Long userId);
}