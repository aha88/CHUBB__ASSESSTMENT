package com.example.claims.controller;

import com.example.claims.model.Claim;
import com.example.claims.service.ClaimService;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestMapping;

import java.util.List;

@RestController
@RequestMapping("/api/v1/users")
public class UserController {

    private final ClaimService claimService;

    public UserController(ClaimService claimService) {
        this.claimService = claimService;
    }

    @GetMapping("/{id}/claims")
    public ResponseEntity<List<Claim>> getUserClaims(@PathVariable Long id) {
        return ResponseEntity.ok(claimService.getClaimsByUserId(id));
    }
}