package com.example.claims.controller;

import com.example.claims.dto.ClaimDocumentSummary;
import com.example.claims.dto.CreateClaimNoteRequest;
import com.example.claims.model.ClaimDocument;
import com.example.claims.model.ClaimNote;
import com.example.claims.repository.ClaimDocumentRepository;
import com.example.claims.repository.ClaimNoteRepository;
import com.example.claims.repository.ClaimRepository;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.time.LocalDateTime;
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

    @PostMapping("/notes")
    public ResponseEntity<ClaimNote> addClaimNote(
            @PathVariable Long claimId,
            @Valid @RequestBody CreateClaimNoteRequest request) {
        if (!claimRepository.existsById(claimId)) {
            return ResponseEntity.notFound().build();
        }
        ClaimNote note = ClaimNote.builder()
                .claimId(claimId)
                .note(request.note().trim())
                .createdBy(request.createdBy())
                .createdAt(LocalDateTime.now())
                .build();
        return ResponseEntity.status(HttpStatus.CREATED).body(claimNoteRepository.save(note));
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

    @PostMapping(value = "/documents", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ClaimDocumentSummary> uploadClaimDocument(
            @PathVariable Long claimId,
            @RequestParam("file") MultipartFile file) throws IOException {
        if (!claimRepository.existsById(claimId)) {
            return ResponseEntity.notFound().build();
        }
        if (file.isEmpty()) {
            return ResponseEntity.badRequest().build();
        }
        ClaimDocument document = ClaimDocument.builder()
                .claimId(claimId)
                .fileName(file.getOriginalFilename() == null ? "upload" : file.getOriginalFilename())
                .fileData(file.getBytes())
                .uploadedAt(LocalDateTime.now())
                .build();
        return ResponseEntity.status(HttpStatus.CREATED).body(toSummary(claimDocumentRepository.save(document)));
    }

    private ClaimDocumentSummary toSummary(ClaimDocument document) {
        return new ClaimDocumentSummary(
                document.getId(), document.getClaimId(), document.getFileName(), document.getUploadedAt());
    }
}