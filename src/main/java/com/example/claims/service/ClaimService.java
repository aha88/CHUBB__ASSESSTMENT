package com.example.claims.service;

import com.example.claims.model.Claim;
import com.example.claims.model.Status;
import com.example.claims.repository.ClaimRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.NoSuchElementException;

@Service
@RequiredArgsConstructor
public class ClaimService {

    private final ClaimRepository claimRepository;

    public List<Claim> getAllClaims() {
        return claimRepository.findAll();
    }

    public List<Claim> getClaimsByStatus(Status status) {
        return claimRepository.findAll().stream()
                .filter(c -> c.getStatus() == status)
                .toList();
    }

    public List<Claim> getClaimsByUserId(Long userId) {
        return claimRepository.findByCreatedBy(userId);
    }

    public Claim createClaim(Claim claim) {
        if (claim.getCreatedAt() == null) {
            claim.setCreatedAt(java.time.LocalDateTime.now());
        }
        if (claim.getStatus() == null) {
            claim.setStatus(Status.NEW);
        }
        return claimRepository.save(claim);
    }
    public Claim updateClaim(Long id, Claim claimDetails) {
        Claim claim = claimRepository.findById(id)
                .orElseThrow(() -> new NoSuchElementException("Claim not found: " + id));
        claim.setClaimNumber(claimDetails.getClaimNumber());
        claim.setTitle(claimDetails.getTitle());
        claim.setDescription(claimDetails.getDescription());
        claim.setStatus(claimDetails.getStatus());
        claim.setCreatedBy(claimDetails.getCreatedBy());
        claim.setAssignedTo(claimDetails.getAssignedTo());
        claim.setExpiresAt(claimDetails.getExpiresAt());
        claim.setUpdatedAt(java.time.LocalDateTime.now());
        return claimRepository.save(claim);
    }

    public void deleteClaim(Long id) {
        claimRepository.deleteById(id);
    }
}
