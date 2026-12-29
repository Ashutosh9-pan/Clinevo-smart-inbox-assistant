package com.clinevo.smart_inbox_backend.controller;

import java.time.LocalDateTime;
import java.util.List;
import java.util.Map;

import org.springframework.core.env.Environment;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.client.RestClient;
import org.springframework.web.client.RestClientException;
import org.springframework.web.server.ResponseStatusException;

import com.clinevo.smart_inbox_backend.entity.AuditLog;
import com.clinevo.smart_inbox_backend.entity.InboxItem;
import com.clinevo.smart_inbox_backend.repository.AuditLogRepository;
import com.clinevo.smart_inbox_backend.repository.InboxItemRepository;

// Sends over HTTPS (Brevo API) because Render free blocks SMTP ports.
@RestController
public class EmailController {

    public record Reply(String to, String subject, String message) {}

    private final InboxItemRepository items;
    private final AuditLogRepository audit;
    private final Environment env;
    private final RestClient brevo = RestClient.create("https://api.brevo.com");

    public EmailController(InboxItemRepository items, AuditLogRepository audit, Environment env) {
        this.items = items;
        this.audit = audit;
        this.env = env;
    }

    @PostMapping("/api/inbox/{id}/reply")
    public Map<String, String> reply(@PathVariable Long id, @RequestBody Reply reply, Authentication user) {
        boolean allowed = user.getAuthorities().stream().anyMatch(a ->
                a.getAuthority().equals("ROLE_ADMIN") || a.getAuthority().equals("ROLE_DOCTOR"));
        if (!allowed) {
            throw new ResponseStatusException(HttpStatus.FORBIDDEN, "Only admin or doctor can send email");
        }
        InboxItem item = items.findById(id)
                .orElseThrow(() -> new ResponseStatusException(HttpStatus.NOT_FOUND));
        if (!"ACCEPTED".equals(item.getReviewerDecision()) && !"OVERRIDDEN".equals(item.getReviewerDecision())) {
            throw new ResponseStatusException(HttpStatus.CONFLICT, "Review the item first");
        }
        if (reply.to() == null || !reply.to().matches("[^@\\s,;<>]+@[^@\\s,;<>]+\\.[^@\\s,;<>]+")
                || reply.subject() == null || reply.subject().isBlank() || reply.subject().length() > 200
                || reply.message() == null || reply.message().isBlank() || reply.message().length() > 5000) {
            throw new ResponseStatusException(HttpStatus.BAD_REQUEST, "Check email, subject and message");
        }
        String key = env.getProperty("BREVO_API_KEY", "");
        String from = env.getProperty("MAIL_FROM", "");
        if (key.isBlank() || from.isBlank()) {
            throw new ResponseStatusException(HttpStatus.SERVICE_UNAVAILABLE, "Email is not configured");
        }
        try {
            brevo.post().uri("/v3/smtp/email")
                    .header("api-key", key)
                    .header("Content-Type", "application/json")
                    .body(Map.of(
                            "sender", Map.of("email", from, "name", "Clinevo Smart Inbox"),
                            "to", List.of(Map.of("email", reply.to())),
                            "subject", reply.subject(),
                            "textContent", reply.message()))
                    .retrieve()
                    .toBodilessEntity();
        } catch (RestClientException e) {
            System.out.println("[EMAIL] ERROR " + e.getMessage());
            throw new ResponseStatusException(HttpStatus.BAD_GATEWAY, "Email service rejected the request");
        }
        audit.save(AuditLog.builder()
                .inboxItemId(id)
                .action("EMAIL_SENT")
                .timestamp(LocalDateTime.now())
                .details(user.getName() + " sent a reply to " + reply.to())
                .build());
        return Map.of("status", "SENT");
    }
}
