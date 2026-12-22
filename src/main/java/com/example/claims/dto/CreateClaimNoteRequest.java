package com.example.claims.dto;

import jakarta.validation.constraints.NotBlank;

public record CreateClaimNoteRequest(@NotBlank String note, Long createdBy) {
}