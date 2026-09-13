package com.clinevo.smart_inbox_backend.repository;

import com.clinevo.smart_inbox_backend.entity.AuditLog;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface AuditLogRepository extends JpaRepository<AuditLog, Long> {

    List<AuditLog> findByInboxItemIdOrderByTimestampDesc(Long inboxItemId);
}