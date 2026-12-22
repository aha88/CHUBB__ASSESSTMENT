package com.example.claims.repository;

import com.example.claims.model.ClaimNote;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ClaimNoteRepository extends JpaRepository<ClaimNote, Long> {
    // Find notes by claim ID
    java.util.List<ClaimNote> findByClaimId(Long claimId);
    java.util.List<ClaimNote> findByClaimIdOrderByCreatedAtDesc(Long claimId);
}