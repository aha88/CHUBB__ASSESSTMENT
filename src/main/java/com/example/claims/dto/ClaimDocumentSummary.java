package com.example.claims.dto;

import java.time.LocalDateTime;

public record ClaimDocumentSummary(Long id, Long claimId, String fileName, LocalDateTime uploadedAt) {
}