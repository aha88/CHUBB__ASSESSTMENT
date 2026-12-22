package com.example.claims.repository;

import com.example.claims.model.ClaimDocument;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

@Repository
public interface ClaimDocumentRepository extends JpaRepository<ClaimDocument, Long> {
    // Find documents by claim ID
    java.util.List<ClaimDocument> findByClaimId(Long claimId);
    java.util.List<ClaimDocument> findByClaimIdOrderByUploadedAtDesc(Long claimId);
}