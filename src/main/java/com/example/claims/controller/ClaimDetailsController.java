package com.example.claims.controller;

import com.example.claims.dto.ClaimDocumentSummary;
import com.example.claims.model.ClaimDocument;
import com.example.claims.model.ClaimNote;
import com.example.claims.repository.ClaimDocumentRepository;
import com.example.claims.repository.ClaimNoteRepository;
import com.example.claims.repository.ClaimRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/v1/claims/{claimId}")
@RequiredArgsConstructor
public class ClaimDetailsController {

    private final ClaimRepository claimRepository;
    private final ClaimNoteRepository claimNoteRepository;
    private final ClaimDocumentRepository claimDocumentRepository;

    @GetMapping("/notes")
    public ResponseEntity<List<ClaimNote>> getClaimNotes(@PathVariable Long claimId) {
        if (!claimRepository.existsById(claimId)) {
            return ResponseEntity.notFound().build();
        }
        return ResponseEntity.ok(claimNoteRepository.findByClaimIdOrderByCreatedAtDesc(claimId));
    }

    @GetMapping("/documents")
    public ResponseEntity<List<ClaimDocumentSummary>> getClaimDocuments(@PathVariable Long claimId) {
        if (!claimRepository.existsById(claimId)) {
            return ResponseEntity.notFound().build();
        }
        List<ClaimDocumentSummary> documents = claimDocumentRepository.findByClaimIdOrderByUploadedAtDesc(claimId)
                .stream()
                .map(this::toSummary)
                .toList();
        return ResponseEntity.ok(documents);
    }

    private ClaimDocumentSummary toSummary(ClaimDocument document) {
        return new ClaimDocumentSummary(
                document.getId(), document.getClaimId(), document.getFileName(), document.getUploadedAt());
    }
}